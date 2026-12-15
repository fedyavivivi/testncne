// «Повторить мои ошибки»: тест из вопросов, на которые пользователь ответил неверно (пропущенные не считаются).
// «Мои закладки»: тот же механизм, только вопросы — отмеченные пользователем (state.listSource = 'bookmarks').
// Список ошибок — в профиле (state.currentUser.mistakes, см. src/shared/mistakes.ts): показать кнопку ничего не стоит.
// При запуске вопросы, уже загруженные в этом сеансе, берём из памяти, остальные читаем по одному
// (не больше MISTAKES_TEST_SIZE чтений — как открыть один сборник).
import { state } from '../../app/store.js';
import { navigateTo } from '../../app/router.js';
import { fetchQuestionsByIds } from '../../app/backend.js';
import { saveMistakesOutcome, errorText } from '../../app/session.js';
import { shuffleQuestionOrder } from '../../shared/examRules.js';
import { accessibleMistakes, MISTAKES_TEST_SIZE } from '../../shared/mistakes.js';
import { qt, x } from '../../shared/i18n/index.js';
import { escapeHtml } from '../../shared/utils/escape.js';
import type { Question } from '../../app/store.js';
import { track } from '../../app/track.js';

/** Сборники, вопросы которых пользователь может открыть сейчас (в каталоге и не закрыты подпиской). */
function openCollectionIds(): Set<string> {
  return new Set(state.collections.filter((c) => !c.locked).map((c) => c.id));
}

/** Ошибки, которые можно повторить сейчас, в порядке очереди (первые MISTAKES_TEST_SIZE попадут в тест). */
export function availableMistakes(): string[] {
  if (!state.isAuthenticated) return [];
  return accessibleMistakes(state.currentUser?.mistakes || [], openCollectionIds());
}

/** Закладки, которые можно открыть сейчас (сборник в каталоге и не закрыт подпиской), по порядку. */
export function availableBookmarks(): string[] {
  if (!state.isAuthenticated) return [];
  return accessibleMistakes(state.currentUser?.bookmarks || [], openCollectionIds());
}

/** Кнопка «Пройти закладки (N)». Пусто, если закладок нет. */
export function bookmarksButton(noticeId: string, primary = false): string {
  const n = availableBookmarks().length;
  if (!n) return '';
  return `<button type="button" data-action="repeat-bookmarks" data-notice="${noticeId}" class="${primary ? 'btn-primary-classic' : 'btn-classic'}">${escapeHtml(x('bookmarksRepeat'))} (${n})</button>`;
}

/** Кнопка «Повторить мои ошибки (N)» и место для сообщения под ней (noticeId). Пусто, если ошибок нет. */
export function mistakesButton(noticeId: string, primary = false): string {
  const n = availableMistakes().length;
  if (!n) return '';
  return `<button type="button" data-action="repeat-mistakes" data-notice="${noticeId}" class="${primary ? 'btn-primary-classic' : 'btn-classic'}">${escapeHtml(x('mistakesRepeat'))} (${n})</button>`;
}

function showNotice(noticeId: string | undefined, text: string): void {
  const el = noticeId ? document.getElementById(noticeId) : null;
  if (!el) return;
  el.textContent = text;
  el.classList.toggle('hidden', !text);
}

let starting = false;

/** Собрать тест из закладок и открыть его. */
export function startBookmarksTest(noticeId?: string): Promise<void> {
  return startListTest('bookmarks', noticeId);
}

/** Собрать тест из ошибок и открыть его. */
export function startMistakesTest(noticeId?: string): Promise<void> {
  return startListTest('mistakes', noticeId);
}

async function startListTest(source: 'mistakes' | 'bookmarks', noticeId?: string): Promise<void> {
  if (starting) return;
  if (!state.isAuthenticated) {
    state.authMode = 'login';
    void navigateTo('auth');
    return;
  }
  const ids = (source === 'bookmarks' ? availableBookmarks() : availableMistakes()).slice(0, MISTAKES_TEST_SIZE);
  const noneKey = source === 'bookmarks' ? 'bookmarksNoneYet' : 'mistakesNoneYet';
  if (!ids.length) {
    showNotice(noticeId, x(noneKey));
    return;
  }
  starting = true;
  showNotice(noticeId, x('mistakesLoading'));
  try {
    // Уже загруженные вопросы (открытые сборники, прошлый тест из ошибок) — без чтений Firestore.
    const known = new Map<string, Question>();
    for (const q of [...state.questions, ...state.miniQuestions, ...state.examQuestions, ...state.mistakesQuestions]) known.set(q.id, q);
    const toFetch = ids.filter((id) => !known.has(id));
    let missing: string[] = [];
    if (toFetch.length) {
      const res = await fetchQuestionsByIds(toFetch);
      res.questions.forEach((q) => known.set(q.id, q));
      missing = res.missing;
    }
    // Удалённые админом вопросы убираем из списка ошибок / закладок (одна запись в профиль).
    if (missing.length) {
      if (source === 'bookmarks') void import('../../app/marks.js').then((m) => m.dropBookmarks(missing));
      else saveMistakesOutcome({ wrong: [], right: [] }, missing);
    }
    const list = ids.map((id) => known.get(id)).filter((q): q is Question => Boolean(q));
    if (!list.length) {
      showNotice(noticeId, x(noneKey));
      return;
    }
    showNotice(noticeId, '');
    beginTest(list, source);
  } catch (e) {
    showNotice(noticeId, errorText(e));
  } finally {
    starting = false;
  }
}

/** Открыть тест из готового списка вопросов (ошибки, закладки, свой тест). */
export function beginTest(list: Question[], source: typeof state.listSource): void {
  if (state.examTimerId) {
    clearInterval(state.examTimerId);
    state.examTimerId = null;
  }
  state.testMode = 'mistakes';
  state.listSource = source;
  state.mistakesQuestions = list;
  state.activeCollectionId = null;
  state.activeExamBundleId = null;
  state.examEndsAt = null;
  state.currentQuestionIndex = 0;
  state.answers = {};
  state.attemptStartedAt = Date.now();
  state.showMistakes = false;
  state.reviewAnsweredOnly = false;
  state.questionOptionOrder = {};
  list.forEach((q) => {
    const arr = qt(q).options.map((_, i) => i);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    state.questionOptionOrder[q.id] = arr;
  });
  shuffleQuestionOrder();
  track('test_start', { mode: source, target_id: source, resumed: false });
  void navigateTo('test');
}
