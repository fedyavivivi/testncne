// Плашка о конце подписки. Запуск: npm test
import { describe, it, expect } from 'vitest';
import { vipBannerKind, isBannerDismissed, dismissValue, localDayKey, VIP_WARN_DAYS, VIP_EXPIRED_SHOW_DAYS } from '../src/shared/vipBanner.js';

const DAY = 86_400_000;
const NOW = new Date(2026, 10, 22, 12, 0, 0).getTime(); // 22.11.2026 12:00 по местному времени
const student = (vipUntil: number) => ({ vipUntil, role: 'student' });

describe('vipBannerKind', () => {
  it('до конца больше 3 дней — плашки нет', () => {
    expect(vipBannerKind(student(NOW + VIP_WARN_DAYS * DAY + 1000), NOW)).toBeNull();
    expect(vipBannerKind(student(NOW + 20 * DAY), NOW)).toBeNull();
  });

  it('3 дня и меньше — «заканчивается»', () => {
    expect(vipBannerKind(student(NOW + VIP_WARN_DAYS * DAY), NOW)).toBe('expiring');
    expect(vipBannerKind(student(NOW + DAY), NOW)).toBe('expiring');
    expect(vipBannerKind(student(NOW + 60_000), NOW)).toBe('expiring');
  });

  it('закончилась — «закончилась», но не дольше 30 дней', () => {
    expect(vipBannerKind(student(NOW), NOW)).toBe('expired');
    expect(vipBannerKind(student(NOW - 5 * DAY), NOW)).toBe('expired');
    expect(vipBannerKind(student(NOW - VIP_EXPIRED_SHOW_DAYS * DAY - 1000), NOW)).toBeNull();
  });

  it('гость, админ и кто никогда не платил — ничего', () => {
    expect(vipBannerKind(null, NOW)).toBeNull();
    expect(vipBannerKind({ vipUntil: NOW + DAY, role: 'admin' }, NOW)).toBeNull();
    expect(vipBannerKind({ vipUntil: NOW - DAY, role: 'admin' }, NOW)).toBeNull();
    expect(vipBannerKind(student(0), NOW)).toBeNull();
  });
});

describe('закрытие плашки на день', () => {
  it('закрыли — не видна до конца дня, завтра снова видна', () => {
    const stored = dismissValue('expiring', NOW);
    expect(isBannerDismissed(stored, 'expiring', NOW)).toBe(true);
    expect(isBannerDismissed(stored, 'expiring', NOW + 11 * 60 * 60 * 1000)).toBe(true); // 23:00 того же дня
    expect(isBannerDismissed(stored, 'expiring', NOW + DAY)).toBe(false);
  });

  it('закрытая «заканчивается» не прячет «закончилась» в тот же день', () => {
    expect(isBannerDismissed(dismissValue('expiring', NOW), 'expired', NOW)).toBe(false);
  });

  it('ничего не сохранено — плашка видна', () => {
    expect(isBannerDismissed(null, 'expired', NOW)).toBe(false);
  });

  it('дата по местному времени', () => {
    expect(localDayKey(NOW)).toBe('2026-11-22');
  });
});
