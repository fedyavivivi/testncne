// CSV / блочный парсер. Запуск: npm test
import { describe, it, expect } from 'vitest';
import {
  detectCsvDelimiter,
  parseDelimitedCsvRecords,
  isCsvHeaderRow,
  resolveCorrectAnswerIndex,
  parseCsvText,
  CSV_TEMPLATE,
} from '../src/shared/csv/parser.js';

describe('detectCsvDelimiter', () => {
  it('picks semicolon over comma', () => {
    expect(detectCsvDelimiter('a;b;c\n1;2;3')).toBe(';');
  });
  it('picks comma by default', () => {
    expect(detectCsvDelimiter('a,b,c\n1,2,3')).toBe(',');
  });
  it('picks tab when tabs dominate', () => {
    expect(detectCsvDelimiter('a\tb\tc\n1\t2\t3')).toBe('\t');
  });
  it('ignores delimiters inside quotes', () => {
    expect(detectCsvDelimiter('"a;b";c;d\n1;2;3')).toBe(';');
  });
});

describe('parseDelimitedCsvRecords', () => {
  it('keeps a delimiter inside quotes in one field', () => {
    const rows = parseDelimitedCsvRecords('a;"b;c";d\n1;2;3', ';');
    expect(rows[0]).toEqual(['a', 'b;c', 'd']);
    expect(rows[1]).toEqual(['1', '2', '3']);
  });
  it('handles CRLF and quoted quotes', () => {
    const rows = parseDelimitedCsvRecords('a,"b""c"\r\n1,2', ',');
    expect(rows[0]).toEqual(['a', 'b"c']);
  });
});

describe('isCsvHeaderRow', () => {
  it('detects ru / en headers', () => {
    expect(isCsvHeaderRow(['Вопрос', 'Вариант 1'])).toBe(true);
    expect(isCsvHeaderRow(['Question', 'Option 1'])).toBe(true);
  });
  it('rejects data rows', () => {
    expect(isCsvHeaderRow(['Пациент 54 лет', 'Вариант A'])).toBe(false);
  });
});

describe('resolveCorrectAnswerIndex', () => {
  it('maps letters, cyrillic letters and digits', () => {
    expect(resolveCorrectAnswerIndex('A', [])).toBe(0);
    expect(resolveCorrectAnswerIndex('Б', [])).toBe(1);
    expect(resolveCorrectAnswerIndex('5', [])).toBe(4);
  });
  it('matches by option text (case-insensitive)', () => {
    expect(resolveCorrectAnswerIndex('Наблюдение', ['Терапия', 'Наблюдение'])).toBe(1);
  });
  it('returns -1 for unknown', () => {
    expect(resolveCorrectAnswerIndex('Z', ['A', 'B'])).toBe(-1);
  });
});

describe('parseCsvText (delimited)', () => {
  it('skips the header row and parses a valid row', () => {
    const text = 'Вопрос,Вариант 1,Вариант 2,Вариант 3,Вариант 4,Вариант 5,Правильный\nЧто делать?,A,B,C,D,E,B';
    const res = parseCsvText(text);
    expect(res.rowErrors).toEqual([]);
    expect(res.validQuestions).toHaveLength(1);
    expect(res.validQuestions[0].correct).toBe(1);
  });
  it('reports a short row', () => {
    // 'Вопрос,Вариант 1,…' — это шапка, она пропускается без ошибки; короткая строка — не шапка.
    const res = parseCsvText('Текст задачи,В1,В2');
    expect(res.rowErrors.length).toBeGreaterThan(0);
    expect(res.validQuestions).toHaveLength(0);
  });
  it('takes an image from the 8th column and explanation otherwise', () => {
    const withImg = parseCsvText('Q,A1,A2,A3,A4,A5,A,img: https://example.com/x.png');
    expect(withImg.validQuestions[0].image).toBe('https://example.com/x.png');
    const withExpl = parseCsvText('Q,A1,A2,A3,A4,A5,A,Потому что так');
    expect(withExpl.validQuestions[0].explanation).toBe('Потому что так');
  });
});

describe('parseCsvText (pipe-block)', () => {
  it('parses the built-in template', () => {
    const res = parseCsvText(CSV_TEMPLATE);
    expect(res.rowErrors).toEqual([]);
    expect(res.validQuestions).toHaveLength(1);
    expect(res.validQuestions[0].correct).toBe(0);
    expect(res.validQuestions[0].options).toHaveLength(5);
  });
  it('reports a block without question text', () => {
    const res = parseCsvText('===\n| A\n| B\n| C\n| D\n| E\n| A\n');
    expect(res.rowErrors.length).toBeGreaterThan(0);
  });
  it('reports fewer than 6 pipe lines', () => {
    const res = parseCsvText('===\nТекст задачи\n| A\n| B\n');
    expect(res.rowErrors.length).toBeGreaterThan(0);
  });
});
