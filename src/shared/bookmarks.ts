// Закладки и заметки к вопросам. Хранятся в профиле users/{uid} (как «Мои ошибки»):
//   bookmarks — id вопросов «сборник/вопрос», свежие первыми;
//   notes     — { «сборник/вопрос»: текст заметки }.
// Читаются вместе с профилем при входе, отдельных чтений Firestore не нужно.

/** Сколько закладок помним. Столько же разрешают правила firestore.rules. */
export const BOOKMARKS_CAP = 300;
/** Сколько заметок помним. Столько же разрешают правила firestore.rules. */
export const NOTES_CAP = 200;
/** Длина одной заметки. */
export const NOTE_MAX = 500;

/** Добавить вопрос в закладки (в начало) или убрать, если он уже там. */
export function toggleBookmark(list: readonly string[], id: string, cap = BOOKMARKS_CAP): string[] {
  if (list.includes(id)) return list.filter((x) => x !== id);
  return [id, ...list].slice(0, cap);
}

/**
 * Новый набор заметок после правки одной. Пустой текст удаляет заметку.
 * null — заметок уже NOTES_CAP, новую добавить нельзя (правку существующей — можно).
 */
export function setNote(notes: Readonly<Record<string, string>>, id: string, text: string, cap = NOTES_CAP): Record<string, string> | null {
  const value = text.trim().slice(0, NOTE_MAX);
  const next: Record<string, string> = { ...notes };
  if (!value) {
    delete next[id];
    return next;
  }
  if (!(id in next) && Object.keys(next).length >= cap) return null;
  next[id] = value;
  return next;
}

/** Заметки из документа профиля: только строки, не длиннее NOTE_MAX. */
export function parseNotes(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'string' && v.trim()) out[k] = v.slice(0, NOTE_MAX);
  }
  return out;
}
