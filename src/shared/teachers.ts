// Преподаватели: аккаунты, которые админ создаёт сам (Админка → Преподаватели). Вход по логину и паролю, без почты.
// Firebase требует email, поэтому логин превращаем в служебный адрес на своём домене: писем на него не бывает.
// Доступ - только к сборникам из users/{uid}.teacherCols, это проверяют правила firestore.rules.
import type { Collection } from '../app/store.js';

const TEACHER_DOMAIN = 'teacher.protocol-75.surge.sh';
export const LOGIN_RE = /^[a-z0-9][a-z0-9._-]{2,29}$/;
/** Столько сборников можно открыть одному преподавателю (то же число в правилах). */
export const TEACHER_COLS_MAX = 100;

export const teacherEmail = (login: string): string => `${login.trim().toLowerCase()}@${TEACHER_DOMAIN}`;
export const isTeacherEmail = (email: string | null | undefined): boolean => String(email || '').toLowerCase().endsWith(`@${TEACHER_DOMAIN}`);
export const teacherLogin = (email: string): string => (isTeacherEmail(email) ? email.slice(0, email.indexOf('@')) : '');

const TRANSLIT: Record<string, string> = {
  а: 'a', ә: 'a', б: 'b', в: 'v', г: 'g', ғ: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'i', к: 'k', қ: 'k', л: 'l', м: 'm',
  н: 'n', ң: 'n', о: 'o', ө: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ұ: 'u', ү: 'u', ф: 'f', х: 'h', һ: 'h', ц: 'ts', ч: 'ch',
  ш: 'sh', щ: 'sch', ъ: '', ы: 'y', і: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

/** Логин из имени: «Айгерим Сапарова» → aigerim.saparova. Занятые получают номер. */
export function suggestLogin(name: string, taken: readonly string[] = []): string {
  const base = name.trim().toLowerCase().split(/\s+/).slice(0, 2)
    .map((w) => [...w].map((ch) => TRANSLIT[ch] ?? (/[a-z0-9]/.test(ch) ? ch : '')).join(''))
    .filter(Boolean).join('.').slice(0, 26);
  if (base.length < 3) return '';
  let out = base;
  for (let n = 2; taken.includes(out); n++) out = `${base}${n}`;
  return out;
}

// Без похожих знаков (0/O, 1/l/I): пароль диктуют и переписывают от руки
const PASSWORD_CHARS = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function makePassword(length = 12): string {
  const out: string[] = [];
  const limit = 256 - (256 % PASSWORD_CHARS.length);
  while (out.length < length) {
    for (const b of crypto.getRandomValues(new Uint8Array(length))) if (b < limit && out.length < length) out.push(PASSWORD_CHARS[b % PASSWORD_CHARS.length]!);
  }
  return out.join('');
}

/** Преподаватель без подписки: видит только пробники и то, что ему открыли. */
export const isLimitedTeacher = (u: { role: string; vipActive: boolean } | null | undefined): boolean => u?.role === 'teacher' && !u.vipActive;

/** Сборники, из которых можно собрать свой тест: преподавателю - только открытые ему. */
export const openToUser = <T extends Pick<Collection, 'locked'>>(cols: readonly T[], u: { role: string; vipActive: boolean } | null | undefined): T[] =>
  isLimitedTeacher(u) ? cols.filter((c) => !c.locked) : [...cols];
