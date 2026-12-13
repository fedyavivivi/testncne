// Замер плавности: копит промежутки между кадрами и говорит, когда устройство не успевает.
// Чистая логика без DOM, подключена в src/components/layout/lite.ts.

/** Сколько времени длится один замер. По времени, а не по числу кадров: иначе чем медленнее устройство, тем дольше ждать. */
const WINDOW_MS = 1500;
/** Медленнее 40 кадров в секунду в среднем - не успевает. */
const SLOW_MS = 25;
/** Длинная пауза - это свёрнутая вкладка или загрузка страницы, а не слабое устройство. */
const PAUSE_MS = 400;
/** Сколько медленных замеров подряд нужно: разовый рывок при переходе между разделами не считается. */
const BAD_WINDOWS = 3;

export function createFrameMeter(): (now: number) => boolean {
  let last = 0;
  let sum = 0;
  let count = 0;
  let bad = 0;
  /** Вызывать на каждый кадр. true - устройство стабильно не успевает. */
  return (now) => {
    const gap = now - last;
    last = now;
    if (gap <= 0 || gap > PAUSE_MS) return false;
    sum += gap;
    count += 1;
    if (sum < WINDOW_MS) return false;
    bad = sum / count > SLOW_MS ? bad + 1 : 0;
    sum = 0;
    count = 0;
    return bad >= BAD_WINDOWS;
  };
}
