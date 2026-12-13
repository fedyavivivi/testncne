import { defineConfig, type Plugin } from 'vite';
import path from 'node:path';
import { seasonHtml, siteFiles } from './src/shared/pageHtml.js';
import { isNewYear } from './src/shared/newYear.js';

// Политика безопасности контента (CSP): откуда странице можно грузить скрипты, стили, картинки и куда ходить.
// Чужой внедрённый скрипт (XSS) не сможет ни выполниться inline, ни отправить данные на свой сервер.
// Только для боевой сборки: в `npm run dev` Vite сам вставляет свои скрипты и websocket.
// Разрешено: свой сайт, шрифты Google, Firebase (вход, Firestore), окно входа Google, Google Analytics.
const CSP = [
  "default-src 'self'",
  "script-src 'self' https://apis.google.com https://www.gstatic.com https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://*.googleusercontent.com https://*.google-analytics.com https://*.googletagmanager.com",
  "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://*.firebaseapp.com https://apis.google.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com",
  'frame-src https://*.firebaseapp.com https://accounts.google.com https://apis.google.com',
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

function securityMeta(): Plugin {
  return {
    name: 'medaccred-security-meta',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '<meta charset="UTF-8" />',
        `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />\n    <meta name="referrer" content="strict-origin-when-cross-origin" />`,
      );
    },
  };
}

// Многостраничный сайт: после сборки из index.html делаем по файлу на каждую страницу
// (collections/index.html, exam/index.html …), 404.html, sitemap.xml и robots.txt.
// В `npm run dev` все адреса отдают общий index.html, нужный экран открывает роутер.
function sitePages(): Plugin {
  return {
    name: 'protocol75-pages',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml: (html) => seasonHtml(html, isNewYear()),
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const index = bundle['index.html'];
        if (index?.type !== 'asset') throw new Error('protocol75-pages: index.html не найден в сборке');
        for (const [fileName, source] of Object.entries(siteFiles(String(index.source)))) {
          this.emitFile({ type: 'asset', fileName, source });
        }
      },
    },
  };
}

export default defineConfig({
  root: '.',
  publicDir: 'public',
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  plugins: [securityMeta(), sitePages()],
  // public/ копируется в dist как есть: там CNAME с адресом на surge, чтобы `surge` не спрашивал домен.
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  // Без .map-файлов: на surge они не нужны, а весили 3 МБ из 4.
  // Firebase SDK (~700 КБ) не входит в стартовый файл: bootstrap.ts грузит его динамически после первой отрисовки.
  // Сам SDK — одним отдельным чанком: при обновлении нашего кода браузер берёт его из кэша.
  // Делить SDK на app/auth/firestore нельзя: части ссылаются друг на друга по кругу, и в сборке
  // падает «Cannot access … before initialization» (в dev этого не видно).
  build: {
    target: 'es2020',
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    chunkSizeWarningLimit: 750,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/[\\/]node_modules[\\/](@firebase|firebase|idb|tslib)[\\/]/.test(id)) return 'firebase';
          return undefined;
        },
      },
    },
  },
});
