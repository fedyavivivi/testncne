// Страницы сайта: адрес ↔ экран. Один список для роутера, сборки (vite.config.ts делает по HTML-файлу
// на каждую страницу), sitemap.xml и тестов. Без зависимостей — его читает и vite.config.ts.
import type { ScreenId } from '../app/store.js';

export type PageKey = 'landing' | 'collections' | 'exam' | 'payment' | 'login' | 'register' | 'profile' | 'group' | 'admin' | 'test' | 'result';

export interface Page {
  key: PageKey;
  path: string;
  screen: ScreenId;
  /** Ключ заголовка вкладки в I18N. */
  titleKey: string;
  /** Показывать в поиске (попадает в sitemap.xml). Личные страницы — нет. */
  index: boolean;
  /** Без данных сессии показывать нечего: ждём Firebase под окном загрузки. */
  needsSession: boolean;
}

const page = (key: PageKey, path: string, screen: ScreenId, index = true, needsSession = false): Page => ({
  key, path, screen, index, needsSession, titleKey: `pageTitle_${key}`,
});

export const PAGES: Page[] = [
  page('landing', '/', 'landing'),
  page('collections', '/collections/', 'collections'),
  page('exam', '/exam/', 'exam'),
  page('payment', '/subscription/', 'payment'),
  page('login', '/login/', 'auth'),
  page('register', '/register/', 'auth'),
  page('profile', '/profile/', 'profile', false, true),
  page('group', '/group/', 'group', false, true),
  page('admin', '/admin/', 'admin', false, true),
  page('test', '/test/', 'test', false, true),
  page('result', '/result/', 'result', false, true),
];

/** Страница по адресу. Терпит отсутствие «/» в конце и index.html. null — такого адреса нет. */
export function pageByPath(pathname: string): Page | null {
  const clean = `${pathname.replace(/\/index\.html$/, '').replace(/\/+$/, '')}/`;
  return PAGES.find((p) => p.path === clean) || null;
}

/** Страница экрана. У экрана auth две страницы: вход и регистрация. */
export function pageForScreen(screen: ScreenId, authMode: 'login' | 'register' = 'login'): Page {
  const key = screen === 'auth' ? authMode : screen;
  return PAGES.find((p) => p.key === key) || PAGES[0];
}
