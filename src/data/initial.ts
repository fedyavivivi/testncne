// Специальности. Сборники, вопросы, симуляторы и пользователи живут в Firebase (src/app/backend.ts).
// Стартовый банк вопросов (src/data/seed/seed.json) админ загружает через админ-панель.
import type { Specialty } from '../app/store.js';

export const INITIAL_SPECIALTIES: Specialty[] = [
  { id: 'spec-general', name: { ru: 'Медицина', kk: 'Медицина', en: 'Medicine' } },
  { id: 'spec-pediatrics', name: { ru: 'Педиатрия', kk: 'Педиатрия', en: 'Pediatrics' } },
];
