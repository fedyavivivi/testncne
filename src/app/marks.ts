// Закладки и заметки текущего пользователя: правка в памяти сразу (экран видит её без Firestore),
// запись в профиль — одна на изменение закладки и одна через паузу после набора заметки.
import { state } from './store.js';
import { saveMarks } from './backend.js';
import { toggleBookmark, setNote } from '../shared/bookmarks.js';

/** В закладках ли вопрос. */
export function isBookmarked(qid: string): boolean {
  return Boolean(state.currentUser?.bookmarks?.includes(qid));
}

/** Заметка к вопросу ('' — нет). */
export function noteFor(qid: string): string {
  return state.currentUser?.notes?.[qid] || '';
}

/** Добавить / убрать закладку. Возвращает новое состояние (true — в закладках). */
export function toggleBookmarkFor(qid: string): boolean {
  const user = state.currentUser;
  if (!user || !qid) return false;
  user.bookmarks = toggleBookmark(user.bookmarks || [], qid);
  saveMarks({ bookmarks: user.bookmarks }).catch(() => {
    /* не сохранилось — закладка останется до перезагрузки, сохранится со следующей правкой */
  });
  return user.bookmarks.includes(qid);
}

/** Убрать из закладок вопросы, которых больше нет (удалены админом). */
export function dropBookmarks(ids: string[]): void {
  const user = state.currentUser;
  if (!user || !ids.length) return;
  const drop = new Set(ids);
  const next = (user.bookmarks || []).filter((id) => !drop.has(id));
  if (next.length === (user.bookmarks || []).length) return;
  user.bookmarks = next;
  saveMarks({ bookmarks: next }).catch(() => {});
}

let noteTimer: ReturnType<typeof setTimeout> | null = null;

/** Записать заметки в профиль сейчас (при уходе с вопроса) — если есть несохранённая правка. */
export function flushNotes(): void {
  if (!noteTimer) return;
  clearTimeout(noteTimer);
  noteTimer = null;
  const user = state.currentUser;
  if (user) saveMarks({ notes: user.notes }).catch(() => {});
}

/**
 * Правка заметки. Пишем в профиль через 1,5 с после последнего нажатия (или раньше — flushNotes).
 * false — заметок уже максимум, новую не добавить.
 */
export function editNote(qid: string, text: string): boolean {
  const user = state.currentUser;
  if (!user || !qid) return false;
  const next = setNote(user.notes || {}, qid, text);
  if (!next) return false;
  user.notes = next;
  if (noteTimer) clearTimeout(noteTimer);
  noteTimer = setTimeout(flushNotes, 1500);
  return true;
}
