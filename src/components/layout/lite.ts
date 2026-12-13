// Облегчённый режим новогоднего оформления для слабых устройств: гирлянды горят ровно, без смены цветов,
// снега меньше и он рисуется реже. Включается сразу, если устройство само говорит, что слабое,
// или на ходу, если страница стабильно не успевает рисовать кадры. До перезагрузки назад не выключается.
import { createFrameMeter } from '../../shared/frameMeter.js';

interface DeviceHints {
  /** ГБ, есть не во всех браузерах. */
  deviceMemory?: number;
  connection?: { saveData?: boolean };
}

const hints = navigator as Navigator & DeviceHints;
let lite = (hints.deviceMemory ?? 8) <= 2 || (navigator.hardwareConcurrency || 8) <= 2 || hints.connection?.saveData === true;
const listeners: Array<() => void> = [];
const tooSlow = createFrameMeter();

export const isLite = (): boolean => lite;
export const onLite = (fn: () => void): void => void listeners.push(fn);

/** Снег вызывает это на каждый кадр: отдельного счётчика кадров не заводим. */
export function watchFrame(now: number): void {
  if (lite || !tooSlow(now)) return;
  lite = true;
  listeners.forEach((fn) => fn());
}
