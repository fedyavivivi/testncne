// Сохранённый прогресс незаконченного сборника: ответы, порядок вариантов и текущий вопрос.
// Хранится в браузере (localStorage), отдельно для каждого аккаунта и для гостя, —
// чтобы не тратить записи Firestore и чтобы работало и без входа (пробники).
// Ответы привязаны к id вопроса, а не к номеру: если админ поменяет сборник, ответы не съедут.
import { state } from './store.js';
import { getQuestionsByCollection, getActiveTestQuestions } from '../shared/examRules.js';

interface SavedProgress {
  v: 1;
  answers: Record<string, number>; // id вопроса → индекс выбранного варианта
  optionOrder: Record<string, number[]>; // id вопроса → порядок вариантов на экране
  currentQid: string;
  order?: string[]; // порядок вопросов на экране (id)
  savedAt: number;
}

export interface ProgressSummary {
  answered: number;
  total: number;
  savedAt: number;
}

const KEY_PREFIX = 'medaccred_progress_';

function key(collectionId: string): string {
  const owner = state.isAuthenticated && state.currentUser?.id ? state.currentUser.id : 'guest';
  return `${KEY_PREFIX}${owner}_${collectionId}`;
}

function read(collectionId: string): SavedProgress | null {
  try {
    const raw = localStorage.getItem(key(collectionId));
    if (!raw) return null;
    const p = JSON.parse(raw) as SavedProgress;
    return p && p.v === 1 && p.answers && typeof p.answers === 'object' ? p : null;
  } catch {
    return null;
  }
}

/** Сохранить текущую попытку сборника (state.answers по номерам → по id вопросов). */
export function saveCollectionProgress(): void {
  const colId = state.activeCollectionId;
  if (state.testMode !== 'collection' || !colId) return;
  const questions = getActiveTestQuestions();
  const answers: Record<string, number> = {};
  questions.forEach((q, i) => {
    const a = state.answers[i];
    if (a !== null && a !== undefined) answers[q.id] = a;
  });
  if (Object.keys(answers).length === 0) {
    clearCollectionProgress(colId);
    return;
  }
  const optionOrder: Record<string, number[]> = {};
  questions.forEach((q) => {
    if (state.questionOptionOrder[q.id]) optionOrder[q.id] = state.questionOptionOrder[q.id];
  });
  const data: SavedProgress = {
    v: 1,
    answers,
    optionOrder,
    currentQid: questions[state.currentQuestionIndex]?.id || '',
    order: state.questionOrder.slice(),
    savedAt: Date.now(),
  };
  try {
    localStorage.setItem(key(colId), JSON.stringify(data));
  } catch {
    /* хранилище переполнено или запрещено — просто не сохраняем */
  }
}

/** Есть ли сохранённая попытка (вопросы сборника уже должны быть загружены). */
export function getCollectionProgress(collectionId: string): ProgressSummary | null {
  const p = read(collectionId);
  if (!p) return null;
  const questions = getQuestionsByCollection(collectionId);
  const answered = questions.filter((q) => q.id in p.answers).length;
  if (answered === 0) return null;
  return { answered, total: questions.length, savedAt: p.savedAt };
}

/** Перенести сохранённую попытку в state (ответы, порядок вариантов, текущий вопрос). */
export function restoreCollectionProgress(collectionId: string): boolean {
  const p = read(collectionId);
  if (!p) return false;
  // Порядок вопросов — тот же, что был, когда студент вышел.
  if (Array.isArray(p.order) && p.order.length) state.questionOrder = p.order.filter((id) => typeof id === 'string');
  const questions = getActiveTestQuestions();
  state.answers = {};
  questions.forEach((q, i) => {
    if (q.id in p.answers) state.answers[i] = p.answers[q.id];
    const order = p.optionOrder?.[q.id];
    // порядок вариантов берём сохранённый, если число вариантов не изменилось
    if (Array.isArray(order) && order.length === (state.questionOptionOrder[q.id] || []).length) {
      state.questionOptionOrder[q.id] = order;
    }
  });
  const idx = questions.findIndex((q) => q.id === p.currentQid);
  state.currentQuestionIndex = idx >= 0 ? idx : 0;
  return true;
}

// Страница ушла в фон или закрывается, пока идёт сборник (переключили приложение на телефоне,
// закрыли вкладку, обновили страницу): сохраняем молча — браузер может выгрузить страницу,
// и без этого ответы пропали бы. При следующем открытии сборника спросим «Продолжить / Начать заново».
function autosave(): void {
  if (state.currentScreen === 'test' && state.testMode === 'collection') saveCollectionProgress();
}

export function initProgressAutosave(): void {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') autosave();
  });
  window.addEventListener('pagehide', autosave);
}

export function clearCollectionProgress(collectionId: string | null | undefined): void {
  if (!collectionId) return;
  try {
    localStorage.removeItem(key(collectionId));
  } catch {
    /* ignore */
  }
}

/** Есть ли сохранённые ответы (не требует загруженных вопросов — для карточек и профиля). */
export function hasCollectionProgress(collectionId: string): boolean {
  const p = read(collectionId);
  return Boolean(p && Object.keys(p.answers).length > 0);
}
