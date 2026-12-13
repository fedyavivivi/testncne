// Сборники Мини-НЦНЭ по 20 вопросов. Запуск: npm test
import { describe, it, expect } from 'vitest';
import type { Collection } from '../src/app/store.js';
import { baseCollectionId, buildMiniSets } from '../src/shared/miniSets.js';

const col = (id: string, questionCount: number, extra: Partial<Collection> = {}): Collection => ({
  id, questionCount, specialtyId: 's', language: 'kk+ru', title: { ru: `База ${id}`, kk: `Қор ${id}`, en: id }, isFree: false, locked: true, ...extra,
});
const trial = col('t', 50, { isFree: true, locked: false, title: { ru: 'Пробный вариант', kk: 'Сынақ нұсқасы', en: 'Trial test' } });
const nine = Array.from({ length: 9 }, (_, i) => col(`c${i + 1}`, 50));
const ru = (s: { title: Collection['title'] }) => (typeof s.title === 'string' ? s.title : s.title.ru);
const questions = (sets: ReturnType<typeof buildMiniSets>) =>
  sets.flatMap((s) => s.parts.flatMap((p) => Array.from({ length: p.count }, (_, i) => `${p.colId}/${p.from + i}`)));

describe('buildMiniSets', () => {
  const sets = buildMiniSets([trial, ...nine]);

  it('500 вопросов = 25 сборников ровно по 20, без потерь и повторов', () => {
    expect(sets).toHaveLength(25);
    expect(sets.every((s) => s.questionCount === 20)).toBe(true);
    const all = questions(sets);
    expect(all).toHaveLength(500);
    expect(new Set(all).size).toBe(500);
    expect(new Set(sets.map((s) => s.id)).size).toBe(25);
  });

  it('пробников два, остаток пробника уходит в первый сборник из остатков, и тот платный', () => {
    expect(sets.filter((s) => s.isFree).map(ru)).toEqual(['Пробный вариант 1', 'Пробный вариант 2']);
    const mixed = sets.find((s) => s.id === 't~40')!;
    expect(mixed.parts.map((p) => [p.colId, p.from, p.count])).toEqual([['t', 40, 10], ['c1', 40, 10]]);
    expect(mixed).toMatchObject({ isFree: false, locked: true });
    expect(sets.filter((s) => !s.isFree).map(ru)).toEqual(Array.from({ length: 23 }, (_, i) => `Сборник ${i + 1}`));
  });

  it('новый сборник в базе не сдвигает прежние; лишние вопросы - в последнем неполном', () => {
    const more = buildMiniSets([trial, ...nine, col('c10', 47)]);
    expect(more.slice(0, 25)).toEqual(sets);
    expect(more.slice(25).map((s) => [s.id, s.questionCount])).toEqual([['c10~0', 20], ['c10~20', 20], ['c10~40', 7]]);
  });

  it('скрытые сборники не влияют на остальные, маленький пробник остаётся без номера', () => {
    const withHidden = buildMiniSets([trial, col('h', 30, { hidden: true }), ...nine]);
    expect(withHidden.slice(0, 25)).toEqual(sets);
    expect(withHidden.slice(25).map((s) => [s.id, s.hidden, s.questionCount, ru(s)])).toEqual([['h~0', true, 20, 'Сборник 24'], ['h~20', true, 10, 'Сборник 25']]);
    expect(ru(buildMiniSets([{ ...trial, questionCount: 20 }])[0]!)).toBe('Пробный вариант');
    expect(buildMiniSets([col('пусто', 0)])).toEqual([]);
  });

  it('вся база (1392 вопроса): открыть скрытые - получится 70 сборников, прежние 25 не меняются', () => {
    const hiddenSizes = [50, 35, ...Array.from({ length: 16 }, () => 50), 7];
    const rest = hiddenSizes.map((n, i) => col(`c${i + 10}`, n, { hidden: true }));
    const closed = buildMiniSets([trial, ...nine, ...rest]);
    const opened = buildMiniSets([trial, ...nine, ...rest.map((c) => ({ ...c, hidden: false }))]);
    expect(opened).toHaveLength(70);
    expect(opened.slice(0, 25)).toEqual(sets);
    expect(opened.map((s) => s.questionCount).filter((n) => n !== 20)).toEqual([12]);
    expect(new Set(questions(opened)).size).toBe(1392);
    // админ ещё до открытия видит их такими же
    expect(closed.map((s) => ({ ...s, hidden: false }))).toEqual(opened);
  });

  it('id ведёт к сборнику в базе', () => {
    expect(baseCollectionId('seed-col-1~20')).toBe('seed-col-1');
    expect(baseCollectionId('seed-col-1')).toBe('seed-col-1');
  });
});
