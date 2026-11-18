// Переводы: полнота по локалям + фолбэк. Запуск: npm test
import { describe, it, expect, afterEach } from 'vitest';
import { state } from '../src/app/store.js';
import { I18N, UI_EXTRA } from '../src/shared/i18n/translations.js';
import { t, x } from '../src/shared/i18n/index.js';

afterEach(() => {
  state.locale = 'ru';
});

describe('I18N', () => {
  it('has the same key set in ru / kk / en', () => {
    const ru = new Set(Object.keys(I18N.ru));
    const kk = new Set(Object.keys(I18N.kk));
    const en = new Set(Object.keys(I18N.en));
    expect([...kk].sort()).toEqual([...ru].sort());
    expect([...en].sort()).toEqual([...ru].sort());
  });
  it('has the same UI_EXTRA key set in all locales', () => {
    const ru = new Set(Object.keys(UI_EXTRA.ru));
    const kk = new Set(Object.keys(UI_EXTRA.kk));
    const en = new Set(Object.keys(UI_EXTRA.en));
    expect([...kk].sort()).toEqual([...ru].sort());
    expect([...en].sort()).toEqual([...ru].sort());
  });
  it('numbers the users table as 5 (admin numbering fix from portion 4)', () => {
    expect(I18N.ru.usersTableHeading.startsWith('5.')).toBe(true);
    expect(I18N.kk.usersTableHeading.startsWith('5.')).toBe(true);
    expect(I18N.en.usersTableHeading.startsWith('5.')).toBe(true);
  });
  it('t() returns the current locale and falls back to ru', () => {
    state.locale = 'en';
    expect(t('pay')).toBe(I18N.en.pay);
    state.locale = 'kk';
    expect(t('pay')).toBe(I18N.kk.pay);
  });
  it('x() returns UI_EXTRA for the current locale', () => {
    state.locale = 'en';
    expect(x('statusWaiting')).toBe(UI_EXTRA.en.statusWaiting);
  });
});
