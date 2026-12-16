// Мини-НЦНЭ как оглавление учебника: предметы строками, под предметом его сборники по 20.
// Вкладки «Все темы» (открыта сначала) и «По дисциплинам», сверху кнопка «Собрать свой тест» (custom.ts).
import { state, type MiniSet } from '../../app/store.js';
import { cachedAttempts, collectionStat, setsStat, type AttemptRecord } from '../../app/stats.js';
import { savedProgressSummary } from '../../app/progress.js';
import { ALL_TOPICS, GIVEN, TRIAL } from '../../shared/subjectSets.js';
import { SUBJECTS } from '../../shared/subjects.js';
import { collectionTitle, plural, x, xf } from '../../shared/i18n/index.js';
import { escapeAttr, escapeHtml } from '../../shared/utils/escape.js';
import { isLimitedTeacher } from '../../shared/teachers.js';
import { customFormHtml } from './custom.js';

type Tab = 'subjects' | 'all';
type View = 'list' | 'grid';
const VIEW_KEY = 'medaccred_sets_view';
const GROUP = 10;

/** Вид сборников, выбранный на этом устройстве. */
function savedView(): View {
  try {
    return localStorage.getItem(VIEW_KEY) === 'grid' ? 'grid' : 'list';
  } catch {
    return 'list';
  }
}

const ui = { view: savedView(), tab: 'all' as Tab, custom: false, open: new Set<string>([`${ALL_TOPICS}-0`, TRIAL]) };

/** Строка оглавления: предмет или десяток сборников «Все темы». */
interface Chapter { key: string; title: string; sets: MiniSet[] }

/** Предметы, которые есть в базе, со своими сборниками. */
export function subjectChapters(): Chapter[] {
  return SUBJECTS.map((s) => ({ key: s.key, title: s.name[state.locale], sets: state.miniSets.filter((m) => m.subject === s.key) })).filter((c) => c.sets.length);
}

export const mixedSets = (): MiniSet[] => state.miniSets.filter((m) => m.subject === ALL_TOPICS);

function mixedChapters(): Chapter[] {
  const sets = mixedSets();
  const out: Chapter[] = [];
  for (let i = 0; i < sets.length; i += GROUP) {
    const part = sets.slice(i, i + GROUP);
    out.push({ key: `${ALL_TOPICS}-${i / GROUP}`, title: xf('miniRange', { a: i + 1, b: i + part.length }), sets: part });
  }
  return out;
}

const questionsIn = (sets: readonly MiniSet[]): number => sets.reduce((a, s) => a + (s.questionCount ?? 0), 0);

/** «Корешок»: одно деление - один сборник, пройденные закрашены. */
export function spine(sets: readonly MiniSet[], attempts: AttemptRecord[] | null): string {
  return `<span class="spine" aria-hidden="true">${sets.map((s) => `<i class="${collectionStat(s.id, attempts).status}"></i>`).join('')}</span>`;
}

const ARROW = '<svg class="toc-arrow" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
const LOCK = '<svg class="toc-lock" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

const VIEW_ICONS: Record<View, string> = {
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
};

function viewSwitch(): string {
  const btn = (v: View, label: string): string =>
    `<button type="button" data-action="mini-view" data-view="${v}" aria-pressed="${ui.view === v}" class="toc-view-btn"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${VIEW_ICONS[v]}</svg>${escapeHtml(label)}</button>`;
  return `<div class="toc-view" role="group" aria-label="${escapeAttr(x('miniView'))}">${btn('list', x('miniViewList'))}${btn('grid', x('miniViewGrid'))}</div>`;
}

/** Номер для плитки. У открытых преподавателю сборников номера повторяются, там остаётся название. */
function tileNumber(s: MiniSet): string {
  if (s.subject === GIVEN) return '';
  return String(s.n ?? /\d+$/.exec(collectionTitle(s))?.[0] ?? '');
}

/** Разметка одна для списка и сетки, вид меняет класс as-grid на .toc. */
function setRow(s: MiniSet, attempts: AttemptRecord[] | null): string {
  const st = collectionStat(s.id, state.isAuthenticated ? attempts : null);
  const saved = savedProgressSummary(s.id, s.questionCount ?? 0);
  const score = `${st.bestCorrect}/${st.bestTotal}`;
  const num = tileNumber(s);
  let right: string;
  if (s.locked) right = `<span class="toc-state">${LOCK}<span class="toc-state-text">${escapeHtml(x('miniLocked'))}</span></span>`;
  else if (saved) right = `<span class="toc-state go saved"><span class="toc-state-text">${escapeHtml(x('miniContinue'))}</span> ${saved.answered}/${saved.total}</span>`;
  else if (st.status === 'passed') right = `<span class="toc-state ok">${score} ✓</span>`;
  else if (st.count) right = `<span class="toc-state low">${score} <span class="go toc-state-text">${escapeHtml(x('miniAgain'))}</span></span>`;
  else right = `<span class="toc-state go">${escapeHtml(x('miniStart'))} →</span>`;
  return `<button type="button" data-action="open-collection" data-collection="${escapeAttr(s.id)}" class="toc-set ${num ? 'numbered' : ''} ${st.status === 'passed' && !s.locked ? 'done' : ''}">
      ${num ? `<span class="toc-num" aria-hidden="true">${escapeHtml(num)}</span>` : ''}
      <span class="toc-set-name">${escapeHtml(collectionTitle(s))}${s.isFree && !state.subscriptionActive ? ` <span class="toc-free">${escapeHtml(x('miniFree'))}</span>` : ''}${s.hidden ? ` <span class="toc-free">${escapeHtml(x('hiddenColBadge'))}</span>` : ''}</span>
      ${right}
    </button>`;
}

function chapterHtml(c: Chapter, attempts: AttemptRecord[] | null): string {
  const open = ui.open.has(c.key);
  const st = setsStat(c.sets, attempts);
  const facts = [plural('miniQ', questionsIn(c.sets)), plural('miniS', c.sets.length)].join(' · ');
  const mine = st.attempts ? `<p class="toc-mine">${escapeHtml(xf('miniMine', { p: st.pct, n: st.attempts }))}</p>` : '';
  return `<li class="toc-item ${open ? 'open' : ''}">
      <button type="button" data-action="mini-toggle" data-key="${escapeAttr(c.key)}" aria-expanded="${open}" aria-controls="toc-${escapeAttr(c.key)}" class="toc-row">
        <span class="toc-name">${escapeHtml(c.title)}<small>${escapeHtml(facts)}</small></span>
        <span class="toc-dots" aria-hidden="true"></span>
        ${spine(c.sets, attempts)}
        <span class="toc-count" aria-label="${escapeAttr(xf('miniPassedOf', { n: st.passed, total: c.sets.length }))}">${st.passed}/${c.sets.length}</span>
        ${ARROW}
      </button>
      <div id="toc-${escapeAttr(c.key)}" class="toc-sets" ${open ? '' : 'hidden'}>${mine}<div class="toc-grid">${c.sets.map((s) => setRow(s, attempts)).join('')}</div></div>
    </li>`;
}

/** Экран целиком. attempts - свои попытки (null - гость или ещё грузятся). */
export function contentsHtml(): string {
  if (ui.custom) return customFormHtml();
  const attempts = state.isAuthenticated ? cachedAttempts() : null;
  const subjects = subjectChapters();
  const own = subjects.flatMap((c) => c.sets);
  const trial = state.miniSets.filter((m) => m.subject === TRIAL);
  const trialChapter: Chapter[] = trial.length ? [{ key: TRIAL, title: x('miniTrials'), sets: trial }] : [];
  const given = state.miniSets.filter((m) => m.subject === GIVEN);
  const givenChapter: Chapter[] = given.length ? [{ key: GIVEN, title: x('miniGiven'), sets: given }] : [];
  // Пробники - во «Всех темах»: по дисциплинам всё по подписке.
  // Преподавателю сначала то, что ему открыли. «Всех тем» у него нет
  const teacher = isLimitedTeacher(state.currentUser);
  const cur: Tab = teacher ? 'subjects' : ui.tab;
  const chapters = cur === 'all' ? [...trialChapter, ...mixedChapters()] : teacher ? [...subjects, ...givenChapter, ...trialChapter] : subjects;
  const free = state.subscriptionActive || teacher ? undefined : trial[0];
  const tab = (id: Tab, label: string): string =>
    `<button type="button" role="tab" aria-selected="${cur === id}" data-action="mini-tab" data-tab="${id}" class="classic-tab ${cur === id ? 'active' : ''}">${escapeHtml(label)}</button>`;
  const shown = cur === 'all' ? mixedSets() : [...own, ...given];
  const lead = state.isAuthenticated
    ? xf('miniPassedOf', { n: setsStat(shown, attempts).passed, total: shown.length })
    : `${plural('miniQ', questionsIn(shown))} · ${plural('miniS', shown.length)}`;
  return `<div class="mini-bar">
      ${teacher ? '' : `<div class="tab-group mini-tabs" role="tablist" aria-label="${escapeAttr(x('miniTabs'))}">${tab('all', x('miniTabAll'))}${tab('subjects', x('miniTabSubjects'))}</div>`}
      ${teacher && !own.length ? '' : `<button type="button" data-action="mini-custom" class="btn-classic mini-custom-btn"><span aria-hidden="true">+</span> ${escapeHtml(x('miniCustomOpen'))}</button>`}
    </div>
    ${free ? `<div class="mini-free"><p>${escapeHtml(x('miniTrialHint'))}</p><button type="button" data-action="open-collection" data-collection="${escapeAttr(free.id)}" class="btn-primary-classic">${escapeHtml(x('miniFreeStart'))}</button></div>` : ''}
    <section class="pf-panel toc ${ui.view === 'grid' ? 'as-grid' : ''}">
      <div class="toc-head"><p class="toc-lead">${escapeHtml(cur === 'all' ? x('miniAllSub') : x(teacher ? 'miniTeacherSub' : 'miniSubjectsSub'))} <b>${escapeHtml(lead)}</b></p>${viewSwitch()}</div>
      <ol class="toc-list">${chapters.map((c) => chapterHtml(c, attempts)).join('')}</ol>
    </section>`;
}

/** Кнопки экрана (data-action="mini-…"). true - экран надо перерисовать. */
export function contentsAction(action: string, el: HTMLElement): boolean {
  if (action === 'mini-toggle') {
    // не перерисовываем: фокус и прокрутка остаются на месте
    const key = el.dataset.key || '';
    const open = !ui.open.has(key);
    if (open) ui.open.add(key);
    else ui.open.delete(key);
    el.setAttribute('aria-expanded', String(open));
    el.closest('.toc-item')?.classList.toggle('open', open);
    document.getElementById(`toc-${key}`)?.toggleAttribute('hidden', !open);
    return false;
  }
  if (action === 'mini-view') {
    // тоже без перерисовки: человек остаётся на том же месте страницы
    ui.view = el.dataset.view === 'grid' ? 'grid' : 'list';
    try {
      localStorage.setItem(VIEW_KEY, ui.view);
    } catch { /* запоминать негде - вид живёт до перезагрузки */ }
    el.closest('.toc')?.classList.toggle('as-grid', ui.view === 'grid');
    el.parentElement?.querySelectorAll<HTMLElement>('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === ui.view)));
    return false;
  }
  if (action === 'mini-tab') ui.tab = el.dataset.tab === 'all' ? 'all' : 'subjects';
  else if (action === 'mini-custom') ui.custom = true;
  else if (action === 'mini-custom-close') ui.custom = false;
  else return false;
  return true;
}
