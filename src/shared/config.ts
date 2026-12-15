// Все настройки продукта в одном месте. Меняйте здесь, а не по коду.

// Сборник в базе — 50 вопросов (из трёх таких собирается симулятор).
export const COLLECTION_SIZE = 50;

// Сборник Мини-НЦНЭ на сайте — 20 вопросов. На двадцатки базу делит buildMiniSets() в src/shared/miniSets.ts.
export const MINI_TEST_SIZE = 20;

// Симулятор реального НЦНЭ: 3 сборника × 50 = 150 вопросов за 180 минут.
export const EXAM_BUNDLE_PARTS = 3;
export const EXAM_BUNDLE_SIZE = COLLECTION_SIZE * EXAM_BUNDLE_PARTS;
export const EXAM_DURATION_MINUTES = 180;

// Порог НЦНЭ (официальные правила, первый блок): 150 вопросов за 180 минут, порог — 75 баллов (50 %).
// Второго блока (10 вопросов за 30 минут) у нас нет. Тот же порог в процентах действует и для Мини-НЦНЭ:
// в тесте из 20 вопросов это 10 верных.
export const EXAM_PASS_SCORE = 75;
export const PASS_RATIO = EXAM_PASS_SCORE / EXAM_BUNDLE_SIZE;

/** Сколько верных ответов нужно, чтобы пройти порог, при total вопросах (150 → 75, 20 → 10). */
export function passScore(total: number): number {
  return Math.ceil(total * PASS_RATIO - 1e-9);
}

/** Порог пройден: набрано не меньше порогового балла. */
export function isPassed(correct: number, total: number): boolean {
  return total > 0 && correct >= passScore(total);
}

// Подписка. ЦЕНА — ЗАГЛУШКА, поставьте свою.
export const SUBSCRIPTION_PRICE_KZT = 4990;
export const SUBSCRIPTION_DAYS = 30;

// Группа: от 5 до 10 человек, старший платит сразу за всех. Чем больше людей, тем дешевле каждому:
// 5 человек - по 4 000 ₸, каждый следующий снижает цену на 100 ₸, 10 человек - по 3 500 ₸.
// Та же формула записана в firestore.rules (amountFits): меняете цену - меняйте и там.
export const GROUP_MIN = 5;
export const GROUP_MAX = 10;
/** Цена с одного человека за 30 дней в группе из size человек. */
export function groupPrice(size: number): number {
  return 4000 - (size - GROUP_MIN) * 100;
}
// Редакция оферты и политики (дата в их заголовке). Меняете тексты - меняйте и здесь: при следующем входе
// в профиль запишется согласие с новой редакцией. Вторая редакция за день - с «-2» на конце.
export const CONSENT_VERSION = '2026-12-15-2';
export const TELEGRAM_CONTACT = 'protocol_75';

// Оплата по Kaspi QR (картинка — public/pay/kaspi-qr.png). Покупатель сам вводит сумму, а комментарий
// к платежу по QR оставить нельзя. Поэтому у каждого аккаунта своя сумма: цена минус 1…99 ₸ —
// по ней в истории Kaspi видно, чей это платёж, и её же админ видит в заявке «Я оплатил».
export const KASPI_QR_SRC = '/pay/kaspi-qr.png';
export const PAYMENT_AMOUNT_SPREAD = 99;

/** Сумма к оплате для аккаунта: всегда одна и та же для uid, от цены − 99 до цены − 1. */
export function personalAmount(uid: string, price: number = SUBSCRIPTION_PRICE_KZT): number {
  // FNV-1a: короткий стабильный хеш строки, одинаковый в любом браузере
  let h = 0x811c9dc5;
  for (let i = 0; i < uid.length; i++) {
    h ^= uid.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return price - (1 + (h % PAYMENT_AMOUNT_SPREAD));
}

// Пока банк общий для медицины и педиатрии: вкладки специальностей скрыты, все видят все сборники.
// Когда банки разделятся — поставьте false.
export const SPECIALTIES_SHARED = true;

export function formatPriceKzt(amount: number = SUBSCRIPTION_PRICE_KZT): string {
  // 4990 -> «4 990 ₸» (неразрывный пробел между разрядами)
  return `${String(Math.round(amount)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0')}\u00A0₸`;
}

// Дата основной сессии НЦНЭ для отсчёта «До экзамена N дней» на главной (блок «Продолжить подготовку»).
// НЦНЭ проводит оценку 3 курса один раз в год, в июне; точную дату публикует за месяц — поменяйте здесь.
export const EXAM_DATE_ISO = '2027-06-01';

/** Сколько полных дней до экзамена (0 — сегодня или уже прошёл). */
export function daysUntilExam(now = Date.now(), iso = EXAM_DATE_ISO): number {
  const d = new Date(`${iso}T00:00:00`).getTime();
  return Math.max(0, Math.ceil((d - now) / 86_400_000));
}

// Уведомления браузера «давно не занимались»: публичный ключ (не секрет). Закрытый лежит в reminders/.env и в секретах GitHub.
// Менять только парой: со старым ключом уже включённые уведомления перестанут приходить.
export const PUSH_PUBLIC_KEY = 'BKzcoopCkbBRQRCHEdYHi43EqWWeVSIeYxRIvaOHTlTGeV5Dof9ZRSXY64nHH4gO8afDtZZL9gE9YJTIx1HkND8';
