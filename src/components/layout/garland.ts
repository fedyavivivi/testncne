// Новогодняя гирлянда по краю окошек: один замкнутый провод вокруг всей рамки, лампочки на равном
// расстоянии, в том числе через углы. Цвета бегут по кругу; лампочек всегда кратно числу цветов,
// поэтому круг сходится без шва. Рисуем только то, что рядом с экраном. На тесте, в разборе и в админке гирлянд нет.
//
// Чтобы не нагружать слабые устройства:
// - у рамки два слоя огоньков, виден один. Раз в STEP_MS невидимый перекрашиваем на следующий шаг и плавно
//   меняем их местами через opacity. Между шагами гирлянда не тратит ничего;
// - свечение - полупрозрачные круги, а не filter: blur и не box-shadow;
// - в облегчённом режиме (lite.ts), при «уменьшить движение» и в скрытой вкладке цвета стоят на месте.
import { garlandShape, GARLAND_COLORS, GARLAND_PAD } from '../../shared/garlandShape.js';
import { isLite, onLite } from './lite.js';

const FRAMES = '.classic-box, .pf-panel, .continue-box, .hero, .classic-box-alt';
const QUIET_SCREENS = ['test', 'result', 'admin'];
const STEP_MS = 2400;
/** Яркость колец свечения, от широкого к узкому (garlandShape.ts). */
const HALO_OPACITY = [0.13, 0.2, 0.34];

/** Номер шага: на сколько лампочек сдвинуты цвета. Общий на все рамки, поэтому они бегут вместе. */
let step = 0;

const isQuiet = (): boolean => QUIET_SCREENS.includes(document.body.dataset.screen || '');
const colorOf = (group: number): string => {
  const n = GARLAND_COLORS.length;
  return GARLAND_COLORS[(((group - step) % n) + n) % n]!;
};
const svg = (className: string, w: number, h: number, body: string): string =>
  `<svg class="${className}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none">${body}</svg>`;

function draw(box: HTMLElement): void {
  const w = box.offsetWidth;
  const h = box.offsetHeight;
  const old = box.querySelector<HTMLElement>(':scope > .ny-garland');
  const size = `${w}x${h}`;
  if (old?.dataset.size === size) return;
  old?.remove();
  if (w < 48 || h < 48) return;

  const shape = garlandShape(w, h, parseFloat(getComputedStyle(box).borderTopLeftRadius) || 0);
  const W = w + GARLAND_PAD * 2;
  const H = h + GARLAND_PAD * 2;
  // Цвет задан один раз на группу: перекрасить слой - это поменять восемь атрибутов
  const lights =
    shape.lamps
      .map((lamp, i) => {
        const halo = shape.halos[i]!.map((d, k) => `<path d="${d}" fill-opacity="${HALO_OPACITY[k]}"/>`).join('');
        return `<g fill="${colorOf(i)}">${halo}<path d="${lamp}"/></g>`;
      })
      .join('') + `<path d="${shape.glints}" fill="#fff" opacity=".85"/>`;

  const el = document.createElement('span');
  el.className = 'ny-garland';
  el.dataset.size = size;
  el.setAttribute('aria-hidden', 'true');
  el.style.left = `${-GARLAND_PAD - box.clientLeft}px`;
  el.style.top = `${-GARLAND_PAD - box.clientTop}px`;
  el.innerHTML =
    svg('', W, H, `<path d="${shape.wire}" stroke="#2f7d58" stroke-width="1.4"/><path d="${shape.sockets}" fill="#22543e"/>`) +
    svg('ny-lights is-on', W, H, lights) +
    (canRun() ? svg('ny-lights', W, H, lights) : '');
  box.appendChild(el);
}

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const canRun = (): boolean => !isLite() && !calm.matches;

/** Следующий шаг: красим невидимый слой и меняем слои местами. */
function advance(el: Element): void {
  const [a, b] = el.querySelectorAll('.ny-lights');
  if (!a || !b) return;
  const next = a.classList.contains('is-on') ? b : a;
  next.querySelectorAll('g').forEach((g, i) => g.setAttribute('fill', colorOf(i)));
  a.classList.toggle('is-on', a === next);
  b.classList.toggle('is-on', b === next);
}

const clear = (box: Element): void => box.querySelector(':scope > .ny-garland')?.remove();

export function startGarlands(): void {
  if (!('IntersectionObserver' in window) || !('ResizeObserver' in window)) return;
  const near = new Set<Element>();
  const known = new Set<HTMLElement>();

  const sizes = new ResizeObserver((entries) => {
    for (const e of entries) if (near.has(e.target)) draw(e.target as HTMLElement);
  });
  const visible = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          near.add(e.target);
          draw(e.target as HTMLElement);
        } else {
          near.delete(e.target);
          clear(e.target);
        }
      }
    },
    { rootMargin: '120px' },
  );

  const scan = (): void => {
    const quiet = isQuiet();
    for (const box of known) {
      if (box.isConnected && !quiet) continue;
      sizes.unobserve(box);
      visible.unobserve(box);
      clear(box);
      near.delete(box);
      known.delete(box);
    }
    if (quiet) return;
    for (const box of document.querySelectorAll<HTMLElement>(FRAMES)) {
      if (known.has(box)) {
        if (near.has(box)) draw(box); // содержимое рамки могли перерисовать вместе с гирляндой
        continue;
      }
      // Рамка в рамке остаётся без гирлянды, прокручиваемое окошко её бы обрезало
      if (box.parentElement?.closest(FRAMES) || getComputedStyle(box).overflowY !== 'visible') continue;
      known.add(box);
      sizes.observe(box);
      visible.observe(box);
    }
  };

  let queued = 0;
  const queueScan = (): void => {
    if (queued) return;
    queued = requestAnimationFrame(() => {
      queued = 0;
      scan();
    });
  };
  scan();
  // Запасной слой больше не нужен: освобождаем память
  onLite(() => document.querySelectorAll('.ny-lights:not(.is-on)').forEach((el) => el.remove()));
  window.setInterval(() => {
    if (document.hidden || !near.size || !canRun()) return;
    step += 1;
    for (const box of near) {
      const el = box.querySelector(':scope > .ny-garland');
      if (el) advance(el);
    }
  }, STEP_MS);
  new MutationObserver(queueScan).observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['data-screen'],
  });
}
