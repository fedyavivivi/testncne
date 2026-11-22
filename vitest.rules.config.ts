import { defineConfig } from 'vitest/config';

// Тесты firestore.rules на эмуляторе. Запуск: npm run test:rules
// (firebase emulators:exec поднимает эмулятор Firestore, гоняет тесты и выключает его).
export default defineConfig({
  test: {
    include: ['tests-rules/**/*.test.ts'],
    environment: 'node',
    // Один эмулятор на все тесты: файлы по очереди, чтобы clearFirestore одного не мешал другому.
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 30_000,
  },
});
