// Форма гирлянды вокруг рамки w x h: чистая математика без DOM (рисует src/components/layout/garland.ts).

/** Запас вокруг рамки под провод, лампочки и их свечение. */
export const GARLAND_PAD = 16;
/** По порядку вдоль провода: красный, зелёный, синий, жёлтый, оранжевый, голубой, розовый, фиолетовый. */
export const GARLAND_COLORS = ['#ff2438', '#12c94a', '#2460ff', '#ffd60a', '#ff7a0f', '#1fc8ff', '#ff4fae', '#9b3dff'];
const GROUPS = GARLAND_COLORS.length;
/** Примерное расстояние между лампочками: подгоняется, чтобы их вышло ровное число. */
const STEP = 38;
/** На сколько провод отходит от края между лампочками. */
const WAVE = 2.4;
/** Радиусы колец свечения. Обычные круги вместо blur: размытие на слабых телефонах тормозит. */
const HALO_SIZES = [13, 10, 7.5];

interface Spot {
  x: number;
  y: number;
  /** Наружу от рамки. */
  nx: number;
  ny: number;
}

export interface GarlandShape {
  /** Один замкнутый провод. */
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

export function garlandShape(w: number, h: number, radius: number): GarlandShape {
  const r = Math.min(Math.max(radius, 8), w / 2, h / 2);
  const perimeter = 2 * (w + h) - 8 * r + 2 * Math.PI * r;
  const count = Math.max(1, Math.round(perimeter / STEP / GROUPS)) * GROUPS;
  const step = perimeter / count;

  // Между лампочками провод отклоняется то наружу, то внутрь; у самой лампочки лежит на краю
  const parts = Math.ceil(step / 4);
  const wire: string[] = [];
  for (let i = 0; i < count * parts; i++) {
    const s = (i / parts) * step;
    const p = spotAt(s, w, h, r);
    const off = Math.sin((Math.PI * s) / step) * WAVE;
    wire.push(`${f(p.x + p.nx * off + GARLAND_PAD)} ${f(p.y + p.ny * off + GARLAND_PAD)}`);
  }

  const lamps: string[] = Array.from({ length: GROUPS }, () => '');
  const halos = lamps.map(() => HALO_SIZES.map(() => ''));
  let sockets = '';
  let glints = '';
  for (let i = 0; i < count; i++) {
    const p = spotAt(i * step, w, h, r);
    const x = p.x + GARLAND_PAD;
    const y = p.y + GARLAND_PAD;
    sockets += oval(x + p.nx * 2.6, y + p.ny * 2.6, p, 2.2, 2);
    const cx = x - p.nx * 1.2;
    const cy = y - p.ny * 1.2;
    lamps[i % GROUPS] += oval(cx, cy, p, 4.6, 3.7);
    HALO_SIZES.forEach((size, k) => {
      halos[i % GROUPS]![k] += oval(cx, cy, p, size, size);
    });
    // Блик сверху слева на всех сторонах: свет падает одинаково
    glints += oval(cx - 1.1, cy - 1.2, { ...p, nx: 0, ny: 1 }, 1.3, 0.9);
  }
  return { wire: `M${wire.join('L')}z`, sockets, lamps, halos, glints, count };
}
