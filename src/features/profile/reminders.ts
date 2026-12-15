// Блок «Напоминания» в «Прогрессе» и строка-предложение на экране результата.
import { state } from '../../app/store.js';
import { cachedPrefs, canOfferPush, disablePush, enablePush, loadPrefs, pushState, setEmailReminders, type PushState } from '../../app/reminders.js';
import { BackendError } from '../../app/backend.js';
import { errorText } from '../../app/session.js';
import { isIOS, isStandalone } from '../../app/pwa.js';
import { x } from '../../shared/i18n/index.js';
import { localDayKey } from '../../shared/vipBanner.js';
import { escapeHtml } from '../../shared/utils/escape.js';

let push: PushState | null = null;
let busy = false;
let note = '';

/** Напоминания только студентам: у админов и преподавателей подписки нет. */
const isStudent = (): boolean => state.isAuthenticated && state.currentUser?.role === 'student';

function pushHint(): string {
  if (push === 'denied') return x('remPushDenied');
  if (push === 'unsupported') return x(isIOS() && !isStandalone() ? 'remPushIos' : 'remPushNone');
  return x('remPushSub');
}

function row(id: 'email' | 'push', label: string, sub: string, on: boolean, disabled: boolean): string {
  return `<label class="rem-row"><span>${escapeHtml(label)}<small>${escapeHtml(sub)}</small></span><input type="checkbox" role="switch" class="rem-switch" data-action="reminder-${id}" ${on ? 'checked' : ''} ${disabled ? 'disabled' : ''} /></label>`;
}

function body(): string {
  const prefs = cachedPrefs();
  const wait = !prefs || busy;
  return `${row('email', x('remEmail'), state.currentUserEmail, prefs ? !prefs.emailOff : true, wait)}
      ${row('push', x('remPush'), pushHint(), push === 'on', wait || push === null || push === 'denied' || push === 'unsupported')}
      <p id="reminderNotice" class="pf-sub" role="status">${escapeHtml(note)}</p>`;
}

function redraw(): void {
  const box = document.getElementById('reminderBody');
  if (box) box.innerHTML = body();
}

export function remindersPanel(): string {
  if (!isStudent()) return '';
  if (!cachedPrefs() || push === null) {
    void loadPrefs().then(async () => { push = await pushState(); }).catch((e) => { note = errorText(e); }).then(redraw);
  }
  return `<section class="pf-panel space-y-3">
      <div>
        <h2 class="pf-h2">${escapeHtml(x('remTitle'))}</h2>
        <p class="pf-sub max-w-[65ch]">${escapeHtml(x('remSub'))}</p>
      </div>
      <div id="reminderBody">${body()}</div>
    </section>`;
}

const pushError = (e: unknown): string => (e instanceof BackendError && e.code === 'push_failed' ? x('remPushFailed') : errorText(e));

/** Переключатели «Письмо» и «Уведомление». */
export async function toggleReminder(kind: 'email' | 'push'): Promise<void> {
  if (busy) return;
  busy = true;
  note = '';
  try {
    if (kind === 'email') await setEmailReminders(Boolean(cachedPrefs()?.emailOff));
    else if (push === 'on') {
      await disablePush();
      push = 'off';
    } else push = await enablePush();
  } catch (e) {
    note = pushError(e);
  }
  busy = false;
  redraw();
  document.querySelector<HTMLElement>(`[data-action="reminder-${kind}"]`)?.focus({ preventScroll: true });
}

// ---------- окошко под шапкой при входе ----------
// Показываем студенту с VIP, пока он не ответил. «Нет» выключает и письма. Крестик - спросить завтра.
const ASK_KEY = (uid: string): string => `medaccred_remindask_${uid}`;
const CROSS = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';

/** 'done' - ответил, иначе день, когда закрыли крестиком. */
function askMark(uid: string, value?: string): string | null {
  try {
    if (value) localStorage.setItem(ASK_KEY(uid), value);
    return localStorage.getItem(ASK_KEY(uid));
  } catch {
    return null;
  }
}

const askBox = (): HTMLElement | null => document.getElementById('remindAsk');
const hideAsk = (): void => {
  askBox()?.classList.add('hidden');
};
let askHiddenFor = '';

/** Вызывается при входе, смене языка и подписки: рисует окошко или убирает его. */
export async function updateReminderAsk(): Promise<void> {
  const user = state.currentUser;
  if (!user || !isStudent() || !state.subscriptionActive) return hideAsk();
  const mark = askMark(user.id);
  if (mark === 'done' || mark === localDayKey() || askHiddenFor === user.id) return hideAsk();
  let answered: boolean;
  try {
    answered = (await loadPrefs()).answered;
  } catch {
    return; // нет связи - спросим в следующий раз
  }
  // пока читали, человек вышел или закрыл окошко
  if (state.currentUser?.id !== user.id || askHiddenFor === user.id) return;
  if (answered) {
    askMark(user.id, 'done');
    return hideAsk();
  }
  const box = askBox();
  if (!box) return;
  box.innerHTML = `<button type="button" data-action="remind-ask-later" class="remind-ask-x" aria-label="${escapeHtml(x('remAskLater'))}" title="${escapeHtml(x('remAskLater'))}">${CROSS}</button>
    <p id="remindAskTitle" class="remind-ask-title">${escapeHtml(x('remAskTitle'))}</p>
    <p class="remind-ask-text" role="status">${escapeHtml(x('remAskText'))}</p>
    <div class="remind-ask-actions">
      <button type="button" data-action="remind-ask-yes" class="btn-primary-classic">${escapeHtml(x('remAskYes'))}</button>
      <button type="button" data-action="remind-ask-no" class="btn-classic">${escapeHtml(x('remAskNo'))}</button>
    </div>`;
  box.classList.remove('hidden');
}

/** Ответ в окошке. */
export async function answerReminderAsk(answer: 'yes' | 'no' | 'later'): Promise<void> {
  const uid = state.currentUser?.id;
  if (!uid || busy) return;
  if (answer === 'later') {
    askHiddenFor = uid;
    askMark(uid, localDayKey());
    return hideAsk();
  }
  busy = true;
  const buttons = askBox()?.querySelectorAll<HTMLButtonElement>('.remind-ask-actions button');
  buttons?.forEach((b) => { b.disabled = true; });
  let text = x('remAskOff');
  try {
    if (answer === 'yes') {
      // Сначала вопрос браузера: он показывается только сразу после нажатия. Не вышло - остаются письма
      push = await enablePush().catch((): PushState => 'off');
      if (push !== 'on') await setEmailReminders(true);
      text = x(push === 'on' ? 'remAskDone' : isIOS() && !isStandalone() ? 'remAskDoneIos' : 'remAskDoneMail');
    } else await setEmailReminders(false);
    askMark(uid, 'done');
    askHiddenFor = uid;
    askBox()?.querySelector('.remind-ask-actions')?.remove();
    window.setTimeout(hideAsk, 6000);
  } catch (e) {
    text = errorText(e);
    buttons?.forEach((b) => { b.disabled = false; });
  }
  busy = false;
  const p = askBox()?.querySelector('.remind-ask-text');
  if (p) p.textContent = text;
  redraw();
}

/** После теста: предложить уведомление тем, у кого есть подписка и кого браузер ещё не спрашивал. */
export function resultOffer(): string {
  return isStudent() && state.subscriptionActive && canOfferPush()
    ? `<button type="button" data-action="reminder-offer" class="text-link text-[13px]">${escapeHtml(x('remOffer'))}</button>`
    : '';
}

export async function acceptOffer(): Promise<void> {
  const box = document.getElementById('resultRemind');
  let text: string;
  try {
    push = await enablePush();
    text = push === 'on' ? x('remOfferDone') : push === 'denied' ? x('remPushDenied') : '';
  } catch (e) {
    text = pushError(e);
  }
  if (box) box.textContent = text;
}
