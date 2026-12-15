// Новогодние гирлянды: под шапкой (drape), вокруг главного блока (по всему кругу) и на окошках
// (по верхнему краю, концы свисают по бокам). Провод вьётся волной, лампочки смотрят то наружу, то внутрь.
// Рисуем только то, что рядом с экраном. В разборе и в админке гирлянд нет.
//
// Чтобы не нагружать слабые устройства:
// - у рамки два слоя огоньков, виден один. Раз в STEP_MS невидимый перекрашиваем на следующий шаг и плавно
//   меняем их местами через opacity. Между шагами гирлянда не тратит ничего;
// - свечение - полупрозрачные круги, а не filter: blur и не box-shadow;
// - в облегчённом режиме (lite.ts), при «уменьшить движение» и в скрытой вкладке цвета стоят на месте.
import { drapeShape, garlandShape, GARLAND_COLORS, GARLAND_PAD, type GarlandShape } from '../../shared/garlandShape.js';
import { isLite, onLite } from './lite.js';

const FRAMES = '.classic-box, .pf-panel, .continue-box, .hero, .classic-box-alt, .about-card, .num-list.plain > li';
const DRAPE_HEIGHT = 56;
/** Гирлянда под шапкой не шире самой шапки. */
const DRAPE_MAX = 1040;
const QUIET_SCREENS = ['result', 'admin'];
const STEP_MS = 1500;
/** Яркость колец свечения, от широкого к узкому (garlandShape.ts). */
const HALO_OPACITY = [0.06, 0.08, 0.12, 0.18];

/** Номер шага: на сколько лампочек сдвинуты цвета. Общий на все рамки, поэтому они бегут вместе. */
let step = 0;

const isQuiet = (): boolean => QUIET_SCREENS.includes(document.body.dataset.screen || '');
const colorOf = (group: number): string => {
  const n = GARLAND_COLORS.length;
  return GARLAND_COLORS[(((group - step) % n) + n) % n]!;
};
const svg = (className: string, w: number, h: number, body: string): string =>
  `<svg class="${className}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none">${body}</svg>`;

/** Провод и один или два слоя огоньков. Цвет задан один раз на группу: перекрасить слой - это поменять восемь атрибутов. */
function layers(shape: GarlandShape, w: number, h: number): string {
  const lights =
    shape.lamps
      .map((lamp, i) => {
        const halo = shape.halos[i]!.map((d, k) => `<path d="${d}" fill-opacity="${HALO_OPACITY[k]}"/>`).join('');
        return `<g fill="${colorOf(i)}">${halo}<path d="${lamp}"/></g>`;
      })
      .join('') + `<path d="${shape.glints}" fill="#fff" opacity=".85"/>`;
  return (
    svg('', w, h, `<path d="${shape.wire}" stroke="#3f7a4c" stroke-width="1.6"/><path d="${shape.sockets}" fill="#2c5a3a"/>`) +
    svg('ny-lights is-on', w, h, lights) +
    (canRun() ? svg('ny-lights', w, h, lights) : '')
  );
}

/** Гирлянда под шапкой: одна на весь сайт, перерисовывается только при смене ширины. */
function drawDrape(): HTMLElement | null {
  const area = document.querySelector('.content-area');
  if (!area) return null;
  let el = area.querySelector<HTMLElement>(':scope > .ny-drape');
  const w = Math.min(document.documentElement.clientWidth, DRAPE_MAX);
  if (el?.dataset.size === String(w)) return el;
  if (!el) {
    el = document.createElement('div');
    el.className = 'ny-drape';
    el.setAttribute('aria-hidden', 'true');
    area.appendChild(el);
  }
  el.dataset.size = String(w);
  el.style.width = `${w}px`;
  el.innerHTML = layers(drapeShape(w), w, DRAPE_HEIGHT);
  return el;
}

function draw(box: HTMLElement): void {
  const w = box.offsetWidth;
  const h = box.offsetHeight;
  const old = box.querySelector<HTMLElement>(':scope > .ny-garland');
  const size = `${w}x${h}`;
  if (old?.dataset.size === size) return;
  old?.remove();
  if (w < 48 || h < 48) return;

  const shape = garlandShape(w, h, parseFloat(getComputedStyle(box).borderTopLeftRadius) || 0, box.classList.contains('hero'));
  const el = document.createElement('span');
  el.className = 'ny-garland';
  el.dataset.size = size;
  el.setAttribute('aria-hidden', 'true');
  el.style.left = `${-GARLAND_PAD - box.clientLeft}px`;
  el.style.top = `${-GARLAND_PAD - box.clientTop}px`;
  el.innerHTML = layers(shape, w + GARLAND_PAD * 2, h + GARLAND_PAD * 2);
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
  let drape = drawDrape();
  window.addEventListener('resize', () => {
    drape = drawDrape();
  });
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
      // Над вопросом хватает одной гирлянды: полоску с номерами не украшаем
      if (box.querySelector('#questionNumberGrid')) continue;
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
    if (document.hidden || isQuiet() || !canRun()) return;
    step += 1;
    if (drape) advance(drape);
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
