// События для Google Analytics — лёгкая очередь без Firebase SDK.
// Её можно звать откуда угодно, в том числе из стартового файла (роутер, оболочка): сам SDK аналитики
// грузится позже вместе с Firebase (src/app/analytics.ts) и забирает накопленные события.
// В события НЕ кладём ничего личного: ни email, ни имён, ни uid — только экраны, id сборников, проценты.

export type TrackParams = Record<string, string | number | boolean>;
type Sender = (name: string, params: TrackParams) => void;

const MAX_QUEUE = 50;
let sender: Sender | null = null;
const queue: [string, TrackParams][] = [];

/** Отправить событие (или отложить, пока аналитика не загрузилась). */
export function track(name: string, params: TrackParams = {}): void {
  if (sender) {
    try {
      sender(name, params);
    } catch {
      /* аналитика не должна ломать сайт */
    }
    return;
  }
  if (queue.length < MAX_QUEUE) queue.push([name, params]);
}

/** Аналитика загрузилась — отдаём накопленное и дальше шлём сразу. */
export function setTrackSender(fn: Sender): void {
  sender = fn;
  for (const [name, params] of queue.splice(0)) track(name, params);
}

/** Аналитика выключена (нет measurementId, локальная разработка) — очередь больше не нужна. */
export function disableTracking(): void {
  queue.length = 0;
  sender = () => {};
}
