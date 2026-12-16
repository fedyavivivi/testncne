// Страница «Моя группа» (/group/): общая цель и рейтинг недели, приглашение по ссылке (/group/?id=…),
// создание группы и оплата старшим сразу за всех. Данные — src/app/groups.ts, расчёты — src/shared/groups.ts.
// Открытие страницы — два чтения Firestore (группа и таблица недели). Вторая вкладка, «Рейтинг групп», читает
// до 10 строк и только когда её открыли.
import { state } from '../../app/store.js';
import { navigateTo, syncUrl } from '../../app/router.js';
import { INVITE_KEY } from '../../app/routes.js';
import { BackendError, diagnoseAdminDenied } from '../../app/backend.js';
import {
  fetchGroup, fetchGroupCards, createGroup, joinGroup, leaveGroup, removeMember, requestGroupPayment, publishMyCard,
  fetchRating, forgetRating, type Group, type RatedGroup, type RatingView,
} from '../../app/groups.js';
import { applyLocale, askConfirm, renderLandingHeader } from '../../components/layout/shell.js';
import { t, x, fmtDate } from '../../shared/i18n/index.js';
import { escapeHtml, escapeAttr } from '../../shared/utils/escape.js';
import { GROUP_MAX, GROUP_MIN, KASPI_QR_SRC, groupPrice, formatPriceKzt } from '../../shared/config.js';
import { GROUP_NAME_MAX, groupGoal, perMember, rankMembers, weekEndsAt, type MemberCard, type RankedMember } from '../../shared/groups.js';
import { track } from '../../app/track.js';

const DAY = 86_400_000;
/** За сколько дней до конца срока старшему снова показываем оплату. */
const RENEW_DAYS = 7;

/** Своя группа, рейтинг всех групп, приглашение (пока есть места). */
type GroupTab = 'mine' | 'all' | 'invite';

const ui = {
  status: 'loading' as 'loading' | 'ready' | 'error',
  group: null as Group | null,
  cards: {} as Record<string, MemberCard>,
  showAll: false,
  tab: 'mine' as GroupTab,
  rating: null as RatingView | null,
  ratingError: '',
  /** Введённое в форме создания: переживает перерисовку (смена языка, ошибка сети). */
  name: '',
  size: GROUP_MIN,
  busy: false,
  error: '',
};
let loadToken = 0;

const root = () => document.getElementById('groupRoot');
const xf = (key: string, vars: Record<string, string | number>): string =>
  x(key).replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
const myId = (): string => state.currentUser?.id || '';
const isInvite = (): boolean => Boolean(state.groupInvite) && state.groupInvite !== state.currentUser?.groupId;

function errText(e: unknown): string {
  const code = e instanceof BackendError ? e.code : '';
  if (code === 'network') return t('authNetwork');
  if (code === 'not_found') return x('grNotFound');
  if (code === 'group_full') return x('grFull');
  return x('grError');
}

export function renderGroupScreen(): void {
  ui.tab = 'mine'; // «Группа» в меню всегда открывает свою группу
  applyLocale();
  void load();
}

async function load(): Promise<void> {
  const token = ++loadToken;
  const invite = isInvite();
  const id = invite ? state.groupInvite : state.currentUser?.groupId || '';
  ui.error = '';
  ui.group = null;
  ui.cards = {};
  if (!state.isAuthenticated || !id) {
    ui.status = 'ready';
    drawGroup();
    if (ui.tab === 'all') void loadRating();
    return;
  }
  ui.status = 'loading';
  drawGroup();
  try {
    const group = await fetchGroup(id);
    const cards = group && !invite ? await fetchGroupCards(id) : {};
    if (token !== loadToken) return;
    ui.group = group;
    ui.cards = cards;
    ui.status = 'ready';
  } catch (e) {
    if (token !== loadToken) return;
    // Админ удалил группу или убрал из неё — доступа к таблице больше нет.
    if (e instanceof BackendError && e.code === 'permission_denied' && !invite) ui.status = 'ready';
    else {
      ui.status = 'error';
      ui.error = errText(e);
    }
  }
  drawGroup();
  if (ui.tab === 'all') void loadRating();
}

async function loadRating(force = false): Promise<void> {
  if (!state.isAuthenticated || isInvite()) return;
  const token = loadToken;
  ui.ratingError = '';
  try {
    const view = await fetchRating(force);
    if (token !== loadToken) return;
    ui.rating = view;
  } catch (e) {
    if (token !== loadToken) return;
    ui.rating = null;
    // Админу пишем причину: обычно в Firebase опубликованы старые firestore.rules.
    const denied = e instanceof BackendError && e.code === 'permission_denied' && state.currentUser?.role === 'admin';
    ui.ratingError = denied ? await diagnoseAdminDenied() : errText(e);
  }
  drawGroup();
}

/** Перерисовать без чтений (смена языка, «Показать всех»). */
export function drawGroup(): void {
  const el = root();
  if (!el || state.currentScreen !== 'group') return;
  const typed = document.getElementById('groupName') as HTMLInputElement | null;
  if (typed) ui.name = typed.value; // не стирать введённое при смене языка
  if (!state.isAuthenticated) el.innerHTML = renderGuest();
  else if (ui.status === 'loading') el.innerHTML = `<p class="text-[15px] text-[color:var(--text-muted)]">${escapeHtml(x('pfLoading'))}</p>`;
  else if (ui.status === 'error') {
    el.innerHTML = `${heading(x('grTitle'))}<div class="classic-box space-y-3">${errorLine()}<button type="button" data-action="group-reload" class="btn-classic">${escapeHtml(x('errorRetry'))}</button></div>`;
  } else if (isInvite()) el.innerHTML = renderInvite();
  else {
    const g = ui.group && ui.cards[myId()] ? ui.group : null;
    if (ui.tab === 'invite' && !(g && freeSeats(g))) ui.tab = 'mine';
    const body = ui.tab === 'all' ? renderRating(Boolean(g)) : !g ? renderCreate() : ui.tab === 'invite' ? renderInviteLink(g) : renderMine(g);
    el.innerHTML = renderTabs(g) + body;
  }
}

// ---------- части страницы ----------
const heading = (title: string, sub = ''): string =>
  `<div><h1 class="font-extrabold text-[28px] leading-tight tracking-tight text-[color:var(--text-primary)] break-words">${escapeHtml(title)}</h1>${sub ? `<p class="text-sm text-[color:var(--text-muted)] mt-1">${escapeHtml(sub)}</p>` : ''}</div>`;
const errorLine = (): string => (ui.error ? `<p class="text-sm text-red-700 dark:text-red-300" role="alert">${escapeHtml(ui.error)}</p>` : '');
const check = (id: string, text: string, checked = false, action = ''): string =>
  `<label class="group-check"><input type="checkbox" id="${id}"${checked ? ' checked' : ''}${action ? ` data-action="${action}"` : ''} /><span>${escapeHtml(text)}</span></label>`;
const busyAttr = (): string => (ui.busy ? ' disabled' : '');

function visibleToGroup(): string {
  return `<div class="classic-box">
      <h2 class="font-bold text-base">${escapeHtml(x('grSeesTitle'))}</h2>
      <ul class="tariff-list"><li>${escapeHtml(x('grSees1'))}</li><li>${escapeHtml(x('grSees2'))}</li><li>${escapeHtml(x('grSees3'))}</li></ul>
      <p class="text-sm text-[color:var(--text-muted)] mt-2">${escapeHtml(x('grSeesNot'))}</p>
      <p class="text-sm text-[color:var(--text-muted)] mt-2">${escapeHtml(x('grSeesAll'))}</p>
    </div>`;
}

function renderGuest(): string {
  const invite = Boolean(state.groupInvite);
  if (invite) {
    try {
      localStorage.setItem(INVITE_KEY, state.groupInvite); // после входа вернём на это приглашение
    } catch {
      /* без хранилища ссылку придётся открыть ещё раз */
    }
  }
  return `${heading(x(invite ? 'grInviteGuestTitle' : 'grTitle'))}
    <div class="classic-box space-y-4">
      <p class="text-base text-[color:var(--text-primary)]">${escapeHtml(x(invite ? 'grInviteGuestText' : 'grAbout'))}</p>
      <div class="flex flex-wrap gap-2">
        <a href="/register/" data-action="open-auth" data-mode="register" class="btn-primary-classic">${escapeHtml(x('signupHintCta'))}</a>
        <a href="/login/" data-action="open-auth" data-mode="login" class="btn-classic">${escapeHtml(t('login'))}</a>
      </div>
    </div>`;
}

const sliderFill = (size: number): string => `${((size - GROUP_MIN) / (GROUP_MAX - GROUP_MIN)) * 100}%`;

/** Двигают ползунок: число людей и цена меняются без перерисовки формы. */
export function updateGroupPrice(): void {
  const input = document.getElementById('groupSize') as HTMLInputElement | null;
  if (!input) return;
  const n = Number(input.value);
  ui.size = n;
  input.style.setProperty('--fill', sliderFill(n));
  input.setAttribute('aria-valuetext', xf('grSize', { n }));
  const set = (id: string, text: string) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  set('groupSizeOut', xf('grSize', { n }));
  set('groupTotal', formatPriceKzt(n * groupPrice(n)));
  set('groupEach', xf('grEach', { each: formatPriceKzt(groupPrice(n)) }));
}

function renderCreate(): string {
  const n = ui.size;
  return `${heading(x('grCreateTitle'), x('grAbout'))}
    <form id="groupCreateForm" novalidate class="classic-box space-y-4">
      <label class="block space-y-1"><span class="text-sm font-bold">${escapeHtml(x('grNameLabel'))}</span>
        <input type="text" id="groupName" class="classic-input w-full" maxlength="${GROUP_NAME_MAX}" value="${escapeAttr(ui.name)}" placeholder="${escapeAttr(x('grNamePlaceholder'))}" required autocomplete="off" /></label>
      <div>
        <div class="flex flex-wrap items-baseline justify-between gap-2"><label for="groupSize" class="text-sm font-bold">${escapeHtml(x('grSizeLabel'))}</label><output id="groupSizeOut" for="groupSize" class="text-xl font-bold">${escapeHtml(xf('grSize', { n }))}</output></div>
        <input type="range" id="groupSize" class="group-slider" min="${GROUP_MIN}" max="${GROUP_MAX}" step="1" value="${n}" aria-valuetext="${escapeAttr(xf('grSize', { n }))}" style="--fill: ${sliderFill(n)}" />
        <div class="group-ticks" aria-hidden="true">${Array.from({ length: GROUP_MAX - GROUP_MIN + 1 }, (_, i) => `<span>${GROUP_MIN + i}</span>`).join('')}</div>
      </div>
      <div class="group-price"><div><span class="text-sm text-[color:var(--text-muted)]">${escapeHtml(x('grTotal'))}</span><b id="groupTotal">${escapeHtml(formatPriceKzt(n * groupPrice(n)))}</b></div>
        <span id="groupEach" class="text-[15px] text-[color:var(--text-primary)]">${escapeHtml(xf('grEach', { each: formatPriceKzt(groupPrice(n)) }))}</span></div>
      ${check('groupConsent', x('grConsent'))}
      ${errorLine()}
      <button type="submit" class="btn-primary-classic w-full"${busyAttr()}>${escapeHtml(x('grCreateBtn'))}</button>
      <p class="text-sm text-[color:var(--text-muted)]">${escapeHtml(x('grCreateHint'))}</p>
    </form>
    ${visibleToGroup()}`;
}

function renderInvite(): string {
  const g = ui.group;
  const home = `<a href="/" data-navigate="landing" class="btn-classic">${escapeHtml(x('errorHome'))}</a>`;
  if (!g) return `${heading(x('grTitle'))}<div class="classic-box space-y-3"><p class="text-base">${escapeHtml(x('grNotFound'))}</p>${home}</div>`;
  const head = `<div><p class="text-sm text-[color:var(--text-muted)]">${escapeHtml(x('grInviteOver'))}</p>${heading(g.name)}</div>`;
  if (state.currentUser?.groupId) {
    return `${head}<div class="classic-box space-y-3"><p class="text-base">${escapeHtml(x('grOther'))}</p>
      <button type="button" data-action="group-mine" class="btn-primary-classic">${escapeHtml(x('grOpenMine'))}</button></div>`;
  }
  const back = g.memberIds.includes(myId());
  const full = !back && g.memberIds.length >= g.size;
  const facts = `<div class="classic-box"><dl class="group-facts">
      <div><dt>${escapeHtml(x('grSeats'))}</dt><dd>${escapeHtml(xf('grOf', { n: g.memberIds.length, total: g.size }))}</dd></div>
      <div><dt>${escapeHtml(x('navPayment'))}</dt><dd>${escapeHtml(g.paidUntil > Date.now() ? xf('grPaidUntil', { date: fmtDate(g.paidUntil) }) : x('grNotPaid'))}</dd></div>
    </dl></div>`;
  if (full) return `${head}${facts}<div class="classic-box space-y-3"><p class="text-base">${escapeHtml(x('grFull'))}</p>${home}</div>`;
  return `${head}${facts}${visibleToGroup()}
    <div class="space-y-3">
      ${check('groupHidden', x('grHide'))}
      ${check('groupConsent', x('grConsent'))}
      ${errorLine()}
      <button type="button" data-action="group-join" class="btn-primary-classic w-full"${busyAttr()}>${escapeHtml(x('grJoinBtn'))}</button>
    </div>`;
}

// ---------- рейтинг групп ----------
// Иконки Lucide (ISC): users, trophy, user-plus
const TAB_ICONS: Record<GroupTab, string> = {
  mine: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  all: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  invite: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="22" x2="16" y1="11" y2="11"/>',
};

const freeSeats = (g: Group): number => Math.max(0, g.size - g.memberIds.length);

/** Кнопки вверху раздела. */
function renderTabs(g: Group | null): string {
  const tab = (id: GroupTab, label: string) =>
    `<button type="button" data-action="group-tab" data-tab="${id}" class="group-tab" aria-pressed="${ui.tab === id}"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${TAB_ICONS[id]}</svg><span>${escapeHtml(label)}</span></button>`;
  return `<div class="group-tabs">${tab('mine', x(g ? 'grTitle' : 'grCreateTitle'))}${tab('all', x('grAllTitle'))}${g && freeSeats(g) ? tab('invite', x('grTabInvite')) : ''}</div>`;
}

const score = (r: RatedGroup): string => perMember(r).toLocaleString(state.locale === 'en' ? 'en-US' : 'ru-RU', { maximumFractionDigits: 1 });

/** Строка над таблицей: где своя группа и сколько не хватает до места выше. */
function myPlace(view: RatingView, hasGroup: boolean): string {
  if (!hasGroup) {
    return `<p>${escapeHtml(x('grAllNoGroup'))}</p><button type="button" data-action="group-tab" data-tab="mine" class="btn-primary-classic">${escapeHtml(x('grCreateBtn'))}</button>`;
  }
  if (view.mineHidden) return `<p>${escapeHtml(x('grAllHidden'))}</p>`;
  const m = view.mine;
  if (!m) return `<p>${escapeHtml(x('grAllZero'))}</p><a href="/collections/" data-navigate="collections" class="btn-primary-classic">${escapeHtml(x('grSolve'))}</a>`;
  const above = view.top.filter((r) => r.rank > m.rank).pop();
  const gap = above ? { ...above, rank: above.rank - m.rank } : null;
  return `<b class="group-place">${m.place}</b><div><p class="font-bold">${escapeHtml(x('grAllMine'))}</p>
      <p class="text-sm text-[color:var(--text-muted)]">${escapeHtml(above && gap ? xf('grAllNext', { p: above.place, n: score(gap) }) : x('grAllFirst'))}</p></div>`;
}

function ratingRow(r: RatedGroup, mineId: string, best: number): string {
  const mine = r.id === mineId;
  const meta = [xf('grPeople', { n: r.members }), ...(r.pct === null ? [] : [xf('grAllPct', { n: r.pct })]), ...(mine ? [x('grAllYours')] : [])].join(' · ');
  return `<li class="${r.place === 1 ? 'first' : ''}${mine ? ' me' : ''}">
      <span class="place">${r.place}</span>
      <div class="name"><b>${escapeHtml(r.name)}</b><span>${escapeHtml(meta)}</span></div>
      <span class="score">${score(r)}</span>
      <i aria-hidden="true" style="--w:${(perMember(r) / best).toFixed(3)}"></i></li>`;
}

function renderRating(hasGroup: boolean): string {
  const days = Math.max(1, Math.ceil((weekEndsAt(Date.now()) - Date.now()) / DAY));
  const head = heading(x('grAllTitle'), xf('grDaysLeft', { n: days }));
  if (ui.ratingError) {
    return `${head}<div class="classic-box space-y-3"><p class="text-sm text-red-700 dark:text-red-300" role="alert">${escapeHtml(ui.ratingError)}</p>
      <button type="button" data-action="group-rating-reload" class="btn-classic">${escapeHtml(x('errorRetry'))}</button></div>`;
  }
  const view = ui.rating;
  if (!view) return `${head}<p class="text-[15px] text-[color:var(--text-muted)]">${escapeHtml(x('pfLoading'))}</p>`;
  const { top, mine } = view;
  const mineId = mine?.id || '';
  const best = Math.max(...top.map(perMember), 0.1);
  const outside = mine && !top.some((r) => r.id === mineId);
  const list = top.length
    ? `<section class="classic-box space-y-3">
        <div class="flex justify-between gap-3 text-[13px] text-[color:var(--text-muted)]"><span>${escapeHtml(x('grAllColName'))}</span><span>${escapeHtml(x('grAllColScore'))}</span></div>
        <ol class="group-rating">${top.map((r) => ratingRow(r, mineId, best)).join('')}${outside ? `<li class="gap" aria-hidden="true">· · ·</li>${ratingRow(mine, mineId, best)}` : ''}</ol>
        <p class="text-[13px] text-[color:var(--text-muted)]">${escapeHtml(x('grAllRules'))}</p>
      </section>`
    : `<div class="classic-box"><p class="text-base">${escapeHtml(x('grAllEmpty'))}</p></div>`;
  return `${head}<div class="classic-box group-mine-place">${myPlace(view, hasGroup)}</div>${list}`;
}

function renderGoal(ranked: RankedMember[]): string {
  const { done, goal } = groupGoal(ranked);
  const days = Math.max(1, Math.ceil((weekEndsAt(Date.now()) - Date.now()) / DAY));
  const mine = ranked.find((m) => m.uid === myId())?.points || 0;
  const scale = Math.max(goal, done, 1);
  const parts = ranked
    .filter((m) => m.points > 0)
    .map((m) => `<i${m.uid === myId() ? ' class="me"' : ''} style="width:${((m.points / scale) * 100).toFixed(2)}%" title="${escapeAttr(`${m.name}: ${m.points}`)}"></i>`)
    .join('');
  return `<section class="classic-box">
      <div class="flex flex-wrap items-baseline justify-between gap-2"><h2 class="font-bold text-base">${escapeHtml(x('grGoal'))}</h2>
        <span class="text-sm text-[color:var(--text-muted)]">${escapeHtml(xf('grDaysLeft', { n: days }))}</span></div>
      <div class="group-bar" role="img" aria-label="${escapeAttr(xf('grOf', { n: done, total: goal }))}">${parts}</div>
      <div class="flex flex-wrap items-baseline justify-between gap-x-3"><b class="text-xl tabular-nums">${escapeHtml(xf('grOf', { n: done.toLocaleString('ru-RU'), total: goal.toLocaleString('ru-RU') }))}</b>
        <span class="text-sm text-[color:var(--text-muted)]">${escapeHtml(x('grTogether'))}</span></div>
      <p class="text-sm text-[color:var(--text-muted)] mt-1">${escapeHtml(done >= goal ? x('grGoalDone') : xf('grMine', { n: mine }))}</p>
    </section>`;
}

function renderTable(g: Group, ranked: RankedMember[]): string {
  const canRemove = g.ownerId === myId() && g.paidUntil < Date.now();
  const meIdx = ranked.findIndex((m) => m.uid === myId());
  const full = ui.showAll || ranked.length <= 4;
  const rows = full ? ranked : ranked.filter((_, i) => i < 3 || i === meIdx);
  const pct = (m: RankedMember, v: number | null) => (m.hidden ? `<span class="group-hidden">${escapeHtml(x('grHiddenCell'))}</span>` : v === null ? '' : `${v}%`);
  const html = rows
    .map((m) => {
      const mine = m.uid === myId();
      const gap = !full && mine && meIdx > 3 ? `<tr class="gap" aria-hidden="true"><td colspan="5">· · ·</td></tr>` : '';
      const remove = full && canRemove && !mine
        ? `<button type="button" class="group-remove" data-action="group-remove" data-uid="${escapeAttr(m.uid)}" data-name="${escapeAttr(m.name)}">${escapeHtml(x('grRemove'))}</button>` : '';
      return `${gap}<tr${mine ? ' class="me"' : ''}><td>${m.place || ''}</td><td class="name"><span>${escapeHtml(mine ? x('grYou') : m.name)}</span>${remove}</td><td class="pts">${m.points}</td><td>${pct(m, m.pct)}</td><td>${pct(m, m.examPct)}</td></tr>`;
    })
    .join('');
  const me = ranked[meIdx];
  const above = me ? ranked.filter((m) => m.points > me.points).pop() : undefined;
  const hint = above ? xf('grNext', { p: above.place, n: above.points - me.points }) : me?.points ? x('grFirst') : x('grNobody');
  return `<section class="classic-box space-y-3">
      <table class="group-table"><thead><tr><th>№</th><th class="name">${escapeHtml(x('grColName'))}</th><th>${escapeHtml(x('grColPoints'))}</th><th>${escapeHtml(x('grColPct'))}</th><th>${escapeHtml(t('navExam'))}</th></tr></thead><tbody>${html}</tbody></table>
      <p class="text-sm text-[color:var(--text-muted)]">${escapeHtml(hint)}</p>
      ${ranked.length > 4 ? `<button type="button" data-action="group-toggle" class="btn-classic w-full">${escapeHtml(x(ui.showAll ? 'grCollapse' : 'grShowAll'))}</button>` : ''}
      <p class="text-[13px] text-[color:var(--text-muted)]">${escapeHtml(x('grRules'))}</p>
    </section>`;
}

const groupLink = (g: Group): string => `${location.origin}/group/?id=${g.id}`;

function renderInviteLink(g: Group): string {
  const link = groupLink(g);
  // места: занятые закрашены
  const seats = Array.from({ length: g.size }, (_, i) => `<i${i < g.memberIds.length ? ' class="on"' : ''}></i>`).join('');
  const share = typeof navigator.share === 'function' ? `<button type="button" class="btn-primary-classic w-full" data-action="group-share">${escapeHtml(x('grShare'))}</button>` : '';
  return `${heading(x('grLinkTitle'), xf('grLinkText', { n: freeSeats(g) }))}
    <section class="classic-box space-y-4">
      <div><div class="group-seats" aria-hidden="true">${seats}</div><p class="text-sm text-[color:var(--text-muted)] mt-2">${escapeHtml(xf('grSeatsOf', { n: g.memberIds.length, total: g.size }))}</p></div>
      ${share}
      <div class="flex flex-wrap items-center gap-2"><input type="text" id="groupLink" readonly class="classic-input group-link" value="${escapeAttr(link)}" aria-label="${escapeAttr(x('grLinkTitle'))}" />
        <button type="button" class="${share ? 'btn-classic' : 'btn-primary-classic'}" data-action="copy-payment" data-copy="${escapeAttr(link)}">${escapeHtml(x('payCopy'))}</button></div>
    </section>`;
}

/** Оплата: старший видит QR и сумму за всех, остальные — статус. */
function renderPay(g: Group): string {
  const paid = g.paidUntil > Date.now();
  const owner = g.ownerId === myId();
  if (g.payStatus === 'pending') return `<div class="pay-req-status is-pending">${escapeHtml(x('grPayPending'))}</div>`;
  if (!owner) {
    return paid ? '' : `<div class="classic-box text-base">${escapeHtml(xf('grPayOwner', { name: ui.cards[g.ownerId]?.name || x('grOwner') }))}</div>`;
  }
  if (paid && g.paidUntil - Date.now() > RENEW_DAYS * DAY) return '';
  const sum = formatPriceKzt(g.amount);
  const steps = [x('payQrStep1'), x('payQrStep2'), xf('payQrStep3', { amount: sum }), x('grPayStep4')];
  return `<section class="classic-box space-y-4">
      <div><h2 class="font-bold text-base">${escapeHtml(x(paid ? 'grPayRenew' : 'grPayTitle'))}</h2><p class="text-sm text-[color:var(--text-muted)]">${escapeHtml(xf('grPayText', { n: g.size }))}</p></div>
      ${g.payStatus === 'rejected' ? `<div class="pay-req-status is-rejected">${escapeHtml(x('grPayRejected'))}</div>` : ''}
      <div class="pay-qr">
        <img src="${escapeAttr(KASPI_QR_SRC)}" alt="${escapeAttr(x('payQrAlt'))}" class="pay-qr-img" width="240" height="240" />
        <div class="pay-qr-info">
          <div class="text-sm text-[color:var(--text-muted)]">${escapeHtml(x('payQrExactly'))}</div>
          <div class="pay-qr-amount"><span class="pay-qr-sum">${escapeHtml(sum)}</span><button type="button" class="btn-classic pay-copy" data-action="copy-payment" data-copy="${g.amount}">${escapeHtml(x('payCopy'))}</button></div>
          <p class="pay-qr-warn">${escapeHtml(x('grPayWarn'))}</p>
          <ol class="pay-steps">${steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ol>
        </div>
      </div>
      <button type="button" data-action="group-pay" class="btn-primary-classic pay-request-btn"${busyAttr()}>${escapeHtml(x('payReqBtn'))}</button>
    </section>`;
}

function renderMine(g: Group): string {
  const ranked = rankMembers(ui.cards);
  const paid = g.paidUntil > Date.now();
  const sub = `${xf('grSeatsOf', { n: g.memberIds.length, total: g.size })}. ${paid ? xf('grSubUntil', { date: fmtDate(g.paidUntil) }) : x('grNotPaidYet')}`;
  return `${heading(g.name, sub)}
    ${errorLine()}
    ${paid ? '' : renderPay(g)}
    ${renderGoal(ranked)}
    ${renderTable(g, ranked)}
    <a href="/collections/" data-navigate="collections" class="btn-primary-classic w-full">${escapeHtml(x('grSolve'))}</a>
    ${paid ? renderPay(g) : ''}
    <div class="flex flex-wrap items-center justify-between gap-3">
      ${check('groupHideMine', x('grHide'), ui.cards[myId()]?.hidden, 'group-hide')}
      <button type="button" data-action="group-leave" class="text-link text-sm"${busyAttr()}>${escapeHtml(x('grLeave'))}</button>
    </div>`;
}

// ---------- действия ----------
const checked = (id: string): boolean => Boolean((document.getElementById(id) as HTMLInputElement | null)?.checked);

/** Выполнить запись: кнопки выключены, ошибка — на странице, потом свежие данные. */
async function run(fn: () => Promise<unknown>): Promise<boolean> {
  if (ui.busy) return false;
  ui.busy = true;
  ui.error = '';
  root()?.querySelectorAll<HTMLButtonElement>('button').forEach((b) => { b.disabled = true; });
  try {
    await fn();
    ui.busy = false;
    // состав или название изменились: рейтинг прочитаем заново
    forgetRating();
    ui.rating = null;
    renderLandingHeader();
    await load();
    return true;
  } catch (e) {
    ui.busy = false;
    ui.error = errText(e);
    drawGroup();
    return false;
  }
}

function showError(text: string): void {
  // Форму не перерисовываем, чтобы не стереть введённое: сообщение — перед кнопкой.
  ui.error = text;
  const el = root();
  el?.querySelector('[data-group-error]')?.remove();
  const btn = el?.querySelector('[type="submit"], [data-action="group-join"]');
  btn?.insertAdjacentHTML('beforebegin', `<div data-group-error>${errorLine()}</div>`);
}

export async function submitCreateGroup(): Promise<void> {
  const name = (document.getElementById('groupName') as HTMLInputElement | null)?.value.trim() || '';
  const size = Number((document.getElementById('groupSize') as HTMLInputElement | null)?.value);
  ui.name = name;
  if (!name) return showError(x('grNameNeed'));
  if (!checked('groupConsent')) return showError(x('grConsentNeed'));
  if (await run(() => createGroup(name, size))) track('group_create', { size });
}

export async function handleGroupAction(action: string, el: HTMLElement): Promise<void> {
  const g = ui.group;
  if (action === 'group-reload') void load();
  else if (action === 'group-tab') {
    ui.tab = el.dataset.tab === 'all' || el.dataset.tab === 'invite' ? el.dataset.tab : 'mine';
    drawGroup();
    root()?.querySelector<HTMLElement>(`.group-tabs [data-tab="${ui.tab}"]`)?.focus({ preventScroll: true });
    if (ui.tab === 'all') void loadRating();
  } else if (action === 'group-share' && g) {
    // окно «Поделиться» телефона; закрыли его - это не ошибка
    await navigator.share({ title: g.name, text: xf('grShareText', { name: g.name }), url: groupLink(g) }).catch(() => {});
  } else if (action === 'group-rating-reload') void loadRating(true);
  else if (action === 'group-toggle') {
    ui.showAll = !ui.showAll;
    drawGroup();
  } else if (action === 'group-mine') {
    state.groupInvite = '';
    syncUrl();
    void load();
  } else if (action === 'group-join') {
    if (!checked('groupConsent')) return showError(x('grConsentNeed'));
    const id = state.groupInvite;
    const hidden = checked('groupHidden');
    if (await run(() => joinGroup(id, hidden))) {
      state.groupInvite = '';
      syncUrl();
      track('group_join');
    }
  } else if (action === 'group-hide') {
    const hidden = (el as HTMLInputElement).checked;
    await run(() => publishMyCard(hidden));
  } else if (action === 'group-pay' && g) {
    const ok = await askConfirm({
      title: x('payReqConfirmTitle'), body: xf('payQrConfirmBody', { amount: formatPriceKzt(g.amount) }),
      okLabel: x('payReqConfirmOk'), cancelLabel: t('confirmCancel'),
    });
    if (ok && (await run(() => requestGroupPayment(g.id)))) track('payment_request', { value: g.amount, currency: 'KZT' });
  } else if (action === 'group-remove' && g) {
    const ok = await askConfirm({
      title: x('grRemoveTitle'), body: xf('grRemoveBody', { name: el.dataset.name || '' }), okLabel: x('grRemove'), cancelLabel: t('confirmCancel'),
    });
    if (ok) await run(() => removeMember(g.id, el.dataset.uid || ''));
  } else if (action === 'group-leave' && g) {
    const ok = await askConfirm({
      title: x('grLeaveTitle'), body: x(g.paidUntil > Date.now() ? 'grLeavePaid' : 'grLeaveBody'), okLabel: x('grLeave'), cancelLabel: t('confirmCancel'),
    });
    if (ok && (await run(() => leaveGroup()))) void navigateTo('landing', false);
  }
}
