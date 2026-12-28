"""Convert only the '55명 추천' sheet into directed HOW synergy data.

Usage: python scripts/convert-synergy-db.py INPUT.xlsx [OUTPUT.json]
The input workbook is read-only. Generated relation sheets are built separately.
"""
import hashlib
import json
import re
import sys
from collections import Counter
from pathlib import Path
from urllib.parse import urlparse

import openpyxl

ROOT = Path(__file__).resolve().parents[1]
ROLE_NAMES = {'돌격': 'tank', '공격': 'damage', '지원': 'support'}
ALIASES = {'디바': 'dva', '디몬': 'dmon'}
EMPTY = {'', '해당 없음'}
VERSION = 'how-synergy-2026-12-23'


def convert(source):
    roster = json.loads((ROOT / 'docs/research/phase3/hero-roster.json').read_text(encoding='utf-8'))['heroes']
    additions = json.loads((ROOT / 'public/data/patches/notes.json').read_text(encoding='utf-8')).get('heroRegistry', [])
    counter = json.loads((ROOT / 'src/data/counterDbV02.json').read_text(encoding='utf-8'))
    roles = {hero['key']: hero['role'] for hero in roster + additions}
    counter_roles = {hero['heroKey']: hero['role'] for hero in counter['heroes']}
    if roles != counter_roles or roles.get('sombra') != 'support':
        raise ValueError('Active roster and counter DB disagree')
    names = {hero['name'].strip(): hero['key'] for hero in roster}
    names.update({hero['names']['ko'].strip(): hero['key'] for hero in additions})
    names.update(ALIASES)

    def hero_key(name):
        key = names.get(str(name or '').strip())
        if key not in roles:
            raise ValueError(f'Unknown hero: {name!r}')
        return key

    def partners(value):
        parts = [part.strip() for part in re.split(r'[,，\n]+', str(value or ''))]
        if all(part in EMPTY for part in parts):
            return []
        if any(part in EMPTY for part in parts):
            raise ValueError(f'Mixed empty marker and hero name: {value!r}')
        return [hero_key(part) for part in parts]

    book = openpyxl.load_workbook(source, read_only=True, data_only=True)
    if '55명 추천' not in book.sheetnames:
        raise ValueError('Missing 55명 추천 sheet')
    source_rows = [row for row in book['55명 추천'].iter_rows(min_row=8, values_only=True) if row[1]]
    sheet_names = {hero_key(row[2]): str(row[2]).strip() for row in source_rows}
    subjects, relations, export_rows = {}, [], {'team_synergy': [], 'same_role_pair': []}
    for row in source_rows:
        role_name, subject_name = str(row[1]).strip(), str(row[2]).strip()
        subject = hero_key(subject_name)
        role = ROLE_NAMES.get(role_name)
        if role != roles[subject] or subject in subjects:
            raise ValueError(f'Duplicate or wrongly classified subject: {subject_name}')
        subjects[subject] = role
        summary = str(row[5] or '').strip()
        status = str(row[6] or '').strip()
        if status not in {'자료 예시', '검토 후보'}:
            raise ValueError(f'Unexpected review status: {subject_name}: {status}')
        url = str(row[7] or '').strip()
        parsed = urlparse(url)
        if url and (parsed.scheme != 'https' or not parsed.netloc or parsed.username or parsed.password):
            raise ValueError(f'Invalid evidence URL: {subject_name}: {url}')
        for relation_type, cell in [('team_synergy', row[3]), ('same_role_pair', row[4])]:
            chosen = partners(cell)
            if len(chosen) != len(set(chosen)) or subject in chosen:
                raise ValueError(f'Duplicate or self relation: {subject_name} {relation_type}')
            for partner in chosen:
                if relation_type == 'same_role_pair' and (role == 'tank' or roles[partner] != role):
                    raise ValueError(f'Wrong-role pair: {subject_name} -> {partner}')
                record = {
                    'subjectHeroId': subject, 'partnerHeroId': partner,
                    'relationType': relation_type,
                    'mechanism': summary or None,
                    'mechanismScope': 'subject-summary-review-needed',
                    'evidenceUrl': url or None,
                    'evidencePurpose': 'illustrative-reference-not-statistical-proof',
                    'reviewStatus': 'candidate' if status == '검토 후보' else 'illustrative',
                    'rosterVersion': f'how-active-{len(roles)}-2026-12-23',
                }
                relations.append(record)
                export_rows[relation_type].append([subject_name, role_name, sheet_names[partner],
                    summary, status, url])
    if set(subjects) != set(roles):
        raise ValueError(f'Incomplete roster: {sorted(set(roles) - set(subjects))}')
    counts = Counter(row['relationType'] for row in relations)
    return {
        'version': VERSION, 'sourceSha256': hashlib.sha256(source.read_bytes()).hexdigest(),
        'sourceSheet': '55명 추천', 'sourceDate': '2026-12-23',
        'counts': {'heroes': len(subjects), 'teamSynergy': counts['team_synergy'],
                   'sameRolePair': counts['same_role_pair']},
        'relations': relations, 'exportRows': export_rows,
    }


if __name__ == '__main__':
    if len(sys.argv) not in (2, 3):
        raise SystemExit(__doc__)
    source = Path(sys.argv[1]).resolve()
    target = Path(sys.argv[2]).resolve() if len(sys.argv) == 3 else ROOT / 'src/data/synergyDbV1.json'
    result = convert(source)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f"{result['counts']} -> {target}")
