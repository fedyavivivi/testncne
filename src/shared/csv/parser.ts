// CSV / блочный парсер — чистая функция, без DOM. Поведение 1:1 из монолита.
import { looksLikeImageRef } from '../utils/validation.js';

export interface ParsedQuestionRow {
  text: string;
  options: string[];
  correct: number;
  image: string;
  explanation: string;
}

export interface ParseResult {
  validQuestions: ParsedQuestionRow[];
  rowErrors: string[];
}

export function detectCsvDelimiter(text: string): string {
  const firstLine = text.split(/\r?\n/).find((l) => l.trim().length > 0) || '';
  let inQuotes = false;
  let tabs = 0;
  let commas = 0;
  let semicolons = 0;
  for (let i = 0; i < firstLine.length; i++) {
    const ch = firstLine[i];
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes) {
      if (ch === '\t') tabs++;
      if (ch === ',') commas++;
      if (ch === ';') semicolons++;
    }
  }
  if (tabs > 0 && tabs >= commas && tabs >= semicolons) return '\t';
  return semicolons > commas ? ';' : ',';
}

export function parsePipeBlockFormat(normalizedText: string): ParseResult {
  const validQuestions: ParsedQuestionRow[] = [];
  const rowErrors: string[] = [];
  const rawBlocks = normalizedText
    .split(/^\s*===\s*$/m)
    .map((b) => b.trim())
    .filter((b) => b.length > 0);
  rawBlocks.forEach((block, idx) => {
    const blockNum = idx + 1;
    const lines = block.split(/\r?\n/);
    const questionLines: string[] = [];
    const pipeParts: string[] = [];
    lines.forEach((line) => {
      const trimmedStart = line.trimStart();
      if (trimmedStart.startsWith('|')) pipeParts.push(trimmedStart.slice(1).trim());
      else if (pipeParts.length === 0) questionLines.push(line.trimEnd());
      else if (line.trim().length > 0) pipeParts[pipeParts.length - 1] += '\n' + line.trim();
    });
    const qText = questionLines.join('\n').trim();
    if (!qText) {
      rowErrors.push(`Блок №${blockNum}: отсутствует текст клинической задачи перед строками «|».`);
      return;
    }
    if (pipeParts.length < 6) {
      rowErrors.push(`Блок №${blockNum}: ожидается 5 вариантов и правильный ответ через «|» (всего 6 строк с «|»), найдено ${pipeParts.length}.`);
      return;
    }
    const options = pipeParts.slice(0, 5);
    if (options.some((opt) => !opt)) {
      rowErrors.push(`Блок №${blockNum}: один или несколько из 5 вариантов ответа пустые.`);
      return;
    }
    const correctIdx = resolveCorrectAnswerIndex(pipeParts[5], options);
    if (correctIdx === -1) {
      rowErrors.push(`Блок №${blockNum}: не удалось определить правильный ответ «${pipeParts[5]}» (укажите A–E, 1–5 или текст варианта).`);
      return;
    }
    let image = '';
    let explanation = '';
    if (pipeParts.length >= 7 && pipeParts[6]) {
      const extra = pipeParts[6].replace(/^img:\s*/i, '').trim();
      if (looksLikeImageRef(extra)) image = extra;
      else explanation = pipeParts[6];
    }
    validQuestions.push({ text: qText, options, correct: correctIdx, image, explanation });
  });
  return { validQuestions, rowErrors };
}

export function parseDelimitedCsvRecords(text: string, delimiter: string): string[][] {
  const records: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') inQuotes = false;
      else currentField += ch;
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === delimiter) {
        currentRow.push(currentField.trim());
        currentField = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentField.trim());
        records.push(currentRow);
        currentRow = [];
        currentField = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentField.trim());
        records.push(currentRow);
        currentRow = [];
        currentField = '';
      } else currentField += ch;
    }
  }
  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    records.push(currentRow);
  }
  return records.filter((row) => row.some((cell) => cell.length > 0));
}

export function isCsvHeaderRow(cells: string[]): boolean {
  if (!cells || cells.length < 2) return false;
  const first = cells[0].toLowerCase();
  const second = cells[1].toLowerCase();
  const qHeaders = ['вопрос', 'сұрақ', 'question', 'текст вопроса'];
  const optHeaders = ['вариант 1', 'нұсқа 1', 'option 1', 'variant 1'];
  return qHeaders.includes(first) || optHeaders.includes(second);
}

export function resolveCorrectAnswerIndex(rawCorrect: string, options: string[]): number {
  const val = String(rawCorrect || '').trim();
  const upper = val.toUpperCase();
  if (['1', 'A', 'А'].includes(upper)) return 0;
  if (['2', 'B', 'Б'].includes(upper)) return 1;
  if (['3', 'C', 'В'].includes(upper)) return 2;
  if (['4', 'D', 'Г'].includes(upper)) return 3;
  if (['5', 'E', 'Д'].includes(upper)) return 4;
  const norm = val.toLowerCase();
  return options.findIndex((opt) => opt.trim().toLowerCase() === norm);
}

export function parseCsvText(rawText: string): ParseResult {
  const normalizedText = rawText.replace(/^\uFEFF/, '');
  const isPipeBlock =
    /(?:^|\r?\n)\s*===\s*(?:\r?\n|$)/.test(normalizedText) ||
    normalizedText.split(/\r?\n/).filter((l) => l.trimStart().startsWith('|')).length >= 6;
  if (isPipeBlock) return parsePipeBlockFormat(normalizedText);
  const delimiter = detectCsvDelimiter(normalizedText);
  const records = parseDelimitedCsvRecords(normalizedText, delimiter);
  const validQuestions: ParsedQuestionRow[] = [];
  const rowErrors: string[] = [];
  records.forEach((cells, idx) => {
    const rowNum = idx + 1;
    if (idx === 0 && isCsvHeaderRow(cells)) return;
    const trimmedCells = [...cells];
    while (trimmedCells.length > 7 && trimmedCells[trimmedCells.length - 1] === '') trimmedCells.pop();
    if (trimmedCells.length < 7) {
      rowErrors.push(`Строка №${rowNum}: ожидается 7 колонок (Вопрос, 5 вариантов, Правильный вариант), найдено ${trimmedCells.length}.`);
      return;
    }
    const qText = trimmedCells[0];
    const options = [trimmedCells[1], trimmedCells[2], trimmedCells[3], trimmedCells[4], trimmedCells[5]];
    const correctIdx = resolveCorrectAnswerIndex(trimmedCells[6], options);
    let image = '';
    let explanation = '';
    if (trimmedCells.length >= 8 && trimmedCells[7]) {
      const eighth = trimmedCells[7].replace(/^img:\s*/i, '').trim();
      if (looksLikeImageRef(eighth)) image = eighth;
      else explanation = trimmedCells[7];
    }
    if (!qText) {
      rowErrors.push(`Строка №${rowNum}: пустой текст вопроса.`);
      return;
    }
    if (options.some((opt) => !opt)) {
      rowErrors.push(`Строка №${rowNum}: должны быть заполнены все 5 вариантов ответа.`);
      return;
    }
    if (correctIdx === -1) {
      rowErrors.push(`Строка №${rowNum}: не удалось определить правильный ответ «${trimmedCells[6]}» (укажите A–E или 1–5).`);
      return;
    }
    validQuestions.push({ text: qText, options, correct: correctIdx, image, explanation });
  });
  return { validQuestions, rowErrors };
}

export const CSV_TEMPLATE = `===
Пациент 54 лет поступил с жалобами на давящую боль за грудиной в течение 40 минут, АД 140/90 мм рт. ст., ЧСС 96 уд/мин. На ЭКГ: элевация сегмента ST в V1–V4.
Какова первоочередная тактика?
| Двойная антиагрегантная терапия и экстренное ЧКВ
| Назначение бета-блокаторов в максимальной дозе
| Плановая коронарография через 72 часа
| Внутривенное введение верапамила
| Наблюдение в динамике в течение 6 часов
| A
`;
