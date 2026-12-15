// Группы в Firestore. Старший создаёт группу и платит сразу за все места, остальные вступают по ссылке.
//
//   groups/{gid}       название, старший, число мест, участники, оплата. Прочитать может любой вошедший,
//                      у кого есть ссылка (id длинный и случайный) — чтобы увидеть, куда его зовут.
//   groupStats/{gid}   таблица недели: members.{uid} — карточка участника. Видят только участники и админ.
//                      Одна запись на группу: открыть таблицу — одно чтение.
//   groupRating/{gid}  строка общего рейтинга: название, очки, число участников. Видят все вошедшие, имён там нет.
//                      Правила сверяют очки с таблицей группы, поэтому приписать их нельзя.
//   users/{uid}.groupId — в какой группе человек (приходит вместе с профилем, без лишнего чтения).
//
// Пока группа оплачена, состав заморожен: выйти и освободить место нельзя, иначе на одно место можно было бы
// по очереди выдать VIP многим. Вступивший после оплаты получает VIP сам — до конца срока группы (см. правила).
import {
  doc, getDoc, getDocs, getCountFromServer, runTransaction, query, where, orderBy, limit, collection, writeBatch, updateDoc, serverTimestamp, arrayUnion, arrayRemove, deleteField, FieldPath,
  type DocumentData,
} from 'firebase/firestore';
import { fb, toBackendError, BackendError } from './backend.js';
import { state } from './store.js';
import { loadMyAttempts } from './stats.js';
import { buildCard, buildRating, groupAmount, weekRankFloor, GROUP_NAME_MAX, type GroupRating, type MemberCard } from '../shared/groups.js';

export type GroupPayStatus = 'none' | 'pending' | 'approved' | 'rejected';

export interface Group {
  id: string;
  name: string;
  ownerId: string;
  size: number;
  memberIds: string[];
  payStatus: GroupPayStatus;
  paidUntil: number;
  amount: number;
}

export function groupFromDoc(id: string, d: DocumentData): Group {
  return {
    id,
    name: String(d.name || ''),
    ownerId: String(d.ownerId || ''),
    size: Number(d.size) || 0,
    memberIds: Array.isArray(d.memberIds) ? d.memberIds.map(String) : [],
    payStatus: ['pending', 'approved', 'rejected'].includes(d.payStatus) ? d.payStatus : 'none',
    paidUntil: Number(d.paidUntil) || 0,
    amount: Number(d.amount) || 0,
  };
}

function cardFromDoc(d: DocumentData): MemberCard {
  const num = (v: unknown): number | null => (typeof v === 'number' ? v : null);
  return {
    name: String(d.name || ''), week: Number(d.week) || 0, points: Number(d.points) || 0,
    pct: num(d.pct), examPct: num(d.examPct), hidden: d.hidden === true, lastAt: Number(d.lastAt) || 0,
  };
}

const groupRef = (id: string) => doc(fb().db, 'groups', id);
const statsRef = (id: string) => doc(fb().db, 'groupStats', id);
const ratingRef = (id: string) => doc(fb().db, 'groupRating', id);
const userRef = (uid: string) => doc(fb().db, 'users', uid);
const memberField = (uid: string) => new FieldPath('members', uid);

function me(): { id: string; name: string; vipUntil: number } {
  const u = state.currentUser;
  if (!u) throw new BackendError('login_required', 'Войдите в аккаунт');
  return u;
}

async function guard<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    throw toBackendError(e);
  }
}

const rememberGroup = (id: string): void => {
  if (state.currentUser) state.currentUser.groupId = id;
};

/** Группа по id (своя или из ссылки). null — такой группы нет. */
export function fetchGroup(id: string): Promise<Group | null> {
  return guard(async () => {
    const snap = await getDoc(groupRef(id));
    return snap.exists() ? groupFromDoc(id, snap.data()) : null;
  });
}

/** Карточки участников своей группы. */
export function fetchGroupCards(id: string): Promise<Record<string, MemberCard>> {
  return guard(async () => {
    const snap = await getDoc(statsRef(id));
    const members = (snap.data()?.members || {}) as Record<string, DocumentData>;
    return Object.fromEntries(Object.entries(members).map(([uid, d]) => [uid, cardFromDoc(d)]));
  });
}

/** Создать группу на 5-10 мест. Старший сразу её участник. Возвращает id — он же в ссылке-приглашении. */
export function createGroup(name: string, size: number): Promise<string> {
  return guard(async () => {
    const u = me();
    const title = name.trim().slice(0, GROUP_NAME_MAX);
    if (!title) throw new BackendError('bad_request', 'Введите название группы');
    const card = buildCard(u.name, await loadMyAttempts(), false);
    const id = doc(collection(fb().db, 'groups')).id;
    const b = writeBatch(fb().db);
    b.set(groupRef(id), {
      name: title, ownerId: u.id, size, memberIds: [u.id], payStatus: 'none', paidUntil: 0,
      amount: groupAmount(id, size), createdAt: serverTimestamp(),
    });
    b.set(statsRef(id), { members: { [u.id]: card } });
    b.update(userRef(u.id), { groupId: id });
    await b.commit();
    rememberGroup(id);
    return id;
  });
}

/** Вступить по ссылке. hidden — не показывать группе проценты. Группа уже оплачена — сразу включается VIP. */
export function joinGroup(id: string, hidden: boolean): Promise<void> {
  return guard(async () => {
    const u = me();
    const g = await fetchGroup(id);
    if (!g) throw new BackendError('not_found', 'Группа не найдена');
    if (g.memberIds.includes(u.id)) {
      // Место уже занято им же: например, вышел из таблицы оплаченной группы и вернулся по ссылке.
      await updateDoc(userRef(u.id), { groupId: id });
      rememberGroup(id);
      await publishMyCard(hidden);
      return;
    }
    if (g.memberIds.length >= g.size) throw new BackendError('group_full', 'В группе нет свободных мест');
    const card = buildCard(u.name, await loadMyAttempts(), hidden);
    const b = writeBatch(fb().db);
    b.update(groupRef(id), { memberIds: arrayUnion(u.id) });
    b.update(statsRef(id), memberField(u.id), card);
    b.update(userRef(u.id), g.paidUntil > Date.now() && g.paidUntil > u.vipUntil ? { groupId: id, vipUntil: g.paidUntil } : { groupId: id });
    await b.commit();
    rememberGroup(id);
  });
}

/** Выйти из группы: карточка пропадает из таблицы. В оплаченной группе место остаётся занятым до конца срока. */
export function leaveGroup(): Promise<void> {
  return guard(async () => {
    const u = me();
    if (!u || !state.currentUser?.groupId) return;
    const id = state.currentUser.groupId;
    const g = await fetchGroup(id);
    const b = writeBatch(fb().db);
    if (g) {
      b.update(statsRef(id), memberField(u.id), deleteField());
      if (g.ownerId !== u.id && g.paidUntil < Date.now() && g.memberIds.includes(u.id)) b.update(groupRef(id), { memberIds: arrayRemove(u.id) });
    }
    b.update(userRef(u.id), { groupId: '' });
    await b.commit();
    rememberGroup('');
  });
}

/** Старший убирает участника. Только пока группа не оплачена. */
export function removeMember(id: string, uid: string): Promise<void> {
  return guard(async () => {
    const b = writeBatch(fb().db);
    b.update(groupRef(id), { memberIds: arrayRemove(uid) });
    b.update(statsRef(id), memberField(uid), deleteField());
    await b.commit();
  });
}

/** «Я оплатил» за всю группу: заявка уходит админу. */
export function requestGroupPayment(id: string): Promise<void> {
  return guard(() => updateDoc(groupRef(id), { payStatus: 'pending', requestedAt: serverTimestamp() }));
}

/** Обновить свою строку в таблице. hidden не передан — остаётся прежняя настройка. */
export async function publishMyCard(hidden?: boolean): Promise<void> {
  const u = state.currentUser;
  if (!u?.groupId) return;
  const id = u.groupId;
  const prev = hidden === undefined ? (await fetchGroupCards(id))[u.id] : undefined;
  // Карточки нет — человека убрали из группы.
  if (hidden === undefined && !prev) return;
  const card = buildCard(u.name, await loadMyAttempts(), hidden ?? prev?.hidden ?? false);
  await guard(() => updateDoc(statsRef(id), memberField(u.id), card));
  forgetRating();
  // Строка сохранена в любом случае: общий рейтинг догонит при следующем тесте или открытии рейтинга.
  await syncRating(id).catch(() => null);
}

// ---------- рейтинг групп ----------
/** Сколько групп показываем. Одно открытие рейтинга - столько же чтений, поэтому держим в памяти. */
export const RATING_TOP = 10;
const RATING_TTL = 5 * 60_000;

export interface RatedGroup extends GroupRating {
  id: string;
  place: number;
}
export interface RatingView {
  top: RatedGroup[];
  /** Своя группа. null - нет группы или она ещё не набрала очков на этой неделе. */
  mine: RatedGroup | null;
  /** Админ скрыл свою группу из рейтинга. */
  mineHidden: boolean;
}

/**
 * Пересчитать строку своей группы по её таблице. Транзакция: если кто-то из группы сохранит результат в ту же секунду,
 * всё перечитается и очки сойдутся. Запись только когда что-то изменилось.
 */
function syncRating(id: string): Promise<GroupRating> {
  return runTransaction(fb().db, async (tx) => {
    const [group, stats, old] = await Promise.all([tx.get(groupRef(id)), tx.get(statsRef(id)), tx.get(ratingRef(id))]);
    const members = (stats.data()?.members || {}) as Record<string, DocumentData>;
    const next = buildRating(
      String(group.data()?.name || ''),
      Object.fromEntries(Object.entries(members).map(([uid, d]) => [uid, cardFromDoc(d)])),
    );
    const prev = old.data();
    if (prev?.hidden) return { ...next, rank: 0, hidden: true };
    const same = prev && (Object.keys(next) as (keyof GroupRating)[]).every((k) => prev[k] === next[k]);
    if (!same && (prev || next.points > 0)) tx.set(ratingRef(id), next);
    return next;
  });
}

let ratingCache: { key: string; at: number; view: RatingView } | null = null;

/** Лучшие группы недели и место своей. */
export function fetchRating(force = false): Promise<RatingView> {
  return guard(async () => {
    const gid = state.currentUser?.groupId || '';
    const floor = weekRankFloor();
    const key = `${state.currentUser?.id}/${gid}/${floor}`;
    if (!force && ratingCache?.key === key && Date.now() - ratingCache.at < RATING_TTL) return ratingCache.view;
    const own = gid ? await syncRating(gid).catch(() => null) : null;
    const table = collection(fb().db, 'groupRating');
    const snap = await getDocs(query(table, where('rank', '>', floor), orderBy('rank', 'desc'), limit(RATING_TOP)));
    const rows = snap.docs.map((d) => ({ ...(d.data() as GroupRating), id: d.id }));
    const top = rows.map((r) => ({ ...r, place: 1 + rows.filter((o) => o.rank > r.rank).length }));
    let mine = top.find((r) => r.id === gid) ?? null;
    if (!mine && own && own.rank > floor) {
      const above = await getCountFromServer(query(table, where('rank', '>', own.rank)));
      mine = { ...own, id: gid, place: above.data().count + 1 };
    }
    ratingCache = { key, at: Date.now(), view: { top, mine, mineHidden: Boolean(own?.hidden) } };
    return ratingCache.view;
  });
}

/** После теста, вступления или выхода рейтинг в памяти устарел. */
export function forgetRating(): void {
  ratingCache = null;
}
