// Сессия и данные: кто вошёл, каталог сборников/симуляторов, вопросы. Источник — Firebase (src/app/backend.ts).
import { state, type ExamBundle, type Question } from './store.js';
import { t } from '../shared/i18n/index.js';
import { updateWatermark } from '../components/layout/watermark.js';
import {
  BackendError, fetchCatalog, fetchCollectionQuestions, fetchBundleQuestions, saveAttempt as saveAttemptRemote,
  type ServerUser,
} from './backend.js';
import { rememberAttempt } from './stats.js';

export type { ServerUser };

export function applyUser(user: ServerUser | null): void {
  state.currentUser = user;
  state.isAuthenticated = Boolean(user);
  state.currentUserEmail = user?.email || '';
  state.subscriptionActive = Boolean(user?.vipActive);
  // Водяной знак на тесте показывает ID того, кто сейчас вошёл.
  updateWatermark();
}

export async function refreshCatalog(): Promise<void> {
  const isAdmin = Boolean(state.isAuthenticated && state.currentUser?.role === 'admin');
  const data = await fetchCatalog(state.subscriptionActive, isAdmin);
  state.collections = data.collections;
  state.examBundles = data.bundles;
  // вопросы удалённых сборников больше не нужны
  const ids = new Set(data.collections.map((c) => c.id));
  state.questions = state.questions.filter((q) => q.collectionIds.some((id) => ids.has(id)));
}

function mergeQuestions(list: Question[], collectionIds: string[]): void {
  const drop = new Set(collectionIds);
  state.questions = [...state.questions.filter((q) => !q.collectionIds.some((id) => drop.has(id))), ...list];
}

/** Загрузить вопросы сборника. Бросает BackendError login_required / vip_required. */
export async function loadCollectionQuestions(collectionId: string): Promise<Question[]> {
  const list = await fetchCollectionQuestions(collectionId);
  mergeQuestions(list, [collectionId]);
  return list;
}

export async function loadBundleQuestions(bundle: ExamBundle): Promise<Question[]> {
  const list = await fetchBundleQuestions(bundle);
  mergeQuestions(list, bundle.collectionIds);
  return list;
}

export function saveAttempt(kind: 'collection' | 'exam', targetId: string, correct: number, total: number): void {
  if (!state.isAuthenticated) return;
  rememberAttempt({ kind, targetId, correct, total, createdAt: Date.now() });
  saveAttemptRemote(kind, targetId, correct, total).catch(() => {
    /* результат не сохранился — тест уже пройден, не мешаем */
  });
}

/** Текст ошибки на языке интерфейса (сообщения BackendError — по-русски, для админки и консоли). */
export function errorText(e: unknown): string {
  const code = e instanceof BackendError ? e.code : '';
  if (code === 'network') return t('authNetwork');
  if (code === 'permission_denied' || code === 'login_required' || code === 'vip_required') return t('errNoAccess');
  if (code === 'user_disabled') return t('errBlocked');
  return (e as Error)?.message || t('errNoAccess');
}

export function isNeedLogin(e: unknown): boolean {
  return e instanceof BackendError && e.code === 'login_required';
}
export function isNeedVip(e: unknown): boolean {
  return e instanceof BackendError && e.code === 'vip_required';
}
