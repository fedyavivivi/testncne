// Статистика пользователя: попытки из Firestore (attempts, только свои) + расчёты для профиля и карточек.
// Попытки читаются один раз за сеанс (одна попытка = одно чтение), новые дописываются в кэш локально.
import { state } from './store.js';
import { fetchMyAttempts, type AttemptRecord } from './backend.js';
import { hasCollectionProgress } from './progress.js';

export type { AttemptRecord };

/** Порог «пройден»: доля правильных в лучшей попытке. */
export const PASS_RATIO = 0.5;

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
  if (best && ratio(best.correct, best.total) >= PASS_RATIO) status = 'passed';
  else if (hasSaved) status = 'started';
  else if (best) status = 'failed';
  return { count: list.length, bestCorrect: best?.correct ?? 0, bestTotal: best?.total ?? 0, lastAt, status };
}
