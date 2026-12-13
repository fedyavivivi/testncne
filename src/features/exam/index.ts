// Порция 3. Симулятор экзамена: список сборных по 150, открытие, таймер.
// 1:1 из монолита, только onclick -> data-action.
import { state, type ExamBundle } from '../../app/store.js';
import { navigateTo, stopExamTimer } from '../../app/router.js';
import { applyLocale, isAdminUser, askChoice } from '../../components/layout/shell.js';
import { readExamProgress, restoreExamProgress, clearExamProgress, examTimeLeft, examAnsweredCount, type SavedExam } from '../../app/progress.js';
import { t, tf, x, specialtyName, collectionTitle, langBadgeText, qt, bundleTitle } from '../../shared/i18n/index.js';
import { errorText } from '../../app/session.js';
import { escapeHtml } from '../../shared/utils/escape.js';
import { SPECIALTIES_SHARED } from '../../shared/config.js';
import { loadBundleQuestions, isNeedLogin, isNeedVip } from '../../app/session.js';
import {
  COLLECTION_SIZE,
  EXAM_BUNDLE_SIZE,
  EXAM_DURATION_MINUTES,
  getQuestionsByCollection,
  getBundleQuestionCount,
} from '../../shared/examRules.js';
import { formatExamTime, shuffleQuestionOrder } from '../../shared/examRules.js';
import { track } from '../../app/track.js';

export function selectExamSpecialtyTab(specialtyId: string): void {
  state.activeSpecialtyId = specialtyId;
  renderExamScreen();
}

export async function openExamBundle(bundleId: string): Promise<void> {
  const bundle = state.examBundles.find((b) => b.id === bundleId);
  if (!bundle) return;
  // Есть незаконченный симулятор (таймер ещё идёт) — сначала спрашиваем: продолжить его или начать заново.
  const saved = readExamProgress();
  if (saved) {
    const savedBundle = state.examBundles.find((b) => b.id === saved.bundleId);
    if (!savedBundle) {
      clearExamProgress();
    } else if (examTimeLeft(saved) <= 0) {
      // время вышло, пока сайт был закрыт: показываем результат того симулятора
      await resumeExam(savedBundle, saved);
      return;
    } else {
      const choice = await askChoice({
        title: x('examResumeTitle'),
        body: tf('examResumeBody', { n: examAnsweredCount(saved), left: formatExamTime(examTimeLeft(saved)) }),
        okLabel: t('resumeContinue'),
        altLabel: t('resumeRestart'),
        cancelLabel: t('confirmCancel'),
      });
      if (choice === 'cancel' || state.currentScreen !== 'exam') return;
      if (choice === 'ok') {
        await resumeExam(savedBundle, saved);
        return;
      }
      clearExamProgress();
    }
  }
  await startExam(bundle);
}

/**
 * Загрузить вопросы симулятора и подготовить state для нового запуска.
 * Возвращает false, если открыть нельзя (нет входа/подписки, ошибка сети, пусто) — тогда уже показано, что делать.
 */
async function prepareExam(bundle: ExamBundle): Promise<boolean> {
  const bundleId = bundle.id;
  const box = document.getElementById('examNoticeBox');
  if (box) box.classList.add('hidden');
  if (!bundle.isFree && !state.isAuthenticated) {
    state.authMode = 'login';
    void navigateTo('auth');
    return false;
  }
  if (!bundle.isFree && !state.subscriptionActive) {
    state.paymentStatus = 'waiting';
    void navigateTo('payment');
    return false;
  }
  let qList;
  try {
    qList = await loadBundleQuestions(bundle);
  } catch (e) {
    if (isNeedVip(e)) {
      state.paymentStatus = 'waiting';
      void navigateTo('payment');
    } else if (isNeedLogin(e)) {
      void navigateTo('auth');
    } else if (box) {
      box.textContent = errorText(e);
      box.classList.remove('hidden');
    }
    return false;
  }
  if (qList.length === 0) {
    if (box) {
      box.textContent = t('examEmptyBundle');
      box.classList.remove('hidden');
    }
    return false;
  }
  state.testMode = 'exam';
  state.activeExamBundleId = bundleId;
  state.activeCollectionId = bundle.collectionIds[0] || null;
  state.currentQuestionIndex = 0;
  state.answers = {};
  state.attemptStartedAt = Date.now();
  state.showMistakes = false;
  state.questionOptionOrder = {};
  state.examEndsAt = Date.now() + EXAM_DURATION_MINUTES * 60 * 1000;
  shuffleQuestionOrder();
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
  return true;
}

async function startExam(bundle: ExamBundle): Promise<void> {
  if (!(await prepareExam(bundle))) return;
  track('test_start', { mode: 'exam', target_id: bundle.id, resumed: false });
  void navigateTo('test');
}

/** Продолжить сохранённый симулятор; если его время уже вышло — сразу результат. */
async function resumeExam(bundle: ExamBundle, saved: SavedExam): Promise<boolean> {
  if (!(await prepareExam(bundle))) return false;
  restoreExamProgress(saved);
  void navigateTo(examTimeLeft(saved) > 0 ? 'test' : 'result');
  return true;
}

/** Страницу симулятора обновили: продолжаем без вопроса. false — продолжать нечего, остаёмся на списке. */
export async function reopenExam(bundleId: string): Promise<boolean> {
  const saved = readExamProgress();
  const bundle = state.examBundles.find((b) => b.id === bundleId);
  if (!bundle || saved?.bundleId !== bundleId) return false;
  return resumeExam(bundle, saved);
}

/**
 * При открытии сайта: был незаконченный симулятор (перезагрузили страницу, закрыли вкладку) —
 * предлагаем продолжить с того же места; таймер всё это время шёл. Время вышло — сразу результат.
 */
export async function resumeSavedExamOnStart(): Promise<void> {
  const saved = readExamProgress();
  if (!saved) return;
  const bundle = state.examBundles.find((b) => b.id === saved.bundleId);
  if (!bundle) {
    clearExamProgress();
    return;
  }
  if (examTimeLeft(saved) <= 0) {
    await resumeExam(bundle, saved);
    return;
  }
  const choice = await askChoice({
    title: x('examResumeTitle'),
    body: tf('examResumeBody', { n: examAnsweredCount(saved), left: formatExamTime(examTimeLeft(saved)) }),
    okLabel: t('resumeContinue'),
    altLabel: x('examResumeFinish'),
    cancelLabel: x('examResumeLater'),
  });
  if (choice === 'cancel') return;
  // «Завершить» — показываем результат по отвеченным, как при досрочном завершении
  if (choice === 'alt') saved.endsAt = Math.min(saved.endsAt, Date.now());
  const fresh = readExamProgress(); // пока окно было открыто, симулятор могли продолжить в другой вкладке
  if (!fresh || fresh.startedAt !== saved.startedAt) return;
  await resumeExam(bundle, choice === 'alt' ? saved : fresh);
}

export function updateExamTimer(): void {
  const bar = document.getElementById('examTimerBar');
  const txt = document.getElementById('examTimerText');
  if (state.testMode !== 'exam' || !state.examEndsAt) {
    if (bar) bar.classList.add('hidden');
    return;
  }
  if (bar) bar.classList.remove('hidden');
  const left = state.examEndsAt - Date.now();
  if (txt) txt.textContent = formatExamTime(Math.max(0, left));
  if (left <= 0) {
    stopExamTimer();
    void navigateTo('result', false);
  }
}

export function renderExamScreen(): void {
  applyLocale();
  const tabs = document.getElementById('examSpecialtyTabs');
  if (tabs && SPECIALTIES_SHARED) {
    tabs.innerHTML = '';
  } else if (tabs) {
    tabs.innerHTML = state.specialties
      .map((spec) => {
        const isActive = spec.id === state.activeSpecialtyId;
        return `<button type="button" data-action="select-exam-specialty" data-specialty="${spec.id}" class="classic-tab ${isActive ? 'active' : ''}">${escapeHtml(specialtyName(spec))}</button>`;
      })
      .join('');
  }
  const grid = document.getElementById('examBundlesGrid');
  const box = document.getElementById('examNoticeBox');
  if (!grid) return;
  if (!state.catalogLoaded) {
    grid.innerHTML = `<div class="classic-box-alt col-span-full text-center text-xs text-[color:var(--text-muted)]">${escapeHtml(t('loading'))}</div>`;
    return;
  }
  const bundles = SPECIALTIES_SHARED ? state.examBundles : state.examBundles.filter((b) => b.specialtyId === state.activeSpecialtyId);
  if (bundles.length === 0) {
    grid.innerHTML = `<div class="classic-box-alt col-span-full text-center text-xs text-[color:var(--text-muted)]">${escapeHtml(t('examNone'))}</div>`;
    if (box) box.classList.add('hidden');
    return;
  }
  if (box) box.classList.add('hidden');
  grid.innerHTML = bundles
    .map((b) => {
      const count = b.questionCount ?? getBundleQuestionCount(b);
      const isFull = count === EXAM_BUNDLE_SIZE;
      const badge = b.isFree
        ? `<span class="px-2.5 py-0.5 bg-[color:var(--accent-soft)] text-[color:var(--accent)] text-[11.5px] font-bold">${t('freeAccess')}</span>`
        : `<span class="px-2.5 py-0.5 bg-[color:var(--brand-soft)] text-[color:var(--brand)] text-[11.5px] font-bold">${t('availableBySub')}</span>`;
      // Из каких сборников собран симулятор — видят только админы, студентам это не нужно.
      const parts = (b.collectionIds || [])
        .map((cid) => {
          const c = state.collections.find((x) => x.id === cid);
          const cc = c ? (c.questionCount ?? getQuestionsByCollection(cid).length) : 0;
          return `<li class="flex justify-between gap-2"><span>${escapeHtml(c ? collectionTitle(c) : cid)}</span><b>${cc} / ${COLLECTION_SIZE}</b></li>`;
        })
        .join('');
      return `<div class="classic-box flex flex-col justify-between gap-3">
        <div class="space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-1.5">
            <div class="flex items-center gap-1"><span class="lang-pill">${langBadgeText(b.language || 'ru')}</span>${badge}</div>
            <span class="text-[12.5px] font-bold ${isFull ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}">${escapeHtml(tf('examCardCount', { count, total: EXAM_BUNDLE_SIZE }))} ${isFull ? '✓' : `⚠ ${escapeHtml(t('examNotFull'))}`}</span>
          </div>
          <h2 class="font-bold text-lg tracking-tight text-[color:var(--text-primary)]">${escapeHtml(bundleTitle(b.title))}</h2>
          ${isAdminUser() ? `<ul class="text-[12.5px] text-[color:var(--text-muted)] space-y-0.5 border-t border-[color:var(--sub-border)] pt-2">${parts}</ul>` : ''}
          <p class="text-[12.5px] text-[color:var(--text-muted)]">${escapeHtml(tf('examCardMeta', { min: EXAM_DURATION_MINUTES, n: EXAM_BUNDLE_SIZE }))}</p>
          ${!isFull ? `<p class="text-[12.5px] font-bold text-amber-700 dark:text-amber-300">${escapeHtml(tf('examIncomplete', { count, total: EXAM_BUNDLE_SIZE }))}</p>` : ''}
        </div>
        <button type="button" data-action="open-exam-bundle" data-bundle="${b.id}" class="btn-primary-classic w-full py-2">${escapeHtml(tf('examStart', { n: EXAM_BUNDLE_SIZE }))}</button>
      </div>`;
    })
    .join('');
}
