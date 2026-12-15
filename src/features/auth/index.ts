// Вход и регистрация через Firebase Authentication. Пароль проверяет и хранит только Firebase.
import { state } from '../../app/store.js';
import { navigateTo, syncUrl } from '../../app/router.js';
import { screenAfterLogin } from '../../app/routes.js';
import { renderLandingHeader } from '../../components/layout/shell.js';
import { t, x } from '../../shared/i18n/index.js';
import { BackendError, login as signIn, loginWithGoogle, register, logout, resetPassword, toBackendError, setEmailLanguage } from '../../app/backend.js';
import { applyUser, refreshCatalog } from '../../app/session.js';
import { track } from '../../app/track.js';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T | null;
const val = (id: string) => ($<HTMLInputElement>(id)?.value || '').trim();
let busy = false;

export function setAuthMode(mode: 'login' | 'register'): void {
  state.authMode = mode;
  const reg = mode === 'register';
  $('authTabLogin')?.classList.toggle('active', !reg);
  $('authTabRegister')?.classList.toggle('active', reg);
  $('authErrorBox')?.classList.add('hidden');
  $('authNameRow')?.classList.toggle('hidden', !reg);
  $('authPassword2Row')?.classList.toggle('hidden', !reg);
  $('authPasswordHint')?.classList.toggle('hidden', !reg);
  const heading = $('authHeading');
  if (heading) heading.textContent = reg ? t('register') : t('signIn');
  const submit = $('authSubmitBtn');
  if (submit) submit.textContent = reg ? t('register') : t('login');
  const setLabel = (id: string, key: string) => {
    const el = $(id);
    if (el) el.textContent = t(key);
  };
  setLabel('authNameLabel', 'authName');
  setLabel('authEmailLabel', reg ? 'email' : 'authLogin');
  setLabel('authPasswordLabel', 'password');
  setLabel('authPassword2Label', 'authPassword2');
  setLabel('authPasswordHint', 'authPasswordHint');
  setLabel('authDeviceNote', 'authDeviceNote');
  setLabel('authForgotBtn', 'authForgot');
  setLabel('authOrLabel', 'authOr');
  const google = $('authGoogleLabel');
  if (google) google.textContent = x('authGoogle');
  // Согласие с офертой: при регистрации — обязательная галочка, при входе — строка «Продолжая, вы принимаете…»
  $('authConsent')?.classList.toggle('hidden', !reg);
  setLabel('authConsentPrefix', reg ? 'authConsentPrefixReg' : 'authConsentPrefixLogin');
  setLabel('authConsentOfferBtn', 'authConsentOffer');
  setLabel('authConsentMiddle', 'authConsentMiddle');
  setLabel('authConsentPrivacyBtn', 'authConsentPrivacy');
  setLabel('authConsentSuffix', reg ? 'authConsentSuffixReg' : 'authConsentSuffixLogin');
  $('authForgotBtn')?.classList.toggle('hidden', reg);
  const email = $<HTMLInputElement>('authEmail');
  if (email) {
    email.autocomplete = reg ? 'email' : 'username';
    email.placeholder = reg ? 'student@mail.kz' : 'student@mail.kz';
  }
  const pw = $<HTMLInputElement>('authPassword');
  if (pw) pw.autocomplete = reg ? 'new-password' : 'current-password';
  // Вход и регистрация — разные страницы: /login/ и /register/
  if (state.currentScreen === 'auth') syncUrl();
}

/** Отмечена ли галочка «Я принимаю условия оферты и политику конфиденциальности». */
function consentGiven(): boolean {
  return Boolean($<HTMLInputElement>('authConsent')?.checked);
}

export function renderAuthScreen(): void {
  setAuthMode(state.authMode);
}

const BOX_ERR = 'border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-sm text-red-800 dark:text-red-200';
const BOX_OK = 'border border-emerald-300 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 p-3 text-sm text-emerald-900 dark:text-emerald-200';

function showBox(text: string, ok: boolean): void {
  const box = $('authErrorBox');
  const txt = $('authErrorText');
  if (txt) txt.textContent = text;
  if (box) box.className = ok ? BOX_OK : BOX_ERR;
}
const showError = (text: string) => showBox(text, false);
/** Не ошибка, а сообщение «письмо отправлено» — зелёным. */
const showInfo = (text: string) => showBox(text, true);

const ERROR_KEYS: Record<string, string> = {
  wrong_credentials: 'authWrongPassword',
  user_exists: 'authUserExists',
  weak_password: 'authPasswordShort',
  bad_email: 'authEmailInvalid',
  bad_name: 'authNameInvalid',
  too_many_attempts: 'authTooMany',
  network: 'authNetwork',
  user_disabled: 'errBlocked',
  permission_denied: 'errNoAccess',
  popup_blocked: 'authGooglePopupBlocked',
  google_password_account: 'authGooglePasswordAccount',
};
// wrong_credentials для Firebase: «неверный пароль» и «нет такого пользователя» — одна ошибка (так безопаснее)

export async function submitAuthForm(e: Event): Promise<void> {
  e.preventDefault();
  if (busy) return;
  const reg = state.authMode === 'register';
  const name = val('authName');
  const login = val('authEmail');
  const password = $<HTMLInputElement>('authPassword')?.value || '';
  const password2 = $<HTMLInputElement>('authPassword2')?.value || '';

  if (reg) {
    if (name.length < 2) return showError(t('authNameInvalid'));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(login)) return showError(t('authEmailInvalid'));
    if (password.length < 8) return showError(t('authPasswordShort'));
    if (password !== password2) return showError(t('authPasswordMismatch'));
    if (!consentGiven()) return showError(t('authConsentRequired'));
  } else if (!login || !password) {
    return showError(t('authLoginEmpty'));
  }

  $('authErrorBox')?.classList.add('hidden');
  const btn = $<HTMLButtonElement>('authSubmitBtn');
  busy = true;
  if (btn) btn.disabled = true;
  setEmailLanguage(state.locale);
  const clearPasswords = () =>
    ['authPassword', 'authPassword2'].forEach((id) => {
      const el = $<HTMLInputElement>(id);
      if (el) el.value = '';
    });
  try {
    if (reg) {
      // Аккаунт создан, но войти можно только после подтверждения почты по ссылке из письма.
      const sentTo = await register(name, login, password);
      track('sign_up', { method: 'email' });
      clearPasswords();
      setAuthMode('login');
      const email = $<HTMLInputElement>('authEmail');
      if (email) email.value = sentTo;
      showInfo(t('authVerifySent').replace('{email}', sentTo));
      return;
    }
    const user = await signIn(login, password);
    track('login', { method: 'email' });
    applyUser(user);
    clearPasswords();
    await refreshCatalog().catch(() => {});
    renderLandingHeader();
    void navigateTo(screenAfterLogin());
  } catch (err) {
    const code = err instanceof BackendError ? err.code : 'network';
    if (code === 'email_not_verified') {
      showInfo(t('authVerifyNeeded').replace('{email}', (err as Error).message));
      return;
    }
    showError(ERROR_KEYS[code] ? t(ERROR_KEYS[code]) : (err as Error).message);
  } finally {
    busy = false;
    if (btn) btn.disabled = false;
  }
}

/** Общий конец входа: профиль в состояние, каталог, переход в сборники (админа — в админку). */
async function afterSignIn(user: Awaited<ReturnType<typeof signIn>>): Promise<void> {
  applyUser(user);
  await refreshCatalog().catch(() => {});
  renderLandingHeader();
  void navigateTo(screenAfterLogin());
}

/** «Войти через Google»: и вход, и регистрация — при первом входе профиль создаётся сам. */
export async function googleSignIn(): Promise<void> {
  if (busy) return;
  // На вкладке «Регистрация» Google создаёт аккаунт — без отметки согласия не пускаем.
  if (state.authMode === 'register' && !consentGiven()) return showError(t('authConsentRequired'));
  busy = true;
  const btn = $<HTMLButtonElement>('authGoogleBtn');
  if (btn) btn.disabled = true;
  $('authErrorBox')?.classList.add('hidden');
  setEmailLanguage(state.locale);
  try {
    const user = await loginWithGoogle();
    track('login', { method: 'google' });
    await afterSignIn(user);
  } catch (err) {
    const e = toBackendError(err);
    if (e.code === 'cancelled') return; // закрыли окно Google — это не ошибка
    showError(ERROR_KEYS[e.code] ? t(ERROR_KEYS[e.code]) : e.message);
  } finally {
    busy = false;
    if (btn) btn.disabled = false;
  }
}

/** «Забыли пароль?» — Firebase присылает письмо со ссылкой для нового пароля. */
export async function forgotPassword(): Promise<void> {
  const loginValue = val('authEmail');
  if (!loginValue) return showError(t('authResetNeedEmail'));
  setEmailLanguage(state.locale);
  try {
    await resetPassword(loginValue);
    showInfo(t('authResetSent'));
  } catch (err) {
    const e = toBackendError(err);
    showError(ERROR_KEYS[e.code] ? t(ERROR_KEYS[e.code]) : e.message);
  }
}

export async function logoutUser(): Promise<void> {
  try {
    await logout();
  } catch {
    /* всё равно выходим локально */
  }
  resetLocalSession();
  await refreshCatalog().catch(() => {});
  void navigateTo('landing', false);
}

/** Сбросить вход в браузере (после выхода или когда сервер сказал «вошли с другого устройства»). */
export function resetLocalSession(): void {
  applyUser(null);
  state.paymentStatus = 'waiting';
  state.activeCollectionId = null;
  state.activeExamBundleId = null;
  state.answers = {};
  state.questionOrder = [];
  state.miniQuestions = [];
  state.examQuestions = [];
  state.questions = state.questions.filter((q) => state.collections.some((c) => c.isFree && q.collectionIds.includes(c.id)));
  renderLandingHeader();
}
