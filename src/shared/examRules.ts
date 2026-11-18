import { state, type Collection, type ExamBundle, type Question } from '../app/store.js';

import { COLLECTION_SIZE, SPECIALTIES_SHARED } from './config.js';
// Размеры и время — в src/shared/config.ts.
export { COLLECTION_SIZE, EXAM_BUNDLE_SIZE, EXAM_BUNDLE_PARTS, EXAM_DURATION_MINUTES } from './config.js';

export function getQuestionsByCollection(id: string | null | undefined): Question[] {
  if (!id) return [];
  return state.questions.filter((q) => Array.isArray(q.collectionIds) && q.collectionIds.includes(id));
}

export function getSpecialtyCollections(specialtyId: string): Collection[] {
  if (SPECIALTIES_SHARED) return state.collections;
  return state.collections.filter((c) => c.specialtyId === specialtyId);
}

export function getQuestionsByBundle(bundleId: string): Question[] {
  const bundle = state.examBundles.find((b) => b.id === bundleId);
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

export function getActiveTestQuestions(): Question[] {
  if (state.testMode === 'exam' && state.activeExamBundleId) return getQuestionsByBundle(state.activeExamBundleId);
  return getQuestionsByCollection(state.activeCollectionId);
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
