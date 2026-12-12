"""Public chat's service cards use the same listings as the directory."""
import pytest

from backend.tests.test_patient_status import status_client


def ask(client, question, **options):
    response = client.post('/api/knowledge/ask', json={'question': question, **options})
    assert response.status_code == 200, response.text
    body = response.json()
    assert body['mode'] == 'agent_tool'
    assert body['tool_result']['tool'] == 'facilities'
    return body['tool_result']


@pytest.mark.parametrize('question', [
    'Where near KL can Dad spend the day while I work?',
    '我上班时爸爸白天在吉隆坡哪里有人照看？',
    'Di mana di KL ayah boleh dijaga pada waktu siang semasa saya bekerja?',
])
def test_situation_reaches_public_widget_without_a_model(status_client, question):
    client, _ = status_client
    tool = ask(client, question)
    assert tool['facility_filters'] == {'city': 'kuala lumpur', 'service': 'day_care'}
    assert tool['service_rationale']
    assert [row['id'] for row in tool['items']] == ['MY-MOCK-001']
    assert tool['items'][0]['availability'] == 'waitlist'
    assert tool['match_reasons']['MY-MOCK-001']
    assert tool['count'] == 1


def test_only_explicit_action_changes_the_limit(status_client, monkeypatch):
    client, app = status_client

    async def unexpected(*args, **kwargs):
        pytest.fail('A direct filter action must stay local')

    monkeypatch.setattr(app, 'request_llm', unexpected)
    prior = {'city': 'kuala lumpur', 'service': 'day_care'}
    first = ask(client, '预算改成900令吉。', service_filters=prior)
    assert not first['items'] and first['count'] == 0
    assert first['facility_filters'] == {**prior, 'max_budget': 900}
    change = next(r for r in first['relaxations'] if r['facility_filters'].get('max_budget') == 1100)
    # A UI label is presentation, never another search instruction.
    updated = ask(client, 'Change to home care in Ipoh', apply_service_filters=True,
                  service_filters=change['facility_filters'], use_llm=True)
    assert updated['facility_filters'] == {**prior, 'max_budget': 1100}
    assert updated['count'] == change['count'] == 1
    assert updated['items'][0]['monthly_cost_myr'] == 1050
    assert first['facility_filters']['max_budget'] == 900


def test_picker_counts_keep_other_limits_and_include_zeroes(status_client):
    client, _ = status_client
    start = ask(client, 'Help me choose care', apply_service_filters=True, service_filters={})
    assert len(start['service_options']) == 5
    assert sum(x['count'] for x in start['service_options']) == 50
    assert 'George Town' in start['locations']
    conditions = dict(city='george town', max_budget=1100, transport=True, availability='available')
    tool = ask(client, 'Apply', apply_service_filters=True, service_filters={**conditions, 'service': 'day_care'})
    assert [row['id'] for row in tool['items']] == ['MY-MOCK-016']
    for entry in tool['service_options']:
        rows = client.get('/api/facilities-map', params={**conditions, 'service': entry['service']}).json()
        assert entry['count'] == len(rows)
    assert any(entry['count'] == 0 for entry in tool['service_options'])


def test_old_filters_do_not_override_new_requests_or_block_guides(status_client):
    client, _ = status_client
    previous = {'service': 'home_care', 'city': 'ipoh', 'max_budget': 3000, 'transport': True}
    tool = ask(client, 'Find day care in Kuala Lumpur.', service_filters=previous)
    assert tool['facility_filters'] == {'city': 'kuala lumpur', 'service': 'day_care'}
    guide = client.post('/api/knowledge/ask', json={
        'question': 'How can I improve home safety?', 'service_filters': previous,
    })
    assert guide.status_code == 200
    assert (guide.json().get('tool_result') or {}).get('tool') != 'facilities'
    for invalid in [{'min_rating': 6}, {'max_budget': -1}, {'language': 'xx'}, None]:
        rejected = client.post('/api/knowledge/ask', json={
            'question': 'Apply', 'apply_service_filters': True, 'service_filters': invalid,
        })
        assert rejected.status_code == 422


def test_general_request_opens_a_picker_without_claiming_a_best_match(status_client):
    client, _ = status_client
    result = client.post('/api/knowledge/ask', json={'question': '推荐适合我爸爸的照护服务'}).json()
    tool = result['tool_result']
    assert tool['facility_filters'] == {}
    assert len(tool['service_options']) == 5
    assert '选择' in result['answer']
    assert '(Demo)' not in result['answer']


def test_widget_uses_optional_extraction_but_does_not_generate_duplicate_listings(status_client, monkeypatch):
    client, app = status_client
    calls = []

    async def provider(messages):
        calls.append(messages)
        return '{"filters":{"max_budget":4000,"city":"ipoh"},"clear_filters":["service"]}'

    monkeypatch.setattr(app, 'request_llm', provider)
    tool = ask(client, 'Find day care in KL under RM 2000 per month', use_llm=True)
    assert len(calls) == 1
    assert tool['facility_filters'] == {'city': 'kuala lumpur', 'service': 'day_care', 'max_budget': 2000}
    assert [x['id'] for x in tool['items']] == ['MY-MOCK-001']


def test_malay_situation_overrides_english_interface_and_accepts_explicit_switch(status_client):
    client, _ = status_client
    reply = client.post('/api/knowledge/ask', json={
        'question': 'Di mana di KL ayah boleh dijaga pada waktu siang semasa saya bekerja?',
        'response_language': 'en',
    }).json()
    assert reply['response_language'] == 'ms'
    assert reply['tool_result']['service_options'][0]['label'] == 'Jagaan harian'
    switch = client.post('/api/knowledge/ask', json={
        'question': 'Use English', 'response_language': 'ms',
        'service_filters': reply['tool_result']['facility_filters'],
    }).json()
    assert switch['response_language'] == 'en'
    assert switch['tool_result']['facility_filters'] == reply['tool_result']['facility_filters']
