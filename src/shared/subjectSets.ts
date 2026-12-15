// Сборники Мини-НЦНЭ по предметам: «Пропедевтика 1», «Пропедевтика 2»… и «Все темы» из тех же вопросов вперемешку.
// В базе предмет лежит одним сборником, на двадцатки делим здесь. id тот же вид, что проверяют правила: «сборник~число».
import type { Collection, MiniPart, MiniSet } from '../app/store.js';
import { MINI_TEST_SIZE } from './config.js';
import { buildMiniSets } from './miniSets.js';
import { SUBJECTS, subjectByKey } from './subjects.js';

/** Ключ «Все темы» в MiniSet.subject. */
export const ALL_TOPICS = 'all';
/** Ключ бесплатных пробников в MiniSet.subject. */
export const TRIAL = 'trial';
/** Сколько пробников открыто. Столько же написано в оферте (п. 3.4). */
const TRIAL_SETS = 2;
/** Номера после «~» с этого числа - «Все темы» (у сборников предмета там номер первого вопроса). */
const MIXED_FROM = 100_000;
/** Свой тест: «сборник~900000». Такого номера первого вопроса не бывает. */
const CUSTOM_MARK = 900_000;
/** Остаток меньше этого не делаем отдельным сборником, а добавляем к последнему. */
const MIN_TAIL = 5;
/** Во «Все темы» предметы чередуются кусками по столько вопросов: 5 предметов в сборнике. */
const MIXED_CHUNK = 4;

const MIXED_TITLE = { ru: 'Все темы', kk: 'Барлық тақырып', en: 'All topics' };

/**
 * Сборник, за который держим id «Всех тем» и своего теста. Бесплатную когда-то часть предмета («…-free») не берём:
 * иначе id изменятся и старые результаты потеряются.
 */
export const anchorOf = (cols: readonly Collection[]): Collection | undefined => cols.find((c) => !c.id.endsWith('-free')) ?? cols[0];

export const customTargetId = (colId: string): string => `${colId}~${CUSTOM_MARK}`;
export const isCustomTarget = (targetId: string): boolean => targetId.endsWith(`~${CUSTOM_MARK}`);

/** Сборник базы относится к предмету (а не к старым сборникам по 50). */
export const hasSubject = (c: Collection): boolean => Boolean(subjectByKey(c.subject));

const numbered = (title: Record<string, string>, n: number): Collection['title'] =>
  Object.fromEntries(Object.entries(title).map(([loc, v]) => [loc, `${v} ${n}`]));

/** Как разрезать total вопросов: [откуда, сколько]. */
export function cut(total: number, size = MINI_TEST_SIZE): [number, number][] {
  const out: [number, number][] = [];
  for (let from = 0; from < total; from += size) out.push([from, Math.min(size, total - from)]);
  const last = out[out.length - 1];
  if (out.length > 1 && last && last[1] < MIN_TAIL) {
    out.pop();
    out[out.length - 1]![1] += last[1];
  }
  return out;
}

/** Сборник предмета скрыт отдельно (сам предмет при этом открыт). */
const isSetHidden = (c: Collection, from: number): boolean => (c.hiddenSets ?? []).includes(from);

/** Куски предмета, которые видят студенты: без скрытых сборников. */
export const openParts = (c: Collection): [number, number][] => (c.hidden ? [] : cut(c.questionCount ?? 0).filter(([from]) => !isSetHidden(c, from)));

/** Сколько вопросов предмета открыто студентам. */
export const openCount = (c: Collection): number => openParts(c).reduce((a, [, n]) => a + n, 0);

export const withQuestions = (list: readonly Collection[]): Collection[] => list.filter((c) => hasSubject(c) && (c.questionCount ?? 0) > 0);

/** Сборники всех предметов по порядку. Скрытые (видит только админ) - в конце предмета. */
export function buildSubjectSets(collections: readonly Collection[]): MiniSet[] {
  const cols = withQuestions(collections);
  return SUBJECTS.flatMap((subj) => {
    const own = cols.filter((c) => c.subject === subj.key);
    let n = 0;
    return [...own.filter((c) => !c.hidden), ...own.filter((c) => c.hidden)].flatMap((c) => {
      const total = c.questionCount ?? 0;
      return cut(total).map(([from, count]): MiniSet => {
        n += 1;
        return {
          id: `${c.id}~${from}`, specialtyId: c.specialtyId, language: c.language, title: numbered(subj.short, n),
          isFree: c.isFree, locked: c.locked, hidden: Boolean(c.hidden) || isSetHidden(c, from), questionCount: count, subject: subj.key, n,
          parts: [{ colId: c.id, from, count, total, byPosition: true }],
        };
      });
    });
  });
}

/** Пробники: первые бесплатные сборники из старого «Пробного варианта» (oldSets собирает buildMiniSets). */
export const trialSets = (oldSets: readonly MiniSet[]): MiniSet[] =>
  oldSets.filter((s) => s.isFree && !s.hidden).slice(0, TRIAL_SETS).map((s) => ({ ...s, subject: TRIAL }));

/** Ключ старых сборников, открытых преподавателю, в MiniSet.subject. */
export const GIVEN = 'given';

/** Старые сборники по 50, которые админ открыл преподавателю: студенты их не видят, делим только их между собой. */
export const givenSets = (collections: readonly Collection[]): MiniSet[] =>
  buildMiniSets(collections.filter((c) => !hasSubject(c) && !c.hidden && !c.isFree && !c.locked)).map((s) => ({ ...s, subject: GIVEN }));

/** «Все темы»: каждый сборник из кусков разных предметов. Состав одинаков у всех, пока в предметах те же вопросы. */
export function buildMixedSets(collections: readonly Collection[], size = MINI_TEST_SIZE): MiniSet[] {
  const cols = withQuestions(collections).filter((c) => !c.hidden);
  const order = new Map(SUBJECTS.map((x, i) => [x.key, i]));
  // Кусок получает место от 0 до 1 внутри предмета: большие предметы встречаются чаще, малые - равномерно
  const chunks = SUBJECTS.flatMap((subj) => {
    const own = cols.filter((c) => c.subject === subj.key).flatMap((c) => {
      const total = c.questionCount ?? 0;
      return openParts(c).flatMap(([from, n]) => cutChunks(from, n)).map(([from, count]): MiniPart => ({ colId: c.id, from, count, total, byPosition: true }));
    });
    return own.map((part, i) => ({ part, at: (i + 0.5) / own.length, subj: order.get(subj.key)! }));
  }).sort((a, b) => a.at - b.at || a.subj - b.subj);

  const sets: MiniPart[][] = [];
  let cur: MiniPart[] = [];
  let room = size;
  for (const { part } of chunks) {
    let { from, count } = part;
    while (count > 0) {
      const take = Math.min(count, room);
      cur.push({ ...part, from, count: take });
      from += take;
      count -= take;
      room -= take;
      if (room === 0) {
        sets.push(cur);
        cur = [];
        room = size;
      }
    }
  }
  if (cur.length) {
    if (sets.length && size - room < MIN_TAIL) sets[sets.length - 1]!.push(...cur);
    else sets.push(cur);
  }
  // результаты не теряются, если порядок кусков изменится
  const anchor = anchorOf(cols);
  return sets.map((parts, i): MiniSet => {
    const from = parts.map((p) => cols.find((c) => c.id === p.colId)!);
    return {
      id: `${anchor!.id}~${MIXED_FROM + i + 1}`, specialtyId: anchor!.specialtyId, language: anchor!.language,
      title: numbered(MIXED_TITLE, i + 1), isFree: from.every((c) => c.isFree), locked: from.some((c) => c.locked), hidden: false,
      questionCount: parts.reduce((a, p) => a + p.count, 0), subject: ALL_TOPICS, n: i + 1, parts,
    };
  });
}

function cutChunks(start: number, count: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < count; i += MIXED_CHUNK) out.push([start + i, Math.min(MIXED_CHUNK, count - i)]);
  return out;
}

// ---------- свой тест ----------
export const CUSTOM_MIN = 5;
export const CUSTOM_MAX = 30;

/** Поровну вопросов с предметов; кому не хватает - добираем с остальных. avail: ключ → сколько есть. */
export function spread(n: number, avail: ReadonlyMap<string, number>, rnd: () => number = Math.random): Map<string, number> {
  const out = new Map([...avail.keys()].map((k) => [k, 0]));
  let left = Math.min(n, [...avail.values()].reduce((a, b) => a + b, 0));
  while (left > 0) {
    // лишний вопрос каждый раз достаётся случайному предмету, а не первому в списке
    for (const k of pickRandom([...avail.keys()].filter((x) => out.get(x)! < avail.get(x)!), left, rnd)) {
      out.set(k, out.get(k)! + 1);
      left -= 1;
    }
  }
  return out;
}

/** n случайных элементов без повторов. */
export function pickRandom<T>(list: readonly T[], n: number, rnd: () => number = Math.random): T[] {
  const a = list.slice();
  const k = Math.min(n, a.length);
  for (let i = 0; i < k; i++) {
    const j = i + Math.floor(rnd() * (a.length - i));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a.slice(0, k);
}

/**
 * Случайные места вопросов для своего теста: сборник базы → номера (position, с единицы).
 * skip - уже взятые места «сборник:номер» (когда добираем вместо повторов).
 */
export function pickPlaces(
  collections: readonly Collection[], subjects: readonly string[], n: number, skip: ReadonlySet<string> = new Set(), rnd: () => number = Math.random,
): Map<string, number[]> {
  const bySubject = new Map<string, { colId: string; pos: number }[]>();
  for (const key of subjects) {
    const places = withQuestions(collections)
      .filter((c) => c.subject === key)
      .flatMap((c) => openParts(c).flatMap(([from, n]) => Array.from({ length: n }, (_, i) => ({ colId: c.id, pos: from + i + 1 }))))
      .filter((p) => !skip.has(`${p.colId}:${p.pos}`));
    if (places.length) bySubject.set(key, places);
  }
  const out = new Map<string, number[]>();
  for (const [key, k] of spread(n, new Map([...bySubject].map(([x, v]) => [x, v.length])), rnd)) {
    for (const p of pickRandom(bySubject.get(key)!, k, rnd)) {
      if (!out.has(p.colId)) out.set(p.colId, []);
      out.get(p.colId)!.push(p.pos);
    }
  }
  return out;
}
