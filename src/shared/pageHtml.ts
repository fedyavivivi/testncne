// Только для сборки (vite.config.ts): из общего index.html делает HTML каждой страницы —
// свой заголовок, описание, canonical и превью ссылки, сразу видимый нужный экран.
import { PAGES, type Page, type PageKey } from './pages.js';
import { I18N } from './i18n/translations.js';

export const SITE = 'https://protocol-75.surge.sh';

const DESCRIPTIONS: Partial<Record<PageKey, string>> = {
  collections: 'Мини-НЦНЭ: вопросы по предметам, сборники по 20 на казахском и русском для студентов-медиков 3 курса. Два пробника бесплатно и без регистрации.',
  exam: 'Симулятор НЦНЭ: 150 вопросов за 180 минут, как на экзамене. После завершения - разбор каждой ошибки.',
  payment: 'Подписка Protocol75: полный доступ к сборникам и симуляторам НЦНЭ на 30 дней. Группой дешевле.',
  login: 'Вход в аккаунт Protocol75: ваши результаты, ошибки и закладки.',
  // ссылку-приглашение кидают в чат: это описание видно в превью
  group: 'Группа Protocol75: готовимся к НЦНЭ вместе, общая цель и рейтинг недели.',
  register: 'Регистрация в Protocol75: сохраняйте результаты и повторяйте свои ошибки при подготовке к НЦНЭ.',
};

/** Замена, которая обязана сработать: если разметку index.html поменяли, сборка падает, а не молчит. */
function must(html: string, re: RegExp, to: string): string {
  if (!re.test(html)) throw new Error(`pageHtml: в index.html не найдено ${re}`);
  return html.replace(re, to);
}

const noindex = (html: string): string => must(html, /<title>/, '<meta name="robots" content="noindex" />\n    <title>');

/**
 * Картинка превью ссылки по сезону. Соцсети не выполняют скрипты, поэтому выбираем при сборке:
 * чтобы вернуть обычную картинку, после 14 января нужна новая выкладка. У картинок разные адреса -
 * соцсети помнят старую по адресу. Перерисовали новогоднюю - увеличьте ?v=.
 */
export function seasonHtml(index: string, newYear: boolean): string {
  if (!newYear) return index;
  const html = must(index, /\/og-image\.png" \/>/g, '/og-image-ny.jpg?v=2" />');
  return must(html, /(<meta property="og:image:type" content=")image\/png/, '$1image/jpeg');
}

export function pageHtml(index: string, page: Page): string {
  if (page.key === 'landing') return index;
  const title = I18N.ru[page.titleKey];
  const desc = DESCRIPTIONS[page.key];
  const url = SITE + page.path;
  let html = must(index, /<title>[^<]*<\/title>/, `<title>${title}</title>`);
  html = must(html, /(<link rel="canonical" href=")[^"]*/, `$1${url}`);
  html = must(html, /(<meta property="og:url" content=")[^"]*/, `$1${url}`);
  html = must(html, /(<meta property="og:title" content=")[^"]*/, `$1${title}`);
  html = must(html, /(<meta name="twitter:title" content=")[^"]*/, `$1${title}`);
  if (desc) {
    html = must(html, /(<meta name="description" content=")[^"]*/, `$1${desc}`);
    html = must(html, /(<meta property="og:description" content=")[^"]*/, `$1${desc}`);
    html = must(html, /(<meta name="twitter:description" content=")[^"]*/, `$1${desc}`);
  }
  if (!page.index) html = noindex(html);
  html = must(html, /id="screen-landing" class="screen-view /, 'id="screen-landing" class="screen-view hidden ');
  // Личные страницы до загрузки сессии пустые: в разметке теста и результата лежат примерные тексты.
  if (!page.needsSession) {
    html = must(html, new RegExp(`id="screen-${page.screen}" class="screen-view hidden `), `id="screen-${page.screen}" class="screen-view `);
  }
  return html;
}

/** Все файлы страниц для dist/: HTML, 404, sitemap.xml, robots.txt. */
export function siteFiles(index: string): Record<string, string> {
  const files: Record<string, string> = {};
  for (const p of PAGES) if (p.key !== 'landing') files[`${p.path.slice(1)}index.html`] = pageHtml(index, p);
  // Неизвестный адрес: surge отдаёт 404.html, роутер открывает главную.
  files['404.html'] = noindex(index);
  const urls = PAGES.filter((p) => p.index).map((p) => `  <url><loc>${SITE}${p.path}</loc></url>`).join('\n');
  files['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  files['robots.txt'] = `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`;
  return files;
}
