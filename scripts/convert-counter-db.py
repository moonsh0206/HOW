"""Convert the user-reviewed HOW counter workbook without changing its source file.

Usage: python scripts/convert-counter-db.py INPUT.xlsx [OUTPUT.json]
Requires openpyxl locally; the generated JSON is consumed by the Vite app.
"""
import hashlib
import json
import re
import sys
from pathlib import Path

import openpyxl


ROOT = Path(__file__).resolve().parents[1]
ROLES = {'돌격': 'tank', '공격': 'damage', '지원': 'support'}
ALIASES = {'퀸': '정커퀸', '애코': '에코', '위도우': '위도우메이커', '트레': '트레이서',
           '디바': 'D.Va', '디몬': 'D.Mon'}


def name_key(value):
    return re.sub(r'\s+', '', str(value or '')).casefold()


def entries(value):
    return [part.strip() for part in re.split(r'[,，、]', str(value or '')) if part.strip()]


def convert(source):
    roster = json.loads((ROOT / 'docs/research/phase3/hero-roster.json').read_text(encoding='utf-8'))['heroes']
    additions = json.loads((ROOT / 'public/data/patches/notes.json').read_text(encoding='utf-8')).get('heroRegistry', [])
    registry = {name_key(hero['name']): hero for hero in roster}
    registry.update({name_key(hero['names']['ko']): {'key': hero['key'], 'role': hero['role']} for hero in additions})

    def resolve(raw):
        normalized = name_key(raw)
        normalized = name_key(ALIASES.get(normalized, normalized))
        hero = registry.get(normalized)
        if hero is None:
            raise ValueError(f'Unknown hero name: {str(raw).encode("unicode_escape").decode()}')
        return hero

    book = openpyxl.load_workbook(source, read_only=True, data_only=True)
    if not set(ROLES).issubset(book.sheetnames):
        raise ValueError('Missing tank, damage or support sheet')
    heroes = []
    for sheet_name, role in ROLES.items():
        for row in book[sheet_name].iter_rows(min_row=5, values_only=True):
            if not isinstance(row[0], int) or not row[1]:
                continue
            target = resolve(row[1])
            if target['role'] != role:
                raise ValueError(f'Wrong role in {sheet_name}: {row[1]}')
            priority = [resolve(value)['key'] for value in entries(row[2])]
            conditional = [resolve(value)['key'] for value in entries(row[3])]
            combined = priority + conditional
            if len(set(combined)) != len(combined) or target['key'] in combined:
                raise ValueError(f'Duplicate or self counter: {row[1]}')
            heroes.append({'heroKey': target['key'], 'role': role,
                           'priority': priority, 'conditional': conditional,
                           'sourceReview': str(row[4] or '').strip(),
                           'sourceOpinion': str(row[5] or '').strip() or None,
                           'sourceNote': str(row[6] or '').strip() or None})
    keys = [hero['heroKey'] for hero in heroes]
    expected = {hero['key'] for hero in roster} | {hero['key'] for hero in additions}
    if len(keys) != len(set(keys)) or set(keys) != expected:
        raise ValueError(f'Workbook roster mismatch: missing={sorted(expected-set(keys))}, extra={sorted(set(keys)-expected)}')
    counts = {'heroes': len(heroes), 'priority': sum(len(hero['priority']) for hero in heroes),
              'conditional': sum(len(hero['conditional']) for hero in heroes)}
    if not counts['heroes'] or not counts['priority'] or not counts['conditional']:
        raise ValueError(f'Empty workbook relationship group: {counts}')
    heading = str(book['돌격']['A1'].value or '')
    version = re.search(r'v\d+\.\d+', heading)
    date = re.search(r'\d{4}-\d{2}-\d{2}', str(book['검수 현황']['A2'].value or ''))
    if not version or not date:
        raise ValueError('Workbook version or source date is missing')
    raw = source.read_bytes()
    return {'version': 'how-counter-' + version.group(), 'sourceDate': date.group(),
            'sourceSha256': hashlib.sha256(raw).hexdigest(), 'counts': counts, 'heroes': heroes}


if __name__ == '__main__':
    if len(sys.argv) not in (2, 3):
        raise SystemExit(__doc__)
    source = Path(sys.argv[1]).resolve()
    target = Path(sys.argv[2]).resolve() if len(sys.argv) == 3 else ROOT / 'src/data/counterDbV02.json'
    result = convert(source)
    target.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'{result["version"]}: {result["counts"]} -> {target}')
