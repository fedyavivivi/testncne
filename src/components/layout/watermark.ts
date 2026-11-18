// Водяной знак на экранах с вопросами (тест и разбор ошибок): адрес сайта и ID пользователя по всему экрану.
// Если скриншот вопросов утечёт, по ID на нём админ найдёт аккаунт (Админ-панель → поиск по ID) и забанит.
// Полностью защитить нельзя (знак можно убрать через инструменты разработчика), но обычный скриншот
// или фото экрана телефона его сохраняют.
import { state } from '../../app/store.js';
import { setContentProtection } from './contentProtection.js';

const SCREENS_WITH_QUESTIONS = new Set(['test', 'result']);
const ID = 'userWatermark';

let observer: MutationObserver | null = null;
let currentKey = '';

const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Текст знака: адрес сайта, затем ID пользователя. */
export function watermarkText(host: string, userId: string | null | undefined): string {
  return `${host} · ID ${userId || 'гость'}`;
}

const TILE_W = 900;
const TILE_H = 150;

/** Плитка SVG: две строки текста со сдвигом (шахматкой). Поворачивается весь слой, поэтому текст не обрезается. */
function tileDataUrl(text: string): string {
  const t = escapeXml(text);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE_W}" height="${TILE_H}">` +
    `<g font-family="Inter, Arial, sans-serif" font-size="17" font-weight="700" fill="#64748b" fill-opacity="0.3">` +
    `<text x="10" y="45">${t}</text>` +
    `<text x="${TILE_W / 2 + 10}" y="120">${t}</text>` +
    `</g></svg>`;
  return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;
}

function ensureElement(): HTMLElement {
  let el = document.getElementById(ID);
  if (!el) {
    el = document.createElement('div');
    el.id = ID;
    el.setAttribute('aria-hidden', 'true');
    // Поверх страницы (но под модальными окнами), клики проходят насквозь. Слой вдвое больше экрана и
    // повёрнут — так диагональные строки закрывают весь экран при любом размере.
    el.style.cssText =
      `position:fixed;top:-50%;left:-50%;width:200%;height:200%;z-index:45;pointer-events:none;user-select:none;` +
      `background-repeat:repeat;background-size:${TILE_W}px ${TILE_H}px;transform:rotate(-24deg);`;
    document.body.appendChild(el);
  }
  return el;
}

function show(): void {
  const text = watermarkText(window.location.host || 'medaccred', state.currentUser?.id);
  const el = ensureElement();
  if (currentKey !== text) {
    el.style.backgroundImage = tileDataUrl(text);
    currentKey = text;
  }
  el.style.display = 'block';
  // Знак удалили со страницы или спрятали, пока открыт тест, — возвращаем.
  if (!observer) {
    observer = new MutationObserver(() => {
      if (!SCREENS_WITH_QUESTIONS.has(state.currentScreen)) return;
      const cur = document.getElementById(ID);
      if (!cur || cur.style.display !== 'block' || !cur.style.backgroundImage) {
        currentKey = '';
        cur?.remove();
        show();
      }
    });
    observer.observe(document.body, { childList: true });
  }
  observer.observe(el, { attributes: true });
}

function hide(): void {
  observer?.disconnect();
  observer = null;
  const el = document.getElementById(ID);
  if (el) el.style.display = 'none';
}

/** Показать или спрятать знак по текущему экрану и пользователю. Вызывать при смене экрана и входе/выходе. */
export function updateWatermark(): void {
  if (typeof document === 'undefined') return;
  const on = SCREENS_WITH_QUESTIONS.has(state.currentScreen);
  if (on) show();
  else hide();
  // Запрет копирования/печати и пелена при скриншоте — на тех же экранах.
  setContentProtection(on);
}
