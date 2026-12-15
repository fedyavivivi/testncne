// Порция 3. Bootstrap: init + делегирование.
// Все клики — через data-navigate / data-action / data-locale / data-admin-*.
// Никаких inline onclick.
import { state, dropLegacyBrowserData } from './store.js';
// Firebase (backend.ts, session.ts — около 700 КБ) в стартовый файл не входит: грузится отдельным чанком
// сразу после первой отрисовки. Главная показывается, не дожидаясь SDK. Только import type — он в сборку не попадает.
import type { ServerUser, SignOutReason } from './backend.js';
import { navigateTo, initHistory, openPage, trackPage } from './router.js';
import { pageByPath, pageForScreen, type Page } from '../shared/pages.js';
import { TELEGRAM_CONTACT } from '../shared/config.js';
import { initProgressAutosave } from './progress.js';
import { initPwa } from './pwa.js';
import { initScrollReveal } from '../components/landing/reveal.js';
import { renderShell, updateActiveNavHighlight, toggleTheme, setLocale, closeInfoModal, openInfoModal, closeConfirmModal, isConfirmModalOpen, dismissSignupHint } from '../components/layout/shell.js';
import { t } from '../shared/i18n/index.js';
import type { Locale, ScreenId } from './store.js';

/** Клавиша → номер варианта на экране (0 = A). По e.code, чтобы буквы работали и в русской/казахской раскладке. */
const ANSWER_KEY_CODES: Record<string, number> = {
  Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4,
  Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3, Numpad5: 4,
  KeyA: 0, KeyB: 1, KeyC: 2, KeyD: 3, KeyE: 4,
};

/** Открыто окно (подтверждение, справка) или идёт загрузка — клавиши теста не трогаем. */
function overlayOpen(): boolean {
  if (isConfirmModalOpen()) return true;
  return ['infoModal', 'confirmModal', 'reportModal', 'loadingOverlay'].some((id) => {
    const el = document.getElementById(id);
    return Boolean(el && !el.classList.contains('hidden'));
  });
}

/**
 * Клавиатура на экране теста: 1–5 / A–E — ответ, ← → — листать вопросы, Enter — «Далее».
 * Не работает в полях ввода, при открытом окне и с Ctrl/Alt/Cmd (чтобы не ломать сочетания браузера).
 */
function handleTestHotkey(e: KeyboardEvent): void {
  if (e.ctrlKey || e.altKey || e.metaKey || e.defaultPrevented) return;
  const target = e.target as HTMLElement | null;
  if (target?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return;
  if (overlayOpen()) return;
  const pos = ANSWER_KEY_CODES[e.code];
  if (pos !== undefined && !e.shiftKey) {
    e.preventDefault();
    void import('../features/test/index.js').then((m) => m.selectAnswerAt(pos));
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    const delta = e.key === 'ArrowLeft' ? -1 : 1;
    void import('../features/test/index.js').then((m) => m.stepQuestion(delta));
  } else if (e.key === 'Enter' && !e.repeat) {
    // На кнопке или ссылке Enter и так нажимает её — не дублируем.
    if (target?.closest?.('button, a, [role="button"]')) return;
    e.preventDefault();
    void import('../features/test/index.js').then((m) => m.handleNextQuestion());
  }
}

/** Backend и session одним вызовом (браузер кэширует модули — повторный вызов ничего не грузит). */
const loadServer = () => Promise.all([import('./backend.js'), import('./session.js')]).then(([backend, session]) => ({ backend, session }));

/** Первая отрисовка по адресу, ещё без Firebase. Личные страницы ждут сессию под окном загрузки. */
function showFirstPage(page: Page): void {
  if (page.key === 'register') state.authMode = 'register';
  // Тест и результат без данных показать нельзя: до их открытия считаем, что человек на списке сборников.
  state.currentScreen = page.screen === 'test' || page.screen === 'result' ? 'collections' : page.screen;
  renderShell();
  document.body.dataset.screen = state.currentScreen;
  updateActiveNavHighlight(state.currentScreen);
  document.querySelectorAll('.screen-view').forEach((el) => el.classList.toggle('hidden', page.needsSession || el.id !== `screen-${page.screen}`));
  if (page.needsSession) document.getElementById('loadingOverlay')?.classList.replace('hidden', 'flex');
  else if (page.screen !== 'landing') void navigateTo(page.screen, false, { history: 'none' });
  else trackPage();
}

/** Сессия готова (или её не удалось загрузить): открыть страницу, которая её ждала. */
async function openWaitingPage(page: Page): Promise<void> {
  if (!page.needsSession) return;
  document.getElementById('loadingOverlay')?.classList.replace('flex', 'hidden');
  await openPage(page);
}

export function bootstrap(): void {
  // «Установить на телефон»: окно установки браузер присылает сразу после загрузки — ловим заранее.
  initPwa();
  // Порядок важен: сначала localStorage, потом миграция dentistry -> медицина, потом рендер оболочки.
  try {
    const savedLocale = localStorage.getItem('medaccred_locale');
    if (savedLocale === 'ru' || savedLocale === 'kk' || savedLocale === 'en') state.locale = savedLocale as Locale;
    const savedTheme = localStorage.getItem('medaccred_theme');
    if (savedTheme === 'dark' || savedTheme === 'light') state.theme = savedTheme;
  } catch {
    /* ignore */
  }
  dropLegacyBrowserData();
  // Какую страницу открыли: по адресу. Неизвестный адрес (404.html) — главная.
  const known = pageByPath(location.pathname);
  const page = known || pageForScreen('landing');
  if (!known) history.replaceState(null, '', '/');
  showFirstPage(page);
  initProgressAutosave();
  initScrollReveal();
  initHistory();
  void initFromServer(page);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (isConfirmModalOpen()) {
        closeConfirmModal('cancel');
        return;
      }
      const rm = document.getElementById('reportModal');
      if (rm && !rm.classList.contains('hidden')) {
        void import('../features/report/index.js').then((m) => m.closeReportModal());
        return;
      }
      const m = document.getElementById('infoModal');
      if (m && !m.classList.contains('hidden')) closeInfoModal();
      return;
    }
    // Карточка сборника: Enter / Space — как клик (в монолите handleCollectionCardKey).
    const card = (e.target as HTMLElement | null)?.closest?.('[data-action="open-collection"]') as HTMLElement | null;
    if (card && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      void import('../features/collections/index.js').then((m) => m.openCollection(card.dataset.collection || ''));
      return;
    }
    if (state.currentScreen === 'test') handleTestHotkey(e);
  });

  // Делегирование кликов
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement | null;
    // Клик по затемнению вокруг окна подтверждения = «Отмена».
    if (target?.id === 'confirmModal') {
      closeConfirmModal('cancel');
      return;
    }
    const navEl = target?.closest?.('[data-navigate]') as HTMLElement | null;
    // Ссылка с Ctrl/Cmd/Shift — браузер сам откроет новую вкладку или окно.
    const newTab = e.ctrlKey || e.metaKey || e.shiftKey;
    if (navEl) {
      if (newTab && navEl instanceof HTMLAnchorElement) return;
      e.preventDefault();
      const dest = navEl.dataset.navigate as ScreenId;
      // Уходим с идущего теста через меню или логотип — сначала спрашиваем (сохранить ответы / завершить симулятор).
      if (state.currentScreen === 'test' && dest !== 'test') {
        void import('../features/test/index.js').then((m) => m.handleExitTest(dest));
        return;
      }
      void navigateTo(dest, true);
      return;
    }
    const localeEl = target?.closest?.('[data-locale]') as HTMLElement | null;
    if (localeEl) {
      setLocale(localeEl.dataset.locale as Locale);
      // В монолите setLocale на экране входа перевызывал setAuthMode — иначе заголовок/кнопка остаются на старом языке.
      if (state.currentScreen === 'auth') {
        void import('../features/auth/index.js').then((m) => m.setAuthMode(state.authMode));
      }
      // В монолите setLocale на экране оплаты перевызывал renderPaymentScreen — иначе статус-бокс остаётся на старом языке.
      if (state.currentScreen === 'payment') {
        void import('../features/payment/index.js').then((m) => m.renderPaymentScreen());
      }
      // Вопросы двуязычные: при смене языка перерисовываем тест, результат и списки — иначе текст остаётся на старом языке.
      if (state.currentScreen === 'test') {
        void import('../features/test/index.js').then((m) => m.renderTestScreen());
      } else if (state.currentScreen === 'result') {
        void import('../features/result/index.js').then((m) => m.renderResultScreen());
      } else if (state.currentScreen === 'collections') {
        void import('../features/collections/index.js').then((m) => m.renderCollectionsScreen());
      } else if (state.currentScreen === 'group') {
        void import('../features/group/index.js').then((m) => m.drawGroup());
      } else if (state.currentScreen === 'exam') {
        void import('../features/exam/index.js').then((m) => m.renderExamScreen());
      }
      return;
    }
    const actionEl = target?.closest?.('[data-action]') as HTMLElement | null;
    if (actionEl) {
      if (actionEl instanceof HTMLAnchorElement) {
        if (newTab) return;
        e.preventDefault();
      }
      const action = actionEl.dataset.action;
      if (action === 'toggle-theme') toggleTheme();
      else if (action === 'logout') {
        void import('../features/auth/index.js').then((m) => m.logoutUser());
      } else if (action === 'confirm-ok') closeConfirmModal('ok');
      else if (action === 'confirm-cancel') closeConfirmModal('cancel');
      else if (action === 'confirm-alt') closeConfirmModal('alt');
      else if (action === 'close-modal') closeInfoModal();
      else if (action === 'close-modal-backdrop') closeInfoModal();
      else if (action === 'retry-from-error') {
        void import('./router.js').then((m) => m.retryFromError());
      } else if (action === 'process-payment') {
        void import('../features/payment/index.js').then((m) => m.processSubscriptionPayment());
      } else if (action === 'set-payment-status') {
        void import('../features/payment/index.js').then((m) => m.setPaymentStatus((actionEl.dataset.status as 'waiting' | 'success' | 'error') || 'waiting'));
      } else if (action === 'copy-payment') {
        void import('../features/payment/index.js').then((m) => m.copyPaymentValue(actionEl));
      } else if (action === 'vip-banner-renew') {
        state.paymentStatus = 'waiting';
        void navigateTo('payment', true);
      } else if (action === 'vip-banner-close') {
        void import('../components/layout/shell.js').then((m) => m.dismissVipBanner());
      } else if (action === 'report-question') {
        void import('../features/report/index.js').then((m) => m.openReportModal(actionEl.dataset.qid || ''));
      } else if (action === 'report-cancel') {
        void import('../features/report/index.js').then((m) => m.closeReportModal());
      } else if (action === 'report-send') {
        void import('../features/report/index.js').then((m) => m.sendReport());
      } else if (action === 'payment-request') {
        void import('../features/payment/index.js').then((m) => m.sendPaymentRequest());
      } else if (action === 'google-sign-in') {
        void import('../features/auth/index.js').then((m) => m.googleSignIn());
      } else if (action === 'forgot-password') {
        void import('../features/auth/index.js').then((m) => m.forgotPassword());
      } else if (action === 'open-auth') {
        // «Войти» / «Регистрация» в шапке и в подсказке новичку: сразу нужная вкладка формы.
        const mode = actionEl.dataset.mode === 'register' ? 'register' : 'login';
        if (mode === 'register') dismissSignupHint();
        state.authMode = mode;
        if (state.currentScreen === 'auth') void import('../features/auth/index.js').then((m) => m.setAuthMode(mode));
        else if (state.currentScreen === 'test') void import('../features/test/index.js').then((m) => m.handleExitTest('auth'));
        else void navigateTo('auth', true);
      } else if (action === 'dismiss-signup-hint') {
        dismissSignupHint();
      } else if (action === 'set-auth-mode') {
        void import('../features/auth/index.js').then((m) => m.setAuthMode((actionEl.dataset.mode === 'register' ? 'register' : 'login') as 'login' | 'register'));
      } else if (action === 'open-offer') {
        openInfoModal('offer');
        const tt = document.getElementById('infoModalTitle');
        if (tt) tt.textContent = t('offer');
        const bb = document.getElementById('infoModalBody');
        if (bb) bb.textContent = t('offerText');
      } else if (action === 'open-privacy') {
        openInfoModal('privacy');
        const tt = document.getElementById('infoModalTitle');
        if (tt) tt.textContent = t('privacy');
        const bb = document.getElementById('infoModalBody');
        if (bb) bb.textContent = t('privacyText');
      } else if (action === 'open-contacts') {
        openInfoModal('contacts');
        const tt = document.getElementById('infoModalTitle');
        if (tt) tt.textContent = t('contacts');
        const bb = document.getElementById('infoModalBody');
        if (bb) bb.innerHTML = `Telegram: <a href="https://t.me/${TELEGRAM_CONTACT}" target="_blank" rel="noopener noreferrer" class="font-bold underline text-[color:var(--brand)]">@${TELEGRAM_CONTACT}</a>`;
      } else if (action === 'select-specialty') {
        void import('../features/collections/index.js').then((m) => m.selectSpecialtyTab(actionEl.dataset.specialty || ''));
      } else if (action === 'open-collection') {
        void import('../features/collections/index.js').then((m) => m.openCollection(actionEl.dataset.collection || ''));
      } else if (action === 'select-exam-specialty') {
        void import('../features/exam/index.js').then((m) => m.selectExamSpecialtyTab(actionEl.dataset.specialty || ''));
      } else if (action === 'open-exam-bundle') {
        void import('../features/exam/index.js').then((m) => m.openExamBundle(actionEl.dataset.bundle || ''));
      } else if (action === 'select-answer') {
        void import('../features/test/index.js').then((m) => m.selectAnswer(Number(actionEl.dataset.option)));
      } else if (action === 'jump-question') {
        void import('../features/test/index.js').then((m) => m.jumpToQuestion(Number(actionEl.dataset.index)));
      } else if (action === 'prev-question') {
        void import('../features/test/index.js').then((m) => m.handlePrevQuestion());
      } else if (action === 'next-question') {
        void import('../features/test/index.js').then((m) => m.handleNextQuestion());
      } else if (action === 'finish-test-early') {
        void import('../features/test/index.js').then((m) => m.handleFinishEarly());
      } else if (action === 'exit-test') {
        void import('../features/test/index.js').then((m) => m.handleExitTest());
      } else if (action === 'restart-test') {
        void import('../features/test/index.js').then((m) => m.restartTest());
      } else if (action === 'toggle-mistakes') {
        void import('../features/result/index.js').then((m) => m.toggleMistakesReview());
      } else if (action === 'repeat-mistakes') {
        void import('../features/mistakes/index.js').then((m) => m.startMistakesTest(actionEl.dataset.notice));
      } else if (action === 'continue-collection') {
        void import('../features/landing/continue.js').then((m) => m.continueCollection(actionEl.dataset.collection || ''));
      } else if (action === 'continue-exam') {
        void import('../features/landing/continue.js').then((m) => m.continueExam());
      } else if (action === 'delete-account') {
        void import('../features/profile/index.js').then((m) => m.deleteAccount());
      } else if (action === 'reminder-email' || action === 'reminder-push') {
        void import('../features/profile/reminders.js').then((m) => m.toggleReminder(action === 'reminder-email' ? 'email' : 'push'));
      } else if (action === 'remind-ask-yes' || action === 'remind-ask-no' || action === 'remind-ask-later') {
        const answer = action === 'remind-ask-yes' ? 'yes' : action === 'remind-ask-no' ? 'no' : 'later';
        void import('../features/profile/reminders.js').then((m) => m.answerReminderAsk(answer));
      } else if (action === 'reminder-offer') {
        void import('../features/profile/reminders.js').then((m) => m.acceptOffer());
      } else if (action === 'install-app') {
        void import('./pwa.js').then((m) => m.promptInstall());
      } else if (action === 'repeat-bookmarks') {
        void import('../features/mistakes/index.js').then((m) => m.startBookmarksTest(actionEl.dataset.notice));
      } else if (action === 'toggle-bookmark') {
        void import('../features/test/index.js').then((m) => m.toggleBookmark(actionEl.dataset.qid || ''));
      } else if (action?.startsWith('group-')) {
        void import('../features/group/index.js').then((m) => m.handleGroupAction(action, actionEl));
      } else if (action?.startsWith('mini-')) {
        void import('../features/collections/index.js').then((m) => m.handleMiniAction(action, actionEl));
      } else if (action === 'review-show-all') {
        void import('../features/result/index.js').then((m) => m.showFullReview());
      }
      return;
    }
  });

  // Ползунок «Сколько человек»: цена меняется сразу, пока его двигают
  document.addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement | null;
    if (el?.id === 'customCount' || el?.name === 'customSubject') void import('../features/collections/custom.js').then((m) => m.updateCustomForm());
    if (el?.id === 'groupSize') void import('../features/group/index.js').then((m) => m.updateGroupPrice());
  });

  document.addEventListener('submit', (e) => {
    const form = e.target as HTMLFormElement | null;
    if (!form) return;
    // preventDefault — синхронно, до динамического import(): иначе браузер успеет отправить форму и перезагрузить страницу.
    if (form.id === 'authForm') {
      e.preventDefault();
      void import('../features/auth/index.js').then((m) => m.submitAuthForm(e));
    } else if (form.id === 'groupCreateForm') {
      e.preventDefault();
      void import('../features/group/index.js').then((m) => m.submitCreateGroup());
    }
  });

  // Подписка на изменения профиля (onSessionChange) ставится в initFromServer, когда Firebase загружен.
  // VIP мог истечь, пока вкладка открыта: пересчитываем при возвращении на вкладку.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && state.currentUser) void handleSessionEvent(state.currentUser);
  });
}

/** Окно «Вы вышли из аккаунта»: вошли с другого устройства или аккаунт забанен. */
function showSignedOutModal(reason?: SignOutReason): void {
  if (reason !== 'replaced' && reason !== 'banned') return;
  openInfoModal('session');
  const tt = document.getElementById('infoModalTitle');
  if (tt) tt.textContent = t('sessionReplacedTitle');
  const bb = document.getElementById('infoModalBody');
  if (bb) bb.textContent = t(reason === 'banned' ? 'errBlocked' : 'sessionReplacedBody');
}

async function handleSessionEvent(user: ServerUser | null, reason?: SignOutReason): Promise<void> {
  if (!user) {
    if (!state.isAuthenticated) return;
    await handleSignedOut(reason);
    return;
  }
  const prev = state.currentUser;
  const hadVip = state.subscriptionActive;
  const wasAdmin = prev?.role === 'admin';
  const access = (u: ServerUser | null): string => (u?.role === 'teacher' ? u.teacherCols.join() : '');
  const hadCols = access(prev);
  const { applyUser, refreshCatalog } = (await loadServer()).session;
  // vipActive считается по часам браузера: пересчитываем, чтобы истёкший VIP закрывал доступ
  applyUser({ ...user, vipActive: user.role === 'admin' || user.vipUntil > Date.now() });
  const { renderLandingHeader } = await import('../components/layout/shell.js');
  renderLandingHeader();
  // Только что вошли — экран и каталог обновляет сама форма входа.
  if (!prev || prev.id !== user.id) return;
  // Админ выдал или забрал VIP (или права админа): обновляем замочки и текущий экран.
  if (hadVip !== state.subscriptionActive || wasAdmin !== (user.role === 'admin') || hadCols !== access(user)) {
    await refreshCatalog().catch(() => {});
    // С этого аккаунта сняли права админа, пока он был в админке, — уводим на главную.
    if (state.currentScreen === 'admin' && user.role !== 'admin') {
      await navigateTo('landing', false);
      return;
    }
    if (['collections', 'exam', 'payment', 'group', 'admin'].includes(state.currentScreen)) await navigateTo(state.currentScreen, false);
  }
}

let handlingSignOut = false;
async function handleSignedOut(reason?: SignOutReason): Promise<void> {
  if (handlingSignOut) return;
  handlingSignOut = true;
  try {
    const { resetLocalSession } = await import('../features/auth/index.js');
    resetLocalSession();
    const { refreshCatalog } = (await loadServer()).session;
    await refreshCatalog().catch(() => {});
    state.authMode = 'login';
    await navigateTo('auth', false);
    showSignedOutModal(reason);
  } finally {
    handlingSignOut = false;
  }
}

/** Первая загрузка: кто вошёл + каталог. Потом перерисовываем текущий экран. */
async function initFromServer(page: Page): Promise<void> {
  let server: Awaited<ReturnType<typeof loadServer>>;
  try {
    server = await loadServer();
  } catch {
    // Не загрузился сам чанк (обрыв сети) — показываем как ошибку каталога, кнопки остаются рабочими.
    const box = document.getElementById('collectionsNoticeBox');
    if (box) {
      box.textContent = t('authNetwork');
      box.classList.remove('hidden');
    }
    state.catalogLoaded = true;
    await openWaitingPage(page);
    return;
  }
  const { onSessionChange, initSession, isConfigured, NOT_CONFIGURED_MESSAGE } = server.backend;
  const { refreshCatalog, applyUser, errorText } = server.session;
  // Firebase сообщает об изменениях профиля сразу (подписка на документ): выдали/забрали VIP,
  // вошли с другого устройства, админ завершил все сеансы.
  onSessionChange((ev) => void handleSessionEvent(ev.user, ev.reason));
  if (!isConfigured()) {
    const box = document.getElementById('collectionsNoticeBox');
    if (box) {
      box.textContent = NOT_CONFIGURED_MESSAGE;
      box.classList.remove('hidden');
    }
    state.catalogLoaded = true;
    await openWaitingPage(page);
    return;
  }
  // Google Analytics (если задан measurementId) — отдельным импортом, не задерживая вход
  void import('./analytics.js').then((m) => m.initAnalytics()).catch(() => {});
  let signedOutReason: SignOutReason | undefined;
  try {
    const s = await initSession();
    applyUser(s.user);
    signedOutReason = s.reason;
  } catch {
    /* нет связи — работаем как гость */
  }
  try {
    await refreshCatalog();
  } catch (e) {
    const box = document.getElementById('collectionsNoticeBox');
    if (box) {
      box.textContent = errorText(e);
      box.classList.remove('hidden');
    }
  }
  state.catalogLoaded = true;
  const { renderLandingHeader } = await import('../components/layout/shell.js');
  renderLandingHeader();
  if (page.needsSession) await openWaitingPage(page);
  // Открыли /login/ или /register/, а вход уже выполнен — сразу к сборникам.
  else if (state.currentScreen === 'auth' && state.isAuthenticated) await openPage(pageForScreen('auth'));
  else if (['collections', 'exam', 'payment'].includes(state.currentScreen)) await navigateTo(state.currentScreen, false);
  // Вернулся вошедший студент — на главной сразу «Продолжить подготовку».
  if (state.currentScreen === 'landing') void import('../features/landing/continue.js').then((m) => m.renderContinueBox());
  showSignedOutModal(signedOutReason);
  // Незаконченный симулятор НЦНЭ (перезагрузили страницу, закрыли вкладку) — предложить продолжить.
  // Не мешаем окну «вы вышли» и тесту, который человек уже успел открыть.
  // Страницу теста обновили — она уже продолжилась сама.
  if (!signedOutReason && page.screen !== 'test' && state.currentScreen !== 'test') {
    const { resumeSavedExamOnStart } = await import('../features/exam/index.js');
    await resumeSavedExamOnStart();
  }
}
