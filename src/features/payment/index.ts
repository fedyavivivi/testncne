// Подписка. Оплата — переводом на счёт (Kaspi → «В другой банк»): реквизиты лежат в Firestore (config/payment),
// их видят только вошедшие. У каждой строки — «Скопировать», человеку остаётся вставить и ввести сумму.
// Доступ (VIP) после перевода выдаёт администратор в админ-панели.
import { state } from '../../app/store.js';
import { BackendError, fetchPaymentDetails, type PaymentDetails } from '../../app/backend.js';
import { t, tf, x, fmtDate } from '../../shared/i18n/index.js';
import { escapeHtml } from '../../shared/utils/escape.js';

export type PaymentStatus = 'waiting' | 'success' | 'error';

/** Реквизиты загружаем один раз на аккаунт (одно чтение Firestore). */
let cache: { uid: string; details: PaymentDetails | null } | null = null;
let pending: Promise<void> | null = null;
/** Когда загрузка последний раз не удалась: повторяем не чаще раза в 10 секунд, иначе перерисовка зациклится. */
let failedAt = 0;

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
