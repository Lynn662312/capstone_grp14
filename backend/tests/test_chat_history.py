import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

SESSION_A = 'a' * 32
SESSION_B = 'b' * 32


@pytest.fixture
def chat_client(tmp_path, monkeypatch):
    database_url = f'sqlite:///{(tmp_path / "chat_history.db").as_posix()}'
    monkeypatch.setenv('DATABASE_URL', database_url)
    monkeypatch.setenv('SESSION_SECRET', 'chat-history-local-test-secret-key')
    monkeypatch.setenv('EMBEDDING_SEARCH', 'false')
    import backend.app as module

    monkeypatch.setattr(module, 'SESSION_SECRET', 'chat-history-local-test-secret-key')
    engine = create_engine(database_url, connect_args={'check_same_thread': False})
    module.Base.metadata.create_all(engine)
    sessions = sessionmaker(bind=engine)

    def test_session():
        with sessions() as session:
            yield session

    monkeypatch.setitem(module.app.dependency_overrides, module.db_session, test_session)
    client = TestClient(module.app)
    try:
        yield client, module, engine
    finally:
        client.close()
        engine.dispose()


def register(client, name):
    response = client.post('/api/auth/register', json={
        'email': f'{name.lower()}@chat.example', 'name': name, 'password': 'ChatHistory123!',
    })
    assert response.status_code == 200, response.text
    return {'Authorization': f'Bearer {response.json()["token"]}'}


def save(client, headers, session_id, question, answer='Try a calm routine.'):
    return client.post(f'/api/chat/sessions/{session_id}/messages', headers=headers, json={'messages': [
        {'role': 'user', 'content': question},
        {'role': 'assistant', 'content': answer, 'data': {'mode': 'retrieval_only', 'citations': [{'id': 1, 'title': 'Sleep'}]}},
    ]})


def test_sessions_are_created_listed_renamed_and_deleted(chat_client):
    client, _, _ = chat_client
    assert client.get('/api/chat/sessions').status_code == 401
    headers = register(client, 'Ana')

    first = save(client, headers, SESSION_A, 'My mother wakes at night, what can I try?')
    assert first.status_code == 201, first.text
    assert first.json()['title'] == 'My mother wakes at night, what can I try?'
    assert save(client, headers, SESSION_A, 'And during the day?').json()['message_count'] == 4
    assert save(client, headers, SESSION_B, 'Bathing tips').status_code == 201

    listed = client.get('/api/chat/sessions', headers=headers).json()
    assert [s['id'] for s in listed] == [SESSION_B, SESSION_A]
    assert listed[1]['message_count'] == 4

    detail = client.get(f'/api/chat/sessions/{SESSION_A}', headers=headers).json()
    assert [m['role'] for m in detail['messages']] == ['user', 'assistant', 'user', 'assistant']
    assert detail['messages'][1]['data']['citations'][0]['title'] == 'Sleep'

    renamed = client.patch(f'/api/chat/sessions/{SESSION_A}', headers=headers, json={'title': 'Night waking'})
    assert renamed.json()['title'] == 'Night waking'

    assert client.delete(f'/api/chat/sessions/{SESSION_A}', headers=headers).status_code == 204
    assert client.get(f'/api/chat/sessions/{SESSION_A}', headers=headers).status_code == 404
    assert [s['id'] for s in client.get('/api/chat/sessions', headers=headers).json()] == [SESSION_B]


def test_other_users_cannot_read_write_or_delete_a_chat(chat_client):
    client, _, _ = chat_client
    owner = register(client, 'Owner')
    other = register(client, 'Other')
    assert save(client, owner, SESSION_A, 'Private question').status_code == 201

    assert client.get(f'/api/chat/sessions/{SESSION_A}', headers=other).status_code == 404
    assert save(client, other, SESSION_A, 'Injected').status_code == 404
    assert client.patch(f'/api/chat/sessions/{SESSION_A}', headers=other, json={'title': 'x'}).status_code == 404
    assert client.delete(f'/api/chat/sessions/{SESSION_A}', headers=other).status_code == 404
    assert client.get('/api/chat/sessions', headers=other).json() == []
    assert len(client.get(f'/api/chat/sessions/{SESSION_A}', headers=owner).json()['messages']) == 2


def test_invalid_ids_and_oversized_details_are_rejected(chat_client):
    client, _, _ = chat_client
    headers = register(client, 'Lee')
    assert save(client, headers, 'not-a-valid-id', 'Hi').status_code == 422
    huge = client.post(f'/api/chat/sessions/{SESSION_A}/messages', headers=headers, json={'messages': [
        {'role': 'assistant', 'content': 'x', 'data': {'blob': 'y' * 70_000}}]})
    assert huge.status_code == 422


def test_messages_are_encrypted_at_rest_and_included_in_export_and_erasure(chat_client):
    client, module, engine = chat_client
    headers = register(client, 'Mei')
    assert save(client, headers, SESSION_A, 'Dad refuses his medicine').status_code == 201

    with engine.connect() as conn:
        raw = conn.exec_driver_sql('SELECT title FROM chat_sessions').scalar_one()
        raw_messages = [r[0] for r in conn.exec_driver_sql('SELECT content FROM chat_messages')]
    assert 'medicine' not in raw and raw.startswith(module.ENC_PREFIX)
    assert all('medicine' not in content for content in raw_messages)

    export = client.get('/api/privacy/export', headers=headers).json()
    assert export['chat_history'][0]['messages'][0]['content'] == 'Dad refuses his medicine'

    erased = client.request('DELETE', '/api/privacy/account', headers=headers, json={'confirm': 'DELETE'})
    assert erased.status_code == 200, erased.text
    with engine.connect() as conn:
        assert conn.exec_driver_sql('SELECT COUNT(*) FROM chat_sessions').scalar_one() == 0
        assert conn.exec_driver_sql('SELECT COUNT(*) FROM chat_messages').scalar_one() == 0
