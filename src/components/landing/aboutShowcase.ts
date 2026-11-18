// Блок «О проекте»: иллюстрация справа меняет сцену по мере прокрутки страницы
// (язык → формат экзамена → бесплатные пробники). Клик по пункту списка тоже переключает сцену.

const SCENES = 3;
let current = 0;
let ticking = false;

export function setAboutScene(index: number): void {
  const root = document.getElementById('aboutShowcase');
  if (!root) return;
  const next = Math.max(0, Math.min(SCENES - 1, index));
  if (next === current && root.querySelector('.showcase-scene.is-active')) return;
  current = next;
  root.querySelectorAll<HTMLElement>('.showcase-scene').forEach((el) => {
    el.classList.toggle('is-active', Number(el.dataset.scene) === next);
  });
  root.querySelectorAll<HTMLElement>('.showcase-steps button').forEach((el) => {
    const on = Number(el.dataset.scene) === next;
    el.classList.toggle('is-active', on);
    el.setAttribute('aria-current', on ? 'step' : 'false');
  });
}

// Сцена зависит от того, где центр блока на экране: в нижней части — первая,
// около середины — вторая, в верхней — третья. Каждой сцене достаётся одинаковый отрезок прокрутки.
function updateFromScroll(): void {
  ticking = false;
  const root = document.getElementById('aboutShowcase');
  if (!root || root.offsetParent === null) return; // главная скрыта
  const rect = root.getBoundingClientRect();
  const vh = window.innerHeight || 1;
  const center = rect.top + rect.height / 2;
  const start = vh * 0.9;
  const end = vh * 0.4;
  const progress = (start - center) / (start - end);
  setAboutScene(Math.floor(Math.max(0, Math.min(0.999, progress)) * SCENES));
}

export function initAboutShowcase(): void {
  window.addEventListener(
    'scroll',
    () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(updateFromScroll);
    },
    { passive: true },
  );
  window.addEventListener('resize', updateFromScroll, { passive: true });
  updateFromScroll();
}
