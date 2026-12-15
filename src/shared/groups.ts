// Группы: рейтинг недели и общая цель. Только расчёты, без Firebase (работа с данными — src/app/groups.ts).
//
// Очки недели = верные ответы первого за эту неделю прохождения каждого сборника и симулятора.
// Повтор того же сборника очков не добавляет (иначе выгодно крутить один и тот же), но с понедельника
// всё снова в зачёте: отставший может догнать, а сборники для соревнования не заканчиваются.
import { GROUP_MAX, GROUP_MIN, groupPrice, personalAmount } from './config.js';

const DAY = 86_400_000;
/** Неделя начинается в понедельник в 00:00 по времени Казахстана (UTC+5), одинаково у всей группы. */
const KZ_OFFSET = 5 * 3_600_000;
/** 1 января 1970 — четверг: сдвиг на 3 дня ставит границу недели на понедельник. */
const MONDAY_SHIFT = 3 * DAY;

/** Цель группы на неделю: столько верных ответов на каждого участника. */
export const GROUP_GOAL_PER_MEMBER = 100;
export const GROUP_NAME_MAX = 40;

export interface GroupAttempt {
  kind: 'collection' | 'exam';
  targetId: string;
  correct: number;
  total: number;
  createdAt: number;
}

/** Строка участника в таблице группы (groupStats/{gid}.members.{uid}). */
export interface MemberCard {
  name: string;
  week: number;
  points: number;
  /** Средний процент верных за неделю. null — скрыт или тестов не было. */
  pct: number | null;
  /** Лучший симулятор за всё время, %. null — скрыт или не проходил. */
  examPct: number | null;
  hidden: boolean;
  lastAt: number;
}

export function weekId(ms: number): number {
  return Math.floor((ms + KZ_OFFSET + MONDAY_SHIFT) / (7 * DAY));
}

/** Когда начнётся следующая неделя (мс). */
export function weekEndsAt(ms: number): number {
  return (weekId(ms) + 1) * 7 * DAY - MONDAY_SHIFT - KZ_OFFSET;
}

const percent = (correct: number, total: number): number => Math.round((correct / total) * 100);

/** Карточка участника по его попыткам. Считается заново целиком, поэтому повторная запись ничего не удвоит. */
export function buildCard(name: string, attempts: readonly GroupAttempt[], hidden: boolean, now = Date.now()): MemberCard {
  const week = weekId(now);
  const valid = attempts.filter((a) => a.total > 0).sort((a, b) => a.createdAt - b.createdAt);
  const mine = valid.filter((a) => weekId(a.createdAt) === week);
  const counted = new Set<string>();
  let points = 0;
  for (const a of mine) {
    const key = `${a.kind}/${a.targetId}`;
    if (counted.has(key)) continue;
    counted.add(key);
    points += a.correct;
  }
  const correct = mine.reduce((s, a) => s + a.correct, 0);
  const total = mine.reduce((s, a) => s + a.total, 0);
  const exams = valid.filter((a) => a.kind === 'exam').map((a) => percent(a.correct, a.total));
  return {
    name,
    week,
    points,
    pct: hidden || !total ? null : percent(correct, total),
    examPct: hidden || !exams.length ? null : Math.max(...exams),
    hidden,
    lastAt: valid.length ? valid[valid.length - 1].createdAt : 0,
  };
}

export interface RankedMember extends MemberCard {
  uid: string;
  /** Место на этой неделе: у равных очков одно место. 0 — на этой неделе ещё не занимался. */
  place: number;
}

/** Таблица недели. Карточка с прошлой недели — это ноль очков: человек ещё не занимался. */
export function rankMembers(members: Record<string, MemberCard>, now = Date.now()): RankedMember[] {
  const week = weekId(now);
  const list = Object.entries(members).map(([uid, m]) => (m.week === week ? { ...m, uid, place: 0 } : { ...m, uid, place: 0, points: 0, pct: null }));
  list.sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
  for (const m of list) if (m.points > 0) m.place = 1 + list.filter((o) => o.points > m.points).length;
  return list;
}

/** Общая цель: сколько верных ответов набрали вместе и сколько нужно. */
export function groupGoal(ranked: readonly RankedMember[]): { done: number; goal: number } {
  return { done: ranked.reduce((s, m) => s + m.points, 0), goal: ranked.length * GROUP_GOAL_PER_MEMBER };
}

// ---------- рейтинг групп ----------
/** Строка общего рейтинга (groupRating/{gid}). Имён участников в ней нет. */
export interface GroupRating {
  name: string;
  week: number;
  /** Очки всех участников за неделю. */
  points: number;
  members: number;
  /** Средний процент верных среди тех, кто его не скрыл. */
  pct: number | null;
  /** Неделя и очки на человека одним числом: рейтинг - это сортировка по одному полю, без составного индекса. */
  rank: number;
  /** Админ скрыл группу из рейтинга: rank = 0, участники строку менять не могут. */
  hidden?: true;
}

/** Больше любых возможных очков на человека (20 000 очков × 10). То же число - в firestore.rules. */
const RANK_WEEK = 10_000_000;

/** Поле rank по очкам и числу участников. Так же считают правила. */
export const rankOf = (r: Pick<GroupRating, 'week' | 'points' | 'members'>): number =>
  r.week * RANK_WEEK + Math.floor((r.points * 10) / Math.max(r.members, GROUP_MIN));

/**
 * Итог группы за неделю. Место - по очкам на человека, иначе группа из десяти всегда обгоняла бы группу из пяти.
 * Делим минимум на GROUP_MIN: один сильный участник без группы не займёт первое место.
 */
export function buildRating(name: string, cards: Record<string, MemberCard>, now = Date.now()): GroupRating {
  const week = weekId(now);
  const all = Object.values(cards);
  const active = all.filter((c) => c.week === week);
  const points = active.reduce((s, c) => s + c.points, 0);
  const pcts = active.flatMap((c) => (c.pct === null ? [] : [c.pct]));
  return {
    name, week, points, members: all.length,
    pct: pcts.length ? Math.round(pcts.reduce((s, p) => s + p, 0) / pcts.length) : null,
    rank: rankOf({ week, points, members: all.length }),
  };
}

/** Очки на человека с одним знаком после запятой. */
export const perMember = (r: Pick<GroupRating, 'rank'>): number => (r.rank % RANK_WEEK) / 10;

/** Начало недели в поле rank: всё, что не больше, - прошлые недели или ноль очков. */
export const weekRankFloor = (now = Date.now()): number => weekId(now) * RANK_WEEK;

/**
 * Сумма, которую старший платит сразу за всех: мест × цена, минус 1…99 ₸ (своя у каждой группы) —
 * по ней админ находит платёж в Kaspi. Те же пределы записаны в firestore.rules.
 */
export function groupAmount(groupId: string, size: number): number {
  if (!Number.isInteger(size) || size < GROUP_MIN || size > GROUP_MAX) throw new Error(`Нет группового тарифа на ${size}`);
  return personalAmount(groupId, size * groupPrice(size));
}
