// Экран «Мой прогресс»: два одинаковых блока — «НЦНЭ» (симулятор, 150 вопросов) и «Мини-НЦНЭ» (сборники по 50)
// с порогом как на экзамене (75 из 150 = 50 %, в сборнике 25 из 50), ведомость по сборникам, последние попытки.
// Данные — свои попытки из Firestore (src/app/stats.ts), читаются один раз за сеанс.
import { state } from '../../app/store.js';
import { applyLocale } from '../../components/layout/shell.js';
import { t, x, fmtDate, collectionTitle } from '../../shared/i18n/index.js';
import { escapeHtml } from '../../shared/utils/escape.js';
import { COLLECTION_SIZE, EXAM_BUNDLE_SIZE, passScore, isPassed } from '../../shared/config.js';
import { getSpecialtyCollections } from '../../shared/examRules.js';
import {
  loadMyAttempts, cachedAttempts, collectionStat, ratio, trackSummary, PASS_RATIO, type AttemptRecord, type CollectionStat,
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
  const passedCols = stats.filter((s) => s.st.status === 'passed').length;

  // НЦНЭ и Мини-НЦНЭ — одинаковые блоки: последний результат, лучший, средний %, сколько раз выше порога, график.
  const tracks = `<div class="pf-tracks">
      ${trackPanel(attempts, 'exam')}
      ${trackPanel(attempts, 'collection', `${passedCols} / ${cols.length}`)}
    </div>`;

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
                  <span class="pf-num ${isPassed(a.correct, a.total) ? 'pf-ok' : 'pf-low'}">${a.correct} / ${a.total} · ${p} %</span>
                </li>`;
              })
              .join('')}</ol>`
          : `<p class="text-[15px] text-[color:var(--text-muted)]">${escapeHtml(x('pfRecentEmpty'))}</p>`
      }
    </section>`;

  setRoot(`<div class="space-y-6 pf-appear">${rulesNote()}${tracks}${mistakes}${table}${recent}</div>`);
}

function targetTitle(a: AttemptRecord): string {
  if (a.kind === 'exam') {
    const b = state.examBundles.find((e) => e.id === a.targetId);
    return b ? b.title : x('pfKindExam');
  }
  const c = state.collections.find((e) => e.id === a.targetId);
  return c ? collectionTitle(c) : x('pfDeleted');
}

/** Правила порога — одной строкой над блоками. */
function rulesNote(): string {
  return `<p class="pf-rules">${escapeHtml(xf('pfRules', { n: EXAM_BUNDLE_SIZE, pass: passScore(EXAM_BUNDLE_SIZE), p: Math.round(PASS_RATIO * 100), cn: COLLECTION_SIZE, cpass: passScore(COLLECTION_SIZE) }))}</p>`;
}

/** Результат попытки: «82 / 150 · 55 %» и отметка порога. */
function scoreLine(a: AttemptRecord): string {
  const ok = isPassed(a.correct, a.total);
  return `<span class="pf-num">${a.correct} / ${a.total}</span> <span class="pf-num ${ok ? 'pf-ok' : 'pf-low'}">${pct(a.correct, a.total)} %</span>`;
}

/** Блок «НЦНЭ» или «Мини-НЦНЭ»: одинаковые показатели и график с одной линией порога (50 %). */
function trackPanel(attempts: AttemptRecord[], kind: AttemptRecord['kind'], colsPassed?: string): string {
  const sum = trackSummary(attempts, kind);
  const isExam = kind === 'exam';
  const total = isExam ? EXAM_BUNDLE_SIZE : COLLECTION_SIZE;
  const head = `<div>
      <h2 class="pf-h2">${escapeHtml(x(isExam ? 'pfTrackExam' : 'pfTrackMini'))}</h2>
      <p class="pf-sub">${escapeHtml(xf('pfTrackSub', { n: total, pass: passScore(total), p: Math.round(PASS_RATIO * 100) }))}</p>
    </div>`;
  if (!sum.count) {
    return `<section class="pf-panel space-y-3">${head}
      <p class="text-[15px] text-[color:var(--text-muted)] max-w-[65ch]">${escapeHtml(x(isExam ? 'pfExamEmpty' : 'pfMiniEmpty'))}</p>
      <button type="button" data-navigate="${isExam ? 'exam' : 'collections'}" class="btn-classic">${escapeHtml(x(isExam ? 'pfToExam' : 'pfToCollections'))} →</button>
    </section>`;
  }
  const last = sum.last as AttemptRecord;
  const best = sum.best as AttemptRecord;
  const verdict = isPassed(last.correct, last.total)
    ? `<span class="pf-verdict pf-verdict-ok">${escapeHtml(x('pfAbove'))}</span>`
    : `<span class="pf-verdict pf-verdict-low">${escapeHtml(xf('pfBelow', { n: Math.max(0, passScore(last.total) - last.correct) }))}</span>`;
  const list = attempts.filter((a) => a.kind === kind && a.total > 0).sort((a, b) => a.createdAt - b.createdAt);
  return `<section class="pf-panel space-y-4">
      ${head}
      <div class="pf-track-last">
        <span class="pf-track-label">${escapeHtml(x('pfLast'))}</span>
        <span class="pf-track-score">${last.correct}<small> / ${last.total}</small></span>
        <span class="pf-track-pct ${isPassed(last.correct, last.total) ? 'pf-ok' : 'pf-low'}">${pct(last.correct, last.total)} %</span>
        ${verdict}
      </div>
      <dl class="pf-track-stats">
        <div><dt>${escapeHtml(x('pfBest'))}</dt><dd>${scoreLine(best)}</dd></div>
        <div><dt>${escapeHtml(x('pfAvgPct'))}</dt><dd><span class="pf-num">${sum.avgPct} %</span></dd></div>
        <div><dt>${escapeHtml(x('pfAboveCount'))}</dt><dd><span class="pf-num">${sum.passedCount} / ${sum.count}</span></dd></div>
        ${colsPassed
          ? `<div><dt>${escapeHtml(x('pfColsPassed'))}</dt><dd><span class="pf-num">${colsPassed}</span></dd></div>`
          : `<div><dt>${escapeHtml(x('pfAttemptsCount'))}</dt><dd><span class="pf-num">${sum.count}</span></dd></div>`}
      </dl>
      ${resultChart(list, x(isExam ? 'pfTrackExam' : 'pfTrackMini'))}
      ${legend()}
    </section>`;
}

function legend(): string {
  return `<p class="pf-legend"><span class="pf-legend-pass" aria-hidden="true"></span>${escapeHtml(xf('pfPassLine', { p: Math.round(PASS_RATIO * 100) }))}<span class="pf-legend-dot pf-legend-ok" aria-hidden="true"></span>${escapeHtml(x('stPassed'))}<span class="pf-legend-dot pf-legend-low" aria-hidden="true"></span>${escapeHtml(x('stFailed'))}</p>`;
}

/** Линейный график процента правильных по попыткам (SVG, без библиотек). Шкала и линия порога — одни для обоих блоков. */
function resultChart(all: AttemptRecord[], label: string): string {
  const list = all.slice(-30); // последние 30 попыток — иначе точки слипаются
  const W = 360; // блоки стоят рядом — график узкий, растягивается по ширине блока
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
      return `<circle cx="${p.x}" cy="${p.y}" r="4" class="${isPassed(p.a.correct, p.a.total) ? 'pf-dot-ok' : 'pf-dot-low'}"><title>${escapeHtml(fmtDate(p.a.createdAt))}: ${p.a.correct} / ${p.a.total} (${v} %)</title></circle>`;
    })
    .join('');
  const first = list[0];
  const last = list[list.length - 1];
  return `<svg viewBox="0 0 ${W} ${H}" class="pf-chart" role="img" aria-label="${escapeHtml(label)}">
      ${grid}
      <line x1="${padL}" x2="${W - padR}" y1="${passY}" y2="${passY}" class="pf-pass"/>
      ${line}${dots}
      <text x="${padL}" y="${H - 8}" class="pf-axis">${escapeHtml(fmtDate(first.createdAt))}</text>
      ${list.length > 1 ? `<text x="${W - padR}" y="${H - 8}" class="pf-axis" text-anchor="end">${escapeHtml(fmtDate(last.createdAt))}</text>` : ''}
    </svg>`;
}

export { xf };
