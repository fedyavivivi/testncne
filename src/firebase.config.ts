// Настройки проекта Firebase. Где их взять: Firebase Console → ⚙ Настройки проекта → «Ваши приложения» → Web-приложение
// → «Конфигурация SDK». Эти значения не секретные: они всё равно видны любому в коде сайта.
// Защиту данных обеспечивают правила firestore.rules (их нужно вставить в Firebase Console → Firestore → Правила).
export const firebaseConfig = {
  apiKey: 'AIzaSyDTQkQUeyMeMXT2n_gGthXX7PdSWtsSXFY',
  authDomain: 'ncne-666.firebaseapp.com',
  projectId: 'ncne-666',
  storageBucket: 'ncne-666.firebasestorage.app',
  messagingSenderId: '865763892919',
  appId: '1:865763892919:web:5b318eb8d81bebac457732',
  // Google Analytics: «Идентификатор потока» вида G-XXXXXXXXXX. Где взять: Firebase Console → ⚙ Настройки проекта →
  // «Ваши приложения» → medaccred → «Конфигурация SDK» → measurementId. Пусто — аналитика выключена.
  measurementId: 'G-0P1WXFFY16',
};

/**
 * Стартовые админы: эти email — админы с самого начала (так же записано в firestore.rules — менять в обоих местах).
 * Любой админ может снять с них права или назначить новых админов в админ-панели (себя снять нельзя).
 * Аккаунты для них создаются в Firebase Console → Authentication → Add user, ДО того как сайт увидят другие:
 * иначе кто-то другой может зарегистрироваться на этот email первым.
 */
export const BOOTSTRAP_ADMINS: { username: string; email: string; name: string }[] = [
  { username: 'daniil', email: 'daniil@gei.kz', name: 'Даниил' },
  { username: 'assyl', email: 'assyl@gei.kz', name: 'Асылбек' },
  { username: 'nurs', email: 'nurs@gei.kz', name: 'Нурсултан' },
];
