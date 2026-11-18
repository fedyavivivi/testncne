// Стартовый банк (src/data/seed/seed.json), который сервер загружает в базу при первом запуске. Запуск: npm test
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { COLLECTION_SIZE, EXAM_BUNDLE_PARTS } from '../src/shared/config.js';

interface SeedQ { id: number; collectionIds: string[]; correct: number; translations: Record<string, { text: string; options: string[] }> }
const seed = JSON.parse(readFileSync(new URL('../src/data/seed/seed.json', import.meta.url), 'utf8')) as {
  collections: { id: string; isFree: boolean; language: string }[];
  examBundles: { id: string; isFree: boolean; collectionIds: string[] }[];
  questions: SeedQ[];
};
const inCol = (id: string) => seed.questions.filter((q) => q.collectionIds.includes(id));

describe('seed bank', () => {
  it('one free trial of 50 questions, simulators are paid', () => {
    const free = seed.collections.filter((c) => c.isFree);
    expect(free.length).toBe(1);
    expect(inCol(free[0].id).length).toBe(COLLECTION_SIZE);
    expect(seed.examBundles.every((b) => !b.isFree)).toBe(true);
  });

  it('every question is valid: text, ≥2 options, correct index in range, one collection', () => {
    const bad = seed.questions.filter((q) => {
      const tr = q.translations.kk;
      return !tr || !tr.text || tr.options.length < 2 || q.correct < 0 || q.correct >= tr.options.length || q.collectionIds.length !== 1;
    });
    expect(bad.length).toBe(0);
    expect(new Set(seed.questions.map((q) => q.id)).size).toBe(seed.questions.length);
  });

  it('Russian translation: same number of options, almost every question translated', () => {
    const withRu = seed.questions.filter((q) => q.translations.ru);
    expect(withRu.length).toBeGreaterThan(seed.questions.length * 0.95);
    expect(withRu.every((q) => q.translations.ru.options.length === q.translations.kk.options.length)).toBe(true);
    expect(seed.collections.every((c) => c.language === 'kk+ru')).toBe(true);
  });

  it('collections hold at most 50, each simulator = 3 full collections', () => {
    expect(seed.collections.every((c) => inCol(c.id).length <= COLLECTION_SIZE)).toBe(true);
    seed.examBundles.forEach((b) => {
      expect(b.collectionIds.length).toBe(EXAM_BUNDLE_PARTS);
      expect(b.collectionIds.every((id) => inCol(id).length === COLLECTION_SIZE)).toBe(true);
    });
  });
});
