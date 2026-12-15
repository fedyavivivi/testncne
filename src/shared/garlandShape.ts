// Форма гирлянды вокруг рамки w x h: чистая математика без DOM (рисует src/components/layout/garland.ts).

/** Запас вокруг рамки под провод, лампочки и их свечение. */
export const GARLAND_PAD = 28;
/** По порядку вдоль провода: рядом никогда не стоят одинаковые. */
export const GARLAND_COLORS = ['#ff2438', '#12c94a', '#2460ff', '#ffd60a', '#ff7a0f', '#1fc8ff', '#ff4fae', '#9b3dff'];
const GROUPS = GARLAND_COLORS.length;
/** Примерное расстояние между лампочками: подгоняется, чтобы их вышло ровное число. */
const STEP = 34;
/** На сколько провод отходит от края и какой длины одна волна. */
const WAVE = 5;
const WAVE_LENGTH = 230;
/** Радиусы колец свечения. Обычные круги вместо blur: размытие на слабых телефонах тормозит. */
const HALO_SIZES = [17, 14, 11.5, 9];

interface Spot {
  x: number;
  y: number;
  /** Наружу от рамки. */
  nx: number;
  ny: number;
}

export interface GarlandShape {
  /** Провод одной линией. */
  wire: string;
  sockets: string;
  /** Лампочки по группам одного цвета: 0-я, 8-я, 16-я... затем 1-я, 9-я... */
  lamps: string[];
  /** Свечение тех же групп: кольца от широкого бледного к узкому яркому. */
  halos: string[][];
  glints: string;
  count: number;
}

/** Точка на рамке со скруглёнными углами на расстоянии s от начала верхней стороны, по часовой стрелке. */
export function spotAt(s: number, w: number, h: number, r: number): Spot {
  const arc = (Math.PI / 2) * r;
  const sides = [w - 2 * r, h - 2 * r, w - 2 * r, h - 2 * r];
  const perimeter = sides.reduce((a, b) => a + b + arc, 0);
  let left = ((s % perimeter) + perimeter) % perimeter;
  // Углы рамки: центр скругления после каждой стороны
  const starts = [[r, 0], [w, r], [w - r, h], [0, h - r]] as const;
  const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
  for (let i = 0; i < 4; i++) {
    const [dx, dy] = dirs[i]!;
    const [sx, sy] = starts[i]!;
    const len = sides[i]!;
    if (left <= len) return { x: sx + dx * left, y: sy + dy * left, nx: dy, ny: -dx };
    left -= len;
    if (left <= arc) {
      const a = r ? left / r : 0;
      // Наружная нормаль поворачивается от нормали этой стороны к направлению движения
      const nx = dy * Math.cos(a) + dx * Math.sin(a);
      const ny = -dx * Math.cos(a) + dy * Math.sin(a);
      const cx = sx + dx * len - dy * r;
      const cy = sy + dy * len + dx * r;
      return { x: cx + nx * r, y: cy + ny * r, nx, ny };
    }
    left -= arc;
  }
  return { x: r, y: 0, nx: 0, ny: -1 };
}

const f = (n: number): string => String(Math.round(n * 10) / 10);

/** Овал с центром в (x, y): полуось a вдоль нормали, b поперёк. */
function oval(x: number, y: number, p: Spot, a: number, b: number): string {
  const turn = f((Math.atan2(p.ny, p.nx) * 180) / Math.PI);
  const x1 = x - p.nx * a;
  const y1 = y - p.ny * a;
  const x2 = x + p.nx * a;
  const y2 = y + p.ny * a;
  return `M${f(x1)} ${f(y1)}A${a} ${b} ${turn} 1 1 ${f(x2)} ${f(y2)}A${a} ${b} ${turn} 1 1 ${f(x1)} ${f(y1)}z`;
}

/** Лампочка-свечка: цоколь у провода, острый кончик смотрит от него. side: 1 - наружу, -1 - внутрь рамки. */
function bulb(p: Spot, x: number, y: number, side: number): { lamp: string; socket: string; cx: number; cy: number; glint: string } {
  const nx = p.nx * side;
  const ny = p.ny * side;
  const at = (along: number, across: number): string => `${f(x + nx * along - ny * across)} ${f(y + ny * along + nx * across)}`;
  return {
    socket: `M${at(0, -2)}L${at(4, -2.3)}L${at(4, 2.3)}L${at(0, 2)}z`,
    lamp: `M${at(4, -2.2)}C${at(6, -5.4)} ${at(11, -4.6)} ${at(15, 0)}C${at(11, 4.6)} ${at(6, 5.4)} ${at(4, 2.2)}z`,
    glint: oval(x + nx * 7.5 - 1.2, y + ny * 7.5 - 0.6, { ...p, nx, ny }, 1.8, 0.9),
    cx: x + nx * 8.5,
    cy: y + ny * 8.5,
  };
}

/** Провод по точкам и лампочки через равные промежутки, по очереди наружу и внутрь. */
function build(spot: (s: number) => Spot, length: number, count: number, closed: boolean, side: (i: number, p: Spot) => number): GarlandShape {
  const parts = Math.ceil(length / 5);
  const wire: string[] = [];
  for (let i = 0; i <= parts - (closed ? 1 : 0); i++) {
    const p = spot((i / parts) * length);
    wire.push(`${f(p.x)} ${f(p.y)}`);
  }
  const lamps: string[] = Array.from({ length: GROUPS }, () => '');
  const halos = lamps.map(() => HALO_SIZES.map(() => ''));
  let sockets = '';
  let glints = '';
  for (let i = 0; i < count; i++) {
    const p = spot(((i + 0.5) / count) * length);
    const b = bulb(p, p.x, p.y, side(i, p));
    sockets += b.socket;
    glints += b.glint;
    lamps[i % GROUPS] += b.lamp;
    HALO_SIZES.forEach((size, k) => {
      halos[i % GROUPS]![k] += oval(b.cx, b.cy, p, size, size);
    });
  }
  return { wire: `M${wire.join('L')}${closed ? 'z' : ''}`, sockets, lamps, halos, glints, count };
}


/** Гирлянда под шапкой: висит дугами, лампочки смотрят вниз. */
export function drapeShape(w: number): GarlandShape {
  const swags = Math.max(2, Math.round(w / 210));
  const span = w / swags;
  const spot = (s: number): Spot => {
    const t = (s % span) / span;
    return { x: s, y: 1 + 72 * t * (1 - t), nx: 0, ny: 1 };
  };
  return build(spot, w, swags * Math.max(4, Math.round(span / 30)), false, () => 1);
}

/**
 * Гирлянда на рамке w x h. Провод вьётся волной вокруг края.
 * Замкнутая (closed) идёт по всему кругу, обычная лежит на верхнем крае и свисает по бокам.
 */
export function garlandShape(w: number, h: number, radius: number, closed = false): GarlandShape {
  const r = Math.min(Math.max(radius, 8), w / 2, h / 2);
  const arc = (Math.PI / 2) * r;
  const drop = Math.min(96, h * 0.45 - r);
  const perimeter = 2 * (w + h) - 8 * r + 2 * Math.PI * r;
  const length = closed ? perimeter : w - 2 * r + 2 * arc + 2 * Math.max(0, drop);
  const from = closed ? 0 : -arc - Math.max(0, drop);
  const waves = Math.max(2, Math.round(length / WAVE_LENGTH));
  const spot = (s: number): Spot => {
    const p = spotAt(from + s, w, h, r);
    const off = Math.sin((2 * Math.PI * waves * s) / length) * (closed ? WAVE * 1.4 : WAVE);
    return { ...p, x: p.x + p.nx * off + GARLAND_PAD, y: p.y + p.ny * off + GARLAND_PAD };
  };
  const count = closed ? Math.max(1, Math.round(length / STEP / GROUPS)) * GROUPS : Math.max(GROUPS, Math.round(length / STEP));
  // По бокам узкой рамки лампочки смотрят только наружу: внутри сразу начинается текст
  const tight = !closed || w < 700;
  return build(spot, length, count, closed, (i, p) => (i % 2 && !(tight && Math.abs(p.nx) > 0.5) ? -1 : 1));
}
