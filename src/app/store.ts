// Состояние приложения в памяти. Источник данных — сервер (src/app/session.ts):
// аккаунт, каталог сборников и симуляторов, вопросы. В браузере хранятся только язык и тема.

import { INITIAL_SPECIALTIES } from '../data/initial.js';
import type { ServerUser } from './backend.js';

export type Locale = 'ru' | 'kk' | 'en';
export type Theme = 'light' | 'dark';
/** mistakes — «Повторить мои ошибки»: вопросы из разных сборников, на которые ответили неверно. */
export type TestMode = 'collection' | 'exam' | 'mistakes';
export type ScreenId =
  | 'landing'
  | 'collections'
  | 'auth'
  | 'payment'
  | 'test'
  | 'exam'
  | 'result'
  | 'admin'
  | 'profile'
  | 'group'
  | 'error';

export interface Translation {
  text: string;
  options: string[];
  explanation: string;
}

export interface Question {
  /** «id-сборника/id-вопроса» в Firestore — уникален среди всех сборников. */
  id: string;
  specialtyId: string;
  language: string;
  collectionIds: string[];
  correct: number;
  image: string;
  translations: Partial<Record<Locale, Translation>>;
  /** Ответ не был отмечен в исходном файле — стоит перепроверить. */
  needsReview?: boolean;
  /** Откуда вопрос: файл и номер. */
  source?: string;
}

export interface Collection {
  id: string;
  specialtyId: string;
  language: string;
  title: string | Partial<Record<Locale, string>>;
  isFree: boolean;
  name?: string;
  /** Сколько вопросов в сборнике (с сервера; сами вопросы грузятся при открытии). */
  questionCount?: number;
  /** Сборник закрыт для текущего пользователя (нужна подписка). */
  locked?: boolean;
  /** Скрыт админом: остальные пользователи его не видят (в каталоге он есть только у админов). */
  hidden?: boolean;
  /** Предмет (ключ из src/shared/subjects.ts). Нет - старый сборник по 50: он нужен только симуляторам. */
  subject?: string;
  /** Скрытые админом сборники по 20 внутри предмета: номера первых вопросов (то, что в id после «~»). */
  hiddenSets?: number[];
}

/** Кусок сборника из базы: count вопросов, начиная с from (по порядку), всего в сборнике total. */
export interface MiniPart {
  colId: string;
  from: number;
  count: number;
  total: number;
  /** Читать по номеру вопроса (сборники предметов), а не с ближнего края. */
  byPosition?: boolean;
}

/** Сборник Мини-НЦНЭ на 20 вопросов (src/shared/subjectSets.ts, старые - miniSets.ts). subject 'all' - «Все темы». */
export interface MiniSet extends Collection {
  parts: MiniPart[];
  /** Номер внутри предмета. */
  n?: number;
}

export interface Specialty {
  id: string;
  name: Partial<Record<Locale, string>>;
}

export interface ExamBundle {
  id: string;
  title: string;
  specialtyId: string;
  language: string;
  isFree: boolean;
  collectionIds: string[];
  questionCount?: number;
  locked?: boolean;
  /** Симулятор собран из предметов (src/shared/examSets.ts): сборник → номера вопросов. Нет - сборники целиком. */
  places?: ReadonlyMap<string, number[]>;
}

export interface AppState {
  currentScreen: ScreenId;
  previousScreen: ScreenId;
  locale: Locale;
  theme: Theme;
  isAuthenticated: boolean;
  currentUserEmail: string;
  currentUser: ServerUser | null;
  subscriptionActive: boolean;
  /** Каталог с сервера загружен. */
  catalogLoaded: boolean;
  authMode: 'login' | 'register';
  paymentStatus: 'waiting' | 'success' | 'error';
  paymentError: string;
  specialties: Specialty[];
  /** Сборники из базы (по 50): из них состоят симуляторы. */
  collections: Collection[];
  /** Сборники Мини-НЦНЭ (по 20), которые видит студент. */
  miniSets: MiniSet[];
  /** Сборники, которые были до деления по предметам: нужны для названий старых попыток. */
  oldSets: MiniSet[];
  questions: Question[];
  /** Вопросы открытого сборника Мини-НЦНЭ (отдельно от state.questions: там сборники базы целиком). */
  miniQuestions: Question[];
  examBundles: ExamBundle[];
  /** Симуляторы, которые были до автоматических: для незаконченных попыток и названий в истории. */
  oldBundles: ExamBundle[];
  /** Вопросы открытого симулятора, собранного из предметов. */
  examQuestions: Question[];
  activeSpecialtyId: string;
  /** Открытый сборник Мини-НЦНЭ (id из miniSets). */
  activeCollectionId: string | null;
  activeExamBundleId: string | null;
  testMode: TestMode;
  currentQuestionIndex: number;
  answers: Record<number, number>;
  questionOptionOrder: Record<string, number[]>;
  /** Порядок вопросов текущей попытки (id). Пусто — порядок как в сборнике. */
  questionOrder: string[];
  showMistakes: boolean;
  // «Разбор ошибок»: только вопросы с неверным ответом (без пропущенных)
  reviewAnsweredOnly: boolean;
  /** Когда начато текущее прохождение — чтобы результат сохранялся на сервере один раз. */
  attemptStartedAt: number;
  savedAttemptKey: string;
  examEndsAt: number | null;
  examTimerId: ReturnType<typeof setInterval> | null;
  /** Вопросы текущего теста «Повторить мои ошибки» (отдельно от state.questions, чтобы не путать со сборниками). */
  mistakesQuestions: Question[];
  /** Откуда вопросы теста-списка (testMode 'mistakes'): «Мои ошибки», «Мои закладки» или свой тест по предметам. */
  listSource: 'mistakes' | 'bookmarks' | 'custom';
  /** Открыто приглашение в группу (/group/?id=…). Пусто — своя группа. */
  groupInvite: string;
}

// Размеры сборников и время экзамена — в src/shared/config.ts.
export { COLLECTION_SIZE, EXAM_BUNDLE_SIZE, EXAM_BUNDLE_PARTS, EXAM_DURATION_MINUTES } from '../shared/config.js';

export const state: AppState = {
  currentScreen: 'landing',
  previousScreen: 'landing',
  locale: 'ru',
  theme: 'light',
  isAuthenticated: false,
  currentUserEmail: '',
  currentUser: null,
  subscriptionActive: false,
  catalogLoaded: false,
  authMode: 'login',
  paymentStatus: 'waiting',
  paymentError: '',
  specialties: [...INITIAL_SPECIALTIES],
  collections: [],
  questions: [],
  examBundles: [],
  oldBundles: [],
  examQuestions: [],
  activeSpecialtyId: 'spec-general',
  miniSets: [],
  oldSets: [],
  miniQuestions: [],
  activeCollectionId: null,
  activeExamBundleId: null,
  testMode: 'collection',
  currentQuestionIndex: 0,
  answers: {},
  questionOptionOrder: {},
  questionOrder: [],
  showMistakes: false,
  reviewAnsweredOnly: false,
  attemptStartedAt: 0,
  savedAttemptKey: '',
  examEndsAt: null,
  examTimerId: null,
  mistakesQuestions: [],
  listSource: 'mistakes',
  groupInvite: '',
};

// Старые данные из первой версии (всё лежало в браузере) больше не нужны — удаляем, чтобы не занимали место.
export function dropLegacyBrowserData(): void {
  try {
    localStorage.removeItem('medaccred_data_v1');
    localStorage.removeItem('medaccred_custom_banner');
  } catch {
    /* ignore */
  }
}
