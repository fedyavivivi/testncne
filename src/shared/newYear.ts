// Новогоднее оформление (src/styles/newyear.css) включается само с 1 декабря по 14 января включительно
// и само выключается: руками возвращать обычный вид не нужно.
export function isNewYear(now: Date = new Date()): boolean {
  const month = now.getMonth();
  return month === 11 || (month === 0 && now.getDate() <= 14);
}
