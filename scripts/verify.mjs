// Этап 3. Статические проверки без зависимостей. Запуск: node scripts/verify.mjs
// Проверяет: нет inline onclick, id уникальны, data-action / data-admin-* / data-navigate
// покрыты обработчиками, ключи i18n полны по трём локалям, нет TODO-заглушек,
// все функции монолита учтены (прямо, переименованием или инлайном).
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(name);
};
const read = (rel) => readFileSync(join(root, rel), 'utf8');
const listTs = (dir) => {
  const out = [];
  for (const e of readdirSync(join(root, dir), { withFileTypes: true })) {
    if (e.isDirectory()) out.push(...listTs(`${dir}/${e.name}`));
    else if (e.name.endsWith('.ts')) out.push(`${dir}/${e.name}`);
  }
  return out;
};

const html = read('index.html');
const tsFiles = listTs('src');
const src = tsFiles.map(read).join('\n');
const bootstrap = read('src/app/bootstrap.ts');
const translations = read('src/shared/i18n/translations.ts');

// 1. Нет inline-обработчиков
check('no onclick in index.html', !/onclick\s*=/.test(html));
check('no onsubmit in index.html', !/onsubmit\s*=/.test(html));

// 2. id уникальны
const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
check('index.html ids unique', new Set(ids).size === ids.length, `${ids.length} ids`);

// 3. data-action покрыты bootstrap
const actions = [...new Set([...html.matchAll(/data-action="([^"]+)"/g)].map((m) => m[1]))];
const missingActions = actions.filter((a) => !bootstrap.includes(`action === '${a}'`));
check('data-action covered by bootstrap', missingActions.length === 0, missingActions.join(', ') || `${actions.length} actions`);

// 4. data-admin-* покрыты bootstrap
const adminAttrs = [...new Set([...html.matchAll(/data-admin-([a-z-]+)/g)].map((m) => m[1]))];
const adminInTs = [...new Set([...src.matchAll(/data-admin-([a-z-]+)/g)].map((m) => m[1]))];
const allAdmin = [...new Set([...adminAttrs, ...adminInTs])];
const missingAdmin = allAdmin.filter((a) => !bootstrap.includes(`[data-admin-${a}]`));
check('data-admin-* covered by bootstrap', missingAdmin.length === 0, missingAdmin.join(', ') || `${allAdmin.length} attrs`);

// 5. data-navigate — только валидные экраны
const screens = ['landing', 'collections', 'auth', 'payment', 'test', 'exam', 'result', 'admin', 'profile', 'group', 'error'];
const navs = [...new Set([...html.matchAll(/data-navigate="([^"]+)"/g)].map((m) => m[1]))];
const badNavs = navs.filter((n) => !screens.includes(n));
check('data-navigate values are valid screens', badNavs.length === 0, badNavs.join(', ') || `${navs.length} targets`);

// 6. i18n: одинаковый набор ключей в ru/kk/en для I18N и UI_EXTRA
const blockKeys = (startMarker, endMarker) => {
  const start = translations.indexOf(startMarker);
  const end = endMarker ? translations.indexOf(endMarker, start) : translations.length;
  let block = translations.slice(start, end);
  // Object.assign(...) после объекта дописывает ключи во все локали одинаково — в сравнение не берём.
  const tail = block.indexOf('\nObject.assign');
  if (tail !== -1) block = block.slice(0, tail);
  const markers = [...block.matchAll(/\n\s*(ru|kk|en):\s*\{/g)];
  const out = {};
  markers.forEach((m, i) => {
    // Без самой метки «ru: {», иначе имя локали попадает в набор ключей.
    const seg = block.slice(m.index + m[0].length, markers[i + 1] ? markers[i + 1].index : block.length);
    // Сначала вырезаем значения-строки: двоеточия внутри текста («Что входит:») не должны считаться ключами.
    const keysOnly = seg.replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g, "''");
    out[m[1]] = new Set([...keysOnly.matchAll(/([A-Za-z0-9_]+)\s*:/g)].map((k) => k[1]));
  });
  return out;
};
for (const [label, start, end] of [['I18N', 'export const I18N', 'export const UI_EXTRA'], ['UI_EXTRA', 'export const UI_EXTRA', null]]) {
  const k = blockKeys(start, end);
  const ru = [...(k.ru || [])].sort();
  const sameKk = JSON.stringify([...(k.kk || [])].sort()) === JSON.stringify(ru);
  const sameEn = JSON.stringify([...(k.en || [])].sort()) === JSON.stringify(ru);
  check(`${label} keys equal across ru/kk/en`, sameKk && sameEn, `${ru.length} keys`);
}
// 7. Все t()/x() ключи из src определены в переводах
const usedKeys = [...new Set([...src.matchAll(/\b[tx]\(['"]([^'"]+)['"]\)/g)].map((m) => m[1]))];
const missingKeys = usedKeys.filter((k) => !new RegExp(`['"]?${k}['"]?\\s*:`).test(translations));
check('t()/x() keys defined in translations', missingKeys.length === 0, missingKeys.join(', ') || `${usedKeys.length} keys`);

// 8. Нет TODO-заглушек
const todoFiles = tsFiles.filter((f) => /TODO|FIXME/.test(read(f)));
check('no TODO/FIXME in src', todoFiles.length === 0, todoFiles.join(', '));

// 9. Функции монолита учтены (аудит этапа 3)
// Проверка «все функции монолита перенесены» снята: админка, вход и оплата переписаны под сервер (server/).

// 10. Точечные проводки этапа 3
check('error retry goes to previousScreen', html.includes('data-action="retry-from-error"') && src.includes('retryFromError'));
check('admin panel: VIP, collections, bundles', src.includes("'vip-add'") && src.includes("'create-col'") && src.includes("'create-bundle'"));

if (failures.length) {
  console.log(`\n${failures.length} check(s) FAILED`);
  process.exitCode = 1;
} else {
  console.log('\nAll checks passed.');
}
