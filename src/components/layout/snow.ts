// Снег за стеклянными панелями: мягкие круглые хлопья падают не спеша, плавным зигзагом.
// Ближние крупнее, быстрее и размытее, дальние мельче и бледнее.
// Нажатиям не мешает. Текст не закрывает: снег всегда за панелями. В разборе и в админке его нет.
// Не идёт в скрытой вкладке и у тех, кто в системе отключил анимацию.

import { isLite, onLite, watchFrame } from './lite.js';

const QUIET_SCREENS = ['result', 'admin'];
/** До 60 кадров в секунду: на 30 зигзаг шёл рывками. На экранах 120 Гц лишние кадры пропускаем. */
const FRAME_MS = 1000 / 60;
/** Облегчённый режим: 20 кадров и пятая часть хлопьев. */
const LITE_FRAME_MS = 1000 / 20;
const LITE_SHARE = 1 / 5;
/** Одна снежинка на столько квадратных пикселей экрана, но не больше MAX_FLAKES. */
const AREA_PER_FLAKE = 4200;
const MAX_FLAKES = 340;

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

/** Готовые картинки хлопьев: мягкий круг рисуем один раз на размер, дальше только копируем. */
const sprites = new Map<number, HTMLCanvasElement>();
function sprite(size: number): HTMLCanvasElement {
  let c = sprites.get(size);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    if (ctx) {
      const r = size / 2;
      const soft = ctx.createRadialGradient(r, r, 0, r, r, r);
      soft.addColorStop(0, '#fff');
      soft.addColorStop(0.45, 'rgba(255, 255, 255, 0.85)');
      soft.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = soft;
      ctx.fillRect(0, 0, size, size);
    }
    sprites.set(size, c);
  }
  return c;
}

/** Диаметр хлопка вместе с мягким краем: дальние 4, ближе 6-8, изредка крупные - 12 и 18. */
function flakeSize(near: number): number {
  if (near > 0.98) return 18;
  if (near > 0.9) return 12;
  return near > 0.6 ? 8 : near > 0.3 ? 6 : 4;
}

function makeFlake(w: number, h: number): Flake {
  const near = Math.random(); // 0 - далеко, 1 - близко
  return {
    x: Math.random() * w,
    y: Math.random() * h,
    image: sprite(flakeSize(near)),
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
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.className = 'ny-snow';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);

  let flakes: Flake[] = [];
  let raf = 0;
  let last = 0;

  const resize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    // На телефоне панель адреса прячется при прокрутке и меняет высоту: хлопья при этом не пересоздаём
    canvas.width = w;
    canvas.height = h;
    const full = Math.min(MAX_FLAKES, Math.round((w * h) / AREA_PER_FLAKE));
    const need = isLite() ? Math.round(full * LITE_SHARE) : full;
    while (flakes.length < need) flakes.push(makeFlake(w, h));
    flakes = flakes.slice(0, need);
  };

  const frame = (now: number): void => {
    raf = requestAnimationFrame(frame);
    watchFrame(now);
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
      ctx.globalAlpha = f.alpha;
      ctx.drawImage(f.image, f.x + zigzag((now / 1000) * f.turn + f.phase) * f.sway, f.y);
    }
  };

  const update = (): void => {
    const screen = document.body.dataset.screen || '';
    const on = !document.hidden && !calm.matches && !QUIET_SCREENS.includes(screen);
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
