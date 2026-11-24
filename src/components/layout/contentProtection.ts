// Защита вопросов на экранах теста и разбора ошибок.
//
// Что делает:
//   - запрещает выделение, копирование, вырезание, перетаскивание, правую кнопку, долгое нажатие на телефоне;
//   - глушит Ctrl/⌘ + C, X, A, S, P, U и F12, Ctrl+Shift+I/J/C;
//   - при печати страница пустая;
//   - PrintScreen, уход со вкладки или из окна (так срабатывают «Ножницы» Win+Shift+S и переключение
//     на другое приложение) — вопрос закрывается пеленой, буфер обмена после PrintScreen очищается.
//
// Чего сайт сделать НЕ может: запретить системный скриншот на телефоне или компьютере, фото экрана
// другим телефоном и чтение данных через инструменты разработчика. Против этого — водяной знак с ID.
import { t } from '../../shared/i18n/index.js';

const SHIELD_ID = 'contentShield';
let active = false;
let wired = false;
let hideTimer: number | null = null;

function shield(): HTMLElement {
  let el = document.getElementById(SHIELD_ID);
  if (!el) {
    el = document.createElement('div');
    el.id = SHIELD_ID;
    el.setAttribute('role', 'alert');
    el.className = 'content-shield';
    document.body.appendChild(el);
  }
  el.innerHTML = `<div class="content-shield-card"><div class="content-shield-title"></div><p class="content-shield-text"></p></div>`;
  el.querySelector('.content-shield-title')!.textContent = t('shieldTitle');
  el.querySelector('.content-shield-text')!.textContent = t('shieldText');
  return el;
}

function showShield(autoHideMs?: number): void {
  if (!active) return;
  const el = shield();
  el.classList.add('visible');
  if (hideTimer) window.clearTimeout(hideTimer);
  hideTimer = autoHideMs ? window.setTimeout(hideShield, autoHideMs) : null;
}

function hideShield(): void {
  if (hideTimer) window.clearTimeout(hideTimer);
  hideTimer = null;
  document.getElementById(SHIELD_ID)?.classList.remove('visible');
}

const block = (e: Event) => {
  if (!active) return;
  // Поля ввода (поиск, формы) не трогаем — там копирование нужно.
  const target = e.target as HTMLElement | null;
  if (target?.closest?.('input, textarea, [contenteditable="true"]')) return;
  e.preventDefault();
};

function onKeyDown(e: KeyboardEvent): void {
  if (!active) return;
  const k = e.key.toLowerCase();
  const mod = e.ctrlKey || e.metaKey;
  const devtools = k === 'f12' || (mod && e.shiftKey && ['i', 'j', 'c'].includes(k));
  // В полях ввода (своя заметка к вопросу) выделять и копировать свой текст можно.
  const inField = Boolean((e.target as HTMLElement | null)?.closest?.('input, textarea'));
  if ((mod && !inField && ['c', 'x', 'a', 's', 'p', 'u'].includes(k)) || devtools) {
    e.preventDefault();
    e.stopPropagation();
  }
  // Win+Shift+S / ⌘+Shift+3/4/5 — браузер обычно не получает, но если получил — закрываем.
  if (e.shiftKey && (e.metaKey || e.key === 'Meta') && ['s', '3', '4', '5'].includes(k)) showShield();
}

function onKeyUp(e: KeyboardEvent): void {
  if (!active) return;
  if (e.key === 'PrintScreen') {
    showShield(2500);
    // Снимок уже в буфере обмена — затираем его.
    void navigator.clipboard?.writeText('').catch(() => {});
  }
}

function wire(): void {
  if (wired) return;
  wired = true;
  for (const ev of ['copy', 'cut', 'contextmenu', 'selectstart', 'dragstart']) document.addEventListener(ev, block, true);
  document.addEventListener('keydown', onKeyDown, true);
  document.addEventListener('keyup', onKeyUp, true);
  window.addEventListener('blur', () => showShield());
  window.addEventListener('focus', () => hideShield());
  document.addEventListener('visibilitychange', () => (document.visibilityState === 'hidden' ? showShield() : hideShield()));
  window.addEventListener('beforeprint', () => showShield());
  window.addEventListener('afterprint', () => hideShield());
}

/** Включить защиту на экранах с вопросами и выключить на остальных. */
export function setContentProtection(on: boolean): void {
  if (typeof document === 'undefined') return;
  wire();
  active = on;
  document.documentElement.classList.toggle('questions-protected', on);
  if (!on) {
    hideShield();
    return;
  }
  window.getSelection?.()?.removeAllRanges();
  // Текст пелены и печати — на текущем языке.
  document.body.dataset.printBlocked = t('printBlocked');
}
