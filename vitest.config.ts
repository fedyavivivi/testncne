import { defineConfig } from 'vitest/config';

// Обычные тесты (npm test). Тесты правил Firestore лежат в tests-rules/ и идут отдельно —
// им нужен эмулятор Firebase: npm run test:rules.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
