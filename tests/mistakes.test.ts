import { describe, it, expect } from 'vitest';
import { mergeMistakes, splitQuestionId, accessibleMistakes, MISTAKES_CAP } from '../src/shared/mistakes';

describe('mergeMistakes', () => {
  it('новые ошибки — в начало, без повторов', () => {
    expect(mergeMistakes(['a/1', 'a/2'], ['b/1', 'a/2'], [])).toEqual(['b/1', 'a/2', 'a/1']);
  });

  it('верный ответ убирает вопрос из ошибок', () => {
    expect(mergeMistakes(['a/1', 'a/2', 'a/3'], [], ['a/2'])).toEqual(['a/1', 'a/3']);
  });

  it('пропущенные (не переданы) список не меняют', () => {
    expect(mergeMistakes(['a/1'], [], [])).toEqual(['a/1']);
  });

  it('не больше MISTAKES_CAP, старые отбрасываются', () => {
    const prev = Array.from({ length: MISTAKES_CAP }, (_, i) => `a/${i}`);
    const out = mergeMistakes(prev, ['b/new'], []);
    expect(out).toHaveLength(MISTAKES_CAP);
    expect(out[0]).toBe('b/new');
    expect(out).not.toContain(`a/${MISTAKES_CAP - 1}`);
  });

  it('очередь: не исправленные в тесте по ошибкам уходят в конец', () => {
    const prev = ['a/1', 'a/2', 'a/3', 'a/4'];
    // показаны a/1 и a/2: a/1 исправлен, a/2 снова неверно
    expect(mergeMistakes(prev, [], ['a/1'], MISTAKES_CAP, ['a/2'])).toEqual(['a/3', 'a/4', 'a/2']);
  });

  it('очередь: каждый следующий тест берёт следующую порцию', () => {
    let list = Array.from({ length: 120 }, (_, i) => `a/${i}`);
    const seen = new Set<string>();
    for (let run = 0; run < 3; run++) {
      const shown = list.slice(0, 50);
      shown.forEach((id) => seen.add(id));
      list = mergeMistakes(list, [], [], MISTAKES_CAP, shown); // всё снова неверно
    }
    expect(list).toHaveLength(120);
    expect(seen.size).toBe(120); // за три теста показаны все 120
  });

  it('мусор в старом списке отбрасывается', () => {
    expect(mergeMistakes(['', 'a/1', 'a/1'] as string[], [], [])).toEqual(['a/1']);
  });
});

describe('splitQuestionId / accessibleMistakes', () => {
  it('разбирает «сборник/вопрос»', () => {
    expect(splitQuestionId('col1/q7')).toEqual({ colId: 'col1', qid: 'q7' });
    expect(splitQuestionId('bad')).toBeNull();
    expect(splitQuestionId('a/b/c')).toBeNull();
    expect(splitQuestionId('/q')).toBeNull();
  });

  it('оставляет только открытые сборники, порядок тот же', () => {
    expect(accessibleMistakes(['paid/1', 'free/2', 'free/1', 'bad'], new Set(['free']))).toEqual(['free/2', 'free/1']);
  });
});
