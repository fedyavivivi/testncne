// «Напоминания»: письмо и уведомление браузера, если студент с подпиской 3 дня не проходил тесты.
// Здесь только настройки пользователя (reminderPrefs/{uid}). Рассылает reminders/send.mjs по расписанию GitHub Actions.
import { deleteField, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { state } from './store.js';
import { BackendError, fb, toBackendError } from './backend.js';
import { PUSH_PUBLIC_KEY } from '../shared/config.js';

/** answered - человек уже выбирал настройки (здесь или в окошке при входе). */
export interface ReminderPrefs { emailOff: boolean; pushEndpoint: string; answered: boolean }

let cached: { uid: string; prefs: ReminderPrefs } | null = null;
const uidNow = (): string => fb().auth.currentUser?.uid || '';

/** Настройки уже загружены (для отрисовки без ожидания). */
export const cachedPrefs = (): ReminderPrefs | null => (cached && cached.uid === state.currentUser?.id ? cached.prefs : null);

/** Одно чтение за сеанс. */
export async function loadPrefs(): Promise<ReminderPrefs> {
  const uid = uidNow();
  if (cached?.uid === uid) return cached.prefs;
  try {
    const d = (await getDoc(doc(fb().db, 'reminderPrefs', uid))).data();
    cached = { uid, prefs: { emailOff: d?.emailOff === true, pushEndpoint: String(d?.push?.endpoint || ''), answered: Boolean(d) } };
    return cached.prefs;
  } catch (e) {
    throw toBackendError(e);
  }
}

async function save(prefs: ReminderPrefs, push?: PushSubscription | null): Promise<void> {
  const uid = uidNow();
  const patch: Record<string, unknown> = { emailOff: prefs.emailOff, locale: state.locale, updatedAt: serverTimestamp() };
  if (push) {
    const { keys } = push.toJSON();
    patch.push = { endpoint: push.endpoint, p256dh: keys?.p256dh || '', auth: keys?.auth || '' };
  } else if (push === null) patch.push = deleteField();
  try {
    await setDoc(doc(fb().db, 'reminderPrefs', uid), patch, { merge: true });
    cached = { uid, prefs: { ...prefs, answered: true } };
  } catch (e) {
    throw toBackendError(e);
  }
}

export async function setEmailReminders(on: boolean): Promise<void> {
  await save({ ...(await loadPrefs()), emailOff: !on });
}

// ---------- уведомления браузера ----------
export type PushState = 'unsupported' | 'denied' | 'off' | 'on';

const supported = (): boolean => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

/** Подписка этого браузера. В npm run dev service worker не ставится, поэтому её там нет. */
async function subscription(): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.getRegistration();
  return (await reg?.pushManager.getSubscription()) ?? null;
}

/** Включено, только если на сервере записан адрес именно этого браузера. */
export async function pushState(): Promise<PushState> {
  if (!supported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  const sub = await subscription();
  return sub && Notification.permission === 'granted' && sub.endpoint === (await loadPrefs()).pushEndpoint ? 'on' : 'off';
}

/** Можно ли предложить уведомления прямо сейчас (строка на экране результата). */
export const canOfferPush = (): boolean => supported() && Notification.permission === 'default';

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const raw = atob(base64url.replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** Спросить разрешение и записать адрес браузера. Вызывать по нажатию: иначе браузер не покажет вопрос. */
export async function enablePush(): Promise<PushState> {
  if (!supported()) return 'unsupported';
  if ((await Notification.requestPermission()) !== 'granted') return Notification.permission === 'denied' ? 'denied' : 'off';
  const reg = await navigator.serviceWorker.getRegistration();
  if (!reg) throw new BackendError('push_failed', 'Обновите страницу и попробуйте ещё раз');
  let sub: PushSubscription;
  try {
    sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(PUSH_PUBLIC_KEY) }));
  } catch {
    throw new BackendError('push_failed', 'Браузер не смог включить уведомления');
  }
  await save({ ...(await loadPrefs()), pushEndpoint: sub.endpoint }, sub);
  return 'on';
}

export async function disablePush(): Promise<void> {
  await save({ ...(await loadPrefs()), pushEndpoint: '' }, null);
  await (await subscription())?.unsubscribe().catch(() => false);
}
