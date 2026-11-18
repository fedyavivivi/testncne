// Защита от встраивания сайта в чужую страницу (iframe) — кликджекинг и фальшивые «копии» сайта.
// Заголовок X-Frame-Options на surge поставить нельзя, а frame-ancestors в <meta> браузеры игнорируют,
// поэтому проверяем из скрипта: если нас открыли внутри чужой рамки — сайт не запускаем.

/** true — страница открыта внутри iframe чужого сайта; сайт не показываем. */
export function blockIfFramed(): boolean {
  let framed = false;
  try {
    framed = window.top !== window.self;
  } catch {
    framed = true; // чужой домен не даёт даже сравнить — точно рамка
  }
  if (!framed) return false;
  try {
    // Пробуем вывести сайт из рамки на всю вкладку.
    if (window.top) window.top.location.href = window.location.href;
  } catch {
    /* рамка с sandbox не даёт — ниже просто прячем сайт */
  }
  document.documentElement.innerHTML = '';
  const body = document.createElement('body');
  body.style.cssText = 'margin:0;padding:24px;font:16px Arial,sans-serif;';
  const a = document.createElement('a');
  a.href = window.location.href;
  a.target = '_top';
  a.rel = 'noopener';
  a.textContent = 'Откройте Protocol75 в отдельной вкладке';
  body.appendChild(a);
  document.documentElement.appendChild(body);
  return true;
}
