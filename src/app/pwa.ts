// «Приложение на телефон» (PWA): service worker (public/sw.js), запоминание системного окна установки
// и кнопка «Установить» в профиле. На iPhone окна установки нет — показываем, как добавить на экран вручную.
import { openInfoModal } from '../components/layout/shell.js';
import { x } from '../shared/i18n/index.js';

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();

/** Подписка на смену «можно установить» (профиль перерисовывает кнопку). */
export function onInstallChange(fn: () => void): void {
  listeners.add(fn);
}

export function initPwa(): void {
  if (typeof window === 'undefined') return;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // своя кнопка в профиле вместо всплывающей плашки браузера
    deferred = e as InstallPromptEvent;
    listeners.forEach((fn) => fn());
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    listeners.forEach((fn) => fn());
  });
  // Service worker — только в боевой сборке: в npm run dev он мешал бы обновлению файлов.
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        /* без service worker сайт работает как обычно */
      });
    });
  }
}

/** Сайт уже открыт как установленное приложение. */
export function isStandalone(): boolean {
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
}

export function isIOS(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

/** Браузер готов показать своё окно установки. */
export function canPromptInstall(): boolean {
  return deferred !== null;
}

/** Кнопка «Установить»: системное окно, а если его нет — инструкция. */
export async function promptInstall(): Promise<void> {
  if (deferred) {
    const ev = deferred;
    deferred = null;
    await ev.prompt();
    await ev.userChoice.catch(() => null);
    listeners.forEach((fn) => fn());
    return;
  }
  openInfoModal('install');
  const tt = document.getElementById('infoModalTitle');
  if (tt) tt.textContent = x('installTitle');
  const bb = document.getElementById('infoModalBody');
  if (bb) bb.textContent = x(isIOS() ? 'installHowIos' : 'installHowOther');
}
