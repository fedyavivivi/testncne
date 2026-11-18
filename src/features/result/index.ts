// Порция 3. Результат: счёт, разбор ошибок.
// 1:1 из монолита, только onclick -> data-action.
import { state } from '../../app/store.js';
import { saveAttempt } from '../../app/session.js';
import { navigateTo, stopExamTimer } from '../../app/router.js';
import { applyLocale } from '../../components/layout/shell.js';
import { t, tf, qt } from '../../shared/i18n/index.js';
import { escapeHtml, escapeAttr } from '../../shared/utils/escape.js';
import { getActiveTestQuestions, getQuestionsByCollection } from '../../shared/examRules.js';
import { EXAM_DURATION_MINUTES } from '../../app/store.js';
import { isSafeImageUrl } from '../../shared/utils/validation.js';

export function toggleMistakesReview(): void {
  state.showMistakes = !state.showMistakes;
  const reviewContainer = document.getElementById('mistakesReviewContainer');
  if (reviewContainer) reviewContainer.classList.toggle('hidden', !state.showMistakes);
}

export function renderResultScreen(): void {
  applyLocale();
  stopExamTimer();
  if (state.testMode === 'exam' && !state.activeExamBundleId) {
    void navigateTo('exam', false);
    return;
  }
  if (state.testMode !== 'exam' && (!state.activeCollectionId || getQuestionsByCollection(state.activeCollectionId).length === 0)) {
    void navigateTo('collections', false);
    return;
  }
  const collectionQuestions = getActiveTestQuestions();
  if (collectionQuestions.length === 0) {
    void navigateTo(state.testMode === 'exam' ? 'exam' : 'collections', false);
    return;
  }
  const isExam = state.testMode === 'exam';
  const subEl = document.getElementById('resultSubtext');
  if (subEl) subEl.textContent = isExam ? tf('resultExamSub', { n: collectionQuestions.length, min: EXAM_DURATION_MINUTES }) : t('resultCollectionSub');
  const retryBtn = document.getElementById('resultRetryBtn');
  if (retryBtn) retryBtn.textContent = isExam ? t('resultRetryExam') : t('retry');
  const total = collectionQuestions.length;
  let correctCount = 0;
  collectionQuestions.forEach((q, idx) => {
    if (state.answers[idx] === q.correct) correctCount += 1;
  });
  // Сохраняем результат на сервере один раз за прохождение (при смене языка экран перерисовывается).
  const attemptKey = `${state.testMode}|${state.activeExamBundleId || state.activeCollectionId}|${state.attemptStartedAt}`;
  if (state.savedAttemptKey !== attemptKey) {
    state.savedAttemptKey = attemptKey;
    saveAttempt(isExam ? 'exam' : 'collection', (isExam ? state.activeExamBundleId : state.activeCollectionId) || '', correctCount, total);
  }
  const scoreEl = document.getElementById('resultScoreHeading');
  if (scoreEl) scoreEl.textContent = `${t('correctly')} ${correctCount} ${t('of')} ${total}`;
  // При досрочном завершении показываем, сколько вопросов осталось без ответа.
  const unanswered = collectionQuestions.filter((_, idx) => state.answers[idx] === null || state.answers[idx] === undefined).length;
  if (subEl && unanswered > 0) subEl.textContent += ` ${tf('resultUnanswered', { n: unanswered })}`;

  const reviewContainer = document.getElementById('mistakesReviewContainer');
  if (!reviewContainer) return;
  const mistakes = collectionQuestions
    .map((q, idx) => ({ q, idx, userAns: state.answers[idx] }))
    .filter((item) => item.userAns !== item.q.correct);

  if (mistakes.length === 0) {
    reviewContainer.innerHTML = `<div class="classic-box text-center text-xs text-emerald-700 dark:text-emerald-300 font-bold">✓ 100%</div>`;
  } else {
    reviewContainer.innerHTML = mistakes
      .map(({ q, idx, userAns }) => {
        const localized = qt(q);
        const userText = userAns !== null && userAns !== undefined ? localized.options[userAns] : t('noAnswerChosen');
        const rightText = localized.options[q.correct];
        return `<div class="classic-box space-y-2 text-xs">
          <div class="font-bold text-red-700 dark:text-red-400">${t('question')} №${idx + 1}</div>
          <p class="font-bold text-[color:var(--text-primary)] whitespace-pre-line">${escapeHtml(localized.text)}</p>
          ${q.image && isSafeImageUrl(q.image) ? `<img src="${escapeAttr(q.image)}" alt="${escapeAttr(`${t('question')} №${idx + 1}`)}" onerror="this.style.display='none'" class="max-h-40 border border-[color:var(--panel-border)]" />` : ''}
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div class="p-2 border border-red-600 bg-red-50 dark:bg-red-950/30 text-red-900 dark:text-red-200">
              <span class="block text-[11.5px] font-bold uppercase mb-0.5">${t('yourAnswer')}:</span>
              ${escapeHtml(userText)}
            </div>
            <div class="p-2 border border-emerald-700 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200">
              <span class="block text-[11.5px] font-bold uppercase mb-0.5">${t('correctAnswer')}:</span>
              ${escapeHtml(rightText)}
            </div>
          </div>
          ${localized.explanation ? `<p class="text-[12.5px] text-[color:var(--text-muted)] pt-1 leading-relaxed">${escapeHtml(localized.explanation)}</p>` : ''}
        </div>`;
      })
      .join('');
  }
  reviewContainer.classList.toggle('hidden', !state.showMistakes);
}
