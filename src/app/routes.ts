// Адрес и заголовок страницы для текущего состояния (список страниц — src/shared/pages.ts).
import { state, type ScreenId } from './store.js';
import { pageForScreen } from '../shared/pages.js';
import { t } from '../shared/i18n/index.js';

/** Адрес экрана. У теста в адресе видно, что открыто: после обновления страницы он продолжится. */
export function screenUrl(screen: ScreenId): string {
  const { path } = pageForScreen(screen, state.authMode);
  if (screen === 'group' && state.groupInvite) return `${path}?id=${encodeURIComponent(state.groupInvite)}`;
  if (screen !== 'test') return path;
  const q = new URLSearchParams();
  if (state.testMode === 'exam') q.set('exam', state.activeExamBundleId || '');
  else if (state.testMode === 'mistakes') q.set('list', state.listSource);
  else q.set('collection', state.activeCollectionId || '');
  return `${path}?${q}`;
}

/** Куда возвращаться из теста: ошибки и закладки живут в профиле, сборники и свой тест - в Мини-НЦНЭ. */
export function testHome(): ScreenId {
  if (state.testMode === 'exam') return 'exam';
  return state.testMode === 'mistakes' && state.listSource !== 'custom' ? 'profile' : 'collections';
}

/** Приглашение, с которым пришёл гость: после входа возвращаем на него. */
export const INVITE_KEY = 'medaccred_invite';

/** Куда вести после входа: на приглашение в группу, админа — в админку, остальных — к сборникам. */
export function screenAfterLogin(): ScreenId {
  try {
    const invite = localStorage.getItem(INVITE_KEY);
    localStorage.removeItem(INVITE_KEY);
    if (invite) {
      state.groupInvite = invite;
      return 'group';
    }
  } catch {
    /* хранилище недоступно */
  }
  return state.currentUser?.role === 'admin' ? 'admin' : 'collections';
}

export function updatePageTitle(): void {
  document.title = t(pageForScreen(state.currentScreen, state.authMode).titleKey);
}

/** Ключ текущей попытки: по нему результат сохраняется один раз, а «Назад» не покажет результат чужой попытки. */
export function currentAttemptKey(): string {
  return `${state.testMode}|${state.activeExamBundleId || state.activeCollectionId}|${state.attemptStartedAt}`;
}
