"""Care needs navigator (proposal Objective 2): at least 2 suitable guides and
2 services for each choice, each with its reason, checked across 10 scenarios,
and the same choice always giving the same answer."""
import json
import os
import random
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend import navigator

ROOT = Path(__file__).resolve().parents[2]

# A fixed set of verified listings covering every service type and every way a
# provider can state the stages it accepts ('' means it does not say).
LISTINGS = [
    {'id': 1, 'name': 'A Memory Clinic', 'type': 'Clinic', 'stage': ''},
    {'id': 2, 'name': 'B Community Centre', 'type': 'Community Support', 'stage': 'All stages'},
    {'id': 3, 'name': 'C Day Centre', 'type': 'Day Care', 'stage': 'Mild'},
    {'id': 4, 'name': 'D Home Care', 'type': 'Home Care', 'stage': 'Moderate'},
    {'id': 5, 'name': 'E Respite House', 'type': 'Respite Care', 'stage': 'All stages'},
    {'id': 6, 'name': 'F Residence', 'type': 'Residential Care', 'stage': 'Severe'},
    {'id': 7, 'name': 'G Geriatric Clinic', 'type': 'Clinic', 'stage': 'All stages'},
]
SUPPORT_GUIDE = {'id': 900, 'title': 'Looking after yourself', 'topic': 'Support', 'body': 'Rest and support.', 'demo': False}

UNPUBLISHED = navigator.UNPUBLISHED_STAGE_NOTE
EVERY_STAGE = navigator.ALL_STAGES_SERVICE_NOTE

# stage, need, guide categories in order, services in order, listings left over,
# and the reasons expected for the first service.
SCENARIOS = [
    ('Mild', 'General support', ['communication', 'repetition', 'agitation'],
     ['B Community Centre', 'A Memory Clinic', 'G Geriatric Clinic'], 1,
     ['Usually offers advice, caregiver talks and support groups for families.', EVERY_STAGE]),
    ('Moderate', 'Daily care', ['bathing', 'sleep', 'eating'],
     ['D Home Care', 'E Respite House', 'A Memory Clinic'], 1,
     ['Sends trained carers to help with bathing, meals and routines at home.', 'Accepts the moderate stage.']),
    ('Severe', 'Daily care', ['bathing', 'eating', 'toileting'],
     ['F Residence', 'E Respite House', 'A Memory Clinic'], 1,
     ['Gives help with daily care around the clock.', 'Accepts the severe stage.']),
    ('Mild', 'Safety at home', ['safety', 'wandering', 'bathing'],
     ['B Community Centre', 'C Day Centre', 'A Memory Clinic'], 1,
     ['Can advise on home safety and what to do if the person gets lost.', EVERY_STAGE]),
    ('Moderate', 'Safety at home', ['wandering', 'bathing', 'safety'],
     ['D Home Care', 'B Community Centre', 'A Memory Clinic'], 1,
     ['Trained carers can spot and reduce risks at home.', 'Accepts the moderate stage.']),
    ('Severe', 'Caregiver wellbeing', ['Support', 'sleep', 'agitation'],
     ['E Respite House', 'B Community Centre'], 0,
     ['Looks after the person for a short stay so you can rest.', EVERY_STAGE]),
    ('Mild', 'Finding services', ['hospital', 'communication', 'hospital'],
     ['A Memory Clinic', 'G Geriatric Clinic', 'B Community Centre'], 2,
     ['A memory or geriatric clinic is a good first contact for assessment and referrals.', UNPUBLISHED]),
    ('Severe', 'General support', ['communication', 'repetition', 'agitation'],
     ['B Community Centre', 'A Memory Clinic', 'G Geriatric Clinic'], 0,
     ['Usually offers advice, caregiver talks and support groups for families.', EVERY_STAGE]),
    ('Moderate', 'Caregiver wellbeing', ['sleep', 'agitation', 'repetition'],
     ['E Respite House', 'B Community Centre', 'D Home Care'], 0,
     ['Looks after the person for a short stay so you can rest.', EVERY_STAGE]),
    ('Severe', 'Finding services', ['communication', 'hospital', 'communication'],
     ['A Memory Clinic', 'G Geriatric Clinic', 'B Community Centre'], 2,
     ['A memory or geriatric clinic is a good first contact for assessment and referrals.', UNPUBLISHED]),
]


def care_methods():
    methods = {}
    with (ROOT / 'data/mock/tutorials.jsonl').open(encoding='utf-8-sig') as f:
        for line in f:
            if line.strip():
                row = json.loads(line)
                methods.setdefault(row['method_id'], {'id': row['method_id'], 'title': row['title'],
                                                      'category': row['category'], 'care_steps': row['care_steps']})
    return list(methods.values())


def visible(stage):
    """What the endpoint passes in: listings for this stage, or that do not say."""
    return [dict(item) for item in LISTINGS if item['stage'] in (stage, 'All stages', '')]


def suggest(stage, need, docs=None, listings=None, methods=None):
    docs = [SUPPORT_GUIDE] if docs is None and need == 'Caregiver wellbeing' and stage == 'Severe' else (docs or [])
    return navigator.recommend(stage, need, visible(stage) if listings is None else listings,
                               care_methods() if methods is None else methods, docs)


@pytest.mark.parametrize('stage,need,categories,services,left,first_reasons', SCENARIOS,
                         ids=[f'{i + 1:02d}-{s[0]}-{s[1]}' for i, s in enumerate(SCENARIOS)])
def test_scenario_gives_expected_suggestions_with_reasons(stage, need, categories, services, left, first_reasons):
    result = suggest(stage, need)
    assert result['stage'] == stage and result['need'] == need
    assert [g['topic'].lower() if g['kind'] == 'method' else g['topic'] for g in result['guides']] == categories
    assert [r['name'] for r in result['resources']] == services
    assert result['more_resources'] == left
    assert result['resources'][0]['reasons'] == first_reasons

    # At least 2 of each, and every suggestion says why, using only the rule tables.
    assert len(result['guides']) >= 2 and len(result['resources']) >= 2
    for guide in result['guides']:
        assert len(guide['reasons']) == 2
        if guide['kind'] == 'method':
            category = guide['topic'].lower()
            assert guide['reasons'][0] == navigator.GUIDE_REASON_FOR_NEED.get((need, category), navigator.CATEGORY_REASONS[category])
            expected_note = navigator.STAGE_GUIDE_NOTE[stage] if category in navigator.STAGE_COMMON[stage] else navigator.ANY_STAGE_GUIDE_NOTE
            assert guide['reasons'][1] == expected_note
        else:
            assert guide['reasons'] == [navigator.CAREGIVER_GUIDE_REASON, navigator.ANY_STAGE_GUIDE_NOTE]
    why = dict(navigator.SERVICE_RULES[need])
    for service in result['resources']:
        assert service['reasons'][0] == why[service['type']]
        assert service['reasons'][1] == navigator.service_stage_note(service['stage'], stage)
        assert service['stage'] in (stage, 'All stages', '')


@pytest.mark.parametrize('stage,need', [(s[0], s[1]) for s in SCENARIOS])
def test_same_choice_always_gives_the_same_answer(stage, need):
    expected = suggest(stage, need)
    shuffler = random.Random(f'{stage}-{need}')
    for _ in range(20):
        listings, methods = visible(stage), care_methods()
        shuffler.shuffle(listings)
        shuffler.shuffle(methods)
        assert suggest(stage, need, listings=listings, methods=methods) == expected


def test_never_more_than_three_of_each_and_no_unrelated_service_types():
    for stage in navigator.STAGES:
        for need in navigator.NEEDS:
            result = suggest(stage, need)
            assert len(result['guides']) <= navigator.MAX_GUIDES and len(result['resources']) <= navigator.MAX_SERVICES
            allowed = {kind for kind, _ in navigator.SERVICE_RULES[need]}
            assert all(r['type'] in allowed for r in result['resources'])


@pytest.fixture(scope='module')
def client(tmp_path_factory):
    test_dir = tmp_path_factory.mktemp('carebridge_navigator')
    os.environ['DATABASE_URL'] = 'sqlite:///' + str(test_dir / 'test.db')
    os.environ['SESSION_SECRET'] = 'automated-test-secret-only'
    os.environ['EMBEDDING_SEARCH'] = 'false'
    from backend.app import app
    with TestClient(app) as c:
        yield c


def test_every_choice_on_the_api_gives_reasons_and_only_verified_services(client):
    for stage in navigator.STAGES:
        for need in navigator.NEEDS:
            response = client.get('/api/navigation', params={'stage': stage, 'need': need})
            assert response.status_code == 200
            body = response.json()
            assert 'not a clinical' in body['notice'].lower()
            assert len(body['guides']) >= 2 and len(body['resources']) >= 2, (stage, need)
            assert all(item['reasons'] for item in body['guides'] + body['resources'])
            assert all(r['verified'] is True and r['demo'] is False for r in body['resources'])
            assert client.get('/api/navigation', params={'stage': stage, 'need': need}).json() == body
    assert client.get('/api/navigation', params={'stage': 'Early'}).status_code == 422
    assert client.get('/api/navigation', params={'need': 'Anything'}).status_code == 422
