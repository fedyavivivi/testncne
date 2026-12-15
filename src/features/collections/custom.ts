// «Свой тест»: пользователь выбирает предметы и число вопросов (5-30), вопросы берутся случайные.
// Читаем из Firestore ровно столько вопросов, сколько в тесте. Идёт тем же путём, что «Мои ошибки» (listSource 'custom').
import { state, type Question } from '../../app/store.js';
import { navigateTo } from '../../app/router.js';
import { fetchQuestionsAt } from '../../app/backend.js';
import { errorText, isNeedLogin, isNeedVip } from '../../app/session.js';
import { CUSTOM_MAX, CUSTOM_MIN, hasSubject, openCount, pickPlaces } from '../../shared/subjectSets.js';
import { SUBJECTS } from '../../shared/subjects.js';
import { isLimitedTeacher, openToUser } from '../../shared/teachers.js';
import { plural, x, xf } from '../../shared/i18n/index.js';
import { escapeAttr, escapeHtml } from '../../shared/utils/escape.js';
import { beginTest } from '../mistakes/index.js';

/** Подписка есть или это преподаватель: ему - только открытые предметы. */
const allowed = (): boolean => state.subscriptionActive || isLimitedTeacher(state.currentUser);
const myCollections = () => openToUser(state.collections, state.currentUser);

const choice = { subjects: new Set<string>(), n: 15 };

/** Сколько вопросов в каждом предмете. */
function counts(): Map<string, number> {
  const out = new Map<string, number>();
  for (const c of myCollections()) if (hasSubject(c) && openCount(c)) out.set(c.subject!, (out.get(c.subject!) ?? 0) + openCount(c));
  return out;
}

/** Выбранный предмет могли скрыть, пока вкладка открыта. */
const available = (): number => [...counts()].reduce((a, [k, n]) => a + (choice.subjects.has(k) ? n : 0), 0);
const fill = (n: number): string => `${((n - CUSTOM_MIN) / (CUSTOM_MAX - CUSTOM_MIN)) * 100}%`;

function startLabel(): string {
  if (!choice.subjects.size) return x('miniCustomPick');
  return `${x('miniCustomStart')} · ${plural('miniQ', Math.min(choice.n, available()))}`;
}

export function customFormHtml(): string {
  const have = counts();
  const list = SUBJECTS.filter((s) => have.has(s.key));
  const marks = [5, 10, 15, 20, 25, 30];
  return `<section class="pf-panel custom">
      <button type="button" data-action="mini-custom-close" class="custom-back">← ${escapeHtml(x('miniCustomBack'))}</button>
      <h2 class="custom-title">${escapeHtml(x('miniCustomTitle'))}</h2>
      <p class="toc-lead">${escapeHtml(x('miniCustomSub'))}</p>
      <fieldset class="custom-subjects">
        <legend><span>${escapeHtml(x('miniCustomSubjects'))}</span><button type="button" data-action="mini-custom-all" class="custom-back" id="customAll">${escapeHtml(x(choice.subjects.size === list.length ? 'miniCustomNone' : 'miniCustomAll'))}</button></legend>
        ${list.map((s) => `<label class="custom-subject"><input type="checkbox" name="customSubject" value="${s.key}" ${choice.subjects.has(s.key) ? 'checked' : ''} /><span>${escapeHtml(s.name[state.locale])}</span><small>${have.get(s.key)}</small></label>`).join('')}
      </fieldset>
      <div>
        <label for="customCount" class="custom-count"><span>${escapeHtml(x('miniCustomCount'))}</span><b id="customCountValue">${choice.n}</b></label>
        <input type="range" id="customCount" class="group-slider" min="${CUSTOM_MIN}" max="${CUSTOM_MAX}" step="1" value="${choice.n}" style="--fill: ${fill(choice.n)}" aria-valuetext="${escapeAttr(plural('miniQ', choice.n))}" />
        <div class="group-ticks" aria-hidden="true">${marks.map((m) => `<span>${m}</span>`).join('')}</div>
      </div>
      <p id="customNotice" class="toc-lead" role="status">${escapeHtml(allowed() ? '' : x('miniCustomNeedSub'))}</p>
      <button type="button" data-action="mini-custom-start" id="customStart" class="btn-primary-classic custom-start" ${choice.subjects.size ? '' : 'disabled'}>${escapeHtml(startLabel())}</button>
    </section>`;
}

/** Галочка или ползунок: обновляем только подписи, чтобы ползунок не терялся под пальцем. */
export function updateCustomForm(): void {
  const range = document.getElementById('customCount') as HTMLInputElement | null;
  if (!range) return;
  choice.n = Math.min(CUSTOM_MAX, Math.max(CUSTOM_MIN, Number(range.value) || CUSTOM_MIN));
  const boxes = [...document.querySelectorAll<HTMLInputElement>('input[name="customSubject"]')];
  choice.subjects = new Set(boxes.filter((b) => b.checked).map((b) => b.value));
  range.style.setProperty('--fill', fill(choice.n));
  range.setAttribute('aria-valuetext', plural('miniQ', choice.n));
  const value = document.getElementById('customCountValue');
  if (value) value.textContent = String(choice.n);
  const all = document.getElementById('customAll');
  if (all) all.textContent = x(choice.subjects.size === boxes.length ? 'miniCustomNone' : 'miniCustomAll');
  const start = document.getElementById('customStart') as HTMLButtonElement | null;
  if (start) {
    start.disabled = !choice.subjects.size;
    start.textContent = startLabel();
  }
  const short = choice.subjects.size > 0 && available() < choice.n;
  const notice = document.getElementById('customNotice');
  if (notice) notice.textContent = short ? xf('miniCustomFew', { n: plural('miniQ', available()) }) : allowed() ? '' : x('miniCustomNeedSub');
}

export function toggleAllSubjects(): void {
  const boxes = [...document.querySelectorAll<HTMLInputElement>('input[name="customSubject"]')];
  const on = !boxes.every((b) => b.checked);
  boxes.forEach((b) => {
    b.checked = on;
  });
  updateCustomForm();
}

const textKey = (q: Question): string => (q.translations.ru?.text || q.translations.kk?.text || q.id).toLowerCase().replace(/\s+/g, ' ').trim();

let starting = false;

/** Собрать тест из выбранных предметов и открыть его. noticeId - куда писать «загружаю» и ошибки. */
export async function startCustomTest(noticeId = 'customNotice'): Promise<void> {
  if (starting) return;
  if (!state.isAuthenticated) {
    state.authMode = 'login';
    void navigateTo('auth');
    return;
  }
  if (!allowed()) {
    state.paymentStatus = 'waiting';
    void navigateTo('payment');
    return;
  }
  if (!choice.subjects.size) {
    void navigateTo('collections');
    return;
  }
  const show = (text: string): void => {
    const el = document.getElementById(noticeId);
    if (!el) return;
    el.textContent = text;
    el.classList.toggle('hidden', !text);
  };
  starting = true;
  show(x('mistakesLoading'));
  const from = state.currentScreen;
  try {
    const want = Math.min(choice.n, available());
    const taken = new Set<string>();
    const list = new Map<string, Question>();
    // Одинаковый вопрос бывает в двух предметах: повтор выкидываем и один раз добираем вместо него другой
    for (let round = 0; round < 2 && list.size < want; round++) {
      const places = pickPlaces(myCollections(), [...choice.subjects], want - list.size, taken);
      if (!places.size) break;
      places.forEach((pos, colId) => pos.forEach((p) => taken.add(`${colId}:${p}`)));
      for (const q of await fetchQuestionsAt(places)) if (!list.has(textKey(q))) list.set(textKey(q), q);
    }
    // пока грузили, человек ушёл на другую страницу
    if (state.currentScreen !== from) return;
    if (!list.size) {
      show(x('noQuestions'));
      return;
    }
    show('');
    beginTest([...list.values()], 'custom');
  } catch (e) {
    if (isNeedVip(e)) void navigateTo('payment');
    else if (isNeedLogin(e)) void navigateTo('auth');
    else show(errorText(e));
  } finally {
    starting = false;
  }
}
