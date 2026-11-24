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

/**
 * Сводка сохранённой попытки без загрузки вопросов сборника — для блока «Продолжить подготовку» на главной.
 * total — число вопросов из каталога (questionCount), ответы считаются по сохранённым.
 */
export function savedProgressSummary(collectionId: string, total: number): ProgressSummary | null {
  const p = read(collectionId);
  if (!p) return null;
  const answered = Object.keys(p.answers).length;
  if (answered === 0) return null;
  return { answered, total: Math.max(total, answered), savedAt: p.savedAt };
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
  if (state.currentScreen !== 'test') return;
  if (state.testMode === 'collection') saveCollectionProgress();
  else if (state.testMode === 'exam') saveExamProgress();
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

// ---------- симулятор НЦНЭ ----------
// Незаконченный симулятор хранится так же в localStorage — один на аккаунт (или гостя).
// Таймер не останавливается: сохраняем время старта и окончания, после перезагрузки осталось
// ровно endsAt − сейчас. Если время вышло, пока вкладка была закрыта, — сразу показываем результат.
// Сохраняем при каждом ответе и переходе между вопросами, а также когда страница уходит в фон.

export interface SavedExam {
  v: 1;
  bundleId: string;
  answers: Record<string, number>; // id вопроса → индекс выбранного варианта
  optionOrder: Record<string, number[]>; // id вопроса → порядок вариантов на экране
  order: string[]; // порядок вопросов на экране (id)
  currentQid: string;
  startedAt: number;
  endsAt: number;
  savedAt: number;
}

const EXAM_KEY_PREFIX = 'medaccred_exam_';

function examKey(): string {
  const owner = state.isAuthenticated && state.currentUser?.id ? state.currentUser.id : 'guest';
  return `${EXAM_KEY_PREFIX}${owner}`;
}

/** Сохранённый незаконченный симулятор текущего аккаунта (или null). */
export function readExamProgress(): SavedExam | null {
  try {
    const raw = localStorage.getItem(examKey());
    if (!raw) return null;
    const p = JSON.parse(raw) as SavedExam;
    const ok =
      p && p.v === 1 && typeof p.bundleId === 'string' && p.bundleId &&
      p.answers && typeof p.answers === 'object' &&
      typeof p.startedAt === 'number' && typeof p.endsAt === 'number' && Number.isFinite(p.endsAt);
    return ok ? p : null;
  } catch {
    return null;
  }
}

/** Сколько миллисекунд осталось у сохранённого симулятора (0 — время вышло). */
export function examTimeLeft(p: Pick<SavedExam, 'endsAt'>, now = Date.now()): number {
  return Math.max(0, p.endsAt - now);
}

/** Сколько вопросов отвечено в сохранённом симуляторе. */
export function examAnsweredCount(p: Pick<SavedExam, 'answers'>): number {
  return Object.keys(p.answers).length;
}

/** Сохранить идущий симулятор (state → localStorage). */
export function saveExamProgress(): void {
  const bundleId = state.activeExamBundleId;
  if (state.testMode !== 'exam' || !bundleId || !state.examEndsAt) return;
  const questions = getActiveTestQuestions();
  const answers: Record<string, number> = {};
  const optionOrder: Record<string, number[]> = {};
  questions.forEach((q, i) => {
    const a = state.answers[i];
    if (a !== null && a !== undefined) answers[q.id] = a;
    if (state.questionOptionOrder[q.id]) optionOrder[q.id] = state.questionOptionOrder[q.id];
  });
  const data: SavedExam = {
    v: 1,
    bundleId,
    answers,
    optionOrder,
    order: questions.map((q) => q.id),
    currentQid: questions[state.currentQuestionIndex]?.id || '',
    startedAt: state.attemptStartedAt,
    endsAt: state.examEndsAt,
    savedAt: Date.now(),
  };
  try {
    localStorage.setItem(examKey(), JSON.stringify(data));
  } catch {
    /* хранилище переполнено или запрещено — просто не сохраняем */
  }
}

/**
 * Перенести сохранённый симулятор в state. Вопросы симулятора уже должны быть загружены,
 * а state подготовлен как для нового запуска этого симулятора (testMode, activeExamBundleId, перемешанные варианты).
 * Вопросы, которых нет в сохранении (админ добавил), остаются в конце со своим новым порядком вариантов.
 */
export function restoreExamProgress(p: SavedExam): void {
  if (Array.isArray(p.order) && p.order.length) state.questionOrder = p.order.filter((id) => typeof id === 'string');
  const questions = getActiveTestQuestions();
  state.answers = {};
  questions.forEach((q, i) => {
    const a = p.answers[q.id];
    const order = p.optionOrder?.[q.id];
    if (Array.isArray(order) && order.length === (state.questionOptionOrder[q.id] || []).length) {
      state.questionOptionOrder[q.id] = order;
    }
    // ответ берём, только если такой вариант у вопроса ещё есть
    if (typeof a === 'number' && a >= 0 && a < (state.questionOptionOrder[q.id] || []).length) state.answers[i] = a;
  });
  const idx = questions.findIndex((q) => q.id === p.currentQid);
  state.currentQuestionIndex = idx >= 0 ? idx : 0;
  state.attemptStartedAt = p.startedAt;
  state.examEndsAt = p.endsAt;
}

export function clearExamProgress(): void {
  try {
    localStorage.removeItem(examKey());
  } catch {
    /* ignore */
  }
}
