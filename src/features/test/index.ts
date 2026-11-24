// Порция 3. Тест: рендер вопроса, выбор ответа, навигация, финиш, рестарт.
// 1:1 из монолита, только onclick/setAttribute('onclick') -> data-action.
import { state, type ScreenId } from '../../app/store.js';
import { navigateTo } from '../../app/router.js';
import { t, tf, x, qt } from '../../shared/i18n/index.js';
import { escapeHtml } from '../../shared/utils/escape.js';
import { isSafeImageUrl } from '../../shared/utils/validation.js';
import { getActiveTestQuestions, shuffleQuestionOrder } from '../../shared/examRules.js';
import { EXAM_DURATION_MINUTES } from '../../app/store.js';
import { updateExamTimer } from '../exam/index.js';
import { askConfirm, askChoice } from '../../components/layout/shell.js';
import { saveCollectionProgress, clearCollectionProgress, saveExamProgress } from '../../app/progress.js';
import { isBookmarked, noteFor, editNote, flushNotes, toggleBookmarkFor } from '../../app/marks.js';

export function selectAnswer(optIdx: number): void {
  state.answers[state.currentQuestionIndex] = optIdx;
  renderTestScreen();
}

/** Клавиатура: выбрать вариант по его месту на экране (0 = A / «1»). Варианта с таким номером нет — ничего. */
export function selectAnswerAt(pos: number): void {
  const question = getActiveTestQuestions()[state.currentQuestionIndex];
  if (!question) return;
  const order = state.questionOptionOrder[question.id] || qt(question).options.map((_, i) => i);
  const optIdx = order[pos];
  if (optIdx === undefined) return;
  selectAnswer(optIdx);
}

/** Клавиатура ← →: соседний вопрос. На краях стоим на месте (тест стрелкой не завершается). */
export function stepQuestion(delta: -1 | 1): void {
  const next = state.currentQuestionIndex + delta;
  if (next < 0 || next >= getActiveTestQuestions().length) return;
  jumpToQuestion(next);
}

export function jumpToQuestion(questionIdx: number): void {
  state.currentQuestionIndex = questionIdx;
  renderTestScreen();
  scrollQuestionIntoView();
}

export function handlePrevQuestion(): void {
  if (state.currentQuestionIndex > 0) {
    state.currentQuestionIndex -= 1;
    renderTestScreen();
    scrollQuestionIntoView();
  }
}

// «Далее» работает всегда, как и номера вопросов сверху: вопрос можно пропустить и вернуться к нему позже
// (на НЦНЭ так же). Без ответа нельзя только тихо закончить тест — на последнем вопросе спрашиваем.
export async function handleNextQuestion(): Promise<void> {
  const collectionQuestions = getActiveTestQuestions();
  if (state.currentQuestionIndex < collectionQuestions.length - 1) {
    state.currentQuestionIndex += 1;
    renderTestScreen();
    scrollQuestionIntoView();
    return;
  }
  const missing = collectionQuestions.filter((_, i) => state.answers[i] === null || state.answers[i] === undefined).length;
  if (missing > 0) {
    const ok = await confirmFinish(tf('finishWithUnanswered', { n: missing }));
    if (!ok) {
      state.currentQuestionIndex = collectionQuestions.findIndex((_, i) => state.answers[i] === null || state.answers[i] === undefined);
      renderTestScreen();
      scrollQuestionIntoView();
      const w = document.getElementById('testUnansweredWarning');
      if (w) w.classList.remove('hidden');
      return;
    }
  }
  finishAttempt();
}

// Досрочное завершение сборника в любой момент: предупреждаем, сколько вопросов без ответа.
export async function handleFinishEarly(): Promise<void> {
  const collectionQuestions = getActiveTestQuestions();
  const total = collectionQuestions.length;
  const missing = collectionQuestions.filter((_, i) => state.answers[i] === null || state.answers[i] === undefined).length;
  const message = missing > 0 ? tf('finishEarlyConfirm', { n: missing, total }) : t('finishAllConfirm');
  if (!(await confirmFinish(message))) return;
  if (state.currentScreen !== 'test') return; // пока окно было открыто, человек мог уйти с теста
  finishAttempt();
}

// Окно «Завершить / Отмена» на самой странице (window.confirm во встроенных браузерах может не показаться).
function confirmFinish(body: string): Promise<boolean> {
  return askConfirm({ title: t('confirmFinishTitle'), body, okLabel: t('finishEarlyBtn'), cancelLabel: t('confirmCancel') });
}

// После завершения сразу открываем разбор ошибок.
function finishAttempt(): void {
  // Попытка завершена — сохранённый прогресс сборника больше не нужен.
  if (state.testMode === 'collection') clearCollectionProgress(state.activeCollectionId);
  state.showMistakes = true;
  state.reviewAnsweredOnly = false;
  void navigateTo('result');
}

// На телефоне после перехода текст вопроса может оказаться выше экрана — прокручиваем к нему.
function scrollQuestionIntoView(): void {
  const el = document.getElementById('testQuestionText');
  if (!el || typeof el.getBoundingClientRect !== 'function') return;
  const top = el.getBoundingClientRect().top;
  if (top < 0 || top > window.innerHeight * 0.6) {
    window.scrollTo({ top: Math.max(0, window.scrollY + top - 12), behavior: 'smooth' });
  }
}

// Выход из теста: кнопка «Выйти», а также переход по меню сверху, логотипу, «Войти» —
// раньше меню уводило с теста молча, и ответы пропадали.
// target — куда идти после выхода из сборника (у симулятора выход = завершение, идём на результат).
export async function handleExitTest(target?: ScreenId): Promise<void> {
  if (state.testMode === 'exam') {
    if ((await confirmFinish(t('examExitConfirm'))) && state.currentScreen === 'test') {
      void navigateTo('result', false);
    }
    return;
  }
  // «Повторить мои ошибки»: сохранять на потом нечего (набор вопросов каждый раз новый) — просто спрашиваем.
  if (state.testMode === 'mistakes') {
    const answered = getActiveTestQuestions().filter((_, i) => state.answers[i] !== null && state.answers[i] !== undefined).length;
    if (answered > 0) {
      const ok = await askConfirm({ title: t('exitSaveTitle'), body: x(state.listSource === 'bookmarks' ? 'bookmarksExitConfirm' : 'mistakesExitConfirm'), okLabel: x('testExit'), cancelLabel: t('exitSaveStay') });
      if (!ok || state.currentScreen !== 'test') return;
    }
    void navigateTo(target ?? 'profile');
    return;
  }
  target = target ?? 'collections';
  // Сборник: если ответы уже есть — спрашиваем, сохранить ли их, чтобы продолжить позже.
  const questions = getActiveTestQuestions();
  const answered = questions.filter((_, i) => state.answers[i] !== null && state.answers[i] !== undefined).length;
  if (answered > 0) {
    const choice = await askChoice({
      title: t('exitSaveTitle'),
      body: tf('exitSaveBody', { n: answered, total: questions.length }),
      okLabel: t('exitSaveYes'),
      altLabel: t('exitSaveNo'),
      cancelLabel: t('exitSaveStay'),
    });
    if (choice === 'cancel' || state.currentScreen !== 'test') return;
    if (choice === 'ok') saveCollectionProgress();
    else clearCollectionProgress(state.activeCollectionId);
  }
  void navigateTo(target);
}

export function restartTest(): void {
  // «Повторить мои ошибки» ещё раз — заново собираем тест из обновлённого списка ошибок.
  if (state.testMode === 'mistakes') {
    const bookmarks = state.listSource === 'bookmarks';
    void import('../mistakes/index.js').then((m) => (bookmarks ? m.startBookmarksTest('resultMistakesNotice') : m.startMistakesTest('resultMistakesNotice')));
    return;
  }
  // «Пройти ещё раз» — новая попытка, старый сохранённый прогресс больше не нужен.
  if (state.testMode === 'collection') clearCollectionProgress(state.activeCollectionId);
  state.currentQuestionIndex = 0;
  state.answers = {};
  state.attemptStartedAt = Date.now();
  state.showMistakes = false;
  if (state.testMode === 'exam') state.examEndsAt = Date.now() + EXAM_DURATION_MINUTES * 60 * 1000;
  shuffleQuestionOrder();
  const qList = getActiveTestQuestions();
  state.questionOptionOrder = {};
  qList.forEach((q) => {
    const arr = qt(q).options.map((_, i) => i);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    state.questionOptionOrder[q.id] = arr;
  });
  void navigateTo('test');
}

export function renderTestScreen(): void {
  if (state.testMode === 'exam' && !state.activeExamBundleId) {
    void navigateTo('exam', false);
    return;
  }
  if (state.testMode === 'collection' && state.activeCollectionId === null) {
    void navigateTo('collections', false);
    return;
  }
  const collectionQuestions = getActiveTestQuestions();
  const total = collectionQuestions.length;
  if (total === 0) {
    void navigateTo(state.testMode === 'exam' ? 'exam' : state.testMode === 'mistakes' ? 'profile' : 'collections', false);
    return;
  }
  // Таймер экзамена: старт / продолжение, показать полоску.
  if (state.testMode === 'exam') {
    if (!state.examEndsAt) state.examEndsAt = Date.now() + EXAM_DURATION_MINUTES * 60 * 1000;
    updateExamTimer();
    if (!state.examTimerId) state.examTimerId = setInterval(updateExamTimer, 1000);
    // экран перерисовывается при каждом ответе и переходе — сохраняем симулятор (переживёт перезагрузку)
    if (state.examEndsAt > Date.now()) saveExamProgress();
  } else {
    const bar = document.getElementById('examTimerBar');
    if (bar) bar.classList.add('hidden');
  }
  if (state.currentQuestionIndex >= total) {
    state.currentQuestionIndex = 0;
  }
  const idx = state.currentQuestionIndex;
  const question = collectionQuestions[idx];
  const localized = qt(question);
  const selectedOption = state.answers[idx];

  const progressEl = document.getElementById('testProgressText');
  if (progressEl) progressEl.textContent = `${t('question')} ${idx + 1} ${t('of')} ${total}`;

  const ansBadge = document.getElementById('answerStatusBadge');
  if (ansBadge) {
    if (selectedOption !== null && selectedOption !== undefined) {
      ansBadge.className = 'px-2 py-0.5 border border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-[11.5px] font-bold';
      ansBadge.textContent = t('answerSelected');
    } else {
      ansBadge.className = 'px-2 py-0.5 border border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 text-[11.5px] font-bold';
      ansBadge.textContent = t('answerNotSelected');
    }
  }

  const warnEl = document.getElementById('testUnansweredWarning');
  if (warnEl) warnEl.classList.add('hidden');
  const prevBtn = document.getElementById('testPrevBtn') as HTMLButtonElement | null;
  if (prevBtn) prevBtn.disabled = idx === 0;
  const exitBtn = document.getElementById('testExitBtn');
  if (exitBtn) exitBtn.textContent = x('testExit');
  const finishEarlyBtn = document.getElementById('testFinishEarlyBtn');
  if (finishEarlyBtn) {
    finishEarlyBtn.textContent = t('finishEarlyBtn');
    finishEarlyBtn.classList.toggle('hidden', state.testMode === 'exam');
  }
  const unansweredText = document.getElementById('testUnansweredText');
  if (unansweredText) unansweredText.textContent = t('unansweredWarning');
  // Подсказка о клавишах (видна только на компьютере с мышью — см. .test-keys-hint в base.css).
  const keysHint = document.getElementById('testKeysHint');
  if (keysHint) {
    const k = (s: string) => `<kbd>${s}</kbd>`;
    keysHint.innerHTML = [
      `${k('1')}–${k('5')} ${escapeHtml(x('kbOr'))} ${k('A')}–${k('E')} ${escapeHtml(x('kbAnswer'))}`,
      `${k('←')} ${k('→')} ${escapeHtml(x('kbNav'))}`,
      `${k('Enter')} ${escapeHtml(x('kbNext'))}`,
    ].map((s) => `<span>${s}</span>`).join('');
  }

  const grid = document.getElementById('questionNumberGrid');
  if (grid) {
    grid.innerHTML = collectionQuestions
      .map((_, i) => {
        const isCurrent = i === idx;
        const isAnswered = state.answers[i] !== null && state.answers[i] !== undefined;
        let btnClasses = 'h-7 text-[12.5px] font-bold border cursor-pointer ';
        if (isCurrent) {
          btnClasses += 'bg-[color:var(--brand)] text-white border-[color:var(--brand)]';
        } else if (isAnswered) {
          btnClasses += 'bg-emerald-100 dark:bg-emerald-950/60 border-emerald-700 text-emerald-900 dark:text-emerald-200';
        } else {
          btnClasses += 'bg-[color:var(--panel-alt)] border-[color:var(--panel-border)] text-[color:var(--text-primary)]';
        }
        return `<button type="button" data-action="jump-question" data-index="${i}" class="${btnClasses}">${i + 1}</button>`;
      })
      .join('');
  }

  const qText = document.getElementById('testQuestionText');
  if (qText) qText.textContent = `${idx + 1}. ${localized.text}`;
  // «Сообщить об ошибке в вопросе» — для текущего вопроса
  const reportBtn = document.getElementById('testReportBtn');
  if (reportBtn) reportBtn.dataset.qid = String(question.id);
  const reportText = document.getElementById('testReportText');
  if (reportText) reportText.textContent = x('reportBtn');
  renderMarks(String(question.id));

  const imgWrap = document.getElementById('testQuestionImageWrap');
  const imgEl = document.getElementById('testQuestionImage') as HTMLImageElement | null;
  const imageSrc = question.image || '';
  if (imgWrap && imgEl) {
    if (imageSrc && isSafeImageUrl(imageSrc)) {
      imgEl.onerror = () => imgWrap.classList.add('hidden');
      imgEl.src = imageSrc;
      imgEl.style.display = '';
      imgWrap.classList.remove('hidden');
    } else {
      imgEl.src = '';
      imgWrap.classList.add('hidden');
    }
  }

  const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
  const optionsContainer = document.getElementById('testOptionsContainer');
  if (optionsContainer) {
    const displayOrder = (state.questionOptionOrder && state.questionOptionOrder[question.id]) || localized.options.map((_, i) => i);
    optionsContainer.innerHTML = displayOrder
      .map((optIdx, dispIdx) => {
        const optText = localized.options[optIdx];
        const isSelected = selectedOption === optIdx;
        const rowStyle = isSelected
          ? 'bg-[color:var(--brand-soft)] border-[color:var(--brand)] text-[color:var(--text-primary)] font-bold'
          : 'bg-[color:var(--panel-alt)] border-[color:var(--sub-border)] text-[color:var(--text-primary)] hover:border-[color:var(--brand-border)]';
        return `<button type="button" data-action="select-answer" data-option="${optIdx}" class="w-full text-left p-2.5 border text-xs flex items-start gap-2.5 cursor-pointer ${rowStyle}">
          <span class="font-bold shrink-0">${letters[dispIdx] || dispIdx + 1}.</span>
          <span class="leading-snug">${escapeHtml(optText)}</span>
        </button>`;
      })
      .join('');
  }

  const warnEl2 = document.getElementById('testUnansweredWarning');
  if (warnEl2) warnEl2.classList.add('hidden');
  const nextBtn = document.getElementById('testNextBtn');
  if (nextBtn) nextBtn.textContent = idx === total - 1 ? t('finish') : t('next');
}

// ---------- закладка и заметка к текущему вопросу (только для вошедших) ----------
let marksQid = '';
let noteWired = false;

function renderMarks(qid: string): void {
  const logged = state.isAuthenticated;
  const btn = document.getElementById('testBookmarkBtn');
  const wrap = document.getElementById('testNoteWrap') as HTMLDetailsElement | null;
  btn?.classList.toggle('hidden', !logged);
  wrap?.classList.toggle('hidden', !logged);
  if (!logged) return;
  const on = isBookmarked(qid);
  if (btn) {
    btn.dataset.qid = qid;
    btn.setAttribute('aria-pressed', String(on));
  }
  const btnText = document.getElementById('testBookmarkText');
  if (btnText) btnText.textContent = x(on ? 'bookmarkOn' : 'bookmarkAdd');
  const summary = document.getElementById('testNoteSummary');
  if (summary) summary.textContent = x('noteTitle');
  const ta = document.getElementById('testNote') as HTMLTextAreaElement | null;
  // Новый вопрос — показать его заметку. Тот же вопрос (выбрали ответ) — не трогать то, что сейчас набирают.
  if (ta && marksQid !== qid) {
    flushNotes();
    ta.value = noteFor(qid);
    ta.dataset.qid = qid;
    ta.placeholder = x('notePlaceholder');
    if (wrap) wrap.open = Boolean(ta.value);
    const hint = document.getElementById('testNoteHint');
    if (hint) hint.textContent = x('noteHint');
  }
  wrap?.classList.toggle('has-note', Boolean(noteFor(qid)));
  marksQid = qid;
  wireNote();
}

function wireNote(): void {
  if (noteWired) return;
  const ta = document.getElementById('testNote') as HTMLTextAreaElement | null;
  if (!ta) return;
  noteWired = true;
  ta.addEventListener('input', () => {
    const ok = editNote(ta.dataset.qid || '', ta.value);
    const hint = document.getElementById('testNoteHint');
    if (hint) hint.textContent = x(ok ? 'noteHint' : 'noteFull');
    document.getElementById('testNoteWrap')?.classList.toggle('has-note', Boolean(ta.value.trim()));
  });
  ta.addEventListener('blur', flushNotes);
}

/** Кнопка «В закладки» / «В закладках». */
export function toggleBookmark(qid: string): void {
  if (!qid) return;
  toggleBookmarkFor(qid);
  renderMarks(qid);
}
