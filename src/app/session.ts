// Сессия и данные: кто вошёл, каталог сборников/симуляторов, вопросы. Источник — Firebase (src/app/backend.ts).
import { state, type ExamBundle, type MiniSet, type Question } from './store.js';
import { t } from '../shared/i18n/index.js';
import { updateWatermark } from '../components/layout/watermark.js';
import {
  BackendError, fetchCatalog, fetchMiniQuestions, fetchBundleQuestions, fetchQuestionsAt, saveAttempt as saveAttemptRemote,
  saveMistakes as saveMistakesRemote,
  type ServerUser,
} from './backend.js';
import { rememberAttempt } from './stats.js';
import { buildMiniSets } from '../shared/miniSets.js';
import { buildMixedSets, buildSubjectSets, givenSets, hasSubject, trialSets } from '../shared/subjectSets.js';
import { buildExamSets, isSeedExam } from '../shared/examSets.js';
import { isLimitedTeacher } from '../shared/teachers.js';
import { mergeMistakes } from '../shared/mistakes.js';
import { publishMyCard } from './groups.js';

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
  const data = await fetchCatalog(state.subscriptionActive, isAdmin, state.currentUser?.teacherCols);
  state.collections = data.collections;
  state.oldSets = buildMiniSets(data.collections.filter((c) => !hasSubject(c)));
  // Скрытые сборники видит только админ. Номера остальных не сдвигаются
  const bySubject = buildSubjectSets(data.collections).filter((s) => isAdmin || !s.hidden);
  // Пока админ не загрузил предметы в базу, показываем старые сборники
  state.miniSets = bySubject.length ? [...trialSets(state.oldSets), ...bySubject, ...buildMixedSets(data.collections)] : state.oldSets;
  // Преподаватель видит только пробники и то, что ему открыл админ
  if (isLimitedTeacher(state.currentUser)) {
    state.miniSets = [...trialSets(state.oldSets), ...bySubject.filter((s) => !s.locked), ...givenSets(data.collections)];
  }
  // Симуляторы собираются сами из предметов. Созданные админом вручную остаются рядом
  const exams = buildExamSets(data.collections);
  state.examBundles = exams.length ? [...exams, ...data.bundles.filter((b) => !isSeedExam(b.id))] : data.bundles;
  state.oldBundles = exams.length ? data.bundles.filter((b) => isSeedExam(b.id)) : [];
  // вопросы удалённых сборников больше не нужны
  const ids = new Set(data.collections.map((c) => c.id));
  state.questions = state.questions.filter((q) => q.collectionIds.some((id) => ids.has(id)));
}

function mergeQuestions(list: Question[], collectionIds: string[]): void {
  const drop = new Set(collectionIds);
  state.questions = [...state.questions.filter((q) => !q.collectionIds.some((id) => drop.has(id))), ...list];
}

/** Загрузить вопросы сборника Мини-НЦНЭ. Бросает BackendError login_required / vip_required. */
export async function loadMiniQuestions(set: MiniSet): Promise<Question[]> {
  return fetchMiniQuestions(set.parts);
}

export async function loadBundleQuestions(bundle: ExamBundle): Promise<Question[]> {
  if (bundle.places) {
    state.examQuestions = await fetchQuestionsAt(bundle.places);
    return state.examQuestions;
  }
  const list = await fetchBundleQuestions(bundle);
  mergeQuestions(list, bundle.collectionIds);
  return list;
}

/** Ответы попытки для списка ошибок: wrong — неверные, right — верные (пропущенные не передаются). */
export interface AnswerOutcome {
  wrong: string[];
  right: string[];
  /** Тест «Повторить мои ошибки»: показанные и не исправленные — в конец очереди. */
  toBack?: string[];
}

/** Обновить список ошибок в памяти сразу (кнопка «Повторить мои ошибки» видит его без чтения Firestore).
 *  null — список не изменился, писать незачем. */
function updateMistakes(outcome: AnswerOutcome, drop: string[] = []): string[] | null {
  const user = state.currentUser;
  if (!user) return null;
  const prev = user.mistakes || [];
  const next = mergeMistakes(prev, outcome.wrong, [...outcome.right, ...drop], undefined, outcome.toBack);
  if (next.length === prev.length && next.every((id, i) => id === prev[i])) return null;
  user.mistakes = next;
  return next;
}

export function saveAttempt(kind: 'collection' | 'exam', targetId: string, correct: number, total: number, outcome?: AnswerOutcome): void {
  if (!state.isAuthenticated) return;
  rememberAttempt({ kind, targetId, correct, total, createdAt: Date.now() });
  const mistakes = outcome ? updateMistakes(outcome) : null;
  // Попытка сохранена — обновляем свою строку в таблице группы (если человек в группе).
  saveAttemptRemote(kind, targetId, correct, total, mistakes ?? undefined).then(() => publishMyCard()).catch(() => {
    /* результат не сохранился — тест уже пройден, не мешаем */
  });
}

/** Итог прохождения «Повторить мои ошибки» (или чистка удалённых вопросов): одна запись в профиль. */
export function saveMistakesOutcome(outcome: AnswerOutcome, drop: string[] = []): void {
  if (!state.isAuthenticated) return;
  const mistakes = updateMistakes(outcome, drop);
  if (!mistakes) return;
  saveMistakesRemote(mistakes).catch(() => {
    /* не сохранилось — в следующий раз список обновится вместе с попыткой */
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
