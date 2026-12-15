// Админка → «Пользователи и VIP»: группы, поиск, сортировка, вид карточками или списком.
import { state } from '../../app/store.js';
import { escapeHtml } from '../../shared/utils/escape.js';
import { groupCounts, pickUsers, USER_GROUPS, USER_SORTS, type UserGroup, type UserSort } from '../../shared/adminUsers.js';
import { USERS_LIMIT, type AdmUser } from './data.js';
import { btn, daysLeft, fmtDate, pill } from './parts.js';

const PAGE = { cards: 50, list: 200 };

export const usersView = {
  group: 'all' as UserGroup,
  sort: 'new' as UserSort,
  query: '',
  list: false,
  /** Раскрытая строка в виде «Список». */
  open: '',
  /** Сколько показать сверх первой страницы. */
  shown: 0,
};

function status(u: AdmUser): string {
  const access = u.role === 'admin'
    ? pill('АДМИН', 'purple')
    : u.role === 'teacher' ? pill('ПРЕПОДАВАТЕЛЬ', 'blue')
      : u.vipActive ? pill(`VIP до ${fmtDate(u.vipUntil)} · ${daysLeft(u.vipUntil)} дн.`, 'green') : pill('без VIP', 'gray');
  return `${u.banned ? pill(`ЗАБАНЕН${u.bannedAt ? ` ${fmtDate(u.bannedAt)}` : ''}`, 'red') : ''}${access}`;
}

function accessRow(u: AdmUser): string {
  if (u.role === 'admin') {
    return '<p class="text-[12.5px] text-[color:var(--text-muted)]">Админу открыты все сборники и симуляторы без VIP. Чтобы закрыть доступ, нажмите «Снять админа».</p>';
  }
  if (u.role === 'teacher') {
    return `<div class="flex flex-wrap items-center gap-2 text-[12.5px] text-[color:var(--text-muted)]">Открыто сборников: ${u.teacherCols.length}. Предметы назначаются во вкладке «Преподаватели». ${btn('Открыть «Преподаватели»', 'to-teachers')}</div>`;
  }
  return `<div class="flex flex-wrap items-center gap-1">
        ${btn('+7 дней', 'vip-add', { user: u.id, days: 7 })}
        ${btn('+30 дней', 'vip-add', { user: u.id, days: 30 }, 'primary')}
        ${btn('+90 дней', 'vip-add', { user: u.id, days: 90 })}
        ${btn('До экзамена (30.06)', 'vip-exam', { user: u.id })}
        <input type="date" class="classic-input py-0.5 text-[12.5px]" data-vip-date="${u.id}" aria-label="VIP до даты" />
        ${btn('Выдать до даты', 'vip-set', { user: u.id })}
        ${u.vipUntil > 0 ? btn('Снять VIP', 'vip-revoke', { user: u.id }, 'danger') : ''}
      </div>`;
}

function details(u: AdmUser): string {
  const isMe = u.id === state.currentUser?.id;
  const role = isMe || u.role === 'teacher' ? ''
    : u.role === 'admin' ? btn('Снять админа', 'role', { user: u.id, role: 'student' }, 'danger') : btn('Сделать админом', 'role', { user: u.id, role: 'admin' });
  return `<div class="text-[11.5px] text-[color:var(--text-muted)]">Регистрация ${fmtDate(u.createdAt)} · вход ${fmtDate(u.lastLoginAt)} · последний тест ${fmtDate(u.lastActiveAt)} · тестов ${u.attempts}</div>
      <div class="text-[11.5px] text-[color:var(--text-muted)] break-all">ID <code class="select-all">${escapeHtml(u.id)}</code></div>
      ${accessRow(u)}
      <div class="flex flex-wrap gap-1 border-t border-[color:var(--sub-border)] pt-1.5">
        ${btn('Выйти на всех устройствах', 'user-logout', { user: u.id })}
        ${role}
        ${isMe || u.role === 'admin' ? '' : u.banned ? btn('Разбанить', 'unban', { user: u.id }) : btn('Забанить', 'ban', { user: u.id }, 'danger')}
        ${isMe || u.role === 'admin' ? '' : btn('Удалить', 'delete-user', { user: u.id }, 'danger')}
      </div>`;
}

const contact = (u: AdmUser): string =>
  u.role === 'teacher' && u.username ? `логин <b>${escapeHtml(u.username)}</b>` : `${escapeHtml(u.email)}${u.username ? ` · логин <b>${escapeHtml(u.username)}</b>` : ''}`;

const card = (u: AdmUser): string => `<div class="classic-box p-2.5 space-y-2${u.banned ? ' border-red-600' : ''}" data-user-row="${u.id}">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div class="min-w-0">
          <div class="font-bold text-sm text-[color:var(--text-primary)]">${escapeHtml(u.name)}</div>
          <div class="text-[12.5px] text-[color:var(--text-muted)] break-all">${contact(u)}</div>
        </div>
        <div class="flex flex-wrap gap-1">${status(u)}</div>
      </div>
      ${details(u)}
    </div>`;

function line(u: AdmUser): string {
  const open = usersView.open === u.id;
  return `<li class="adm-line" data-user-row="${u.id}">
      <button type="button" class="adm-line-head" data-adm="user-open" data-user="${u.id}" aria-expanded="${open}">
        <span class="adm-line-name">${escapeHtml(u.name)}<small>${contact(u)}</small></span>
        <span class="adm-line-date">${fmtDate(u.createdAt)}</span>
        <span class="adm-line-status">${status(u)}</span>
      </button>
      ${open ? `<div class="adm-line-body space-y-2">${details(u)}</div>` : ''}
    </li>`;
}

/** total - сколько пользователей всего: загружаются последние USERS_LIMIT. */
export function renderUsers(users: readonly AdmUser[], total: number): string {
  const v = usersView;
  const counts = groupCounts(users, v.query);
  const found = pickUsers(users, v);
  const shown = found.slice(0, PAGE[v.list ? 'list' : 'cards'] + v.shown);
  const chips = USER_GROUPS.map(([id, label]) =>
    `<button type="button" class="adm-chip" data-adm="user-group" data-group="${id}" aria-pressed="${v.group === id}">${label}<b>${counts[id]}</b></button>`).join('');
  const view = (list: boolean, label: string): string =>
    `<button type="button" class="classic-tab ${v.list === list ? 'active' : ''}" data-adm="user-view" data-view="${list ? 'list' : 'cards'}" aria-pressed="${v.list === list}">${label}</button>`;
  const empty = '<div class="classic-box-alt text-xs text-center text-[color:var(--text-muted)]">Никого не найдено</div>';
  return `<div class="space-y-3">
    <form data-adm-form="user-search" class="flex gap-1">
      <input name="q" type="search" value="${escapeHtml(v.query)}" placeholder="Поиск: имя, email, логин или ID с водяного знака" aria-label="Поиск пользователя" class="classic-input flex-1 min-w-0" />
      <button type="submit" class="btn-primary-classic px-3">Найти</button>
    </form>
    <div class="adm-chips" role="group" aria-label="Группа пользователей">${chips}</div>
    <div class="adm-bar">
      <label class="adm-sort"><span>Порядок</span><select class="classic-input" data-adm-change="user-sort">${USER_SORTS.map(([id, label]) => `<option value="${id}" ${v.sort === id ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
      <div class="tab-group" role="group" aria-label="Вид">${view(false, 'Карточки')}${view(true, 'Список')}</div>
    </div>
    <p class="text-[12.5px] text-[color:var(--text-muted)]">Найдено: ${found.length}${shown.length < found.length ? `, показано ${shown.length}` : ''}.${total > USERS_LIMIT ? ` Загружены последние ${USERS_LIMIT} из ${total}.` : ''} «+30 дней» продлевает от даты окончания, если VIP ещё действует.${v.group === 'idle' ? ' Здесь те, кто с VIP не проходил тесты 3 дня и больше: им уходят напоминания.' : ''}</p>
    ${shown.length ? (v.list ? `<ul class="adm-lines">${shown.map(line).join('')}</ul>` : shown.map(card).join('')) : empty}
    ${shown.length < found.length ? `<div class="text-center">${btn('Показать ещё', 'users-more')}</div>` : ''}
  </div>`;
}
