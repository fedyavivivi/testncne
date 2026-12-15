import './styles/base.css';
import './styles/theme.css';
import './styles/newyear.css';
import { isNewYear } from './shared/newYear.js';
import { blockIfFramed } from './app/frameGuard.js';
import { bootstrap } from './app/bootstrap.js';

// До первой отрисовки, чтобы страница не мигнула обычными цветами
if (isNewYear()) {
  document.documentElement.classList.add('new-year');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#10182c');
  document.querySelector('link[rel="icon"]')?.setAttribute('href', '/favicon-ny.png?v=2');
}

// Открыли внутри чужой страницы (iframe) — сайт не запускаем.
if (!blockIfFramed()) {
  bootstrap();
  if (isNewYear()) {
    // Отдельными файлами: вне сезона их не скачивают
    void import('./components/layout/snow.js').then((m) => m.startSnow());
    void import('./components/layout/garland.js').then((m) => m.startGarlands());
  }
}
