import { state, type Locale, type Question, type Specialty } from '../../app/store.js';
import { I18N, UI_EXTRA } from './translations.js';

export function t(key: string): string {
  return I18N[state.locale]?.[key] ?? I18N.ru[key] ?? key;
}

export function x(key: string): string {
  return UI_EXTRA[state.locale]?.[key] ?? UI_EXTRA.ru[key] ?? key;
}

/** t() с подстановкой: tf('examStart', { n: 150 }) → «Начать симулятор · 150 вопросов». */
export function tf(key: string, vars: Record<string, string | number>): string {
  return t(key).replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** x() с подстановкой {переменных}. */
export function xf(key: string, vars: Record<string, string | number>): string {
  return x(key).replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** Число со словом в нужной форме: plural('miniQ', 22) → «22 вопроса». Формы в переводе через «|». */
export function plural(key: string, n: number): string {
  const forms = x(key).split('|');
  const rule = new Intl.PluralRules(state.locale).select(n);
  const i = rule === 'one' ? 0 : rule === 'few' || forms.length < 3 ? 1 : 2;
  return `${n} ${forms[Math.min(i, forms.length - 1)]}`;
}

/** Дата в формате текущего языка. */
export function fmtDate(ms: number): string {
  const loc = state.locale === 'kk' ? 'kk-KZ' : state.locale === 'en' ? 'en-GB' : 'ru-RU';
  try {
    return new Date(ms).toLocaleDateString(loc);
  } catch {
    return new Date(ms).toLocaleDateString('ru-RU');
  }
}

/** Название симулятора: стандартные «Симулятор НЦНЭ N» переводятся, остальные (их пишет админ) — как есть. */
export function bundleTitle(title: string): string {
  const m = /^Симулятор НЦНЭ\s*(\d+)$/i.exec(String(title || '').trim());
  return m ? tf('bundleTitleN', { n: m[1] }) : title;
}

export function langBadgeText(langCode: string): string {
  // Сборник на нескольких языках: «kk+ru» -> «ҚАЗ · RU»
  if (langCode.includes('+')) return langCode.split('+').map(langBadgeText).join(' · ');
  if (langCode === 'kk') return 'ҚАЗ';
  if (langCode === 'en') return 'EN';
  return 'RU';
}

/** Язык, на котором записывать новый вопрос в сборник: для двуязычного — текущий язык интерфейса, если он есть в сборнике. */
export function collectionWriteLang(colLang: string | undefined): Locale {
  const langs = String(colLang || 'ru').split('+') as Locale[];
  return langs.includes(state.locale) ? state.locale : langs[0];
}

export function qt(q: Question | null | undefined): { text: string; options: string[]; explanation: string } {
  if (!q || !q.translations) return { text: '', options: [], explanation: '' };
  const byLocale = q.translations[state.locale];
  if (byLocale?.text) return byLocale as { text: string; options: string[]; explanation: string };
  // Английского перевода у вопросов нет: в режиме EN показываем русский (его поймёт больше людей), потом казахский.
  if (state.locale === 'en' && q.translations.ru?.text) {
    return q.translations.ru as { text: string; options: string[]; explanation: string };
  }
  if (q.language && q.translations[q.language as Locale]?.text) {
    return q.translations[q.language as Locale] as { text: string; options: string[]; explanation: string };
  }
  return (q.translations.ru ?? q.translations.kk ?? q.translations.en ?? { text: '', options: [], explanation: '' }) as {
    text: string;
    options: string[];
    explanation: string;
  };
}

export function specialtyName(spec: Specialty | null | undefined): string {
  if (!spec || !spec.name) return '';
  return spec.name[state.locale] ?? spec.name.ru ?? '';
}

export function collectionTitle(col: { title?: string | Partial<Record<Locale, string>> } | null | undefined): string {
  if (!col) return '';
  if (typeof col.title === 'string') return col.title;
  return col.title?.[state.locale] || col.title?.ru || col.title?.kk || '';
}

export function getSpecialtyLabelById(specialtyId: string): string {
  const spec = state.specialties.find((s) => s.id === specialtyId);
  return spec ? specialtyName(spec) : specialtyId || '';
}
