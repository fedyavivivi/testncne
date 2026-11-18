/** @type {import('tailwindcss').Config} */
const sans = ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Arial', 'sans-serif'];
const display = sans;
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
