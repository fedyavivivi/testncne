// Настройки продукта: формат экзамена, цена, админ. Запуск: npm test
import { describe, it, expect } from 'vitest';
import {
  COLLECTION_SIZE,
  EXAM_BUNDLE_PARTS,
  EXAM_BUNDLE_SIZE,
  EXAM_DURATION_MINUTES,
  formatPriceKzt,
} from '../src/shared/config.js';

describe('exam format', () => {
  it('collection = 50, simulator = 3 × 50 = 150 questions in 180 minutes', () => {
    expect(COLLECTION_SIZE).toBe(50);
    expect(EXAM_BUNDLE_PARTS).toBe(3);
    expect(EXAM_BUNDLE_SIZE).toBe(150);
    expect(EXAM_DURATION_MINUTES).toBe(180);
  });
});

describe('formatPriceKzt', () => {
  it('groups thousands and adds ₸', () => {
    expect(formatPriceKzt(4990)).toBe('4 990 ₸');
    expect(formatPriceKzt(12000)).toBe('12 000 ₸');
    expect(formatPriceKzt(990)).toBe('990 ₸');
  });
});
