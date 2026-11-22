// Плашка о конце подписки: когда показывать и когда она скрыта на сегодня.
// Чистые функции (без DOM и Firestore) — данные берутся из профиля (vipUntil), который уже загружен при входе.

export type VipBannerKind = 'expiring' | 'expired';

/** За сколько дней до конца подписки предупреждаем. */
export const VIP_WARN_DAYS = 3;
/** Сколько дней после окончания напоминаем «Подписка закончилась» (дальше человек и так знает). */
export const VIP_EXPIRED_SHOW_DAYS = 30;

const DAY = 86_400_000;

/**
 * Какую плашку показать: 'expiring' — до конца ≤ 3 дней, 'expired' — подписка закончилась (не больше 30 дней назад).
 * Админам (у них доступ без подписки) и тем, у кого VIP никогда не было (vipUntil = 0), — ничего.
 */
export function vipBannerKind(user: { vipUntil?: number; role?: string } | null | undefined, now = Date.now()): VipBannerKind | null {
  if (!user || user.role === 'admin') return null;
  const until = Number(user.vipUntil) || 0;
  if (until <= 0) return null;
  const left = until - now;
  if (left > VIP_WARN_DAYS * DAY) return null;
  if (left > 0) return 'expiring';
  return now - until <= VIP_EXPIRED_SHOW_DAYS * DAY ? 'expired' : null;
}

/** Сегодняшняя дата по часам пользователя: «2026-11-22». */
export function localDayKey(now = Date.now()): string {
  const d = new Date(now);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Что записать в localStorage, когда плашку закрыли. */
export function dismissValue(kind: VipBannerKind, now = Date.now()): string {
  return `${localDayKey(now)}|${kind}`;
}

/**
 * Плашка закрыта сегодня? Закрытая «заканчивается» не прячет «закончилась» в тот же день:
 * если подписка кончилась после закрытия, об этом стоит сказать.
 */
export function isBannerDismissed(stored: string | null, kind: VipBannerKind, now = Date.now()): boolean {
  return stored === dismissValue(kind, now);
}
