// Закладки и заметки к вопросам. Запуск: npm test
import { describe, it, expect } from 'vitest';
import { toggleBookmark, setNote, parseNotes, BOOKMARKS_CAP, NOTES_CAP, NOTE_MAX } from '../src/shared/bookmarks.js';

describe('toggleBookmark', () => {
  it('добавляет в начало и убирает повторным нажатием', () => {
    const a = toggleBookmark(['c/q1'], 'c/q2');
    expect(a).toEqual(['c/q2', 'c/q1']);
    expect(toggleBookmark(a, 'c/q1')).toEqual(['c/q2']);
  });
  it('не больше BOOKMARKS_CAP: самая старая закладка уходит', () => {
    const full = Array.from({ length: BOOKMARKS_CAP }, (_, i) => `c/q${i}`);
    const next = toggleBookmark(full, 'c/new');
    expect(next.length).toBe(BOOKMARKS_CAP);
    expect(next[0]).toBe('c/new');
    expect(next).not.toContain(`c/q${BOOKMARKS_CAP - 1}`);
  });
});

describe('setNote', () => {
  it('пустой текст удаляет заметку, длинный обрезается', () => {
    expect(setNote({ 'c/q1': 'a' }, 'c/q1', '   ')).toEqual({});
    expect(setNote({}, 'c/q1', 'x'.repeat(NOTE_MAX + 50))?.['c/q1'].length).toBe(NOTE_MAX);
  });
  it('при максимуме новую не добавить, существующую — можно править', () => {
    const full = Object.fromEntries(Array.from({ length: NOTES_CAP }, (_, i) => [`c/q${i}`, 'x']));
    expect(setNote(full, 'c/new', 'текст')).toBeNull();
    expect(setNote(full, 'c/q0', 'правка')?.['c/q0']).toBe('правка');
  });
});

describe('parseNotes', () => {
  it('берёт только строки', () => {
    expect(parseNotes({ a: 'x', b: 5, c: '' })).toEqual({ a: 'x' });
    expect(parseNotes(null)).toEqual({});
    expect(parseNotes(['x'])).toEqual({});
  });
});
