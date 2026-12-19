// Данные админ-панели в Firestore. Права проверяют правила firestore.rules: без прав админа эти запросы
// отклоняются на стороне Google, даже если кто-то вызовет их вручную из консоли браузера.
import {
  collection, doc, getDoc, getDocs, query, where, orderBy, limit, writeBatch, increment, getCountFromServer, serverTimestamp, deleteField, FieldPath, arrayUnion, arrayRemove,
  type DocumentData, type WriteBatch,
} from 'firebase/firestore';
import { createAccountFor, fb, toBackendError, toServerUser, isBootstrapAdmin, BackendError, diagnoseAdminDenied } from '../../app/backend.js';
import { groupFromDoc, type Group } from '../../app/groups.js';
import { COLLECTION_SIZE, EXAM_BUNDLE_PARTS } from '../../shared/config.js';
import { cut } from '../../shared/subjectSets.js';
import { BOOTSTRAP_ADMINS } from '../../firebase.config.js';
import { matchIds, questionPatch, sameQuestion, type PatchQuestion } from '../../shared/bankPatch.js';
import { subjectByKey } from '../../shared/subjects.js';
import { LOGIN_RE, TEACHER_COLS_MAX, teacherEmail } from '../../shared/teachers.js';
import { rankOf, weekRankFloor, type GroupRating } from '../../shared/groups.js';

// Как было на сервере: только картинка в base64 (png/jpeg/gif/webp) или https-ссылка. SVG нельзя — в нём бывает код.
// Только загруженный файл: внешняя ссылка = трекер (IP смотрящих уходит на чужой сервер).
const SAFE_IMAGE_RE = /^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/i;

export type L = 'kk' | 'ru';
export interface Tr { text: string; options: string[]; explanation?: string }
export interface AdmUser {
  id: string; name: string; email: string; username: string | null; role: 'student' | 'admin' | 'teacher';
  vipUntil: number; vipActive: boolean; createdAt: number; lastLoginAt: number | null; lastActiveAt: number; attempts: number;
  /** Сборники, открытые преподавателю. */
  teacherCols: string[];
  /** Стартовый админ из списка в firebase.config.ts. */
  bootstrap: boolean;
  /** Забанен админом: правила не пускают его к платным данным, сайт выкидывает с сообщением. */
  banned: boolean;
  bannedAt: number | null;
}
export interface AdmCollection {
  id: string; title: { ru: string; kk: string; en: string }; isFree: boolean; questionCount: number;
  usedInBundles: string[]; needsReview: number;
  /** Скрыт от пользователей: виден и открывается только у админов. */
  hidden: boolean;
  /** Предмет Мини-НЦНЭ (src/shared/subjects.ts). Пусто - сборник для симуляторов, до 50 вопросов. */
  subject: string;
  /** Скрытые сборники по 20 внутри предмета. */
  hiddenSets: number[];
}
export interface AdmBundle { id: string; title: string; isFree: boolean; collectionIds: string[]; questionCount: number }
export interface AdmQuestion {
  id: string; correct: number; image: string; translations: Partial<Record<L, Tr>>; needsReview: boolean; source: string;
}
export interface QuestionInput {
  translations: Partial<Record<string, Tr>>; correct: number; image?: string; needsReview?: boolean; source?: string;
}

const DAY = 86400_000;
const db = () => fb().db;

async function guard<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    const err = toBackendError(e);
    if (err.code === 'permission_denied') throw new BackendError('admin_only', await diagnoseAdminDenied());
    throw err;
  }
}

/** Пакетная запись по частям: в одном пакете Firestore не больше 500 операций. */
async function inBatches<T>(items: T[], size: number, fn: (b: WriteBatch, item: T, i: number) => void): Promise<void> {
  for (let start = 0; start < items.length; start += size) {
    const b = writeBatch(db());
    items.slice(start, start + size).forEach((it, i) => fn(b, it, start + i));
    await b.commit();
  }
}

// ---------- проверка вопроса (как раньше на сервере) ----------
export function cleanQuestion(raw: QuestionInput): { translations: Record<string, Tr>; correct: number; image: string; needsReview: boolean; source: string } {
  const out: Record<string, Tr> = {};
  for (const lang of ['kk', 'ru', 'en']) {
    const tr = raw.translations?.[lang];
    if (!tr) continue;
    const text = String(tr.text || '').trim().slice(0, 4000);
    const options = (Array.isArray(tr.options) ? tr.options : []).map((o) => String(o || '').trim().slice(0, 1000)).filter(Boolean);
    if (!text && !options.length) continue;
    if (!text) throw new BackendError('bad_question', `Нет текста вопроса (${lang})`);
    if (options.length < 2 || options.length > 6) throw new BackendError('bad_question', `Нужно от 2 до 6 вариантов (${lang})`);
    out[lang] = { text, options, explanation: String(tr.explanation || '').trim().slice(0, 4000) };
  }
  const langs = Object.keys(out);
  if (!langs.length) throw new BackendError('bad_question', 'Вопрос пустой');
  const n = out[langs[0]].options.length;
  if (langs.some((l) => out[l].options.length !== n)) throw new BackendError('bad_question', 'На разных языках разное число вариантов');
  const correct = Number(raw.correct);
  if (!Number.isInteger(correct) || correct < 0 || correct >= n) throw new BackendError('bad_question', 'Неверный номер правильного ответа');
  const image = String(raw.image || '');
  if (image && !SAFE_IMAGE_RE.test(image)) throw new BackendError('bad_question', 'Картинка — только загруженный файл (png, jpg, gif, webp). Ссылки на картинки нельзя: загрузите файл');
  // Документ Firestore — максимум 1 МБ, картинка внутри вопроса должна быть меньше.
  if (image.length > 900_000) throw new BackendError('bad_question', 'Картинка слишком большая — уменьшите её');
  return { translations: out, correct, image, needsReview: Boolean(raw.needsReview), source: String(raw.source || '').slice(0, 200) };
}

/** Картинку из файла — в JPEG до 1200 px (чтобы вопрос поместился в документ Firestore). */
export async function imageFileToDataUrl(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new BackendError('bad_image', 'Не удалось открыть картинку'));
      i.src = url;
    });
    const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new BackendError('bad_image', 'Не удалось обработать картинку');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const q of [0.85, 0.7, 0.55]) {
      const data = canvas.toDataURL('image/jpeg', q);
      if (data.length < 800_000) return data;
    }
    throw new BackendError('bad_image', 'Картинка слишком большая — уменьшите её');
  } finally {
    URL.revokeObjectURL(url);
  }
}

// ---------- статистика и пользователи ----------
export async function loadStats(cols: AdmCollection[]): Promise<Record<string, number>> {
  return guard(async () => {
    const now = Date.now();
    const users = collection(db(), 'users');
    const n = async (q: Parameters<typeof getCountFromServer>[0]) => (await getCountFromServer(q)).data().count;
    const [all, vip, newWeek, activeWeek, attempts] = await Promise.all([
      n(users),
      n(query(users, where('vipUntil', '>', now))),
      n(query(users, where('createdAt', '>', now - 7 * DAY))),
      n(query(users, where('lastActiveAt', '>', now - 7 * DAY))),
      n(collection(db(), 'attempts')),
    ]);
    // Предметы - весь банк без копий: пробники и симуляторы повторяют те же вопросы
    const subjects = cols.filter((c) => c.subject);
    const bank = subjects.length ? subjects : cols;
    const sets = subjects.length ? cols.filter((c) => c.subject || c.isFree) : cols;
    return {
      users: all, vip, newWeek, activeWeek, attempts,
      questions: bank.reduce((s, c) => s + c.questionCount, 0),
      collections: sets.reduce((s, c) => s + cut(c.questionCount).length, 0),
      needsReview: cols.reduce((s, c) => s + c.needsReview, 0),
    };
  });
}

function admUser(id: string, data: DocumentData): AdmUser {
  const u = toServerUser(id, data);
  return {
    ...u,
    createdAt: Number(data.createdAt) || 0,
    lastLoginAt: Number(data.lastLoginAt) || null,
    lastActiveAt: Number(data.lastActiveAt) || 0,
    attempts: Number(data.attemptsCount) || 0,
    bootstrap: isBootstrapAdmin(u.email),
    banned: data.banned === true,
    bannedAt: Number(data.bannedAt) || null,
  };
}

/** Столько последних пользователей читает админка. Группы, поиск и сортировка - уже в браузере (src/shared/adminUsers.ts). */
export const USERS_LIMIT = 1000;

export async function listUsers(): Promise<AdmUser[]> {
  return guard(async () => {
    const snap = await getDocs(query(collection(db(), 'users'), orderBy('createdAt', 'desc'), limit(USERS_LIMIT)));
    return snap.docs.map((d) => admUser(d.id, d.data()));
  });
}

// ---------- преподаватели ----------
/** Все преподаватели, новые первыми. */
export async function listTeachers(): Promise<AdmUser[]> {
  return guard(async () => {
    const snap = await getDocs(query(collection(db(), 'users'), where('role', '==', 'teacher'), limit(500)));
    return snap.docs.map((d) => admUser(d.id, d.data())).sort((a, b) => b.createdAt - a.createdAt);
  });
}

const cleanCols = (cols: readonly string[]): string[] => [...new Set(cols)].slice(0, TEACHER_COLS_MAX);

/** Новый преподаватель: аккаунт входа по логину и профиль с открытыми сборниками. */
export async function createTeacher(input: { name: string; login: string; password: string; cols: readonly string[] }): Promise<void> {
  const name = input.name.trim().slice(0, 60);
  const login = input.login.trim().toLowerCase();
  if (!name) throw new BackendError('bad_request', 'Введите имя преподавателя');
  if (!LOGIN_RE.test(login)) throw new BackendError('bad_request', 'Логин: от 3 до 30 знаков, только латинские буквы, цифры, точка, дефис');
  if (BOOTSTRAP_ADMINS.some((a) => a.username === login)) throw new BackendError('user_exists', 'Этот логин занят админом');
  if (input.password.length < 8) throw new BackendError('weak_password', 'Пароль: минимум 8 знаков');
  if (!input.cols.length) throw new BackendError('bad_request', 'Выберите хотя бы один предмет или сборник');
  const email = teacherEmail(login);
  try {
    await createAccountFor(email, input.password, (uid) => guard(async () => {
      const b = writeBatch(db());
      b.set(doc(db(), 'users', uid), {
        name, email, role: 'teacher', vipUntil: 0, createdAt: Date.now(), lastLoginAt: 0, lastActiveAt: 0,
        sessionAuthTime: 0, attemptsCount: 0, teacherCols: cleanCols(input.cols),
      });
      await b.commit();
    }));
  } catch (e) {
    if (e instanceof BackendError && e.code === 'user_exists') {
      throw new BackendError('user_exists', `Логин «${login}» уже занят. Если этого преподавателя удалили из админки, его вход остался в Firebase Console → Authentication: удалите его там или возьмите другой логин.`);
    }
    throw e;
  }
}

/** Какие сборники открыты преподавателю. Действует сразу, выходить ему не нужно. */
export async function setTeacherCols(userId: string, cols: readonly string[]): Promise<void> {
  return guard(async () => {
    const b = writeBatch(db());
    b.update(doc(db(), 'users', userId), { teacherCols: cleanCols(cols) });
    await b.commit();
  });
}

/** action: add (дней), set (до даты), revoke. Пишет и в журнал vipLog. */
export async function setVip(userId: string, action: 'add' | 'set' | 'revoke', value: number | string | null, admin: { id: string; name: string }): Promise<void> {
  return guard(async () => {
    const b = writeBatch(db());
    await addVipToBatch(b, userId, action, value, admin);
    await b.commit();
  });
}

/** Общая логика VIP: считает новую дату и кладёт в пакет обновление профиля и запись в vipLog. */
async function addVipToBatch(
  b: WriteBatch, userId: string, action: 'add' | 'set' | 'revoke', value: number | string | null, admin: { id: string; name: string },
): Promise<number> {
  {
    const ref = doc(db(), 'users', userId);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new BackendError('not_found', 'Пользователь не найден');
    const now = Date.now();
    let until = 0;
    if (action === 'add') {
      const days = Math.floor(Number(value));
      if (!(days >= 1 && days <= 3650)) throw new BackendError('bad_days', 'Количество дней: от 1 до 3650');
      until = Math.max(now, Number(snap.data().vipUntil) || 0) + days * DAY;
    } else if (action === 'set') {
      until = new Date(String(value)).getTime();
      if (!Number.isFinite(until) || until < now) throw new BackendError('bad_date', 'Дата должна быть в будущем');
    }
    b.update(ref, { vipUntil: until });
    b.set(doc(collection(db(), 'vipLog')), { userId, adminId: admin.id, adminName: admin.name, action, vipUntil: until, createdAt: now });
    return until;
  }
}

// ---------- жалобы на вопросы ----------
export interface AdmReport {
  id: string;
  email: string;
  qid: string;
  colId: string;
  kind: string;
  comment: string;
  questionText: string;
  createdAt: number;
}

/** Открытые жалобы (новые — первыми). Без составного индекса: фильтр по статусу, сортировка в браузере. */
export async function listOpenReports(): Promise<AdmReport[]> {
  return guard(async () => {
    const snap = await getDocs(query(collection(db(), 'questionReports'), where('status', '==', 'open'), limit(300)));
    return snap.docs
      .map((d) => {
        const v = d.data();
        const ts = v.createdAt as { toMillis?: () => number } | undefined;
        return {
          id: d.id, email: String(v.email || ''), qid: String(v.qid || ''), colId: String(v.colId || ''),
          kind: String(v.kind || 'other'), comment: String(v.comment || ''), questionText: String(v.questionText || ''),
          createdAt: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : 0,
        };
      })
      .sort((a, b) => b.createdAt - a.createdAt);
  });
}

/** «Решено»: жалоба уходит из списка (документ остаётся — по нему считается дневной лимит). */
export async function resolveReport(id: string, admin: { id: string }): Promise<void> {
  return guard(async () => {
    const b = writeBatch(db());
    b.update(doc(db(), 'questionReports', id), { status: 'resolved', resolvedAt: serverTimestamp(), resolvedBy: admin.id });
    await b.commit();
  });
}

// ---------- заявки «Я оплатил» ----------
export interface AdmPaymentRequest {
  uid: string;
  email: string;
  /** Сумма, которую человек перевёл по Kaspi QR (у старых заявок — 0). */
  amount: number;
  createdAt: number;
}

/** Срок VIP по заявке «Я оплатил». */
export const PAYMENT_VIP_DAYS = 30;

/** Заявки, ждущие проверки (старые — первыми). Сортируем в браузере: так не нужен составной индекс. */
export async function listPendingPaymentRequests(): Promise<AdmPaymentRequest[]> {
  return guard(async () => {
    const snap = await getDocs(query(collection(db(), 'paymentRequests'), where('status', '==', 'pending'), limit(200)));
    return snap.docs
      .map((d) => {
        const v = d.data();
        const ts = v.createdAt as { toMillis?: () => number } | undefined;
        return { uid: d.id, email: String(v.email || ''), amount: Number(v.amount) || 0, createdAt: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : 0 };
      })
      .sort((a, b) => a.createdAt - b.createdAt);
  });
}

/** Одобрить: VIP +30 дней (как «+30 дн.» во вкладке пользователей, с записью в vipLog) и закрыть заявку — одним пакетом. */
export async function approvePaymentRequest(userId: string, admin: { id: string; name: string }): Promise<void> {
  return guard(async () => {
    const b = writeBatch(db());
    // Свой профиль админ менять не может (firestore.rules), да и доступ у него и так полный: только закрываем заявку
    if (userId !== admin.id) await addVipToBatch(b, userId, 'add', PAYMENT_VIP_DAYS, admin);
    b.update(doc(db(), 'paymentRequests', userId), { status: 'approved', resolvedAt: serverTimestamp(), resolvedBy: admin.id });
    await b.commit();
  });
}

/** Отклонить заявку (перевода не нашли). Пользователь увидит статус и сможет подать новую. */
export async function rejectPaymentRequest(userId: string, admin: { id: string }): Promise<void> {
  return guard(async () => {
    const b = writeBatch(db());
    b.update(doc(db(), 'paymentRequests', userId), { status: 'rejected', resolvedAt: serverTimestamp(), resolvedBy: admin.id });
    await b.commit();
  });
}

// ---------- рейтинг групп ----------
export interface AdmRatedGroup extends GroupRating { id: string }
const RATING_LIMIT = 50;

/** Группы недели по местам и все скрытые. Скрытые ищем отдельно: у них rank = 0. */
export async function listRatedGroups(): Promise<{ shown: AdmRatedGroup[]; hidden: AdmRatedGroup[] }> {
  return guard(async () => {
    const table = collection(db(), 'groupRating');
    const [shown, hidden] = await Promise.all([
      getDocs(query(table, where('rank', '>', weekRankFloor()), orderBy('rank', 'desc'), limit(RATING_LIMIT))),
      getDocs(query(table, where('hidden', '==', true), limit(200))),
    ]);
    const rows = (s: typeof shown) => s.docs.map((d) => ({ ...(d.data() as GroupRating), id: d.id }));
    return { shown: rows(shown), hidden: rows(hidden) };
  });
}

/** Скрыть группу из общего рейтинга или вернуть. Вернуть обратно сама группа не может: не дают правила. */
export async function setGroupHidden(groupId: string, hide: boolean): Promise<void> {
  return guard(async () => {
    const ref = doc(db(), 'groupRating', groupId);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new BackendError('not_found', 'Группы уже нет в рейтинге');
    const b = writeBatch(db());
    b.update(ref, hide ? { hidden: true, rank: 0 } : { hidden: deleteField(), rank: rankOf(snap.data() as GroupRating) });
    await b.commit();
  });
}

// ---------- группы ----------
/** Группы, старший которых нажал «Я оплатил» (старые заявки — первыми). */
export async function listPendingGroups(): Promise<(Group & { requestedAt: number })[]> {
  return guard(async () => {
    const snap = await getDocs(query(collection(db(), 'groups'), where('payStatus', '==', 'pending'), limit(200)));
    return snap.docs
      .map((d) => {
        const ts = d.data().requestedAt as { toMillis?: () => number } | undefined;
        return { ...groupFromDoc(d.id, d.data()), requestedAt: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : 0 };
      })
      .sort((a, b) => a.requestedAt - b.requestedAt);
  });
}

/**
 * Оплата группы пришла: срок группы +30 дней и VIP +30 дней каждому, кто уже вступил, — одним пакетом.
 * Кто вступит позже, получит VIP сам до конца срока группы. Удалённые аккаунты пропускаем.
 * Себя админ тоже пропускает: правила не дают менять свой профиль, и из-за одной такой записи отклонялся весь пакет.
 */
export async function approveGroupPayment(groupId: string, admin: { id: string; name: string }): Promise<void> {
  return guard(async () => {
    const ref = doc(db(), 'groups', groupId);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new BackendError('not_found', 'Группа не найдена');
    const g = groupFromDoc(groupId, snap.data());
    if (g.payStatus !== 'pending') throw new BackendError('bad_request', 'Заявка уже рассмотрена');
    const b = writeBatch(db());
    for (const uid of g.memberIds) {
      if (uid === admin.id) continue;
      try {
        await addVipToBatch(b, uid, 'add', PAYMENT_VIP_DAYS, admin);
      } catch (e) {
        if (!(e instanceof BackendError && e.code === 'not_found')) throw e;
      }
    }
    b.update(ref, {
      payStatus: 'approved', paidUntil: Math.max(Date.now(), g.paidUntil) + PAYMENT_VIP_DAYS * DAY,
      resolvedAt: serverTimestamp(), resolvedBy: admin.id,
    });
    await b.commit();
  });
}

/** Перевода за группу не нашли. Старший увидит отказ и сможет подать заявку снова. */
export async function rejectGroupPayment(groupId: string, admin: { id: string }): Promise<void> {
  return guard(async () => {
    const b = writeBatch(db());
    b.update(doc(db(), 'groups', groupId), { payStatus: 'rejected', resolvedAt: serverTimestamp(), resolvedBy: admin.id });
    await b.commit();
  });
}

/** Назначить или снять админа (role в профиле). adminRevoked пишется для совместимости со старыми правилами. */
export async function setRole(userId: string, role: 'student' | 'admin'): Promise<void> {
  return guard(async () => {
    if (userId === fb().auth.currentUser?.uid) throw new BackendError('self_demote', 'Нельзя менять права самому себе');
    const b = writeBatch(db());
    b.update(doc(db(), 'users', userId), { role, adminRevoked: role !== 'admin' });
    await b.commit();
  });
}

/** «Выйти на всех устройствах»: сбрасываем отметку текущего устройства — правила перестают пускать его токен.
 *  sessionsRevokedAt (время сервера): уже выданные токены не смогут вернуть себе сессию — только новый вход. */
export async function logoutEverywhere(userId: string): Promise<void> {
  return guard(async () => {
    const b = writeBatch(db());
    b.update(doc(db(), 'users', userId), { sessionAuthTime: 0, sessionsRevokedAt: serverTimestamp() });
    await b.commit();
  });
}

/**
 * Бан / разбан. При бане ещё и обнуляем отметку устройства — сеанс сразу перестаёт пускаться.
 * Запись попадает в журнал vipLog (action ban / unban), чтобы было видно, кто забанил.
 */
export async function setBan(userId: string, banned: boolean, admin: { id: string; name: string }): Promise<void> {
  return guard(async () => {
    if (userId === fb().auth.currentUser?.uid) throw new BackendError('self_ban', 'Нельзя забанить самого себя');
    const ref = doc(db(), 'users', userId);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new BackendError('not_found', 'Пользователь не найден');
    if (banned && toServerUser(userId, snap.data()).role === 'admin') {
      throw new BackendError('ban_admin', 'Это админ. Сначала снимите с него права админа.');
    }
    const now = Date.now();
    const b = writeBatch(db());
    b.update(ref, banned ? { banned: true, bannedAt: now, sessionAuthTime: 0, sessionsRevokedAt: serverTimestamp() } : { banned: false, bannedAt: 0 });
    b.set(doc(collection(db(), 'vipLog')), {
      userId, adminId: admin.id, adminName: admin.name, action: banned ? 'ban' : 'unban',
      vipUntil: Number(snap.data().vipUntil) || 0, createdAt: now,
    });
    await b.commit();
  });
}

/**
 * Удалить пользователя: профиль, результаты, жалобы и отклонённую заявку. Журнал vipLog и заявки об оплате остаются.
 * Аккаунт входа (Firebase Authentication) из браузера удалить нельзя — только в консоли Firebase.
 * Если человек войдёт снова, у него создастся пустой профиль без VIP.
 */
export async function deleteUser(userId: string): Promise<void> {
  return guard(async () => {
    if (userId === fb().auth.currentUser?.uid) throw new BackendError('self_delete', 'Нельзя удалить самого себя');
    const ref = doc(db(), 'users', userId);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new BackendError('not_found', 'Пользователь не найден');
    if (toServerUser(userId, snap.data()).role === 'admin') {
      throw new BackendError('delete_admin', 'Это админ. Сначала снимите с него права админа.');
    }
    const attempts = await getDocs(query(collection(db(), 'attempts'), where('userId', '==', userId)));
    await inBatches(attempts.docs, 400, (b, d) => b.delete(d.ref));
    const reports = await getDocs(query(collection(db(), 'questionReports'), where('uid', '==', userId)));
    await inBatches(reports.docs, 400, (b, d) => b.delete(d.ref));
    const request = await getDoc(doc(db(), 'paymentRequests', userId));
    const b = writeBatch(db());
    b.delete(ref);
    b.delete(doc(db(), 'reminderPrefs', userId));
    if (request.data()?.status === 'rejected') b.delete(request.ref);
    // строка в таблице группы
    const groupId = String(snap.data().groupId || '');
    const stats = groupId ? await getDoc(doc(db(), 'groupStats', groupId)) : null;
    if (stats?.data()?.members?.[userId]) b.update(stats.ref, new FieldPath('members', userId), deleteField());
    await b.commit();
  });
}

// ---------- сборники ----------
export async function listCollectionsAndBundles(): Promise<{ collections: AdmCollection[]; bundles: AdmBundle[] }> {
  return guard(async () => {
    const [cs, bs] = await Promise.all([getDocs(collection(db(), 'collections')), getDocs(collection(db(), 'bundles'))]);
    const order = (a: DocumentData, b: DocumentData) =>
      Number(Boolean(b.isFree)) - Number(Boolean(a.isFree)) || (a.position || 0) - (b.position || 0) || (a.createdAt || 0) - (b.createdAt || 0);
    const bundlesRaw = bs.docs.map((d) => ({ id: d.id, ...d.data() }) as DocumentData).sort(order);
    const used: Record<string, string[]> = {};
    for (const b of bundlesRaw) for (const id of b.collectionIds || []) (used[id] ||= []).push(String(b.title));
    const collections = cs.docs
      .map((d) => ({ id: d.id, ...d.data() }) as DocumentData)
      .sort(order)
      .map((c) => ({
        id: String(c.id),
        title: { ru: c.title?.ru || '', kk: c.title?.kk || '', en: c.title?.en || '' },
        isFree: Boolean(c.isFree) && !c.subject,
        questionCount: Number(c.questionCount) || 0,
        usedInBundles: used[c.id] || [],
        needsReview: Number(c.needsReview) || 0,
        hidden: c.hidden === true,
        subject: String(c.subject || ''),
        hiddenSets: Array.isArray(c.hiddenSets) ? c.hiddenSets.map(Number) : [],
      }));
    const counts = Object.fromEntries(collections.map((c) => [c.id, c.questionCount]));
    const bundles = bundlesRaw.map((b) => ({
      id: String(b.id),
      title: String(b.title || ''),
      isFree: Boolean(b.isFree),
      collectionIds: (b.collectionIds || []) as string[],
      questionCount: ((b.collectionIds || []) as string[]).reduce((s, id) => s + (counts[id] || 0), 0),
    }));
    return { collections, bundles };
  });
}

async function nextPosition(coll: 'collections' | 'bundles'): Promise<number> {
  const snap = await getDocs(collection(db(), coll));
  return snap.docs.reduce((m, d) => Math.max(m, Number(d.data().position) || 0), 0) + 1;
}

export async function createCollection(title: { ru: string; kk: string }, isFree: boolean, fillRandom: boolean): Promise<void> {
  return guard(async () => {
    const ru = title.ru.trim().slice(0, 120);
    const kk = title.kk.trim().slice(0, 120) || ru;
    if (!ru && !kk) throw new BackendError('bad_title', 'Введите название');
    const ref = doc(collection(db(), 'collections'));
    const now = Date.now();
    let picked: DocumentData[] = [];
    if (fillRandom) {
      // «Пробник из банка»: копия случайных вопросов из платных сборников (без пометки «проверить ответ»)
      const cs = await getDocs(query(collection(db(), 'collections'), where('isFree', '==', false)));
      const all: DocumentData[] = [];
      for (const c of cs.docs) {
        if (c.data().subject) continue; // предметы в симуляторы не идут, и читать 1600 вопросов незачем
        const qs = await getDocs(collection(db(), 'collections', c.id, 'questions'));
        qs.docs.forEach((q) => {
          const d = q.data();
          if (!d.needsReview) all.push(d);
        });
      }
      for (let i = all.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [all[i], all[j]] = [all[j], all[i]];
      }
      picked = all.slice(0, COLLECTION_SIZE);
    }
    const b = writeBatch(db());
    b.set(ref, {
      title: { ru: ru || kk, kk, en: ru || kk }, language: 'kk+ru', isFree, inFreeBundle: false,
      position: await nextPosition('collections'), createdAt: now, questionCount: picked.length, needsReview: 0,
    });
    picked.forEach((q, i) => {
      b.set(doc(collection(db(), 'collections', ref.id, 'questions')), {
        position: i + 1, correct: q.correct, image: q.image || '', translations: q.translations,
        needsReview: false, source: q.source || '', createdAt: now,
      });
    });
    await b.commit();
  });
}

export async function updateCollection(id: string, patch: { title?: { ru: string; kk: string }; isFree?: boolean; hidden?: boolean }): Promise<void> {
  return guard(async () => {
    const ref = doc(db(), 'collections', id);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new BackendError('not_found', 'Сборник не найден');
    const upd: DocumentData = {};
    if (patch.title) {
      const old = snap.data().title || {};
      const ru = patch.title.ru.trim().slice(0, 120) || old.ru;
      const kk = patch.title.kk.trim().slice(0, 120) || old.kk;
      upd.title = { ru, kk, en: ru };
    }
    if (typeof patch.isFree === 'boolean') upd.isFree = patch.isFree;
    if (typeof patch.hidden === 'boolean') upd.hidden = patch.hidden;
    const b = writeBatch(db());
    b.update(ref, upd);
    await b.commit();
  });
}

/** Скрыть или открыть один сборник по 20 внутри предмета (from - номер первого вопроса). */
export async function setSubjectSetHidden(colId: string, from: number, hidden: boolean): Promise<void> {
  return guard(async () => {
    const b = writeBatch(db());
    b.update(doc(db(), 'collections', colId), { hiddenSets: hidden ? arrayUnion(from) : arrayRemove(from) });
    await b.commit();
  });
}

export async function deleteCollection(id: string): Promise<void> {
  return guard(async () => {
    const bundles = await getDocs(collection(db(), 'bundles'));
    const usedBy = bundles.docs.filter((b) => (b.data().collectionIds || []).includes(id)).map((b) => b.data().title);
    if (usedBy.length) throw new BackendError('in_use', `Сборник входит в симулятор: ${usedBy.join(', ')}. Сначала удалите симулятор.`);
    const qs = await getDocs(collection(db(), 'collections', id, 'questions'));
    await inBatches(qs.docs, 400, (b, d) => b.delete(d.ref));
    const b = writeBatch(db());
    b.delete(doc(db(), 'collections', id));
    await b.commit();
  });
}

// ---------- вопросы ----------
/** Вопросы сборника. Заодно чинит счётчики на документе сборника, если они разошлись. */
export async function listQuestions(colId: string): Promise<AdmQuestion[]> {
  return guard(async () => {
    const snap = await getDocs(query(collection(db(), 'collections', colId, 'questions'), orderBy('position')));
    const list = snap.docs.map((d) => {
      const x = d.data();
      return {
        id: d.id, correct: Number(x.correct) || 0, image: String(x.image || ''), translations: x.translations || {},
        needsReview: Boolean(x.needsReview), source: String(x.source || ''),
      };
    });
    const colRef = doc(db(), 'collections', colId);
    const col = await getDoc(colRef);
    const review = list.filter((q) => q.needsReview).length;
    if (col.exists() && (col.data().questionCount !== list.length || col.data().needsReview !== review)) {
      const b = writeBatch(db());
      b.update(colRef, { questionCount: list.length, needsReview: review });
      await b.commit();
    }
    return list;
  });
}

export async function addQuestions(colId: string, raw: QuestionInput[]): Promise<number> {
  return guard(async () => {
    if (!raw.length) throw new BackendError('empty', 'Нет вопросов');
    const cleaned = raw.map((q, i) => {
      try {
        return cleanQuestion(q);
      } catch (e) {
        throw new BackendError('bad_question', `Вопрос ${i + 1}: ${(e as Error).message}`);
      }
    });
    const colRef = doc(db(), 'collections', colId);
    const existing = await getDocs(collection(db(), 'collections', colId, 'questions'));
    const have = existing.size;
    const isSubject = Boolean((await getDoc(colRef)).data()?.subject);
    if (!isSubject && have + cleaned.length > COLLECTION_SIZE) {
      throw new BackendError('collection_full', `В сборнике максимум ${COLLECTION_SIZE} вопросов: сейчас ${have}, добавляете ${cleaned.length}. Создайте ещё один сборник.`);
    }
    const maxPos = existing.docs.reduce((m, d) => Math.max(m, Number(d.data().position) || 0), 0);
    const now = Date.now();
    const b = writeBatch(db());
    cleaned.forEach((q, i) => b.set(doc(collection(db(), 'collections', colId, 'questions')), { ...q, position: maxPos + i + 1, createdAt: now }));
    b.update(colRef, { questionCount: have + cleaned.length, needsReview: increment(cleaned.filter((q) => q.needsReview).length) });
    await b.commit();
    return cleaned.length;
  });
}

/**
 * Дополнение к готовым сборникам (src/data/seed/append-*.json): вопросы встают в конец, старые не меняются.
 * move переносит вопрос в другой предмет (ищем по русскому тексту) с тем же id: там он встаёт в конец,
 * а в старом предмете остаётся пропуск номера, поэтому его сборники по 20 не сдвигаются.
 */
export interface AppendFile {
  format: 'protocol75-append';
  add?: Record<string, QuestionInput[]>;
  move?: { from: string; to: string; ru: string }[];
}

const ruOf = (d: unknown): string => String((d as DocumentData)?.translations?.ru?.text ?? '').trim();

/** Вопросы, которые уже на месте (тот же русский текст), пропускает: после обрыва файл можно выбрать ещё раз. */
export async function appendFile(file: AppendFile): Promise<{ collections: number; questions: number; moved: number }> {
  return guard(async () => {
    const entries = Object.entries(file.add || {});
    const moves = Array.isArray(file.move) ? file.move : [];
    if (!entries.length && !moves.length) throw new BackendError('bad_file', 'В файле нет вопросов');
    const loaded = new Map<string, Docs>();
    const load = async (colId: string): Promise<Docs> => {
      let docs = loaded.get(colId);
      if (!docs) {
        if (!(await getDoc(doc(db(), 'collections', colId))).exists()) throw new BackendError('not_found', `Нет сборника ${colId}`);
        docs = (await getDocs(collection(db(), 'collections', colId, 'questions'))).docs;
        loaded.set(colId, docs);
      }
      return docs;
    };
    // весь файл проверяем до первой записи
    const todo: [string, QuestionInput[]][] = [];
    for (const [colId, list] of entries) {
      const have = new Set((await load(colId)).map((d) => ruOf(d.data())));
      const fresh = list.filter((q) => !have.has((cleanQuestion(q).translations.ru?.text ?? '').trim()));
      if (fresh.length) todo.push([colId, fresh]);
    }
    const moveTodo: { from: string; to: string; src: Docs[number] }[] = [];
    for (const m of moves) {
      const ru = String(m.ru ?? '').trim();
      const src = (await load(m.from)).find((d) => ruOf(d.data()) === ru);
      const there = (await load(m.to)).some((d) => ruOf(d.data()) === ru);
      if (src && !there) moveTodo.push({ from: m.from, to: m.to, src });
      else if (src && there) throw new BackendError('bad_file', `Вопрос уже есть в ${m.to}: «${ru.slice(0, 60)}…»`);
      else if (!there) throw new BackendError('not_found', `Для переноса не найден вопрос в ${m.from}: «${ru.slice(0, 60)}…»`);
    }
    let questions = 0;
    for (const [colId, list] of todo) questions += await addQuestions(colId, list);
    const touched = new Set(todo.map(([c]) => c));
    // номера в новом месте берём после вопросов из add
    const maxPos = new Map<string, number>();
    for (const m of moveTodo) {
      if (maxPos.has(m.to)) continue;
      const docs = (await getDocs(collection(db(), 'collections', m.to, 'questions'))).docs;
      maxPos.set(m.to, docs.reduce((a, d) => Math.max(a, Number(d.data().position) || 0), 0));
    }
    for (let i = 0; i < moveTodo.length; i += 100) {
      const b = writeBatch(db());
      const delta = new Map<string, { n: number; review: number }>();
      const bump = (colId: string, n: number, review: number) => {
        const v = delta.get(colId) ?? { n: 0, review: 0 };
        delta.set(colId, { n: v.n + n, review: v.review + review });
        touched.add(colId);
      };
      for (const m of moveTodo.slice(i, i + 100)) {
        const data = m.src.data() as DocumentData;
        const pos = (maxPos.get(m.to) ?? 0) + 1;
        maxPos.set(m.to, pos);
        b.set(doc(db(), 'collections', m.to, 'questions', m.src.id), { ...data, position: pos });
        b.delete(m.src.ref);
        const review = data.needsReview ? 1 : 0;
        bump(m.to, 1, review);
        bump(m.from, -1, -review);
      }
      delta.forEach((v, colId) => b.update(doc(db(), 'collections', colId), { questionCount: increment(v.n), needsReview: increment(v.review) }));
      await b.commit();
    }
    return { collections: touched.size, questions, moved: moveTodo.length };
  });
}

export async function updateQuestion(colId: string, qid: string, raw: QuestionInput): Promise<void> {
  return guard(async () => {
    const ref = doc(db(), 'collections', colId, 'questions', qid);
    const old = await getDoc(ref);
    if (!old.exists()) throw new BackendError('not_found', 'Вопрос не найден');
    const c = cleanQuestion(raw);
    const delta = Number(c.needsReview) - Number(Boolean(old.data().needsReview));
    const b = writeBatch(db());
    b.update(ref, { correct: c.correct, image: c.image, translations: c.translations, needsReview: c.needsReview });
    if (delta) b.update(doc(db(), 'collections', colId), { needsReview: increment(delta) });
    await b.commit();
  });
}

export async function deleteQuestion(colId: string, qid: string): Promise<void> {
  return guard(async () => {
    const ref = doc(db(), 'collections', colId, 'questions', qid);
    const old = await getDoc(ref);
    if (!old.exists()) throw new BackendError('not_found', 'Вопрос не найден');
    const b = writeBatch(db());
    b.delete(ref);
    b.update(doc(db(), 'collections', colId), { questionCount: increment(-1), needsReview: increment(old.data().needsReview ? -1 : 0) });
    await b.commit();
  });
}

// ---------- симуляторы ----------
/**
 * Вопросы сборника из бесплатного симулятора должны читаться всеми (правила смотрят на inFreeBundle).
 * Пересчитываем флаг у всех сборников после любого изменения симуляторов.
 */
async function syncFreeBundleFlags(): Promise<void> {
  const [cs, bs] = await Promise.all([getDocs(collection(db(), 'collections')), getDocs(collection(db(), 'bundles'))]);
  const free = new Set<string>();
  bs.docs.forEach((b) => {
    if (b.data().isFree) (b.data().collectionIds || []).forEach((id: string) => free.add(id));
  });
  const changed = cs.docs.filter((c) => Boolean(c.data().inFreeBundle) !== free.has(c.id));
  await inBatches(changed, 400, (b, c) => b.update(c.ref, { inFreeBundle: free.has(c.id) }));
}

async function checkBundleCollections(ids: string[]): Promise<void> {
  if (ids.length !== EXAM_BUNDLE_PARTS) throw new BackendError('bad_bundle', `Выберите ${EXAM_BUNDLE_PARTS} сборника`);
  if (new Set(ids).size !== ids.length) throw new BackendError('bad_bundle', 'Сборники не должны повторяться');
  for (const id of ids) {
    const snap = await getDoc(doc(db(), 'collections', id));
    if (!snap.exists()) throw new BackendError('bad_bundle', 'Сборник не найден');
    if (snap.data().subject) throw new BackendError('bad_bundle', 'Симулятор собирается из сборников по 50, а не из предметов');
  }
}

export async function createBundle(title: string, collectionIds: string[], isFree: boolean): Promise<void> {
  return guard(async () => {
    const t = title.trim().slice(0, 120);
    if (!t) throw new BackendError('bad_title', 'Введите название');
    await checkBundleCollections(collectionIds);
    const b = writeBatch(db());
    b.set(doc(collection(db(), 'bundles')), { title: t, collectionIds, isFree, position: await nextPosition('bundles'), createdAt: Date.now() });
    await b.commit();
    await syncFreeBundleFlags();
  });
}

export async function updateBundle(id: string, patch: { title?: string; isFree?: boolean }): Promise<void> {
  return guard(async () => {
    const upd: DocumentData = {};
    if (patch.title !== undefined) {
      const t = patch.title.trim().slice(0, 120);
      if (!t) throw new BackendError('bad_title', 'Введите название');
      upd.title = t;
    }
    if (typeof patch.isFree === 'boolean') upd.isFree = patch.isFree;
    const b = writeBatch(db());
    b.update(doc(db(), 'bundles', id), upd);
    await b.commit();
    await syncFreeBundleFlags();
  });
}

export async function deleteBundle(id: string): Promise<void> {
  return guard(async () => {
    const b = writeBatch(db());
    b.delete(doc(db(), 'bundles', id));
    await b.commit();
    await syncFreeBundleFlags();
  });
}

// ---------- стартовый банк ----------
export interface SeedFile {
  collections: { id: string; title: string | Record<string, string>; language: string; isFree: boolean }[];
  questions: { collectionIds: string[]; correct: number; image?: string; translations: unknown; needsReview?: boolean; source?: string }[];
  examBundles: { id: string; title: string; collectionIds: string[]; isFree: boolean }[];
}

/**
 * Загрузить стартовый банк в пустой Firestore: 12 сборников, 585 вопросов, 3 симулятора.
 * Файл (src/data/seed/seed.json) админ выбирает со своего компьютера: в сборку сайта он НЕ входит —
 * иначе платные вопросы мог бы скачать любой с surge.
 */
export async function importSeed(seed: SeedFile): Promise<number> {
  return guard(async () => {
    if (!Array.isArray(seed?.collections) || !Array.isArray(seed?.questions) || !Array.isArray(seed?.examBundles)) {
      throw new BackendError('bad_seed', 'Это не файл банка вопросов. Выберите src/data/seed/seed.json.');
    }
    const existing = await getDocs(query(collection(db(), 'collections'), limit(1)));
    if (!existing.empty) throw new BackendError('not_empty', 'Сборники уже есть — стартовый банк загружается только в пустую базу.');
    const now = Date.now();
    const pos: Record<string, number> = {};
    const review: Record<string, number> = {};
    const questions = seed.questions.map((q) => {
      const cid = q.collectionIds[0];
      pos[cid] = (pos[cid] || 0) + 1;
      if (q.needsReview) review[cid] = (review[cid] || 0) + 1;
      return { cid, id: `q${String(pos[cid]).padStart(3, '0')}`, data: {
        position: pos[cid], correct: q.correct, image: q.image || '', translations: q.translations,
        needsReview: Boolean(q.needsReview), source: q.source || '', createdAt: now,
      } };
    });
    const freeInBundles = new Set(seed.examBundles.filter((b) => b.isFree).flatMap((b) => b.collectionIds));
    const b0 = writeBatch(db());
    seed.collections.forEach((c, i) => {
      const t = typeof c.title === 'string' ? { ru: c.title, kk: c.title, en: c.title } : c.title;
      b0.set(doc(db(), 'collections', c.id), {
        title: { ru: t.ru || '', kk: t.kk || '', en: t.en || '' }, language: c.language || 'kk+ru', isFree: Boolean(c.isFree),
        inFreeBundle: freeInBundles.has(c.id), position: i, createdAt: now, questionCount: pos[c.id] || 0, needsReview: review[c.id] || 0,
      });
    });
    seed.examBundles.forEach((bd, i) => {
      b0.set(doc(db(), 'bundles', bd.id), { title: bd.title, collectionIds: bd.collectionIds, isFree: Boolean(bd.isFree), position: i, createdAt: now });
    });
    await b0.commit();
    // По 100 вопросов за пакет: в нескольких вопросах есть картинки, а пакет ограничен по размеру.
    await inBatches(questions, 100, (b, q) => b.set(doc(db(), 'collections', q.cid, 'questions', q.id), q.data));
    return questions.length;
  });
}

/**
 * Файл с новыми сборниками (готовит Claude из Word: вопросы сразу на ҚАЗ и RU, сверенные между собой).
 * В отличие от стартового банка грузится в непустую базу: сборники добавляются после существующих.
 * Как и seed.json, в сборку сайта не входит — админ выбирает файл со своего компьютера.
 */
export interface CollectionsFile {
  format: 'protocol75-collections';
  /** Метка файла: второй раз тот же файл не загрузится (метка пишется в каждый созданный сборник). */
  importId: string;
  /** Основа названия: «Сборник» → «Сборник 12», «Сборник 13»… (номер — следом за платными сборниками в базе). */
  title: { ru: string; kk: string; en: string };
  collections: { questions: QuestionInput[] }[];
}

export async function importCollectionsFile(file: CollectionsFile): Promise<{ collections: number; questions: number }> {
  return guard(async () => {
    if (file?.format !== 'protocol75-collections' || !Array.isArray(file.collections) || !file.importId || !file.title?.ru) {
      throw new BackendError('bad_file', 'Это не файл со сборниками (нужен файл .json, который подготовил Claude).');
    }
    // заранее проверяем все вопросы: если в файле ошибка, в базу не пишется ничего
    const cleaned = file.collections.map((c, ci) => {
      if (!Array.isArray(c.questions) || !c.questions.length) throw new BackendError('bad_file', `Сборник ${ci + 1} в файле пустой`);
      if (c.questions.length > COLLECTION_SIZE) throw new BackendError('bad_file', `В сборнике ${ci + 1} больше ${COLLECTION_SIZE} вопросов`);
      return c.questions.map((q, qi) => {
        try {
          return cleanQuestion(q);
        } catch (e) {
          throw new BackendError('bad_question', `Сборник ${ci + 1}, вопрос ${qi + 1}: ${(e as Error).message}`);
        }
      });
    });
    const all = await getDocs(collection(db(), 'collections'));
    if (all.docs.some((d) => d.data().importId === file.importId)) {
      throw new BackendError('already_imported', 'Этот файл уже загружен — сборники из него есть в базе.');
    }
    let position = all.docs.reduce((m, d) => Math.max(m, Number(d.data().position) || 0), 0);
    let number = all.docs.filter((d) => !d.data().isFree && !d.data().subject).length;
    const now = Date.now();
    let total = 0;
    // один сборник = один пакет (сборник + до 50 вопросов): при обрыве сети не останется сборника без вопросов
    for (const qs of cleaned) {
      position += 1;
      number += 1;
      const ref = doc(collection(db(), 'collections'));
      const b = writeBatch(db());
      b.set(ref, {
        title: { ru: `${file.title.ru} ${number}`, kk: `${file.title.kk || file.title.ru} ${number}`, en: `${file.title.en || file.title.ru} ${number}` },
        language: 'kk+ru', isFree: false, inFreeBundle: false, position, createdAt: now,
        questionCount: qs.length, needsReview: qs.filter((q) => q.needsReview).length, importId: file.importId,
      });
      qs.forEach((q, i) => b.set(doc(ref, 'questions', `q${String(i + 1).padStart(3, '0')}`), { ...q, position: i + 1, createdAt: now }));
      await b.commit();
      total += qs.length;
    }
    return { collections: cleaned.length, questions: total };
  });
}

/** Файл с вопросами по предметам (src/data/seed/subjects-*.json, в сборку сайта не входит). */
export interface SubjectsFile {
  format: 'protocol75-subjects';
  importId: string;
  /** subject - ключ из src/shared/subjects.ts. isFree - отдельная часть предмета («…-free»), сейчас тоже по подписке. */
  subjects: { subject: string; isFree?: boolean; questions: QuestionInput[] }[];
}

/**
 * Загрузить предметы Мини-НЦНЭ. Сам сборник пишется после всех своих вопросов, поэтому при обрыве сети недогруженный
 * предмет студенты не увидят. Тот же файл можно выбрать ещё раз: готовые предметы пропускаются, остальные догружаются.
 */
export async function importSubjectsFile(file: SubjectsFile, onProgress: (done: number, all: number) => void = () => {}): Promise<{ collections: number; questions: number }> {
  return guard(async () => {
    if (file?.format !== 'protocol75-subjects' || !Array.isArray(file.subjects) || !file.subjects.length || !file.importId) {
      throw new BackendError('bad_file', 'Это не файл с предметами (нужен subjects-….json).');
    }
    const list = file.subjects.map((s) => {
      const subj = subjectByKey(s.subject);
      if (!subj) throw new BackendError('bad_file', `Неизвестный предмет: ${s.subject}`);
      if (!Array.isArray(s.questions) || !s.questions.length) throw new BackendError('bad_file', `«${subj.name.ru}»: нет вопросов`);
      const questions = s.questions.map((q, i) => {
        try {
          return cleanQuestion(q);
        } catch (e) {
          throw new BackendError('bad_question', `«${subj.name.ru}», вопрос ${i + 1}: ${(e as Error).message}`);
        }
      });
      return { subj, isFree: Boolean(s.isFree), id: `subj-${subj.key}${s.isFree ? '-free' : ''}`, questions };
    });
    if (new Set(list.map((s) => s.id)).size !== list.length) throw new BackendError('bad_file', 'Предмет в файле повторяется');
    const all = await getDocs(collection(db(), 'collections'));
    const have = new Map(all.docs.map((d) => [d.id, d.data()]));
    const todo = list.filter((s) => !have.has(s.id));
    if (!todo.length) throw new BackendError('already_imported', 'Все предметы из этого файла уже есть в базе.');
    let position = all.docs.reduce((m, d) => Math.max(m, Number(d.data().position) || 0), 0);
    const total = todo.reduce((a, s) => a + s.questions.length, 0);
    const now = Date.now();
    let done = 0;
    for (const s of todo) {
      const ref = doc(db(), 'collections', s.id);
      const rows = s.questions.map((q, i) => ({ id: `q${String(i + 1).padStart(3, '0')}`, data: { ...q, position: i + 1, createdAt: now } }));
      await inBatches(rows, 100, (b, r) => b.set(doc(ref, 'questions', r.id), r.data));
      position += 1;
      const b = writeBatch(db());
      b.set(ref, {
        subject: s.subj.key, title: s.subj.name, language: 'kk+ru', isFree: false, inFreeBundle: false, position, createdAt: now,
        questionCount: rows.length, needsReview: s.questions.filter((q) => q.needsReview).length, importId: file.importId,
      });
      await b.commit();
      done += rows.length;
      onProgress(done, total);
    }
    return { collections: todo.length, questions: total };
  });
}

/** Полная замена банка (src/data/seed/bank-*.json, в сборку сайта не входит): предметы, пробник и симуляторы из одного файла. */
export interface BankFile {
  format: 'protocol75-bank';
  importId: string;
  trial: QuestionInput[];
  /** importId у предмета - своя метка: так в уже загруженном банке меняются только отдельные предметы. */
  subjects: { subject: string; importId?: string; questions: QuestionInput[] }[];
  /** В каждом EXAM_BUNDLE_PARTS * COLLECTION_SIZE вопросов. */
  exams: { title: string; questions: QuestionInput[] }[];
}

interface BankCol { id: string; importId?: string; head: DocumentData; questions: ReturnType<typeof cleanQuestion>[] }

/** Какие сборники и симуляторы будут в базе после замены. Ошибка в файле находится здесь, до любой записи. */
function planBank(file: BankFile): { cols: BankCol[]; bundles: { id: string; data: DocumentData }[] } {
  if (file?.format !== 'protocol75-bank' || !file.importId || !file.trial?.length || !file.subjects?.length || !Array.isArray(file.exams)) {
    throw new BackendError('bad_file', 'Это не файл банка (нужен bank-….json).');
  }
  const clean = (name: string, list: QuestionInput[]) => list.map((q, i) => {
    try {
      return cleanQuestion(q);
    } catch (e) {
      throw new BackendError('bad_question', `${name}, вопрос ${i + 1}: ${(e as Error).message}`);
    }
  });
  // id пробника и сборников симулятора прежние: на них ссылаются оферта (первые две двадцатки) и доступ преподавателей
  const cols: BankCol[] = [{
    id: 'seed-trial', head: { title: { ru: 'Пробный вариант', kk: 'Сынақ нұсқасы', en: 'Trial test' }, isFree: true }, questions: clean('Пробник', file.trial),
  }];
  const bundles = file.exams.map((e, i) => {
    if (e.questions?.length !== EXAM_BUNDLE_PARTS * COLLECTION_SIZE) throw new BackendError('bad_file', `${e.title}: нужно ${EXAM_BUNDLE_PARTS * COLLECTION_SIZE} вопросов`);
    const ids = Array.from({ length: EXAM_BUNDLE_PARTS }, (_, p) => {
      const n = i * EXAM_BUNDLE_PARTS + p + 1;
      const questions = clean(`${e.title}, часть ${p + 1}`, e.questions.slice(p * COLLECTION_SIZE, (p + 1) * COLLECTION_SIZE));
      cols.push({ id: `seed-col-${n}`, head: { title: { ru: `Сборник ${n}`, kk: `Жинақ ${n}`, en: `Collection ${n}` }, isFree: false }, questions });
      return `seed-col-${n}`;
    });
    return { id: `seed-exam-${i + 1}`, data: { title: String(e.title).slice(0, 120), collectionIds: ids, isFree: false, position: i } };
  });
  for (const s of file.subjects) {
    const subj = subjectByKey(s.subject);
    if (!subj || !s.questions?.length) throw new BackendError('bad_file', `Неизвестный или пустой предмет: ${s.subject}`);
    cols.push({ id: `subj-${subj.key}`, importId: s.importId, head: { subject: subj.key, title: subj.name, isFree: false }, questions: clean(subj.name.ru, s.questions) });
  }
  if (new Set(cols.map((c) => c.id)).size !== cols.length) throw new BackendError('bad_file', 'Предмет в файле повторяется');
  return { cols, bundles };
}

type Docs = Awaited<ReturnType<typeof getDocs>>['docs'];

/** Номер вопроса в базе: метка сборника и место в файле, «bank-2026-12-15-001». */
const questionId = (tag: string, n: number): string => `${tag.replace(/[^\w-]/g, '')}-${String(n + 1).padStart(3, '0')}`;

function backupJson(cols: Docs, bundles: Docs, questions: Map<string, Docs>): string {
  return JSON.stringify({
    format: 'protocol75-backup', createdAt: Date.now(),
    bundles: bundles.map((d) => ({ id: d.id, data: d.data() })),
    collections: [...questions].map(([id, list]) => ({
      id, data: cols.find((d) => d.id === id)?.data() ?? null, questions: list.map((q) => ({ id: q.id, data: q.data() })),
    })),
  });
}

/**
 * Заменить все вопросы сайта вопросами из файла. confirmBackup получает копию всей старой базы вопросов:
 * пока он не вернёт true, ничего не пишем и не удаляем.
 * Номера у новых вопросов другие (метка файла в начале): иначе чужие «ошибки», закладки и заметки со старых вопросов
 * прилипли бы к новым. При обрыве можно выбрать тот же файл ещё раз: готовые сборники (с importId) пропускаются.
 */
export async function replaceBank(
  file: BankFile,
  confirmBackup: (backup: string, questions: number) => boolean | Promise<boolean>,
  onProgress: (text: string) => void = () => {},
): Promise<{ collections: number; questions: number; deleted: number } | null> {
  return guard(async () => {
    const plan = planBank(file);
    const [cs, bs] = await Promise.all([getDocs(collection(db(), 'collections')), getDocs(collection(db(), 'bundles'))]);
    const old = new Map<string, Docs>();
    for (const c of cs.docs) {
      onProgress(`Читаю старые вопросы: ${old.size + 1} из ${cs.size} сборников.`);
      old.set(c.id, (await getDocs(collection(db(), 'collections', c.id, 'questions'))).docs);
    }
    // у предмета, который оборвался до записи самого сборника, вопросы без сборника тоже найдём и уберём
    for (const c of plan.cols) if (!old.has(c.id)) old.set(c.id, (await getDocs(collection(db(), 'collections', c.id, 'questions'))).docs);
    const tag = (c: BankCol) => c.importId || file.importId;
    const tags = new Map(plan.cols.map((c) => [c.id, tag(c)]));
    const ready = new Set(cs.docs.filter((d) => tags.has(d.id) && d.data().importId === tags.get(d.id)).map((d) => d.id));
    const count = [...old].reduce((a, [id, l]) => a + (ready.has(id) ? 0 : l.length), 0);
    if (!(await confirmBackup(backupJson(cs.docs, bs.docs, old), count))) return null;

    const now = Date.now();
    const total = plan.cols.reduce((a, c) => a + c.questions.length, 0);
    let done = 0;
    let deleted = 0;
    for (const [i, c] of plan.cols.entries()) {
      if (!ready.has(c.id)) {
        const ref = doc(db(), 'collections', c.id);
        const rows = c.questions.map((q, n) => ({ id: questionId(tag(c), n), data: { ...q, position: n + 1, createdAt: now } }));
        await inBatches(rows, 100, (b, r) => b.set(doc(ref, 'questions', r.id), r.data));
        const ids = new Set(rows.map((r) => r.id));
        const gone = old.get(c.id)!.filter((q) => !ids.has(q.id));
        await inBatches(gone, 400, (b, q) => b.delete(q.ref));
        deleted += gone.length;
        const b = writeBatch(db());
        b.set(ref, {
          ...c.head, language: 'kk+ru', inFreeBundle: false, position: i, createdAt: now,
          questionCount: rows.length, needsReview: c.questions.filter((q) => q.needsReview).length, importId: tag(c),
        });
        await b.commit();
      }
      done += c.questions.length;
      onProgress(`Загружено вопросов: ${done} из ${total}.`);
    }
    // симуляторы раньше старых сборников: иначе какое-то время они ссылались бы на удалённое
    const b = writeBatch(db());
    for (const x of plan.bundles) b.set(doc(db(), 'bundles', x.id), { ...x.data, createdAt: now });
    for (const x of bs.docs) if (!plan.bundles.some((p) => p.id === x.id)) b.delete(x.ref);
    await b.commit();
    const keep = new Set(plan.cols.map((c) => c.id));
    for (const c of cs.docs) {
      if (keep.has(c.id)) continue;
      const list = old.get(c.id)!;
      await inBatches(list, 400, (w, q) => w.delete(q.ref));
      const w = writeBatch(db());
      w.delete(c.ref);
      await w.commit();
      deleted += list.length;
      onProgress(`Новые вопросы загружены. Удаляю старые: ${deleted} из ${count}.`);
    }
    return { collections: plan.cols.length, questions: total, deleted };
  });
}

export interface BankUpdatePlan { changed: number; answers: number; missing: number }

/**
 * Обновить вопросы на месте по тому же файлу банка: тексты, варианты, верный ответ и пояснения. Номера вопросов прежние,
 * поэтому ошибки, закладки и заметки студентов остаются. Ничего не добавляет и не удаляет: вопросы из файла, которых нет
 * на сайте, только считает (missing). При обрыве можно выбрать тот же файл снова: уже обновлённые пропускаются.
 * confirmBackup получает копию и число изменений: пока он не вернёт true, ничего не пишем.
 */
export async function updateBank(
  file: BankFile,
  confirmBackup: (backup: string, plan: BankUpdatePlan) => boolean | Promise<boolean>,
  onProgress: (text: string) => void = () => {},
): Promise<BankUpdatePlan | null> {
  return guard(async () => {
    const { cols } = planBank(file);
    const [cs, bs] = await Promise.all([getDocs(collection(db(), 'collections')), getDocs(collection(db(), 'bundles'))]);
    const old = new Map<string, Docs>();
    const todo: { col: string; qid: string; data: DocumentData }[] = [];
    const review = new Map<string, number>();
    const plan: BankUpdatePlan = { changed: 0, answers: 0, missing: 0 };
    let found = 0;
    let alien = 0;
    for (const c of cols) {
      if (!cs.docs.some((d) => d.id === c.id)) {
        plan.missing += c.questions.length;
        continue;
      }
      onProgress(`Сверяю вопросы: ${old.size + 1} из ${cols.length} сборников.`);
      const docs = (await getDocs(collection(db(), 'collections', c.id, 'questions'))).docs;
      old.set(c.id, docs);
      const byId = new Map(docs.map((d) => [d.id, d.data() as PatchQuestion]));
      const ids = matchIds(c.questions.map((_, n) => questionId(c.importId || file.importId, n)), c.questions, docs.map((d) => ({ id: d.id, data: d.data() as PatchQuestion })));
      c.questions.forEach((q, n) => {
        const qid = ids[n];
        const was = qid ? byId.get(qid) : undefined;
        if (!qid || !was) {
          plan.missing += 1;
          return;
        }
        found += 1;
        if (!sameQuestion(was, q)) alien += 1;
        const p = questionPatch(was, q);
        if (!p) return;
        todo.push({ col: c.id, qid, data: p.data });
        byId.set(qid, p.data);
        plan.changed += 1;
        if (p.answerChanged) plan.answers += 1;
      });
      review.set(c.id, [...byId.values()].filter((q) => q.needsReview).length);
    }
    if (!found) throw new BackendError('bad_file', 'Вопросов из этого файла на сайте нет, обновлять нечего.');
    if (alien > found * 0.05) {
      throw new BackendError('bad_file', `Файл не подходит: под теми же номерами на сайте другие вопросы (${alien} из ${found}). Ничего не изменено.`);
    }
    if (plan.changed && !(await confirmBackup(backupJson(cs.docs, bs.docs, old), plan))) return null;
    for (let i = 0; i < todo.length; i += 100) {
      const b = writeBatch(db());
      todo.slice(i, i + 100).forEach((t) => b.update(doc(db(), 'collections', t.col, 'questions', t.qid), t.data));
      await b.commit();
      onProgress(`Обновлено вопросов: ${Math.min(i + 100, todo.length)} из ${todo.length}.`);
    }
    const stale = cs.docs.filter((d) => review.has(d.id) && d.data().needsReview !== review.get(d.id));
    await inBatches(stale, 400, (b, d) => b.update(d.ref, { needsReview: review.get(d.id) }));
    return plan;
  });
}
