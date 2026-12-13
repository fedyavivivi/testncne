// Сохранение незаконченного симулятора НЦНЭ в localStorage. Запуск: npm test
import { describe, it, expect, beforeEach } from 'vitest';
import { state, type Question, type Collection, type ExamBundle } from '../src/app/store.js';
import { getActiveTestQuestions, shuffleQuestionOrder } from '../src/shared/examRules.js';
import {
  saveExamProgress,
  readExamProgress,
  restoreExamProgress,
  clearExamProgress,
  examTimeLeft,
  examAnsweredCount,
  saveCollectionProgress,
  hasCollectionProgress,
} from '../src/app/progress.js';

// В node нет localStorage — простая замена на Map.
const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
  },
});

const q = (id: string, colId: string): Question =>
  ({
    id,
    specialtyId: 'spec-general',
    language: 'ru',
    collectionIds: [colId],
    correct: 0,
    image: '',
    translations: { ru: { text: id, options: ['A', 'B', 'C', 'D'], explanation: '' } },
  }) as unknown as Question;
const col = (id: string): Collection => ({ id, specialtyId: 'spec-general', language: 'ru', title: id, isFree: false });
const many = (colId: string, n: number) => Array.from({ length: n }, (_, i) => q(`${colId}/${i}`, colId));

const HOUR = 60 * 60 * 1000;

/** Как openExamBundle: новый запуск симулятора с перемешанными вопросами и вариантами. */
function startExam(now: number): void {
  state.testMode = 'exam';
  state.activeExamBundleId = 'X';
  state.activeCollectionId = 'A';
  state.currentQuestionIndex = 0;
  state.answers = {};
  state.attemptStartedAt = now;
  state.examEndsAt = now + 3 * HOUR;
  state.questionOptionOrder = {};
  shuffleQuestionOrder();
  getActiveTestQuestions().forEach((x) => {
    state.questionOptionOrder[x.id] = [3, 1, 0, 2].sort(() => Math.random() - 0.5);
  });
}

beforeEach(() => {
  store.clear();
  state.isAuthenticated = true;
  state.currentUser = { id: 'u1' } as typeof state.currentUser;
  state.questions = [...many('A', 50), ...many('B', 50), ...many('C', 50)];
  state.collections = [col('A'), col('B'), col('C')];
  state.examBundles = [{ id: 'X', specialtyId: 'spec-general', language: 'ru', title: 'X', collectionIds: ['A', 'B', 'C'], isFree: false } as ExamBundle];
  state.questionOrder = [];
});

describe('симулятор: сохранение и восстановление', () => {
  it('после «перезагрузки» те же ответы, порядок вопросов и вариантов, текущий вопрос и время', () => {
    const t0 = Date.now();
    startExam(t0);
    const before = getActiveTestQuestions().map((x) => x.id);
    state.answers = { 0: 2, 5: 1, 149: 3 };
    state.currentQuestionIndex = 5;
    const optionOrder = { ...state.questionOptionOrder };
    saveExamProgress();

    // «перезагрузка»: состояние сброшено, новый запуск того же симулятора перемешал всё заново
    startExam(t0 + HOUR);
    const saved = readExamProgress();
    expect(saved).not.toBeNull();
    restoreExamProgress(saved!);

    expect(getActiveTestQuestions().map((x) => x.id)).toEqual(before);
    expect(state.answers).toEqual({ 0: 2, 5: 1, 149: 3 });
    expect(state.questionOptionOrder).toEqual(optionOrder);
    expect(state.currentQuestionIndex).toBe(5);
    // таймер не останавливался: время старта и окончания — прежние
    expect(state.attemptStartedAt).toBe(t0);
    expect(state.examEndsAt).toBe(t0 + 3 * HOUR);
  });

  it('оставшееся время считается от сохранённого окончания; вышло — 0', () => {
    const t0 = 1_000_000;
    startExam(t0);
    state.answers = { 0: 1, 1: 0 };
    saveExamProgress();
    const saved = readExamProgress()!;
    expect(examAnsweredCount(saved)).toBe(2);
    expect(examTimeLeft(saved, t0 + HOUR)).toBe(2 * HOUR);
    expect(examTimeLeft(saved, t0 + 3 * HOUR)).toBe(0);
    expect(examTimeLeft(saved, t0 + 5 * HOUR)).toBe(0);
  });

  it('свой симулятор у каждого аккаунта, гость отдельно', () => {
    startExam(Date.now());
    saveExamProgress();
    state.currentUser = { id: 'u2' } as typeof state.currentUser;
    expect(readExamProgress()).toBeNull();
    state.isAuthenticated = false;
    state.currentUser = null;
    expect(readExamProgress()).toBeNull();
    state.isAuthenticated = true;
    state.currentUser = { id: 'u1' } as typeof state.currentUser;
    expect(readExamProgress()?.bundleId).toBe('X');
  });

  it('clearExamProgress удаляет сохранение; испорченные данные игнорируются', () => {
    startExam(Date.now());
    saveExamProgress();
    clearExamProgress();
    expect(readExamProgress()).toBeNull();
    localStorage.setItem('medaccred_exam_u1', '{не json');
    expect(readExamProgress()).toBeNull();
    localStorage.setItem('medaccred_exam_u1', JSON.stringify({ v: 1, bundleId: 'X', answers: {} }));
    expect(readExamProgress()).toBeNull(); // нет времени старта/окончания
  });

  it('вопрос, удалённый админом, пропадает, добавленный — без ответа, остальные ответы на месте', () => {
    startExam(Date.now());
    const ids = getActiveTestQuestions().map((x) => x.id);
    state.answers = { 0: 1, 1: 2 };
    saveExamProgress();
    const removed = ids[0];
    state.questions = state.questions.filter((x) => x.id !== removed).concat(q('C/new', 'C'));
    startExam(Date.now());
    restoreExamProgress(readExamProgress()!);
    const after = getActiveTestQuestions().map((x) => x.id);
    expect(after).not.toContain(removed);
    expect(after).toContain('C/new');
    expect(state.answers[after.indexOf(ids[1])]).toBe(2);
    expect(Object.keys(state.answers)).toHaveLength(1);
  });

  it('не сохраняет сборник как симулятор и не трогает прогресс сборников', () => {
    state.testMode = 'collection';
    state.activeCollectionId = 'A';
    state.miniQuestions = state.questions.slice(0, 20);
    state.activeExamBundleId = null;
    state.questionOrder = [];
    state.questionOptionOrder = {};
    state.answers = { 0: 1 };
    state.currentQuestionIndex = 0;
    saveExamProgress();
    expect(readExamProgress()).toBeNull();
    saveCollectionProgress();
    expect(hasCollectionProgress('A')).toBe(true);
    startExam(Date.now());
    saveExamProgress();
    clearExamProgress();
    expect(hasCollectionProgress('A')).toBe(true);
  });
});
