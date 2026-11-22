// «Повторить мои ошибки»: список вопросов, на которые пользователь ответил неверно.
// Хранится в профиле users/{uid}.mistakes (id вида «сборник/вопрос», свежие — первыми).
// Пишется в том же обновлении профиля, что и после каждого теста (lastActiveAt, attemptsCount), —
// отдельных записей Firestore не добавляет. Читается вместе с профилем (он и так читается при входе).
import { COLLECTION_SIZE } from './config.js';

/** Сколько ошибок помним. Столько же разрешают правила firestore.rules (≈ 12 КБ в профиле). */
export const MISTAKES_CAP = 300;
/** Сколько вопросов в одном тесте «Повторить мои ошибки»: как в сборнике. */
export const MISTAKES_TEST_SIZE = COLLECTION_SIZE;

/**
 * Новый список ошибок после попытки.
 * wrong — вопросы с неверным ответом (поднимаются в начало), right — с верным (убираются из списка).
 * Пропущенные вопросы не передаются вовсе и список не меняют.
 * toBack — очередь теста «Повторить мои ошибки»: показанные, но не исправленные вопросы уходят в конец,
 * чтобы следующий тест взял следующие MISTAKES_TEST_SIZE и все ошибки проходились по кругу.
 */
export function mergeMistakes(
  prev: readonly string[], wrong: readonly string[], right: readonly string[], cap = MISTAKES_CAP, toBack: readonly string[] = [],
): string[] {
  const drop = new Set([...wrong, ...right, ...toBack]);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of [...wrong, ...prev.filter((p) => !drop.has(p)), ...toBack]) {
    if (typeof id !== 'string' || !id || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
    if (out.length >= cap) break;
  }
  return out;
}

/** Разобрать id «сборник/вопрос». null — id испорчен. */
export function splitQuestionId(id: string): { colId: string; qid: string } | null {
  const i = id.indexOf('/');
  if (i <= 0 || i === id.length - 1 || id.indexOf('/', i + 1) !== -1) return null;
  return { colId: id.slice(0, i), qid: id.slice(i + 1) };
}

/** Ошибки, которые можно открыть: сборник есть в каталоге и не закрыт подпиской. Порядок сохраняется. */
export function accessibleMistakes(ids: readonly string[], openCollections: ReadonlySet<string>): string[] {
  return ids.filter((id) => {
    const p = splitQuestionId(id);
    return Boolean(p && openCollections.has(p.colId));
  });
}
