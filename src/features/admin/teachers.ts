// Админка → «Преподаватели»: создать аккаунт (логин и пароль), сразу открыть предметы, менять доступ потом.
import { escapeHtml } from '../../shared/utils/escape.js';
import { SUBJECTS } from '../../shared/subjects.js';
import { makePassword, suggestLogin } from '../../shared/teachers.js';
import type { AdmCollection, AdmUser } from './data.js';
import { btn, fmtDate, pill } from './parts.js';

interface Draft { name: string; login: string; password: string; cols: string[] }

export const teachersView = {
  /** Заполненная форма: остаётся на месте, если сервер ответил ошибкой. */
  draft: null as Draft | null,
  /** Только что созданный вход. Пароль нигде не хранится, показываем один раз. */
  created: null as null | { name: string; login: string; password: string },
  /** У кого открыт список предметов. */
  edit: '',
};

export const clearCreated = (): void => {
  teachersView.created = null;
};

export const createdText = (): string => {
  const c = teachersView.created;
  return c ? `Protocol75, вход для преподавателя\nСайт: https://protocol-75.surge.sh/login/\nЛогин: ${c.login}\nПароль: ${c.password}` : '';
};

interface Choice { value: string; label: string; count: number; ids: string[]; hidden: boolean }

/** Что можно открыть: предметы Мини-НЦНЭ (все их сборники разом) и отдельные сборники для симуляторов. */
function choices(cols: readonly AdmCollection[]): { subjects: Choice[]; others: Choice[] } {
  const subjects = SUBJECTS.flatMap((s): Choice[] => {
    const own = cols.filter((c) => c.subject === s.key);
    return own.length ? [{ value: `subject:${s.key}`, label: s.name.ru, count: own.reduce((a, c) => a + c.questionCount, 0), ids: own.map((c) => c.id), hidden: own.every((c) => c.hidden) }] : [];
  });
  const others = cols.filter((c) => !c.subject && !c.isFree).map((c): Choice => ({ value: c.id, label: c.title.ru, count: c.questionCount, ids: [c.id], hidden: c.hidden }));
  return { subjects, others };
}

export function readTeacherForm(fd: FormData, cols: readonly AdmCollection[]): Draft {
  const { subjects, others } = choices(cols);
  const picked = new Set(fd.getAll('cols').map(String));
  return {
    name: String(fd.get('name') || ''), login: String(fd.get('login') || ''), password: String(fd.get('password') || ''),
    cols: [...subjects, ...others].filter((c) => picked.has(c.value)).flatMap((c) => c.ids),
  };
}

const countLabel = (n: number): string => (n ? `выбрано: ${n}` : 'ничего не выбрано');

function picker(cols: readonly AdmCollection[], have: readonly string[]): string {
  const { subjects, others } = choices(cols);
  const on = (c: Choice): boolean => c.ids.some((id) => have.includes(id));
  const row = (c: Choice): string => `<label class="adm-pick"><input type="checkbox" name="cols" value="${escapeHtml(c.value)}" ${on(c) ? 'checked' : ''} /><span>${escapeHtml(c.label)}${c.hidden ? ' <em>скрыт</em>' : ''}</span><small>${c.count}</small></label>`;
  const picked = [...subjects, ...others].filter(on).length;
  return `<fieldset class="adm-picker">
      <legend>Что открыть <span data-picked>${countLabel(picked)}</span></legend>
      ${subjects.length ? `<div class="adm-picks">${subjects.map(row).join('')}</div>` : ''}
      ${others.length ? `<details ${!subjects.length || others.some(on) ? 'open' : ''}><summary>Отдельные сборники: ${others.length}</summary><div class="adm-picks">${others.map(row).join('')}</div></details>` : ''}
      ${subjects.length || others.length ? '' : '<p class="adm-hint">В базе пока нет сборников.</p>'}
    </fieldset>`;
}

/** Галочка нажата: обновляем только счётчик, форму не перерисовываем. */
export function updatePicked(box: HTMLInputElement): void {
  const set = box.closest('fieldset');
  const label = set?.querySelector('[data-picked]');
  if (set && label) label.textContent = countLabel(set.querySelectorAll('input[name="cols"]:checked').length);
}

/** Имя набрали - предлагаем логин, пока человек не написал свой. */
export function suggestFromName(field: HTMLInputElement, teachers: readonly AdmUser[]): void {
  const login = field.form?.elements.namedItem('login') as HTMLInputElement | null;
  if (!login) return;
  if (field === login) login.dataset.own = login.value ? '1' : '';
  else if (field.name === 'name' && !login.dataset.own) login.value = suggestLogin(field.value, teachers.map((t) => t.username || ''));
}

function createdCard(): string {
  const c = teachersView.created;
  if (!c) return '';
  return `<section class="adm-ticket" aria-labelledby="teacherReady">
      <h2 id="teacherReady">Вход для: ${escapeHtml(c.name)}</h2>
      <dl><div><dt>Логин</dt><dd class="select-all">${escapeHtml(c.login)}</dd></div><div><dt>Пароль</dt><dd class="select-all">${escapeHtml(c.password)}</dd></div></dl>
      <p class="adm-hint">Сохраните или отправьте сейчас: пароль показывается один раз, потом посмотреть его нельзя.</p>
      <div class="flex flex-wrap gap-1">${btn('Скопировать для отправки', 'teacher-copy', {}, 'primary')}${btn('Готово', 'teacher-done')}</div>
    </section>`;
}

function createForm(teachers: readonly AdmUser[], cols: readonly AdmCollection[]): string {
  const d = teachersView.draft ?? { name: '', login: '', password: makePassword(), cols: [] };
  return `<form data-adm-form="create-teacher" class="classic-box space-y-3" autocomplete="off">
      <h2 class="adm-h2">Новый преподаватель</h2>
      <div class="adm-fields">
        <label>Имя<input name="name" required maxlength="60" value="${escapeHtml(d.name)}" placeholder="Айгерим Сапарова" class="classic-input" /></label>
        <label>Логин<input name="login" required minlength="3" maxlength="30" value="${escapeHtml(d.login)}" ${d.login ? 'data-own="1"' : ''} placeholder="aigerim.saparova" autocapitalize="none" spellcheck="false" class="classic-input" /></label>
        <label>Пароль<span class="adm-pass"><input name="password" required minlength="8" maxlength="60" value="${escapeHtml(d.password)}" autocapitalize="none" spellcheck="false" class="classic-input" />${btn('Другой', 'teacher-password')}</span></label>
      </div>
      ${picker(cols, d.cols)}
      <button type="submit" class="btn-primary-classic px-4 py-2 text-[13px]">Создать аккаунт</button>
      <p class="adm-hint">Преподаватель входит на обычной странице «Вход» по логину и паролю. Он видит только отмеченное и бесплатные пробники. Почта и подписка не нужны.${teachers.length ? '' : ' Доступ потом можно поменять.'}</p>
    </form>`;
}

function teacherCard(u: AdmUser, cols: readonly AdmCollection[]): string {
  const { subjects, others } = choices(cols);
  const open = [...subjects, ...others].filter((c) => c.ids.some((id) => u.teacherCols.includes(id)));
  const editing = teachersView.edit === u.id;
  return `<li class="classic-box p-3 space-y-3${u.banned ? ' border-red-600' : ''}" data-user-row="${u.id}">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div class="min-w-0">
          <div class="font-bold text-sm text-[color:var(--text-primary)]">${escapeHtml(u.name)}</div>
          <div class="text-[12.5px] text-[color:var(--text-muted)] break-all">логин <b class="select-all">${escapeHtml(u.username || u.email)}</b> · ${u.lastLoginAt ? `вход ${fmtDate(u.lastLoginAt)}` : 'входа ещё не было'} · создан ${fmtDate(u.createdAt)}</div>
        </div>
        ${u.banned ? pill('ДОСТУП ЗАКРЫТ', 'red') : ''}
      </div>
      ${editing
        ? `<form data-adm-form="teacher-cols" data-user="${u.id}" class="space-y-3">${picker(cols, u.teacherCols)}<div class="flex flex-wrap gap-1"><button type="submit" class="btn-primary-classic py-1 px-2.5 text-[12.5px]">Сохранить доступ</button>${btn('Отмена', 'teacher-edit', { user: u.id })}</div></form>`
        : `<ul class="adm-tags">${open.length ? open.map((c) => `<li>${escapeHtml(c.label)}${c.hidden ? ' <em>скрыт</em>' : ''}</li>`).join('') : '<li class="none">Ничего не открыто</li>'}</ul>
      <div class="flex flex-wrap gap-1 border-t border-[color:var(--sub-border)] pt-2">
        ${btn('Изменить доступ', 'teacher-edit', { user: u.id }, 'primary')}
        ${btn('Выйти на всех устройствах', 'user-logout', { user: u.id })}
        ${u.banned ? btn('Вернуть доступ', 'unban', { user: u.id }) : btn('Закрыть доступ', 'ban', { user: u.id }, 'danger')}
        ${btn('Удалить', 'delete-user', { user: u.id }, 'danger')}
      </div>`}
    </li>`;
}

export function renderTeachers(teachers: readonly AdmUser[], cols: readonly AdmCollection[]): string {
  return `<div class="space-y-4">
    ${teachersView.created ? createdCard() : createForm(teachers, cols)}
    <section class="space-y-2">
      <h2 class="adm-h2">Преподаватели: ${teachers.length}</h2>
      ${teachers.length ? `<ul class="space-y-2">${teachers.map((u) => teacherCard(u, cols)).join('')}</ul>` : '<div class="classic-box-alt text-xs text-center text-[color:var(--text-muted)]">Пока никого. Первый аккаунт создаётся в форме выше.</div>'}
      ${teachers.some((u) => u.teacherCols.length) ? '<p class="adm-hint">Скрытые предметы преподаватель не видит, даже если они ему открыты.</p>' : ''}
    </section>
  </div>`;
}
