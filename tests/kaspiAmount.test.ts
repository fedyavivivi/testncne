// Своя сумма оплаты по Kaspi QR для каждого аккаунта. Запуск: npm test
import { describe, it, expect } from 'vitest';
import { personalAmount, SUBSCRIPTION_PRICE_KZT, PAYMENT_AMOUNT_SPREAD } from '../src/shared/config.js';
import { PAYMENT_AMOUNT_MIN, PAYMENT_AMOUNT_MAX } from '../src/app/backend.js';

describe('personalAmount', () => {
  it('одна и та же для аккаунта при каждом открытии', () => {
    expect(personalAmount('abc123')).toBe(personalAmount('abc123'));
  });

  it('всегда меньше цены на 1…99 ₸ — и совпадает с диапазоном в правилах', () => {
    for (let i = 0; i < 2000; i++) {
      const a = personalAmount(`uid-${i}-${(i * 7919).toString(36)}`);
      expect(Number.isInteger(a)).toBe(true);
      expect(a).toBeGreaterThanOrEqual(SUBSCRIPTION_PRICE_KZT - PAYMENT_AMOUNT_SPREAD);
      expect(a).toBeLessThanOrEqual(SUBSCRIPTION_PRICE_KZT - 1);
    }
    expect(PAYMENT_AMOUNT_MIN).toBe(SUBSCRIPTION_PRICE_KZT - PAYMENT_AMOUNT_SPREAD);
    expect(PAYMENT_AMOUNT_MAX).toBe(SUBSCRIPTION_PRICE_KZT - 1);
  });

  it('у разных аккаунтов суммы разные (распределены по всем 99 значениям)', () => {
    const seen = new Set<number>();
    for (let i = 0; i < 2000; i++) seen.add(personalAmount(`user${i}`));
    expect(seen.size).toBe(PAYMENT_AMOUNT_SPREAD);
    expect(personalAmount('a')).not.toBe(personalAmount('b'));
  });
});
