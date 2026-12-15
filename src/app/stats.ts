// Статистика пользователя: попытки из Firestore (attempts, только свои) + расчёты для профиля и карточек.
// Попытки читаются один раз за сеанс (одна попытка = одно чтение), новые дописываются в кэш локально.
import { state } from './store.js';
import { fetchMyAttempts, type AttemptRecord } from './backend.js';
import { hasCollectionProgress } from './progress.js';

export type { AttemptRecord };

import { PASS_RATIO, isPassed } from '../shared/config.js';

/** Порог «пройден» — как на НЦНЭ: 75 из 150 (50 %), для Мини-НЦНЭ 10 из 20. */
export { PASS_RATIO, isPassed };

let cacheUid: string | null = null;
let cache: AttemptRecord[] | null = null;
let pending: Promise<AttemptRecord[]> | null = null;

function uid(): string | null {
  return state.isAuthenticated && state.currentUser?.id ? state.currentUser.id : null;
}

/** Уже загруженные попытки (без запроса). null — ещё не загружены или гость. */
export function cachedAttempts(): AttemptRecord[] | null {
  return cacheUid && cacheUid === uid() ? cache : null;
}

export async function loadMyAttempts(): Promise<AttemptRecord[]> {
  const me = uid();
  if (!me) return [];
  if (cacheUid === me && cache) return cache;
  if (cacheUid === me && pending) return pending;
  cacheUid = me;
  cache = null;
  pending = fetchMyAttempts()
    .then((list) => {
      if (cacheUid === me) cache = list;
      return list;
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}

/** Попытка только что сохранена — дописываем в кэш, чтобы не перечитывать всё. */
export function rememberAttempt(a: AttemptRecord): void {
  if (cache && cacheUid === uid()) cache.push(a);
}

export function resetStatsCache(): void {
  cacheUid = null;
  cache = null;
  pending = null;
}

export interface CollectionStat {
  count: number;
  bestCorrect: number;
  bestTotal: number;
  lastAt: number;
  status: 'passed' | 'started' | 'failed' | 'new';
}

export function ratio(correct: number, total: number): number {
  return total > 0 ? correct / total : 0;
}

export function collectionStat(colId: string, attempts: AttemptRecord[] | null): CollectionStat {
  const list = (attempts || []).filter((a) => a.kind === 'collection' && a.targetId === colId);
  let best: AttemptRecord | null = null;
  for (const a of list) if (!best || ratio(a.correct, a.total) > ratio(best.correct, best.total)) best = a;
  const lastAt = list.reduce((m, a) => Math.max(m, a.createdAt), 0);
  const hasSaved = hasCollectionProgress(colId);
  let status: CollectionStat['status'] = 'new';
  if (best && isPassed(best.correct, best.total)) status = 'passed';
  else if (hasSaved) status = 'started';
  else if (best) status = 'failed';
  return { count: list.length, bestCorrect: best?.correct ?? 0, bestTotal: best?.total ?? 0, lastAt, status };
}

/** Сводка по нескольким сборникам (предмет целиком). pct - средний процент лучших попыток. */
export function setsStat(sets: readonly { id: string }[], attempts: AttemptRecord[] | null): { passed: number; attempts: number; pct: number; lastAt: number } {
  const tried = sets.map((s) => collectionStat(s.id, attempts)).filter((s) => s.count);
  return {
    passed: tried.filter((s) => s.status === 'passed').length,
    attempts: tried.reduce((a, s) => a + s.count, 0),
    pct: tried.length ? Math.round((tried.reduce((a, s) => a + ratio(s.bestCorrect, s.bestTotal), 0) / tried.length) * 100) : 0,
    lastAt: tried.reduce((m, s) => Math.max(m, s.lastAt), 0),
  };
}

/** Сводка по виду тестов: «НЦНЭ» (симулятор) или «Мини-НЦНЭ» (сборники). Проценты — одинаково для обоих. */
export interface TrackSummary {
  count: number;
  /** Последняя попытка (или null). */
  last: AttemptRecord | null;
  /** Лучшая по проценту (при равенстве — более поздняя). */
  best: AttemptRecord | null;
  /** Средний процент верных по всем попыткам (0–100), округлён. */
  avgPct: number;
  /** Сколько попыток выше порога. */
  passedCount: number;
}

export function trackSummary(attempts: readonly AttemptRecord[], kind: AttemptRecord['kind']): TrackSummary {
  const list = attempts.filter((a) => a.kind === kind && a.total > 0).slice().sort((a, b) => a.createdAt - b.createdAt);
  let best: AttemptRecord | null = null;
  for (const a of list) if (!best || ratio(a.correct, a.total) >= ratio(best.correct, best.total)) best = a;
  const avgPct = list.length ? Math.round((list.reduce((s, a) => s + ratio(a.correct, a.total), 0) / list.length) * 100) : 0;
  return {
    count: list.length,
    last: list.length ? list[list.length - 1] : null,
    best,
    avgPct,
    passedCount: list.filter((a) => isPassed(a.correct, a.total)).length,
  };
}
