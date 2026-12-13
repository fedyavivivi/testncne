import { describe, expect, it } from 'vitest';
import { isNewYear } from '../src/shared/newYear.js';

describe('новогоднее оформление', () => {
  it('с 1 декабря по 14 января, в остальное время обычный вид', () => {
    expect(isNewYear(new Date(2026, 10, 30, 23, 59))).toBe(false);
    expect(isNewYear(new Date(2026, 11, 1))).toBe(true);
    expect(isNewYear(new Date(2026, 11, 31, 23, 59))).toBe(true);
    expect(isNewYear(new Date(2027, 0, 14, 23, 59))).toBe(true);
    expect(isNewYear(new Date(2027, 0, 15))).toBe(false);
    expect(isNewYear(new Date(2027, 5, 1))).toBe(false);
  });
});
