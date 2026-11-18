// Чистые функции: Luhn + URL. Запуск: npm test
import { describe, it, expect } from 'vitest';
import { luhnCheck, isSafeImageUrl, looksLikeImageRef } from '../src/shared/utils/validation.js';

describe('luhnCheck', () => {
  it('accepts the demo card with spaces', () => {
    expect(luhnCheck('4242 4242 4242 4242')).toBe(true);
  });
  it('accepts digits without spaces', () => {
    expect(luhnCheck('4242424242424242')).toBe(true);
  });
  it('rejects a bad checksum', () => {
    expect(luhnCheck('4242 4242 4242 4241')).toBe(false);
  });
  it('rejects too short numbers', () => {
    expect(luhnCheck('1234')).toBe(false);
  });
  it('rejects more than 19 digits (monolith upper bound, restored in portion 5)', () => {
    expect(luhnCheck('42424242424242424242')).toBe(false);
  });
  it('rejects empty and non-digit input', () => {
    expect(luhnCheck('')).toBe(false);
    expect(luhnCheck('abcd')).toBe(false);
  });
});

describe('isSafeImageUrl', () => {
  it('rejects external links (tracker) and svg (may contain code)', () => {
    expect(isSafeImageUrl('https://example.com/x.png')).toBe(false);
    expect(isSafeImageUrl('http://example.com/x.png')).toBe(false);
    expect(isSafeImageUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
  });
  it('import parser still recognizes a link as an image (validation rejects it later)', () => {
    expect(looksLikeImageRef('https://example.com/x.png')).toBe(true);
    expect(looksLikeImageRef('just text')).toBe(false);
  });
  it('accepts blob: and data:image/', () => {
    expect(isSafeImageUrl('blob:https://example.com/1')).toBe(true);
    expect(isSafeImageUrl('data:image/png;base64,AAA')).toBe(true);
  });
  it('rejects relative URLs', () => {
    expect(isSafeImageUrl('/img/x.png')).toBe(false);
  });
  it('rejects a data: URL without the ;params part', () => {
    expect(isSafeImageUrl('data:image/png')).toBe(false);
  });
  it('rejects javascript: and empty', () => {
    expect(isSafeImageUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeImageUrl('')).toBe(false);
  });
});
