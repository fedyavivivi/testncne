import { describe, expect, it } from 'vitest';
import { isTeacherEmail, LOGIN_RE, makePassword, openToUser, suggestLogin, teacherEmail, teacherLogin } from '../src/shared/teachers.js';
import { givenSets } from '../src/shared/subjectSets.js';

describe('преподаватели', () => {
  it('логин превращается в служебный адрес и обратно', () => {
    expect(teacherLogin(teacherEmail(' Marat.K '))).toBe('marat.k');
    expect(isTeacherEmail('marat@gmail.com')).toBe(false);
    expect(isTeacherEmail('x@teacher.protocol-75.surge.sh.evil.kz')).toBe(false);
  });
  it('предлагает логин по имени, в том числе казахскому', () => {
    expect(suggestLogin('Айгерім Сәпарова')).toBe('aigerim.saparova');
    expect(suggestLogin('Нұрсұлтан Қожа', ['nursultan.kozha'])).toBe('nursultan.kozha2');
    expect(suggestLogin('Ян')).toBe('yan');
    expect(suggestLogin('!')).toBe('');
    expect(LOGIN_RE.test(suggestLogin('Константин Константинопольский-Задунайский'))).toBe(true);
  });
  it('пароль: нужная длина, без похожих знаков, каждый раз новый', () => {
    const a = makePassword();
    expect(a).toMatch(/^[a-zA-Z2-9]{12}$/);
    expect(a).not.toMatch(/[0O1lI]/);
    expect(makePassword()).not.toBe(a);
  });
  it('без подписки - только открытое; с подпиской - всё', () => {
    const cols = [{ id: 'a', locked: false }, { id: 'b', locked: true }];
    expect(openToUser(cols, { role: 'teacher', vipActive: false })).toHaveLength(1);
    expect(openToUser(cols, { role: 'student', vipActive: false })).toHaveLength(2);
  });
  it('старые сборники делятся только внутри открытых', () => {
    const c = (id: string, locked: boolean) => ({ id, specialtyId: 's', language: 'ru', title: id, isFree: false, questionCount: 50, locked });
    const sets = givenSets([c('a', true), c('b', false)]);
    expect(sets.map((s) => s.questionCount)).toEqual([20, 20, 10]);
    expect(sets.every((s) => s.parts.every((p) => p.colId === 'b'))).toBe(true);
  });
});
