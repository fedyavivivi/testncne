// Экран «Мой прогресс»: сводка, график симулятора, ведомость по сборникам, последние попытки.
// Данные — свои попытки из Firestore (src/app/stats.ts), читаются один раз за сеанс.
import { state } from '../../app/store.js';
import { applyLocale } from '../../components/layout/shell.js';
import { t, x, fmtDate, collectionTitle } from '../../shared/i18n/index.js';
import { escapeHtml } from '../../shared/utils/escape.js';
import { COLLECTION_SIZE } from '../../shared/config.js';
import { getSpecialtyCollections } from '../../shared/examRules.js';
import {
  loadMyAttempts, cachedAttempts, collectionStat, ratio, PASS_RATIO, type AttemptRecord, type CollectionStat,
} from '../../app/stats.js';
import { availableMistakes, mistakesButton } from '../mistakes/index.js';

/** x() с подстановкой {переменных}. */
function xf(key: string, vars: Record<string, string | number>): string {
  return x(key).replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

const pct = (c: number, t: number) => Math.round(ratio(c, t) * 100);

const STATUS_KEY: Record<CollectionStat['status'], string> = {
  passed: 'stPassed', started: 'stStarted', failed: 'stFailed', new: 'stNew',
};

/** Шкала из 50 делений (по вопросу на деление), закрашено — сколько верно в лучшей попытке. */
export function tickScale(correct: number, total: number): string {
  const filled = total > 0 ? Math.round((correct / total) * COLLECTION_SIZE) : 0;
  const w = (filled / COLLECTION_SIZE) * 100;
  return `<span class="tick-scale" role="img" aria-label="${correct} / ${total}"><span class="tick-scale-fill" style="clip-path:inset(0 ${100 - w}% 0 0)"></span></span>`;
}

export function statusLabel(s: CollectionStat['status']): string {
  return `<span class="pf-status pf-status-${s}">${escapeHtml(x(STATUS_KEY[s]))}</span>`;
}

function setRoot(html: string): void {
  const root = document.getElementById('profileRoot');
  if (root) root.innerHTML = html;
}

export function renderProfileScreen(): void {
  applyLocale();
  const who = document.getElementById('profileWho');
  if (who) who.textContent = state.isAuthenticated ? state.currentUser?.name || state.currentUserEmail : '';
  if (!state.isAuthenticated) {
    setRoot(`<div class="pf-panel space-y-3 max-w-[65ch]">
        <h2 class="text-[18px] font-bold text-[color:var(--text-primary)]">${escapeHtml(x('profileGuestTitle'))}</h2>
        <p class="text-[15px] text-[color:var(--text-muted)]">${escapeHtml(x('profileGuestText'))}</p>
        <div class="flex flex-wrap gap-2 pt-1">
          <button type="button" data-action="open-auth" data-mode="register" class="btn-primary-classic">${escapeHtml(x('signupHintCta'))}</button>
          <button type="button" data-action="open-auth" data-mode="login" class="btn-classic">${escapeHtml(t('login'))}</button>
        </div>
      </div>`);
    return;
  }
  const ready = cachedAttempts();
  if (ready) {
    draw(ready);
    return;
  }
  setRoot(`<p class="text-[15px] text-[color:var(--text-muted)]">${escapeHtml(x('pfLoading'))}</p>`);
  loadMyAttempts()
    .then((list) => {
      if (state.currentScreen === 'profile') draw(list);
    })
    .catch(() => {
      if (state.currentScreen === 'profile') setRoot(`<p class="text-[15px] text-[color:var(--text-muted)]">${escapeHtml(x('pfLoadError'))}</p>`);
    });
}

function draw(attempts: AttemptRecord[]): void {
  const cols = getSpecialtyCollections(state.activeSpecialtyId);
  const stats = cols.map((c) => ({ col: c, st: collectionStat(c.id, attempts) }));
  const exams = attempts.filter((a) => a.kind === 'exam');
  const passed = stats.filter((s) => s.st.status === 'passed').length;
  const avg = attempts.length
    ? Math.round((attempts.reduce((s, a) => s + ratio(a.correct, a.total), 0) / attempts.length) * 100)
    : 0;
  const bestExam = exams.reduce((m, a) => Math.max(m, pct(a.correct, a.total)), 0);

  const summary = `<dl class="pf-ledger">
      <div><dt>${escapeHtml(x('pfAttempts'))}</dt><dd>${attempts.length}</dd></div>
      <div><dt>${escapeHtml(x('pfPassed'))}</dt><dd>${passed}<small> / ${cols.length}</small></dd></div>
      <div><dt>${escapeHtml(x('pfAvg'))}</dt><dd>${attempts.length ? `${avg}<small> %</small>` : '—'}</dd></div>
      <div><dt>${escapeHtml(x('pfExamBest'))}</dt><dd>${exams.length ? `${bestExam}<small> %</small>` : '—'}</dd></div>
    </dl>`;

  // «Повторить мои ошибки»: список хранится в профиле, поэтому число известно без чтений Firestore.
  const mistakesN = availableMistakes().length;
  const mistakes = `<section class="pf-panel space-y-3">
      <div>
        <h2 class="pf-h2">${escapeHtml(x('mistakesTitle'))}</h2>
        <p class="pf-sub max-w-[65ch]">${escapeHtml(mistakesN ? xf('mistakesSub', { n: mistakesN }) : x('mistakesNoneYet'))}</p>
      </div>
      ${mistakesN ? `<div class="flex flex-wrap items-center gap-2">${mistakesButton('pfMistakesNotice', true)}</div>` : ''}
      <p id="pfMistakesNotice" class="hidden text-[13px] text-[color:var(--text-muted)]" role="status"></p>
    </section>`;

  const chart = `<section class="pf-panel space-y-3">
      <div>
        <h2 class="pf-h2">${escapeHtml(x('pfExamChart'))}</h2>
        <p class="pf-sub">${escapeHtml(x('pfExamChartSub'))}</p>
      </div>
      ${exams.length ? examChart(exams) + legend() : `<p class="text-[15px] text-[color:var(--text-muted)] max-w-[65ch]">${escapeHtml(x('pfExamEmpty'))}</p>`}
    </section>`;

  const rows = stats
    .map(({ col, st }) => {
      const title = collectionTitle(col);
      return `<tr>
        <td class="pf-col-name"><span class="block font-semibold text-[color:var(--text-primary)]">${escapeHtml(title)}</span>${tickScale(st.bestCorrect, st.bestTotal)}</td>
        <td class="pf-num">${st.count ? `${st.bestCorrect} / ${st.bestTotal}` : '—'}</td>
        <td class="pf-num pf-hide-sm">${st.count}</td>
        <td class="pf-num pf-hide-sm">${st.lastAt ? escapeHtml(fmtDate(st.lastAt)) : '—'}</td>
        <td>${statusLabel(st.status)}</td>
      </tr>`;
    })
    .join('');
  const table = `<section class="pf-panel space-y-3">
      <div class="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 class="pf-h2">${escapeHtml(x('pfColTable'))}</h2>
          <p class="pf-sub">${escapeHtml(x('pfColTableSub'))}</p>
        </div>
        <button type="button" data-navigate="collections" class="btn-classic">${escapeHtml(x('pfToCollections'))} →</button>
      </div>
      <div class="overflow-x-auto">
        <table class="pf-table">
          <thead><tr>
            <th>${escapeHtml(x('pfColName'))}</th><th class="pf-num">${escapeHtml(x('pfColBest'))}</th>
            <th class="pf-num pf-hide-sm">${escapeHtml(x('pfColCount'))}</th><th class="pf-num pf-hide-sm">${escapeHtml(x('pfColLast'))}</th>
            <th>${escapeHtml(x('pfColStatus'))}</th>
          </tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </section>`;

  const recentList = attempts.slice(-10).reverse();
  const recent = `<section class="pf-panel space-y-3">
      <h2 class="pf-h2">${escapeHtml(x('pfRecent'))}</h2>
      ${
        recentList.length
          ? `<ol class="pf-recent">${recentList
              .map((a) => {
                const p = pct(a.correct, a.total);
                return `<li>
                  <span class="pf-recent-date">${escapeHtml(fmtDate(a.createdAt))}</span>
                  <span class="pf-recent-kind">${escapeHtml(x(a.kind === 'exam' ? 'pfKindExam' : 'pfKindCollection'))}</span>
                  <span class="pf-recent-title">${escapeHtml(targetTitle(a))}</span>
                  <span class="pf-num ${p >= PASS_RATIO * 100 ? 'pf-ok' : 'pf-low'}">${a.correct} / ${a.total} · ${p} %</span>
                </li>`;
              })
              .join('')}</ol>`
          : `<p class="text-[15px] text-[color:var(--text-muted)]">${escapeHtml(x('pfRecentEmpty'))}</p>`
      }
    </section>`;

  setRoot(`<div class="space-y-6 pf-appear">${summary}${mistakes}${chart}${table}${recent}</div>`);
}

function targetTitle(a: AttemptRecord): string {
  if (a.kind === 'exam') {
    const b = state.examBundles.find((e) => e.id === a.targetId);
    return b ? b.title : x('pfKindExam');
  }
  const c = state.collections.find((e) => e.id === a.targetId);
  return c ? collectionTitle(c) : x('pfDeleted');
}

function legend(): string {
  return `<p class="pf-legend"><span class="pf-legend-pass" aria-hidden="true"></span>${escapeHtml(xf('pfPassLine', { p: Math.round(PASS_RATIO * 100) }))}<span class="pf-legend-dot pf-legend-ok" aria-hidden="true"></span>${escapeHtml(x('stPassed'))}<span class="pf-legend-dot pf-legend-low" aria-hidden="true"></span>${escapeHtml(x('stFailed'))}</p>`;
}

/** Линейный график процента правильных по попыткам симулятора (SVG, без библиотек). */
function examChart(exams: AttemptRecord[]): string {
  const list = exams.slice(-30); // последние 30 попыток — иначе точки слипаются
  const W = window.innerWidth < 640 ? 360 : 640; // на телефоне — узкая рамка, чтобы подписи не мельчили
  const H = 200;
  const padL = 40;
  const padR = 16;
  const padT = 12;
  const padB = 28;
  const iw = W - padL - padR;
  const ih = H - padT - padB;
  const xAt = (i: number) => padL + (list.length === 1 ? iw / 2 : (i / (list.length - 1)) * iw);
  const yAt = (p: number) => padT + ih - (p / 100) * ih;
  const passY = yAt(PASS_RATIO * 100);
  const grid = [0, 25, 50, 75, 100]
    .map((p) => `<line x1="${padL}" x2="${W - padR}" y1="${yAt(p)}" y2="${yAt(p)}" class="pf-grid"/><text x="${padL - 8}" y="${yAt(p) + 4}" class="pf-axis" text-anchor="end">${p}</text>`)
    .join('');
  const pts = list.map((a, i) => ({ x: xAt(i), y: yAt(pct(a.correct, a.total)), a }));
  const line = pts.length > 1 ? `<polyline points="${pts.map((p) => `${p.x},${p.y}`).join(' ')}" class="pf-line"/>` : '';
  const dots = pts
    .map((p) => {
      const v = pct(p.a.correct, p.a.total);
      return `<circle cx="${p.x}" cy="${p.y}" r="4" class="${v >= PASS_RATIO * 100 ? 'pf-dot-ok' : 'pf-dot-low'}"><title>${escapeHtml(fmtDate(p.a.createdAt))}: ${p.a.correct} / ${p.a.total} (${v} %)</title></circle>`;
    })
    .join('');
  const first = list[0];
  const last = list[list.length - 1];
  return `<svg viewBox="0 0 ${W} ${H}" class="pf-chart" role="img" aria-label="${escapeHtml(x('pfExamChart'))}">
      ${grid}
      <line x1="${padL}" x2="${W - padR}" y1="${passY}" y2="${passY}" class="pf-pass"/>
      ${line}${dots}
      <text x="${padL}" y="${H - 8}" class="pf-axis">${escapeHtml(fmtDate(first.createdAt))}</text>
      ${list.length > 1 ? `<text x="${W - padR}" y="${H - 8}" class="pf-axis" text-anchor="end">${escapeHtml(fmtDate(last.createdAt))}</text>` : ''}
    </svg>`;
}

export { xf };
