import { describe, expect, it } from 'vitest';
import { drapeShape, garlandShape, spotAt, GARLAND_COLORS } from '../src/shared/garlandShape.js';

const R = 10;
const perimeter = (w: number, h: number): number => 2 * (w + h) - 8 * R + 2 * Math.PI * R;

describe('гирлянда вокруг рамки', () => {
  it('провод идёт без разрывов по всему кругу, в том числе через углы', () => {
    const [w, h] = [371, 183];
    const total = perimeter(w, h);
    let prev = spotAt(0, w, h, R);
    for (let s = 1; s <= Math.ceil(total); s++) {
      const p = spotAt(Math.min(s, total - 1e-6), w, h, R);
      expect(Math.hypot(p.x - prev.x, p.y - prev.y)).toBeLessThanOrEqual(1.001);
      expect(Math.hypot(p.nx, p.ny)).toBeCloseTo(1);
      prev = p;
    }
    expect(prev.x).toBeCloseTo(R, 3);
    expect(prev.y).toBeCloseTo(0, 3);
  });

  it('лампочек кратно числу цветов, поэтому цвета сходятся без шва', () => {
    for (const [w, h] of [[48, 48], [343, 160], [512, 901], [1088, 733]] as const) {
      const g = garlandShape(w, h, R, true);
      expect(g.count % GARLAND_COLORS.length).toBe(0);
      expect(g.lamps.every(Boolean)).toBe(true);
      expect(g.wire.startsWith('M') && g.wire.endsWith('z')).toBe(true);
      expect(g.wire).not.toContain('NaN');
    }
  });

  it('на окошке гирлянда лежит сверху и свисает по бокам, под шапкой висит дугами', () => {
    for (const g of [garlandShape(48, 48, R), garlandShape(343, 160, R), garlandShape(1088, 733, R), drapeShape(390), drapeShape(1040)]) {
      expect(g.lamps.every(Boolean)).toBe(true);
      expect(g.wire.endsWith('z')).toBe(false);
      expect(g.wire + g.lamps.join('') + g.sockets).not.toContain('NaN');
    }
  });
});
