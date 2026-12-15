import { describe, expect, it } from 'vitest';
import { groupCounts, pickUsers, type UserRow } from '../src/shared/adminUsers.js';

const DAY = 86_400_000;
const NOW = 1_800_000_000_000;
const user = (id: string, extra: Partial<UserRow> = {}): UserRow => ({
  id, name: id, email: `${id}@mail.kz`, username: null, role: 'student', vipUntil: 0, vipActive: false,
  createdAt: NOW - 100 * DAY, lastLoginAt: null, lastActiveAt: 0, attempts: 0, banned: false, ...extra,
});
const vip = (days: number, extra: Partial<UserRow> = {}): Partial<UserRow> => ({ vipUntil: NOW + days * DAY, vipActive: true, ...extra });
const USERS = [
  user('boss', { role: 'admin', vipActive: true, name: 'Даниил' }),
  user('teach', { role: 'teacher', name: 'Айгерим', username: 'aigerim' }),
  user('busy', vip(20, { lastActiveAt: NOW - DAY, attempts: 9, name: 'Әсел' })),
  user('lazy', vip(5, { lastActiveAt: NOW - 4 * DAY, createdAt: NOW - 50 * DAY })),
  user('fresh', vip(30, { createdAt: NOW - DAY })),
  user('free', { banned: true }),
];
const ids = (group: Parameters<typeof pickUsers>[1]['group'], sort: Parameters<typeof pickUsers>[1]['sort'] = 'new', query = '') =>
  pickUsers(USERS, { group, sort, query }, NOW).map((u) => u.id);

describe('пользователи в админке', () => {
  it('группы: админ и преподаватель не попадают ни в VIP, ни в «Без VIP»', () => {
    expect(ids('vip').sort()).toEqual(['busy', 'fresh', 'lazy']);
    expect(ids('novip')).toEqual(['free']);
    expect(ids('admin')).toEqual(['boss']);
    expect(ids('teacher')).toEqual(['teach']);
    expect(ids('ending')).toEqual(['lazy']);
    expect(ids('banned')).toEqual(['free']);
  });
  it('«не занимаются»: 3 дня без тестов, новичок ещё не считается', () => {
    expect(ids('idle')).toEqual(['lazy']);
  });
  it('порядок', () => {
    expect(ids('all', 'new').slice(0, 2)).toEqual(['fresh', 'lazy']);
    expect(ids('all', 'tests')[0]).toBe('busy');
    expect(ids('all', 'vip').slice(0, 3)).toEqual(['lazy', 'busy', 'fresh']);
    expect(ids('vip', 'old').at(-1)).toBe('fresh');
  });
  it('поиск по логину и счётчики групп под поиск', () => {
    expect(ids('all', 'new', ' AIGERIM ')).toEqual(['teach']);
    expect(groupCounts(USERS, 'aigerim', NOW)).toMatchObject({ all: 1, teacher: 1, vip: 0 });
  });
});
