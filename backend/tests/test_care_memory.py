from datetime import datetime, timedelta

from fastapi import FastAPI
from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from backend import care_memory


MEMORY_URL = '/api/assistant/memory'
DRAFTS = f'{MEMORY_URL}/preferences/drafts'


@pytest.fixture
def setup_memory_api(tmp_path, monkeypatch):
    database_url = f'sqlite:///{(tmp_path / "memory.db").as_posix()}'
    monkeypatch.setenv('DATABASE_URL', database_url)
    monkeypatch.setenv('SESSION_SECRET', 'assistant-memory-local-test-secret')
    import backend.app as module

    monkeypatch.setattr(module, 'SESSION_SECRET', 'assistant-memory-local-test-secret')
    app = FastAPI()
    care_memory.register_memory(app, module.Base, module.db_session, module.current_user, module.agent_member)
    engine = create_engine(database_url, connect_args={'check_same_thread': False})
    module.Base.metadata.create_all(engine)
    sessions = sessionmaker(bind=engine)

    def database():
        with sessions() as session:
            yield session

    app.dependency_overrides[module.db_session] = database
    with sessions() as db:
        owner = module.User(email='owner@example.test', name='Owner', password_hash='unused')
        member = module.User(email='member@example.test', name='Member', password_hash='unused')
        admin = module.User(email='admin@example.test', name='Administrator', password_hash='unused', role='admin')
        db.add_all([owner, member, admin])
        db.flush()
        circle = module.Circle(name='Demo circle', recipient_name='Demo recipient', created_by=owner.id)
        db.add(circle)
        db.flush()
        db.add_all([
            module.Membership(circle_id=circle.id, user_id=owner.id, role='owner'),
            module.Membership(circle_id=circle.id, user_id=member.id, role='member'),
        ])
        ids = {'owner': owner.id, 'member': member.id, 'admin': admin.id, 'circle': circle.id}
        headers = {u.name: {'Authorization': 'Bearer ' + module.token_for(u)} for u in (owner, member, admin)}
        db.commit()
    try:
        with TestClient(app) as client:
            yield client, sessions, ids, headers
    finally:
        engine.dispose()


def test_thread_memory_is_bounded_private_and_isolated(setup_memory_api):
    client, sessions, ids, headers = setup_memory_api
    user_id, circle = ids['owner'], ids['circle']
    with sessions() as db:
        for index in range(4):
            care_memory.append_turn(db, user_id, 't1', circle, f'Question {index}', f'Answer {index}')
        care_memory.append_turn(db, user_id, 't1', circle, 'Private question', 'Private answer', private_result=True)
        care_memory.append_turn(db, user_id, 't2', circle, 'Other thread', 'Thread two answer')
        care_memory.append_turn(db, user_id, 't1', None, 'General message', 'General answer')
        care_memory.set_summary(db, user_id, circle, 'Recent topic: locating nearby care services.')
        stored = db.execute(select(care_memory.thread_turns.c.question, care_memory.thread_turns.c.answer)).all()
        assert 'Private question' not in str(stored) and 'Private answer' not in str(stored)

    response = client.get(MEMORY_URL, params={'thread_id': 't1', 'circle_id': circle}, headers=headers['Owner'])
    assert response.status_code == 200, response.text
    result = response.json()
    assert [turn['content'] for turn in result['recent']] == [
        'Question 2', 'Answer 2', 'Question 3', 'Answer 3', care_memory.PRIVATE_QUESTION, care_memory.PRIVATE_ANSWER,
    ]
    assert result['summary'].startswith('Recent topic')
    second = client.get(MEMORY_URL, params={'thread_id': 't2', 'circle_id': circle}, headers=headers['Owner']).json()
    assert second['recent'][0]['content'] == 'Other thread'
    assert second['summary'] == result['summary']
    general = client.get(MEMORY_URL, params={'thread_id': 't1'}, headers=headers['Owner']).json()
    assert general['recent'][0]['content'] == 'General message'
    assert general['summary'] == ''
    other = client.get(MEMORY_URL, params={'thread_id': 't1', 'circle_id': circle}, headers=headers['Member']).json()
    assert other == {'recent': [], 'summary': '', 'preferences': {}}
    assert client.get(MEMORY_URL, params={'circle_id': circle}, headers=headers['Administrator']).status_code == 403
    assert client.get(MEMORY_URL).status_code == 401


def test_thread_and_summary_clear_do_not_delete_other_tiers(setup_memory_api):
    client, sessions, ids, headers = setup_memory_api
    owner, circle = headers['Owner'], ids['circle']
    with sessions() as db:
        for thread in ('t1', 't2'):
            care_memory.append_turn(db, ids['owner'], thread, circle, 'Facility question', 'Facility answer')
        care_memory.set_summary(db, ids['owner'], circle, 'Shared summary in this scope')
        draft = care_memory.prepare_preference(db, ids['owner'], 'city', '吉隆坡')
    assert client.post(f'{DRAFTS}/{draft["id"]}/confirm', headers=owner).status_code == 200
    circle_param = {'circle_id': circle}
    assert client.delete(f'{MEMORY_URL}/thread/t1', params=circle_param, headers=owner).json() == {'deleted': True}
    cleared = client.get(MEMORY_URL, params={'thread_id': 't1', **circle_param}, headers=owner).json()
    assert cleared['recent'] == []
    assert cleared['summary'] and cleared['preferences'] == {'city': 'Kuala Lumpur'}
    assert client.delete(f'{MEMORY_URL}/summary', params=circle_param, headers=owner).json() == {'deleted': True}
    untouched = client.get(MEMORY_URL, params={'thread_id': 't2', **circle_param}, headers=owner).json()
    assert untouched['summary'] == ''
    assert untouched['recent'][0]['content'] == 'Facility question'
    assert untouched['preferences'] == {'city': 'Kuala Lumpur'}


def test_memory_expires_and_requires_confirmation_for_preferences(setup_memory_api, monkeypatch):
    client, sessions, ids, headers = setup_memory_api
    now = datetime(2026, 11, 20, 12)
    monkeypatch.setattr(care_memory, '_now', lambda: now)
    owner, member = headers['Owner'], headers['Member']
    with sessions() as db:
        care_memory.append_turn(db, ids['owner'], 't1', None, 'First question', 'First answer')
        care_memory.set_summary(db, ids['owner'], None, 'Safe summary')
    draft_response = client.post(DRAFTS, json={'key': 'max_budget', 'value': 2500}, headers=owner)
    assert draft_response.status_code == 200, draft_response.text
    draft = draft_response.json()
    confirm = f'{DRAFTS}/{draft["id"]}/confirm'
    assert client.post(confirm, headers=member).status_code == 404
    settings = client.get(MEMORY_URL, headers=owner).json()
    assert settings['preferences'] == {}
    preference_url = f'{MEMORY_URL}/preferences/max_budget'
    assert client.patch(preference_url, json={'value': 2500}, headers=owner).status_code == 404
    assert client.post(confirm, headers=owner).json() == {'key': 'max_budget', 'value': 2500}
    assert client.patch(preference_url, json={'value': 3000}, headers=owner).json()['value'] == 3000
    assert client.post(confirm, headers=owner).status_code == 200
    assert client.get(MEMORY_URL, headers=owner).json()['preferences'] == {'max_budget': 3000}

    late_draft = client.post(DRAFTS, json={'key': 'wheelchair', 'value': True}, headers=owner).json()
    now += timedelta(days=8)
    assert client.post(f'{DRAFTS}/{late_draft["id"]}/confirm', headers=owner).status_code == 410
    query = {'thread_id': 't1'}
    settings = client.get(MEMORY_URL, params=query, headers=owner).json()
    assert settings['recent'] == []
    assert settings['summary'] == 'Safe summary'
    now += timedelta(days=23)
    settings = client.get(MEMORY_URL, params=query, headers=owner).json()
    assert settings['summary'] == ''
    assert settings['preferences'] == {'max_budget': 3000}
    assert client.delete(preference_url, headers=owner).json() == {'deleted': True}
    assert client.get(MEMORY_URL, headers=owner).json()['preferences'] == {}


@pytest.mark.parametrize(('key', 'value'), [
    ('city', 'Patient details are not a city'),
    ('medical_notes', 'Sample private log'),
    ('max_budget', True),
    ('max_budget', '2500'),
    ('language', 'fr'),
    ('wheelchair', 'yes'),
])
def test_preferences_accept_only_supported_structured_values(setup_memory_api, key, value):
    client, _, _, headers = setup_memory_api
    response = client.post(DRAFTS, json={'key': key, 'value': value}, headers=headers['Owner'])
    assert response.status_code == 422
