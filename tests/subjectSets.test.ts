// Мини-НЦНЭ по предметам: деление на сборники, «Все темы», подбор вопросов своего теста. Запуск: npm test
import { describe, it, expect } from 'vitest';
import type { Collection, MiniSet } from '../src/app/store.js';
import { SUBJECTS } from '../src/shared/subjects.js';
import { baseCollectionId, buildMiniSets } from '../src/shared/miniSets.js';
import { ALL_TOPICS, anchorOf, buildMixedSets, buildSubjectSets, customTargetId, cut, isCustomTarget, pickPlaces, spread, TRIAL, trialSets } from '../src/shared/subjectSets.js';

const col = (subject: string, questionCount: number, extra: Partial<Collection> = {}): Collection => ({
  id: `subj-${subject}`, subject, questionCount, specialtyId: 's', language: 'kk+ru', title: { ru: subject }, isFree: false, locked: true, ...extra,
});
const free = col('internal-propedeutics', 20, { id: 'subj-internal-propedeutics-free' });
const cols = [free, col('internal-propedeutics', 197), col('pharmacology', 157), col('genetics', 130), col('evidence', 3), col('pediatrics', 247), { ...col('', 50), id: 'old' }];
const places = (sets: MiniSet[]) => sets.flatMap((s) => s.parts.flatMap((p) => Array.from({ length: p.count }, (_, i) => `${p.colId}/${p.from + i}`)));

describe('пробники', () => {
  it('ровно два по 20 и бесплатные, остаток и платные не попадают', () => {
    const old = buildMiniSets([col('', 50, { id: 'trial', isFree: true, locked: false }), col('', 50, { id: 'old' })]);
    const sets = trialSets(old);
    expect(sets.map((s) => [s.id, s.questionCount, s.isFree, s.subject])).toEqual([['trial~0', 20, true, TRIAL], ['trial~20', 20, true, TRIAL]]);
  });
  it('пробник скрыт админом - студентам не показываем', () => {
    expect(trialSets(buildMiniSets([col('', 50, { id: 'trial', isFree: true, hidden: true })]))).toEqual([]);
  });
});

describe('деление предмета', () => {
  it('короткий остаток уходит в последний сборник, длинный - отдельный', () => {
    expect(cut(40)).toEqual([[0, 20], [20, 20]]);
    expect(cut(44)).toEqual([[0, 20], [20, 24]]);
    expect(cut(45)).toEqual([[0, 20], [20, 20], [40, 5]]);
    expect(cut(3)).toEqual([[0, 3]]);
    expect(cut(0)).toEqual([]);
  });

  it('каждый вопрос предметов ровно в одном сборнике, старые сборники не попадают', () => {
    const list = places(buildSubjectSets(cols));
    expect(list.length).toBe(20 + 197 + 157 + 130 + 3 + 247);
    expect(new Set(list).size).toBe(list.length);
    expect(list.some((p) => p.startsWith('old/'))).toBe(false);
  });

  it('нумерация сквозная, все сборники предмета по подписке', () => {
    const own = buildSubjectSets(cols).filter((s) => s.subject === 'internal-propedeutics');
    expect(own.slice(0, 2).map((s) => [(s.title as { ru: string }).ru, s.isFree, s.locked])).toEqual([['Пропедевтика 1', false, true], ['Пропедевтика 2', false, true]]);
  });

  it('id подходит правилам Firestore и не повторяется', () => {
    const ids = [...buildSubjectSets(cols), ...buildMixedSets(cols)].map((s) => s.id).concat(customTargetId('subj-genetics'));
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(id).toMatch(/^[^~]+(~[0-9]+)?$/);
      expect(cols.some((c) => c.id === baseCollectionId(id))).toBe(true);
    }
    expect(isCustomTarget(customTargetId('x'))).toBe(true);
    expect(ids.slice(0, -1).some(isCustomTarget)).toBe(false);
  });
});

describe('«Все темы»', () => {
  const sets = buildMixedSets(cols);
  it('все вопросы всех предметов по разу, педиатрия тоже', () => {
    const list = places(sets);
    expect(list.length).toBe(20 + 197 + 157 + 130 + 3 + 247);
    expect(new Set(list).size).toBe(list.length);
    expect(list.some((p) => p.startsWith('subj-pediatrics'))).toBe(true);
  });
  it('в сборнике 20 вопросов из разных предметов, доступ платный', () => {
    expect(sets.slice(0, -1).every((s) => s.questionCount === 20 && s.subject === ALL_TOPICS)).toBe(true);
    expect(sets.slice(0, -1).every((s) => new Set(s.parts.map((p) => p.colId)).size > 1)).toBe(true);
    expect(sets.every((s) => !s.isFree && s.locked)).toBe(true);
  });
  it('id держатся за основной сборник, а не за «…-free»: старые результаты не теряются', () => {
    expect(sets[0]!.id).toBe('subj-internal-propedeutics~100001');
    expect(anchorOf(cols)!.id).toBe('subj-internal-propedeutics');
  });
  it('скрытый предмет студентам не подмешивается', () => {
    const hidden = cols.map((c) => (c.subject === 'genetics' ? { ...c, hidden: true } : c));
    expect(places(buildMixedSets(hidden)).some((p) => p.startsWith('subj-genetics'))).toBe(false);
  });
});

describe('скрытый сборник внутри предмета', () => {
  const list = cols.map((c) => (c.subject === 'genetics' ? { ...c, hiddenSets: [20] } : c));
  it('помечен скрытым, номера остальных не сдвигаются', () => {
    const own = buildSubjectSets(list).filter((s) => s.subject === 'genetics');
    expect(own.filter((s) => s.hidden).map((s) => s.n)).toEqual([2]);
    expect(own.map((s) => s.id)).toEqual(buildSubjectSets(cols).filter((s) => s.subject === 'genetics').map((s) => s.id));
  });
  it('его вопросов нет во «Всех темах» и в своём тесте', () => {
    const inside = (n: number) => n >= 20 && n < 40;
    const mixed = places(buildMixedSets(list)).filter((p) => p.startsWith('subj-genetics/')).map((p) => Number(p.split('/')[1]));
    expect(mixed.length).toBe(110);
    expect(mixed.some(inside)).toBe(false);
    const all = pickPlaces(list, ['genetics'], 500).get('subj-genetics')!;
    expect(all.length).toBe(110);
    expect(all.some((pos) => inside(pos - 1))).toBe(false);
  });
});

describe('свой тест', () => {
  it('делит поровну, а малый предмет добирает с остальных', () => {
    expect([...spread(30, new Map([['a', 100], ['b', 100], ['c', 3]])).values()].sort((x, y) => x - y)).toEqual([3, 13, 14]);
    expect([...spread(5, new Map([['a', 2]])).values()]).toEqual([2]);
    expect([...spread(2, new Map([['a', 9], ['b', 9], ['c', 9]])).values()].reduce((x, y) => x + y)).toBe(2);
  });
  it('берёт только выбранные предметы, номера с единицы и без повторов', () => {
    for (let i = 0; i < 50; i++) {
      const got = [...pickPlaces(cols, ['internal-propedeutics', 'genetics'], 30)];
      const flat = got.flatMap(([c, pos]) => pos.map((p) => `${c}:${p}`));
      expect(flat.length).toBe(30);
      expect(new Set(flat).size).toBe(30);
      for (const [c, pos] of got) {
        const max = cols.find((x) => x.id === c)!.questionCount!;
        expect(pos.every((p) => p >= 1 && p <= max)).toBe(true);
        expect(pos.length).toBeLessThanOrEqual(30); // предел запроса in
      }
      expect(got.every(([c]) => ['subj-internal-propedeutics-free', 'subj-internal-propedeutics', 'subj-genetics'].includes(c))).toBe(true);
    }
  });
  it('не берёт места, которые уже взяты', () => {
    expect([...pickPlaces(cols, ['evidence'], 5, new Set(['subj-evidence:1', 'subj-evidence:3']))]).toEqual([['subj-evidence', [2]]]);
  });
});

it('у каждого предмета есть названия на трёх языках, ключи не повторяются', () => {
  expect(new Set(SUBJECTS.map((s) => s.key)).size).toBe(SUBJECTS.length);
  for (const s of SUBJECTS) for (const l of ['ru', 'kk', 'en'] as const) expect(s.name[l] && s.short[l]).toBeTruthy();
});
