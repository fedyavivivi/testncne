// Тесты firestore.rules на эмуляторе Firestore (@firebase/rules-unit-testing).
// Запуск: npm run test:rules — поднимает эмулятор, гоняет тесты, выключает его. Нужна Java 21+.
// Проект «demo-…»: эмулятор не ходит в настоящий Firebase, данные живут только в памяти.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import {
  assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  doc, getDoc, getDocs, query, where, setDoc, updateDoc, deleteDoc, addDoc, collection, orderBy, limit, increment, setLogLevel, serverTimestamp, Timestamp, writeBatch, deleteField,
  type Firestore,
} from 'firebase/firestore';

// Отказы правил (PERMISSION_DENIED) в assertFails — ожидаемые; SDK иначе печатает каждый в консоль.
setLogLevel('silent');

const PROJECT_ID = 'demo-protocol75';
const DAY = 86_400_000;
/** auth_time в токене — секунды. Клиент пишет то же число в users/{uid}.sessionAuthTime. */
const T_LOGIN = 1_700_000_000;
const T_OTHER_DEVICE = 1_700_000_500;

let env: RulesTestEnvironment;

interface Who {
  uid: string;
  email: string;
  verified?: boolean;
  authTime?: number;
}

const STUDENT: Who = { uid: 'student', email: 'student@example.com' };
const VIP: Who = { uid: 'vip', email: 'vip@example.com' };
const EXPIRED: Who = { uid: 'expired', email: 'expired@example.com' };
const ADMIN: Who = { uid: 'admin', email: 'admin@example.com' };
const BANNED: Who = { uid: 'banned', email: 'banned@example.com' };
const UNVERIFIED_VIP: Who = { uid: 'unverified', email: 'unverified@example.com', verified: false };
const TEACHER: Who = { uid: 'teacher', email: 'aigerim@teacher.protocol-75.surge.sh', verified: false };
const OTHER: Who = { uid: 'other', email: 'other@example.com' };

/** Firestore от имени пользователя: подтверждённая почта и вход в момент T_LOGIN, если не сказано иное. */
function as(w: Who): Firestore {
  return env
    .authenticatedContext(w.uid, {
      email: w.email,
      email_verified: w.verified ?? true,
      auth_time: w.authTime ?? T_LOGIN,
    })
    .firestore() as unknown as Firestore;
}
const guest = (): Firestore => env.unauthenticatedContext().firestore() as unknown as Firestore;

function profile(email: string, extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    name: email.split('@')[0],
    email,
    role: 'student',
    vipUntil: 0,
    createdAt: 1,
    lastLoginAt: 1,
    lastActiveAt: 0,
    sessionAuthTime: T_LOGIN,
    attemptsCount: 0,
    ...extra,
  };
}

/** Данные, как после импорта стартового банка: сборники разных видов, по вопросу в каждом, пользователи. */
async function seed(): Promise<void> {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore() as unknown as Firestore;
    const now = Date.now();
    const cols: Record<string, Record<string, unknown>> = {
      free: { isFree: true },
      paid: { isFree: false },
      bundled: { isFree: false, inFreeBundle: true },
      hiddenFree: { isFree: true, hidden: true },
      subjectFree: { isFree: true, subject: 'internal-propedeutics' },
    };
    for (const [id, data] of Object.entries(cols)) {
      await setDoc(doc(db, 'collections', id), { title: { ru: id }, questionCount: 1, ...data });
      await setDoc(doc(db, 'collections', id, 'questions', 'q1'), { correct: 0, position: 1, translations: {} });
    }
    await setDoc(doc(db, 'bundles', 'b1'), { title: 'Симулятор', collectionIds: ['paid'], isFree: false });
    await setDoc(doc(db, 'users', STUDENT.uid), profile(STUDENT.email));
    await setDoc(doc(db, 'users', VIP.uid), profile(VIP.email, { vipUntil: now + 30 * DAY }));
    await setDoc(doc(db, 'users', EXPIRED.uid), profile(EXPIRED.email, { vipUntil: now - DAY }));
    await setDoc(doc(db, 'users', ADMIN.uid), profile(ADMIN.email, { role: 'admin' }));
    await setDoc(doc(db, 'users', BANNED.uid), profile(BANNED.email, { vipUntil: now + 30 * DAY, banned: true }));
    await setDoc(doc(db, 'users', UNVERIFIED_VIP.uid), profile(UNVERIFIED_VIP.email, { vipUntil: now + 30 * DAY }));
    await setDoc(doc(db, 'users', OTHER.uid), profile(OTHER.email));
  });
}

const question = (db: Firestore, col: string) => doc(db, 'collections', col, 'questions', 'q1');
const userDoc = (db: Firestore, uid: string) => doc(db, 'users', uid);

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules: readFileSync(resolve(__dirname, '../firestore.rules'), 'utf8') },
  });
});

beforeEach(async () => {
  await env.clearFirestore();
  await seed();
});

afterAll(async () => {
  await env?.cleanup();
});

describe('гость (без входа)', () => {
  it('видит каталог: документы сборников и симуляторов', async () => {
    await assertSucceeds(getDoc(doc(guest(), 'collections', 'paid')));
    await assertSucceeds(getDoc(doc(guest(), 'bundles', 'b1')));
  });

  it('читает вопросы бесплатного сборника и сборника из бесплатного симулятора', async () => {
    await assertSucceeds(getDoc(question(guest(), 'free')));
    await assertSucceeds(getDoc(question(guest(), 'bundled')));
  });

  it('предмет по подписке, даже если в базе отмечен бесплатным', async () => {
    await assertFails(getDoc(question(guest(), 'subjectFree')));
    await assertFails(getDoc(question(as(STUDENT), 'subjectFree')));
    await assertSucceeds(getDoc(question(as(VIP), 'subjectFree')));
  });

  it('не читает вопросы платного и скрытого сборника', async () => {
    await assertFails(getDoc(question(guest(), 'paid')));
    await assertFails(getDoc(question(guest(), 'hiddenFree')));
  });

  it('не читает профили и не пишет в каталог', async () => {
    await assertFails(getDoc(userDoc(guest(), STUDENT.uid)));
    await assertFails(setDoc(doc(guest(), 'collections', 'new'), { isFree: true }));
    await assertFails(updateDoc(doc(guest(), 'collections', 'paid'), { isFree: true }));
  });
});

describe('платные вопросы: нужен VIP', () => {
  it('без VIP — нельзя, бесплатные — можно', async () => {
    await assertFails(getDoc(question(as(STUDENT), 'paid')));
    await assertSucceeds(getDoc(question(as(STUDENT), 'free')));
  });

  it('VIP истёк — нельзя', async () => {
    await assertFails(getDoc(question(as(EXPIRED), 'paid')));
  });

  it('действующий VIP — можно, но не скрытый сборник', async () => {
    await assertSucceeds(getDoc(question(as(VIP), 'paid')));
    await assertFails(getDoc(question(as(VIP), 'hiddenFree')));
  });

  it('VIP с неподтверждённой почтой — нельзя', async () => {
    await assertFails(getDoc(question(as(UNVERIFIED_VIP), 'paid')));
  });

  it('забаненный VIP — нельзя', async () => {
    await assertFails(getDoc(question(as(BANNED), 'paid')));
  });

  it('админ читает платные и скрытые', async () => {
    await assertSucceeds(getDoc(question(as(ADMIN), 'paid')));
    await assertSucceeds(getDoc(question(as(ADMIN), 'hiddenFree')));
  });

  it('пользователь не пишет вопросы и сборники', async () => {
    await assertFails(setDoc(question(as(VIP), 'paid'), { correct: 1, position: 1, translations: {} }));
    await assertFails(updateDoc(doc(as(VIP), 'collections', 'paid'), { isFree: true }));
  });
});

describe('свой профиль: роль и VIP себе не поменять', () => {
  it('можно: время активности, +1 тест, отметка своего входа, список ошибок', async () => {
    const db = as(STUDENT);
    await assertSucceeds(updateDoc(userDoc(db, STUDENT.uid), { lastActiveAt: Date.now(), attemptsCount: increment(1) }));
    await assertSucceeds(updateDoc(userDoc(db, STUDENT.uid), { sessionAuthTime: T_LOGIN, lastLoginAt: Date.now() }));
    await assertSucceeds(updateDoc(userDoc(db, STUDENT.uid), { mistakes: ['free/q1'] }));
  });

  it('нельзя: role = admin', async () => {
    await assertFails(updateDoc(userDoc(as(STUDENT), STUDENT.uid), { role: 'admin' }));
  });

  it('нельзя: vipUntil (продлить себе подписку)', async () => {
    await assertFails(updateDoc(userDoc(as(STUDENT), STUDENT.uid), { vipUntil: Date.now() + 365 * DAY }));
    await assertFails(updateDoc(userDoc(as(EXPIRED), EXPIRED.uid), { vipUntil: Date.now() + DAY }));
  });

  it('нельзя: adminRevoked, banned, email, name', async () => {
    const db = as(STUDENT);
    await assertFails(updateDoc(userDoc(db, STUDENT.uid), { adminRevoked: true }));
    await assertFails(updateDoc(userDoc(db, STUDENT.uid), { email: 'x@example.com' }));
    await assertFails(updateDoc(userDoc(db, STUDENT.uid), { name: 'Новое имя' }));
    await assertFails(updateDoc(userDoc(as(BANNED), BANNED.uid), { banned: false }));
  });

  it('нельзя: несколько тестов за раз и список ошибок длиннее 300', async () => {
    const db = as(STUDENT);
    await assertFails(updateDoc(userDoc(db, STUDENT.uid), { attemptsCount: 5 }));
    const tooMany = Array.from({ length: 301 }, (_, i) => `free/q${i}`);
    await assertFails(updateDoc(userDoc(db, STUDENT.uid), { mistakes: tooMany }));
    await assertFails(updateDoc(userDoc(db, STUDENT.uid), { mistakes: 'free/q1' }));
  });

  it('нельзя: отметка входа чужим временем (только своим auth_time)', async () => {
    await assertFails(updateDoc(userDoc(as(STUDENT), STUDENT.uid), { sessionAuthTime: T_OTHER_DEVICE }));
  });

  it('регистрация: только student без VIP; админом или с VIP профиль не создать', async () => {
    const NEW: Who = { uid: 'newbie', email: 'newbie@example.com' };
    const base = { ...profile(NEW.email), sessionAuthTime: T_LOGIN };
    await assertFails(setDoc(userDoc(as(NEW), NEW.uid), { ...base, role: 'admin' }));
    await assertFails(setDoc(userDoc(as(NEW), NEW.uid), { ...base, vipUntil: Date.now() + DAY }));
    await assertFails(setDoc(userDoc(as(NEW), NEW.uid), { ...base, adminRevoked: false }));
    await assertFails(setDoc(userDoc(as(NEW), NEW.uid), { ...base, email: 'admin@example.com' }));
    await assertSucceeds(setDoc(userDoc(as(NEW), NEW.uid), base));
  });

  it('закладки и заметки: можно в своих пределах, больше 300 / 200 — нельзя', async () => {
    const db = as(STUDENT);
    await assertSucceeds(updateDoc(userDoc(db, STUDENT.uid), { bookmarks: ['free/q1', 'paid/q1'] }));
    await assertSucceeds(updateDoc(userDoc(db, STUDENT.uid), { notes: { 'free/q1': 'запомнить' } }));
    await assertFails(updateDoc(userDoc(db, STUDENT.uid), { bookmarks: Array.from({ length: 301 }, (_, i) => `free/q${i}`) }));
    await assertFails(updateDoc(userDoc(db, STUDENT.uid), { bookmarks: 'free/q1' }));
    const notes = Object.fromEntries(Array.from({ length: 201 }, (_, i) => [`free/q${i}`, 'x']));
    await assertFails(updateDoc(userDoc(db, STUDENT.uid), { notes }));
    await assertFails(updateDoc(userDoc(db, STUDENT.uid), { notes: 'текст' }));
    // чужие закладки не тронуть
    await assertFails(updateDoc(userDoc(as(OTHER), STUDENT.uid), { bookmarks: [] }));
  });

  it('свой профиль можно удалить («Удалить аккаунт»), забаненному и админу — нельзя', async () => {
    await assertSucceeds(deleteDoc(userDoc(as(STUDENT), STUDENT.uid)));
    await assertFails(deleteDoc(userDoc(as(BANNED), BANNED.uid)));
    await assertFails(deleteDoc(userDoc(as(ADMIN), ADMIN.uid)));
  });

  it('согласие: пишется с временем сервера, чужое и с выдуманной датой - нет', async () => {
    await assertSucceeds(updateDoc(userDoc(as(STUDENT), STUDENT.uid), { consentVersion: '2026-12-15', consentAt: serverTimestamp() }));
    await assertFails(updateDoc(userDoc(as(STUDENT), STUDENT.uid), { consentVersion: '2027-01-01', consentAt: Timestamp.fromMillis(1) }));
    await assertFails(updateDoc(userDoc(as(OTHER), STUDENT.uid), { consentVersion: '2026-12-15', consentAt: serverTimestamp() }));
    // обычные записи профиля после этого работают
    await assertSucceeds(updateDoc(userDoc(as(STUDENT), STUDENT.uid), { bookmarks: ['free/q1'] }));
  });

  it('вместе с профилем удаляются свои жалобы и отклонённая заявка; одобренная и чужое остаются', async () => {
    const put = (status: string) => env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore() as unknown as Firestore;
      await setDoc(doc(db, 'questionReports', 'r1'), { uid: STUDENT.uid });
      await setDoc(doc(db, 'questionReports', 'r2'), { uid: OTHER.uid });
      await setDoc(doc(db, 'paymentRequests', STUDENT.uid), { uid: STUDENT.uid, status });
    });
    const remove = (...paths: [string, string][]) => {
      const db = as(STUDENT);
      const b = writeBatch(db);
      b.delete(userDoc(db, STUDENT.uid));
      paths.forEach(([c, id]) => b.delete(doc(db, c, id)));
      return b.commit();
    };
    await put('approved');
    await assertFails(remove(['paymentRequests', STUDENT.uid]));
    await assertFails(remove(['questionReports', 'r2']));
    await put('rejected');
    await assertFails(deleteDoc(doc(as(STUDENT), 'paymentRequests', STUDENT.uid)));
    await assertFails(deleteDoc(doc(as(STUDENT), 'questionReports', 'r1')));
    await assertSucceeds(remove(['paymentRequests', STUDENT.uid], ['questionReports', 'r1']));
  });

  it('свои результаты можно удалить, чужие — нельзя', async () => {
    let mine = '';
    let theirs = '';
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore() as unknown as Firestore;
      mine = (await addDoc(collection(db, 'attempts'), { userId: STUDENT.uid, kind: 'collection', targetId: 'free', correct: 1, total: 1, createdAt: 1 })).id;
      theirs = (await addDoc(collection(db, 'attempts'), { userId: OTHER.uid, kind: 'collection', targetId: 'free', correct: 1, total: 1, createdAt: 1 })).id;
    });
    await assertFails(deleteDoc(doc(as(STUDENT), 'attempts', theirs)));
    await assertSucceeds(deleteDoc(doc(as(STUDENT), 'attempts', mine)));
  });
});

describe('чужой профиль', () => {
  it('обычный пользователь не читает, не меняет и не удаляет чужой профиль', async () => {
    const db = as(STUDENT);
    await assertFails(getDoc(userDoc(db, OTHER.uid)));
    await assertFails(updateDoc(userDoc(db, OTHER.uid), { lastActiveAt: 123 }));
    await assertFails(updateDoc(userDoc(db, OTHER.uid), { vipUntil: Date.now() + DAY }));
    await assertFails(updateDoc(userDoc(db, OTHER.uid), { sessionAuthTime: 0 }));
    await assertFails(deleteDoc(userDoc(db, OTHER.uid)));
  });

  it('VIP не может выдать VIP другому', async () => {
    await assertFails(updateDoc(userDoc(as(VIP), OTHER.uid), { vipUntil: Date.now() + DAY }));
  });

  it('нельзя создать профиль за другого', async () => {
    await assertFails(setDoc(userDoc(as(STUDENT), 'someone-else'), profile('someone@example.com')));
  });
});

describe('админ', () => {
  it('выдаёт и снимает VIP, назначает и снимает админа, банит, удаляет профиль', async () => {
    const db = as(ADMIN);
    await assertSucceeds(updateDoc(userDoc(db, OTHER.uid), { vipUntil: Date.now() + 30 * DAY }));
    await assertSucceeds(updateDoc(userDoc(db, OTHER.uid), { vipUntil: 0 }));
    await assertSucceeds(updateDoc(userDoc(db, OTHER.uid), { role: 'admin', adminRevoked: false }));
    await assertSucceeds(updateDoc(userDoc(db, OTHER.uid), { role: 'student', adminRevoked: true }));
    await assertSucceeds(updateDoc(userDoc(db, OTHER.uid), { banned: true, bannedAt: Date.now(), sessionAuthTime: 0 }));
    await assertSucceeds(getDoc(userDoc(db, OTHER.uid)));
    await assertSucceeds(deleteDoc(userDoc(db, OTHER.uid)));
  });

  it('«выйти на всех устройствах» — только sessionAuthTime = 0, не произвольное время', async () => {
    const db = as(ADMIN);
    await assertSucceeds(updateDoc(userDoc(db, OTHER.uid), { sessionAuthTime: 0 }));
    await assertFails(updateDoc(userDoc(db, STUDENT.uid), { sessionAuthTime: T_OTHER_DEVICE }));
  });

  it('не пишет другим лишние поля и неверную роль', async () => {
    const db = as(ADMIN);
    await assertFails(updateDoc(userDoc(db, OTHER.uid), { role: 'owner' }));
    await assertFails(updateDoc(userDoc(db, OTHER.uid), { email: 'x@example.com' }));
    await assertFails(updateDoc(userDoc(db, OTHER.uid), { attemptsCount: 999 }));
  });

  it('не меняет права самому себе', async () => {
    const db = as(ADMIN);
    await assertFails(updateDoc(userDoc(db, ADMIN.uid), { role: 'student' }));
    await assertFails(updateDoc(userDoc(db, ADMIN.uid), { vipUntil: Date.now() + DAY }));
  });

  it('пишет каталог; обычный пользователь — нет', async () => {
    await assertSucceeds(updateDoc(doc(as(ADMIN), 'collections', 'paid'), { isFree: true }));
    await assertFails(updateDoc(doc(as(VIP), 'collections', 'paid'), { isFree: true }));
  });

  it('старых реквизитов (config/payment) больше нет: их не читает и не пишет никто', async () => {
    const pay = { recipient: 'Y', iin: '', bank: '', bik: '', iban: 'KZ01', amount: '4990', updatedAt: 1 };
    await assertFails(setDoc(doc(as(ADMIN), 'config', 'payment'), pay));
    await assertFails(getDoc(doc(as(VIP), 'config', 'payment')));
  });

  it('админ, снятый с роли (role = student), прав админа не имеет', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore() as unknown as Firestore, 'users', ADMIN.uid), { role: 'student', adminRevoked: true });
    });
    await assertFails(updateDoc(userDoc(as(ADMIN), OTHER.uid), { vipUntil: Date.now() + DAY }));
    await assertFails(getDoc(question(as(ADMIN), 'paid')));
  });
});

describe('попытки в сборниках по 20 («сборник~номер»)', () => {
  const save = (targetId: string, kind = 'collection') =>
    addDoc(collection(as(STUDENT), 'attempts'), { userId: STUDENT.uid, kind, targetId, correct: 12, total: 20, createdAt: Date.now() });

  it('симулятор из предметов: сборник должен быть в базе, номер обязателен', async () => {
    await assertSucceeds(save('paid~200001', 'exam'));
    await assertSucceeds(save('b1', 'exam'));
    await assertFails(save('nope~200001', 'exam'));
    await assertFails(save('paid', 'exam'));
    await assertFails(save('paid~x', 'exam'));
  });

  it('принимаются, если сборник в базе есть', async () => {
    await assertSucceeds(save('free~0'));
    await assertSucceeds(save('free~40'));
    await assertSucceeds(save('free'));
  });
  it('чужой вид id и несуществующий сборник не проходят', async () => {
    await assertFails(save('net-takogo~20'));
    await assertFails(save('free~'));
    await assertFails(save('free~20~40'));
    await assertFails(save('~20'));
    await assertFails(save('free~0', 'exam'));
  });
});

describe('одно устройство на аккаунт (sessionAuthTime)', () => {
  // Вошли со второго устройства: в профиле теперь его время входа. Первое устройство (старый токен) — отрезано.
  async function loginFromAnotherDevice(uid: string): Promise<void> {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore() as unknown as Firestore, 'users', uid), { sessionAuthTime: T_OTHER_DEVICE });
    });
  }
  const oldDevice = (w: Who) => as({ ...w, authTime: T_LOGIN });
  const newDevice = (w: Who) => as({ ...w, authTime: T_OTHER_DEVICE });

  it('VIP: старое устройство теряет платные вопросы, новое — читает', async () => {
    await assertSucceeds(getDoc(question(oldDevice(VIP), 'paid')));
    await loginFromAnotherDevice(VIP.uid);
    await assertFails(getDoc(question(oldDevice(VIP), 'paid')));
    await assertSucceeds(getDoc(question(newDevice(VIP), 'paid')));
  });

  it('старое устройство не сохраняет попытки и не отправляет заявку об оплате', async () => {
    await loginFromAnotherDevice(STUDENT.uid);
    const attempt = { userId: STUDENT.uid, kind: 'collection', targetId: 'free', correct: 1, total: 2, createdAt: Date.now() };
    await assertFails(addDoc(collection(oldDevice(STUDENT), 'attempts'), attempt));
    await assertSucceeds(addDoc(collection(newDevice(STUDENT), 'attempts'), attempt));
    const payReq = { uid: STUDENT.uid, email: STUDENT.email, amount: 4937, status: 'pending', createdAt: serverTimestamp() };
    await assertFails(setDoc(doc(oldDevice(STUDENT), 'paymentRequests', STUDENT.uid), payReq));
    await assertSucceeds(setDoc(doc(newDevice(STUDENT), 'paymentRequests', STUDENT.uid), payReq));
  });

  it('админ: со старого устройства прав админа нет', async () => {
    await loginFromAnotherDevice(ADMIN.uid);
    await assertFails(updateDoc(userDoc(oldDevice(ADMIN), OTHER.uid), { vipUntil: Date.now() + DAY }));
    await assertFails(getDoc(question(oldDevice(ADMIN), 'hiddenFree')));
    await assertSucceeds(updateDoc(userDoc(newDevice(ADMIN), OTHER.uid), { vipUntil: Date.now() + DAY }));
  });

  it('«выйти на всех устройствах» (sessionAuthTime = 0) отрезает текущее устройство', async () => {
    await assertSucceeds(updateDoc(userDoc(as(ADMIN), VIP.uid), { sessionAuthTime: 0 }));
    await assertFails(getDoc(question(as(VIP), 'paid')));
  });

  it('нельзя подставить чужое время входа: только auth_time своего токена', async () => {
    await assertFails(updateDoc(userDoc(oldDevice(VIP), VIP.uid), { sessionAuthTime: T_OTHER_DEVICE + 1 }));
  });

  it('старое устройство не может само вернуть себе сессию (последний вход побеждает)', async () => {
    await loginFromAnotherDevice(VIP.uid);
    await assertFails(updateDoc(userDoc(oldDevice(VIP), VIP.uid), { sessionAuthTime: T_LOGIN }));
    await assertFails(getDoc(question(oldDevice(VIP), 'paid')));
  });

  it('новый вход на старом устройстве (свежий токен) забирает сессию', async () => {
    await loginFromAnotherDevice(VIP.uid);
    const T_RELOGIN = T_OTHER_DEVICE + 100;
    const relogin = as({ ...VIP, authTime: T_RELOGIN });
    await assertSucceeds(updateDoc(userDoc(relogin, VIP.uid), { sessionAuthTime: T_RELOGIN, lastLoginAt: Date.now() }));
    await assertSucceeds(getDoc(question(relogin, 'paid')));
    await assertFails(getDoc(question(newDevice(VIP), 'paid')));
  });

  it('после «выйти на всех устройствах» старые токены сессию не вернут, а новый вход — вернёт', async () => {
    await assertSucceeds(updateDoc(userDoc(as(ADMIN), VIP.uid), { sessionAuthTime: 0, sessionsRevokedAt: serverTimestamp() }));
    // старый токен: его вход раньше отзыва
    await assertFails(updateDoc(userDoc(oldDevice(VIP), VIP.uid), { sessionAuthTime: T_LOGIN }));
    await assertFails(getDoc(question(oldDevice(VIP), 'paid')));
    // вошли заново после отзыва
    const fresh = Math.floor(Date.now() / 1000) + 5;
    const relogin = as({ ...VIP, authTime: fresh });
    await assertSucceeds(updateDoc(userDoc(relogin, VIP.uid), { sessionAuthTime: fresh }));
    await assertSucceeds(getDoc(question(relogin, 'paid')));
  });

  it('бан тоже отзывает сеансы', async () => {
    await assertSucceeds(updateDoc(userDoc(as(ADMIN), STUDENT.uid), {
      banned: true, bannedAt: Date.now(), sessionAuthTime: 0, sessionsRevokedAt: serverTimestamp(),
    }));
    await assertFails(updateDoc(userDoc(as(STUDENT), STUDENT.uid), { sessionAuthTime: T_LOGIN }));
  });

  it('время отзыва: только админ и только время сервера; пользователь себе не пишет', async () => {
    await assertFails(updateDoc(userDoc(as(ADMIN), VIP.uid), { sessionsRevokedAt: Timestamp.fromMillis(Date.now() + 365 * DAY) }));
    await assertFails(updateDoc(userDoc(as(ADMIN), VIP.uid), { sessionsRevokedAt: 0 }));
    await assertFails(updateDoc(userDoc(as(VIP), VIP.uid), { sessionsRevokedAt: serverTimestamp() }));
  });
});

describe('заявки «Я оплатил» (paymentRequests)', () => {
  const req = (db: Firestore, uid: string) => doc(db, 'paymentRequests', uid);
  const fresh = (w: Who) => ({ uid: w.uid, email: w.email, amount: 4937, status: 'pending', createdAt: serverTimestamp() });
  /** Заявка, уже лежащая в базе (как будто создана раньше). */
  async function putRequest(uid: string, email: string, status: string): Promise<void> {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore() as unknown as Firestore, 'paymentRequests', uid), {
        uid, email, amount: 4937, status, createdAt: Timestamp.fromMillis(Date.now() - DAY),
      });
    });
  }

  it('пользователь создаёт свою заявку и читает её', async () => {
    await assertSucceeds(setDoc(req(as(STUDENT), STUDENT.uid), fresh(STUDENT)));
    await assertSucceeds(getDoc(req(as(STUDENT), STUDENT.uid)));
  });

  it('нельзя: заявка за другого, чужой email, сразу approved, своё время, лишние поля', async () => {
    const db = as(STUDENT);
    await assertFails(setDoc(req(db, OTHER.uid), { ...fresh(STUDENT), uid: OTHER.uid }));
    await assertFails(setDoc(req(db, OTHER.uid), fresh(OTHER)));
    await assertFails(setDoc(req(db, STUDENT.uid), { ...fresh(STUDENT), email: 'other@example.com' }));
    await assertFails(setDoc(req(db, STUDENT.uid), { ...fresh(STUDENT), status: 'approved' }));
    await assertFails(setDoc(req(db, STUDENT.uid), { ...fresh(STUDENT), createdAt: Timestamp.fromMillis(Date.now()) }));
    await assertFails(setDoc(req(db, STUDENT.uid), { ...fresh(STUDENT), vipDays: 365 }));
  });

  it('сумма оплаты по Kaspi QR: целое число от 4 891 до 4 989, без неё заявку не создать', async () => {
    const db = as(STUDENT);
    const { amount: _skip, ...noAmount } = fresh(STUDENT);
    void _skip;
    await assertFails(setDoc(req(db, STUDENT.uid), noAmount));
    await assertFails(setDoc(req(db, STUDENT.uid), { ...fresh(STUDENT), amount: 4890 }));
    await assertFails(setDoc(req(db, STUDENT.uid), { ...fresh(STUDENT), amount: 4990 }));
    await assertFails(setDoc(req(db, STUDENT.uid), { ...fresh(STUDENT), amount: 4937.5 }));
    await assertFails(setDoc(req(db, STUDENT.uid), { ...fresh(STUDENT), amount: '4937' }));
    await assertSucceeds(setDoc(req(db, STUDENT.uid), { ...fresh(STUDENT), amount: 4891 }));
    await env.withSecurityRulesDisabled(async (ctx) => {
      await deleteDoc(doc(ctx.firestore() as unknown as Firestore, 'paymentRequests', STUDENT.uid));
    });
    await assertSucceeds(setDoc(req(db, STUDENT.uid), { ...fresh(STUDENT), amount: 4989 }));
  });

  it('гость, старое устройство, неподтверждённая почта и забаненный заявку не создают', async () => {
    await assertFails(setDoc(req(guest(), STUDENT.uid), fresh(STUDENT)));
    await env.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore() as unknown as Firestore, 'users', STUDENT.uid), { sessionAuthTime: T_OTHER_DEVICE });
    });
    await assertFails(setDoc(req(as(STUDENT), STUDENT.uid), fresh(STUDENT)));
    await assertFails(setDoc(req(as(UNVERIFIED_VIP), UNVERIFIED_VIP.uid), fresh(UNVERIFIED_VIP)));
    await assertFails(setDoc(req(as(BANNED), BANNED.uid), fresh(BANNED)));
  });

  it('одна активная заявка: пока pending — новую не подать и статус себе не поменять', async () => {
    await putRequest(STUDENT.uid, STUDENT.email, 'pending');
    const db = as(STUDENT);
    await assertFails(setDoc(req(db, STUDENT.uid), fresh(STUDENT)));
    await assertFails(updateDoc(req(db, STUDENT.uid), { status: 'approved' }));
    await assertFails(deleteDoc(req(db, STUDENT.uid)));
  });

  it('после рассмотрения можно подать новую, но только как pending', async () => {
    await putRequest(STUDENT.uid, STUDENT.email, 'rejected');
    await assertFails(updateDoc(req(as(STUDENT), STUDENT.uid), { status: 'approved' }));
    await assertSucceeds(setDoc(req(as(STUDENT), STUDENT.uid), fresh(STUDENT)));
    await putRequest(VIP.uid, VIP.email, 'approved');
    await assertSucceeds(setDoc(req(as(VIP), VIP.uid), fresh(VIP)));
  });

  it('чужую заявку не читает и не меняет', async () => {
    await putRequest(OTHER.uid, OTHER.email, 'pending');
    await assertFails(getDoc(req(as(STUDENT), OTHER.uid)));
    await assertFails(updateDoc(req(as(VIP), OTHER.uid), { status: 'approved', resolvedAt: serverTimestamp(), resolvedBy: VIP.uid }));
  });

  it('админ видит заявки и одобряет: VIP + журнал + статус одним пакетом', async () => {
    await putRequest(STUDENT.uid, STUDENT.email, 'pending');
    const db = as(ADMIN);
    await assertSucceeds(getDoc(req(db, STUDENT.uid)));
    const b = writeBatch(db);
    b.update(userDoc(db, STUDENT.uid), { vipUntil: Date.now() + 30 * DAY });
    b.set(doc(collection(db, 'vipLog')), { userId: STUDENT.uid, adminId: ADMIN.uid, adminName: 'admin', action: 'add', vipUntil: 1, createdAt: 1 });
    b.update(req(db, STUDENT.uid), { status: 'approved', resolvedAt: serverTimestamp(), resolvedBy: ADMIN.uid });
    await assertSucceeds(b.commit());
  });

  it('админ отклоняет; нельзя: рассмотреть повторно, чужое имя или время, лишние поля', async () => {
    await putRequest(STUDENT.uid, STUDENT.email, 'pending');
    const db = as(ADMIN);
    await assertFails(updateDoc(req(db, STUDENT.uid), { status: 'approved', resolvedAt: serverTimestamp(), resolvedBy: OTHER.uid }));
    await assertFails(updateDoc(req(db, STUDENT.uid), { status: 'approved', resolvedAt: Timestamp.fromMillis(1), resolvedBy: ADMIN.uid }));
    await assertFails(updateDoc(req(db, STUDENT.uid), { status: 'paid', resolvedAt: serverTimestamp(), resolvedBy: ADMIN.uid }));
    await assertFails(updateDoc(req(db, STUDENT.uid), { status: 'approved', email: 'x@example.com', resolvedAt: serverTimestamp(), resolvedBy: ADMIN.uid }));
    await assertSucceeds(updateDoc(req(db, STUDENT.uid), { status: 'rejected', resolvedAt: serverTimestamp(), resolvedBy: ADMIN.uid }));
    await assertFails(updateDoc(req(db, STUDENT.uid), { status: 'approved', resolvedAt: serverTimestamp(), resolvedBy: ADMIN.uid }));
  });
});

describe('жалобы на вопросы (questionReports)', () => {
  const today = () => Math.floor(Date.now() / DAY);
  const rid = (w: Who, n: number, day = today()) => `${w.uid}_${day}_${n}`;
  const report = (w: Who, n: number, extra: Record<string, unknown> = {}) => ({
    uid: w.uid, email: w.email, qid: 'free/q1', colId: 'free', kind: 'answer', comment: 'правильный ответ B',
    questionText: 'Q', day: today(), n, status: 'open', createdAt: serverTimestamp(), ...extra,
  });
  const rep = (db: Firestore, id: string) => doc(db, 'questionReports', id);

  it('пользователь отправляет жалобу на вопрос, в том числе из платного сборника', async () => {
    await assertSucceeds(setDoc(rep(as(STUDENT), rid(STUDENT, 1)), report(STUDENT, 1)));
    await assertSucceeds(setDoc(rep(as(VIP), rid(VIP, 1)), report(VIP, 1, { qid: 'paid/q1', colId: 'paid' })));
  });

  it('не больше 10 в день: номер 1…10 и занятый номер не перезаписать', async () => {
    const db = as(STUDENT);
    for (let n = 1; n <= 10; n++) await assertSucceeds(setDoc(rep(db, rid(STUDENT, n)), report(STUDENT, n)));
    await assertFails(setDoc(rep(db, rid(STUDENT, 11)), report(STUDENT, 11)));
    await assertFails(setDoc(rep(db, rid(STUDENT, 0)), report(STUDENT, 0)));
    await assertFails(setDoc(rep(db, rid(STUDENT, 3)), report(STUDENT, 3, { comment: 'ещё раз' })));
  });

  it('нельзя обойти лимит: чужой или вчерашний/завтрашний день, id не по формату', async () => {
    const db = as(STUDENT);
    await assertFails(setDoc(rep(db, rid(STUDENT, 1, today() + 1)), report(STUDENT, 1, { day: today() + 1 })));
    await assertFails(setDoc(rep(db, rid(STUDENT, 1, today() - 1)), report(STUDENT, 1, { day: today() - 1 })));
    await assertFails(setDoc(rep(db, `${STUDENT.uid}_${today()}_1_x`), report(STUDENT, 1)));
    await assertFails(setDoc(rep(db, rid(STUDENT, 2)), report(STUDENT, 1)));
    await assertFails(setDoc(rep(db, 'random-id'), report(STUDENT, 1)));
  });

  it('нельзя: за другого, чужой email, несуществующий вопрос, неверный вид, длинный комментарий, свой статус и время', async () => {
    const db = as(STUDENT);
    await assertFails(setDoc(rep(db, rid(OTHER, 1)), report(OTHER, 1)));
    await assertFails(setDoc(rep(db, rid(STUDENT, 1)), report(STUDENT, 1, { email: 'x@example.com' })));
    await assertFails(setDoc(rep(db, rid(STUDENT, 1)), report(STUDENT, 1, { qid: 'free/nope' })));
    await assertFails(setDoc(rep(db, rid(STUDENT, 1)), report(STUDENT, 1, { qid: 'paid/q1', colId: 'free' })));
    await assertFails(setDoc(rep(db, rid(STUDENT, 1)), report(STUDENT, 1, { kind: 'spam' })));
    await assertFails(setDoc(rep(db, rid(STUDENT, 1)), report(STUDENT, 1, { comment: 'x'.repeat(301) })));
    await assertFails(setDoc(rep(db, rid(STUDENT, 1)), report(STUDENT, 1, { status: 'resolved' })));
    await assertFails(setDoc(rep(db, rid(STUDENT, 1)), report(STUDENT, 1, { createdAt: Timestamp.fromMillis(1) })));
    await assertFails(setDoc(rep(db, rid(STUDENT, 1)), report(STUDENT, 1, { extra: true })));
    await assertSucceeds(setDoc(rep(db, rid(STUDENT, 1)), report(STUDENT, 1, { comment: 'x'.repeat(300) })));
  });

  it('гость, старое устройство, неподтверждённая почта и забаненный жалобы не отправляют', async () => {
    await assertFails(setDoc(rep(guest(), rid(STUDENT, 1)), report(STUDENT, 1)));
    await assertFails(setDoc(rep(as(UNVERIFIED_VIP), rid(UNVERIFIED_VIP, 1)), report(UNVERIFIED_VIP, 1)));
    await assertFails(setDoc(rep(as(BANNED), rid(BANNED, 1)), report(BANNED, 1)));
    await env.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore() as unknown as Firestore, 'users', STUDENT.uid), { sessionAuthTime: T_OTHER_DEVICE });
    });
    await assertFails(setDoc(rep(as(STUDENT), rid(STUDENT, 1)), report(STUDENT, 1)));
  });

  it('свои жалобы за сегодня видны (подсчёт лимита), чужие — нет; менять и удалять свои нельзя', async () => {
    await assertSucceeds(setDoc(rep(as(STUDENT), rid(STUDENT, 1)), report(STUDENT, 1)));
    await assertSucceeds(setDoc(rep(as(OTHER), rid(OTHER, 1)), report(OTHER, 1)));
    const mine = await assertSucceeds(getDocs(query(collection(as(STUDENT), 'questionReports'),
      where('uid', '==', STUDENT.uid), where('day', '==', today()))));
    if (mine.size !== 1) throw new Error(`ожидалась 1 своя жалоба, получено ${mine.size}`);
    await assertFails(getDocs(query(collection(as(STUDENT), 'questionReports'), where('status', '==', 'open'))));
    await assertFails(getDoc(rep(as(STUDENT), rid(OTHER, 1))));
    await assertFails(updateDoc(rep(as(STUDENT), rid(STUDENT, 1)), { comment: 'другое' }));
    await assertFails(deleteDoc(rep(as(STUDENT), rid(STUDENT, 1))));
  });

  it('админ видит все открытые и отмечает «Решено» только своим uid и временем сервера, один раз', async () => {
    await assertSucceeds(setDoc(rep(as(STUDENT), rid(STUDENT, 1)), report(STUDENT, 1)));
    const db = as(ADMIN);
    await assertSucceeds(getDocs(query(collection(db, 'questionReports'), where('status', '==', 'open'))));
    await assertFails(updateDoc(rep(db, rid(STUDENT, 1)), { status: 'resolved', resolvedAt: serverTimestamp(), resolvedBy: OTHER.uid }));
    await assertFails(updateDoc(rep(db, rid(STUDENT, 1)), { status: 'resolved', resolvedAt: Timestamp.fromMillis(1), resolvedBy: ADMIN.uid }));
    await assertFails(updateDoc(rep(db, rid(STUDENT, 1)), { status: 'resolved', comment: '', resolvedAt: serverTimestamp(), resolvedBy: ADMIN.uid }));
    await assertSucceeds(updateDoc(rep(db, rid(STUDENT, 1)), { status: 'resolved', resolvedAt: serverTimestamp(), resolvedBy: ADMIN.uid }));
    await assertFails(updateDoc(rep(db, rid(STUDENT, 1)), { status: 'resolved', resolvedAt: serverTimestamp(), resolvedBy: ADMIN.uid }));
  });
});

// ---------- группы ----------
describe('группы', () => {
  const GID = 'group-aaaaaaaaaaaaaaaaaaaa';
  const gdoc = (db: Firestore, id = GID) => doc(db, 'groups', id);
  const sdoc = (db: Firestore, id = GID) => doc(db, 'groupStats', id);
  const card = (w: Who, extra: Record<string, unknown> = {}) => ({
    name: w.email.split('@')[0], week: 2950, points: 40, pct: 80, examPct: null, hidden: false, lastAt: 1, ...extra,
  });
  const group = (extra: Record<string, unknown> = {}) => ({
    name: '305 группа', ownerId: STUDENT.uid, size: 5, memberIds: [STUDENT.uid], payStatus: 'none', paidUntil: 0,
    amount: 19950, createdAt: serverTimestamp(), ...extra,
  });
  /** Готовая группа в обход правил. */
  async function put(extra: Record<string, unknown> = {}, members: Record<string, unknown> = { [STUDENT.uid]: card(STUDENT) }): Promise<void> {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore() as unknown as Firestore;
      await setDoc(gdoc(db), group(extra));
      await setDoc(sdoc(db), { members });
    });
  }
  function create(w: Who, g: Record<string, unknown>, c = card(w), id = GID): Promise<void> {
    const db = as(w);
    const b = writeBatch(db);
    b.set(gdoc(db, id), g);
    b.set(sdoc(db, id), { members: { [w.uid]: c } });
    b.update(userDoc(db, w.uid), { groupId: id });
    return b.commit();
  }
  function join(w: Who, ids: string[], user: Record<string, unknown> = {}, c = card(w)): Promise<void> {
    const db = as(w);
    const b = writeBatch(db);
    b.update(gdoc(db), { memberIds: ids });
    b.update(sdoc(db), { [`members.${w.uid}`]: c });
    b.update(userDoc(db, w.uid), { groupId: GID, ...user });
    return b.commit();
  }

  it('создать можно только свою неоплаченную группу на 5-10 мест с верной суммой', async () => {
    await assertFails(create(STUDENT, group({ ownerId: OTHER.uid })));
    await assertFails(create(STUDENT, group({ memberIds: [STUDENT.uid, OTHER.uid] })));
    await assertFails(create(STUDENT, group({ paidUntil: Date.now() + DAY })));
    await assertFails(create(STUDENT, group({ payStatus: 'approved' })));
    await assertFails(create(STUDENT, group({ size: 50 })));
    await assertFails(create(STUDENT, group({ size: 10 })));
    // 4 и 11 мест не бывает, даже если сумма посчитана по той же формуле
    await assertFails(create(STUDENT, group({ size: 4, amount: 16350 })));
    await assertFails(create(STUDENT, group({ size: 11, amount: 37350 })));
    await assertFails(create(STUDENT, group({ size: 7, amount: 26600 })));
    await assertFails(create(STUDENT, group({ size: 7, amount: 26500 })));
    await assertFails(create(STUDENT, group({ amount: 1 })));
    await assertFails(create(STUDENT, group({ name: '' })));
    await assertFails(create(STUDENT, group(), card(STUDENT), 'short'));
    await assertFails(create(UNVERIFIED_VIP, group({ ownerId: UNVERIFIED_VIP.uid, memberIds: [UNVERIFIED_VIP.uid] })));
    await assertSucceeds(create(STUDENT, group()));
    await assertSucceeds(create(OTHER, group({ ownerId: OTHER.uid, memberIds: [OTHER.uid], size: 10, amount: 34950 }), card(OTHER), 'group-bbbbbbbbbbbbbbbbbbbb'));
  });

  it('подходит любое число мест от 5 до 10 со своей суммой', async () => {
    const totals: Record<number, number> = { 5: 20000, 6: 23400, 7: 26600, 8: 29600, 9: 32400, 10: 35000 };
    for (const [size, total] of Object.entries(totals)) {
      for (const amount of [total - 99, total - 1]) {
        await env.withSecurityRulesDisabled(async (ctx) => {
          await setDoc(userDoc(ctx.firestore() as unknown as Firestore, STUDENT.uid), { groupId: '' }, { merge: true });
        });
        await assertSucceeds(create(STUDENT, group({ size: Number(size), amount }), card(STUDENT), `group-size-${size}-${amount}-xxxxxxxx`));
      }
    }
  });

  it('по ссылке видно группу, но не таблицу; списком группы видит только админ', async () => {
    await put();
    await assertSucceeds(getDoc(gdoc(as(OTHER))));
    await assertFails(getDoc(gdoc(guest())));
    await assertFails(getDocs(collection(as(OTHER), 'groups')));
    await assertFails(getDoc(sdoc(as(OTHER))));
    await assertSucceeds(getDoc(sdoc(as(STUDENT))));
    await assertSucceeds(getDoc(sdoc(as(ADMIN))));
    await assertSucceeds(getDocs(query(collection(as(ADMIN), 'groups'), where('payStatus', '==', 'pending'))));
  });

  it('вступить: добавить можно только себя, пока есть места', async () => {
    await put();
    await assertFails(join(OTHER, [STUDENT.uid, VIP.uid]));
    await assertFails(join(OTHER, [OTHER.uid]));
    await assertSucceeds(join(OTHER, [STUDENT.uid, OTHER.uid]));
    await put({ memberIds: [STUDENT.uid, 'a', 'b', 'c', 'd'] });
    await assertFails(join(OTHER, [STUDENT.uid, 'a', 'b', 'c', 'd', OTHER.uid]));
  });

  it('вступление в оплаченную группу даёт VIP ровно до её срока, без оплаты VIP не взять', async () => {
    const until = Date.now() + 20 * DAY;
    await put();
    await assertFails(join(OTHER, [STUDENT.uid, OTHER.uid], { vipUntil: until }));
    await put({ paidUntil: until, payStatus: 'approved' });
    await assertFails(join(OTHER, [STUDENT.uid, OTHER.uid], { vipUntil: until + DAY }));
    // VIP без вступления
    await assertFails(updateDoc(userDoc(as(OTHER), OTHER.uid), { groupId: GID, vipUntil: until }));
    await assertSucceeds(join(OTHER, [STUDENT.uid, OTHER.uid], { vipUntil: until }));
    // админ снял VIP — участник сам его не вернёт
    await assertSucceeds(updateDoc(userDoc(as(ADMIN), OTHER.uid), { vipUntil: 0 }));
    await assertFails(updateDoc(userDoc(as(OTHER), OTHER.uid), { groupId: GID, vipUntil: until }));
  });

  it('до оплаты можно выйти и убрать участника, после оплаты состав заморожен', async () => {
    const ids = [STUDENT.uid, OTHER.uid, VIP.uid];
    const cards = { [STUDENT.uid]: card(STUDENT), [OTHER.uid]: card(OTHER), [VIP.uid]: card(VIP) };
    await put({ memberIds: ids, paidUntil: Date.now() + DAY }, cards);
    await assertFails(updateDoc(gdoc(as(OTHER)), { memberIds: [STUDENT.uid, VIP.uid] }));
    await assertFails(updateDoc(gdoc(as(STUDENT)), { memberIds: [STUDENT.uid, VIP.uid] }));
    await assertFails(updateDoc(sdoc(as(STUDENT)), { [`members.${OTHER.uid}`]: deleteField() }));
    // свою карточку убрать можно всегда
    await assertSucceeds(updateDoc(sdoc(as(OTHER)), { [`members.${OTHER.uid}`]: deleteField() }));

    await put({ memberIds: ids }, cards);
    await assertFails(updateDoc(gdoc(as(OTHER)), { memberIds: [STUDENT.uid, OTHER.uid] }));
    await assertSucceeds(updateDoc(gdoc(as(OTHER)), { memberIds: [STUDENT.uid, VIP.uid] }));
    await assertFails(updateDoc(gdoc(as(STUDENT)), { memberIds: [VIP.uid] }));
    const db = as(STUDENT);
    const b = writeBatch(db);
    b.update(gdoc(db), { memberIds: [STUDENT.uid] });
    b.update(sdoc(db), { [`members.${VIP.uid}`]: deleteField() });
    await assertSucceeds(b.commit());
  });

  it('карточка: только своя, под своим именем, в пределах; скрытые проценты не записать', async () => {
    await put({ memberIds: [STUDENT.uid, OTHER.uid] }, { [STUDENT.uid]: card(STUDENT), [OTHER.uid]: card(OTHER) });
    const mine = (c: Record<string, unknown>) => updateDoc(sdoc(as(OTHER)), { [`members.${OTHER.uid}`]: c });
    await assertSucceeds(mine(card(OTHER, { points: 90 })));
    await assertSucceeds(mine(card(OTHER, { hidden: true, pct: null })));
    await assertFails(mine(card(OTHER, { hidden: true })));
    await assertFails(mine(card(OTHER, { name: 'Чужое имя' })));
    await assertFails(mine(card(OTHER, { points: 99999 })));
    await assertFails(mine(card(OTHER, { pct: 101 })));
    await assertFails(mine(card(OTHER, { extra: 1 })));
    await assertFails(updateDoc(sdoc(as(OTHER)), { [`members.${STUDENT.uid}`]: card(STUDENT, { points: 0 }) }));
    await assertFails(updateDoc(sdoc(as(VIP)), { [`members.${VIP.uid}`]: card(VIP) }));
  });

  it('рейтинг групп: видят вошедшие, пишет участник, очки должны сойтись с таблицей группы', async () => {
    const week = Math.floor((Date.now() + 8 * 3_600_000 + 69 * 3_600_000) / (7 * DAY));
    const rdoc = (w: Who) => doc(as(w), 'groupRating', GID);
    const row = (extra: Record<string, unknown> = {}) => ({
      name: '305 группа', week, points: 90, members: 2, pct: 80, rank: week * 10_000_000 + 180, ...extra,
    });
    await put({ memberIds: [STUDENT.uid, OTHER.uid] }, { [STUDENT.uid]: card(STUDENT, { week }), [OTHER.uid]: card(OTHER, { week, points: 50 }) });
    await assertFails(setDoc(rdoc(VIP), row()));
    await assertFails(setDoc(rdoc(STUDENT), row({ points: 900, rank: week * 10_000_000 + 1800 })));
    await assertFails(setDoc(rdoc(STUDENT), row({ rank: week * 10_000_000 + 9999 })));
    await assertFails(setDoc(rdoc(STUDENT), row({ week: week + 1, rank: (week + 1) * 10_000_000 + 180 })));
    await assertFails(setDoc(rdoc(STUDENT), row({ name: 'Другая' })));
    await assertFails(setDoc(rdoc(STUDENT), row({ members: 1 })));
    await assertFails(setDoc(rdoc(STUDENT), row({ pct: 101 })));
    await assertFails(setDoc(rdoc(STUDENT), row({ extra: 1 })));
    await assertSucceeds(setDoc(rdoc(STUDENT), row()));
    await assertSucceeds(setDoc(rdoc(OTHER), row({ pct: null })));
    const top = (db: Firestore) => getDocs(query(collection(db, 'groupRating'), where('rank', '>', week * 10_000_000), orderBy('rank', 'desc'), limit(10)));
    await assertSucceeds(top(as(VIP)));
    await assertFails(top(guest()));
    // скрытие: только админ, только hidden и rank; участник вернуть группу не может
    const hide = { hidden: true, rank: 0 };
    const rank = week * 10_000_000 + 180;
    await assertFails(updateDoc(rdoc(STUDENT), hide));
    await assertFails(updateDoc(rdoc(ADMIN), { hidden: true }));
    await assertFails(updateDoc(rdoc(ADMIN), { ...hide, name: 'x' }));
    await assertSucceeds(updateDoc(rdoc(ADMIN), hide));
    await assertFails(setDoc(rdoc(STUDENT), row()));
    await assertFails(updateDoc(rdoc(STUDENT), { hidden: deleteField(), rank }));
    await assertFails(updateDoc(rdoc(VIP), { hidden: deleteField(), rank }));
    await assertFails(updateDoc(rdoc(ADMIN), { hidden: deleteField(), rank: rank + 1 }));
    await assertSucceeds(updateDoc(rdoc(ADMIN), { hidden: deleteField(), rank }));
    await assertSucceeds(setDoc(rdoc(STUDENT), row()));
    await assertFails(deleteDoc(rdoc(STUDENT)));
    await assertSucceeds(deleteDoc(rdoc(ADMIN)));

    // прошлая неделя в очки не входит
    await put({ memberIds: [STUDENT.uid, OTHER.uid] }, { [STUDENT.uid]: card(STUDENT, { week, points: 33 }), [OTHER.uid]: card(OTHER, { week: week - 1 }) });
    await assertFails(setDoc(rdoc(STUDENT), row()));
    await assertSucceeds(setDoc(rdoc(STUDENT), row({ points: 33, rank: week * 10_000_000 + 66 })));

    // 92 очка на семерых: 13,14 округляется вниз до 13,1
    const seven = [STUDENT.uid, ...Array.from({ length: 6 }, (_, i) => `m${i}`)];
    await put({ size: 7, memberIds: seven }, Object.fromEntries(seven.map((id, i) => [id, card(STUDENT, { week, points: i ? 13 : 14 })])));
    await assertFails(setDoc(rdoc(STUDENT), row({ points: 92, members: 7, rank: week * 10_000_000 + 132 })));
    await assertSucceeds(setDoc(rdoc(STUDENT), row({ points: 92, members: 7, rank: week * 10_000_000 + 131 })));

    // полная группа из 10: правила укладываются в лимит вычислений
    const ids = [STUDENT.uid, ...Array.from({ length: 9 }, (_, i) => `m${i}`)];
    await put({ size: 10, memberIds: ids }, Object.fromEntries(ids.map((id, i) => [id, card(STUDENT, { week, points: 10 + i })])));
    await assertSucceeds(setDoc(rdoc(STUDENT), row({ points: 145, members: 10, rank: week * 10_000_000 + 145 })));
  });

  it('оплата группы из 10 человек проходит одним пакетом; себе админ VIP не пишет, даже если сам в группе', async () => {
    const until = Date.now() + 30 * DAY;
    const others = Array.from({ length: 9 }, (_, i) => `m${i}`);
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore() as unknown as Firestore;
      for (const uid of others) await setDoc(doc(db, 'users', uid), profile(`${uid}@example.com`));
    });
    await put({ ownerId: 'm0', size: 10, memberIds: [...others, ADMIN.uid], payStatus: 'pending' });
    const db = as(ADMIN);
    const approve = (uids: string[]) => {
      const b = writeBatch(db);
      for (const uid of uids) {
        b.update(doc(db, 'users', uid), { vipUntil: until });
        b.set(doc(collection(db, 'vipLog')), { userId: uid, adminId: ADMIN.uid, adminName: 'a', action: 'add', vipUntil: until, createdAt: 1 });
      }
      b.update(gdoc(db), { payStatus: 'approved', paidUntil: until, resolvedAt: serverTimestamp(), resolvedBy: ADMIN.uid });
      return b.commit();
    };
    // один «лишний» участник - сам админ - отклоняет весь пакет, поэтому клиент его пропускает (approveGroupPayment)
    await assertFails(approve([...others, ADMIN.uid]));
    await assertSucceeds(approve(others));
  });

  it('оплата: заявку подаёт старший, подтверждает только админ и выдаёт VIP участникам одним пакетом', async () => {
    await put({ memberIds: [STUDENT.uid, OTHER.uid] });
    const pending = { payStatus: 'pending', requestedAt: serverTimestamp() };
    const until = Date.now() + 30 * DAY;
    const approved = { payStatus: 'approved', paidUntil: until, resolvedAt: serverTimestamp(), resolvedBy: ADMIN.uid };
    await assertFails(updateDoc(gdoc(as(OTHER)), pending));
    await assertFails(updateDoc(gdoc(as(STUDENT)), { ...pending, paidUntil: until }));
    await assertFails(updateDoc(gdoc(as(ADMIN)), approved));
    await assertSucceeds(updateDoc(gdoc(as(STUDENT)), pending));
    await assertFails(updateDoc(gdoc(as(STUDENT)), pending));
    await assertFails(updateDoc(gdoc(as(STUDENT)), { ...approved, resolvedBy: STUDENT.uid }));
    const db = as(ADMIN);
    const b = writeBatch(db);
    b.update(gdoc(db), approved);
    for (const uid of [STUDENT.uid, OTHER.uid]) b.update(userDoc(db, uid), { vipUntil: until });
    await assertSucceeds(b.commit());
    // продлить: новая заявка поверх рассмотренной
    await assertSucceeds(updateDoc(gdoc(as(STUDENT)), pending));
  });
});

describe('преподаватели', () => {
  const NEW = { uid: 'newteacher', email: 'marat@teacher.protocol-75.surge.sh', verified: false } as const;
  const teacherDoc = (extra: Record<string, unknown> = {}) => ({
    ...profile(NEW.email, { role: 'teacher', sessionAuthTime: 0, teacherCols: ['paid'] }), ...extra,
  });
  const put = (extra: Record<string, unknown> = {}) => env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore() as unknown as Firestore;
    await setDoc(doc(db, 'users', TEACHER.uid), profile(TEACHER.email, { role: 'teacher', teacherCols: ['paid', 'hiddenFree'], ...extra }));
    await setDoc(doc(db, 'collections', 'paid2'), { title: { ru: 'paid2' }, questionCount: 1, isFree: false });
    await setDoc(doc(db, 'collections', 'paid2', 'questions', 'q1'), { correct: 0, position: 1, translations: {} });
  });

  it('читает только открытые ему сборники, без подтверждения почты; скрытые - нет', async () => {
    await put();
    const db = as(TEACHER);
    await assertSucceeds(getDoc(question(db, 'paid')));
    await assertSucceeds(getDocs(query(collection(db, 'collections', 'paid', 'questions'), orderBy('position'), where('position', '>', 0))));
    await assertFails(getDoc(question(db, 'paid2')));
    await assertFails(getDoc(question(db, 'hiddenFree')));
  });

  it('закрыли доступ, забанили или вошли с другого устройства - вопросы закрыты', async () => {
    for (const extra of [{ teacherCols: [] }, { banned: true }, { sessionAuthTime: T_OTHER_DEVICE }]) {
      await put(extra);
      await assertFails(getDoc(question(as(TEACHER), 'paid')));
    }
  });

  it('список сборников у студента доступа не даёт', async () => {
    await put({ role: 'student' });
    await assertFails(getDoc(question(as({ ...TEACHER, verified: true }), 'paid')));
  });

  it('профиль преподавателя создаёт только админ, и только без VIP', async () => {
    const at = (w: Who) => userDoc(as(w), NEW.uid);
    await assertFails(setDoc(at(STUDENT), teacherDoc()));
    await assertFails(setDoc(at(NEW), teacherDoc({ sessionAuthTime: T_LOGIN })));
    await assertFails(setDoc(at(ADMIN), teacherDoc({ role: 'admin' })));
    await assertFails(setDoc(at(ADMIN), teacherDoc({ vipUntil: Date.now() + DAY })));
    await assertSucceeds(setDoc(at(ADMIN), teacherDoc()));
    // первый вход самого преподавателя
    await assertSucceeds(updateDoc(at(NEW), { sessionAuthTime: T_LOGIN, lastLoginAt: Date.now() }));
    await assertSucceeds(getDoc(question(as(NEW), 'paid')));
  });

  it('доступ меняет админ, а не сам преподаватель', async () => {
    await put();
    await assertFails(updateDoc(userDoc(as(TEACHER), TEACHER.uid), { teacherCols: ['paid', 'paid2'] }));
    await assertFails(updateDoc(userDoc(as(STUDENT), STUDENT.uid), { role: 'teacher', teacherCols: ['paid'] }));
    await assertSucceeds(updateDoc(userDoc(as(ADMIN), TEACHER.uid), { teacherCols: ['paid2'] }));
    await assertSucceeds(getDoc(question(as(TEACHER), 'paid2')));
    await assertFails(getDoc(question(as(TEACHER), 'paid')));
  });
});

describe('напоминания: настройки', () => {
  const prefs = (extra: Record<string, unknown> = {}) => ({ emailOff: false, locale: 'ru', updatedAt: serverTimestamp(), ...extra });
  const push = (endpoint: string) => ({ push: { endpoint, p256dh: 'k', auth: 'a' } });
  const ref = (w: Who, uid = w.uid) => doc(as(w), 'reminderPrefs', uid);

  it('свои - читать, менять, удалять; чужие и мусор - нельзя', async () => {
    await assertSucceeds(getDoc(ref(VIP)));
    await assertSucceeds(setDoc(ref(VIP), prefs({ emailOff: true }), { merge: true }));
    await assertFails(getDoc(ref(STUDENT, VIP.uid)));
    await assertFails(setDoc(ref(STUDENT, VIP.uid), prefs()));
    await assertFails(setDoc(ref(VIP), prefs({ extra: 1 })));
    await assertFails(setDoc(doc(guest(), 'reminderPrefs', 'x'), prefs()));
    await assertFails(getDoc(doc(as(VIP), 'reminderLog', VIP.uid)));
    await assertSucceeds(deleteDoc(ref(VIP)));
  });

  it('адрес уведомлений - только настоящая служба браузера', async () => {
    for (const ok of ['https://fcm.googleapis.com/fcm/send/abc', 'https://updates.push.services.mozilla.com/wpush/v2/abc', 'https://web.push.apple.com/abc', 'https://wns2-par02p.notify.windows.com/w/?token=abc']) {
      await assertSucceeds(setDoc(ref(VIP), prefs(push(ok))));
    }
    for (const bad of ['https://evil.example/fcm.googleapis.com/x', 'http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.evil.example/x', 'https://evil.example/a.push.apple.com/x']) {
      await assertFails(setDoc(ref(VIP), prefs(push(bad))));
    }
    await assertSucceeds(setDoc(ref(VIP), prefs({ push: deleteField() }), { merge: true }));
  });
});
