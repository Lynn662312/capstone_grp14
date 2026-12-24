from datetime import timedelta
import json

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# The server dates care logs in Malaysia time, so the tests must too.
from backend.care_schedule import today_local

@pytest.fixture
def status_client(tmp_path, monkeypatch):
    database_url = f'sqlite:///{(tmp_path / "patient_status.db").as_posix()}'
    monkeypatch.setenv('DATABASE_URL', database_url)
    monkeypatch.setenv('SESSION_SECRET', 'patient-status-local-test-secret-key')
    monkeypatch.setenv('LLM_API_KEY', '')
    monkeypatch.setenv('EMBEDDING_SEARCH', 'false')
    monkeypatch.setenv('HIBP_ENABLED', 'false')
    import backend.app as module

    monkeypatch.setattr(module, 'SESSION_SECRET', 'patient-status-local-test-secret-key')
    engine = create_engine(database_url, connect_args={'check_same_thread': False})
    module.Base.metadata.create_all(engine)
    sessions = sessionmaker(bind=engine)

    def test_session():
        with sessions() as session:
            yield session

    monkeypatch.setitem(module.app.dependency_overrides, module.db_session, test_session)
    client = TestClient(module.app)
    try:
        yield client, module
    finally:
        client.close()
        engine.dispose()


def register(client, name):
    response = client.post('/api/auth/register', json={
        'email': f'{name.lower()}@status.example', 'name': name, 'password': 'StatusTestPassphrase123!',
    })
    assert response.status_code == 200, response.text
    return {'Authorization': f'Bearer {response.json()["token"]}'}


def create_circle(client, headers, recipient):
    response = client.post('/api/circles', headers=headers, json={
        'name': f'{recipient} Care', 'recipient_name': recipient, 'stage': 'Moderate',
    })
    assert response.status_code == 200, response.text
    return response.json()['id']


def create_log(client, headers, circle_id, days_ago=0, **fields):
    observed_at = (today_local() - timedelta(days=days_ago)).isoformat()
    response = client.post(f'/api/circles/{circle_id}/logs', headers=headers, json={
        'date': observed_at, **fields,
    })
    assert response.status_code == 200, response.text
    return next(log for log in response.json()['logs'] if log['date'] == observed_at)


def ask(client, headers, question, **options):
    return client.post('/api/patient-status/ask', headers=headers, json={
        'question': question, **options,
    })


def test_medication_query_uses_recent_fields_and_source_dates(status_client):
    client, _ = status_client
    owner = register(client, 'Owner')
    circle = create_circle(client, owner, 'Aida')
    recent = create_log(client, owner, circle, days_ago=1,
                        medications='Sample medication M-01 recorded after breakfast.',
                        incidents='Unrelated incident marker.',
                        notes='Unrelated private note marker.')
    earlier = create_log(client, owner, circle, days_ago=10,
                         medications='Sample medication M-02 recorded at lunch.')
    reply = ask(client, owner, 'What medicines has the patient taken recently?').json()

    assert reply['intent'] == 'medications'
    assert reply['response_language'] == 'en'
    assert reply['ai_used'] is False
    assert 'M-01' in reply['answer']
    assert 'M-02' not in reply['answer']
    assert 'Unrelated' not in str(reply)
    assert [(source['id'], source['date']) for source in reply['sources']] == [
        (recent['id'], recent['date']),
    ]

    extended = ask(client, owner, 'What medication was taken in the past 14 days?').json()
    assert extended['intent'] == 'medications'
    assert {source['id'] for source in extended['sources']} == {recent['id'], earlier['id']}


def test_incident_intent_detects_malay_and_returns_natural_language(status_client):
    client, _ = status_client
    owner = register(client, 'Owner')
    circle = create_circle(client, owner, 'Aida')
    event = create_log(client, owner, circle, days_ago=1,
                       medications='Sample medication M-03.',
                       incidents='Rekod contoh: lebih keliru pada waktu petang.')

    response = ask(client, owner, 'Apakah kejadian atau gejala pesakit baru-baru ini?')
    assert response.status_code == 200, response.text
    reply = response.json()
    assert reply['intent'] == 'incidents'
    assert reply['response_language'] == 'ms'
    assert 'lebih keliru' in reply['answer']
    assert 'M-03' not in str(reply)
    assert reply['sources'][0]['date'] == event['date']

    followup = ask(client, owner, '说中文lah', history=[
        {'role': 'user', 'content': 'Apakah kejadian atau gejala pesakit baru-baru ini?'},
        {'role': 'assistant', 'content': reply['answer']},
    ])
    assert followup.status_code == 200, followup.text
    assert followup.json()['intent'] == 'incidents'
    assert followup.json()['response_language'] == 'zh'
    assert followup.json()['sources'][0]['date'] == event['date']


def test_requested_language_translates_only_authorized_relevant_fields(status_client, monkeypatch):
    client, module = status_client
    owner = register(client, 'Owner')
    circle = create_circle(client, owner, 'Aida')
    entry = create_log(client, owner, circle, days_ago=1,
                       medications='Sample medicine M-04 was recorded after the evening meal.',
                       notes='Private note marker irrelevant to this query.')
    other = register(client, 'Other')
    other_circle = create_circle(client, other, 'Ming')
    create_log(client, other, other_circle, medications='Another household marker M-05.')
    monkeypatch.setenv('LLM_API_KEY', 'test-key-not-real')
    calls = []

    async def respond(messages, **kwargs):
        calls.append(json.dumps(messages, ensure_ascii=False))
        return f'{entry["date"]} 的护理记录提到，样例药品 M-04 在晚餐后使用。'

    monkeypatch.setattr(module, 'request_llm', respond)
    response = ask(client, owner, 'What medication did the patient take recently? Answer in Chinese.',
                   response_language='en', use_llm=True)
    assert response.status_code == 200, response.text
    reply = response.json()
    assert reply['intent'] == 'medications'
    assert reply['response_language'] == 'zh'
    assert reply['ai_used'] is True
    assert '晚餐后使用' in reply['answer']
    outgoing = '\n'.join(calls)
    assert 'M-04' in outgoing
    assert 'Private note marker' not in outgoing
    assert 'M-05' not in outgoing

    denied = ask(client, other, 'What medications were used recently?', circle_id=circle, use_llm=True)
    assert denied.status_code == 403
    assert '\n'.join(calls) == outgoing
    assert ask(client, {}, '最近吃了什么药？').status_code == 401


def test_old_log_edit_preserves_new_fields(status_client):
    client, _ = status_client
    owner = register(client, 'Owner')
    circle = create_circle(client, owner, 'Aida')
    entry = create_log(client, owner, circle, medications='Sample medicine M-06.',
                       incidents='Sample observed event E-06.')
    edit = client.patch(f'/api/care-logs/{entry["id"]}', headers=owner, json={
        'date': entry['date'], 'mood': 'Calm', 'notes': 'Updated note from old client.',
    })
    assert edit.status_code == 200, edit.text
    logs = client.get('/api/circles', headers=owner).json()[0]['logs']
    assert logs[0]['medications'] == 'Sample medicine M-06.'
    assert logs[0]['incidents'] == 'Sample observed event E-06.'


def test_startup_preserves_logs_from_before_medication_and_incident_fields(status_client, tmp_path, monkeypatch):
    _, module = status_client
    legacy_url = f'sqlite:///{(tmp_path / "legacy.db").as_posix()}'
    engine = create_engine(legacy_url)
    try:
        with engine.begin() as connection:
            connection.exec_driver_sql('''
                CREATE TABLE care_logs (
                    id INTEGER PRIMARY KEY, circle_id INTEGER NOT NULL, created_by INTEGER NOT NULL,
                    date VARCHAR(16) NOT NULL, mood VARCHAR(40) NOT NULL, meals TEXT NOT NULL,
                    vitals TEXT NOT NULL, behaviors TEXT NOT NULL, activities TEXT NOT NULL,
                    notes TEXT NOT NULL, created_at DATETIME NOT NULL
                )
            ''')
            connection.exec_driver_sql('''
                INSERT INTO care_logs (id, circle_id, created_by, date, mood, meals, vitals, behaviors,
                    activities, notes, created_at)
                VALUES (1, 1, 1, '2026-01-05', '', '', '', '', '', 'Legacy note', '2026-01-05 12:00:00')
            ''')
        monkeypatch.setattr(module, 'engine', engine)
        monkeypatch.setattr(module, 'DEMO_SEED', False)
        module.seed_demo()
        module.seed_demo()
        with sessionmaker(bind=engine)() as session:
            log = session.get(module.CareLog, 1)
            assert log.notes == 'Legacy note'
            assert log.medications == ''
            assert log.incidents == ''
    finally:
        engine.dispose()


def test_multiple_circles_require_unique_patient(status_client):
    client, _ = status_client
    owner = register(client, 'Owner')
    first = create_circle(client, owner, 'Aida')
    second = create_circle(client, owner, 'Ming')
    create_log(client, owner, first, medications='Sample medicine M-07.')
    create_log(client, owner, second, medications='Sample medicine M-08.')

    unspecified = ask(client, owner, '最近吃了什么药？')
    assert unspecified.status_code == 422
    assert 'M-07' not in unspecified.text and 'M-08' not in unspecified.text
    selected = ask(client, owner, '最近吃了什么药？', circle_id=first)
    assert selected.status_code == 200, selected.text
    assert 'M-07' in selected.json()['answer']
    assert 'M-08' not in selected.text

    named = client.post('/api/knowledge/ask', headers=owner, json={
        'question': 'Aida 最近吃了什么药？', 'auto_personalize': True,
    })
    assert named.status_code == 200, named.text
    assert 'M-07' in named.json()['answer']
    assert 'M-08' not in named.text


def test_knowledge_assistant_routes_record_questions_without_tutorial_search(status_client, monkeypatch):
    client, _ = status_client
    import backend.embedding as embedding

    owner = register(client, 'Owner')
    circle = create_circle(client, owner, 'Aida')
    event = create_log(client, owner, circle, medications='Sample medicine M-09.')
    monkeypatch.setenv('EMBEDDING_SEARCH', 'true')
    monkeypatch.setattr(embedding, 'search', lambda *args: pytest.fail('record lookup must not search tutorials'))

    response = client.post('/api/knowledge/ask', headers=owner, json={
        'question': '最近吃了什么药？', 'auto_personalize': True, 'use_llm': False,
    })
    assert response.status_code == 200, response.text
    reply = response.json()
    assert reply['mode'] == 'agent_tool'
    assert 'M-09' in reply['answer']
    assert reply['tool_result']['intent'] == 'medications'
    assert reply['tool_result']['sources'][0]['id'] == event['id']


def test_knowledge_assistant_facility_filters_match_map_directory(status_client):
    client, _ = status_client
    response = client.post('/api/knowledge/ask', json={
        'question': 'Find day care in Kuala Lumpur under RM 3000 per month.',
    })
    assert response.status_code == 200, response.text
    result = response.json()['tool_result']
    assert result['tool'] == 'facilities'
    filters = result['facility_filters']
    assert filters['city'].lower() == 'kuala lumpur'
    assert filters['service'] == 'day_care'
    assert filters['max_budget'] == 3000

    map_results = client.get('/api/facilities-map', params=filters).json()
    assert result['count'] == len(map_results) > 0
    assert result['items'] == map_results[:6]


def test_patient_status_answer_is_removed_from_subsequent_external_model_context(status_client, monkeypatch):
    client, module = status_client
    owner = register(client, 'Owner')
    circle = create_circle(client, owner, 'Aida')
    create_log(client, owner, circle, medications='Sample medication M-10; private marker.')

    latest_question = 'Which medicines were given recently?'
    local = client.post('/api/knowledge/ask', headers=owner, json={'question': latest_question}).json()
    assert local['tool_result']['tool'] == 'patient_status'
    assert 'M-10' in local['answer']
    monkeypatch.setenv('LLM_API_KEY', 'test-key-not-real')
    requests = []

    async def respond(messages, **kwargs):
        requests.append(messages)
        if len(requests) == 1:
            return json.dumps({'tool': 'none', 'needs_retrieval': False,
                               'search_query': '', 'response_language': 'en'})
        return 'CareBridge helps families organize caregiving.'

    monkeypatch.setattr(module, 'request_llm', respond)
    response = client.post('/api/knowledge/ask', headers=owner, json={
        'question': 'Hello, what can CareBridge do?', 'use_llm': True,
        'history': [
            {'role': 'user', 'content': latest_question},
            {'role': 'assistant', 'content': local['answer'], 'tool_name': 'patient_status',
             'tool_circle_id': circle},
        ],
    })
    assert response.status_code == 200, response.text
    assert response.json()['mode'] == 'chat_llm'
    routing_input = json.loads(requests[0][1]['content'])
    assert routing_input['recent_conversation'][-1]['tool_name'] == 'patient_status'
    assert 'M-10' not in json.dumps(requests, ensure_ascii=False)
