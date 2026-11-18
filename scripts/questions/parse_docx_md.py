"""Разбор markdown (из pandoc) с вопросами в JSON + отчёт о проблемах.

Использование: python3 parse_docx_md.py input.md media_root out.json report.md [--keep-duplicates]
--keep-duplicates — для файла-перевода: одинаковые по тексту вопросы не выкидывать,
  иначе у их пар в основном файле не будет перевода.
"""
import base64
import json
import re
import sys
import unicodedata
from pathlib import Path

md_path, media_root, out_json, out_report = sys.argv[1:5]
KEEP_DUPS = '--keep-duplicates' in sys.argv[5:]
lines = Path(md_path).read_text(encoding='utf8').splitlines()

KK_LETTERS = set('әғқңөұүһіӘҒҚҢӨҰҮҺІ')
LETTERS = 'ABCDEFGH'


def clean(s: str) -> str:
    s = s.strip()
    if s.endswith('\\'):  # жёсткий перенос строки pandoc
        s = s[:-1]
    s = re.sub(r'^>\s?', '', s).strip()
    s = s.replace('\\)', ')').replace('\\(', '(').replace('\\*', '*').replace('\\-', '-').replace('\\.', '.')
    s = s.replace("\\'", "'").replace('\\"', '"').replace('\\[', '[').replace('\\]', ']').replace('\\_', '_')
    return s.strip()


def strip_md(s: str) -> str:
    s = re.sub(r'\*\*(.*?)\*\*', r'\1', s)
    s = re.sub(r'(?<!\w)\*(.*?)\*(?!\w)', r'\1', s)
    s = s.replace('**', '')
    # pandoc пишет тире как --- и --
    s = s.replace('---', '—').replace('--', '–')
    return re.sub(r'\s+', ' ', s).strip()


def norm(s: str) -> str:
    s = unicodedata.normalize('NFKC', strip_md(s)).lower()
    s = re.sub(r'[^\w]+', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()


q_start = re.compile(r'^\s*(\*\*)?\s*(\d{1,4})\s*[.)]\s*(.+)$')
opt_re = re.compile(r'^(\*\*)?\s*([A-H])\s*\)\s*(.*)$')
ans_re = re.compile(r'^Ответ:\s*(.*)$')
img_re = re.compile(r'!\[[^\]]*\]\(([^)]+)\)')

questions = []
issues = []
section = ''
cur = None


def finish():
    global cur
    if cur:
        questions.append(cur)
    cur = None


for raw in lines:
    line = raw.rstrip()
    if line.startswith('# '):
        finish()
        section = line[2:].strip()
        continue
    # Заголовок раздела жирной строкой: «**анатомия каз.docx (…)**» или «**Часть 1. …**»
    m_sec = re.fullmatch(r'\*\*(.+?)\*\*\s*', line.strip())
    if m_sec and not raw.lstrip().startswith('>') and not q_start.match(clean(line)) and (
        re.search(r'\.docx?\b', m_sec.group(1)) or re.match(r'Часть\s+\d+', m_sec.group(1))
    ):
        finish()
        section = re.sub(r'\s*\([^()]*\)\s*$', '', m_sec.group(1)).strip() if '.doc' in m_sec.group(1) else m_sec.group(1).strip()
        continue
    body = clean(line)
    if not body:
        continue
    m_img = img_re.search(body)
    if m_img and cur:
        cur['images'].append(m_img.group(1))
        continue
    if raw.lstrip().startswith('>'):
        if cur is None:
            continue
        m_ans = ans_re.match(strip_md(body))
        if m_ans:
            cur['answer_raw'] = m_ans.group(1).strip()
            continue
        if 'Примечание' in body:
            cur['notes'].append(strip_md(body))
            continue
        m_opt = opt_re.match(body)
        if m_opt:
            bold = bool(m_opt.group(1)) or body.startswith('**')
            cur['options'].append({'letter': m_opt.group(2), 'text': strip_md(m_opt.group(3)), 'bold': bold})
            continue
        # продолжение варианта, перенесённое на новую строку
        if cur['options']:
            cur['options'][-1]['text'] = (cur['options'][-1]['text'] + ' ' + strip_md(body)).strip()
        continue
    m_q = q_start.match(body)
    if m_q:
        finish()
        cur = {
            'section': section,
            'num': int(m_q.group(2)),
            'text': strip_md(m_q.group(3)),
            'options': [],
            'answer_raw': None,
            'notes': [],
            'images': [],
        }
        continue
    if cur and not cur['options']:
        cur['text'] = (cur['text'] + ' ' + strip_md(body)).strip()
    else:
        # текст вне вопросов: служебные пометки разделов
        pass
finish()

out = []
for q in questions:
    where = f"«{q['section']}», №{q['num']}"
    opts = q['options']
    if len(opts) < 2:
        issues.append(('skip', where, 'меньше двух вариантов ответа', q['text'][:90]))
        continue
    letters = [o['letter'] for o in opts]
    ans = (q['answer_raw'] or '').strip()
    unverified = '(не из исходника)' in ans
    ans_clean = re.sub(r'\(не из исходника\)', '', ans).strip().rstrip('.').strip()
    correct = None
    how = ''
    m_letters = re.fullmatch(r'([A-H])(\s*,\s*[A-H])*', ans_clean)
    if m_letters:
        picked = [x.strip() for x in ans_clean.split(',')]
        if len(picked) > 1:
            issues.append(('skip', where, f'несколько правильных ответов ({ans_clean}) — сайт поддерживает один', q['text'][:90]))
            continue
        if picked[0] not in letters:
            issues.append(('skip', where, f'ответ {picked[0]} не найден среди вариантов', q['text'][:90]))
            continue
        correct = letters.index(picked[0])
        how = 'letter'
    elif ans_clean:
        target = norm(ans_clean)
        exact = [i for i, o in enumerate(opts) if norm(o['text']) == target]
        if len(exact) == 1:
            correct, how = exact[0], 'text'
        else:
            pref = [i for i, o in enumerate(opts) if norm(o['text']).startswith(target) or target.startswith(norm(o['text']))]
            if len(pref) == 1:
                correct, how = pref[0], 'text-prefix'
    if correct is None:
        bold = [i for i, o in enumerate(opts) if o['bold']]
        if len(bold) == 1:
            correct, how = bold[0], 'bold'
            issues.append(('warn', where, f'ответ «{ans_clean}» не совпал с вариантами — взят выделенный жирным', q['text'][:90]))
        else:
            issues.append(('skip', where, f'не удалось определить правильный ответ («{ans_clean or "нет строки Ответ"}»)', q['text'][:90]))
            continue
    bold = [i for i, o in enumerate(opts) if o['bold']]
    if len(bold) == 1 and bold[0] != correct:
        issues.append(('warn', where, f'жирным выделен {letters[bold[0]]}, а в строке «Ответ» — {letters[correct]}; взят «Ответ»', q['text'][:90]))
    image = ''
    if q['images']:
        p = Path(media_root) / q['images'][0]
        ext = p.suffix.lower().lstrip('.')
        mime = {'jpg': 'jpeg', 'jpeg': 'jpeg', 'png': 'png', 'gif': 'gif', 'webp': 'webp'}.get(ext, 'jpeg')
        image = f'data:image/{mime};base64,' + base64.b64encode(p.read_bytes()).decode()
        if len(q['images']) > 1:
            issues.append(('warn', where, f'{len(q["images"])} картинки — сайт показывает одну, взята первая', q['text'][:90]))
    all_text = q['text'] + ' '.join(o['text'] for o in opts)
    lang = 'kk' if any(ch in KK_LETTERS for ch in all_text) else 'ru'
    out.append({
        'source': q['section'],
        'num': q['num'],
        'text': q['text'],
        'options': [o['text'] for o in opts],
        'correct': correct,
        'language': lang,
        'image': image,
        'needsReview': unverified,
        'notes': q['notes'],
    })

# дубликаты по тексту вопроса + набору вариантов
seen = {}
deduped = []
for q in out:
    key = norm(q['text']) + '|' + '|'.join(sorted(norm(o) for o in q['options']))
    if key in seen and not KEEP_DUPS:
        issues.append(('dup', f"«{q['source']}», №{q['num']}", f"повтор вопроса из «{seen[key]['source']}», №{seen[key]['num']} — пропущен", q['text'][:90]))
        continue
    seen[key] = q
    deduped.append(q)

Path(out_json).write_text(json.dumps(deduped, ensure_ascii=False, indent=1), encoding='utf8')

from collections import Counter
langs = Counter(q['language'] for q in deduped)
review = [q for q in deduped if q['needsReview']]
noted = [q for q in deduped if q['notes']]
optcount = Counter(len(q['options']) for q in deduped)
rep = [f'# Отчёт импорта: {Path(md_path).name}', '',
       f'- Найдено вопросов: {len(questions)}',
       f'- Загружено: **{len(deduped)}** (казахский: {langs.get("kk",0)}, русский: {langs.get("ru",0)})',
       f'- С картинкой: {sum(1 for q in deduped if q["image"])}',
       f'- Число вариантов: ' + ', '.join(f'{k} вар. — {v}' for k, v in sorted(optcount.items())),
       f'- Ответ «не из исходника» (стоит перепроверить): **{len(review)}**',
       f'- С примечанием о расхождении между файлами: {len(noted)}',
       f'- Пропущено: {sum(1 for i in issues if i[0]=="skip")}, повторов: {sum(1 for i in issues if i[0]=="dup")}, предупреждений: {sum(1 for i in issues if i[0]=="warn")}',
       '']
for kind, title in [('skip', 'Пропущены — нужно исправить в файле'), ('warn', 'Загружены, но проверьте'), ('dup', 'Повторы (пропущены)')]:
    items = [i for i in issues if i[0] == kind]
    if items:
        rep += [f'## {title}', '']
        rep += [f'- {w}: {msg}. _{t}…_' for _, w, msg, t in items]
        rep.append('')
if review:
    rep += ['## Ответы «не из исходника»', '', 'Ответ в исходном файле не был отмечен, его определили при сборке. Сайт помечает такие вопросы в админке.', '']
    rep += [f'- «{q["source"]}», №{q["num"]}: {q["text"][:80]}… → **{LETTERS[q["correct"]]}) {q["options"][q["correct"]][:60]}**' + (f' ⚠ {q["notes"][0]}' if q['notes'] else '') for q in review]
Path(out_report).write_text('\n'.join(rep) + '\n', encoding='utf8')
print('\n'.join(rep[:12]))
for i in issues:
    if i[0] != 'dup':
        print(i[0], i[1], i[2])
