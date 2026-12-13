// Порция 3. Сборники: табы по специальностям, карточки, открытие сборника.
// 1:1 из монолита, только onclick -> data-action (делегирование в bootstrap.ts).
import { state } from '../../app/store.js';
import { navigateTo } from '../../app/router.js';
import { applyLocale, askChoice } from '../../components/layout/shell.js';
import { getCollectionProgress, restoreCollectionProgress, clearCollectionProgress } from '../../app/progress.js';
import { t, tf, x, specialtyName, collectionTitle, langBadgeText, qt } from '../../shared/i18n/index.js';
import { escapeHtml } from '../../shared/utils/escape.js';
import { cachedAttempts, loadMyAttempts, collectionStat } from '../../app/stats.js';
import { tickScale, statusLabel, xf } from '../profile/index.js';
import { SPECIALTIES_SHARED } from '../../shared/config.js';
import { loadCollectionQuestions, isNeedLogin, isNeedVip, errorText } from '../../app/session.js';
import {
  COLLECTION_SIZE,
  getQuestionsByCollection,
  getSpecialtyCollections,
  shuffleQuestionOrder,
} from '../../shared/examRules.js';
import { track } from '../../app/track.js';

export function selectSpecialtyTab(specialtyId: string): void {
  state.activeSpecialtyId = specialtyId;
  const noticeBox = document.getElementById('collectionsNoticeBox');
  if (noticeBox) noticeBox.classList.add('hidden');
  renderCollectionsScreen();
}

export function handleCollectionCardKey(event: KeyboardEvent, colId: string): void {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    openCollection(colId);
  }
}

function shuffleOptionsFor(questions: { id: string }[]): void {
  // Перемешивание вариантов — в монолите inline в openCollection/openExamBundle/restartTest.
  // Здесь вынесено в helper, чтобы не дублировать 3 раза.
  questions.forEach((q) => {
    const full = state.questions.find((x) => x.id === q.id);
    const opts = full ? qt(full).options : [];
    const arr = opts.map((_, i) => i);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    state.questionOptionOrder[q.id] = arr;
  });
}

export function shuffleQuestionOptions(qList: { id: string }[]): void {
  shuffleOptionsFor(qList);
}

/**
 * Открыть сборник. autoResume — страницу теста обновили или открыли по адресу: сохранённая попытка
 * продолжается без вопроса. Возвращает true, если открывается тест.
 */
export async function openCollection(collectionId: string, autoResume = false): Promise<boolean> {
  const col = state.collections.find((c) => c.id === collectionId);
  if (!col) return false;
  const noticeBox = document.getElementById('collectionsNoticeBox');
  if (noticeBox) noticeBox.classList.add('hidden');
  if (!col.isFree && !state.isAuthenticated) {
    state.authMode = 'login';
    void navigateTo('auth');
    return false;
  }
  if (!col.isFree && !state.subscriptionActive) {
    state.paymentStatus = 'waiting';
    void navigateTo('payment');
    return false;
  }
  let qList;
  try {
    qList = await loadCollectionQuestions(collectionId);
  } catch (e) {
    if (isNeedVip(e)) {
      state.paymentStatus = 'waiting';
      void navigateTo('payment');
    } else if (isNeedLogin(e)) {
      void navigateTo('auth');
    } else if (noticeBox) {
      noticeBox.textContent = errorText(e);
      noticeBox.classList.remove('hidden');
    }
    return false;
  }
  if (qList.length === 0) {
    if (noticeBox) {
      noticeBox.textContent = t('emptyCollectionNotice');
      noticeBox.classList.remove('hidden');
    }
    return false;
  }
  // Есть сохранённая незаконченная попытка — спрашиваем: продолжить или начать заново.
  let resume = false;
  const saved = getCollectionProgress(collectionId);
  if (saved && autoResume) resume = true;
  else if (saved) {
    const choice = await askChoice({
      title: t('resumeTitle'),
      body: tf('resumeBody', { n: saved.answered, total: saved.total, date: new Date(saved.savedAt).toLocaleString(dateLocale()) }),
      okLabel: t('resumeContinue'),
      altLabel: t('resumeRestart'),
      cancelLabel: t('confirmCancel'),
    });
    if (choice === 'cancel' || state.currentScreen !== 'collections') return false;
    resume = choice === 'ok';
    if (!resume) clearCollectionProgress(collectionId);
  }
  state.testMode = 'collection';
  state.activeExamBundleId = null;
  state.examEndsAt = null;
  if (state.examTimerId) {
    clearInterval(state.examTimerId);
    state.examTimerId = null;
  }
  state.activeCollectionId = collectionId;
  state.currentQuestionIndex = 0;
  state.answers = {};
  state.attemptStartedAt = Date.now();
  state.showMistakes = false;
  state.questionOptionOrder = {};
  shuffleOptionsFor(qList);
  shuffleQuestionOrder();
  if (resume) restoreCollectionProgress(collectionId);
  track('test_start', { mode: 'collection', target_id: collectionId, resumed: resume });
  void navigateTo('test');
  return true;
}

function dateLocale(): string {
  return state.locale === 'kk' ? 'kk-KZ' : state.locale === 'en' ? 'en-GB' : 'ru-RU';
}

export function renderCollectionsScreen(): void {
  applyLocale();
  const tabsContainer = document.getElementById('specialtyTabsContainer');
  if (tabsContainer && SPECIALTIES_SHARED) {
    tabsContainer.innerHTML = '';
  } else if (tabsContainer) {
    tabsContainer.innerHTML = state.specialties
      .map((spec) => {
        const isActive = spec.id === state.activeSpecialtyId;
        const label = specialtyName(spec);
        return `<button type="button" data-action="select-specialty" data-specialty="${spec.id}" class="classic-tab ${isActive ? 'active' : ''}">${escapeHtml(label)}</button>`;
      })
      .join('');
  }
  const grid = document.getElementById('collectionsGrid');
  if (!grid) return;
  if (!state.catalogLoaded) {
    grid.innerHTML = `<div class="classic-box-alt col-span-full text-center text-xs text-[color:var(--text-muted)]">${escapeHtml(t('loading'))}</div>`;
    return;
  }
  const specCollections = getSpecialtyCollections(state.activeSpecialtyId);
  if (specCollections.length === 0) {
    grid.innerHTML = `<div class="classic-box-alt col-span-full text-center text-xs text-[color:var(--text-muted)]">${x('noQuestions')}</div>`;
    return;
  }
  // Вошёл — на карточках его результаты. Попытки грузятся один раз за сеанс, потом перерисовываем.
  const attempts = cachedAttempts();
  if (state.isAuthenticated && !attempts) {
    loadMyAttempts()
      .then(() => {
        if (state.currentScreen === 'collections') renderCollectionsScreen();
      })
      .catch(() => {});
  }
  grid.innerHTML = specCollections
    .map((col) => {
      const title = collectionTitle(col);
      const st = state.isAuthenticated ? collectionStat(col.id, attempts) : null;
      const actualCount = col.questionCount ?? getQuestionsByCollection(col.id).length;
      const colLang = langBadgeText(col.language || 'ru');
      const badgeHtml = col.isFree
        ? `<span class="px-2.5 py-0.5 bg-[color:var(--accent-soft)] text-[color:var(--accent)] text-[11.5px] font-bold">${t('freeAccess')}</span>`
        : col.locked
          ? `<span class="px-2.5 py-0.5 bg-[color:var(--panel-alt)] border border-[color:var(--panel-border)] text-[color:var(--text-muted)] text-[11.5px] font-bold">${t('availableBySub')}</span>`
          : `<span class="px-2.5 py-0.5 bg-[color:var(--brand-soft)] text-[color:var(--brand)] text-[11.5px] font-bold">${t('availableBySub')}</span>`;
      return `<div data-action="open-collection" data-collection="${col.id}" role="button" tabindex="0" aria-label="${escapeHtml(title)}" class="classic-box flex flex-col justify-between gap-4 cursor-pointer">
        <div class="space-y-3">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="lang-pill">${colLang}</span>
            ${badgeHtml}
            ${col.hidden ? `<span class="px-2.5 py-0.5 bg-amber-100 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 text-[11.5px] font-bold" title="${escapeHtml(x('hiddenColHint'))}">${x('hiddenColBadge')}</span>` : ''}
          </div>
          <h2 class="font-bold text-lg tracking-tight text-[color:var(--text-primary)]">${escapeHtml(title)}</h2>
          ${
            st
              ? `<div class="space-y-2">
            ${tickScale(st.bestCorrect, st.bestTotal)}
            <div class="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-[color:var(--text-muted)]">
              ${statusLabel(st.status)}
              <span class="pf-num">${st.count ? `${escapeHtml(xf('cardBest', { n: st.bestCorrect, t: st.bestTotal }))} · ` : ''}${escapeHtml(xf('cardAttempts', { n: st.count }))}</span>
            </div>
            <p class="text-[12.5px] text-[color:var(--text-muted)]">${actualCount} / ${COLLECTION_SIZE} ${t('questionsCount')}</p>
          </div>`
              : `<div class="flex items-center gap-2 text-[12.5px] text-[color:var(--text-muted)]">
            <span class="flex-1 h-1.5 rounded-full bg-[color:var(--panel-alt)] overflow-hidden"><span class="block h-full rounded-full ${actualCount >= COLLECTION_SIZE ? 'bg-[color:var(--accent)]' : 'bg-[color:var(--brand)]'}" style="width:${Math.min(100, Math.round((actualCount / COLLECTION_SIZE) * 100))}%"></span></span>
            <span class="font-semibold whitespace-nowrap">${actualCount} / ${COLLECTION_SIZE} ${t('questionsCount')}</span>
          </div>`
          }
        </div>
        <div class="flex items-center justify-between text-sm font-semibold text-[color:var(--brand)]">
          <span>${t('start')}</span>
          <span aria-hidden="true">→</span>
        </div>
      </div>`;
    })
    .join('') + comingSoonCard();
}

/** Последняя карточка в сетке: «скоро новые сборники». Не кликается. */
function comingSoonCard(): string {
  return `<div class="classic-box flex flex-col justify-between gap-4 border-dashed">
        <div class="space-y-3">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="px-2.5 py-0.5 bg-[color:var(--panel-alt)] border border-[color:var(--panel-border)] text-[color:var(--text-muted)] text-[11.5px] font-bold">${x('soonBadge')}</span>
          </div>
          <h2 class="font-bold text-lg tracking-tight text-[color:var(--text-primary)]">${x('soonTitle')}</h2>
          <p class="text-[13px] leading-relaxed text-[color:var(--text-muted)]">${x('soonText')}</p>
        </div>
      </div>`;
}
