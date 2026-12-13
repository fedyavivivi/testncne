// Правила сборников / симулятора. Запуск: npm test
import { describe, it, expect, beforeEach } from 'vitest';
import { state, type Question, type Collection, type ExamBundle } from '../src/app/store.js';
import {
  COLLECTION_SIZE,
  EXAM_BUNDLE_SIZE,
  getQuestionsByCollection,
  getQuestionsByBundle,
  getBundleQuestionCount,
  getActiveTestQuestions,
  chunkArray,
  baseTitleWithoutPart,
  makeSplitCollection,
  collectionFillInfo,
  formatExamTime,
  shuffleQuestionOrder,
} from '../src/shared/examRules.js';

const q = (id: number, collectionIds: string[]): Question => ({
  id,
  specialtyId: 'spec-general',
  language: 'ru',
  collectionIds,
  correct: 0,
  image: '',
  translations: { ru: { text: `Q${id}`, options: ['A', 'B'], explanation: '' } },
});
const col = (id: string): Collection => ({ id, specialtyId: 'spec-general', language: 'ru', title: id, isFree: false });

beforeEach(() => {
  state.questions = [q(1, ['c1']), q(2, ['c1', 'c2']), q(3, ['c2'])];
  state.miniQuestions = [q(7, ['c1']), q(8, ['c2'])];
  state.collections = [col('c1'), col('c2')];
  state.examBundles = [{ id: 'b1', title: 'B1', specialtyId: 'spec-general', language: 'ru', isFree: false, collectionIds: ['c1', 'c2'] } as ExamBundle];
  state.testMode = 'collection';
  state.activeCollectionId = 'c1';
  state.activeExamBundleId = null;
  state.questionOrder = [];
});

describe('sizes', () => {
  it('keeps the monolith constants', () => {
    expect(COLLECTION_SIZE).toBe(50);
    expect(EXAM_BUNDLE_SIZE).toBe(150);
  });
});

describe('getQuestionsByCollection', () => {
  it('filters by collection id', () => {
    expect(getQuestionsByCollection('c1').map((x) => x.id)).toEqual([1, 2]);
  });
  it('returns [] for null', () => {
    expect(getQuestionsByCollection(null)).toEqual([]);
  });
});

describe('getQuestionsByBundle', () => {
  it('dedupes questions present in two collections', () => {
    expect(getQuestionsByBundle('b1').map((x) => x.id)).toEqual([1, 2, 3]);
  });
  it('returns [] for an unknown bundle', () => {
    expect(getQuestionsByBundle('nope')).toEqual([]);
  });
});

describe('getBundleQuestionCount / getActiveTestQuestions', () => {
  it('counts bundle questions', () => {
    expect(getBundleQuestionCount(state.examBundles[0])).toBe(3);
    expect(getBundleQuestionCount(null)).toBe(0);
  });
  it('uses the open mini set in collection mode and the bundle in exam mode', () => {
    expect(getActiveTestQuestions().map((x) => x.id)).toEqual([7, 8]);
    state.testMode = 'exam';
    state.activeExamBundleId = 'b1';
    expect(getActiveTestQuestions().map((x) => x.id)).toEqual([1, 2, 3]);
  });
});

describe('chunkArray', () => {
  it('splits into chunks of the given size', () => {
    expect(chunkArray([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });
});

describe('baseTitleWithoutPart', () => {
  it('strips the part suffix', () => {
    expect(baseTitleWithoutPart('Кардиология · Часть 2')).toBe('Кардиология');
  });
  it('keeps a plain title and falls back for empty', () => {
    expect(baseTitleWithoutPart('Кардиология')).toBe('Кардиология');
    expect(baseTitleWithoutPart('')).toBe('Сборник');
  });
});

describe('makeSplitCollection', () => {
  it('creates a new collection with the base title and registers it', () => {
    const before = state.collections.length;
    const created = makeSplitCollection({ ...col('c9'), title: 'Кардиология · Часть 1' });
    expect(created.title).toBe('Кардиология');
    expect(created.id).not.toBe('c9');
    expect(state.collections).toHaveLength(before + 1);
  });
});

describe('collectionFillInfo', () => {
  it('reports count, free slots and fullness', () => {
    expect(collectionFillInfo('c1')).toEqual({ count: 2, free: 48, isFull: false });
  });
});

describe('formatExamTime', () => {
  it('formats zero, minutes and hours', () => {
    expect(formatExamTime(0)).toBe('00:00');
    expect(formatExamTime(-5)).toBe('00:00');
    expect(formatExamTime(61_000)).toBe('01:01');
    expect(formatExamTime(3_661_000)).toBe('01:01:01');
  });
});

describe('shuffleQuestionOrder — случайный порядок внутри сборника', () => {
  const many = (prefix: string, colId: string, n: number) =>
    Array.from({ length: n }, (_, i) => ({ ...q(i, [colId]), id: `${prefix}${i}` }) as unknown as Question);

  beforeEach(() => {
    state.questions = [...many('a', 'A', 50), ...many('b', 'B', 50), ...many('c', 'C', 50)];
    state.collections = [col('A'), col('B'), col('C')];
    state.examBundles = [{ id: 'X', specialtyId: 'spec-general', language: 'ru', title: 'X', collectionIds: ['A', 'B', 'C'], isFree: false } as ExamBundle];
    state.questionOrder = [];
  });

  it('сборник: те же вопросы, другой порядок', () => {
    state.testMode = 'collection';
    state.activeCollectionId = 'B~0';
    state.miniQuestions = getQuestionsByCollection('B').slice(0, 20);
    shuffleQuestionOrder();
    const ids = getActiveTestQuestions().map((x) => String(x.id));
    expect([...ids].sort()).toEqual(state.miniQuestions.map((x) => String(x.id)).sort());
    expect(ids).not.toEqual(state.miniQuestions.map((x) => String(x.id)));
  });

  it('симулятор: вопросы не перескакивают между сборниками', () => {
    state.testMode = 'exam';
    state.activeExamBundleId = 'X';
    shuffleQuestionOrder();
    const ids = getActiveTestQuestions().map((x) => String(x.id));
    expect(ids).toHaveLength(150);
    expect(ids.slice(0, 50).every((id) => id.startsWith('a'))).toBe(true);
    expect(ids.slice(50, 100).every((id) => id.startsWith('b'))).toBe(true);
    expect(ids.slice(100).every((id) => id.startsWith('c'))).toBe(true);
  });
});
