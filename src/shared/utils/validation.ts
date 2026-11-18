// Картинка вопроса — только загруженный файл: data:image/(png|jpeg|gif|webp);base64 (так хранится в базе)
// или blob: (предпросмотр выбранного файла в админке). Внешние ссылки нельзя — это трекер (адрес и IP
// тех, кто смотрит вопрос, уходят на чужой сервер). SVG нельзя — в нём бывает код.
export function isSafeImageUrl(url: string): boolean {
  const v = String(url || '').trim();
  if (!v) return false;
  if (v.startsWith('blob:')) return true;
  return /^data:image\/(png|jpeg|jpg|gif|webp);base64,[A-Za-z0-9+/=]+$/i.test(v);
}

/** Для разбора текста импорта: похоже ли поле на картинку (файл или ссылку). Ссылку потом отклонит проверка вопроса. */
export function looksLikeImageRef(url: string): boolean {
  const v = String(url || '').trim();
  return isSafeImageUrl(v) || /^https?:\/\/\S+$/i.test(v);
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
