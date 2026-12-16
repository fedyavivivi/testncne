// Снег поверх новогоднего оформления - как погода в Майнкрафте: квадратные хлопья из «пикселей»
// падают не спеша, плавным зигзагом. Ближние крупнее и быстрее, дальние мельче и бледнее.
// Нажатиям не мешает. На тесте снег идёт только за карточками, чтобы не закрывал вопрос; в разборе и в админке его нет.
// Не идёт в скрытой вкладке и у тех, кто в системе отключил анимацию.

import { isLite, onLite, watchFrame } from './lite.js';

/** Рисунки хлопьев, # - закрашенный «пиксель». Ровно четыре вида, как в игре: квадрат, плюс, крестик, ромбик. */
const SHAPES = [
  ['#'],
  ['.#.', '###', '.#.'],
  ['#.#', '.#.', '#.#'],
  ['.#.', '#.#', '.#.'],
];
const QUIET_SCREENS = ['result', 'admin'];
/** До 60 кадров в секунду: на 30 зигзаг шёл рывками. На экранах 120 Гц лишние кадры пропускаем. */
const FRAME_MS = 1000 / 60;
/** Облегчённый режим: 20 кадров и пятая часть хлопьев, только дальний слой. */
const LITE_FRAME_MS = 1000 / 20;
const LITE_SHARE = 1 / 5;
/** Два слоя: основной снег идёт по небу за карточками, а редкий и бледный - перед страницей, чтобы не закрывать буквы. */
const LAYERS = [
  { className: 'ny-snow ny-snow-back', back: true, areaPerFlake: 4200, max: 340, fade: 1 },
  { className: 'ny-snow ny-snow-front', back: false, areaPerFlake: 24000, max: 45, fade: 0.6 },
];

interface Flake {
  x: number;
  y: number;
  image: HTMLCanvasElement;
  speed: number;
  /** Зигзаг: размах в пикселях, скорость поворотов и начальная точка. */
  sway: number;
  turn: number;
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

/** Размер «пикселя»: дальние 2, ближе 3, а в небе за карточками изредка попадаются крупные - 4 и 6. */
function pixelSize(near: number, back: boolean): number {
  if (back && near > 0.97) return 6;
  if (back && near > 0.88) return 4;
  return near > 0.6 ? 3 : 2;
}

/** n - номер хлопка: виды идут по очереди, поэтому падают все четыре, даже когда снега мало. */
function makeFlake(w: number, h: number, n: number, back: boolean): Flake {
  const near = Math.random(); // 0 - далеко, 1 - близко
  const shape = SHAPES[n % SHAPES.length]!;
  const px = pixelSize(near, back);
  return {
    x: Math.random() * w,
    y: Math.random() * h,
    image: sprite(shape, shape.length === 1 ? px + 1 : px),
    speed: 32 + near * 46,
    sway: 14 + near * 14 + Math.random() * 10,
    turn: 1.1 + Math.random() * 0.7,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.5 + near * 0.45,
  };
}

/** Зигзаг со скруглёнными углами: от -1 до 1, между поворотами хлопок летит почти по прямой. */
function zigzag(a: number): number {
  return (Math.sin(a) - Math.sin(3 * a) / 9) * 0.9;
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
    while (flakes.length < need) flakes.push(makeFlake(w, h, flakes.length, layer.back));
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
        f.y = -f.image.height;
        f.x = Math.random() * w;
      }
      // дробные координаты: с целыми медленный хлопок заметно прыгает с точки на точку
      ctx.globalAlpha = f.alpha * layer.fade;
      ctx.drawImage(f.image, f.x + zigzag((now / 1000) * f.turn + f.phase) * f.sway, f.y);
    }
  };

  const update = (): void => {
    const screen = document.body.dataset.screen || '';
    const on = (layer.back || (!isLite() && screen !== 'test')) && !document.hidden && !calm.matches && !QUIET_SCREENS.includes(screen);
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
