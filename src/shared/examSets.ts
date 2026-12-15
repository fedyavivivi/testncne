// Симуляторы НЦНЭ собираются сами из вопросов по дисциплинам: загрузили предметы - симуляторы уже есть.
// Сколько полных раз по 150 набирается, столько и симуляторов. Вопросы между ними не повторяются.
import type { Collection, ExamBundle } from '../app/store.js';
import { EXAM_BUNDLE_SIZE } from './config.js';
import { anchorOf, openParts, withQuestions } from './subjectSets.js';
import { SUBJECTS } from './subjects.js';

/** Номера после «~» с этого числа - симуляторы. Ниже - сборники предметов, «Все темы» (100 000) и свой тест (900 000). */
const EXAM_FROM = 200_000;

/** Симулятор из старого файла банка (собран вручную). Когда есть предметы, студенты видят вместо них автоматические. */
export const isSeedExam = (id: string): boolean => id.startsWith('seed-exam-');

/**
 * В каждом симуляторе предметы в одинаковых долях, а вопросы предмета взяты через равные промежутки (а не подряд):
 * в файлах соседние вопросы часто на одну тему. Состав одинаков у всех, пока в предметах те же вопросы.
 * Скрытые предметы и сборники не берём. Остаток меньше size остаётся только в Мини-НЦНЭ.
 */
export function buildExamSets(collections: readonly Collection[], size = EXAM_BUNDLE_SIZE): ExamBundle[] {
  const cols = withQuestions(collections).filter((c) => !c.hidden);
  const bySubject = SUBJECTS.map((subj) =>
    cols.filter((c) => c.subject === subj.key).flatMap((c) =>
      openParts(c).flatMap(([from, n]) => Array.from({ length: n }, (_, i) => ({ colId: c.id, pos: from + i + 1 })))));
  const exams = Math.floor(bySubject.reduce((a, l) => a + l.length, 0) / size);
  if (!exams) return [];
  const order = bySubject
    .flatMap((list, subj) => {
      // 1-й, (1+exams)-й, … - в первый симулятор, 2-й, … - во второй
      const spaced = Array.from({ length: exams }, (_, e) => list.filter((_, i) => i % exams === e)).flat();
      return spaced.map((place, i) => ({ place, at: (i + 0.5) / spaced.length, subj }));
    })
    .sort((a, b) => a.at - b.at || a.subj - b.subj);

  const anchor = anchorOf(cols)!;
  return Array.from({ length: exams }, (_, e): ExamBundle => {
    const places = new Map<string, number[]>();
    for (const { place } of order.slice(e * size, (e + 1) * size)) {
      const list = places.get(place.colId);
      if (list) list.push(place.pos);
      else places.set(place.colId, [place.pos]);
    }
    return {
      id: `${anchor.id}~${EXAM_FROM + e + 1}`, title: `Симулятор НЦНЭ ${e + 1}`, specialtyId: anchor.specialtyId, language: anchor.language,
      isFree: false, collectionIds: [...places.keys()], questionCount: size, locked: cols.some((c) => c.locked), places,
    };
  });
}
