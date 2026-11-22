// Подписка. Оплата — по Kaspi QR (картинка public/pay/kaspi-qr.png): человек сканирует QR в приложении Kaspi
// и сам вводит сумму. Комментарий к платежу по QR не оставить, поэтому у каждого аккаунта своя сумма
// (personalAmount: цена минус 1…99 ₸) — по ней админ находит платёж в истории Kaspi.
// После оплаты человек жмёт «Я оплатил» — появляется заявка (paymentRequests/{uid}) с этой суммой, её видно
// в админке → «Оплата», где админ одной кнопкой выдаёт VIP на 30 дней или отклоняет. Статус заявки виден здесь же.
// Своего сервера у сайта нет, поэтому подтверждение оплаты — ручное.
import { state } from '../../app/store.js';
import { BackendError, fetchMyPaymentRequest, submitPaymentRequest, type PaymentRequest } from '../../app/backend.js';
import { askConfirm } from '../../components/layout/shell.js';
import { t, tf, x, fmtDate } from '../../shared/i18n/index.js';
import { escapeHtml, escapeAttr } from '../../shared/utils/escape.js';
import { KASPI_QR_SRC, personalAmount, formatPriceKzt } from '../../shared/config.js';
import { track } from '../../app/track.js';

export type PaymentStatus = 'waiting' | 'success' | 'error';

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

export function renderPaymentScreen(): void {
  const box = document.getElementById('paymentStatusBox');
  const detailsBox = document.getElementById('paymentDetailsBox');
  if (!box) return;
  const uid = state.currentUser?.id || '';
  // QR и сумма — только вошедшим: доступ выдаётся аккаунту, и сумма у каждого аккаунта своя
  if (detailsBox) {
    detailsBox.innerHTML = uid ? renderQr(uid) : '';
    detailsBox.classList.toggle('hidden', !uid);
  }
  const requestBox = document.getElementById('paymentRequestBox');
  if (requestBox) {
    requestBox.innerHTML = uid ? renderRequest(uid) : '';
    requestBox.classList.toggle('hidden', !uid);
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
    box.innerHTML = `<div>${escapeHtml(x('payQrGuest'))}</div><div>${fill(t('paySignInFirst'), 'link', `<button type="button" data-navigate="auth" class="underline font-bold bg-transparent border-0 p-0 cursor-pointer text-inherit">${escapeHtml(t('paySignInLink'))}</button>`)}</div>`;
    return;
  }
  box.className = 'hidden';
  box.textContent = '';
}

/** QR, крупная сумма с «Скопировать», предупреждение и шаги. */
function renderQr(uid: string): string {
  const amount = personalAmount(uid);
  const shown = formatPriceKzt(amount);
  const steps = [x('payQrStep1'), x('payQrStep2'), xf('payQrStep3', { amount: shown }), x('payQrStep4')];
  return `<div class="pay-qr border-t border-[color:var(--sub-border)] pt-4">
    <img src="${escapeAttr(KASPI_QR_SRC)}" alt="${escapeAttr(x('payQrAlt'))}" class="pay-qr-img" width="240" height="240" />
    <div class="pay-qr-info">
      <div class="text-sm text-[color:var(--text-muted)]">${escapeHtml(x('payQrExactly'))}</div>
      <div class="pay-qr-amount">
        <span class="pay-qr-sum">${escapeHtml(shown)}</span>
        <button type="button" class="btn-classic pay-copy" data-action="copy-payment" data-copy="${amount}" aria-label="${escapeAttr(`${x('payCopy')}: ${shown}`)}">${escapeHtml(x('payCopy'))}</button>
      </div>
      <p class="pay-qr-warn">${escapeHtml(xf('payQrWarn', { amount: shown }))}</p>
      <ol class="pay-steps">${steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ol>
    </div>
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
    body: xf('payQrConfirmBody', { amount: formatPriceKzt(personalAmount(uid)) }),
    okLabel: x('payReqConfirmOk'),
    cancelLabel: t('confirmCancel'),
  });
  if (!ok || state.currentScreen !== 'payment') return;
  reqSending = true;
  reqError = '';
  renderPaymentScreen();
  try {
    await submitPaymentRequest(personalAmount(uid));
    reqCache = { uid, req: { status: 'pending', createdAt: Date.now(), resolvedAt: null }, at: Date.now() };
    track('payment_request', { value: personalAmount(uid), currency: 'KZT' });
  } catch (e) {
    reqError = e instanceof BackendError && e.code === 'permission_denied' ? x('payReqDenied') : x('payReqError');
    reqCache = null; // перечитаем: возможно, заявка уже есть
  } finally {
    reqSending = false;
    if (state.currentScreen === 'payment') renderPaymentScreen();
  }
}

/** «Скопировать» у суммы. */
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
