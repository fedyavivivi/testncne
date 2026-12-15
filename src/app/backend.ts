// Firebase: вход (Authentication) и данные (Firestore). Сайт — статические файлы (surge, любой хостинг),
// а пользователи, VIP, сборники и вопросы живут в Firebase. Кто что может читать и менять, решают правила
// firestore.rules на стороне Google — браузеру тут не доверяем.
//
// Структура Firestore:
//   users/{uid}                         имя, email, роль, vipUntil, sessionAuthTime («одно устройство»), счётчики
//   collections/{id}                    сборник: названия, isFree, inFreeBundle, questionCount, needsReview, position
//   collections/{id}/questions/{qid}    вопросы сборника (платные читает только VIP — см. правила)
//   bundles/{id}                        симуляторы НЦНЭ, созданные вручную: 3 сборника (остальные собирает src/shared/examSets.ts)
//   attempts/{id}                       результаты тестов
//   vipLog/{id}                         кто кому выдал VIP
//   groups/{id}, groupStats/{id}        группы и таблица недели (src/app/groups.ts)
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth, connectAuthEmulator, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  setPersistence, inMemoryPersistence, signOut, sendPasswordResetEmail, sendEmailVerification, updatePassword, reauthenticateWithCredential, EmailAuthProvider,
  GoogleAuthProvider, signInWithPopup, reauthenticateWithPopup, deleteUser,
  type Auth, type User,
} from 'firebase/auth';
import {
  getFirestore, connectFirestoreEmulator, doc, getDoc, setDoc, updateDoc, collection, getDocs, query, orderBy, limit, limitToLast, where,
  addDoc, increment, onSnapshot, serverTimestamp, writeBatch, type Firestore, type Unsubscribe, type DocumentData, type QueryConstraint,
} from 'firebase/firestore';
import { firebaseConfig, BOOTSTRAP_ADMINS } from '../firebase.config.js';
import type { Collection, ExamBundle, MiniPart, Question } from './store.js';
import { baseCollectionId } from '../shared/miniSets.js';
import { CONSENT_VERSION } from '../shared/config.js';
import { parseNotes } from '../shared/bookmarks.js';
import { isTeacherEmail, teacherEmail, teacherLogin } from '../shared/teachers.js';

export class BackendError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

// Для локальной проверки: VITE_FIREBASE_EMULATOR=1 npm run dev — работа с эмулятором Firebase вместо настоящего проекта.
const USE_EMULATOR = import.meta.env.VITE_FIREBASE_EMULATOR === '1';

export function isConfigured(): boolean {
  return USE_EMULATOR || Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
}

export const NOT_CONFIGURED_MESSAGE =
  'Firebase не настроен: заполните src/firebase.config.ts (инструкция — FIREBASE.md) и пересоберите сайт (npm run build).';

let app: FirebaseApp | null = null;
let authInst: Auth | null = null;
let dbInst: Firestore | null = null;

const appConfig = () => (USE_EMULATOR ? { ...firebaseConfig, apiKey: 'demo-key', projectId: 'demo-medaccred' } : firebaseConfig);

/** Само приложение Firebase (для аналитики). */
export function fbApp(): FirebaseApp {
  fb();
  return app!;
}

export function fb(): { auth: Auth; db: Firestore } {
  if (!isConfigured()) throw new BackendError('not_configured', NOT_CONFIGURED_MESSAGE);
  if (!app) {
    app = initializeApp(appConfig());
    authInst = getAuth(app);
    dbInst = getFirestore(app);
    if (USE_EMULATOR) {
      connectAuthEmulator(authInst, 'http://127.0.0.1:9099', { disableWarnings: true });
      connectFirestoreEmulator(dbInst, '127.0.0.1', 8080);
    }
  }
  return { auth: authInst!, db: dbInst! };
}

/**
 * Аккаунт входа для другого человека (преподаватель). Во втором, временном приложении Firebase:
 * в основном createUser выкинул бы админа из его аккаунта. save записывает профиль; не вышло - аккаунт входа убираем.
 */
export async function createAccountFor(email: string, password: string, save: (uid: string) => Promise<void>): Promise<void> {
  const second = initializeApp(appConfig(), `new-account-${Date.now()}`);
  try {
    const auth = getAuth(second);
    if (USE_EMULATOR) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    await setPersistence(auth, inMemoryPersistence);
    const { user } = await createUserWithEmailAndPassword(auth, email, password);
    try {
      await save(user.uid);
    } catch (e) {
      await deleteUser(user).catch(() => {});
      throw e;
    }
  } catch (e) {
    throw toBackendError(e);
  } finally {
    await deleteApp(second).catch(() => {});
  }
}

// ---------- ошибки ----------
const AUTH_ERRORS: Record<string, string> = {
  'auth/invalid-credential': 'wrong_credentials',
  'auth/wrong-password': 'wrong_credentials',
  'auth/user-not-found': 'wrong_credentials',
  'auth/invalid-login-credentials': 'wrong_credentials',
  'auth/email-already-in-use': 'user_exists',
  'auth/weak-password': 'weak_password',
  'auth/invalid-email': 'bad_email',
  'auth/too-many-requests': 'too_many_attempts',
  'auth/network-request-failed': 'network',
  'auth/requires-recent-login': 'wrong_password',
};

/** Ошибку Firebase — в BackendError с понятным текстом. */
export function toBackendError(e: unknown): BackendError {
  if (e instanceof BackendError) return e;
  const code = String((e as { code?: string })?.code || '');
  if (code === 'auth/user-disabled') return new BackendError('user_disabled', 'Аккаунт заблокирован. Напишите администратору.');
  if (AUTH_ERRORS[code]) {
    const c = AUTH_ERRORS[code];
    const text: Record<string, string> = {
      wrong_credentials: 'Неверный логин или пароль',
      user_exists: 'Пользователь с таким email уже есть',
      weak_password: 'Пароль — минимум 8 символов',
      bad_email: 'Введите корректный email',
      too_many_attempts: 'Слишком много попыток. Подождите несколько минут.',
      network: 'Нет связи с сервером. Проверьте интернет.',
      wrong_password: 'Текущий пароль неверный',
    };
    return new BackendError(c, text[c]);
  }
  if (code === 'permission-denied' || code === 'firestore/permission-denied') {
    return new BackendError('permission_denied', 'Нет доступа');
  }
  if (code === 'unavailable' || code === 'firestore/unavailable') {
    return new BackendError('network', 'Нет связи с сервером. Проверьте интернет.');
  }
  if (code === 'auth/operation-not-allowed') {
    return new BackendError('not_configured', 'В Firebase не включён этот способ входа (Authentication → Sign-in method).');
  }
  // Вход через Google
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request' || code === 'auth/user-cancelled') {
    return new BackendError('cancelled', 'Вход отменён');
  }
  if (code === 'auth/popup-blocked') return new BackendError('popup_blocked', 'Браузер заблокировал окно входа Google');
  if (code === 'auth/account-exists-with-different-credential') {
    return new BackendError('google_password_account', 'Этот email уже зарегистрирован с паролем');
  }
  if (code === 'auth/unauthorized-domain') {
    return new BackendError('not_configured', 'Домен сайта не добавлен в Firebase (Authentication → Settings → Authorized domains).');
  }
  return new BackendError('error', (e as Error)?.message || 'Ошибка');
}

// ---------- пользователь ----------
export interface ServerUser {
  id: string;
  name: string;
  email: string;
  username: string | null;
  role: 'student' | 'admin' | 'teacher';
  /** Сборники, открытые преподавателю админом (у остальных пусто). */
  teacherCols: string[];
  vipUntil: number;
  vipActive: boolean;
  /** Вопросы с неверным ответом («сборник/вопрос», свежие первыми) — для «Повторить мои ошибки». */
  mistakes: string[];
  /** Закладки («сборник/вопрос», свежие первыми) — тест «Мои закладки». */
  bookmarks: string[];
  /** Заметки к вопросам: { «сборник/вопрос»: текст }. */
  notes: Record<string, string>;
  /** Группа (src/app/groups.ts). Пусто — не в группе. */
  groupId: string;
}

export const isBootstrapAdmin = (email: string | null | undefined): boolean =>
  BOOTSTRAP_ADMINS.some((a) => a.email === String(email || '').toLowerCase());

export function toServerUser(uid: string, d: DocumentData): ServerUser {
  const email = String(d.email || '').toLowerCase();
  // Админ — только по роли в профиле (как в firestore.rules). Email админом не делает.
  const role: ServerUser['role'] = d.role === 'admin' || d.role === 'teacher' ? d.role : 'student';
  const vipUntil = Number(d.vipUntil) || 0;
  return {
    id: uid,
    name: String(d.name || BOOTSTRAP_ADMINS.find((a) => a.email === email)?.name || email),
    email,
    username: BOOTSTRAP_ADMINS.find((a) => a.email === email)?.username || teacherLogin(email) || null,
    role,
    teacherCols: role === 'teacher' && Array.isArray(d.teacherCols) ? d.teacherCols.map(String) : [],
    vipUntil,
    vipActive: role === 'admin' || vipUntil > Date.now(),
    mistakes: Array.isArray(d.mistakes) ? d.mistakes.filter((m: unknown): m is string => typeof m === 'string') : [],
    bookmarks: Array.isArray(d.bookmarks) ? d.bookmarks.filter((m: unknown): m is string => typeof m === 'string') : [],
    notes: parseNotes(d.notes),
    groupId: typeof d.groupId === 'string' ? d.groupId : '',
  };
}

// ---------- сессия: «одно устройство на аккаунт» ----------
// При входе устройство записывает в users/{uid}.sessionAuthTime время своего входа (auth_time из токена).
// Правила пускают к платным данным только токен с тем же auth_time. Вошли на другом устройстве — значение
// поменялось: старое устройство видит это (подписка на документ) и выходит, а правила его уже не пускают.
export type SignOutReason = 'replaced' | 'revoked' | 'banned';
type SessionEvent = { user: ServerUser | null; reason?: SignOutReason };

/** Админ забанил аккаунт (users/{uid}.banned). Правила такой аккаунт тоже не пускают. */
const isBanned = (d: DocumentData | undefined): boolean => d?.banned === true;
const bannedError = () => new BackendError('user_disabled', 'Аккаунт заблокирован. Напишите администратору.');
let sessionListener: (ev: SessionEvent) => void = () => {};
let profileUnsub: Unsubscribe | null = null;
let myAuthTime = 0;

export function onSessionChange(fn: (ev: SessionEvent) => void): void {
  sessionListener = fn;
}

async function authTimeOf(user: User): Promise<number> {
  const r = await user.getIdTokenResult();
  return Number(r.claims.auth_time) || 0;
}

function stopProfileWatch(): void {
  profileUnsub?.();
  profileUnsub = null;
}

function watchProfile(uid: string): void {
  stopProfileWatch();
  const { db, auth } = fb();
  profileUnsub = onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      // Профиль удалил админ — выходим.
      if (!snap.exists()) {
        stopProfileWatch();
        void signOut(auth).finally(() => sessionListener({ user: null, reason: 'revoked' }));
        return;
      }
      const d = snap.data();
      // Бан проверяем раньше устройства: при бане админ ещё и обнуляет sessionAuthTime.
      if (isBanned(d)) {
        stopProfileWatch();
        void signOut(auth).finally(() => sessionListener({ user: null, reason: 'banned' }));
        return;
      }
      if (Number(d.sessionAuthTime) !== myAuthTime) {
        stopProfileWatch();
        const reason = Number(d.sessionAuthTime) > myAuthTime ? 'replaced' : 'revoked';
        void signOut(auth).finally(() => sessionListener({ user: null, reason }));
        return;
      }
      sessionListener({ user: toServerUser(uid, d) });
    },
    () => {
      /* нет связи — Firestore переподключится сам */
    },
  );
}

/** Создать профиль users/{uid} (при регистрации или при первом входе админа, созданного в консоли). */
async function createProfile(user: User, authTime: number, name?: string): Promise<void> {
  const { db } = fb();
  const now = Date.now();
  // email — ровно как в токене: правила сверяют его с request.auth.token.email
  const email = String(user.email || '');
  const lower = email.toLowerCase();
  await setDoc(doc(db, 'users', user.uid), {
    name: (name || BOOTSTRAP_ADMINS.find((a) => a.email === lower)?.name || lower.split('@')[0]).slice(0, 60),
    email,
    role: 'student',
    vipUntil: 0,
    createdAt: now,
    lastLoginAt: now,
    lastActiveAt: 0,
    sessionAuthTime: authTime,
    attemptsCount: 0,
  });
}

/** Когда и с какой редакцией оферты и политики человек согласился (галочка при регистрации, строка при входе). */
async function recordConsent(uid: string, known?: unknown): Promise<void> {
  if (known === CONSENT_VERSION) return;
  try {
    await updateDoc(doc(fb().db, 'users', uid), { consentVersion: CONSENT_VERSION, consentAt: serverTimestamp() });
  } catch {
    /* не записалось (нет сети, старые правила) - вход не срываем, запишем при следующем */
  }
}

/** Записать «это устройство — текущее» и вернуть профиль. Создаёт профиль, если его нет (админ из консоли). */
async function claimSession(user: User, name?: string): Promise<ServerUser> {
  const { db } = fb();
  myAuthTime = await authTimeOf(user);
  const ref = doc(db, 'users', user.uid);
  const snap = await getDoc(ref);
  if (snap.exists() && isBanned(snap.data())) {
    await signOut(fb().auth);
    throw bannedError();
  }
  if (snap.exists()) {
    await updateDoc(ref, { sessionAuthTime: myAuthTime, lastLoginAt: Date.now() });
  } else {
    await createProfile(user, myAuthTime, name);
  }
  await recordConsent(user.uid, snap.data()?.consentVersion);
  const fresh = await getDoc(ref);
  watchProfile(user.uid);
  return toServerUser(user.uid, fresh.data() || {});
}

// ---------- подтверждение почты ----------
// Войти можно только с подтверждённым email: при регистрации Firebase присылает письмо со ссылкой.
// Стартовые админы созданы в консоли Firebase без письма — для них подтверждение не требуется.
// То же самое проверяют правила firestore.rules (email_verified), так что обойти это из браузера нельзя.
const needsVerification = (user: User): boolean => !user.emailVerified && !isBootstrapAdmin(user.email) && !isTeacherEmail(user.email);

/** Язык писем Firebase (подтверждение почты, сброс пароля). */
export function setEmailLanguage(locale: string): void {
  if (!isConfigured()) return;
  fb().auth.languageCode = locale === 'en' ? 'en' : 'ru';
}

async function sendVerification(user: User): Promise<void> {
  try {
    await sendEmailVerification(user);
  } catch (e) {
    // Слишком часто — письмо уже недавно отправлено, это не ошибка для пользователя.
    if (String((e as { code?: string })?.code) !== 'auth/too-many-requests') throw toBackendError(e);
  }
}

/** Первая загрузка страницы: кто вошёл. reason='replaced' — пока страница была закрыта, вошли с другого устройства. */
export async function initSession(): Promise<SessionEvent> {
  if (!isConfigured()) return { user: null };
  const { auth, db } = fb();
  const user = await new Promise<User | null>((resolve) => {
    const unsub = onAuthStateChanged(auth, (u) => {
      unsub();
      resolve(u);
    });
  });
  if (!user) return { user: null };
  if (needsVerification(user)) {
    await signOut(auth);
    return { user: null };
  }
  myAuthTime = await authTimeOf(user);
  const snap = await getDoc(doc(db, 'users', user.uid));
  if (snap.exists() && isBanned(snap.data())) {
    await signOut(auth);
    return { user: null, reason: 'banned' };
  }
  if (snap.exists() && Number(snap.data().sessionAuthTime) !== myAuthTime) {
    const reason = Number(snap.data().sessionAuthTime) > myAuthTime ? 'replaced' : 'revoked';
    await signOut(auth);
    return { user: null, reason };
  }
  if (!snap.exists()) return { user: await claimSession(user) };
  watchProfile(user.uid);
  return { user: toServerUser(user.uid, snap.data()) };
}

/** Вход по email, логину стартового админа (daniil, assyl, nurs — см. BOOTSTRAP_ADMINS) или логину преподавателя. */
export async function login(loginOrEmail: string, password: string): Promise<ServerUser> {
  const { auth } = fb();
  const l = loginOrEmail.trim().toLowerCase();
  const email = l.includes('@') ? l : BOOTSTRAP_ADMINS.find((a) => a.username === l)?.email || (l ? teacherEmail(l) : '');
  if (!email.includes('@')) throw new BackendError('wrong_credentials', 'Неверный логин или пароль');
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    if (needsVerification(cred.user)) {
      // Почта не подтверждена: шлём письмо ещё раз и не пускаем.
      await sendVerification(cred.user);
      await signOut(auth);
      throw new BackendError('email_not_verified', String(cred.user.email || email));
    }
    return await claimSession(cred.user);
  } catch (e) {
    throw toBackendError(e);
  }
}

/**
 * Вход через Google (окно Google поверх сайта). Первый вход создаёт профиль ученика с именем из Google.
 * Почта у Google уже подтверждена, поэтому письмо не нужно. Если этот email раньше зарегистрировали с паролем,
 * Firebase не даст войти через Google (google_password_account) — тогда входят по паролю.
 */
export async function loginWithGoogle(): Promise<ServerUser> {
  const { auth } = fb();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const cred = await signInWithPopup(auth, provider);
    if (needsVerification(cred.user)) {
      await signOut(auth);
      throw new BackendError('email_not_verified', String(cred.user.email || ''));
    }
    return await claimSession(cred.user, String(cred.user.displayName || '').trim() || undefined);
  } catch (e) {
    throw toBackendError(e);
  }
}

/** Регистрация: создаёт аккаунт и профиль, отправляет письмо для подтверждения почты и выходит. Возвращает email. */
export async function register(name: string, email: string, password: string): Promise<string> {
  const { auth } = fb();
  if (isTeacherEmail(email)) throw new BackendError('bad_email', 'Аккаунты преподавателей создаёт администратор');
  if (isBootstrapAdmin(email)) {
    throw new BackendError('user_exists', 'Этот email — аккаунт админа. Войдите на вкладке «Вход».');
  }
  try {
    const cred = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
    await createProfile(cred.user, await authTimeOf(cred.user), name);
    await recordConsent(cred.user.uid);
    await sendVerification(cred.user);
    await signOut(auth);
    return String(cred.user.email || email);
  } catch (e) {
    throw toBackendError(e);
  }
}

export async function logout(): Promise<void> {
  stopProfileWatch();
  if (!isConfigured()) return;
  await signOut(fb().auth);
}

export async function resetPassword(loginOrEmail: string): Promise<void> {
  const l = loginOrEmail.trim().toLowerCase();
  const email = l.includes('@') ? l : BOOTSTRAP_ADMINS.find((a) => a.username === l)?.email || '';
  if (!email) throw new BackendError('bad_email', 'Введите email');
  try {
    await sendPasswordResetEmail(fb().auth, email);
  } catch (e) {
    throw toBackendError(e);
  }
}

export async function changePassword(current: string, next: string): Promise<void> {
  const { auth } = fb();
  const user = auth.currentUser;
  if (!user?.email) throw new BackendError('login_required', 'Войдите в аккаунт');
  if (next.length < 8) throw new BackendError('weak_password', 'Новый пароль — минимум 8 символов');
  try {
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, current));
  } catch (e) {
    const err = toBackendError(e);
    if (err.code === 'wrong_credentials') throw new BackendError('wrong_password', 'Текущий пароль неверный');
    throw err;
  }
  try {
    await updatePassword(user, next);
  } catch (e) {
    throw toBackendError(e);
  }
}

/**
 * Firestore отказал админу — выясняем почему, чтобы сказать человеку, что делать:
 * вошли на другом устройстве / аккаунт не админ / правила в консоли Firebase устарели.
 */
export async function diagnoseAdminDenied(): Promise<string> {
  try {
    const { auth, db } = fb();
    const user = auth.currentUser;
    if (!user) return 'Вы не вошли в аккаунт. Войдите заново.';
    const snap = await getDoc(doc(db, 'users', user.uid));
    const authTime = await authTimeOf(user);
    if (!snap.exists()) return 'Профиль не найден. Выйдите и войдите заново.';
    if (Number(snap.data().sessionAuthTime) !== authTime) {
      return 'В этот аккаунт вошли на другом устройстве (или админ завершил все сеансы). Выйдите и войдите заново.';
    }
    if (toServerUser(user.uid, snap.data()).role !== 'admin') return 'Этот аккаунт не админ: права админа сняты или не выдавались.';
    return (
      'Права админа на месте, но Firebase отклонил это действие. Так бывает в двух случаях. ' +
      '1) Действие меняет ваш собственный профиль: это может сделать только другой админ. ' +
      '2) В консоли старые правила доступа: откройте Firebase Console → Firestore Database → Rules, ' +
      'вставьте целиком файл firestore.rules из проекта, нажмите Publish и обновите страницу.'
    );
  } catch {
    return 'Нет доступа. Проверьте интернет, выйдите и войдите заново.';
  }
}

// ---------- каталог и вопросы ----------
type CatalogCollection = Collection & { questionCount: number; locked: boolean };
type CatalogBundle = ExamBundle & { questionCount: number; locked: boolean };

const byOrder = (a: DocumentData, b: DocumentData) =>
  Number(Boolean(b.isFree)) - Number(Boolean(a.isFree)) || (a.position || 0) - (b.position || 0) || (a.createdAt || 0) - (b.createdAt || 0);

export async function fetchCatalog(vip: boolean, admin = false, teacherCols: readonly string[] = []): Promise<{ collections: CatalogCollection[]; bundles: CatalogBundle[] }> {
  const { db } = fb();
  try {
    const [cs, bs] = await Promise.all([getDocs(collection(db, 'collections')), getDocs(collection(db, 'bundles'))]);
    // Скрытые админом сборники видят только админы (вопросы из них правила и так не отдают остальным).
    const cols = cs.docs
      .map((d) => ({ id: d.id, ...d.data() }) as DocumentData)
      .filter((c) => admin || c.hidden !== true)
      .sort(byOrder);
    const counts = Object.fromEntries(cols.map((c) => [c.id, Number(c.questionCount) || 0]));
    // Предметы всегда по подписке, даже с отметкой isFree в базе: бесплатны только пробники. То же в firestore.rules
    const isFree = (c: DocumentData): boolean => Boolean(c.isFree) && !c.subject;
    const collections = cols.map((c: DocumentData) => ({
      id: c.id,
      specialtyId: 'spec-general',
      language: c.language || 'kk+ru',
      title: c.title || { ru: '', kk: '', en: '' },
      isFree: isFree(c),
      questionCount: counts[c.id],
      locked: !isFree(c) && !c.inFreeBundle && !vip && !teacherCols.includes(c.id),
      hidden: c.hidden === true,
      subject: String(c.subject || ''),
      hiddenSets: Array.isArray(c.hiddenSets) ? c.hiddenSets.map(Number) : [],
    }));
    const bundles = bs.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort(byOrder)
      .map((b: DocumentData) => {
        // В симуляторе остаются только видимые сборники (скрытые не загрузятся у обычного пользователя).
        const ids: string[] = (Array.isArray(b.collectionIds) ? b.collectionIds : []).filter((id: string) => id in counts);
        return {
          id: b.id,
          title: String(b.title || ''),
          specialtyId: 'spec-general',
          language: 'kk+ru',
          isFree: Boolean(b.isFree),
          collectionIds: ids,
          questionCount: ids.reduce((s, id) => s + (counts[id] || 0), 0),
          locked: !b.isFree && !vip,
        };
      });
    return { collections, bundles };
  } catch (e) {
    throw toBackendError(e);
  }
}

export function questionFromDoc(colId: string, id: string, d: DocumentData): Question {
  return {
    id: `${colId}/${id}`,
    specialtyId: 'spec-general',
    language: 'kk',
    collectionIds: [colId],
    correct: Number(d.correct) || 0,
    image: String(d.image || ''),
    translations: d.translations || {},
    needsReview: Boolean(d.needsReview),
    source: String(d.source || ''),
  };
}

async function readQuestions(colId: string, ...range: QueryConstraint[]): Promise<Question[]> {
  const { db, auth } = fb();
  try {
    const snap = await getDocs(query(collection(db, 'collections', colId, 'questions'), orderBy('position'), ...range));
    return snap.docs.map((d) => questionFromDoc(colId, d.id, d.data()));
  } catch (e) {
    const err = toBackendError(e);
    if (err.code === 'permission_denied') {
      throw auth.currentUser ? new BackendError('vip_required', 'Нужна подписка') : new BackendError('login_required', 'Войдите в аккаунт');
    }
    throw err;
  }
}

/** Вопросы сборника Мини-НЦНЭ. Читаем сборник базы с того края, откуда ближе, а не целиком: 10-30 чтений вместо 50. */
export async function fetchMiniQuestions(parts: readonly MiniPart[]): Promise<Question[]> {
  const lists = await Promise.all(
    parts.map(async ({ colId, from, count, total, byPosition }) => {
      if (byPosition) {
        // position с единицы. Последний кусок без верхней границы: после удаления вопроса номера идут с пропуском
        const end = from + count >= total ? [] : [where('position', '<=', from + count)];
        return readQuestions(colId, where('position', '>', from), ...end);
      }
      const fromEnd = total - from;
      if (from + count <= fromEnd) return (await readQuestions(colId, limit(from + count))).slice(from);
      return (await readQuestions(colId, limitToLast(fromEnd))).slice(0, count);
    }),
  );
  return lists.flat();
}

/** Вопросы по номерам (свой тест, симулятор): сборник → номера. Чтений столько же, сколько вопросов. */
export async function fetchQuestionsAt(places: ReadonlyMap<string, number[]>): Promise<Question[]> {
  // В одном запросе Firestore не больше 30 значений
  const asks = [...places].flatMap(([colId, pos]) => Array.from({ length: Math.ceil(pos.length / 30) }, (_, i) => ({ colId, pos: pos.slice(i * 30, (i + 1) * 30) })));
  const lists = await Promise.all(asks.map(({ colId, pos }) => readQuestions(colId, where('position', 'in', pos))));
  return lists.flat();
}

export async function fetchBundleQuestions(bundle: ExamBundle): Promise<Question[]> {
  const parts = await Promise.all(bundle.collectionIds.map((id) => readQuestions(id)));
  return parts.flat();
}

/** Сохранить попытку. mistakes — новый список ошибок: пишется в то же обновление профиля, без лишней записи. */
export async function saveAttempt(
  kind: 'collection' | 'exam', targetId: string, correct: number, total: number, mistakes?: string[],
): Promise<void> {
  const { db, auth } = fb();
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const now = Date.now();
  const attempt = { userId: uid, kind, targetId, correct, total, createdAt: now };
  try {
    await addDoc(collection(db, 'attempts'), attempt);
  } catch (e) {
    // В консоли ещё старые правила: они не знают сборников по 20 («сборник~номер»). Пишем на сборник базы, чтобы результат не пропал.
    const base = baseCollectionId(targetId);
    if (kind !== 'collection' || base === targetId || toBackendError(e).code !== 'permission_denied') throw e;
    await addDoc(collection(db, 'attempts'), { ...attempt, targetId: base });
  }
  await updateDoc(doc(db, 'users', uid), { lastActiveAt: now, attemptsCount: increment(1), ...(mistakes ? { mistakes } : {}) });
}

/** Прохождение «Повторить мои ошибки»: в попытки не пишем (это не сборник), только новый список ошибок — 1 запись. */
export async function saveMistakes(mistakes: string[]): Promise<void> {
  const { db, auth } = fb();
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  await updateDoc(doc(db, 'users', uid), { lastActiveAt: Date.now(), mistakes });
}

/**
 * Вопросы по id «сборник/вопрос»: одно чтение на вопрос (а не весь сборник по 50).
 * missing — вопросы, которых больше нет (удалены админом): их убираем из списка ошибок.
 * Вопросы, к которым нет доступа (кончилась подписка), просто пропускаем.
 */
export async function fetchQuestionsByIds(ids: string[]): Promise<{ questions: Question[]; missing: string[] }> {
  const { db } = fb();
  const questions: Question[] = [];
  const missing: string[] = [];
  let failed: unknown = null;
  await Promise.all(
    ids.map(async (id) => {
      const i = id.indexOf('/');
      const colId = id.slice(0, i);
      const qid = id.slice(i + 1);
      try {
        const snap = await getDoc(doc(db, 'collections', colId, 'questions', qid));
        if (snap.exists()) questions.push(questionFromDoc(colId, qid, snap.data()));
        else missing.push(id);
      } catch (e) {
        if (toBackendError(e).code !== 'permission_denied') failed = e;
      }
    }),
  );
  if (failed && !questions.length) throw toBackendError(failed);
  const rank = new Map(ids.map((id, n) => [id, n]));
  questions.sort((a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0));
  return { questions, missing };
}

export interface AttemptRecord {
  kind: 'collection' | 'exam';
  targetId: string;
  correct: number;
  total: number;
  createdAt: number;
}

/** Все свои попытки (для профиля). Одна попытка = одно чтение; сортируем в браузере,
 *  чтобы не требовался составной индекс Firestore. */
export async function fetchMyAttempts(): Promise<AttemptRecord[]> {
  const { db, auth } = fb();
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  try {
    const snap = await getDocs(query(collection(db, 'attempts'), where('userId', '==', uid)));
    return snap.docs
      .map((d) => {
        const a = d.data();
        return {
          kind: a.kind === 'exam' ? 'exam' : 'collection',
          targetId: String(a.targetId || ''),
          correct: Number(a.correct) || 0,
          total: Number(a.total) || 0,
          createdAt: Number(a.createdAt) || 0,
        } as AttemptRecord;
      })
      .filter((a) => a.total > 0)
      .sort((a, b) => a.createdAt - b.createdAt);
  } catch (e) {
    throw toBackendError(e);
  }
}

/** Заявка «Я оплатил» (paymentRequests/{uid}): одна на пользователя, статус меняет только админ. */
export interface PaymentRequest {
  status: 'pending' | 'approved' | 'rejected';
  createdAt: number;
  resolvedAt: number | null;
}

/** Допустимые суммы заявки — как в правилах firestore.rules (цена минус 1…99 ₸). */
export const PAYMENT_AMOUNT_MIN = 4891;
export const PAYMENT_AMOUNT_MAX = 4989;

const tsToMs = (v: unknown): number =>
  v && typeof (v as { toMillis?: unknown }).toMillis === 'function' ? (v as { toMillis: () => number }).toMillis() : Number(v) || 0;

/** Своя заявка (null — заявок ещё не было). */
export async function fetchMyPaymentRequest(): Promise<PaymentRequest | null> {
  const { db, auth } = fb();
  const uid = auth.currentUser?.uid;
  if (!uid) return null;
  try {
    const snap = await getDoc(doc(db, 'paymentRequests', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    const status = d.status === 'approved' || d.status === 'rejected' ? d.status : 'pending';
    return { status, createdAt: tsToMs(d.createdAt), resolvedAt: d.resolvedAt ? tsToMs(d.resolvedAt) : null };
  } catch (e) {
    throw toBackendError(e);
  }
}

/** «Я оплатил»: новая заявка (или новая поверх рассмотренной — правила не дадут перезаписать pending).
 *  amount — сумма, которую человек перевёл по Kaspi QR (своя у каждого аккаунта). */
export async function submitPaymentRequest(amount: number): Promise<void> {
  const { db, auth } = fb();
  const user = auth.currentUser;
  if (!user) throw new BackendError('login_required', 'Войдите в аккаунт');
  if (!Number.isInteger(amount) || amount < PAYMENT_AMOUNT_MIN || amount > PAYMENT_AMOUNT_MAX) {
    throw new BackendError('bad_request', 'Неверная сумма');
  }
  try {
    await setDoc(doc(db, 'paymentRequests', user.uid), {
      uid: user.uid, email: user.email || '', amount, status: 'pending', createdAt: serverTimestamp(),
    });
  } catch (e) {
    throw toBackendError(e);
  }
}

// ---------- жалобы на вопросы ----------
export type ReportKind = 'answer' | 'typo' | 'other';
/** Жалоб в сутки (UTC) от одного пользователя — столько же разрешают правила firestore.rules. */
export const REPORTS_PER_DAY = 10;
export const REPORT_COMMENT_MAX = 300;

/** Номер дня (UTC), как в правилах: floor(время / сутки). */
export const reportDay = (ms = Date.now()): number => Math.floor(ms / 86_400_000);

/** Первый свободный номер жалобы на сегодня (1…10) или null, если лимит исчерпан. */
export function nextReportNumber(used: readonly number[]): number | null {
  for (let n = 1; n <= REPORTS_PER_DAY; n++) if (!used.includes(n)) return n;
  return null;
}

/** Отправить жалобу на вопрос. qid — «сборник/вопрос». Лимит — 10 в сутки (проверяют и правила). */
export async function submitQuestionReport(input: { qid: string; kind: ReportKind; comment: string; questionText: string }): Promise<void> {
  const { db, auth } = fb();
  const user = auth.currentUser;
  if (!user) throw new BackendError('login_required', 'Войдите в аккаунт');
  const slash = input.qid.indexOf('/');
  if (slash <= 0) throw new BackendError('bad_request', 'Неизвестный вопрос');
  const day = reportDay();
  try {
    // Свои жалобы за сегодня: одно чтение на жалобу (их не больше 10)
    const snap = await getDocs(query(collection(db, 'questionReports'), where('uid', '==', user.uid), where('day', '==', day)));
    const n = nextReportNumber(snap.docs.map((d) => Number(d.data().n) || 0));
    if (n === null) throw new BackendError('report_limit', 'Лимит жалоб на сегодня исчерпан');
    await setDoc(doc(db, 'questionReports', `${user.uid}_${day}_${n}`), {
      uid: user.uid,
      email: user.email || '',
      qid: input.qid,
      colId: input.qid.slice(0, slash),
      kind: input.kind,
      comment: input.comment.trim().slice(0, REPORT_COMMENT_MAX),
      questionText: input.questionText.slice(0, 300),
      day,
      n,
      status: 'open',
      createdAt: serverTimestamp(),
    });
  } catch (e) {
    throw e instanceof BackendError ? e : toBackendError(e);
  }
}

/** Сохранить закладки и/или заметки: одна запись в профиль. */
export async function saveMarks(patch: { bookmarks?: string[]; notes?: Record<string, string> }): Promise<void> {
  const { db, auth } = fb();
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  try {
    await updateDoc(doc(db, 'users', uid), patch);
  } catch (e) {
    throw toBackendError(e);
  }
}

/**
 * Удалить свой аккаунт: результаты тестов, профиль (с закладками, заметками, ошибками) и аккаунт входа.
 * Перед удалением — повторный вход: пароль (вход по email) или окно Google. Заявки на оплату остаются
 * (их требует налоговый учёт), как и сказано в политике конфиденциальности.
 */
export async function deleteMyAccount(password: string): Promise<void> {
  const { db, auth } = fb();
  const user = auth.currentUser;
  if (!user) throw new BackendError('login_required', 'Войдите в аккаунт');
  const google = user.providerData.some((p) => p.providerId === 'google.com');
  try {
    if (google) await reauthenticateWithPopup(user, new GoogleAuthProvider());
    else await reauthenticateWithCredential(user, EmailAuthProvider.credential(String(user.email), password));
  } catch (e) {
    const err = toBackendError(e);
    if (err.code === 'wrong_credentials') throw new BackendError('wrong_password', 'Неверный пароль');
    throw err;
  }
  // Профиль сейчас исчезнет: без этого подписка на него сама выкинула бы из аккаунта раньше, чем он удалён.
  stopProfileWatch();
  // Строка в таблице группы тоже исчезает. Не получилось — аккаунт всё равно удаляем.
  await import('./groups.js').then((m) => m.leaveGroup()).catch(() => {});
  try {
    const attempts = await getDocs(query(collection(db, 'attempts'), where('userId', '==', user.uid)));
    for (let i = 0; i < attempts.docs.length; i += 400) {
      const b = writeBatch(db);
      attempts.docs.slice(i, i + 400).forEach((d) => b.delete(d.ref));
      await b.commit();
    }
    // Жалобы и отклонённая заявка - в одном пакете с профилем: правила разрешают удалить их только так.
    // Остальные заявки остаются: это сведения об оплатах (политика, п. 7.2).
    const reports = await getDocs(query(collection(db, 'questionReports'), where('uid', '==', user.uid)));
    const request = await getDoc(doc(db, 'paymentRequests', user.uid));
    const b = writeBatch(db);
    b.delete(doc(db, 'users', user.uid));
    b.delete(doc(db, 'reminderPrefs', user.uid));
    if (request.data()?.status === 'rejected') b.delete(request.ref);
    reports.docs.slice(0, 400).forEach((d) => b.delete(d.ref));
    await b.commit();
    for (let i = 400; i < reports.docs.length; i += 400) {
      const more = writeBatch(db);
      reports.docs.slice(i, i + 400).forEach((d) => more.delete(d.ref));
      await more.commit();
    }
    await deleteUser(user);
  } catch (e) {
    throw toBackendError(e);
  }
}

/** Как вошёл текущий пользователь: через Google или по паролю (null — не вошёл). */
export function currentSignInMethod(): 'google' | 'password' | null {
  const user = fb().auth.currentUser;
  if (!user) return null;
  return user.providerData.some((p) => p.providerId === 'google.com') ? 'google' : 'password';
}
