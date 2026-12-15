import { describe, expect, it } from 'vitest';
import { IDLE_DAYS, isDue, nextCount, pushTarget, textFor, wantsEmail } from '../reminders/logic.mjs';
import { MAIL, TEXTS } from '../reminders/texts.mjs';
import { UI_EXTRA } from '../src/shared/i18n/translations.js';
import { IDLE_DAYS as ADMIN_IDLE_DAYS } from '../src/shared/adminUsers.js';

const DAY = 86_400_000;
const NOW = 1_800_000_000_000;
const vip = (extra: Record<string, unknown> = {}) => ({
  role: 'student', email: 'a@mail.kz', vipUntil: NOW + 10 * DAY, createdAt: NOW - 60 * DAY, lastActiveAt: NOW - 3 * DAY, ...extra,
});

describe('напоминания', () => {
  it('пора: VIP и 3 дня без тестов', () => {
    expect(isDue(vip(), undefined, 0, NOW)).toBe(true);
    expect(isDue(vip({ lastActiveAt: NOW - 2 * DAY }), undefined, 0, NOW)).toBe(false);
    expect(isDue(vip({ lastActiveAt: 0 }), undefined, 0, NOW)).toBe(true);
  });
  it('не пишем без VIP, админам, преподавателям, забаненным и тем, кому VIP выдали только что', () => {
    expect(isDue(vip({ vipUntil: NOW - 1 }), undefined, 0, NOW)).toBe(false);
    expect(isDue(vip({ role: 'admin' }), undefined, 0, NOW)).toBe(false);
    expect(isDue(vip({ role: 'teacher' }), undefined, 0, NOW)).toBe(false);
    expect(isDue(vip({ banned: true }), undefined, 0, NOW)).toBe(false);
    expect(isDue(vip(), undefined, NOW - DAY, NOW)).toBe(false);
  });
  it('следующее - не раньше чем через 3 дня', () => {
    expect(isDue(vip({ lastActiveAt: NOW - 5 * DAY }), { lastAt: NOW - 2 * DAY, count: 1 }, 0, NOW)).toBe(false);
    expect(isDue(vip({ lastActiveAt: NOW - 6 * DAY }), { lastAt: NOW - 3 * DAY + 600_000, count: 1 }, 0, NOW)).toBe(true);
  });
  it('тексты чередуются, после нового теста - сначала', () => {
    const log = { lastAt: NOW - 3 * DAY, count: 2 };
    expect(nextCount(vip({ lastActiveAt: NOW - 9 * DAY }), log)).toBe(3);
    expect(nextCount(vip({ lastActiveAt: NOW - 1 }), log)).toBe(1);
    expect(textFor(1, 'ru')).toBe(textFor(TEXTS.ru.length + 1, 'ru'));
    expect(textFor(1, 'de')).toBe(TEXTS.ru[0]);
  });
  it('тексты одинаковы по числу, без длинного тире', () => {
    for (const list of Object.values(TEXTS)) {
      expect(list).toHaveLength(TEXTS.ru.length);
      expect(JSON.stringify(list)).not.toMatch(/[—–]/);
    }
  });
  it('письмо называет раздел сайта так же, как он называется в меню', () => {
    for (const loc of ['ru', 'kk', 'en'] as const) {
      expect(MAIL[loc].why).toContain(`${UI_EXTRA[loc].profileNav} →`);
      expect(MAIL[loc].why).toContain(UI_EXTRA[loc].remTitle);
    }
  });
  it('уведомления - только на адреса служб браузеров', () => {
    const p = (endpoint: string) => ({ push: { endpoint, p256dh: 'k', auth: 'a' } });
    expect(pushTarget(p('https://fcm.googleapis.com/fcm/send/x'))).not.toBeNull();
    expect(pushTarget(p('https://evil.example/x'))).toBeNull();
    expect(pushTarget(undefined)).toBeNull();
  });
  it('почта: можно отключить', () => {
    expect(wantsEmail(vip(), undefined)).toBe(true);
    expect(wantsEmail(vip(), { emailOff: true })).toBe(false);
  });
  it('в админке и в рассылке один и тот же срок', () => {
    expect(ADMIN_IDLE_DAYS).toBe(IDLE_DAYS);
  });
});
