"""Validate and convert a user supplied synergy draft without publishing it.

Usage: python scripts/convert-synergy-review.py INPUT.xlsx [OUTPUT.json]
The output is review data only; the live synergy service does not read it.
"""
import hashlib
import json
import sys
from pathlib import Path

import openpyxl


ROOT = Path(__file__).resolve().parents[1]
ROLES = {'돌격': 'tank', '공격': 'damage', '지원': 'support'}
ALIASES = {'디바': 'dva', '디몬': 'dmon'}


def convert(source):
    roster = json.loads((ROOT / 'docs/research/phase3/hero-roster.json').read_text(encoding='utf-8'))['heroes']
    additions = json.loads((ROOT / 'public/data/patches/notes.json').read_text(encoding='utf-8')).get('heroRegistry', [])
    counter = json.loads((ROOT / 'src/data/counterDbV02.json').read_text(encoding='utf-8'))
    by_name = {hero['name'].strip(): hero['key'] for hero in roster}
    by_name.update({hero['names']['ko'].strip(): hero['key'] for hero in additions})
    by_name.update(ALIASES)
    roles = {hero['key']: hero['role'] for hero in roster + additions}
    counter_roles = {hero['heroKey']: hero['role'] for hero in counter['heroes']}
    if roles != counter_roles or len(roles) != 55 or roles.get('sombra') != 'support':
        raise ValueError('Active roster and user counter DB disagree')

    def key(name):
        result = by_name.get(str(name or '').strip())
        if not result or result not in roles:
            raise ValueError(f'Unknown hero: {name}')
        return result

    book = openpyxl.load_workbook(source, read_only=True, data_only=True)
    if not {'55명 추천', '시너지 관계', '페어 관계'} <= set(book.sheetnames):
        raise ValueError('Missing draft worksheet')
    subjects = {}
    for row in book['55명 추천'].iter_rows(min_row=8, values_only=True):
        if not row[1]:
            continue
        subject = key(row[2])
        role = ROLES.get(row[1])
        if role != roles[subject] or subject in subjects:
            raise ValueError(f'Duplicate or wrongly classified subject: {row[2]}')
        subjects[subject] = {'team': [key(x) for x in str(row[3] or '').split(',') if x.strip()],
                             'pair': [key(x) for x in str(row[4] or '').split(',') if x.strip() and x.strip() != '해당 없음']}
    if set(subjects) != set(roles):
        raise ValueError(f'Incomplete subject roster: {sorted(set(roles)-set(subjects))}')

    relations = []
    review_issues = []
    for sheet_name, relation_type in [('시너지 관계', 'team_synergy'), ('페어 관계', 'same_role_pair')]:
        seen = set()
        for row in book[sheet_name].iter_rows(min_row=8, values_only=True):
            if not row[1]:
                continue
            subject, partner = key(row[1]), key(row[3])
            role = ROLES.get(row[2])
            if role != roles[subject] or subject == partner or (subject, partner) in seen:
                raise ValueError(f'Invalid directed relation: {sheet_name} {row[1]} -> {row[3]}')
            if relation_type == 'same_role_pair' and (role == 'tank' or roles[partner] != role):
                raise ValueError(f'Wrong-role pair: {row[1]} -> {row[3]}')
            if partner not in subjects[subject]['team' if relation_type == 'team_synergy' else 'pair']:
                review_issues.append({'sheet': sheet_name, 'subjectHeroId': subject,
                                      'partnerHeroId': partner, 'issue': 'not-in-summary'})
            seen.add((subject, partner))
            status = str(row[5] or '').strip()
            if status not in ('자료 예시', '검토 후보'):
                raise ValueError(f'Unexpected review status: {status}')
            url = str(row[6] or '').strip()
            if url and not url.startswith(('https://', 'http://')):
                raise ValueError(f'Invalid evidence URL: {url}')
            relations.append({'subjectHeroId': subject, 'partnerHeroId': partner,
                              'relationType': relation_type, 'mechanism': str(row[4] or '').strip(),
                              'evidenceUrl': url or None, 'evidencePurpose': 'illustrative-reference-not-statistical-proof',
                              'reviewStatus': status,
                              'rosterVersion': 'how-active-55-2026-12-23'})
        for subject, entries in subjects.items():
            expected = entries['team' if relation_type == 'team_synergy' else 'pair']
            actual = [r['partnerHeroId'] for r in relations if r['relationType'] == relation_type and r['subjectHeroId'] == subject]
            if actual != expected:
                review_issues.append({'sheet': sheet_name, 'subjectHeroId': subject,
                                      'issue': 'summary-differs', 'summary': expected, 'relations': actual})
    counts = {'heroes': len(subjects), 'teamSynergy': sum(r['relationType'] == 'team_synergy' for r in relations),
              'sameRolePair': sum(r['relationType'] == 'same_role_pair' for r in relations)}
    if counts != {'heroes': 55, 'teamSynergy': 165, 'sameRolePair': 80}:
        raise ValueError(f'Unexpected draft counts: {counts}')
    return {'version': 'how-synergy-review-2026-12-23', 'publicationStatus': 'review-only',
            'sourceSha256': hashlib.sha256(source.read_bytes()).hexdigest(), 'counts': counts,
            'reviewIssues': review_issues, 'relations': relations}


if __name__ == '__main__':
    if len(sys.argv) not in (2, 3):
        raise SystemExit(__doc__)
    source = Path(sys.argv[1]).resolve()
    target = Path(sys.argv[2]).resolve() if len(sys.argv) == 3 else ROOT / 'docs/review/HOW-synergy-review-2026-12-23.json'
    result = convert(source)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f"{result['version']}: {result['counts']} -> {target}")
