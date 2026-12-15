import { describe, it, expect } from 'vitest';
import { buildCard, buildRating, perMember, weekRankFloor, groupAmount, groupGoal, rankMembers, weekEndsAt, weekId, type GroupAttempt, type MemberCard } from '../src/shared/groups.js';
import { GROUP_MAX, GROUP_MIN, groupPrice } from '../src/shared/config.js';

// Среда, 16 декабря 2026, 12:00 в Казахстане (UTC+5)
const NOW = Date.UTC(2026, 11, 16, 7);
const DAY = 86_400_000;
const a = (targetId: string, correct: number, at: number, kind: GroupAttempt['kind'] = 'collection', total = 50): GroupAttempt => ({
  kind, targetId, correct, total, createdAt: at,
});

describe('неделя группы', () => {
  it('начинается в понедельник в 00:00 по Казахстану', () => {
    const monday = Date.UTC(2026, 11, 13, 19); // 14 декабря 00:00 UTC+5
    expect(weekId(monday)).toBe(weekId(NOW));
    expect(weekId(monday - 1)).toBe(weekId(NOW) - 1);
    expect(weekEndsAt(NOW)).toBe(monday + 7 * DAY);
  });
});

describe('карточка участника', () => {
  it('в зачёт идёт только первое за неделю прохождение каждого теста', () => {
    const c = buildCard('Аня', [a('c1', 40, NOW - 2000), a('c1', 50, NOW - 1000), a('c2', 10, NOW)], false, NOW);
    expect(c.points).toBe(50);
    expect(c.pct).toBe(67);
  });

  it('прошлая неделя в очки не входит, а тот же сборник на новой неделе снова в зачёте', () => {
    const c = buildCard('Аня', [a('c1', 30, NOW - 7 * DAY), a('c1', 45, NOW)], false, NOW);
    expect(c.points).toBe(45);
  });

  it('скрытые проценты вообще не попадают в карточку, лучший симулятор берётся за всё время', () => {
    const list = [a('b1', 90, NOW - 30 * DAY, 'exam', 150), a('c1', 25, NOW)];
    expect(buildCard('Аня', list, false, NOW)).toMatchObject({ pct: 50, examPct: 60 });
    expect(buildCard('Аня', list, true, NOW)).toMatchObject({ pct: null, examPct: null, points: 25, hidden: true });
    expect(buildCard('Аня', [], false, NOW)).toMatchObject({ points: 0, pct: null, examPct: null, lastAt: 0 });
  });
});

describe('рейтинг и цель', () => {
  const m = (name: string, points: number, week = weekId(NOW)): MemberCard => ({ name, points, week, pct: 50, examPct: null, hidden: false, lastAt: 0 });

  it('равные очки делят место, старая неделя и ноль — без места', () => {
    const r = rankMembers({ a: m('А', 50), b: m('Б', 80), c: m('В', 50), d: m('Г', 10), e: m('Д', 200, weekId(NOW) - 1) }, NOW);
    expect(r.map((x) => [x.uid, x.place])).toEqual([['b', 1], ['a', 2], ['c', 2], ['d', 4], ['e', 0]]);
    expect(groupGoal(r)).toEqual({ done: 190, goal: 500 });
  });
});

describe('рейтинг групп', () => {
  const m = (points: number, pct: number | null = 50, week = weekId(NOW)): MemberCard => ({ name: 'x', points, week, pct, examPct: null, hidden: pct === null, lastAt: 0 });
  const group = (n: number, points: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`u${i}`, m(points)]));

  it('место по очкам на человека: маленькая сильная группа выше большой', () => {
    const small = buildRating('А', group(5, 60), NOW);
    const big = buildRating('Б', group(10, 40), NOW);
    expect(big.points).toBeGreaterThan(small.points);
    expect(small.rank).toBeGreaterThan(big.rank);
    expect([perMember(small), perMember(big)]).toEqual([60, 40]);
  });

  it('группа меньше пяти делится на пять, поэтому одиночка не на первом месте', () => {
    expect(perMember(buildRating('А', group(1, 100), NOW))).toBe(20);
  });

  it('прошлая неделя не в счёт, скрытые проценты не попадают в средний', () => {
    const r = buildRating('А', { a: m(30, 80), b: m(20, null), c: m(500, 100, weekId(NOW) - 1) }, NOW);
    expect(r).toMatchObject({ points: 50, members: 3, pct: 80 });
  });

  it('любая группа этой недели выше любой прошлой, ноль очков в рейтинг не входит', () => {
    const last = buildRating('А', { a: m(20000, 100, weekId(NOW) - 1) }, NOW - 7 * DAY);
    expect(last.rank).toBeLessThan(weekRankFloor(NOW));
    expect(buildRating('Б', group(5, 0), NOW).rank).toBe(weekRankFloor(NOW));
  });
});

describe('сумма за группу', () => {
  it('мест × цена минус 1…99 ₸, для группы всегда одна и та же', () => {
    for (let size = GROUP_MIN; size <= GROUP_MAX; size++) {
      const price = groupPrice(size);
      for (let i = 0; i < 300; i++) {
        const s = groupAmount(`group-${i}`, size);
        expect(s).toBeGreaterThanOrEqual(size * price - 99);
        expect(s).toBeLessThanOrEqual(size * price - 1);
        expect(groupAmount(`group-${i}`, size)).toBe(s);
      }
    }
    for (const bad of [4, 11, 5.5, NaN]) expect(() => groupAmount('g', bad)).toThrow();
  });

  it('чем больше группа, тем дешевле каждому, но сумма за всех растёт', () => {
    const sizes = [5, 6, 7, 8, 9, 10];
    expect(sizes.map(groupPrice)).toEqual([4000, 3900, 3800, 3700, 3600, 3500]);
    expect(sizes.map((n) => n * groupPrice(n))).toEqual([20000, 23400, 26600, 29600, 32400, 35000]);
  });
});
