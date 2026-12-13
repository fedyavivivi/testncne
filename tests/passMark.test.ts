// Порог НЦНЭ (75 из 150 = 50 %) и сводки «НЦНЭ» / «Мини-НЦНЭ» на экране прогресса. Запуск: npm test
import { describe, it, expect } from 'vitest';
import { EXAM_PASS_SCORE, PASS_RATIO, passScore, isPassed, EXAM_BUNDLE_SIZE, MINI_TEST_SIZE } from '../src/shared/config.js';
import { trackSummary, collectionStat, type AttemptRecord } from '../src/app/stats.js';

const att = (kind: 'exam' | 'collection', correct: number, total: number, createdAt: number, targetId = 't'): AttemptRecord =>
  ({ id: `${kind}${createdAt}`, kind, targetId, correct, total, createdAt }) as AttemptRecord;

describe('порог как на НЦНЭ', () => {
  it('первый блок: 150 вопросов, порог 75 баллов = 50 %', () => {
    expect(EXAM_BUNDLE_SIZE).toBe(150);
    expect(EXAM_PASS_SCORE).toBe(75);
    expect(PASS_RATIO).toBe(0.5);
    expect(passScore(150)).toBe(75);
  });

  it('75 из 150 — пройден, 74 — нет', () => {
    expect(isPassed(75, 150)).toBe(true);
    expect(isPassed(74, 150)).toBe(false);
    expect(isPassed(150, 150)).toBe(true);
  });

  it('Мини-НЦНЭ — тот же процент: 10 из 20 (старые попытки: 25 из 50)', () => {
    expect(passScore(MINI_TEST_SIZE)).toBe(10);
    expect(isPassed(25, 50)).toBe(true);
    expect(isPassed(24, 50)).toBe(false);
  });

  it('неполный набор вопросов — порог округляется вверх, пустой тест не пройден', () => {
    expect(passScore(49)).toBe(25);
    expect(isPassed(24, 49)).toBe(false);
    expect(isPassed(0, 0)).toBe(false);
  });
});

describe('trackSummary — одинаково для НЦНЭ и Мини-НЦНЭ', () => {
  const list = [
    att('exam', 60, 150, 1),
    att('collection', 30, 50, 2),
    att('exam', 90, 150, 3),
    att('exam', 75, 150, 4),
    att('collection', 20, 50, 5),
  ];

  it('НЦНЭ: последняя, лучшая, средний %, выше порога', () => {
    const s = trackSummary(list, 'exam');
    expect(s.count).toBe(3);
    expect(s.last?.correct).toBe(75);
    expect(s.best?.correct).toBe(90);
    expect(s.avgPct).toBe(50); // (40 + 60 + 50) / 3
    expect(s.passedCount).toBe(2);
  });

  it('Мини-НЦНЭ считается отдельно и тем же процентом', () => {
    const s = trackSummary(list, 'collection');
    expect(s.count).toBe(2);
    expect(s.last?.correct).toBe(20);
    expect(s.best?.correct).toBe(30);
    expect(s.avgPct).toBe(50); // (60 + 40) / 2
    expect(s.passedCount).toBe(1);
  });

  it('попытки не по порядку — последняя по времени', () => {
    const s = trackSummary([att('exam', 100, 150, 10), att('exam', 50, 150, 5)], 'exam');
    expect(s.last?.correct).toBe(100);
  });

  it('нет попыток — пустая сводка', () => {
    const s = trackSummary([], 'exam');
    expect(s).toEqual({ count: 0, last: null, best: null, avgPct: 0, passedCount: 0 });
  });

  it('сборник «пройден», если лучшая попытка ≥ 25 из 50', () => {
    expect(collectionStat('c', [att('collection', 25, 50, 1, 'c')]).status).toBe('passed');
    expect(collectionStat('c', [att('collection', 24, 50, 1, 'c')]).status).toBe('failed');
  });
});
