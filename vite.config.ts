import { defineConfig } from 'vite';
import path from 'node:path';
export default defineConfig({
  root: '.',
  publicDir: 'public',
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  // public/ копируется в dist как есть: там CNAME с адресом на surge, чтобы `surge` не спрашивал домен.
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  // Без .map-файлов: на surge они не нужны, а весили 3 МБ из 4.
  // Firebase SDK — около 750 КБ, отсюда большой основной файл; предупреждение об этом отключено.
  build: { target: 'es2020', outDir: 'dist', emptyOutDir: true, sourcemap: false, chunkSizeWarningLimit: 1000 },
});
