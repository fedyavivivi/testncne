// Снег поверх новогоднего оформления - как погода в Майнкрафте: квадратные хлопья из «пикселей»
// падают ровно и не спеша, чуть покачиваясь. Ближние крупнее и быстрее, дальние мельче и бледнее.
// Нажатиям не мешает. На экранах с вопросами (тест, разбор) и в админке снега нет, чтобы не отвлекал.
// Не идёт в скрытой вкладке и у тех, кто в системе отключил анимацию.

import { isLite, onLite, watchFrame } from './lite.js';

/** Рисунки хлопьев: # - закрашенный «пиксель». */
const SHAPES = [
  ['#'],
  ['##', '##'],
  ['.#.', '###', '.#.'],
  ['#.#', '.#.', '#.#'],
  ['..#..', '..#..', '#####', '..#..', '..#..'],
];
const QUIET_SCREENS = ['test', 'result', 'admin'];
/** 30 кадров в секунду: для снега хватает, а телефон греется вдвое меньше. */
const FRAME_MS = 1000 / 30;
/** Облегчённый режим: 20 кадров и треть хлопьев, только дальний слой. */
const LITE_FRAME_MS = 1000 / 20;
const LITE_SHARE = 1 / 3;
/** Два слоя: основной снег идёт по небу за карточками, а редкий и бледный - перед страницей, чтобы не закрывать буквы. */
const LAYERS = [
  { className: 'ny-snow ny-snow-back', back: true, areaPerFlake: 7500, max: 190, fade: 1 },
  { className: 'ny-snow ny-snow-front', back: false, areaPerFlake: 30000, max: 36, fade: 0.6 },
];

interface Flake {
  x: number;
  y: number;
  image: HTMLCanvasElement;
  speed: number;
  sway: number;
  phase: number;
  alpha: number;
}

/** Готовые картинки хлопьев: рисуем одну картинку вместо девяти квадратиков. */
const sprites = new Map<string, HTMLCanvasElement>();
function sprite(shape: string[], px: number): HTMLCanvasElement {
  const key = `${shape.join('/')}:${px}`;
  let c = sprites.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = shape[0]!.length * px;
    c.height = shape.length * px;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#fff';
      shape.forEach((row, r) => {
        for (let i = 0; i < row.length; i++) if (row[i] === '#') ctx.fillRect(i * px, r * px, px, px);
      });
    }
    sprites.set(key, c);
  }
  return c;
}

function makeFlake(w: number, h: number): Flake {
  const near = Math.random(); // 0 - далеко, 1 - близко
  const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)]!;
  return {
    x: Math.random() * w,
    y: Math.random() * h,
    image: sprite(shape, shape.length === 1 ? 3 + Math.round(near) : near > 0.75 && shape.length < 5 ? 3 : 2),
    speed: 32 + near * 46,
    sway: 6 + Math.random() * 12,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.5 + near * 0.45,
  };
}

export function startSnow(): void {
  for (const layer of LAYERS) startLayer(layer);
}

function startLayer(layer: (typeof LAYERS)[number]): void {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.className = layer.className;
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);

  let flakes: Flake[] = [];
  let raf = 0;
  let last = 0;

  const resize = (): void => {
    const off = isLite() && !layer.back; // этот слой больше не нужен: холст 0 x 0 не занимает память
    const w = off ? 0 : window.innerWidth;
    const h = off ? 0 : window.innerHeight;
    // На телефоне панель адреса прячется при прокрутке и меняет высоту: хлопья при этом не пересоздаём
    canvas.width = w;
    canvas.height = h;
    const full = Math.min(layer.max, Math.round((w * h) / layer.areaPerFlake));
    const need = isLite() ? Math.round(full * LITE_SHARE) : full;
    while (flakes.length < need) flakes.push(makeFlake(w, h));
    flakes = flakes.slice(0, need);
  };

  const frame = (now: number): void => {
    raf = requestAnimationFrame(frame);
    if (layer.back) watchFrame(now);
    const passed = now - last;
    if (passed < (isLite() ? LITE_FRAME_MS : FRAME_MS) - 2) return;
    last = now;
    const dt = Math.min(passed, 100) / 1000; // после паузы снег не прыгает
    const { width: w, height: h } = canvas;
    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      f.y += f.speed * dt;
      if (f.y > h) {
        f.y = -16;
        f.x = Math.random() * w;
      }
      // целые координаты: края «пикселей» остаются чёткими
      const x = Math.round(f.x + Math.sin(now / 1400 + f.phase) * f.sway);
      const y = Math.round(f.y);
      ctx.globalAlpha = f.alpha * layer.fade;
      ctx.drawImage(f.image, x, y);
    }
  };

  const update = (): void => {
    const on = (layer.back || !isLite()) && !document.hidden && !calm.matches && !QUIET_SCREENS.includes(document.body.dataset.screen || '');
    canvas.hidden = !on;
    if (on && !raf) raf = requestAnimationFrame(frame);
    else if (!on && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };

  resize();
  update();
  window.addEventListener('resize', resize);
  onLite(() => {
    resize();
    update();
  });
  document.addEventListener('visibilitychange', update);
  calm.addEventListener('change', update);
  new MutationObserver(update).observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });
}
