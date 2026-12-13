// Google Analytics через Firebase. Грузится вместе с Firebase SDK (не в стартовом файле).
// Включается, только если в src/firebase.config.ts заполнен measurementId и сайт открыт не на localhost
// (чтобы разработка не засоряла статистику). Страницы считаем сами — в роутере (переходы идут без перезагрузки).
import { initializeAnalytics, isSupported, logEvent } from 'firebase/analytics';
import { firebaseConfig } from '../firebase.config.js';
import { fbApp } from './backend.js';
import { setTrackSender, disableTracking } from './track.js';

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

export async function initAnalytics(): Promise<void> {
  const id = (firebaseConfig as { measurementId?: string }).measurementId || '';
  if (!id || LOCAL_HOSTS.includes(location.hostname) || import.meta.env.VITE_FIREBASE_EMULATOR === '1') {
    disableTracking();
    return;
  }
  try {
    if (!(await isSupported())) {
      disableTracking();
      return;
    }
    // send_page_view: false — «просмотры страниц» шлёт роутер при каждой смене экрана (src/app/router.ts)
    const analytics = initializeAnalytics(fbApp(), { config: { send_page_view: false } });
    setTrackSender((name, params) => logEvent(analytics, name, params));
  } catch {
    disableTracking();
  }
}
