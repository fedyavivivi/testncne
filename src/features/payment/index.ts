// Подписка. Онлайн-оплаты пока нет: доступ (VIP) выдаёт администратор в админ-панели.
// Карту на сайте не принимаем — когда подключим Kaspi/эквайринг, оплата пойдёт через их страницу.
import { state } from '../../app/store.js';
import { t, tf, fmtDate } from '../../shared/i18n/index.js';
import { escapeHtml } from '../../shared/utils/escape.js';

export type PaymentStatus = 'waiting' | 'success' | 'error';

export function setPaymentStatus(status: PaymentStatus): void {
  state.paymentStatus = status;
  renderPaymentScreen();
}

export function renderPaymentScreen(): void {
  const box = document.getElementById('paymentStatusBox');
  if (!box) return;
  if (state.subscriptionActive) {
    const until = state.currentUser?.vipUntil ? fmtDate(state.currentUser.vipUntil) : '';
    box.className = 'p-3 border border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 text-xs';
    box.innerHTML = `<strong>${escapeHtml(t('subscriptionActive'))}</strong>${until && state.currentUser?.role !== 'admin' ? `<div class="mt-0.5">${escapeHtml(tf('vipUntilDate', { date: until }))}</div>` : ''}`;
    return;
  }
  box.className = 'p-3 border border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-xs space-y-1.5';
  // Шаблоны из переводов экранируются целиком, а ссылка и email вставляются уже готовой разметкой.
  const fill = (key: string, token: string, html: string) => escapeHtml(t(key)).replace(`{${token}}`, html);
  const who = state.currentUser
    ? `<div>${fill('payYourAccount', 'email', `<b>${escapeHtml(state.currentUser.email)}</b>`)}</div>`
    : `<div>${fill('paySignInFirst', 'link', `<button type="button" data-navigate="auth" class="underline font-bold bg-transparent border-0 p-0 cursor-pointer text-inherit">${escapeHtml(t('paySignInLink'))}</button>`)}</div>`;
  box.innerHTML = `<div>${escapeHtml(t('paymentManual'))}</div>${who}`;
}

/** Совместимость со старой кнопкой «Оплатить»: просто показывает, как получить доступ. */
export function processSubscriptionPayment(): void {
  renderPaymentScreen();
}
