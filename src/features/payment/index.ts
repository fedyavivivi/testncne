// Подписка. Оплата — переводом на счёт (Kaspi → «В другой банк»): реквизиты лежат в Firestore (config/payment),
// их видят только вошедшие. У каждой строки — «Скопировать», человеку остаётся вставить и ввести сумму.
// После перевода человек жмёт «Я оплатил» — появляется заявка (paymentRequests/{uid}), её видно в админке → «Оплата»,
// где админ одной кнопкой выдаёт VIP на 30 дней или отклоняет. Статус заявки человек видит здесь же.
import { state } from '../../app/store.js';
import { BackendError, fetchPaymentDetails, fetchMyPaymentRequest, submitPaymentRequest, type PaymentDetails, type PaymentRequest } from '../../app/backend.js';
import { askConfirm } from '../../components/layout/shell.js';
import { t, tf, x, fmtDate } from '../../shared/i18n/index.js';
import { escapeHtml } from '../../shared/utils/escape.js';

export type PaymentStatus = 'waiting' | 'success' | 'error';

/** Реквизиты загружаем один раз на аккаунт (одно чтение Firestore). */
let cache: { uid: string; details: PaymentDetails | null } | null = null;
let pending: Promise<void> | null = null;
/** Когда загрузка последний раз не удалась: повторяем не чаще раза в 10 секунд, иначе перерисовка зациклится. */
let failedAt = 0;

/** Своя заявка «Я оплатил»: одно чтение при заходе на экран, не чаще раза в минуту (статус меняет админ). */
let reqCache: { uid: string; req: PaymentRequest | null; at: number } | null = null;
let reqPending: Promise<void> | null = null;
let reqSending = false;
let reqError = '';
const REQ_TTL = 60_000;

export function setPaymentStatus(status: PaymentStatus): void {
  state.paymentStatus = status;
  renderPaymentScreen();
}

/** x() с подстановкой {name}. */
function xf(key: string, vars: Record<string, string | number>): string {
  return x(key).replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

const fmtAmount = (digits: string) => `${Number(digits).toLocaleString('ru-RU')} ₸`;

export function renderPaymentScreen(): void {
  const box = document.getElementById('paymentStatusBox');
  const detailsBox = document.getElementById('paymentDetailsBox');
  if (!box) return;
  const uid = state.currentUser?.id || '';
  if (detailsBox) {
    detailsBox.innerHTML = uid ? renderDetails(uid) : '';
    detailsBox.classList.toggle('hidden', !uid);
  }
  // «Я оплатил» и статус заявки — только когда реквизиты показаны (без них переводить некуда)
  const requestBox = document.getElementById('paymentRequestBox');
  if (requestBox) {
    const show = Boolean(uid && cache?.uid === uid && cache.details);
    requestBox.innerHTML = show ? renderRequest(uid) : '';
    requestBox.classList.toggle('hidden', !show);
  }
  if (state.subscriptionActive) {
    const until = state.currentUser?.vipUntil ? fmtDate(state.currentUser.vipUntil) : '';
    box.className = 'p-3 border border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 text-xs';
    box.innerHTML = `<strong>${escapeHtml(t('subscriptionActive'))}</strong>${until && state.currentUser?.role !== 'admin' ? `<div class="mt-0.5">${escapeHtml(tf('vipUntilDate', { date: until }))}</div>` : ''}`;
    return;
  }
  // Шаблоны из переводов экранируются целиком, а ссылка вставляется уже готовой разметкой.
  const fill = (text: string, token: string, html: string) => escapeHtml(text).replace(`{${token}}`, html);
  if (!uid) {
    box.className = 'p-3 border border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-xs space-y-1.5';
    box.innerHTML = `<div>${escapeHtml(x('payGuestText'))}</div><div>${fill(t('paySignInFirst'), 'link', `<button type="button" data-navigate="auth" class="underline font-bold bg-transparent border-0 p-0 cursor-pointer text-inherit">${escapeHtml(t('paySignInLink'))}</button>`)}</div>`;
    return;
  }
  const details = cache?.uid === uid ? cache.details : null;
  if (details) {
    // Реквизиты есть — над ними короткая подсказка, что будет после перевода.
    box.className = 'p-3 border border-[color:var(--panel-border)] text-xs text-[color:var(--text-muted)]';
    box.textContent = x('payAfterTransfer');
    return;
  }
  box.className = 'p-3 border border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-xs space-y-1.5';
  box.innerHTML = `<div>${escapeHtml(t('paymentManual'))}</div><div>${fill(t('payYourAccount'), 'email', `<b>${escapeHtml(state.currentUser?.email || '')}</b>`)}</div>`;
}

function renderDetails(uid: string): string {
  if (cache?.uid !== uid) {
    const failed = Date.now() - failedAt < 10_000;
    if (!pending && !failed) {
      pending = fetchPaymentDetails()
        .then((details) => {
          cache = { uid, details };
        })
        .catch((e: unknown) => {
          // Нет доступа (правила ещё не опубликованы, почта не подтверждена) — как будто реквизитов нет: старая подсказка.
          if (e instanceof BackendError && e.code === 'permission_denied') cache = { uid, details: null };
          else failedAt = Date.now();
        })
        .finally(() => {
          pending = null;
          if (state.currentScreen === 'payment') renderPaymentScreen();
        });
    }
    if (failed) return `<p class="text-xs text-[color:var(--text-muted)]">${escapeHtml(x('payLoadError'))}</p>`;
    return `<p class="text-xs text-[color:var(--text-muted)]">${escapeHtml(x('pfLoading'))}</p>`;
  }
  const d = cache.details;
  if (!d) return '';
  const price = document.getElementById('paymentPrice');
  if (price && d.amount) price.textContent = fmtAmount(d.amount);
  const email = state.currentUser?.email || '';
  const rows: [string, string, string][] = [
    ['payRecipient', d.recipient, 'recipient'],
    ['payIin', d.iin, 'iin'],
    ['payBank', d.bank, 'bank'],
    ['payBik', d.bik, 'bik'],
    ['payIban', d.iban, 'iban'],
    ['payAmount', d.amount, 'amount'],
    ['payComment', email, 'email'],
  ];
  const list = rows
    .filter(([, v]) => v)
    .map(([label, value, field]) => {
      const shown = field === 'amount' ? fmtAmount(value) : value;
      return `<div class="pay-row">
        <dt>${escapeHtml(x(label))}</dt>
        <dd class="pay-value">${escapeHtml(shown)}</dd>
        <button type="button" class="btn-classic pay-copy" data-action="copy-payment" data-copy="${escapeHtml(value)}" aria-label="${escapeHtml(`${x('payCopy')}: ${x(label)}`)}">${escapeHtml(x('payCopy'))}</button>
      </div>`;
    })
    .join('');
  const steps = [
    x('payStep1'),
    x('payStep2'),
    d.amount ? xf('payStep3', { amount: fmtAmount(d.amount) }) : x('payStep3NoAmount'),
    x('payStep4'),
  ];
  return `<div class="border-t border-[color:var(--sub-border)] pt-4 space-y-4">
    <div class="font-bold text-sm text-[color:var(--text-primary)]">${escapeHtml(x('payDetailsTitle'))}</div>
    <ol class="pay-steps">${steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ol>
    <dl class="pay-list">${list}</dl>
    <a href="https://kaspi.kz/" target="_blank" rel="noopener noreferrer" class="btn-primary-classic pay-kaspi">${escapeHtml(x('payOpenKaspi'))}</a>
  </div>`;
}

function renderRequest(uid: string): string {
  const stale = !reqCache || reqCache.uid !== uid || Date.now() - reqCache.at > REQ_TTL;
  if (stale && !reqPending) {
    reqPending = fetchMyPaymentRequest()
      .then((req) => {
        reqCache = { uid, req, at: Date.now() };
      })
      .catch(() => {
        // не загрузилось (нет сети, правила не опубликованы) — показываем кнопку, повторим через минуту
        reqCache = { uid, req: reqCache?.uid === uid ? reqCache.req : null, at: Date.now() };
      })
      .finally(() => {
        reqPending = null;
        if (state.currentScreen === 'payment') renderPaymentScreen();
      });
  }
  if (!reqCache || reqCache.uid !== uid) return `<p class="text-xs text-[color:var(--text-muted)]">${escapeHtml(x('pfLoading'))}</p>`;
  const r = reqCache.req;
  const button = `<button type="button" data-action="payment-request" class="btn-primary-classic pay-request-btn"${reqSending ? ' disabled' : ''}>${escapeHtml(x(reqSending ? 'payReqSending' : 'payReqBtn'))}</button>`;
  const err = reqError ? `<p class="text-xs text-red-700 dark:text-red-300">${escapeHtml(reqError)}</p>` : '';
  let status = '';
  let canSend = true;
  if (r?.status === 'pending') {
    canSend = false;
    status = `<div class="pay-req-status is-pending">${escapeHtml(xf('payReqPending', { date: fmtDate(r.createdAt) }))}</div>`;
  } else if (r?.status === 'approved') {
    status = `<div class="pay-req-status is-approved">${escapeHtml(xf('payReqApproved', { date: fmtDate(r.resolvedAt || r.createdAt) }))}</div>`;
  } else if (r?.status === 'rejected') {
    status = `<div class="pay-req-status is-rejected">${escapeHtml(xf('payReqRejected', { date: fmtDate(r.createdAt) }))}</div>`;
  }
  const hint = canSend ? `<p class="text-xs text-[color:var(--text-muted)]">${escapeHtml(x(r?.status === 'approved' ? 'payReqHintRenew' : 'payReqHint'))}</p>` : '';
  return `<div class="border-t border-[color:var(--sub-border)] pt-4 space-y-3">
    ${status}
    ${canSend ? button : ''}
    ${hint}
    ${err}
  </div>`;
}

/** «Я оплатил»: подтверждение, затем заявка в Firestore. */
export async function sendPaymentRequest(): Promise<void> {
  const uid = state.currentUser?.id;
  if (!uid || reqSending) return;
  const ok = await askConfirm({
    title: x('payReqConfirmTitle'),
    body: xf('payReqConfirmBody', { email: state.currentUser?.email || '' }),
    okLabel: x('payReqConfirmOk'),
    cancelLabel: t('confirmCancel'),
  });
  if (!ok || state.currentScreen !== 'payment') return;
  reqSending = true;
  reqError = '';
  renderPaymentScreen();
  try {
    await submitPaymentRequest();
    reqCache = { uid, req: { status: 'pending', createdAt: Date.now(), resolvedAt: null }, at: Date.now() };
  } catch (e) {
    reqError = e instanceof BackendError && e.code === 'permission_denied' ? x('payReqDenied') : x('payReqError');
    reqCache = null; // перечитаем: возможно, заявка уже есть
  } finally {
    reqSending = false;
    if (state.currentScreen === 'payment') renderPaymentScreen();
  }
}

/** «Скопировать» у строки реквизитов. */
export async function copyPaymentValue(btn: HTMLElement): Promise<void> {
  const value = btn.dataset.copy || '';
  if (!value) return;
  let ok = false;
  try {
    await navigator.clipboard.writeText(value);
    ok = true;
  } catch {
    // Старые браузеры и http без https: копируем через временное поле.
    const ta = document.createElement('textarea');
    ta.value = value;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
  }
  btn.textContent = x(ok ? 'payCopied' : 'payCopyFailed');
  btn.classList.toggle('is-copied', ok);
  window.setTimeout(() => {
    btn.textContent = x('payCopy');
    btn.classList.remove('is-copied');
  }, 1500);
}

/** Совместимость со старой кнопкой «Оплатить»: просто перерисовывает экран. */
export function processSubscriptionPayment(): void {
  renderPaymentScreen();
}
