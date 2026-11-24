import { state, type ScreenId } from './store.js';
import { updateActiveNavHighlight, openInfoModal, showLoader, isAdminUser, closeConfirmModal, updateSignupHint } from '../components/layout/shell.js';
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

// Порция 5: navigateTo вызывает render* для сборников, симулятора, теста, результата, входа и оплаты.
// Рендеры грузятся динамически, чтобы features могли статически импортировать navigateTo без цикла на этапе загрузки.
export async function navigateTo(screenId: ScreenId, withLoader = true): Promise<void> {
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
        if (!isAdminUser()) void navigateTo('auth', false);
      }, 50);
    }
    return;
  }
  const performSwitch = async () => {
    if (screenId !== 'error') state.previousScreen = state.currentScreen;
    state.currentScreen = screenId;
    // для CSS: на телефоне во время теста нижняя панель разделов скрыта
    document.body.dataset.screen = screenId;
    updateActiveNavHighlight(screenId);
    document.querySelectorAll('.screen-view').forEach((el) => el.classList.add('hidden'));
    document.getElementById(`screen-${screenId}`)?.classList.remove('hidden');
    updateWatermark();
    // «Просмотр страницы» для Google Analytics: у сайта одна страница, поэтому считаем экраны
    track('page_view', { page_title: screenId, page_location: `${location.origin}/${screenId}`, page_path: `/${screenId}` });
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
    } else if (screenId === 'payment') {
      const { renderPaymentScreen } = await import('../features/payment/index.js');
      renderPaymentScreen();
    }
    if (screenId === 'landing') {
      const { renderLandingHeader } = await import('../components/layout/shell.js');
      renderLandingHeader();
      void import('../features/landing/continue.js').then((m) => m.renderContinueBox());
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  if (withLoader) showLoader(t('loadingScreen'), 180, () => void performSwitch());
  else await performSwitch();
}
