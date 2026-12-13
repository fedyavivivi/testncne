// npm run og-image — пересобрать картинку превью ссылки public/og-image.png (1200×630) из scripts/og/og-card.html.
// npm run og-image -- ny — новогоднюю public/og-image-ny.jpg; npm run og-image -- icon — новогодний значок вкладки.
// Нужен запущенный `npm run dev` (порт 5173): страница берёт logo75.png
// и шрифт Inter как сайт. Снимок делает Edge или Chrome без окна (headless).
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const CARDS = {
  base: { page: 'og-card.html', out: 'og-image.png', size: '1200,630', scale: 1 },
  ny: { page: 'og-card-ny.html', out: 'og-image-ny.jpg', size: '1200,630', scale: 1 },
  // Значок нарисован в 512 px, снимаем уменьшенным до 96
  icon: { page: 'icon-ny.html', out: 'favicon-ny.png', size: '512,512', scale: 0.1875 },
};
const card = CARDS[process.argv[2] || 'base'];
if (!card) {
  console.error(`Есть варианты: ${Object.keys(CARDS).join(', ')}`);
  process.exit(1);
}
const URL = process.env.OG_URL || `http://localhost:5173/scripts/og/${card.page}`;
const OUT = resolve('public', card.out);

const candidates = [
  process.env.BROWSER,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);
const browser = candidates.find((p) => existsSync(p));
if (!browser) {
  console.error('Не найден Edge/Chrome. Укажите путь: BROWSER=... npm run og-image');
  process.exit(1);
}

try {
  const res = await fetch(URL);
  if (!res.ok) throw new Error(String(res.status));
} catch {
  console.error(`Страница ${URL} не открывается. Сначала запустите npm run dev.`);
  process.exit(1);
}

// Отдельный профиль: иначе headless может подцепиться к уже открытому окну браузера.
const profile = join(process.platform === 'win32' && existsSync('C:\\Users\\Public') ? 'C:\\Users\\Public' : tmpdir(), 'protocol75-og-profile');
mkdirSync(profile, { recursive: true });

rmSync(OUT, { force: true }); // иначе старый файл сошёл бы за новый снимок
const r = spawnSync(browser, [
  '--headless=new',
  '--disable-gpu',
  '--hide-scrollbars',
  `--force-device-scale-factor=${card.scale}`,
  `--window-size=${card.size}`,
  '--default-background-color=00000000', // прозрачные углы у значка
  '--virtual-time-budget=8000', // дождаться шрифта и картинки
  `--user-data-dir=${profile}`,
  `--screenshot=${OUT}`,
  URL,
], { stdio: 'inherit' });

// Edge завершается раньше, чем допишет файл: ждём его до 10 секунд
for (let i = 0; i < 50 && !existsSync(OUT); i++) await new Promise((done) => setTimeout(done, 200));
await new Promise((done) => setTimeout(done, 500));
if (r.status !== 0 || !existsSync(OUT)) {
  console.error('Снимок не получился.');
  process.exit(1);
}
console.log(`Готово: ${OUT} (${Math.round(statSync(OUT).size / 1024)} КБ)`);
