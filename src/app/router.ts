import { state, type ScreenId } from './store.js';
import { screenUrl, updatePageTitle, currentAttemptKey, screenAfterLogin } from './routes.js';
import { pageByPath, pageForScreen, type Page } from '../shared/pages.js';
import { updateActiveNavHighlight, openInfoModal, closeInfoModal, showLoader, isAdminUser, closeConfirmModal, updateSignupHint } from '../components/layout/shell.js';
import { t } from '../shared/i18n/index.js';
import { updateWatermark } from '../components/layout/watermark.js';
import { track } from './track.js';

export function stopExamTimer(): void {
  if (state.examTimerId) {
    clearInterval(state.examTimerId);
    state.examTimerId = null;
  }
  // Полоска таймера закреплена в шапке: без этого она оставалась на результате и на других экранах.
  document.getElementById('examTimerBar')?.classList.add('hidden');
}

export function retryFromError(): void {
  void navigateTo(state.previousScreen || 'landing', true);
}

// ---------- адреса страниц ----------
// У каждого раздела свой адрес и свой HTML-файл (src/shared/pages.ts). Внутри сайта переходы идут без
// перезагрузки: меняем адрес через History API, поэтому Firebase и каталог не загружаются заново.
// В history.state: prev — предыдущий адрес, y — прокрутка страницы, с которой ушли.

export interface NavOptions {
  /** auto — новая запись в истории; replace — вместо текущей; none — адрес уже правильный. */
  history?: 'auto' | 'replace' | 'none';
  scrollY?: number;
}

let skipPop = false;
const currentUrl = (): string => location.pathname + location.search;

function writeHistory(from: ScreenId, to: ScreenId, mode: NavOptions['history'] = 'auto'): void {
  const url = screenUrl(to);
  if (mode === 'none' || to === 'error' || url === currentUrl()) return;
  // Законченный или закрытый тест в истории не нужен: «Назад» не должен в него возвращать.
  if (from === 'test' && history.state?.prev === url) {
    skipPop = true;
    history.back();
    return;
  }
  if (mode === 'replace' || from === 'test' || (from === 'auth' && state.isAuthenticated)) {
    history.replaceState(history.state, '', url);
    return;
  }
  history.replaceState({ ...history.state, y: window.scrollY }, '');
  history.pushState({ prev: currentUrl() }, '', url);
}

/** Привести адрес и заголовок к текущему экрану без новой записи в истории. */
export function syncUrl(): void {
  const url = screenUrl(state.currentScreen);
  if (url !== currentUrl()) history.replaceState(history.state, '', url);
  updatePageTitle();
}

let lastTracked = '';
/** «Просмотр страницы» для Google Analytics: один раз на страницу, перерисовка не считается. */
export function trackPage(): void {
  const { key, path } = pageForScreen(state.currentScreen, state.authMode);
  if (path === lastTracked) return;
  lastTracked = path;
  track('page_view', { page_title: key, page_location: location.origin + path, page_path: path });
}

/** Открыть страницу теста по адресу (обновили страницу, «Вперёд», ссылка). */
async function openTestFromUrl(): Promise<void> {
  const q = new URLSearchParams(location.search);
  const colId = q.get('collection');
  const examId = q.get('exam');
  let opened = false;
  if (colId) {
    await navigateTo('collections', false, { history: 'none' });
    opened = await (await import('../features/collections/index.js')).openCollection(colId, true);
  } else if (examId) {
    await navigateTo('exam', false, { history: 'none' });
    opened = await (await import('../features/exam/index.js')).reopenExam(examId);
  } else {
    // «Мои ошибки» и закладки собираются заново из профиля, свой тест - на странице Мини-НЦНЭ
    await navigateTo(q.get('list') && q.get('list') !== 'custom' ? 'profile' : 'collections', false, { history: 'replace' });
    return;
  }
  if (!opened) syncUrl();
}

/** Показать страницу, адрес которой уже стоит в браузере. Сессия и каталог к этому моменту загружены. */
export async function openPage(page: Page, scrollY = 0): Promise<void> {
  if (page.key === 'login' || page.key === 'register') {
    if (state.isAuthenticated) {
      await navigateTo(screenAfterLogin(), false, { history: 'replace' });
      return;
    }
    state.authMode = page.key;
  }
  if (page.screen === 'group') state.groupInvite = new URLSearchParams(location.search).get('id') || '';
  if (page.screen === 'test') {
    await openTestFromUrl();
    return;
  }
  // Результат живёт в памяти: после обновления страницы показываем прогресс (там он уже сохранён).
  if (page.screen === 'result' && (!state.attemptStartedAt || state.savedAttemptKey !== currentAttemptKey())) {
    await navigateTo(state.isAuthenticated ? 'profile' : 'collections', false, { history: 'replace' });
    return;
  }
  await navigateTo(page.screen, false, { history: 'none', scrollY });
}

/** Кнопки браузера «Назад» и «Вперёд». */
export function initHistory(): void {
  history.scrollRestoration = 'manual';
  window.addEventListener('popstate', () => {
    if (skipPop) {
      skipPop = false;
      return;
    }
    const page = pageByPath(location.pathname) || pageForScreen('landing');
    closeInfoModal();
    if (state.currentScreen === 'test') {
      // Идёт тест: возвращаем его адрес и спрашиваем, как при выходе через меню.
      if (page.screen === 'test') return;
      history.pushState({ prev: currentUrl() }, '', screenUrl('test'));
      if (page.key === 'login' || page.key === 'register') state.authMode = page.key;
      const dest = page.screen === 'result' ? undefined : page.screen;
      void import('../features/test/index.js').then((m) => m.handleExitTest(dest));
      return;
    }
    void openPage(page, Number(history.state?.y) || 0);
  });
}

// Порция 5: navigateTo вызывает render* для сборников, симулятора, теста, результата, входа и оплаты.
// Рендеры грузятся динамически, чтобы features могли статически импортировать navigateTo без цикла на этапе загрузки.
export async function navigateTo(screenId: ScreenId, withLoader = true, nav: NavOptions = {}): Promise<void> {
  // Открытое окно подтверждения относится к старому экрану (например, таймер экзамена вышел) — закрываем как «Отмена».
  closeConfirmModal('cancel');
  if (screenId === 'admin' && !isAdminUser()) {
    openInfoModal('admin');
    const tt = document.getElementById('infoModalTitle');
    if (tt) tt.textContent = t('adminPanelTitle');
    const bb = document.getElementById('infoModalBody');
    if (bb) bb.textContent = t('adminAccessDenied');
    if (state.currentScreen !== 'auth') {
      window.setTimeout(() => {
        if (!isAdminUser()) void navigateTo('auth', false, { history: pageByPath(location.pathname)?.screen === 'admin' ? 'replace' : 'auto' });
      }, 50);
    } else syncUrl();
    return;
  }
  const performSwitch = async () => {
    if (screenId !== 'group') state.groupInvite = '';
    writeHistory(state.currentScreen, screenId, nav.history);
    if (screenId !== 'error') state.previousScreen = state.currentScreen;
    state.currentScreen = screenId;
    updatePageTitle();
    // для CSS: на телефоне во время теста нижняя панель разделов скрыта
    document.body.dataset.screen = screenId;
    updateActiveNavHighlight(screenId);
    document.querySelectorAll('.screen-view').forEach((el) => el.classList.add('hidden'));
    document.getElementById(`screen-${screenId}`)?.classList.remove('hidden');
    updateWatermark();
    trackPage();
    updateSignupHint(); // подсказка новичку — только на главной
    if (screenId !== 'test') stopExamTimer();
    if (screenId === 'admin') {
      const { renderAdminScreen } = await import('../features/admin/index.js');
      renderAdminScreen();
    } else if (screenId === 'collections') {
      const { renderCollectionsScreen } = await import('../features/collections/index.js');
      renderCollectionsScreen();
    } else if (screenId === 'exam') {
      const { renderExamScreen } = await import('../features/exam/index.js');
      renderExamScreen();
    } else if (screenId === 'test') {
      const { renderTestScreen } = await import('../features/test/index.js');
      renderTestScreen();
    } else if (screenId === 'result') {
      const { renderResultScreen } = await import('../features/result/index.js');
      renderResultScreen();
    } else if (screenId === 'auth') {
      const { renderAuthScreen } = await import('../features/auth/index.js');
      renderAuthScreen();
    } else if (screenId === 'profile') {
      const { renderProfileScreen } = await import('../features/profile/index.js');
      renderProfileScreen();
    } else if (screenId === 'group') {
      const { renderGroupScreen } = await import('../features/group/index.js');
      renderGroupScreen();
    } else if (screenId === 'payment') {
      const { renderPaymentScreen } = await import('../features/payment/index.js');
      renderPaymentScreen();
    }
    if (screenId === 'landing') {
      const { renderLandingHeader } = await import('../components/layout/shell.js');
      renderLandingHeader();
      void import('../features/landing/continue.js').then((m) => m.renderContinueBox());
    }
    window.scrollTo(nav.scrollY ? { top: nav.scrollY } : { top: 0, behavior: 'smooth' });
  };
  if (withLoader) showLoader(t('loadingScreen'), 180, () => void performSwitch());
  else await performSwitch();
}
