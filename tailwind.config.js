/** @type {import('tailwindcss').Config} */
// Golos Text — текст, Literata — заголовки. Оба с казахской кириллицей (ә, ғ, қ, ң, ө, ұ, ү, һ, і).
const sans = ['Golos Text', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Arial', 'sans-serif'];
const display = ['Literata', 'Georgia', 'Times New Roman', 'serif'];
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,html}'],
  theme: {
    extend: {
      fontFamily: { sans, display },
      // Чуть крупнее стандартных: текст сайта читают с телефона.
      fontSize: {
        xs: ['13px', { lineHeight: '1.5' }],
        sm: ['14.5px', { lineHeight: '1.55' }],
      },
    },
  },
  plugins: [],
};
