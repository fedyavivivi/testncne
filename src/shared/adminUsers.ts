// Список пользователей в админке: группы, поиск и сортировка. Без DOM и Firestore, проверяется тестами.
export interface UserRow {
  id: string; name: string; email: string; username: string | null; role: 'student' | 'admin' | 'teacher';
  vipUntil: number; vipActive: boolean; createdAt: number; lastLoginAt: number | null; lastActiveAt: number; attempts: number; banned: boolean;
}

const DAY = 86_400_000;
/** Столько дней без тестов - и студенту с VIP уходит напоминание (то же число в reminders/logic.mjs). */
export const IDLE_DAYS = 3;
/** «VIP скоро закончится»: осталось не больше недели. */
const ENDING_DAYS = 7;

export const USER_GROUPS = [
  ['all', 'Все'], ['admin', 'Админы'], ['vip', 'VIP'], ['novip', 'Без VIP'], ['teacher', 'Преподаватели'],
  ['ending', 'VIP скоро закончится'], ['idle', 'VIP не занимаются'], ['banned', 'Забаненные'],
] as const;
export type UserGroup = (typeof USER_GROUPS)[number][0];

export const USER_SORTS = [
  ['new', 'Сначала новые'], ['old', 'Сначала старые'], ['name', 'По имени, А-Я'], ['login', 'По последнему входу'],
  ['tests', 'Больше всего тестов'], ['vip', 'VIP: кто закончит раньше'],
] as const;
export type UserSort = (typeof USER_SORTS)[number][0];

/** Студент с подпиской: админам и преподавателям VIP не нужен. */
const isVipStudent = (u: UserRow): boolean => u.role === 'student' && u.vipActive;

export function inGroup(u: UserRow, group: UserGroup, now = Date.now()): boolean {
  switch (group) {
    case 'all': return true;
    case 'admin': return u.role === 'admin';
    case 'teacher': return u.role === 'teacher';
    case 'vip': return isVipStudent(u);
    case 'novip': return u.role === 'student' && !u.vipActive;
    case 'ending': return isVipStudent(u) && u.vipUntil - now <= ENDING_DAYS * DAY;
    case 'idle': return isVipStudent(u) && !u.banned && now - Math.max(u.lastActiveAt, u.createdAt) >= IDLE_DAYS * DAY;
    case 'banned': return u.banned;
  }
}

/** Поиск и по ID: его печатает водяной знак на тесте - по нему находим, кто слил скриншот. */
export function matches(u: UserRow, query: string): boolean {
  const q = query.trim().toLowerCase();
  return !q || [u.email, u.name, u.username || '', u.id].some((v) => v.toLowerCase().includes(q));
}

const BY: Record<UserSort, (a: UserRow, b: UserRow) => number> = {
  new: (a, b) => b.createdAt - a.createdAt,
  old: (a, b) => a.createdAt - b.createdAt,
  name: (a, b) => a.name.localeCompare(b.name, 'ru', { sensitivity: 'base' }),
  login: (a, b) => (b.lastLoginAt ?? 0) - (a.lastLoginAt ?? 0),
  tests: (a, b) => b.attempts - a.attempts,
  // без действующего VIP - в конец
  vip: (a, b) => Number(isVipStudent(b)) - Number(isVipStudent(a)) || a.vipUntil - b.vipUntil,
};

export function pickUsers<T extends UserRow>(users: readonly T[], opts: { group: UserGroup; sort: UserSort; query: string }, now = Date.now()): T[] {
  return users.filter((u) => inGroup(u, opts.group, now) && matches(u, opts.query)).sort((a, b) => BY[opts.sort](a, b) || b.createdAt - a.createdAt);
}

export function groupCounts(users: readonly UserRow[], query: string, now = Date.now()): Record<UserGroup, number> {
  const found = users.filter((u) => matches(u, query));
  return Object.fromEntries(USER_GROUPS.map(([g]) => [g, found.filter((u) => inGroup(u, g, now)).length])) as Record<UserGroup, number>;
}
