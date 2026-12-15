// Экран «Мой прогресс»: два одинаковых блока — «НЦНЭ» (симулятор, 150 вопросов) и «Мини-НЦНЭ» (тесты по 20)
// с порогом как на экзамене (75 из 150 = 50 %, в Мини-НЦНЭ 10 из 20), ведомость по сборникам, последние попытки.
// Данные — свои попытки из Firestore (src/app/stats.ts), читаются один раз за сеанс.
import { state } from '../../app/store.js';
import { applyLocale } from '../../components/layout/shell.js';
import { t, x, fmtDate, collectionTitle } from '../../shared/i18n/index.js';
import { escapeHtml } from '../../shared/utils/escape.js';
import { MINI_TEST_SIZE, EXAM_BUNDLE_SIZE, passScore, isPassed } from '../../shared/config.js';
import { getSpecialtyCollections } from '../../shared/examRules.js';
import {
  loadMyAttempts, cachedAttempts, collectionStat, setsStat, ratio, trackSummary, PASS_RATIO, type AttemptRecord, type CollectionStat,
} from '../../app/stats.js';
import { mixedSets, spine, subjectChapters } from '../collections/contents.js';
import { isCustomTarget } from '../../shared/subjectSets.js';
import { availableMistakes, mistakesButton, availableBookmarks, bookmarksButton } from '../mistakes/index.js';
import { remindersPanel } from './reminders.js';
import { currentSignInMethod, deleteMyAccount, BackendError } from '../../app/backend.js';
import { errorText } from '../../app/session.js';
import { navigateTo } from '../../app/router.js';
import { askConfirm, openInfoModal } from '../../components/layout/shell.js';
import { isStandalone, canPromptInstall, isIOS, onInstallChange } from '../../app/pwa.js';

// Браузер разрешил установку, пока открыт профиль, — показать кнопку «Установить».
onInstallChange(() => {
  if (state.currentScreen === 'profile') renderProfileScreen();
});

/** x() с подстановкой {переменных}. */
function xf(key: string, vars: Record<string, string | number>): string {
  return x(key).replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

const pct = (c: number, t: number) => Math.round(ratio(c, t) * 100);

const STATUS_KEY: Record<CollectionStat['status'], string> = {
  passed: 'stPassed', started: 'stStarted', failed: 'stFailed', new: 'stNew',
};

/** Шкала из 20 делений (по вопросу на деление), закрашена доля верных в лучшей попытке (старые попытки были по 50). */
export function tickScale(correct: number, total: number): string {
  const filled = total > 0 ? Math.round((correct / total) * MINI_TEST_SIZE) : 0;
  const w = (filled / MINI_TEST_SIZE) * 100;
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
          <a href="/register/" data-action="open-auth" data-mode="register" class="btn-primary-classic">${escapeHtml(x('signupHintCta'))}</a>
          <a href="/login/" data-action="open-auth" data-mode="login" class="btn-classic">${escapeHtml(t('login'))}</a>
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

  // Предметы: строка на предмет, иначе в таблице было бы полторы сотни сборников
  const chapters = [...subjectChapters(), { key: 'all', title: x('miniTabAll'), sets: mixedSets() }].filter((c) => c.sets.length);
  const subjectRows = chapters.map((c) => {
    const st = setsStat(c.sets, attempts);
    return `<tr>
        <td class="pf-col-name"><span class="block font-semibold text-[color:var(--text-primary)]">${escapeHtml(c.title)}</span>${spine(c.sets, attempts)}</td>
        <td class="pf-num">${st.passed} / ${c.sets.length}</td>
        <td class="pf-num">${st.attempts ? `${st.pct} %` : '-'}</td>
        <td class="pf-num pf-hide-sm">${st.attempts}</td>
        <td class="pf-num pf-hide-sm">${st.lastAt ? escapeHtml(fmtDate(st.lastAt)) : '-'}</td>
      </tr>`;
  }).join('');
  const rows = chapters.length ? subjectRows : stats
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
          <h2 class="pf-h2">${escapeHtml(x(chapters.length ? 'pfSubjTable' : 'pfColTable'))}</h2>
          <p class="pf-sub">${escapeHtml(x(chapters.length ? 'pfSubjTableSub' : 'pfColTableSub'))}</p>
        </div>
        <a href="/collections/" data-navigate="collections" class="btn-classic">${escapeHtml(x('pfToCollections'))} →</a>
      </div>
      <div class="overflow-x-auto">
        <table class="pf-table">
          <thead><tr>${chapters.length ? `
            <th>${escapeHtml(x('pfSubjName'))}</th><th class="pf-num">${escapeHtml(x('pfSubjPassed'))}</th><th class="pf-num">${escapeHtml(x('pfSubjPct'))}</th>
            <th class="pf-num pf-hide-sm">${escapeHtml(x('pfColCount'))}</th><th class="pf-num pf-hide-sm">${escapeHtml(x('pfColLast'))}</th>` : `
            <th>${escapeHtml(x('pfColName'))}</th><th class="pf-num">${escapeHtml(x('pfColBest'))}</th>
            <th class="pf-num pf-hide-sm">${escapeHtml(x('pfColCount'))}</th><th class="pf-num pf-hide-sm">${escapeHtml(x('pfColLast'))}</th>
            <th>${escapeHtml(x('pfColStatus'))}</th>`}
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

  setRoot(`<div class="space-y-6 pf-appear">${rulesNote()}${tracks}${mistakes}${bookmarksPanel()}${table}${recent}${remindersPanel()}${installPanel()}${accountPanel()}</div>`);
}

function targetTitle(a: AttemptRecord): string {
  if (a.kind === 'exam') {
    const b = state.examBundles.find((e) => e.id === a.targetId);
    return b ? b.title : x('pfKindExam');
  }
  if (isCustomTarget(a.targetId)) return x('miniCustomTitle');
  const mini = state.miniSets.find((e) => e.id === a.targetId);
  if (mini) return collectionTitle(mini);
  // Сборники, которые были до деления по предметам
  const old = state.oldSets.find((e) => e.id === a.targetId);
  if (old) return `${collectionTitle(old)} (${x('pfOldMini')})`;
  // Сборник предмета, который админ скрыл: показываем хотя бы предмет
  const subj = state.collections.find((e) => e.subject && a.targetId.startsWith(`${e.id}~`));
  if (subj) return collectionTitle(subj);
  // Попытка в сборнике базы, когда они были по 50: номера с нынешними не совпадают, поэтому помечаем
  const c = state.collections.find((e) => e.id === a.targetId);
  return c ? `${collectionTitle(c)} (${x('pfOldSet')})` : x('pfDeleted');
}

/** Правила порога — одной строкой над блоками. */
function rulesNote(): string {
  return `<p class="pf-rules">${escapeHtml(xf('pfRules', { n: EXAM_BUNDLE_SIZE, pass: passScore(EXAM_BUNDLE_SIZE), p: Math.round(PASS_RATIO * 100), cn: MINI_TEST_SIZE, cpass: passScore(MINI_TEST_SIZE) }))}</p>`;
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
  const total = isExam ? EXAM_BUNDLE_SIZE : MINI_TEST_SIZE;
  const head = `<div>
      <h2 class="pf-h2">${escapeHtml(x(isExam ? 'pfTrackExam' : 'pfTrackMini'))}</h2>
      <p class="pf-sub">${escapeHtml(xf('pfTrackSub', { n: total, pass: passScore(total), p: Math.round(PASS_RATIO * 100) }))}</p>
    </div>`;
  if (!sum.count) {
    return `<section class="pf-panel space-y-3">${head}
      <p class="text-[15px] text-[color:var(--text-muted)] max-w-[65ch]">${escapeHtml(x(isExam ? 'pfExamEmpty' : 'pfMiniEmpty'))}</p>
      <a href="/${isExam ? 'exam' : 'collections'}/" data-navigate="${isExam ? 'exam' : 'collections'}" class="btn-classic">${escapeHtml(x(isExam ? 'pfToExam' : 'pfToCollections'))} →</a>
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

// ---------- закладки ----------
function bookmarksPanel(): string {
  const n = availableBookmarks().length;
  const notes = Object.keys(state.currentUser?.notes || {}).length;
  return `<section class="pf-panel space-y-3">
      <div>
        <h2 class="pf-h2">${escapeHtml(x('bookmarksTitle'))}</h2>
        <p class="pf-sub max-w-[65ch]">${escapeHtml(n ? xf('bookmarksSub', { n, notes }) : x('bookmarksNoneYet'))}</p>
      </div>
      ${n ? `<div class="flex flex-wrap items-center gap-2">${bookmarksButton('pfBookmarksNotice', true)}</div>` : ''}
      <p id="pfBookmarksNotice" class="hidden text-[13px] text-[color:var(--text-muted)]" role="status"></p>
    </section>`;
}

// ---------- приложение на телефон ----------
function installPanel(): string {
  if (isStandalone()) return '';
  const text = canPromptInstall() ? x('installSub') : x(isIOS() ? 'installHowIos' : 'installSubManual');
  return `<section class="pf-panel space-y-3">
      <div>
        <h2 class="pf-h2">${escapeHtml(x('installTitle'))}</h2>
        <p class="pf-sub max-w-[65ch]">${escapeHtml(text)}</p>
      </div>
      ${canPromptInstall() ? `<button type="button" data-action="install-app" class="btn-primary-classic">${escapeHtml(x('installBtn'))}</button>` : ''}
    </section>`;
}

// ---------- удаление аккаунта ----------
function accountPanel(): string {
  const admin = state.currentUser?.role === 'admin';
  const google = currentSignInMethod() === 'google';
  return `<section class="pf-panel pf-danger space-y-3">
      <div>
        <h2 class="pf-h2">${escapeHtml(x('accountDeleteTitle'))}</h2>
        <p class="pf-sub max-w-[65ch]">${escapeHtml(x(admin ? 'accountDeleteAdmin' : 'accountDeleteSub'))}</p>
      </div>
      ${admin ? '' : `<div class="flex flex-wrap items-center gap-2">
        ${google ? '' : `<input id="deletePassword" type="password" autocomplete="current-password" class="classic-input" placeholder="${escapeHtml(x('accountDeletePassword'))}" aria-label="${escapeHtml(x('accountDeletePassword'))}" />`}
        <button type="button" data-action="delete-account" class="btn-classic pf-danger-btn">${escapeHtml(x('accountDeleteBtn'))}</button>
      </div>`}
      <p id="accountDeleteNotice" class="hidden text-[13px] text-[color:var(--text-muted)]" role="status"></p>
    </section>`;
}

let deleting = false;

/** «Удалить аккаунт»: подтверждение → повторный вход (пароль или Google) → удаление → на главную. */
export async function deleteAccount(): Promise<void> {
  if (deleting || !state.isAuthenticated) return;
  const notice = document.getElementById('accountDeleteNotice');
  const show = (text: string) => {
    if (!notice) return;
    notice.textContent = text;
    notice.classList.toggle('hidden', !text);
  };
  const google = currentSignInMethod() === 'google';
  const password = (document.getElementById('deletePassword') as HTMLInputElement | null)?.value || '';
  if (!google && !password) {
    show(x('accountDeleteNeedPassword'));
    return;
  }
  const ok = await askConfirm({
    title: x('accountDeleteConfirmTitle'),
    body: x('accountDeleteConfirmBody'),
    okLabel: x('accountDeleteBtn'),
    cancelLabel: t('confirmCancel'),
  });
  if (!ok) return;
  deleting = true;
  show(x('accountDeleting'));
  const uid = state.currentUser?.id || '';
  try {
    await deleteMyAccount(password);
  } catch (e) {
    const code = e instanceof BackendError ? e.code : '';
    show(code === 'wrong_password' ? x('accountDeleteWrongPassword') : code === 'cancelled' ? '' : errorText(e));
    deleting = false;
    return;
  }
  // Прогресс этого аккаунта, сохранённый в браузере, тоже убираем.
  try {
    for (const k of Object.keys(localStorage)) if (uid && k.includes(uid)) localStorage.removeItem(k);
  } catch {
    /* ignore */
  }
  const { resetLocalSession } = await import('../auth/index.js');
  resetLocalSession();
  deleting = false;
  await navigateTo('landing', false);
  openInfoModal('deleted');
  const tt = document.getElementById('infoModalTitle');
  if (tt) tt.textContent = x('accountDeletedTitle');
  const bb = document.getElementById('infoModalBody');
  if (bb) bb.textContent = x('accountDeletedBody');
}
