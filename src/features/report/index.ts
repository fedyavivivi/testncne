// «Сообщить об ошибке в вопросе»: маленькая кнопка на экране теста и в разборе ошибок.
// Окно с выбором (неверный ответ / опечатка / другое) и комментарием до 300 символов.
// Жалоба уходит в Firestore (questionReports), админ видит её во вкладке «Жалобы».
// Не больше 10 жалоб в сутки от одного пользователя — это проверяют и правила firestore.rules.
import { state, type Question } from '../../app/store.js';
import { navigateTo } from '../../app/router.js';
import { askConfirm } from '../../components/layout/shell.js';
import { t, x, qt } from '../../shared/i18n/index.js';
import type { ReportKind } from '../../app/backend.js';
import { track } from '../../app/track.js';

const findQuestion = (qid: string): Question | undefined =>
  [...state.miniQuestions, ...state.questions, ...state.mistakesQuestions].find((item) => String(item.id) === qid);

const COMMENT_MAX = 300;
let currentQid = '';
let sending = false;
let wired = false;

const modal = () => document.getElementById('reportModal');

export function isReportModalOpen(): boolean {
  const m = modal();
  return Boolean(m && !m.classList.contains('hidden'));
}

function setText(id: string, text: string): void {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function showError(text: string): void {
  const el = document.getElementById('reportError');
  if (!el) return;
  el.textContent = text;
  el.classList.toggle('hidden', !text);
}

function updateCounter(): void {
  const ta = document.getElementById('reportComment') as HTMLTextAreaElement | null;
  setText('reportCounter', `${ta?.value.length ?? 0} / ${COMMENT_MAX}`);
}

function wire(): void {
  if (wired) return;
  wired = true;
  document.getElementById('reportComment')?.addEventListener('input', () => {
    updateCounter();
    showError(''); // начали писать — подсказка «опишите в комментарии» больше не нужна
  });
}

/** Открыть окно жалобы на вопрос (qid — id вопроса «сборник/вопрос»). Гостю — предложение войти. */
export async function openReportModal(qid: string): Promise<void> {
  if (!qid) return;
  if (!state.isAuthenticated) {
    const ok = await askConfirm({ title: x('reportTitle'), body: x('reportLoginBody'), okLabel: t('paySignInLink'), cancelLabel: t('confirmCancel') });
    if (!ok) return;
    if (state.currentScreen === 'test') {
      const m = await import('../test/index.js');
      await m.handleExitTest('auth');
    } else {
      state.authMode = 'login';
      void navigateTo('auth');
    }
    return;
  }
  const m = modal();
  if (!m) return;
  wire();
  currentQid = qid;
  sending = false;
  const q = findQuestion(qid);
  setText('reportModalTitle', x('reportTitle'));
  setText('reportModalQuestion', q ? qt(q).text : '');
  setText('reportKindLabel', x('reportKindLabel'));
  setText('reportKindAnswerText', x('reportKindAnswer'));
  setText('reportKindTypoText', x('reportKindTypo'));
  setText('reportKindOtherText', x('reportKindOther'));
  setText('reportCommentLabel', x('reportCommentLabel'));
  setText('reportCancelBtn', t('confirmCancel'));
  setText('reportSendBtn', x('reportSend'));
  const answer = document.getElementById('reportKindAnswer') as HTMLInputElement | null;
  if (answer) answer.checked = true;
  const ta = document.getElementById('reportComment') as HTMLTextAreaElement | null;
  if (ta) {
    ta.value = '';
    ta.placeholder = x('reportCommentPlaceholder');
  }
  updateCounter();
  showError('');
  const send = document.getElementById('reportSendBtn') as HTMLButtonElement | null;
  if (send) send.disabled = false;
  m.classList.remove('hidden');
  m.classList.add('flex');
  answer?.focus();
}

export function closeReportModal(): void {
  const m = modal();
  if (!m) return;
  m.classList.add('hidden');
  m.classList.remove('flex');
  currentQid = '';
}

export async function sendReport(): Promise<void> {
  if (!currentQid || sending) return;
  const kindEl = document.querySelector<HTMLInputElement>('input[name="reportKind"]:checked');
  const kind = (kindEl?.value || 'other') as ReportKind;
  const comment = ((document.getElementById('reportComment') as HTMLTextAreaElement | null)?.value || '').trim();
  if (kind === 'other' && !comment) {
    showError(x('reportNeedComment'));
    return;
  }
  const q = findQuestion(currentQid);
  const qid = currentQid;
  const send = document.getElementById('reportSendBtn') as HTMLButtonElement | null;
  sending = true;
  showError('');
  if (send) {
    send.disabled = true;
    send.textContent = x('reportSending');
  }
  try {
    const { submitQuestionReport, BackendError } = await import('../../app/backend.js');
    try {
      await submitQuestionReport({ qid, kind, comment: comment.slice(0, COMMENT_MAX), questionText: q ? qt(q).text : '' });
    } catch (e) {
      const code = e instanceof BackendError ? e.code : '';
      showError(x(code === 'report_limit' ? 'reportLimit' : 'reportError'));
      if (send) {
        send.disabled = false;
        send.textContent = x('reportSend');
      }
      return;
    }
    if (send) send.textContent = x('reportSent');
    track('question_report', { kind });
    window.setTimeout(() => {
      if (currentQid === qid) closeReportModal();
    }, 1200);
  } finally {
    sending = false;
  }
}
