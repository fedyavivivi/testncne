// Порция 2. Оболочка: тема, язык, шапка, нав, футер, лоадер, модалка.
// Все onclick из монолита заменены на data-action / data-navigate + делегирование в bootstrap.ts.
// id сохранены.

import { state, type Locale } from '../../app/store.js';
import { vipBannerKind, isBannerDismissed, dismissValue } from '../../shared/vipBanner.js';
import { t, x, tf, fmtDate } from '../../shared/i18n/index.js';
import { escapeHtml } from '../../shared/utils/escape.js';
import { updatePageTitle } from '../../app/routes.js';
import { formatPriceKzt, GROUP_MIN, GROUP_MAX, groupPrice } from '../../shared/config.js';

export function applyTheme(): void {
  const htmlEl = document.documentElement;
  if (state.theme === 'dark') {
    htmlEl.classList.remove('light');
    htmlEl.classList.add('dark');
  } else {
    htmlEl.classList.remove('dark');
    htmlEl.classList.add('light');
  }
  const btn = document.getElementById('themeToggleBtn');
  if (btn) {
    // иконки луны и солнца уже в разметке, показ — через CSS по классу .dark
    btn.title = state.theme === 'dark' ? t('lightTheme') : t('darkTheme');
  }
}

export function toggleTheme(): void {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem('medaccred_theme', state.theme);
  } catch {
    /* ignore */
  }
  applyTheme();
}

export function renderLocaleSwitcher(): void {
  const container = document.getElementById('localeSwitcher');
  if (!container) return;
  const locales: { code: Locale; label: string }[] = [
    { code: 'ru', label: 'RU' },
    { code: 'kk', label: 'ҚАЗ' },
    { code: 'en', label: 'EN' },
  ];
  container.innerHTML = locales
    .map((item) => {
      const active = state.locale === item.code;
      return `<button type="button" data-locale="${item.code}" class="seg-btn${active ? ' active' : ''}" aria-pressed="${active}">${item.label}</button>`;
    })
    .join('');
}

export function setLocale(locale: Locale): void {
  state.locale = locale;
  try {
    localStorage.setItem('medaccred_locale', locale);
  } catch {
    /* ignore */
  }
  renderLocaleSwitcher();
  applyLocale();
}

export function isAdminUser(): boolean {
  return Boolean(state.isAuthenticated && state.currentUser?.role === 'admin');
}

// ---------- плашка о конце подписки ----------
// Данные — vipUntil из профиля (уже загружен при входе и обновляется подпиской на профиль), без чтений Firestore.
// Закрыли — не показываем до конца дня (localStorage, отдельно для каждого аккаунта).
const CLOSE_ICON = '<svg class="vip-banner-x" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
const bannerKey = (uid: string) => `medaccred_vipbanner_${uid}`;

function readDismissed(uid: string): string | null {
  try {
    return localStorage.getItem(bannerKey(uid));
  } catch {
    return null;
  }
}

export function updateVipBanner(): void {
  const el = document.getElementById('vipBanner');
  if (!el) return;
  const user = state.isAuthenticated ? state.currentUser : null;
  const kind = vipBannerKind(user);
  if (!user || !kind || isBannerDismissed(readDismissed(user.id), kind)) {
    el.classList.add('hidden');
    el.innerHTML = '';
    return;
  }
  const text = kind === 'expiring' ? x('vipBannerExpiring').replace('{date}', fmtDate(user.vipUntil)) : x('vipBannerExpired');
  el.className = `vip-banner is-${kind}`;
  el.innerHTML = `<div class="vip-banner-row">
      <span class="vip-banner-text">${escapeHtml(text)}</span>
      <button type="button" data-action="vip-banner-renew" class="vip-banner-renew">${escapeHtml(x('vipBannerRenew'))}</button>
      <button type="button" data-action="vip-banner-close" class="vip-banner-close" aria-label="${escapeHtml(x('vipBannerClose'))}" title="${escapeHtml(x('vipBannerClose'))}">${CLOSE_ICON}</button>
    </div>`;
}

export function dismissVipBanner(): void {
  const user = state.currentUser;
  const kind = vipBannerKind(user);
  if (user && kind) {
    try {
      localStorage.setItem(bannerKey(user.id), dismissValue(kind));
    } catch {
      /* хранилище недоступно — просто прячем до перезагрузки */
    }
  }
  document.getElementById('vipBanner')?.classList.add('hidden');
}

// Иконка Lucide «users», та же, что у «Группы» в меню
const GROUP_ICON = '<svg class="ui-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>';

/** Групповые тарифы: один блок в карточке «Тариф» и на «Подписке». На телефоне это вход в раздел «Группа». */
function renderPriceTiers(): void {
  const mine = Boolean(state.currentUser?.groupId);
  const rows = [GROUP_MIN, GROUP_MAX].map((size) => `<div class="price-tier"><dt>${escapeHtml(x('groupRow').replace('{n}', String(size)))}</dt><span class="price-tier-dots" aria-hidden="true"></span><dd><b>${escapeHtml(formatPriceKzt(groupPrice(size)))}</b> <span>${escapeHtml(x('groupEach'))}</span></dd></div>`).join('');
  const html = `<div class="price-tiers-title">${escapeHtml(x('groupTitle'))}</div>
    <dl>${rows}</dl>
    <p class="price-tiers-note">${escapeHtml(x(mine ? 'groupNoteMine' : 'groupNote'))}</p>
    <a href="/group/" data-navigate="group" class="price-tiers-cta">${GROUP_ICON}<span>${escapeHtml(x(mine ? 'grTitle' : 'groupCta'))}</span><span aria-hidden="true">→</span></a>`;
  document.querySelectorAll<HTMLElement>('.price-tiers').forEach((el) => { el.innerHTML = html; });
}

/** Окошко «Хотите получать уведомления?» для VIP. Модуль тянет Firebase, поэтому грузим его, только когда он нужен. */
function updateReminderAsk(): void {
  const box = document.getElementById('remindAsk');
  if (state.currentUser?.role === 'student' && state.subscriptionActive) void import('../../features/profile/reminders.js').then((m) => m.updateReminderAsk()).catch(() => {});
  else box?.classList.add('hidden');
}

export function renderLandingHeader(): void {
  updateVipBanner();
  updateReminderAsk();
  renderPriceTiers();
  // Статус подписки показываем только вошедшим: гостю он ничего не говорит.
  let badgeClass = '';
  let badgeHtml = '';
  if (state.isAuthenticated) {
    if (state.subscriptionActive) {
      const until = state.currentUser?.role === 'admin' ? '' : state.currentUser?.vipUntil ? ` · ${tf('vipUntilDate', { date: fmtDate(state.currentUser.vipUntil) })}` : '';
      badgeClass = 'on';
      badgeHtml = `<span class="dot"></span>${escapeHtml(t('subscriptionActive') + until)}`;
    } else if (state.currentUser?.role === 'teacher') {
      badgeClass = 'on';
      badgeHtml = `<span class="dot"></span>${escapeHtml(x('teacherBadge'))}`;
    } else {
      badgeClass = 'off';
      badgeHtml = `<span class="dot"></span>${escapeHtml(t('subscriptionInactive'))}`;
    }
  }
  const badge = document.getElementById('headerSubBadge');
  if (badge) {
    badge.className = `sub-chip ${badgeClass}`;
    badge.innerHTML = badgeHtml;
    badge.title = badge.textContent || '';
  }
  const authBox = document.getElementById('headerAuthControls');
  if (authBox) {
    if (state.isAuthenticated) {
      const name = state.currentUser?.name || state.currentUserEmail;
      const initial = escapeHtml((name || '?').trim().charAt(0).toUpperCase());
      authBox.innerHTML = `<a href="/profile/" data-navigate="profile" class="header-profile-link flex items-center gap-2 min-w-0" title="${escapeHtml(x('profileOpenHint'))} · ${escapeHtml(state.currentUserEmail)}">
          <span class="w-8 h-8 shrink-0 rounded-full grid place-items-center text-[13px] font-extrabold text-white" style="background: var(--hero-grad)">${initial}</span>
          <span id="headerAuthName" class="text-sm font-semibold text-[color:var(--text-primary)] truncate max-w-[140px]">${escapeHtml(name)}${state.currentUser?.role === 'admin' ? ` · ${escapeHtml(t('adminSuffix'))}` : ''}</span>
        </a>
        <button type="button" data-action="logout" class="btn-classic px-3 py-2 text-[13px]">${escapeHtml(t('logout'))}</button>`;
    } else {
      // Гость: «Войти» — второстепенная, «Регистрация» — главная (новичку сразу видно, куда нажимать).
      authBox.innerHTML = `<a href="/login/" data-action="open-auth" data-mode="login" class="btn-classic px-4 py-2">${escapeHtml(t('login'))}</a>
        <a href="/register/" data-action="open-auth" data-mode="register" class="btn-primary-classic px-4 py-2">${escapeHtml(t('register'))}</a>`;
    }
  }
  updateSignupHint();
  const showAdmin = isAdminUser();
  document.querySelectorAll<HTMLElement>('#navBtnAdmin, #footerAdminBtn').forEach((el) => {
    el.style.display = showAdmin ? '' : 'none';
  });
}

// ---------- подсказка новичку «Впервые здесь?» ----------
// Показывается гостю на главной один раз (не мешает во время теста); отметка, что её закрыли, хранится в браузере.
const SIGNUP_HINT_KEY = 'medaccred_signup_hint_seen';
let signupHintTimer: number | undefined;

function signupHintSeen(): boolean {
  try {
    return localStorage.getItem(SIGNUP_HINT_KEY) === '1';
  } catch {
    return true; // без localStorage не показываем, чтобы не надоедать на каждом заходе
  }
}

export function updateSignupHint(): void {
  const hint = document.getElementById('signupHint');
  if (!hint) return;
  const shouldShow = !state.isAuthenticated && !signupHintSeen() && state.currentScreen === 'landing';
  if (!shouldShow) {
    window.clearTimeout(signupHintTimer);
    signupHintTimer = undefined;
    hint.classList.add('hidden');
    return;
  }
  // Небольшая пауза, чтобы подсказка не выскакивала одновременно с загрузкой страницы.
  if (hint.classList.contains('hidden') && signupHintTimer === undefined) {
    signupHintTimer = window.setTimeout(() => {
      signupHintTimer = undefined;
      if (!state.isAuthenticated && !signupHintSeen() && state.currentScreen === 'landing') hint.classList.remove('hidden');
    }, 1500);
  }
}

export function dismissSignupHint(): void {
  try {
    localStorage.setItem(SIGNUP_HINT_KEY, '1');
  } catch {
    /* ignore */
  }
  updateSignupHint();
}

export function showLoader(text: string, ms: number, cb?: () => void): void {
  const overlay = document.getElementById('loadingOverlay');
  const textEl = document.getElementById('loadingText');
  if (textEl) textEl.textContent = text;
  // flex — чтобы окно загрузки стояло по центру, а не в левом верхнем углу
  if (overlay) overlay.classList.replace('hidden', 'flex');
  window.setTimeout(() => {
    if (overlay) overlay.classList.replace('flex', 'hidden');
    cb?.();
  }, ms);
}

export function openInfoModal(_kind: string): void {
  const modal = document.getElementById('infoModal');
  if (!modal) return;
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

export function closeInfoModal(): void {
  const modal = document.getElementById('infoModal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

// Окно подтверждения на странице вместо window.confirm.
// 'ok' — главная кнопка, 'alt' — необязательная вторая, 'cancel' — «Отмена», Esc или клик мимо окна.
export type ConfirmResult = 'ok' | 'alt' | 'cancel';
let confirmResolve: ((r: ConfirmResult) => void) | null = null;

export function askChoice(opts: { title: string; body: string; okLabel: string; cancelLabel: string; altLabel?: string }): Promise<ConfirmResult> {
  const modal = document.getElementById('confirmModal');
  if (!modal) return Promise.resolve(window.confirm(opts.body) ? 'ok' : 'cancel');
  closeConfirmModal('cancel'); // предыдущий вопрос, если был, считаем отменённым
  const set = (id: string, text: string) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  set('confirmModalTitle', opts.title);
  set('confirmModalBody', opts.body);
  set('confirmModalOkBtn', opts.okLabel);
  set('confirmModalCancelBtn', opts.cancelLabel);
  const alt = document.getElementById('confirmModalAltBtn');
  if (alt) {
    alt.textContent = opts.altLabel || '';
    alt.classList.toggle('hidden', !opts.altLabel);
  }
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  document.getElementById('confirmModalCancelBtn')?.focus();
  return new Promise((resolve) => {
    confirmResolve = resolve;
  });
}

/** Да/нет: true, если нажали главную кнопку. */
export async function askConfirm(opts: { title: string; body: string; okLabel: string; cancelLabel: string }): Promise<boolean> {
  return (await askChoice(opts)) === 'ok';
}

export function isConfirmModalOpen(): boolean {
  return confirmResolve !== null;
}

export function closeConfirmModal(result: ConfirmResult): void {
  const modal = document.getElementById('confirmModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
  const resolve = confirmResolve;
  confirmResolve = null;
  resolve?.(result);
}

export function renderShell(): void {
  applyTheme();
  renderLocaleSwitcher();
  applyLocale();
  renderLandingHeader();
}

export function applyLocale(): void {
      document.documentElement.lang = state.locale;
      updatePageTitle();
      const setText = (id: string, text: string): void => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
      };
      const setHtml = (id: string, html: string): void => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = html;
      };

      setText('headerSubtitle', t('headerSubtitle'));

      setText('loadingText', t('loadingScreen'));
      setText('loadingSubText', t('loadingSub'));
      setText('navLblLanding', x('navHome'));
      setText('navLblCollections', x('navCollections'));
      setText('navLblPayment', x('navPayment'));
      setText('navLblAdmin', x('navAdmin'));
      setText('benefitsHeading', x('benefitsHeading'));
      setText('paymentHeading', t('paymentTitle'));
      setText('paymentIncludedLabel', x('paymentIncluded'));
      setText('paymentPlanDuration', x('paymentDuration'));
      setText('tariffPrice', formatPriceKzt());
      setText('paymentPrice', formatPriceKzt());
      setText('paymentInc1', t('paymentInc1'));
      setText('paymentInc2', t('paymentInc2'));
      setText('paymentInc3', t('paymentInc3'));
      setText('paymentDemoLabel', x('paymentDemo'));
      setText('payDemoWait', x('payWait'));
      setText('payDemoOk', x('paySuccess'));
      setText('payDemoErr', x('payError'));
      setText('errorRetryBtn', x('errorRetry'));
      setText('errorHomeBtn', x('errorHome'));
      setText('errorHeading', t('errorHeading'));
      setText('errorDesc', t('errorDesc'));

      setText('navLblExam', t('navExam'));
      setText('examBadge', t('examBadge'));
      setText('examTitle', t('examTitle'));
      setText('examDesc', t('examDesc'));
      setText('examBackBtn', t('examBackBtn'));
      setText('examFactQuestions', t('examFactQuestions'));
      setText('examFactMinutes', t('examFactMinutes'));
      setText('examFactReview', t('examFactReview'));
      setText('examTimerTitle', t('examTitle'));
      setText('examTimerHint', t('examTimerHint'));
      setText('testPrevBtn', t('testPrev'));
      const setAttr = (id: string, attr: string, value: string): void => {
        document.getElementById(id)?.setAttribute(attr, value);
      };
      setAttr('testQuestionImage', 'alt', t('questionImageAlt'));
      setAttr('infoModalCloseBtn', 'aria-label', t('closeLabel'));
      setAttr('portalNav', 'aria-label', t('navLabel'));

      setHtml('landingHeroTitle', t('heroTitleHtml'));
      setText('landingHeroDesc', t('heroDesc'));
      setText('landingStartBtn', `${t('start')} »`);
      setText('adv1Title', t('adv1Title'));
      setText('adv1Desc', t('adv1Desc'));
      setText('adv2Title', t('adv2Title'));
      setText('adv2Desc', t('adv2Desc'));
      setText('adv3Title', t('adv3Title'));
      setText('adv3Desc', t('adv3Desc'));
      setText('tariffBadgeLabel', t('tariffLabel'));
      setText('tariffTitle', t('tariffTitle'));
      setText('tariffPerMonth', ` ${t('perMonth')}`);
      setText('tariffFeat1', t('tariffFeat1'));
      setText('tariffFeat2', t('tariffFeat2'));
      setText('tariffFeat3', t('tariffFeat3'));
      setText('landingPayBtn', t('pay'));
      setText('footerOfferBtn', t('offer'));
      setText('footerPrivacyBtn', t('privacy'));
      setText('footerContactsBtn', t('contacts'));
      setText('footerAdminBtn', t('adminLink'));

      setText('collectionsHeading', t('chooseCollection'));
      setText('collectionsBackBtn', t('backHome'));

      setText('authBackBtn', t('backHome'));
      setText('authTabLogin', t('signIn'));
      setText('authTabRegister', t('register'));
      setText('authPasswordLabel', t('password'));

      setText('paymentBackBtn', t('back'));
      setText('paymentPlanTitle', t('tariffTitle'));
      setText('paymentPayBtn', t('pay'));

      setText('testExitBtn', x('testExit'));
      setText('testUnansweredText', t('unansweredWarning'));
      setText('testCopyNotice', t('testCopyNotice'));

      setText('resultOverline', t('testFinished'));
      setText('resultRetryBtn', t('retry'));
      setText('toggleMistakesBtn', t('mistakes'));
      setText('resultHomeBtn', t('backHome'));

      setText('adminBackBtn', t('backHome'));
      setText('adminOverline', t('adminPanelOverline'));
      setText('adminTitle', t('adminPanelTitle'));
      setText('adminCollectionsHeading', t('collectionsSection'));
      setText('adminCreateColTitle', t('createCollection'));
      setText('adminColSpecLabel', t('specialty'));
      setText('adminColFreeLabel', t('isFreeLabel'));
      setText('adminColCreateBtn', t('create'));
      setText('adminColThSpec', t('specialty'));
      setText('adminColThCount', t('questionsCol'));
      setText('adminColThAction', t('action'));
      setText('adminAddHeading', t('addQuestionHeading'));
      setText('adminCorrectLabel', t('correctAnswerLabel'));
      setText('adminQTextLabel', t('questionText'));
      setText('adminQOptionsLabel', t('optionsLabel'));
      setText('adminQExplanationLabel', t('explanationLabel'));
      setText('adminAddBtn', t('addQuestionBtn'));
      setText('adminQuestionsHeading', t('questionsTableHeading'));
      setText('adminFilterColLabel', `${t('collection')}:`);
      setText('adminThQText', t('questionText'));
      setText('adminThSpec2', t('specialty'));
      setText('adminThCollections', t('collectionsCol'));
      setText('adminThAction', t('action'));
      setText('adminUsersHeading', t('usersTableHeading'));
      setText('adminThSpec1', t('specialty'));
      setText('adminThStatus', t('status'));
      setText('adminThToggle', t('subToggleCol'));

      // Тексты главной, размеченные data-x="ключ" (UI_EXTRA)
      document.querySelectorAll<HTMLElement>('[data-x]').forEach((el) => {
        el.textContent = x(el.dataset.x || '');
      });

      renderLocaleSwitcher();
      renderLandingHeader();
      applyTheme();
    }

    export function updateActiveNavHighlight(screenId: string): void {
      const map: Record<string, string> = {
        landing: 'navBtnLanding',
        collections: 'navBtnCollections',
        exam: 'navBtnExam',
        test: state.testMode === 'exam' ? 'navBtnExam' : state.testMode === 'mistakes' && state.listSource !== 'custom' ? 'navBtnProfile' : 'navBtnCollections',
        result: state.testMode === 'exam' ? 'navBtnExam' : state.testMode === 'mistakes' && state.listSource !== 'custom' ? 'navBtnProfile' : 'navBtnCollections',
        payment: 'navBtnPayment',
        admin: 'navBtnAdmin',
        profile: 'navBtnProfile',
        group: 'navBtnGroup'
      };
      const activeId = map[screenId];
      document.querySelectorAll<HTMLElement>('.nav-link-btn').forEach((btn) => {
        const on = Boolean(activeId) && btn.id === activeId;
        btn.classList.toggle('active', on);
        if (on) btn.setAttribute('aria-current', 'page');
        else btn.removeAttribute('aria-current');
      });
    }

    
export function triggerLoaderDemo(): void {
  showLoader(t('loadingScreen'), 900);
}
