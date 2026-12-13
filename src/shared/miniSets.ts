// Сборники Мини-НЦНЭ по MINI_TEST_SIZE вопросов. В базе сборники хранятся по 50: из них собирается симулятор на 150,
// и на их вопросы ссылаются «Мои ошибки», закладки и заметки. Поэтому базу не режем, а делим каталог здесь:
// от каждого сборника отрезаем полные двадцатки, а остатки соседних сборников складываем в новые сборники.
// Новые сборники в конце базы не сдвигают уже существующие.
import type { Collection, MiniPart, MiniSet } from '../app/store.js';
import { MINI_TEST_SIZE } from './config.js';

/** id сборника по 20: «сборник в базе~номер первого вопроса». Такой же вид проверяют правила (attempts). */
const miniId = (p: MiniPart): string => `${p.colId}~${p.from}`;

/** id сборника в базе по id сборника Мини-НЦНЭ. */
export const baseCollectionId = (id: string): string => id.split('~')[0]!;

const PAID_TITLE = { ru: 'Сборник', kk: 'Жинақ', en: 'Collection' };

function withNumber(title: Collection['title'], n: number): Collection['title'] {
  if (typeof title === 'string') return `${title} ${n}`;
  return Object.fromEntries(Object.entries(title).map(([loc, s]) => [loc, s ? `${s} ${n}` : s]));
}

export function buildMiniSets(collections: readonly Collection[], size = MINI_TEST_SIZE): MiniSet[] {
  const byId = new Map(collections.map((c) => [c.id, c]));
  const out: MiniSet[] = [];
  let paid = 0;
  const free = new Map<string, number>();

  const add = (parts: MiniPart[], hidden: boolean): void => {
    const sources = parts.map((p) => byId.get(p.colId)!);
    const first = sources[0]!;
    // Бесплатный - только если все его вопросы из пробников
    const isFree = sources.every((c) => c.isFree);
    let title: Collection['title'];
    if (isFree) {
      const n = (free.get(first.id) ?? 0) + 1;
      free.set(first.id, n);
      title = (first.questionCount ?? 0) > size ? withNumber(first.title, n) : first.title;
    } else {
      paid += 1;
      title = withNumber(PAID_TITLE, paid);
    }
    out.push({
      id: miniId(parts[0]!),
      specialtyId: first.specialtyId,
      language: first.language,
      title,
      isFree,
      locked: sources.some((c) => c.locked),
      hidden,
      questionCount: parts.reduce((s, p) => s + p.count, 0),
      parts,
    });
  };

  let rest: MiniPart[] = [];
  const restCount = (): number => rest.reduce((s, p) => s + p.count, 0);
  const takeRest = (n: number): MiniPart[] => {
    const taken: MiniPart[] = [];
    let need = n;
    while (need > 0 && rest.length) {
      const p = rest[0]!;
      const count = Math.min(p.count, need);
      taken.push({ ...p, count });
      need -= count;
      if (count === p.count) rest.shift();
      else rest[0] = { ...p, from: p.from + count, count: p.count - count };
    }
    return taken;
  };

  const pack = (list: readonly Collection[], hidden: boolean): void => {
    for (const c of list) {
      const total = c.questionCount ?? 0;
      let from = 0;
      for (; from + size <= total; from += size) add([{ colId: c.id, from, count: size, total }], hidden);
      if (from < total) rest.push({ colId: c.id, from, count: total - from, total });
      while (restCount() >= size) add(takeRest(size), hidden);
    }
    if (rest.length) add(takeRest(size), hidden);
    rest = [];
  };
  pack(collections.filter((c) => !c.hidden), false);
  // Скрытые сборники видит только админ. Они идут после открытых и с ними не смешиваются: у студентов
  // состав и номера те же, а админ видит, какими скрытые станут, если открыть их по порядку.
  pack(collections.filter((c) => c.hidden), true);
  return out;
}
