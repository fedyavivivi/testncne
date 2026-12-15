// Симуляторы, собранные из предметов. Запуск: npm test
import { describe, it, expect } from 'vitest';
import type { Collection, ExamBundle } from '../src/app/store.js';
import { buildExamSets } from '../src/shared/examSets.js';
import { baseCollectionId } from '../src/shared/miniSets.js';
import { buildMixedSets, buildSubjectSets } from '../src/shared/subjectSets.js';

const col = (subject: string, questionCount: number, extra: Partial<Collection> = {}): Collection => ({
  id: `subj-${subject}`, subject, questionCount, specialtyId: 's', language: 'kk+ru', title: { ru: subject }, isFree: false, locked: true, ...extra,
});
const cols = [col('pediatrics', 220), col('internal-propedeutics', 186), col('pharmacology', 154), col('genetics', 129), col('evidence', 4), { ...col('', 50), id: 'old' }];
const places = (b: ExamBundle): string[] => [...b.places!].flatMap(([id, pos]) => pos.map((p) => `${id}/${p}`));

describe('симуляторы из предметов', () => {
  const exams = buildExamSets(cols);

  it('столько, сколько полных раз по 150, в каждом ровно 150 без повторов', () => {
    expect(exams.length).toBe(Math.floor((220 + 186 + 154 + 129 + 4) / 150));
    const all = exams.flatMap(places);
    expect(exams.map((b) => places(b).length)).toEqual([150, 150, 150, 150]);
    expect(new Set(all).size).toBe(all.length);
    expect(all.some((p) => p.startsWith('old/'))).toBe(false);
  });

  it('номера вопросов с единицы и не больше, чем вопросов в предмете', () => {
    for (const b of exams) for (const [id, pos] of b.places!) {
      const total = cols.find((c) => c.id === id)!.questionCount!;
      for (const p of pos) expect(p >= 1 && p <= total).toBe(true);
    }
  });

  it('доли предметов в симуляторах одинаковые', () => {
    const ped = exams.map((b) => b.places!.get('subj-pediatrics')!.length);
    expect(Math.max(...ped) - Math.min(...ped)).toBeLessThanOrEqual(1);
  });

  it('вопросы предмета взяты по всему списку, а не подряд', () => {
    const pos = exams[0]!.places!.get('subj-pediatrics')!;
    expect(Math.max(...pos) - Math.min(...pos)).toBeGreaterThan(150);
  });

  it('скрытые предметы и сборники не попадают', () => {
    const list = buildExamSets([col('pediatrics', 320, { hiddenSets: [0] }), col('genetics', 200, { hidden: true })]);
    expect(list.length).toBe(2);
    expect(list.flatMap(places).some((p) => p.startsWith('subj-genetics'))).toBe(false);
    expect(Math.min(...list.flatMap((b) => b.places!.get('subj-pediatrics')!))).toBeGreaterThan(20);
  });

  it('меньше 150 вопросов или предметов нет - симуляторов нет', () => {
    expect(buildExamSets([col('genetics', 149)])).toEqual([]);
    expect(buildExamSets([{ ...col('', 500), id: 'old' }])).toEqual([]);
  });

  it('id подходит правилам Firestore и не совпадает со сборниками', () => {
    const other = new Set([...buildSubjectSets(cols), ...buildMixedSets(cols)].map((s) => s.id));
    for (const b of exams) {
      expect(b.id).toMatch(/^[^~]+~[0-9]+$/);
      expect(cols.some((c) => c.id === baseCollectionId(b.id))).toBe(true);
      expect(other.has(b.id)).toBe(false);
    }
  });
});
