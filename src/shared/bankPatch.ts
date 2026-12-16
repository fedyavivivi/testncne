// Обновление вопросов на месте по файлу банка: что именно изменится. Без Firebase, чтобы проверять тестами.
interface Tr { text: string; options: string[]; explanation?: string }
export interface PatchQuestion { translations: Partial<Record<string, Tr>>; correct: number; needsReview?: boolean }

const words = (q: PatchQuestion): Set<string> => {
  const t = q.translations.ru || q.translations.kk;
  return new Set(t ? `${t.text} ${t.options.join(' ')}`.toLowerCase().match(/[\p{L}\d]+/gu) || [] : []);
};

/** Один и тот же ли это вопрос: у исправленного совпадает хотя бы 40% слов, у постороннего почти никогда. */
export function sameQuestion(a: PatchQuestion, b: PatchQuestion): boolean {
  const A = words(a);
  const B = words(b);
  const common = [...A].filter((w) => B.has(w)).length;
  return common >= 0.4 * Math.max(1, Math.min(A.size, B.size));
}

/**
 * Номера вопросов на сайте для вопросов файла, по порядку (null - такого нет). Сначала по номеру из файла. Вопросы, которые
 * добавили позже дополнением (append-….json), получили случайные номера: их находим по месту в сборнике, если текст тот же.
 */
export function matchIds(ids: string[], questions: PatchQuestion[], site: { id: string; data: PatchQuestion & { position?: number } }[]): (string | null)[] {
  const wanted = new Set(ids);
  const have = new Set(site.map((d) => d.id));
  const byPlace = new Map(site.filter((d) => !wanted.has(d.id)).map((d) => [Number(d.data.position), d]));
  return ids.map((id, i) => {
    if (have.has(id)) return id;
    const d = byPlace.get(i + 1);
    return d && sameQuestion(d.data, questions[i]!) ? d.id : null;
  });
}

const correctText = (q: PatchQuestion): string => {
  const t = q.translations.ru || q.translations.kk;
  return (t?.options[q.correct] || '').trim().toLowerCase();
};

/**
 * Что записать в вопрос, чтобы он стал как в файле. null - менять нечего.
 * Картинку не трогаем. Если в файле пояснения нет, а на сайте есть, остаётся то, что на сайте.
 */
export function questionPatch(old: PatchQuestion, next: PatchQuestion): { data: Required<PatchQuestion>; answerChanged: boolean } | null {
  const translations: Record<string, Tr> = {};
  for (const [lang, t] of Object.entries(next.translations)) {
    if (t) translations[lang] = { text: t.text, options: t.options, explanation: t.explanation || old.translations[lang]?.explanation || '' };
  }
  const needsReview = Boolean(next.needsReview);
  const langs = new Set([...Object.keys(translations), ...Object.keys(old.translations)]);
  const same = old.correct === next.correct && Boolean(old.needsReview) === needsReview && [...langs].every((l) => {
    const a = old.translations[l];
    const b = translations[l];
    return a && b && a.text === b.text && (a.explanation || '') === (b.explanation || '')
      && a.options.length === b.options.length && a.options.every((o, i) => o === b.options[i]);
  });
  if (same) return null;
  return { data: { translations, correct: next.correct, needsReview }, answerChanged: correctText(old) !== correctText(next) };
}
