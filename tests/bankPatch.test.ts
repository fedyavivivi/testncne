// Обновление вопросов на месте по файлу банка (Админка → Сборники → «Обновить тексты и пояснения»).
import { describe, it, expect } from 'vitest';
import { matchIds, questionPatch, sameQuestion, type PatchQuestion } from '../src/shared/bankPatch.js';

const q = (over: Partial<PatchQuestion> = {}): PatchQuestion => ({
  translations: {
    ru: { text: 'Какой тромб образуется в венах?', options: ['Белый', 'Красный', 'Смешанный'], explanation: '' },
    kk: { text: 'Венада қандай тромб түзіледі?', options: ['Ақ', 'Қызыл', 'Аралас'], explanation: '' },
  },
  correct: 1, needsReview: false, ...over,
});
const withRu = (ru: Partial<{ text: string; options: string[]; explanation: string }>): PatchQuestion => {
  const x = q();
  return { ...x, translations: { ...x.translations, ru: { ...x.translations.ru!, ...ru } } };
};

describe('questionPatch', () => {
  it('нечего менять: null, даже если порядок полей в базе другой', () => {
    expect(questionPatch(q(), q())).toBeNull();
    expect(questionPatch({ correct: 1, translations: { kk: q().translations.kk, ru: q().translations.ru } }, q())).toBeNull();
  });
  it('новое пояснение записывается, ответ считается прежним', () => {
    const p = questionPatch(q(), withRu({ explanation: 'В венах кровь течёт медленно.' }));
    expect(p?.data.translations.ru?.explanation).toBe('В венах кровь течёт медленно.');
    expect(p?.answerChanged).toBe(false);
  });
  it('пустое пояснение в файле не стирает то, что есть на сайте', () => {
    expect(questionPatch(withRu({ explanation: 'Есть' }), q())).toBeNull();
  });
  it('другой верный ответ', () => {
    expect(questionPatch(q(), q({ correct: 0 }))).toMatchObject({ answerChanged: true, data: { correct: 0 } });
  });
  it('варианты переставлены, а верный тот же: это не другой ответ', () => {
    const p = questionPatch(q(), { ...withRu({ options: ['Красный', 'Белый', 'Смешанный'] }), correct: 0 });
    expect(p?.answerChanged).toBe(false);
  });
  it('снимается пометка «проверить»', () => {
    expect(questionPatch(q({ needsReview: true }), q())?.data.needsReview).toBe(false);
  });
});

describe('matchIds', () => {
  const other: PatchQuestion = { correct: 0, translations: { ru: { text: 'Где всасывается железо?', options: ['Желудок', 'Печень'] } } };
  it('по номеру, а добавленный позже со случайным номером по месту', () => {
    const site = [{ id: 'b-001', data: { ...other, position: 1 } }, { id: 'xYz', data: { ...q(), position: 2 } }];
    expect(matchIds(['b-001', 'b-002'], [other, q()], site)).toEqual(['b-001', 'xYz']);
  });
  it('на том же месте другой вопрос: не трогаем', () => {
    expect(matchIds(['b-001'], [q()], [{ id: 'xYz', data: { ...other, position: 1 } }])).toEqual([null]);
  });
});

describe('sameQuestion', () => {
  it('исправленный вопрос тот же, посторонний нет', () => {
    expect(sameQuestion(q(), withRu({ text: 'Какой вид тромба образуется в венах?' }))).toBe(true);
    const other: PatchQuestion = { correct: 0, translations: { ru: { text: 'Где всасывается железо?', options: ['Желудок', 'Печень'] } } };
    expect(sameQuestion(q(), other)).toBe(false);
  });
});
