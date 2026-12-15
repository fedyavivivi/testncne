import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { PAGES, pageByPath, pageForScreen } from '../src/shared/pages.js';
import { seasonHtml, siteFiles } from '../src/shared/pageHtml.js';
import { I18N } from '../src/shared/i18n/translations.js';

const index = readFileSync('index.html', 'utf8');
const files = siteFiles(index);

describe('страницы сайта', () => {
  it('адрес находится со слешем, без него и с index.html', () => {
    for (const p of PAGES) {
      expect(pageByPath(p.path)?.key).toBe(p.key);
      expect(pageByPath(`${p.path}index.html`)?.key).toBe(p.key);
      if (p.path !== '/') expect(pageByPath(p.path.slice(0, -1))?.key).toBe(p.key);
    }
    expect(pageByPath('/nope/')).toBeNull();
  });

  it('у входа и регистрации разные страницы', () => {
    expect(pageForScreen('auth', 'login').path).toBe('/login/');
    expect(pageForScreen('auth', 'register').path).toBe('/register/');
  });

  it('заголовки есть на трёх языках и не повторяются', () => {
    for (const l of ['ru', 'kk', 'en'] as const) {
      const titles = PAGES.map((p) => I18N[l][p.titleKey]);
      expect(titles.every(Boolean)).toBe(true);
      expect(new Set(titles).size).toBe(PAGES.length);
    }
  });

  it('в файле страницы виден только её экран, а личные страницы пустые и закрыты от поиска', () => {
    for (const p of PAGES.filter((x) => x.key !== 'landing')) {
      const html = files[`${p.path.slice(1)}index.html`];
      const visible = [...html.matchAll(/id="screen-(\w+)" class="screen-view (?!hidden)/g)].map((m) => m[1]);
      expect(visible).toEqual(p.needsSession ? [] : [p.screen]);
      expect(html).toContain(`<link rel="canonical" href="https://protocol-75.surge.sh${p.path}"`);
      expect(html.includes('content="noindex"')).toBe(!p.index);
    }
  });

  it('в новогодней сборке у всех страниц новогодняя картинка превью, в обычной - обычная', () => {
    expect(seasonHtml(index, false)).toBe(index);
    const ny = seasonHtml(index, true);
    for (const html of [ny, ...Object.entries(siteFiles(ny)).filter(([f]) => f.endsWith('.html')).map(([, h]) => h)]) {
      expect(html.match(/content="https:\/\/protocol-75\.surge\.sh\/og-image-ny\.jpg\?v=2"/g)).toHaveLength(3);
      expect(html).not.toContain('content="https://protocol-75.surge.sh/og-image.png"');
      expect(html).toContain('<meta property="og:image:type" content="image/jpeg"');
    }
  });

  it('sitemap содержит только открытые страницы', () => {
    expect(files['sitemap.xml']).toContain('/collections/');
    expect(files['sitemap.xml']).not.toContain('/admin/');
  });

  it('все ссылки index.html ведут на существующие страницы', () => {
    const links = [...index.matchAll(/<a href="(\/[^"]*)"/g)].map((m) => m[1]);
    expect(links.length).toBeGreaterThan(10);
    for (const l of links) expect(pageByPath(l)).not.toBeNull();
  });
});
