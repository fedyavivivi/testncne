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
  doc, getDoc, setDoc, updateDoc, deleteDoc, addDoc, collection, increment, setLogLevel, serverTimestamp, Timestamp,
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
    await setDoc(doc(db, 'config', 'payment'), { recipient: 'X', iin: '', bank: '', bik: '', iban: 'KZ00', amount: '4990' });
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

  it('не читает вопросы платного и скрытого сборника', async () => {
    await assertFails(getDoc(question(guest(), 'paid')));
    await assertFails(getDoc(question(guest(), 'hiddenFree')));
  });

  it('не читает профили, реквизиты и не пишет в каталог', async () => {
    await assertFails(getDoc(userDoc(guest(), STUDENT.uid)));
    await assertFails(getDoc(doc(guest(), 'config', 'payment')));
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

  it('нельзя удалить свой профиль', async () => {
    await assertFails(deleteDoc(userDoc(as(STUDENT), STUDENT.uid)));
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

  it('пишет каталог и реквизиты; обычный пользователь — нет', async () => {
    await assertSucceeds(updateDoc(doc(as(ADMIN), 'collections', 'paid'), { isFree: true }));
    const pay = { recipient: 'Y', iin: '', bank: '', bik: '', iban: 'KZ01', amount: '4990', updatedAt: 1 };
    await assertSucceeds(setDoc(doc(as(ADMIN), 'config', 'payment'), pay));
    await assertFails(setDoc(doc(as(VIP), 'config', 'payment'), pay));
  });

  it('админ, снятый с роли (role = student), прав админа не имеет', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore() as unknown as Firestore, 'users', ADMIN.uid), { role: 'student', adminRevoked: true });
    });
    await assertFails(updateDoc(userDoc(as(ADMIN), OTHER.uid), { vipUntil: Date.now() + DAY }));
    await assertFails(getDoc(question(as(ADMIN), 'paid')));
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

  it('старое устройство не сохраняет попытки и не видит реквизиты', async () => {
    await loginFromAnotherDevice(STUDENT.uid);
    const attempt = { userId: STUDENT.uid, kind: 'collection', targetId: 'free', correct: 1, total: 2, createdAt: Date.now() };
    await assertFails(addDoc(collection(oldDevice(STUDENT), 'attempts'), attempt));
    await assertSucceeds(addDoc(collection(newDevice(STUDENT), 'attempts'), attempt));
    await assertFails(getDoc(doc(oldDevice(STUDENT), 'config', 'payment')));
    await assertSucceeds(getDoc(doc(newDevice(STUDENT), 'config', 'payment')));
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
