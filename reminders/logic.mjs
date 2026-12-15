// Кому и какое напоминание отправить. Без сети и базы: проверяется тестами (tests/reminders.test.ts).
import { TEXTS } from './texts.mjs';

const DAY = 86_400_000;
/** Столько дней без тестов - и пора напомнить. То же число в src/shared/adminUsers.ts (группа «VIP не занимаются»). */
export const IDLE_DAYS = 3;
/** Запуск раз в день в разное число минут: без запаса «ровно 3 дня» иногда превращались бы в 4. */
const DRIFT = 3 * 3_600_000;

/**
 * Пора ли напомнить. user - профиль из users, log - прошлое напоминание { lastAt, count } или undefined.
 * grantedAt - когда в последний раз выдали VIP: купившему сегодня не пишем «давно вас не видели».
 */
export function isDue(user, log, grantedAt = 0, now = Date.now()) {
  if (user.banned === true || (user.role ?? 'student') !== 'student') return false;
  if (!(Number(user.vipUntil) > now)) return false;
  const since = Math.max(Number(user.lastActiveAt) || 0, Number(user.createdAt) || 0, grantedAt);
  const wait = IDLE_DAYS * DAY - DRIFT;
  return now - since >= wait && now - (Number(log?.lastAt) || 0) >= wait;
}

/** Которое по счёту напоминание подряд: после нового теста начинаем сначала. */
export const nextCount = (user, log) => (log && Number(log.lastAt) > (Number(user.lastActiveAt) || 0) ? (Number(log.count) || 0) + 1 : 1);

/** Тексты идут по кругу, чтобы подряд не приходило одно и то же. */
export function textFor(count, locale) {
  const list = TEXTS[locale] ?? TEXTS.ru;
  return list[(count - 1) % list.length];
}

const PUSH_HOST = /^(fcm\.googleapis\.com|[a-z0-9.-]+\.(push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com))$/;
/** Подписка браузера из reminderPrefs или null. Чужие адреса не трогаем. */
export function pushTarget(prefs) {
  const p = prefs?.push;
  if (!p?.endpoint || !p.p256dh || !p.auth) return null;
  try {
    const url = new URL(p.endpoint);
    if (url.protocol !== 'https:' || !PUSH_HOST.test(url.hostname)) return null;
  } catch {
    return null;
  }
  return { endpoint: p.endpoint, keys: { p256dh: p.p256dh, auth: p.auth } };
}

export const wantsEmail = (user, prefs) => prefs?.emailOff !== true && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(user.email || ''));
