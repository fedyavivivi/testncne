// «Продолжить подготовку» — блок вверху главной для вошедших: чтобы вернувшийся студент сразу видел,
// где остановился. Отсчёт до НЦНЭ, незаконченный симулятор и сборники (сохранены в браузере),
// «Повторить мои ошибки» и «Пройти закладки». Чтений Firestore не добавляет: всё уже в памяти.
import { state } from '../../app/store.js';
import { navigateTo } from '../../app/router.js';
import { x, collectionTitle } from '../../shared/i18n/index.js';
import { escapeHtml } from '../../shared/utils/escape.js';
import { findExamBundle } from '../../shared/examRules.js';
import { daysUntilExam } from '../../shared/config.js';
import { savedProgressSummary, readExamProgress, examTimeLeft, examAnsweredCount } from '../../app/progress.js';
import { mistakesButton, bookmarksButton } from '../mistakes/index.js';

function xf(key: string, vars: Record<string, string | number>): string {
  return x(key).replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

export function renderContinueBox(): void {
  const box = document.getElementById('continueBox');
  if (!box) return;
  if (!state.isAuthenticated || !state.catalogLoaded || state.currentUser?.role === 'admin') {
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }
  const items: string[] = [];

  // Незаконченный симулятор (таймер ещё идёт)
  const exam = readExamProgress();
  if (exam && examTimeLeft(exam) > 0) {
    const bundle = findExamBundle(exam.bundleId);
    if (bundle) {
      items.push(`<button type="button" data-action="continue-exam" class="continue-item">
        <span class="continue-item-title">${escapeHtml(x('continueExam'))}</span>
        <span class="continue-item-sub">${escapeHtml(xf('continueAnswered', { n: examAnsweredCount(exam), total: bundle.questionCount ?? 150 }))}</span>
      </button>`);
    }
  }

  // Незаконченные сборники — самые свежие первыми, не больше трёх
  const cols = state.miniSets
    .filter((c) => !c.locked)
    .map((c) => ({ c, p: savedProgressSummary(c.id, c.questionCount ?? 0) }))
    .filter((v): v is { c: (typeof state.miniSets)[number]; p: NonNullable<ReturnType<typeof savedProgressSummary>> } => Boolean(v.p))
    .sort((a, b) => b.p.savedAt - a.p.savedAt)
    .slice(0, 3);
  for (const { c, p } of cols) {
    items.push(`<button type="button" data-action="continue-collection" data-collection="${escapeHtml(c.id)}" class="continue-item">
      <span class="continue-item-title">${escapeHtml(xf('continueCollection', { title: collectionTitle(c) }))}</span>
      <span class="continue-item-sub">${escapeHtml(xf('continueAnswered', { n: p.answered, total: p.total }))}</span>
    </button>`);
  }

  const days = daysUntilExam();
  const name = (state.currentUser?.name || '').split(' ')[0];
  const extra = [mistakesButton('continueNotice'), bookmarksButton('continueNotice')].filter(Boolean).join('');
  box.innerHTML = `<div class="continue-box">
      <div class="continue-head">
        <h2 class="continue-title">${escapeHtml(name ? xf('continueHello', { name }) : x('continueHelloNoName'))}</h2>
        ${days > 0 ? `<span class="continue-days">${escapeHtml(xf('continueDays', { n: days }))}</span>` : ''}
      </div>
      ${items.length ? `<div class="continue-items">${items.join('')}</div>` : `<p class="continue-empty">${escapeHtml(x('continueNothing'))}</p>`}
      <div class="continue-actions">
        ${items.length ? '' : `<a href="/collections/" data-navigate="collections" class="btn-primary-classic">${escapeHtml(x('continueToCollections'))}</a>`}
        ${extra}
      </div>
      <p id="continueNotice" class="hidden text-[13px] text-[color:var(--text-muted)]" role="status"></p>
    </div>`;
  box.classList.remove('hidden');
}

/** Продолжить сборник с главной: открыть экран сборников и сразу сам сборник (он спросит «продолжить?»). */
export async function continueCollection(id: string): Promise<void> {
  await navigateTo('collections', false);
  const m = await import('../collections/index.js');
  await m.openCollection(id);
}

/** Продолжить симулятор с главной. */
export async function continueExam(): Promise<void> {
  const exam = readExamProgress();
  if (!exam) return;
  await navigateTo('exam', false);
  const m = await import('../exam/index.js');
  await m.openExamBundle(exam.bundleId);
}
