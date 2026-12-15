// Порция 3. Результат: счёт, разбор ошибок.
// 1:1 из монолита, только onclick -> data-action.
import { state } from '../../app/store.js';
import { saveAttempt, saveMistakesOutcome, type AnswerOutcome } from '../../app/session.js';
import { mistakesButton } from '../mistakes/index.js';
import { clearExamProgress } from '../../app/progress.js';
import { navigateTo, stopExamTimer } from '../../app/router.js';
import { currentAttemptKey, testHome } from '../../app/routes.js';
import { customTargetId, hasSubject } from '../../shared/subjectSets.js';
import { applyLocale } from '../../components/layout/shell.js';
import { t, tf, x, qt } from '../../shared/i18n/index.js';
import { escapeHtml, escapeAttr } from '../../shared/utils/escape.js';
import { getActiveTestQuestions } from '../../shared/examRules.js';
import { EXAM_DURATION_MINUTES } from '../../app/store.js';
import { passScore, isPassed, PASS_RATIO } from '../../shared/config.js';
import { isSafeImageUrl } from '../../shared/utils/validation.js';
import { track } from '../../app/track.js';
import { resultOffer } from '../profile/reminders.js';

// После завершения теста ниже показаны все вопросы без верного ответа (неверные и пропущенные).
// Кнопка «Разбор ошибок» оставляет только те, на которые пользователь ответил неверно, и прокручивает к ним.
export function toggleMistakesReview(): void {
  state.showMistakes = true;
  state.reviewAnsweredOnly = true;
  renderResultScreen();
  document.getElementById('mistakesReviewContainer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Вернуть полный список — вместе с пропущенными вопросами.
export function showFullReview(): void {
  state.reviewAnsweredOnly = false;
  renderResultScreen();
}

function updateMistakesButton(count: number): void {
  const btn = document.getElementById('toggleMistakesBtn');
  if (btn) btn.textContent = count > 0 ? `${t('mistakes')} (${count})` : t('mistakes');
}

const isNoAnswer = (a: number | null | undefined): boolean => a === null || a === undefined;

export function renderResultScreen(): void {
  applyLocale();
  stopExamTimer();
  if (state.testMode === 'exam' && !state.activeExamBundleId) {
    void navigateTo('exam', false);
    return;
  }
  if (state.testMode === 'collection' && (!state.activeCollectionId || state.miniQuestions.length === 0)) {
    void navigateTo('collections', false);
    return;
  }
  const collectionQuestions = getActiveTestQuestions();
  if (collectionQuestions.length === 0) {
    void navigateTo(testHome(), false);
    return;
  }
  const isExam = state.testMode === 'exam';
  // симулятор завершён (досрочно, по таймеру или после перезагрузки) — продолжать больше нечего
  if (isExam) clearExamProgress();
  // Свой тест по предметам: результат идёт в попытки, как у сборника
  const isCustom = state.testMode === 'mistakes' && state.listSource === 'custom';
  const isMistakes = state.testMode === 'mistakes' && !isCustom;
  // Тест из закладок идёт тем же путём, что «Повторить мои ошибки», но без очереди ошибок.
  const isBookmarks = isMistakes && state.listSource === 'bookmarks';
  const subEl = document.getElementById('resultSubtext');
  if (subEl) {
    subEl.textContent = isExam
      ? tf('resultExamSub', { n: collectionQuestions.length, min: EXAM_DURATION_MINUTES })
      : isCustom ? x('miniCustomResultSub') : isBookmarks ? x('bookmarksResultSub') : isMistakes ? x('mistakesResultSub') : t('resultCollectionSub');
  }
  const retryBtn = document.getElementById('resultRetryBtn');
  if (retryBtn) retryBtn.textContent = isExam ? t('resultRetryExam') : isCustom ? x('miniCustomRetry') : isBookmarks ? x('bookmarksRetry') : isMistakes ? x('mistakesRetry') : t('retry');
  const total = collectionQuestions.length;
  let correctCount = 0;
  collectionQuestions.forEach((q, idx) => {
    if (state.answers[idx] === q.correct) correctCount += 1;
  });
  // Сохраняем результат на сервере один раз за прохождение (при смене языка экран перерисовывается).
  const attemptKey = currentAttemptKey();
  if (state.savedAttemptKey !== attemptKey) {
    state.savedAttemptKey = attemptKey;
    // итог теста для аналитики: только вид, процент и порог (без ответов и личных данных)
    track('test_finish', {
      mode: isCustom ? 'custom' : state.testMode,
      score_pct: total ? Math.round((correctCount / total) * 100) : 0,
      passed: isPassed(correctCount, total),
    });
    // Список ошибок: верные — из списка. Обычный тест: неверные — в начало списка, пропущенные не трогаем.
    // Тест по ошибкам — очередь: неверные и пропущенные уходят в конец, следующий тест берёт следующие 50.
    const outcome: AnswerOutcome = { wrong: [], right: [], toBack: [] };
    collectionQuestions.forEach((q, idx) => {
      const a = state.answers[idx];
      if (a === q.correct) outcome.right.push(q.id);
      else if (isMistakes && !isBookmarks) outcome.toBack?.push(q.id);
      else if (!isNoAnswer(a)) outcome.wrong.push(q.id);
    });
    // Тест из ошибок — не сборник: в попытки (и статистику сборников) не пишем, только список ошибок.
    if (isMistakes) saveMistakesOutcome(outcome);
    else if (isCustom) {
      // Один id на все свои тесты: в рейтинг группы за неделю идёт только первый, иначе очки можно набивать короткими тестами
      const base = state.collections.find((c) => hasSubject(c) && !c.isFree) ?? state.collections.find(hasSubject);
      if (base) saveAttempt('collection', customTargetId(base.id), correctCount, total, outcome);
    } else saveAttempt(isExam ? 'exam' : 'collection', (isExam ? state.activeExamBundleId : state.activeCollectionId) || '', correctCount, total, outcome);
  }
  // «Повторить мои ошибки (N)» рядом с «Пройти ещё раз» (в самом тесте из ошибок эту роль играет «Пройти ещё раз»).
  const repeatWrap = document.getElementById('resultMistakesBtnWrap');
  if (repeatWrap) repeatWrap.innerHTML = isMistakes ? '' : mistakesButton('resultMistakesNotice');
  const notice = document.getElementById('resultMistakesNotice');
  if (notice) notice.classList.add('hidden');
  const remindEl = document.getElementById('resultRemind');
  if (remindEl) remindEl.innerHTML = resultOffer();
  const scoreEl = document.getElementById('resultScoreHeading');
  if (scoreEl) scoreEl.textContent = `${t('correctly')} ${correctCount} ${t('of')} ${total}`;
  // Порог как на НЦНЭ (75 из 150 = 50 %; в Мини-НЦНЭ 10 из 20) — для симулятора и Мини-НЦНЭ одинаково
  const verdictEl = document.getElementById('resultVerdict');
  if (verdictEl) {
    const ok = isPassed(correctCount, total);
    verdictEl.className = isMistakes ? 'hidden' : `pf-verdict ${ok ? 'pf-verdict-ok' : 'pf-verdict-low'} inline-block`;
    verdictEl.textContent = ok
      ? x('resultPassed').replace('{pass}', String(passScore(total))).replace('{n}', String(total)).replace('{p}', String(Math.round(PASS_RATIO * 100)))
      : x('resultBelow').replace('{short}', String(passScore(total) - correctCount)).replace('{pass}', String(passScore(total))).replace('{n}', String(total));
  }
  // При досрочном завершении показываем, сколько вопросов осталось без ответа.
  const unanswered = collectionQuestions.filter((_, idx) => state.answers[idx] === null || state.answers[idx] === undefined).length;
  if (subEl && unanswered > 0) subEl.textContent += ` ${tf('resultUnanswered', { n: unanswered })}`;

  const reviewContainer = document.getElementById('mistakesReviewContainer');
  if (!reviewContainer) return;
  const allWrong = collectionQuestions
    .map((q, idx) => ({ q, idx, userAns: state.answers[idx] }))
    .filter((item) => item.userAns !== item.q.correct);
  const answeredWrong = allWrong.filter((item) => !isNoAnswer(item.userAns));
  const skipped = allWrong.length - answeredWrong.length;
  const mistakes = state.reviewAnsweredOnly ? answeredWrong : allWrong;

  // В режиме «Разбор ошибок» — заголовок и возврат к полному списку, если есть пропущенные
  const head = state.reviewAnsweredOnly
    ? `<div class="flex flex-wrap items-center justify-between gap-2 px-1 text-sm">
        <span class="font-bold text-[color:var(--text-primary)]">${escapeHtml(tf('reviewAnsweredHead', { n: answeredWrong.length }))}</span>
        ${skipped > 0 ? `<button type="button" data-action="review-show-all" class="btn-classic text-xs">${escapeHtml(tf('reviewShowAll', { n: skipped }))}</button>` : ''}
      </div>`
    : '';

  if (mistakes.length === 0) {
    reviewContainer.innerHTML = head + `<div class="classic-box text-center text-sm text-emerald-700 dark:text-emerald-300 font-bold">✓ ${escapeHtml(state.reviewAnsweredOnly && skipped > 0 ? tf('reviewNoWrongAnswered', { n: skipped }) : x('mistakesNone'))}</div>`;
  } else {
    const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
    reviewContainer.innerHTML = head + mistakes
      .map(({ q, idx, userAns }) => {
        const localized = qt(q);
        // порядок вариантов — тот же, что был на экране теста
        const order = state.questionOptionOrder[q.id] || localized.options.map((_, i) => i);
        const opts = order
          .map((optIdx, dispIdx) => {
            const isRight = optIdx === q.correct;
            const isUser = optIdx === userAns;
            const cls = isRight
              ? 'border-emerald-700 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200 font-bold'
              : isUser
                ? 'border-red-600 bg-red-50 dark:bg-red-950/30 text-red-900 dark:text-red-200 font-bold'
                : 'border-[color:var(--sub-border)] bg-[color:var(--panel-alt)] text-[color:var(--text-primary)]';
            const tag = isRight ? `✓ ${t('correctAnswer')}` : isUser ? `✗ ${t('yourAnswer')}` : '';
            return `<div class="p-2.5 border rounded-lg flex items-start gap-2.5 ${cls}">
              <span class="font-bold shrink-0">${letters[dispIdx] || dispIdx + 1}.</span>
              <span class="flex-1 leading-snug">${escapeHtml(localized.options[optIdx] ?? '')}</span>
              ${tag ? `<span class="shrink-0 text-[11px] uppercase tracking-wide">${escapeHtml(tag)}</span>` : ''}
            </div>`;
          })
          .join('');
        const noAnswer = userAns === null || userAns === undefined;
        return `<div class="classic-box space-y-3 text-sm">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-bold text-red-700 dark:text-red-400">${t('question')} №${idx + 1}</span>
            ${noAnswer ? `<span class="text-[12px] font-bold text-amber-700 dark:text-amber-300">${escapeHtml(t('noAnswerChosen'))}</span>` : ''}
          </div>
          <p class="font-bold text-[color:var(--text-primary)] whitespace-pre-line">${escapeHtml(localized.text)}</p>
          ${q.image && isSafeImageUrl(q.image) ? `<img src="${escapeAttr(q.image)}" alt="${escapeAttr(`${t('question')} №${idx + 1}`)}" class="max-h-56 max-w-full rounded-lg border border-[color:var(--panel-border)]" />` : ''}
          <div class="space-y-1.5">${opts}</div>
          ${localized.explanation ? `<p class="text-[13px] text-[color:var(--text-muted)] pt-1 leading-relaxed">${escapeHtml(localized.explanation)}</p>` : ''}
          <button type="button" data-action="report-question" data-qid="${escapeAttr(String(q.id))}" class="report-link"><svg class="report-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/></svg><span>${escapeHtml(x('reportBtn'))}</span></button>
        </div>`;
      })
      .join('');
  }
  reviewContainer.classList.toggle('hidden', !state.showMistakes);
  updateMistakesButton(answeredWrong.length);
}
