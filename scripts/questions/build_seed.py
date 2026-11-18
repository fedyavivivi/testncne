"""Собирает стартовый банк сайта (src/data/seed/seed.json) из разобранных вопросов.

    python3 scripts/questions/build_seed.py kk.json [ещё.json ...] [--translation ru=ru.json ...]

--translation: перевод тех же вопросов на другой язык. Вопросы сопоставляются по разделу (исходному файлу)
и номеру; разделы с другим названием — по порядку следования. Перевод прикрепляется, только если совпадают
число вариантов и правильный ответ; остальное попадает в отчёт.

- Пробный вариант: 50 фиксированных вопросов, бесплатно для всех. Берутся равномерно из всех
  исходных файлов, по возможности без пометки «не из исходника».
- Остальные вопросы перемешиваются (с фиксированным зерном — порядок одинаковый при каждой сборке)
  и раскладываются в платные сборники по 50.
- Каждые 3 полных платных сборника = один симулятор НЦНЭ (150 вопросов).
"""
import json
import random
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'src' / 'data' / 'seed' / 'seed.json'
SIZE = 50
PARTS = 3
SEED_ID_BASE = 900_000_000  # id стартовых вопросов: 900 000 000+; вопросы из админки получают id от Date.now()

questions = []
translations = []  # (lang, path)
args = sys.argv[1:]
i = 0
while i < len(args):
    if args[i] == '--translation':
        lang, path = args[i + 1].split('=', 1)
        translations.append((lang, path))
        i += 2
        continue
    questions += json.loads(Path(args[i]).read_text(encoding='utf8'))
    i += 1
for q in questions:
    q['tr'] = {q['language']: {'text': q['text'], 'options': q['options'], 'explanation': ''}}

report = []
for lang, path in translations:
    tq = json.loads(Path(path).read_text(encoding='utf8'))
    base_secs = list(dict.fromkeys(q['source'] for q in questions))
    tr_secs = list(dict.fromkeys(q['source'] for q in tq))
    secmap = {s: s for s in tr_secs if s in base_secs}
    free_base = [s for s in base_secs if s not in secmap.values()]
    for s in [s for s in tr_secs if s not in secmap]:
        if free_base:
            secmap[s] = free_base.pop(0)
    index = {(q['source'], q['num']): q for q in questions}
    attached = 0
    for t in tq:
        b = index.get((secmap.get(t['source']), t['num']))
        if not b:
            report.append(f'[{lang}] «{t["source"]}» №{t["num"]}: нет пары в основном файле — {t["text"][:60]}')
        elif len(b['options']) != len(t['options']):
            report.append(f'[{lang}] «{t["source"]}» №{t["num"]}: разное число вариантов ({len(b["options"])} и {len(t["options"])})')
        elif b['correct'] != t['correct']:
            report.append(f'[{lang}] «{t["source"]}» №{t["num"]}: разный правильный ответ')
        else:
            b['tr'][lang] = {'text': t['text'], 'options': t['options'], 'explanation': ''}
            attached += 1
    missing = [q for q in questions if lang not in q['tr']]
    print(f'перевод {lang}: прикреплён к {attached} вопросам, без перевода {len(missing)}')
    for q in missing:
        report.append(f'[{lang}] без перевода: «{q["source"]}» №{q["num"]} — {q["text"][:60]}')
langs_all = sorted({l for q in questions for l in q['tr']}, key=lambda l: ['kk', 'ru', 'en'].index(l))
COL_LANG = '+'.join(langs_all)

# Пробный вариант: равномерно по исходным файлам
by_source = {}
# в пробный — только проверенные ответы и только вопросы, переведённые на все языки
for q in questions:
    if not q['needsReview'] and all(l in q['tr'] for l in langs_all):
        by_source.setdefault(q['source'], []).append(q)
total = sum(len(v) for v in by_source.values())
trial = []
for src, items in by_source.items():
    want = max(1, round(SIZE * len(items) / total))
    good = items
    step = max(1, len(good) // want)
    trial += good[::step][:want]
trial = trial[:SIZE]
if len(trial) < SIZE:
    rest = [q for q in questions if q not in trial and not q['needsReview'] and all(l in q['tr'] for l in langs_all)]
    trial += rest[: SIZE - len(trial)]
# хотя бы один вопрос с картинкой — показать, что картинки работают
if not any(q['image'] for q in trial):
    with_img = [q for q in questions if q['image'] and not q['needsReview'] and all(l in q['tr'] for l in langs_all)]
    if with_img:
        trial[-1] = with_img[0]
trial_ids = {id(q) for q in trial}
paid = [q for q in questions if id(q) not in trial_ids]
random.Random(2026).shuffle(paid)

collections = [{'id': 'seed-trial', 'specialtyId': 'spec-general', 'language': COL_LANG,
                'title': {'ru': 'Пробный вариант', 'kk': 'Сынақ нұсқасы', 'en': 'Trial test'}, 'isFree': True}]
assign = [(q, 'seed-trial') for q in trial]
for i in range(0, len(paid), SIZE):
    n = i // SIZE + 1
    cid = f'seed-col-{n}'
    collections.append({'id': cid, 'specialtyId': 'spec-general', 'language': COL_LANG,
                        'title': {'ru': f'Сборник {n}', 'kk': f'Жинақ {n}', 'en': f'Collection {n}'}, 'isFree': False})
    assign += [(q, cid) for q in paid[i:i + SIZE]]

full_paid = [c['id'] for c in collections[1:] if sum(1 for _, cid in assign if cid == c['id']) == SIZE]
bundles = []
for i in range(0, len(full_paid) - PARTS + 1, PARTS):
    n = i // PARTS + 1
    bundles.append({'id': f'seed-exam-{n}', 'title': f'Симулятор НЦНЭ {n}', 'specialtyId': 'spec-general',
                    'language': COL_LANG, 'isFree': False, 'collectionIds': full_paid[i:i + PARTS]})

out_q = []
for idx, (q, cid) in enumerate(assign):
    out_q.append({
        'id': SEED_ID_BASE + idx,
        'specialtyId': 'spec-general',
        'language': q['language'],
        'collectionIds': [cid],
        'correct': q['correct'],
        'image': q['image'],
        'needsReview': q['needsReview'],
        'source': f"{q['source']} · №{q['num']}",
        'translations': q['tr'],
    })

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps({'collections': collections, 'examBundles': bundles, 'questions': out_q},
                          ensure_ascii=False, separators=(',', ':')), encoding='utf8')
print(f'{len(out_q)} вопросов: пробный {len(trial)}, платных сборников {len(collections) - 1}, симуляторов {len(bundles)}')
print(f'в пробном «не из исходника»: {sum(q["needsReview"] for q in trial)}, с картинкой: {sum(bool(q["image"]) for q in trial)}')
print('размер', OUT.stat().st_size // 1024, 'КБ')

if report:
    rp = OUT.parent / 'translation_report.txt'
    rp.write_text('\n'.join(report) + '\n', encoding='utf8')
    print('отчёт по переводам:', rp.relative_to(ROOT), f'({len(report)} строк)')
