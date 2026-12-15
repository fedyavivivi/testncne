// Админ-панель: пользователи и VIP, сборники и пробники, вопросы, симуляторы НЦНЭ, смена пароля.
// Все данные — в Firebase (./data.ts). Вся разметка рендерится здесь, события — делегированием на #adminRoot.
import { state } from '../../app/store.js';
import { BackendError, changePassword } from '../../app/backend.js';
import { refreshCatalog } from '../../app/session.js';
import { escapeHtml } from '../../shared/utils/escape.js';
import { parseCsvText, CSV_TEMPLATE } from '../../shared/csv/parser.js';
import { COLLECTION_SIZE, EXAM_BUNDLE_PARTS, MINI_TEST_SIZE } from '../../shared/config.js';
import { buildSubjectSets } from '../../shared/subjectSets.js';
import * as data from './data.js';
import { perMember } from '../../shared/groups.js';
import type { AdmUser, AdmCollection, AdmBundle, AdmQuestion, L, Tr } from './data.js';

type Tab = 'users' | 'collections' | 'bundles' | 'reports' | 'payment' | 'rating' | 'password';
/** id редактируемого вопроса; NEW_Q — форма нового вопроса. */
const NEW_Q = '__new__';

const ui = {
  tab: 'users' as Tab,
  stats: null as null | Record<string, number>,
  users: [] as AdmUser[],
  userQuery: '',
  collections: [] as AdmCollection[],
  bundles: [] as AdmBundle[],
  openCollectionId: null as string | null,
  questions: [] as AdmQuestion[],
  /** Предмет, у которого раскрыт список сборников по 20. */
  setsOf: '',
  editQuestionId: null as string | null, // NEW_Q = новый
  importLang: 'kk' as L,
  importText: '',
  message: null as null | { kind: 'ok' | 'err'; text: string },
  loading: false,
  paymentRequests: [] as data.AdmPaymentRequest[],
  /** Заявки не загрузились (обычно — в Firebase опубликованы старые firestore.rules): текст ошибки, иначе ''. */
  groupRequests: [] as Awaited<ReturnType<typeof data.listPendingGroups>>,
  paymentError: '',
  reports: [] as data.AdmReport[],
  rating: null as Awaited<ReturnType<typeof data.listRatedGroups>> | null,
};

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const fmtDate = (ms: number | null | undefined) => (ms ? new Date(ms).toLocaleDateString('ru-RU') : '—');
const daysLeft = (ms: number) => Math.max(0, Math.ceil((ms - Date.now()) / 86400_000));
const root = () => document.getElementById('adminRoot');
let wired = false;

// ---------- загрузка ----------
async function load(what: Tab | 'stats' | 'questions'): Promise<void> {
  if (what === 'stats' || what === 'collections' || what === 'bundles') {
    const { collections, bundles } = await data.listCollectionsAndBundles();
    ui.collections = collections;
    ui.bundles = bundles;
  }
  if (what === 'stats') ui.stats = await data.loadStats(ui.collections);
  // заявки «Я оплатил»: читаются только ждущие проверки, число — на вкладке «Оплата»
  // жалобы на вопросы: только открытые, число — на вкладке «Жалобы»
  if (what === 'stats' || what === 'reports') ui.reports = await data.listOpenReports().catch(() => ui.reports);
  if (what === 'stats' || what === 'payment') {
    // ошибку не глотаем: иначе админ видит «Новых заявок нет», хотя заявки просто не читаются
    try {
      ui.paymentRequests = await data.listPendingPaymentRequests();
      ui.groupRequests = await data.listPendingGroups();
      ui.paymentError = '';
    } catch (e) {
      ui.paymentError = e instanceof Error ? e.message : String(e);
    }
  }
  if (what === 'rating') ui.rating = await data.listRatedGroups();
  if (what === 'users') ui.users = await data.listUsers(ui.userQuery);
  if (what === 'questions' && ui.openCollectionId) {
    ui.questions = await data.listQuestions(ui.openCollectionId);
  }
}

/** Выполнить действие: показать ошибку сервера, перезагрузить нужное, перерисовать. */
async function run(action: () => Promise<unknown>, reload: (Tab | 'stats' | 'questions')[], okText?: string): Promise<void> {
  try {
    await action();
    for (const r of reload) await load(r);
    if (reload.some((r) => r === 'collections' || r === 'bundles' || r === 'questions')) await refreshCatalog().catch(() => {});
    ui.message = okText ? { kind: 'ok', text: okText } : null;
  } catch (e) {
    ui.message = { kind: 'err', text: e instanceof BackendError ? e.message : String((e as Error)?.message || e) };
  }
  render();
}

export async function renderAdminScreen(): Promise<void> {
  wire();
  render();
  try {
    await load('stats');
    await load(ui.tab === 'password' ? 'stats' : ui.tab);
    if (ui.openCollectionId) await load('questions');
  } catch (e) {
    ui.message = { kind: 'err', text: (e as Error).message };
  }
  render();
}

// ---------- разметка ----------
const btn = (label: string, act: string, data: Record<string, string | number> = {}, kind: 'primary' | 'plain' | 'danger' = 'plain') => {
  const attrs = Object.entries(data).map(([k, v]) => ` data-${k}="${escapeHtml(String(v))}"`).join('');
  const cls = kind === 'primary' ? 'btn-primary-classic' : 'btn-classic';
  const danger = kind === 'danger' ? ' text-red-700 dark:text-red-300' : '';
  return `<button type="button" class="${cls} py-1 px-2.5 text-[12.5px]${danger}" data-adm="${act}"${attrs}>${label}</button>`;
};
// Иконки Lucide (lucide.dev, ISC) в том же виде, что в навбаре (index.html, .nav-ico): контур, currentColor.
const ICONS = {
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
};
const ico = (name: keyof typeof ICONS, extra = '') =>
  `<svg class="adm-ico${extra ? ` ${extra}` : ''}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;

const pill = (text: string, tone: 'green' | 'blue' | 'gray' | 'amber' | 'purple' | 'red') => {
  const c = { green: 'bg-emerald-700', blue: 'bg-sky-700', gray: 'bg-gray-500', amber: 'bg-amber-600', purple: 'bg-violet-700', red: 'bg-red-700' }[tone];
  return `<span class="px-1.5 py-0.5 ${c} text-white text-[11.5px] font-bold whitespace-nowrap">${text}</span>`;
};

function render(): void {
  const el = root();
  if (!el) return;
  const s = ui.stats;
  const tabs: [Tab, string][] = [['users', 'Пользователи и VIP'], ['collections', 'Сборники и пробники'], ['bundles', 'Симуляторы НЦНЭ'], ['reports', ui.reports.length ? `Жалобы · ${ui.reports.length}` : 'Жалобы'], ['payment', ui.paymentRequests.length + ui.groupRequests.length ? `Оплата · заявки: ${ui.paymentRequests.length + ui.groupRequests.length}` : 'Оплата'], ['rating', 'Рейтинг групп'], ['password', 'Мой пароль']];
  el.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--sub-border)] pb-2">
      <h1 class="font-bold text-base text-[color:var(--text-primary)]">Админ-панель</h1>
      <span class="text-[12.5px] text-[color:var(--text-muted)]">${escapeHtml(state.currentUser?.name || '')}</span>
    </div>
    ${s ? `<div class="grid grid-cols-2 sm:grid-cols-4 gap-2">${[
      ['Пользователей', s.users], ['С VIP', s.vip], ['Новых за неделю', s.newWeek], ['Активных за неделю', s.activeWeek],
      ['Вопросов', s.questions], ['Сборников', s.collections], ['Прохождений', s.attempts], [`${ico('alert')}Проверить ответ`, s.needsReview],
    ].map(([k, v]) => `<div class="classic-box-alt p-2"><div class="text-[11.5px] text-[color:var(--text-muted)]">${k}</div><div class="font-bold text-base text-[color:var(--text-primary)]">${v}</div></div>`).join('')}</div>` : ''}
    <div class="flex flex-wrap gap-1 border-b border-[color:var(--panel-border)] pb-2">
      ${tabs.map(([id, label]) => `<button type="button" class="classic-tab ${ui.tab === id ? 'active' : ''}" data-adm="tab" data-tab="${id}">${label}</button>`).join('')}
    </div>
    ${ui.message ? `<div id="adminMessage" class="p-2.5 border text-xs ${ui.message.kind === 'ok' ? 'border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200' : 'border-red-600 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200'}">${escapeHtml(ui.message.text)}</div>` : ''}
    ${ui.tab === 'users' ? renderUsers() : ui.tab === 'collections' ? (ui.openCollectionId ? renderQuestions() : renderCollections()) : ui.tab === 'bundles' ? renderBundles() : ui.tab === 'reports' ? renderReports() : ui.tab === 'payment' ? renderPayment() : ui.tab === 'rating' ? renderRating() : renderPassword()}
  `;
}

function renderUsers(): string {
  const rows = ui.users.map((u) => {
    const vip = u.role === 'admin'
      ? pill('АДМИН', 'purple')
      : u.vipActive ? pill(`VIP до ${fmtDate(u.vipUntil)} · ${daysLeft(u.vipUntil)} дн.`, 'green') : pill('без VIP', 'gray');
    const isMe = u.id === state.currentUser?.id;
    return `<div class="classic-box p-2.5 space-y-2${u.banned ? ' border-red-600' : ''}" data-user-row="${u.id}">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div class="min-w-0">
          <div class="font-bold text-sm text-[color:var(--text-primary)]">${escapeHtml(u.name)}</div>
          <div class="text-[12.5px] text-[color:var(--text-muted)] break-all">${escapeHtml(u.email)}${u.username ? ` · логин <b>${escapeHtml(u.username)}</b>` : ''}</div>
          <div class="text-[11.5px] text-[color:var(--text-muted)]">Регистрация ${fmtDate(u.createdAt)} · вход ${fmtDate(u.lastLoginAt)} · тестов ${u.attempts}</div>
          <div class="text-[11.5px] text-[color:var(--text-muted)] break-all">ID <code class="select-all">${escapeHtml(u.id)}</code></div>
        </div>
        <div class="flex flex-wrap gap-1">${u.banned ? pill(`ЗАБАНЕН${u.bannedAt ? ` ${fmtDate(u.bannedAt)}` : ''}`, 'red') : ''}${vip}</div>
      </div>
      ${u.role === 'admin'
        ? `<p class="text-[12.5px] text-[color:var(--text-muted)]">Админу открыты все сборники и симуляторы без VIP — забирать нечего. Чтобы закрыть доступ, нажмите «Снять админа».</p>`
        : `<div class="flex flex-wrap items-center gap-1">
        ${btn('+7 дней', 'vip-add', { user: u.id, days: 7 })}
        ${btn('+30 дней', 'vip-add', { user: u.id, days: 30 }, 'primary')}
        ${btn('+90 дней', 'vip-add', { user: u.id, days: 90 })}
        ${btn('До экзамена (30.06)', 'vip-exam', { user: u.id })}
        <input type="date" class="classic-input py-0.5 text-[12.5px]" data-vip-date="${u.id}" aria-label="VIP до даты" />
        ${btn('Выдать до даты', 'vip-set', { user: u.id })}
        ${u.vipUntil > 0 ? btn('Снять VIP', 'vip-revoke', { user: u.id }, 'danger') : ''}
      </div>`}
      <div class="flex flex-wrap gap-1 border-t border-[color:var(--sub-border)] pt-1.5">
        ${btn('Выйти на всех устройствах', 'user-logout', { user: u.id })}
        ${isMe ? '' : u.role === 'admin' ? btn('Снять админа', 'role', { user: u.id, role: 'student' }, 'danger') : btn('Сделать админом', 'role', { user: u.id, role: 'admin' })}
        ${isMe || u.role === 'admin' ? '' : u.banned ? btn('Разбанить', 'unban', { user: u.id }) : btn('Забанить', 'ban', { user: u.id }, 'danger')}
        ${isMe || u.role === 'admin' ? '' : btn('Удалить', 'delete-user', { user: u.id }, 'danger')}
      </div>
    </div>`;
  }).join('');
  return `<div class="space-y-2">
    <form data-adm-form="user-search" class="flex gap-1">
      <input name="q" value="${escapeHtml(ui.userQuery)}" placeholder="Поиск: имя, email, логин или ID с водяного знака" class="classic-input flex-1" />
      <button type="submit" class="btn-primary-classic px-3">Найти</button>
    </form>
    <p class="text-[12.5px] text-[color:var(--text-muted)]">VIP открывает все сборники и симуляторы. «+30 дней» продлевает от текущей даты окончания, если VIP ещё действует. Показаны последние 200.</p>
    ${rows || '<div class="classic-box-alt text-xs text-center text-[color:var(--text-muted)]">Никого не найдено</div>'}
  </div>`;
}

/** Сборники по 20 внутри предмета: каждый можно скрыть и открыть отдельно. Номера те же, что видит студент. */
function renderSets(c: AdmCollection): string {
  const sets = buildSubjectSets(ui.collections.map((x) => ({ ...x, specialtyId: '', language: '' }))).filter((s) => s.parts[0]!.colId === c.id);
  const off = c.hiddenSets.length;
  return `<details class="classic-box-alt p-2.5 text-xs" ${ui.setsOf === c.id ? 'open' : ''}>
      <summary class="cursor-pointer font-bold">Сборники по ${MINI_TEST_SIZE}: ${sets.length}${off ? ` · скрыто: ${off}` : ''}</summary>
      ${c.hidden ? '<p class="mt-2 text-[12.5px] text-[color:var(--text-muted)]">Предмет скрыт целиком. Сначала покажите предмет, потом отдельные сборники.</p>' : ''}
      <div class="grid sm:grid-cols-2 gap-2 mt-2">${sets.map((s) => {
        const from = s.parts[0]!.from;
        const hidden = c.hiddenSets.includes(from);
        const title = typeof s.title === 'string' ? s.title : s.title.ru || '';
        return `<div class="flex flex-wrap items-center justify-between gap-2">
          <span>${escapeHtml(title)} <span class="text-[color:var(--text-muted)]">(${s.questionCount})</span> ${hidden ? pill('СКРЫТ', 'amber') : ''}</span>
          ${hidden ? btn(`${ico('eye')}Показать`, 'hide-set', { col: c.id, from, hidden: 0 }) : btn(`${ico('eyeOff')}Скрыть`, 'hide-set', { col: c.id, from, hidden: 1 })}
        </div>`;
      }).join('')}</div>
    </details>`;
}

function renderCollections(): string {
  const cards = ui.collections.map((c) => `<div class="classic-box p-2.5 space-y-2">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0">
        <div class="font-bold text-sm text-[color:var(--text-primary)]">${escapeHtml(c.title.ru)}${c.title.kk && c.title.kk !== c.title.ru ? ` <span class="font-normal text-[color:var(--text-muted)]">/ ${escapeHtml(c.title.kk)}</span>` : ''}</div>
        <div class="text-[12.5px] text-[color:var(--text-muted)]">${c.subject ? c.questionCount : `${c.questionCount} / ${COLLECTION_SIZE}`} вопросов${c.needsReview ? ` · ${ico('alert', 'adm-ico-warn')}проверить: ${c.needsReview}` : ''}${c.usedInBundles.length ? ` · в симуляторе: ${escapeHtml(c.usedInBundles.join(', '))}` : ''}</div>
      </div>
      <div class="flex flex-wrap gap-1">
        ${c.hidden ? pill('СКРЫТ · видят только админы', 'amber') : ''}
        ${c.subject ? pill('ПРЕДМЕТ', 'gray') : ''}
        ${c.isFree ? pill('ПРОБНИК · бесплатно', 'blue') : pill('по подписке', 'green')}
      </div>
    </div>
    <div class="flex flex-wrap gap-1">
      ${btn('Вопросы', 'open-col', { col: c.id }, 'primary')}
      ${c.hidden ? btn(`${ico('eye')}Показать пользователям`, 'hide-col', { col: c.id, hidden: 0 }) : btn(`${ico('eyeOff')}Скрыть от пользователей`, 'hide-col', { col: c.id, hidden: 1 })}
      ${btn('Переименовать', 'rename-col', { col: c.id })}
      ${c.isFree ? btn('Сделать платным', 'free-col', { col: c.id, free: 0 }) : btn('Сделать пробником', 'free-col', { col: c.id, free: 1 })}
      ${btn('Удалить', 'delete-col', { col: c.id }, 'danger')}
    </div>
    ${c.subject ? renderSets(c) : ''}
  </div>`).join('');
  return `<div class="space-y-3">
    <form data-adm-form="create-col" class="classic-box space-y-2">
      <div class="font-bold text-xs">Новый сборник или пробник</div>
      <div class="grid sm:grid-cols-2 gap-2">
        <input name="ru" required maxlength="120" placeholder="Название (RU), например «Пробник 2»" class="classic-input" />
        <input name="kk" maxlength="120" placeholder="Атауы (ҚАЗ), необязательно" class="classic-input" />
      </div>
      <label class="flex items-center gap-1.5 text-xs"><input type="checkbox" name="isFree" /> Пробник — бесплатно для всех, без входа</label>
      <div class="text-xs space-y-1">
        <label class="flex items-center gap-1.5"><input type="radio" name="fill" value="empty" checked /> Пустой — вопросы добавлю сам(а)</label>
        <label class="flex items-center gap-1.5"><input type="radio" name="fill" value="random" /> Заполнить 50 случайными вопросами из платных сборников (копия)</label>
      </div>
      <button type="submit" class="btn-primary-classic px-3 py-1.5 text-xs">Создать</button>
    </form>
    ${cards ? `<form data-adm-form="import-collections" class="classic-box space-y-2">
      <div class="font-bold text-xs">Добавить сборники из файла</div>
      <p class="text-[12.5px] text-[color:var(--text-muted)]">Файл с предметами для Мини-НЦНЭ (subjects-….json) или со сборниками по ${COLLECTION_SIZE} для симуляторов (collections-….json). То, что уже есть в базе, не меняется. Если загрузка предметов оборвалась, выберите тот же файл ещё раз: догрузится только недостающее.</p>
      <div class="flex flex-wrap items-center gap-2 text-xs">
        <input type="file" name="file" accept=".json,application/json" required class="text-[12.5px]" />
        <button type="submit" class="btn-primary-classic px-3 py-1 text-xs">Добавить сборники</button>
      </div>
    </form>` : ''}
    <p class="text-[12.5px] text-[color:var(--text-muted)]">${ui.collections.some((c) => c.subject) ? `На странице Мини-НЦНЭ студенты видят только предметы, сайт сам делит их на сборники по ${MINI_TEST_SIZE}. Скрыть можно весь предмет или отдельный сборник внутри него: вопросы скрытого сборника не попадут и во «Все темы», и в свой тест. Остальные сборники (по ${COLLECTION_SIZE}) нужны симуляторам, «Моим ошибкам» и закладкам: не удаляйте их.` : `В сборнике до ${COLLECTION_SIZE} вопросов. На странице Мини-НЦНЭ сайт сам делит их на сборники по ${MINI_TEST_SIZE}.`} Сборник, который входит в симулятор, удалить нельзя — сначала удалите симулятор.</p>
    ${cards || `<div class="classic-box-alt text-xs text-center space-y-2">
      <p>База Firebase пока пустая. Ваши 585 вопросов (ҚАЗ + RU) лежат в файле проекта <b>src/data/seed/seed.json</b> —
      перенесите их сюда один раз: 12 сборников и 3 симулятора появятся сами, а этот блок исчезнет.</p>
      <form data-adm-form="import-seed" class="flex flex-wrap items-center justify-center gap-2">
        <label>Файл <b>src/data/seed/seed.json</b> из папки проекта: <input type="file" name="file" accept=".json,application/json" required class="text-[12.5px]" /></label>
        <button type="submit" class="btn-primary-classic px-3 py-1 text-xs">Загрузить стартовый банк</button>
      </form>
    </div>`}
  </div>`;
}

function questionForm(q: AdmQuestion | null): string {
  const tr = (l: L) => q?.translations[l];
  // Сервер принимает до 6 вариантов — показываем все 6 полей (пустые не сохраняются).
  const n = LETTERS.length;
  const block = (l: L, label: string) => `<div class="space-y-1">
    <div class="font-bold text-[12.5px]">${label}</div>
    <textarea name="${l}-text" rows="2" placeholder="Текст вопроса" class="classic-input w-full">${escapeHtml(tr(l)?.text || '')}</textarea>
    ${Array.from({ length: n }, (_, i) => `<div class="flex items-center gap-1"><span class="w-4 text-[12.5px] font-bold">${LETTERS[i]}</span><input name="${l}-opt${i}" value="${escapeHtml(tr(l)?.options[i] || '')}" class="classic-input flex-1 py-0.5 text-xs" /></div>`).join('')}
    <textarea name="${l}-expl" rows="1" placeholder="Пояснение (необязательно)" class="classic-input w-full text-xs">${escapeHtml(tr(l)?.explanation || '')}</textarea>
  </div>`;
  return `<form data-adm-form="save-q" data-q="${escapeHtml(q?.id || NEW_Q)}" class="classic-box space-y-2 border-[color:var(--brand)]">
    <div class="font-bold text-xs">${q ? `Редактирование вопроса #${q.id}` : 'Новый вопрос'}</div>
    <div class="grid md:grid-cols-2 gap-3">${block('kk', 'Қазақша')}${block('ru', 'Русский (можно оставить пустым)')}</div>
    <div class="flex flex-wrap items-center gap-2 text-xs">
      <label>Правильный: <select name="correct" class="classic-input py-0.5">${Array.from({ length: n }, (_, i) => `<option value="${i}" ${q?.correct === i ? 'selected' : ''}>${LETTERS[i]}</option>`).join('')}</select></label>
      <label>Картинка: <input type="file" name="image" accept="image/png,image/jpeg,image/webp,image/gif" class="text-[12.5px]" /></label>
      ${q?.image ? `<label class="flex items-center gap-1"><input type="checkbox" name="removeImage" /> убрать картинку</label>` : ''}
      ${q?.needsReview ? `<label class="flex items-center gap-1"><input type="checkbox" name="keepReview" /> оставить пометку «проверить»</label>` : ''}
    </div>
    <div class="flex gap-1">
      <button type="submit" class="btn-primary-classic px-3 py-1 text-xs">Сохранить</button>
      ${btn('Отмена', 'cancel-q')}
    </div>
  </form>`;
}

function renderQuestions(): string {
  const col = ui.collections.find((c) => c.id === ui.openCollectionId);
  if (!col) return '';
  const editing = ui.editQuestionId !== null;
  const list = ui.questions.map((q, i) => {
    const kk = q.translations.kk, ru = q.translations.ru;
    const main = kk || ru;
    return `<div class="classic-box p-2.5 space-y-1 ${ui.editQuestionId === q.id ? 'hidden' : ''}">
      <div class="flex items-start justify-between gap-2">
        <div class="text-xs text-[color:var(--text-primary)] min-w-0"><b>${i + 1}.</b> ${escapeHtml(main?.text || '')}</div>
        <div class="flex gap-1 shrink-0">${btn('Изменить', 'edit-q', { q: q.id })}${btn(`${ico('x', 'adm-ico-only')}<span class="sr-only">Удалить вопрос</span>`, 'delete-q', { q: q.id }, 'danger')}</div>
      </div>
      <div class="text-[12.5px] text-emerald-700 dark:text-emerald-300">✓ ${LETTERS[q.correct]}) ${escapeHtml(main?.options[q.correct] || '')}</div>
      <div class="flex flex-wrap gap-1 text-[11.5px] text-[color:var(--text-muted)]">
        ${kk ? pill('ҚАЗ', 'gray') : ''}${ru ? pill('RU', 'gray') : pill('нет RU', 'amber')}${q.image ? pill(`${ico('image')}картинка`, 'gray') : ''}${q.needsReview ? pill(`${ico('alert')}проверить ответ`, 'amber') : ''}
        ${q.source ? `<span>${escapeHtml(q.source)}</span>` : ''}
      </div>
    </div>${ui.editQuestionId === q.id ? questionForm(q) : ''}`;
  }).join('');
  const full = !col.subject && col.questionCount >= COLLECTION_SIZE;
  return `<div class="space-y-2">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>${btn('← К сборникам', 'close-col')} <b class="text-sm ml-1">${escapeHtml(col.title.ru)}</b> <span class="text-[12.5px] text-[color:var(--text-muted)]">${col.subject ? col.questionCount : `${col.questionCount} / ${COLLECTION_SIZE}`}</span></div>
      ${full || editing ? '' : btn('+ Добавить вопрос', 'new-q', {}, 'primary')}
    </div>
    ${ui.editQuestionId === NEW_Q ? questionForm(null) : ''}
    ${full ? '' : `<details class="classic-box-alt p-2.5 text-xs">
      <summary class="cursor-pointer font-bold">Импорт из текста (блоки === / CSV)</summary>
      <form data-adm-form="import" class="space-y-2 mt-2">
        <label>Язык вопросов: <select name="lang" class="classic-input py-0.5"><option value="kk" ${ui.importLang === 'kk' ? 'selected' : ''}>Қазақша</option><option value="ru" ${ui.importLang === 'ru' ? 'selected' : ''}>Русский</option></select></label>
        <textarea name="text" rows="6" class="classic-input w-full font-mono text-[12.5px]" placeholder="${escapeHtml(CSV_TEMPLATE.trim())}">${escapeHtml(ui.importText)}</textarea>
        <div class="flex flex-wrap items-center gap-2"><input type="file" name="file" accept=".csv,.txt" class="text-[12.5px]" /> <button type="submit" class="btn-primary-classic px-3 py-1">Импортировать</button></div>
        <p class="text-[12.5px] text-[color:var(--text-muted)]">Word и PDF присылайте Claude — он переведёт в нужный формат и проверит ответы.</p>
      </form>
    </details>`}
    ${list || '<div class="classic-box-alt text-xs text-center">В сборнике пока нет вопросов</div>'}
  </div>`;
}

function renderBundles(): string {
  const colOpts = (sel = '') => ui.collections.filter((c) => !c.subject).map((c) => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${escapeHtml(c.title.ru)} (${c.questionCount})${c.isFree ? ' · пробник' : ''}${c.hidden ? ' · скрыт' : ''}</option>`).join('');
  const title = (id: string) => ui.collections.find((c) => c.id === id)?.title.ru || id;
  const cards = ui.bundles.map((b) => `<div class="classic-box p-2.5 space-y-2">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <div class="font-bold text-sm">${escapeHtml(b.title)}</div>
        <div class="text-[12.5px] text-[color:var(--text-muted)]">${b.questionCount} / ${COLLECTION_SIZE * EXAM_BUNDLE_PARTS} вопросов · ${b.collectionIds.map((id) => escapeHtml(title(id))).join(' + ')}</div>
      </div>
      ${b.isFree ? pill('ПРОБНИК НЦНЭ · бесплатно', 'blue') : pill('по подписке', 'green')}
    </div>
    <div class="flex flex-wrap gap-1">
      ${btn('Переименовать', 'rename-bundle', { bundle: b.id })}
      ${b.isFree ? btn('Сделать платным', 'free-bundle', { bundle: b.id, free: 0 }) : btn('Сделать бесплатным', 'free-bundle', { bundle: b.id, free: 1 })}
      ${btn('Удалить', 'delete-bundle', { bundle: b.id }, 'danger')}
    </div>
  </div>`).join('');
  return `<div class="space-y-3">
    <form data-adm-form="create-bundle" class="classic-box space-y-2">
      <div class="font-bold text-xs">Новый симулятор: ${EXAM_BUNDLE_PARTS} сборника × ${COLLECTION_SIZE} = ${COLLECTION_SIZE * EXAM_BUNDLE_PARTS} вопросов, 180 минут</div>
      <input name="title" required maxlength="120" placeholder="Название, например «Симулятор НЦНЭ 4»" class="classic-input w-full" />
      <div class="grid sm:grid-cols-3 gap-2">${[0, 1, 2].map((i) => `<select name="c${i}" class="classic-input text-xs"><option value="">Сборник ${i + 1}…</option>${colOpts()}</select>`).join('')}</div>
      <label class="flex items-center gap-1.5 text-xs"><input type="checkbox" name="isFree" /> Бесплатный пробный экзамен для всех</label>
      <button type="submit" class="btn-primary-classic px-3 py-1.5 text-xs">Создать симулятор</button>
    </form>
    ${cards || '<div class="classic-box-alt text-xs text-center">Симуляторов пока нет</div>'}
  </div>`;
}

const REPORT_KINDS: Record<string, [string, 'red' | 'amber' | 'gray']> = {
  answer: ['Неверный ответ', 'red'],
  typo: ['Опечатка', 'amber'],
  other: ['Другое', 'gray'],
};

function renderReports(): string {
  const list = ui.reports;
  const cards = list
    .map((r) => {
      const [kindLabel, tone] = REPORT_KINDS[r.kind] || REPORT_KINDS.other;
      const when = r.createdAt ? new Date(r.createdAt).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' }) : '—';
      const col = ui.collections.find((c) => c.id === r.colId);
      const qid = r.qid.slice(r.qid.indexOf('/') + 1);
      return `<div class="classic-box p-2.5 space-y-1.5">
        <div class="flex flex-wrap items-center gap-1.5 text-[11.5px] text-[color:var(--text-muted)]">
          ${pill(kindLabel, tone)}
          <span>${escapeHtml(when)}</span>
          <span>· ${escapeHtml(r.email)}</span>
          <span>· ${escapeHtml(col ? col.title.ru : r.colId)}</span>
        </div>
        <div class="text-xs text-[color:var(--text-primary)]">${escapeHtml(r.questionText || r.qid)}</div>
        ${r.comment ? `<div class="text-[12.5px] border-l-2 border-[color:var(--brand)] pl-2 whitespace-pre-line">${escapeHtml(r.comment)}</div>` : ''}
        <div class="flex flex-wrap gap-1 pt-0.5">
          ${btn('Открыть вопрос', 'report-open', { col: r.colId, q: qid })}
          ${btn('Решено', 'report-resolve', { id: r.id }, 'primary')}
        </div>
      </div>`;
    })
    .join('');
  return `<div class="space-y-2 max-w-3xl">
    <p class="text-[12.5px] text-[color:var(--text-muted)]">Жалобы пользователей на вопросы (новые сверху). «Открыть вопрос» — сразу форма редактирования в сборнике; после правки нажмите «Решено», и жалоба уйдёт из списка. От одного пользователя — не больше 10 жалоб в день.</p>
    ${cards || '<div class="classic-box-alt text-xs text-center">Новых жалоб нет</div>'}
  </div>`;
}

function renderPaymentRequests(): string {
  const list = ui.paymentRequests;
  // одинаковая сумма у двух ждущих заявок (редко, но возможно) — по сумме их не различить, отмечаем
  const seen = new Map<number, number>();
  for (const r of list) if (r.amount) seen.set(r.amount, (seen.get(r.amount) || 0) + 1);
  const rows = list
    .map((r) => {
      const when = r.createdAt ? new Date(r.createdAt).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' }) : '—';
      const dup = r.amount && (seen.get(r.amount) || 0) > 1;
      const amount = r.amount ? `${r.amount.toLocaleString('ru-RU')} ₸` : 'сумма не указана';
      return `<div class="flex flex-wrap items-center justify-between gap-2 py-2 border-t border-[color:var(--sub-border)] first:border-t-0">
        <div class="min-w-0">
          <div class="flex flex-wrap items-baseline gap-2"><span class="font-extrabold text-base tabular-nums">${escapeHtml(amount)}</span>${dup ? pill('такая же сумма у другой заявки', 'amber') : ''}</div>
          <div class="font-bold text-[13px] break-all">${escapeHtml(r.email || r.uid)}</div>
          <div class="text-[11.5px] text-[color:var(--text-muted)]">Заявка: ${escapeHtml(when)} · ID ${escapeHtml(r.uid)}</div>
        </div>
        <div class="flex gap-1 shrink-0">
          ${btn(`Выдать VIP на ${data.PAYMENT_VIP_DAYS} дней`, 'pay-approve', { user: r.uid, email: r.email }, 'primary')}
          ${btn('Отклонить', 'pay-reject', { user: r.uid, email: r.email }, 'danger')}
        </div>
      </div>`;
    })
    .join('');
  return `<div class="classic-box max-w-2xl space-y-2">
    <div class="font-bold text-xs">Заявки «Я оплатил»${list.length ? ` (${list.length})` : ''}</div>
    <p class="text-[12.5px] text-[color:var(--text-muted)]">Оплата идёт по Kaspi QR, у каждого аккаунта своя сумма (4 891–4 989 ₸). Найдите в истории Kaspi поступление ровно на сумму из заявки примерно в то же время. «Выдать VIP» продлевает подписку на ${data.PAYMENT_VIP_DAYS} дней (от текущей даты окончания, если VIP ещё идёт) и пишет в журнал VIP. Пользователь увидит статус заявки на экране оплаты.</p>
    ${ui.paymentError ? `<div class="text-xs text-red-700 dark:text-red-300 py-2">Заявки не загрузились: ${escapeHtml(ui.paymentError)}. Проверьте, что в Firebase Console → Firestore → Rules опубликован текущий firestore.rules.</div>` : ''}
    ${rows || (ui.paymentError ? '' : '<div class="text-xs text-[color:var(--text-muted)] py-2">Новых заявок нет</div>')}
  </div>`;
}

/** Заявки за группы: старший платит одной суммой за все места. */
function renderGroupRequests(): string {
  const rows = ui.groupRequests
    .map((g) => {
      const when = g.requestedAt ? new Date(g.requestedAt).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' }) : '-';
      const owner = ui.users.find((u) => u.id === g.ownerId)?.email || `ID ${g.ownerId}`;
      return `<div class="flex flex-wrap items-center justify-between gap-2 py-2 border-t border-[color:var(--sub-border)] first:border-t-0">
        <div class="min-w-0">
          <div class="font-extrabold text-base tabular-nums">${escapeHtml(`${g.amount.toLocaleString('ru-RU')} ₸`)}</div>
          <div class="font-bold text-[13px] break-all">${escapeHtml(g.name)} · вступили ${g.memberIds.length} из ${g.size}</div>
          <div class="text-[11.5px] text-[color:var(--text-muted)] break-all">Заявка: ${escapeHtml(when)} · старший: ${escapeHtml(owner)}</div>
        </div>
        <div class="flex gap-1 shrink-0">
          ${btn(`Выдать VIP группе на ${data.PAYMENT_VIP_DAYS} дней`, 'group-approve', { group: g.id, name: g.name }, 'primary')}
          ${btn('Отклонить', 'group-reject', { group: g.id, name: g.name }, 'danger')}
        </div>
      </div>`;
    })
    .join('');
  return `<div class="classic-box max-w-2xl space-y-2">
    <div class="font-bold text-xs">Заявки за группы${ui.groupRequests.length ? ` (${ui.groupRequests.length})` : ''}</div>
    <p class="text-[12.5px] text-[color:var(--text-muted)]">Старший платит сразу за все места (от 5 до 10), у каждой группы своя сумма: от 19 901 ₸ за 5 человек до 34 999 ₸ за 10. Ищите в Kaspi ровно сумму из заявки. VIP получат все, кто уже вступил. Кто вступит позже, получит VIP сам, до конца срока группы.</p>
    ${rows || '<div class="text-xs text-[color:var(--text-muted)] py-2">Новых заявок нет</div>'}
  </div>`;
}

/** Рейтинг групп: убрать из общего списка группу с плохим названием или накрученными очками. */
function renderRating(): string {
  const r = ui.rating;
  const row = (g: data.AdmRatedGroup, place: number | null) => `<div class="flex items-center justify-between gap-2 py-2 border-t border-[color:var(--sub-border)] first:border-t-0">
      <div class="min-w-0">
        <div class="font-bold text-[13px] break-words">${place === null ? '' : `${place}. `}${escapeHtml(g.name)}</div>
        <div class="text-[11.5px] text-[color:var(--text-muted)]">${g.members} чел.${place === null ? '' : ` · ${perMember(g).toLocaleString('ru-RU')} на человека · всего ${g.points}`}</div>
      </div>
      <div class="shrink-0">${place === null ? btn('Вернуть', 'rating-show', { group: g.id, name: g.name }) : btn('Скрыть', 'rating-hide', { group: g.id, name: g.name }, 'danger')}</div>
    </div>`;
  const empty = (text: string) => `<div class="text-xs text-[color:var(--text-muted)] py-2">${text}</div>`;
  return `<div class="space-y-4">
    <div class="classic-box max-w-2xl space-y-2">
      <div class="font-bold text-xs">Группы этой недели</div>
      <p class="text-[12.5px] text-[color:var(--text-muted)]">Название группы видят все, кто вошёл на сайт. «Скрыть» убирает группу из общего рейтинга, пока вы её не вернёте. Таблица внутри группы и подписка не меняются. Участники увидят, что группу скрыл администратор.</p>
      ${!r ? empty('Загрузка...') : r.shown.map((g) => row(g, 1 + r.shown.filter((o) => o.rank > g.rank).length)).join('') || empty('На этой неделе очков ещё нет ни у одной группы')}
    </div>
    ${r?.hidden.length ? `<div class="classic-box max-w-2xl space-y-2"><div class="font-bold text-xs">Скрытые (${r.hidden.length})</div>${r.hidden.map((g) => row(g, null)).join('')}</div>` : ''}
  </div>`;
}

function renderPayment(): string {
  return `<div class="space-y-4">${renderPaymentRequests()}${renderGroupRequests()}</div>`;
}

function renderPassword(): string {
  return `<form data-adm-form="password" class="classic-box max-w-sm space-y-2">
    <div class="font-bold text-xs">Сменить пароль</div>
    <input type="password" name="current" required autocomplete="current-password" placeholder="Текущий пароль" class="classic-input w-full" />
    <input type="password" name="next" required minlength="8" autocomplete="new-password" placeholder="Новый пароль (минимум 8 символов)" class="classic-input w-full" />
    <input type="password" name="next2" required minlength="8" autocomplete="new-password" placeholder="Повторите новый пароль" class="classic-input w-full" />
    <button type="submit" class="btn-primary-classic px-3 py-1.5 text-xs">Сохранить</button>
    <p class="text-[12.5px] text-[color:var(--text-muted)]">На остальных устройствах произойдёт выход.</p>
  </form>`;
}

// ---------- события ----------
const me = () => ({ id: state.currentUser?.id || '', name: state.currentUser?.name || '' });

/** Перевод из формы. filled — номера полей (A=0, B=1…), в которых есть текст: пустые поля пропускаются. */
function readTr(fd: FormData, l: L): (Tr & { filled: number[] }) | null {
  const text = String(fd.get(`${l}-text`) || '').trim();
  const options: string[] = [];
  const filled: number[] = [];
  for (let i = 0; i < LETTERS.length; i++) {
    const v = String(fd.get(`${l}-opt${i}`) || '').trim();
    if (v) {
      options.push(v);
      filled.push(i);
    }
  }
  if (!text && !options.length) return null;
  return { text, options, filled, explanation: String(fd.get(`${l}-expl`) || '').trim() };
}

async function onSubmit(form: HTMLFormElement): Promise<void> {
  const fd = new FormData(form);
  const kind = form.dataset.admForm;
  if (kind === 'user-search') {
    ui.userQuery = String(fd.get('q') || '').trim();
    return run(async () => {}, ['users']);
  }
  if (kind === 'create-col') {
    const isFree = fd.get('isFree') === 'on';
    const random = fd.get('fill') === 'random';
    return run(() => data.createCollection({ ru: String(fd.get('ru') || ''), kk: String(fd.get('kk') || '') }, isFree, random),
      ['collections', 'stats'], isFree ? 'Пробник создан' : 'Сборник создан');
  }
  if (kind === 'import-seed') {
    const file = fd.get('file');
    if (!(file instanceof File) || !file.size) {
      ui.message = { kind: 'err', text: 'Выберите файл src/data/seed/seed.json' };
      return render();
    }
    let seed: data.SeedFile;
    try {
      seed = JSON.parse(await file.text());
    } catch {
      ui.message = { kind: 'err', text: 'Файл не читается как JSON. Выберите src/data/seed/seed.json.' };
      return render();
    }
    ui.message = { kind: 'ok', text: 'Загружаю стартовый банк… не закрывайте страницу (около минуты).' };
    render();
    let n = 0;
    return run(async () => {
      n = await data.importSeed(seed);
    }, ['collections', 'stats'], 'Стартовый банк загружен. Откройте «Сборники», чтобы проверить.').then(() => {
      if (n && ui.message?.kind === 'ok') ui.message.text = `Стартовый банк загружен: вопросов ${n}.`;
      render();
    });
  }
  if (kind === 'import-collections') {
    const file = fd.get('file');
    if (!(file instanceof File) || !file.size) {
      ui.message = { kind: 'err', text: 'Выберите файл .json со сборниками' };
      return render();
    }
    let parsed: data.CollectionsFile | data.SubjectsFile;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      ui.message = { kind: 'err', text: 'Файл не читается как JSON' };
      return render();
    }
    ui.message = { kind: 'ok', text: 'Добавляю сборники… не закрывайте страницу.' };
    render();
    let res = { collections: 0, questions: 0 };
    return run(async () => {
      res = parsed.format === 'protocol75-subjects'
        ? await data.importSubjectsFile(parsed, (done, all) => {
            ui.message = { kind: 'ok', text: `Загружено вопросов: ${done} из ${all}. Не закрывайте страницу.` };
            render();
          })
        : await data.importCollectionsFile(parsed);
    }, ['collections', 'stats'], 'Сборники добавлены').then(() => {
      if (res.collections && ui.message?.kind === 'ok') ui.message.text = `Добавлено сборников: ${res.collections}, вопросов: ${res.questions}.`;
      render();
    });
  }
  if (kind === 'create-bundle') {
    const ids = [0, 1, 2].map((i) => String(fd.get(`c${i}`) || ''));
    if (ids.some((x) => !x)) {
      ui.message = { kind: 'err', text: 'Выберите все 3 сборника' };
      return render();
    }
    return run(() => data.createBundle(String(fd.get('title') || ''), ids, fd.get('isFree') === 'on'), ['bundles'], 'Симулятор создан');
  }
  if (kind === 'password') {
    if (fd.get('next') !== fd.get('next2')) {
      ui.message = { kind: 'err', text: 'Новые пароли не совпадают' };
      return render();
    }
    return run(() => changePassword(String(fd.get('current') || ''), String(fd.get('next') || '')), [], 'Пароль изменён');
  }
  if (kind === 'save-q') {
    const id = form.dataset.q === NEW_Q ? '' : String(form.dataset.q || '');
    const old = ui.questions.find((q) => q.id === id);
    const translations: Partial<Record<L, Tr>> = {};
    const correctField = Number(fd.get('correct'));
    let correct = correctField;
    for (const l of ['kk', 'ru'] as L[]) {
      const t = readTr(fd, l);
      if (!t) continue;
      // Пустое поле в середине (например, B) сдвигает варианты: пересчитываем номер правильного,
      // иначе сохранялся не тот ответ.
      const pos = t.filled.indexOf(correctField);
      if (pos === -1) {
        ui.message = { kind: 'err', text: `Правильный вариант ${LETTERS[correctField]} пустой (${l === 'kk' ? 'ҚАЗ' : 'RU'})` };
        return render();
      }
      correct = pos;
      translations[l] = { text: t.text, options: t.options, explanation: t.explanation };
    }
    let image = old?.image || '';
    const file = fd.get('image');
    if (file instanceof File && file.size) {
      if (file.size > 10 * 1024 * 1024) {
        ui.message = { kind: 'err', text: 'Картинка больше 10 МБ — уменьшите её' };
        return render();
      }
      try {
        image = await data.imageFileToDataUrl(file);
      } catch (e) {
        ui.message = { kind: 'err', text: (e as Error).message };
        return render();
      }
    }
    if (fd.get('removeImage') === 'on') image = '';
    const body = { translations, correct, image, needsReview: fd.get('keepReview') === 'on', source: old?.source };
    const colId = ui.openCollectionId || '';
    return run(async () => {
      if (id) await data.updateQuestion(colId, id, body);
      else await data.addQuestions(colId, [body]);
      ui.editQuestionId = null;
    }, ['questions', 'collections', 'stats'], 'Вопрос сохранён');
  }
  if (kind === 'import') {
    ui.importLang = fd.get('lang') === 'ru' ? 'ru' : 'kk';
    let text = String(fd.get('text') || '');
    const file = fd.get('file');
    if (file instanceof File && file.size) text = await file.text();
    ui.importText = text;
    const { validQuestions, rowErrors } = parseCsvText(text);
    if (rowErrors.length || !validQuestions.length) {
      ui.message = { kind: 'err', text: rowErrors.length ? `Ошибки в тексте: ${rowErrors.slice(0, 5).join(' ')}` : 'Не найдено ни одного вопроса' };
      return render();
    }
    const questions = validQuestions.map((q) => ({
      correct: q.correct, image: q.image,
      translations: { [ui.importLang]: { text: q.text, options: q.options, explanation: q.explanation } },
    }));
    return run(async () => {
      await data.addQuestions(ui.openCollectionId || '', questions);
      ui.importText = '';
    }, ['questions', 'collections', 'stats'], `Импортировано вопросов: ${questions.length}`);
  }
}

async function onClick(b: HTMLElement): Promise<void> {
  const d = b.dataset;
  const user = String(d.user || '');
  switch (d.adm) {
    case 'tab':
      ui.tab = d.tab as Tab;
      ui.message = null;
      ui.openCollectionId = null;
      ui.editQuestionId = null;
      render();
      return run(async () => {}, ui.tab === 'password' ? [] : [ui.tab]);
    case 'report-open':
      // К вопросу: вкладка «Сборники», нужный сборник, форма редактирования вопроса
      ui.tab = 'collections';
      ui.openCollectionId = d.col || null;
      ui.editQuestionId = String(d.q || '') || null;
      ui.message = null;
      await run(async () => {}, ['questions']);
      if (ui.editQuestionId && !ui.questions.some((q) => q.id === ui.editQuestionId)) {
        ui.editQuestionId = null;
        ui.message = { kind: 'err', text: 'Этого вопроса больше нет в сборнике (удалён или перенесён).' };
        render();
        return;
      }
      root()?.querySelector('[data-adm-form="save-q"]')?.scrollIntoView({ block: 'start' });
      return;
    case 'report-resolve':
      return run(() => data.resolveReport(String(d.id || ''), me()), ['reports'], 'Жалоба отмечена как решённая');
    case 'pay-approve':
      if (!window.confirm(`Перевод от ${d.email || user} найден? Выдать VIP на ${data.PAYMENT_VIP_DAYS} дней?`)) return;
      return run(() => data.approvePaymentRequest(user, me()), ['payment', 'users', 'stats'], `VIP на ${data.PAYMENT_VIP_DAYS} дней выдан: ${d.email || user}`);
    case 'pay-reject':
      if (!window.confirm(`Отклонить заявку ${d.email || user}? Пользователь увидит, что перевод не найден.`)) return;
      return run(() => data.rejectPaymentRequest(user, me()), ['payment', 'stats'], 'Заявка отклонена');
    case 'group-approve':
      if (!window.confirm(`Перевод за группу «${d.name}» найден? Выдать VIP всем участникам на ${data.PAYMENT_VIP_DAYS} дней?`)) return;
      return run(() => data.approveGroupPayment(String(d.group), me()), ['payment', 'users', 'stats'], `VIP выдан группе «${d.name}»`);
    case 'group-reject':
      if (!window.confirm(`Отклонить заявку группы «${d.name}»? Старший увидит, что перевод не найден.`)) return;
      return run(() => data.rejectGroupPayment(String(d.group), me()), ['payment', 'stats'], 'Заявка отклонена');
    case 'rating-hide':
      if (!window.confirm(`Скрыть группу «${d.name}» из общего рейтинга?`)) return;
      return run(() => data.setGroupHidden(String(d.group), true), ['rating'], `Группа «${d.name}» скрыта из рейтинга`);
    case 'rating-show':
      return run(() => data.setGroupHidden(String(d.group), false), ['rating'], `Группа «${d.name}» снова в рейтинге`);
    case 'vip-add':
      return run(() => data.setVip(user, 'add', Number(d.days), me()), ['users', 'stats'], `VIP продлён на ${d.days} дн.`);
    case 'vip-exam': {
      // После 30 июня — до 30.06 следующего года (раньше в июле выдавалась уже прошедшая дата и сервер отказывал).
      const now = new Date();
      const y = now > new Date(now.getFullYear(), 5, 30, 23, 59, 59) ? now.getFullYear() + 1 : now.getFullYear();
      return run(() => data.setVip(user, 'set', `${y}-06-30T23:59:59`, me()), ['users', 'stats'], `VIP выдан до 30.06.${y}`);
    }
    case 'vip-set': {
      const input = root()?.querySelector<HTMLInputElement>(`[data-vip-date="${user}"]`);
      if (!input?.value) {
        ui.message = { kind: 'err', text: 'Выберите дату' };
        return render();
      }
      return run(() => data.setVip(user, 'set', `${input.value}T23:59:59`, me()), ['users', 'stats'], `VIP выдан до ${new Date(`${input.value}T00:00:00`).toLocaleDateString('ru-RU')}`);
    }
    case 'vip-revoke':
      if (!window.confirm('Снять VIP с этого пользователя?')) return;
      return run(() => data.setVip(user, 'revoke', null, me()), ['users', 'stats'], 'VIP снят');
    case 'ban':
      if (!window.confirm('Забанить пользователя? Его сразу выкинет с сайта, и войти он не сможет, пока вы не разбаните.')) return;
      return run(() => data.setBan(user, true, me()), ['users', 'stats'], 'Пользователь забанен');
    case 'unban':
      if (!window.confirm('Разбанить пользователя? Он снова сможет входить.')) return;
      return run(() => data.setBan(user, false, me()), ['users', 'stats'], 'Пользователь разбанен');
    case 'delete-user':
      if (!window.confirm(
        'Удалить пользователя? Удалятся профиль, VIP и результаты тестов. Это нельзя отменить.\n\n' +
        'Аккаунт входа останется в Firebase: если человек войдёт снова, у него будет пустой профиль без VIP. ' +
        'Чтобы он не мог войти совсем — нажмите «Забанить» вместо удаления или удалите его в Firebase Console → Authentication → Users.',
      )) return;
      return run(() => data.deleteUser(user), ['users', 'stats'], 'Пользователь удалён');
    case 'user-logout':
      return run(() => data.logoutEverywhere(user), [], 'Пользователь разлогинен на всех устройствах');
    case 'role':
      if (!window.confirm(d.role === 'admin' ? 'Дать этому пользователю права админа?' : 'Снять права админа?')) return;
      return run(() => data.setRole(user, d.role === 'admin' ? 'admin' : 'student'), ['users'], 'Роль изменена');
    case 'open-col':
      ui.openCollectionId = d.col || null;
      ui.editQuestionId = null;
      ui.message = null;
      return run(async () => {}, ['questions']);
    case 'close-col':
      ui.openCollectionId = null;
      ui.editQuestionId = null;
      ui.message = null;
      return render();
    case 'rename-col': {
      const c = ui.collections.find((x) => x.id === d.col);
      if (!c) return;
      const ru = window.prompt('Название (RU):', c.title.ru);
      if (ru === null) return;
      const kk = window.prompt('Атауы (ҚАЗ):', c.title.kk) ?? c.title.kk;
      return run(() => data.updateCollection(c.id, { title: { ru, kk } }), ['collections'], 'Переименовано');
    }
    case 'hide-col':
      return run(() => data.updateCollection(String(d.col || ''), { hidden: d.hidden === '1' }), ['collections'],
        d.hidden === '1' ? 'Сборник скрыт: теперь его видят только админы' : 'Сборник снова виден пользователям');
    case 'hide-set':
      ui.setsOf = String(d.col || '');
      return run(() => data.setSubjectSetHidden(String(d.col || ''), Number(d.from), d.hidden === '1'), ['collections'],
        d.hidden === '1' ? 'Сборник скрыт: теперь его видят только админы' : 'Сборник снова виден пользователям');
    case 'free-col':
      return run(() => data.updateCollection(String(d.col || ''), { isFree: d.free === '1' }), ['collections'], d.free === '1' ? 'Теперь это пробник — открыт всем' : 'Теперь по подписке');
    case 'delete-col': {
      const c = ui.collections.find((x) => x.id === d.col);
      if (!c || !window.confirm(`Удалить «${c.title.ru}» и все его вопросы (${c.questionCount})? Это нельзя отменить.`)) return;
      return run(() => data.deleteCollection(c.id), ['collections', 'stats'], 'Удалено');
    }
    case 'new-q':
      ui.editQuestionId = NEW_Q;
      return render();
    case 'edit-q':
      ui.editQuestionId = String(d.q || '');
      return render();
    case 'cancel-q':
      ui.editQuestionId = null;
      return render();
    case 'delete-q':
      if (!window.confirm('Удалить этот вопрос?')) return;
      return run(() => data.deleteQuestion(ui.openCollectionId || '', String(d.q || '')), ['questions', 'collections', 'stats'], 'Вопрос удалён');
    case 'rename-bundle': {
      const b2 = ui.bundles.find((x) => x.id === d.bundle);
      const title = b2 && window.prompt('Название симулятора:', b2.title);
      if (!b2 || !title) return;
      return run(() => data.updateBundle(b2.id, { title }), ['bundles'], 'Переименовано');
    }
    case 'free-bundle':
      return run(() => data.updateBundle(String(d.bundle || ''), { isFree: d.free === '1' }), ['bundles'], 'Сохранено');
    case 'delete-bundle': {
      const b2 = ui.bundles.find((x) => x.id === d.bundle);
      if (!b2 || !window.confirm(`Удалить симулятор «${b2.title}»? Сборники и вопросы останутся.`)) return;
      return run(() => data.deleteBundle(b2.id), ['bundles'], 'Симулятор удалён');
    }
  }
}

function wire(): void {
  if (wired) return;
  const el = root();
  if (!el) return;
  wired = true;
  el.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-adm]');
    if (b && el.contains(b)) {
      e.preventDefault();
      void onClick(b);
    }
  });
  el.addEventListener('submit', (e) => {
    const f = (e.target as HTMLElement).closest<HTMLFormElement>('form[data-adm-form]');
    if (f) {
      e.preventDefault();
      void onSubmit(f);
    }
  });
}
