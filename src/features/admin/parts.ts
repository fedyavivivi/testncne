// Общие детали админки: кнопки, иконки, плашки, даты.
import { escapeHtml } from '../../shared/utils/escape.js';

export const fmtDate = (ms: number | null | undefined) => (ms ? new Date(ms).toLocaleDateString('ru-RU') : '—');
export const daysLeft = (ms: number) => Math.max(0, Math.ceil((ms - Date.now()) / 86400_000));

export const btn = (label: string, act: string, data: Record<string, string | number> = {}, kind: 'primary' | 'plain' | 'danger' = 'plain') => {
  const attrs = Object.entries(data).map(([k, v]) => ` data-${k}="${escapeHtml(String(v))}"`).join('');
  const cls = kind === 'primary' ? 'btn-primary-classic' : 'btn-classic';
  const danger = kind === 'danger' ? ' text-red-700 dark:text-red-300' : '';
  return `<button type="button" class="${cls} py-1 px-2.5 text-[12.5px]${danger}" data-adm="${act}"${attrs}>${label}</button>`;
};
// Иконки Lucide (lucide.dev, ISC) в том же виде, что в навбаре (index.html, .nav-ico): контур, currentColor.
const ICONS = {
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
};
export const ico = (name: keyof typeof ICONS, extra = '') =>
  `<svg class="adm-ico${extra ? ` ${extra}` : ''}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;

export const pill = (text: string, tone: 'green' | 'blue' | 'gray' | 'amber' | 'purple' | 'red') => {
  const c = { green: 'bg-emerald-700', blue: 'bg-sky-700', gray: 'bg-gray-500', amber: 'bg-amber-600', purple: 'bg-violet-700', red: 'bg-red-700' }[tone];
  return `<span class="px-1.5 py-0.5 ${c} text-white text-[11.5px] font-bold whitespace-nowrap">${text}</span>`;
};
