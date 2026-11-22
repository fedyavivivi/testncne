// npm run test:rules — тесты firestore.rules на эмуляторе Firestore.
// Поднимает эмулятор (firebase emulators:exec), гоняет vitest по tests-rules/, выключает эмулятор.
// Нужна Java 21+ (эмулятор написан на Java). Проект demo-protocol75 — в настоящий Firebase не ходит.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const env = { ...process.env };
const isWin = process.platform === 'win32';

// Нужна Java 21+. Если её нет в PATH (только что поставили, терминал старый) или первой в PATH стоит
// старая Java 8 (её ставит Oracle в Common Files) — ищем Temurin в стандартной папке и ставим её первой.
function hasJava() {
  const r = spawnSync('java', ['-version'], { env, encoding: 'utf8', shell: isWin });
  if (r.status !== 0) return false;
  const m = /version "(\d+)(?:\.(\d+))?/.exec(`${r.stderr}${r.stdout}`);
  const major = m ? (m[1] === '1' ? Number(m[2]) : Number(m[1])) : 0;
  return major >= 21;
}
if (!hasJava() && isWin) {
  const base = 'C:\\Program Files\\Eclipse Adoptium';
  const dir = existsSync(base) ? readdirSync(base).find((d) => /^(jre|jdk)-2\d/.test(d)) : undefined;
  if (dir) env.PATH = `${join(base, dir, 'bin')};${env.PATH}`;
}
if (!hasJava()) {
  console.error('Не найдена Java. Эмулятору Firestore нужна Java 21+: winget install EclipseAdoptium.Temurin.21.JRE');
  process.exit(1);
}

// Windows: если в пути к временной папке есть не-латинские буквы (имя пользователя «Даниил»),
// Java не открывает внутренний сокет и эмулятор падает: «Unable to establish loopback connection».
// Даём ей временную папку с латинским путём.
if (isWin && !/jdk\.net\.unixdomain\.tmpdir/.test(env.JAVA_TOOL_OPTIONS || '')) {
  const tmp = existsSync('C:\\Users\\Public') ? 'C:\\Users\\Public' : 'C:\\Windows\\Temp';
  env.JAVA_TOOL_OPTIONS = `${env.JAVA_TOOL_OPTIONS || ''} -Djdk.net.unixdomain.tmpdir=${tmp}`.trim();
}

const r = spawnSync(
  'npx',
  ['firebase', 'emulators:exec', '--only', 'firestore', '--project', 'demo-protocol75', '"vitest run -c vitest.rules.config.ts"'],
  { env, stdio: 'inherit', shell: true },
);
process.exit(r.status ?? 1);
