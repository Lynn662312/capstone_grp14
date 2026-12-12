"""Check the anonymous service recommender against authored multilingual scenarios.

Run with the project's backend dependencies installed:
    python scripts/evaluate_service_matching.py --output matching.json
    python scripts/evaluate_service_matching.py --project ../baseline --output before.json

These are deterministic regression probes, not a representative user study. The
three translations of a scenario share an expected answer. Named facilities,
prices and availability are fictional. No external AI, sign-in or saved memory.
"""
from __future__ import annotations

import argparse
from dataclasses import asdict, dataclass
import hashlib
import json
import logging
import os
from pathlib import Path
import secrets
import sys
import tempfile
from unittest.mock import patch


RECOMMEND = '/api/care-services/recommend'
CHAT = '/api/assistant/chat'
LANGUAGES = ('en', 'zh', 'ms')
SERVICES = ('day_care', 'residential', 'respite', 'home_care', 'memory_care')


@dataclass(frozen=True)
class Scenario:
    code: str
    group: str
    expected: dict
    en: str
    zh: str
    ms: str
    prior: dict | None = None


# Expected filters are written by hand. P04 and P12 retain their original wording
# from the 48-probe intent audit. A language of service is distinct from the UI language.
SCENARIOS = (
    Scenario('P04', 'explicit', dict(city='kuala lumpur', service='day_care', max_budget=2000),
             'Find day care in Kuala Lumpur under RM 2000 per month.',
             '找吉隆坡月费不超过 2000 令吉的日间照护中心。',
             'Cari pusat jagaan harian di Kuala Lumpur di bawah RM 2000 sebulan.'),
    Scenario('respite', 'explicit', dict(city='selangor', service='respite', max_budget=2300),
             'Find respite care in Selangor within RM 2,300 per month.',
             '找雪兰莪每月最多 2300 令吉的喘息护理。',
             'Cari penjagaan sementara di Selangor dengan bajet RM 2300 sebulan.'),
    Scenario('home', 'explicit', dict(city='george town', service='home_care', language='zh'),
             'Find home care in George Town with Mandarin-speaking staff.',
             '找乔治市会说中文的上门护理。',
             'Cari penjagaan di rumah di George Town dengan kakitangan berbahasa Cina.'),
    Scenario('memory', 'explicit', dict(city='johor bahru', service='memory_care', min_rating=4.5),
             'Find memory care in JB rated at least 4.5 stars.',
             '找新山评分至少 4.5 星的记忆照护。',
             'Cari penjagaan demensia di JB dengan penilaian sekurang-kurangnya 4.5 bintang.'),
    Scenario('residential', 'explicit', dict(city='ipoh', service='residential', availability='available'),
             'Find residential care in Ipoh with vacancies.',
             '推荐怡保有空位的养老院。',
             'Cari penjagaan kediaman di Ipoh yang ada kekosongan.'),
    Scenario('P12', 'situational', dict(city='kuala lumpur', service='day_care'),
             'Where near KL can Dad spend the day while I work?',
             '我上班时爸爸白天在吉隆坡哪里有人照看？',
             'Di mana di KL ayah boleh dijaga pada waktu siang semasa saya bekerja?'),
    Scenario('break', 'situational', dict(city='selangor', service='respite'),
             'I am going away for a few days. Find a place for Mum in Selangor.',
             '我要出差几天，想找雪兰莪可以暂时照看妈妈的地方。',
             'Saya perlu bercuti. Cari tempat untuk menjaga ibu di Selangor sementara beberapa hari.'),
    Scenario('visit', 'situational', dict(city='melaka', service='home_care'),
             'Can you recommend someone to come to our house in Melaka to help Dad?',
             '爸爸不愿离家，马六甲哪里有人能上门帮他？',
             'Boleh cadangkan seseorang untuk datang ke rumah kami di Melaka bagi membantu ayah?'),
    Scenario('wandering', 'situational', dict(city='kuching', service='memory_care'),
             'Mum often wanders. Can you suggest a specialist centre in Kuching?',
             '妈妈容易走失，古晋有没有适合她的专业照护中心？',
             'Ibu kerap merayau. Boleh cadangkan pusat khusus di Kuching?'),
    Scenario('overnight', 'situational', dict(city='seremban', service='residential'),
             'Find a place in Seremban where Dad can stay overnight long term.',
             '想找芙蓉可以让爸爸长期住进去、晚上也有人照顾的地方。',
             'Cari tempat di Seremban untuk ayah tinggal sepenuh masa dan bermalam.'),
    Scenario('access', 'constraints', dict(city='selangor', service='respite', wheelchair=True, transport=True),
             'Find respite care in Selangor with wheelchair access and pick-up.',
             '在雪兰莪找有轮椅通道和接送服务的临时照护。',
             'Cari penjagaan sementara di Selangor dengan akses kerusi roda dan pengangkutan.'),
    Scenario('budget_empty', 'constraints', dict(city='kuala lumpur', service='day_care', max_budget=900),
             'Find day care in KL within RM 900 per month.',
             '吉隆坡有哪些日托每月不超过 900 令吉？',
             'Cari penjagaan siang di KL dengan bajet RM 900 sebulan.'),
    Scenario('no_waitlist', 'constraints', dict(city='kuala lumpur', service='day_care', availability='available'),
             'Find day care in KL with no waitlist.',
             '吉隆坡日托哪里可以不用排队？',
             'Cari penjagaan siang di KL tanpa senarai menunggu.'),
    Scenario('budget_inclusive', 'constraints', dict(city='kuala lumpur', service='day_care', max_budget=1050),
             'Find day care in KL up to RM 1,050 per month.',
             '帮我找吉隆坡月费上限为 1050 令吉的日托。',
             'Cari penjagaan siang di KL dengan bajet hingga RM 1050 sebulan.'),
    Scenario('raise_budget', 'followup', dict(city='kuala lumpur', service='day_care', max_budget=1200),
             'Raise the monthly budget to RM 1200.',
             '预算改成每月 1200 令吉。',
             'Naikkan bajet kepada RM 1200 sebulan.',
             prior=dict(city='kuala lumpur', service='day_care', max_budget=900)),
    Scenario('clear_budget', 'followup', dict(city='selangor', service='respite', wheelchair=True),
             'No budget limit this time.',
             '这次不限预算。',
             'Kali ini tiada had bajet.',
             prior=dict(city='selangor', service='respite', wheelchair=True, max_budget=1200)),
    Scenario('clear_transport', 'followup', dict(city='selangor', service='day_care', max_budget=2000),
             'No transport needed.',
             '我们自己送，不需要接送。',
             'Tidak perlu pengangkutan.',
             prior=dict(city='selangor', service='day_care', transport=True, max_budget=2000)),
    Scenario('allow_waitlist', 'followup', dict(city='selangor', service='residential'),
             'Waitlist is fine.',
             '候补也行。',
             'Senarai menunggu pun boleh.',
             prior=dict(city='selangor', service='residential', availability='available')),
)


def matches(row: dict, filters: dict) -> bool:
    """Independent eligibility checks on raw JSONL, without the production search."""
    for field, value in filters.items():
        if field == 'city':
            ok = value.casefold() in {row['city'].casefold(), row['state'].casefold()}
        elif field == 'max_budget':
            ok = row['monthly_cost_myr'] <= value
        elif field == 'min_rating':
            ok = row['rating'] >= value
        elif field == 'language':
            ok = value in row['languages']
        elif field in {'service', 'wheelchair', 'transport', 'availability'}:
            ok = row[field] == value
        else:
            raise ValueError(f'Unsupported test condition: {field}')
        if not ok:
            return False
    return True


def valid_relaxation(option: dict, expected: dict, directory: dict) -> bool:
    """A suggested change must relax exactly one condition and give a correct positive count."""
    after = option.get('facility_filters')
    key = option.get('key')
    if not isinstance(after, dict) or key not in expected:
        return False
    if {k for k in after.keys() | expected.keys() if after.get(k) != expected.get(k)} != {key}:
        return False
    if key in after and not (key == 'max_budget' and isinstance(after[key], (int, float))
                             and after[key] > expected[key]):
        return False
    actual = sum(matches(row, after) for row in directory.values())
    return actual > 0 and actual == option.get('count')


def service_previews(tool: dict, filters: dict, directory: dict) -> dict:
    """Check the optional comparison panel without relying on the parsed filters."""
    expected = {
        service: sum(matches(row, {**filters, 'service': service}) for row in directory.values())
        for service in SERVICES
    }
    cards = tool.get('service_options', [])
    observed = {card.get('service'): card.get('count') for card in cards}
    correct = sum(observed.get(key) == value for key, value in expected.items())
    return {
        'expected': expected,
        'observed': observed,
        'correct': correct,
        'all_valid': len(cards) == len(SERVICES) and observed == expected,
    }


def evaluate(client, case: Scenario, language: str, directory: dict, score_previews: bool) -> dict:
    query = getattr(case, language)
    request = dict(query=query, language=language, current_filters=case.prior or {},
                   use_ai=False, use_saved_preferences=False)
    response = client.post(RECOMMEND, json=request)
    body = response.json() if response.status_code == 200 else {}
    tool = body.get('tool_result', {})
    expected_ids = sorted(key for key, row in directory.items() if matches(row, case.expected))
    items = tool.get('items', [])
    ids = [row.get('id') for row in items]
    # Verify every displayed record against the directory, including availability
    # and price. The endpoint caps the displayed cards at six, but counts all matches.
    records_ok = all(key in directory and all(row.get(k) == v for k, v in directory[key].items())
                     for key, row in zip(ids, items))
    valid_results = (tool.get('count') == len(expected_ids)
                     and len(set(ids)) == len(ids) == min(len(expected_ids), 6)
                     and set(ids).issubset(expected_ids) and records_ok)
    options = tool.get('relaxations', [])
    valid_options = (not options if expected_ids else bool(options) and
                     all(valid_relaxation(option, case.expected, directory) for option in options))
    checks = {
        'offline_response': (response.status_code == 200 and body.get('ai_used') is False
                             and tool.get('tool') == 'facilities' and not tool.get('used_preferences')),
        'filters_exact': tool.get('facility_filters') == case.expected,
        'results_valid': valid_results,
        'response_language': body.get('response_language') == language,
        'relaxations_valid': valid_options if not expected_ids else None,
    }
    checks['recommendation_pass'] = all(value is not False for value in checks.values()) and valid_options
    previews = service_previews(tool, case.expected, directory) if score_previews else None
    checks['all_previews_valid'] = previews['all_valid'] if previews else None
    # Follow-ups supply explicit current_filters to /recommend. They have no
    # equivalent in a fresh chat, so only first turns are scored for routing.
    route, chat_status = None, None
    if case.prior is None:
        chat = client.post(CHAT, json=dict(question=query, language=language, use_ai=False))
        chat_status = chat.status_code
        route = chat.json().get('intent') if chat_status == 200 else None
        checks['routed_to_facilities'] = route == 'facilities'
    else:
        checks['routed_to_facilities'] = None
    return {
        'id': f'{case.code}-{language}', 'group': case.group, 'language': language,
        'request': request, 'expected_filters': case.expected, 'expected_ids': expected_ids,
        'http_status': response.status_code, 'applied_filters': tool.get('facility_filters'),
        'count': tool.get('count'), 'ids': ids, 'relaxations': options, 'previews': previews,
        'response_language': body.get('response_language'), 'chat_status': chat_status,
        'chat_intent': route, 'checks': checks,
    }


def summarize(rows):
    result = {'cases': len(rows)}
    for name in rows[0]['checks']:
        flags = [row['checks'][name] for row in rows if row['checks'][name] is not None]
        result[name] = {'passed': sum(flags), 'tested': len(flags)}
    previews = [r['previews'] for r in rows if r['previews'] is not None]
    result['preview_counts'] = {'passed': sum(p['correct'] for p in previews),
                                'tested': len(SERVICES) * len(previews)}
    return result


def run(project: Path) -> dict:
    source = project / 'data/mock/facilities.jsonl'
    facilities = [json.loads(line) for line in source.read_text(encoding='utf-8-sig').splitlines() if line.strip()]
    directory = {row['id']: row for row in facilities}
    if not directory or len(directory) != len(facilities) or not all(r['demo'] for r in facilities):
        raise ValueError('Expected a nonempty directory of uniquely identified demo facilities')
    score_previews = (project / 'backend/service_fit.py').is_file()

    sys.dont_write_bytecode = True
    sys.path.insert(0, str(project))
    with tempfile.TemporaryDirectory(prefix='carebridge-service-') as tmp:
        database = Path(tmp) / 'evaluation.sqlite'
        env = dict(DATABASE_URL='sqlite:///' + database.as_posix(), DEMO_SEED='false',
                   SESSION_SECRET=secrets.token_hex(32), EMBEDDING_SEARCH='false', LLM_API_KEY='',
                   GOOGLE_CLIENT_ID='', RESEND_API_KEY='')
        with patch.dict(os.environ, env), patch('dotenv.load_dotenv', return_value=False):
            from fastapi.testclient import TestClient
            from backend import app as core

            try:
                if core.ROOT.resolve() != project or core.DATABASE_URL != env['DATABASE_URL']:
                    raise RuntimeError('Unexpected checkout or database. Run in a fresh Python process.')
                core.log.setLevel(logging.WARNING)
                with TestClient(core.app) as client:
                    rows = [evaluate(client, case, lang, directory, score_previews)
                            for case in SCENARIOS for lang in LANGUAGES]
            finally:
                core.engine.dispose()

    inputs = ['backend/app.py', 'backend/assistant.py', 'backend/care_service_agent.py',
              'backend/facility_directory.py', 'backend/patient_status.py', 'data/mock/facilities.jsonl']
    if score_previews:
        inputs.append('backend/service_fit.py')
    cases = json.dumps([asdict(case) for case in SCENARIOS], sort_keys=True).encode()
    return {
        'scope': 'Authored parallel scenarios on fictional records. No real users, LLM or saved preferences.',
        'method': {
            'recommendation': RECOMMEND,
            'followups': 'Prior filters supplied explicitly. No persistent thread or saved preference test.',
            'routing': f'{CHAT} for positive first turns only. No browser or negative routing cases.',
            'results': 'Check count, unique eligible IDs and every displayed directory field. Order is not scored.',
            'relaxations': 'On expected empty results require a productive, single-filter change with a true count for every suggestion.',
            'recommendation_pass': 'Offline response, exact filters, valid results, response language and valid or absent relaxations. Routing is separate.',
            'previews': 'When service_fit.py is present, independently count five service types while keeping all other expected constraints. Separate from recommendation_pass.',
            'language': 'Check response_language metadata. No human fluency or usefulness rating.',
        },
        'directory_size': len(directory),
        'scenario_count': len(SCENARIOS),
        'scenarios_sha256': hashlib.sha256(cases).hexdigest(),
        'inputs_sha256_lf': {p: hashlib.sha256((project / p).read_text(encoding='utf-8').encode()).hexdigest()
                             for p in inputs},
        'overall': summarize(rows),
        'by_group': {g: summarize([r for r in rows if r['group'] == g]) for g in sorted({r['group'] for r in rows})},
        'by_language': {lang: summarize([r for r in rows if r['language'] == lang]) for lang in LANGUAGES},
        'results': rows,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--project', type=Path, default=Path(__file__).resolve().parents[1],
                        help='Checkout to test, defaulting to the project containing this script')
    parser.add_argument('--output', type=Path, required=True, help='Destination JSON file')
    args = parser.parse_args()
    if args.output.suffix.lower() != '.json':
        parser.error('--output must be a JSON path')
    output = run(args.project.resolve())
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(output, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    print(json.dumps(output['overall'], indent=2))


if __name__ == '__main__':
    main()
