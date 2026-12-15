import { state, type Collection, type ExamBundle, type MiniSet, type Question } from '../app/store.js';

import { COLLECTION_SIZE, SPECIALTIES_SHARED } from './config.js';
// Размеры и время — в src/shared/config.ts.
export { COLLECTION_SIZE, MINI_TEST_SIZE, EXAM_BUNDLE_SIZE, EXAM_BUNDLE_PARTS, EXAM_DURATION_MINUTES } from './config.js';

export function getQuestionsByCollection(id: string | null | undefined): Question[] {
  if (!id) return [];
  return state.questions.filter((q) => Array.isArray(q.collectionIds) && q.collectionIds.includes(id));
}

/** Сборники Мини-НЦНЭ (по 20 вопросов) для специальности. */
export function getSpecialtyCollections(specialtyId: string): MiniSet[] {
  if (SPECIALTIES_SHARED) return state.miniSets;
  return state.miniSets.filter((c) => c.specialtyId === specialtyId);
}

/** Симулятор по id, в том числе прежний: его могли не закончить до обновления. */
export const findExamBundle = (id: string | null | undefined): ExamBundle | undefined =>
  state.examBundles.find((b) => b.id === id) ?? state.oldBundles.find((b) => b.id === id);

export function getQuestionsByBundle(bundleId: string): Question[] {
  const bundle = findExamBundle(bundleId);
  if (bundle?.places) return state.examQuestions;
  if (!bundle || !Array.isArray(bundle.collectionIds)) return [];
  const seen = new Set<string>();
  const out: Question[] = [];
  bundle.collectionIds.forEach((cid) => {
    getQuestionsByCollection(cid).forEach((q) => {
      if (!seen.has(q.id)) {
        seen.add(q.id);
        out.push(q);
      }
    });
  });
  return out;
}

function getActiveBaseQuestions(): Question[] {
  if (state.testMode === 'mistakes') return state.mistakesQuestions;
  if (state.testMode === 'exam' && state.activeExamBundleId) return getQuestionsByBundle(state.activeExamBundleId);
  return state.activeCollectionId ? state.miniQuestions : [];
}

/** Вопросы текущей попытки в том порядке, в каком их видит студент (state.questionOrder). */
export function getActiveTestQuestions(): Question[] {
  const base = getActiveBaseQuestions();
  if (!state.questionOrder.length) return base;
  const rank = new Map(state.questionOrder.map((id, i) => [id, i]));
  // Вопросы, добавленные админом после начала попытки, — в конец.
  return base
    .map((q, i) => ({ q, r: rank.get(q.id) ?? state.questionOrder.length + i }))
    .sort((a, b) => a.r - b.r)
    .map((x) => x.q);
}

function shuffled<T>(arr: T[]): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Новый случайный порядок вопросов для каждой попытки.
 * Симулятор из предметов перемешиваем целиком. В симуляторе из сборников - только внутри сборника:
 * вопросы одного не перескакивают в другой, сборники идут друг за другом.
 */
export function shuffleQuestionOrder(): void {
  state.questionOrder = [];
  const groups: Question[][] = [];
  const bundle = state.testMode === 'exam' ? findExamBundle(state.activeExamBundleId) : null;
  if (bundle?.places) {
    groups.push(state.examQuestions);
  } else if (bundle) {
    const seen = new Set<string>();
    (bundle.collectionIds || []).forEach((cid) => {
      groups.push(getQuestionsByCollection(cid).filter((q) => !seen.has(q.id) && seen.add(q.id)));
    });
  } else if (state.testMode === 'mistakes') {
    groups.push(state.mistakesQuestions);
  } else {
    groups.push(state.miniQuestions);
  }
  state.questionOrder = groups.flatMap((g) => shuffled(g).map((q) => q.id));
}

export function getBundleQuestionCount(bundle: ExamBundle | null | undefined): number {
  if (!bundle) return 0;
  return getQuestionsByBundle(bundle.id).length;
}

export function chunkArray<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

/** Название сборника строкой (для служебных целей: разбивка на части). */
export function plainTitle(c: Collection): string {
  return typeof c.title === 'string' ? c.title : (c.title?.ru ?? c.title?.kk ?? c.title?.en ?? '');
}

export function baseTitleWithoutPart(title: string): string {
  return String(title || '').replace(/\s*·\s*Часть\s*\d+.*$/i, '').replace(/\s*·\s*Part\s*\d+.*$/i, '').trim() || 'Сборник';
}

let splitCollectionCounter = 0;

export function makeSplitCollection(baseCol: Collection, _partIndex = 0, _totalParts = 1): Collection {
  const base = baseTitleWithoutPart(plainTitle(baseCol));
  splitCollectionCounter += 1;
  const newId = `col-${Date.now()}-${splitCollectionCounter}-${Math.floor(Math.random() * 100000)}`;
  const col: Collection = {
    id: newId,
    specialtyId: baseCol.specialtyId,
    language: baseCol.language,
    title: base,
    isFree: !!baseCol.isFree,
  };
  state.collections.push(col);
  return col;
}

export function collectionFillInfo(colId: string): { count: number; free: number; isFull: boolean } {
  const count = getQuestionsByCollection(colId).length;
  return { count, free: Math.max(0, COLLECTION_SIZE - count), isFull: count >= COLLECTION_SIZE };
}

export function formatExamTime(ms: number): string {
  if (ms <= 0) return '00:00';
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}
