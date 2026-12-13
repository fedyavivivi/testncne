import { describe, expect, it } from 'vitest';
import { createFrameMeter } from '../src/shared/frameMeter.js';

/** Прогнать кадры с заданными промежутками; true, если хоть раз сказано «не успевает». */
function run(gaps: number[]): boolean {
  const meter = createFrameMeter();
  let now = 1000;
  let slow = false;
  for (const gap of gaps) slow = meter((now += gap)) || slow;
  return slow;
}
const frames = (n: number, ms: number): number[] => Array.from({ length: n }, () => ms);

describe('замер плавности', () => {
  it('плавная страница не считается медленной', () => {
    expect(run(frames(1000, 16.7))).toBe(false);
    expect(run(frames(1000, 8.3))).toBe(false);
  });
  it('стабильно медленная - считается, и не дольше чем за пять секунд', () => {
    expect(run(frames(110, 45))).toBe(true);
    expect(run(frames(25, 200))).toBe(true);
  });
  it('разовый рывок и свёрнутая вкладка не считаются', () => {
    expect(run([...frames(200, 16.7), ...frames(40, 60), ...frames(400, 16.7)])).toBe(false);
    expect(run([...frames(200, 16.7), 60000, 5000, 3000, ...frames(400, 16.7)])).toBe(false);
  });
});
