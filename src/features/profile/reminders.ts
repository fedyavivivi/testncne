// Блок «Напоминания» в «Прогрессе» и строка-предложение на экране результата.
import { state } from '../../app/store.js';
import { cachedPrefs, canOfferPush, disablePush, enablePush, loadPrefs, pushState, setEmailReminders, type PushState } from '../../app/reminders.js';
import { BackendError } from '../../app/backend.js';
import { errorText } from '../../app/session.js';
import { isIOS, isStandalone } from '../../app/pwa.js';
import { x } from '../../shared/i18n/index.js';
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
