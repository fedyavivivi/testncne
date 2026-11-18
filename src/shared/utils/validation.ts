export function isSafeImageUrl(url: string): boolean {
  const v = String(url || '').trim();
  if (!v) return false;
  // Без window: работает и в браузере, и в vitest (node). Поведение 1:1 из монолита:
  // только абсолютные http/https + строгий data:image/...; — относительные URL отклоняются.
  // blob: оставлен из Vite — object URL из выбора файла в админке.
  if (v.startsWith('blob:')) return true;
  if (/^data:image\/(png|jpeg|jpg|gif|webp|svg\+xml);/i.test(v)) return true;
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export function luhnCheck(num: string): boolean {
  const digits = String(num || '').replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i]);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}
