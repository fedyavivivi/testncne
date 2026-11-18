// Все настройки продукта в одном месте. Меняйте здесь, а не по коду.

// Обычный тест — сборник из 50 вопросов.
export const COLLECTION_SIZE = 50;

// Симулятор реального НЦНЭ: 3 сборника × 50 = 150 вопросов за 180 минут.
export const EXAM_BUNDLE_PARTS = 3;
export const EXAM_BUNDLE_SIZE = COLLECTION_SIZE * EXAM_BUNDLE_PARTS;
export const EXAM_DURATION_MINUTES = 180;

// Подписка. ЦЕНА — ЗАГЛУШКА, поставьте свою.
export const SUBSCRIPTION_PRICE_KZT = 4990;
export const SUBSCRIPTION_DAYS = 30;

// Пока банк общий для медицины и педиатрии: вкладки специальностей скрыты, все видят все сборники.
// Когда банки разделятся — поставьте false.
export const SPECIALTIES_SHARED = true;

export function formatPriceKzt(amount: number = SUBSCRIPTION_PRICE_KZT): string {
  // 4990 -> «4 990 ₸» (неразрывный пробел между разрядами)
  return `${String(Math.round(amount)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0')}\u00A0₸`;
}
