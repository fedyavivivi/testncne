// Предметы Мини-НЦНЭ. Один предмет = один или несколько сборников базы с полем subject (ключ отсюда).
// Порядок в списке - порядок на экране. short - для названий сборников: «Пропедевтика 1».
import type { Locale } from '../app/store.js';

type Names = Record<Locale, string>;

export interface Subject {
  key: string;
  name: Names;
  short: Names;
  /** false - вопросы предмета повторяют другие предметы, во «Все темы» их не берём (иначе попадутся дважды). */
  mixed: boolean;
}

const s = (key: string, name: [string, string, string], short: [string, string, string] = name, mixed = true): Subject => ({
  key,
  name: { ru: name[0], kk: name[1], en: name[2] },
  short: { ru: short[0], kk: short[1], en: short[2] },
  mixed,
});

export const SUBJECTS: readonly Subject[] = [
  s('internal-propedeutics', ['Пропедевтика внутренних болезней', 'Ішкі аурулар пропедевтикасы', 'Internal medicine propedeutics'], ['Пропедевтика', 'Пропедевтика', 'Propedeutics']),
  s('child-propedeutics', ['Пропедевтика детских болезней', 'Балалар аурулары пропедевтикасы', 'Paediatric propedeutics'], ['Детская пропедевтика', 'Балалар пропедевтикасы', 'Paediatric propedeutics']),
  s('pharmacology', ['Фармакология', 'Фармакология', 'Pharmacology']),
  s('pathophysiology', ['Патологическая физиология', 'Патологиялық физиология', 'Pathophysiology'], ['Патфизиология', 'Патфизиология', 'Pathophysiology']),
  s('pathanatomy', ['Патологическая анатомия', 'Патологиялық анатомия', 'Pathological anatomy'], ['Патанатомия', 'Патанатомия', 'Pathology']),
  s('biochemistry', ['Биохимия', 'Биохимия', 'Biochemistry']),
  s('genetics', ['Генетика', 'Генетика', 'Genetics']),
  s('histology', ['Гистология', 'Гистология', 'Histology']),
  s('topography', ['Топографическая анатомия и оперативная хирургия', 'Топографиялық анатомия және оперативті хирургия', 'Topographic anatomy and operative surgery'], ['Топанатомия', 'Топанатомия', 'Topographic anatomy']),
  s('surgery', ['Общая хирургия', 'Жалпы хирургия', 'General surgery'], ['Хирургия', 'Хирургия', 'Surgery']),
  s('microbiology', ['Микробиология', 'Микробиология', 'Microbiology']),
  s('radiology', ['Лучевая диагностика', 'Сәулелік диагностика', 'Diagnostic radiology'], ['Лучевая', 'Сәулелік', 'Radiology']),
  s('neurology', ['Неврология', 'Неврология', 'Neurology']),
  s('communication', ['Коммуникативные навыки', 'Коммуникативтік дағдылар', 'Communication skills'], ['Коммуникация', 'Коммуникация', 'Communication']),
  s('mental-health', ['Психическое здоровье', 'Психикалық денсаулық', 'Mental health']),
  s('evidence', ['Доказательная медицина', 'Дәлелді медицина', 'Evidence-based medicine']),
  s('pediatrics', ['Педиатрия', 'Педиатрия', 'Paediatrics'], undefined, false),
];

const BY_KEY = new Map(SUBJECTS.map((x) => [x.key, x]));
export const subjectByKey = (key: string | null | undefined): Subject | undefined => (key ? BY_KEY.get(key) : undefined);
