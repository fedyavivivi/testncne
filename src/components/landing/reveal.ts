// Плавное появление блоков главной при прокрутке.
// Лёгкая реализация: один IntersectionObserver, анимируются только opacity и transform
// (их рисует видеокарта, без перерасчёта раскладки), после появления элемент больше не отслеживается.
// Без поддержки IntersectionObserver или при «уменьшить движение» блоки видны сразу.
export function initScrollReveal(): void {
  const items = document.querySelectorAll<HTMLElement>('[data-reveal]');
  if (items.length === 0) return;
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  document.documentElement.classList.add('reveal-ready');
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.1 },
  );
  items.forEach((el) => observer.observe(el));
}
