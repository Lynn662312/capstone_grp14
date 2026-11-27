import sqlite3

import pytest

from backend import assistant, care_memory
from backend.tests.test_patient_status import register, status_client


def test_optional_summary_failure_preserves_clarification(status_client, tmp_path, monkeypatch):
    client, core = status_client
    headers = register(client, 'Owner')
    monkeypatch.setenv('LLM_API_KEY', 'test-only')

    async def clarify(*args):
        return {'tool': 'none', 'needs_retrieval': False, 'search_query': '',
                'response_language': 'en', 'needs_clarification': True,
                'clarification_question': 'Which day do you mean?'}

    async def summarize(*args, **kwargs):
        return 'The family prefers English.'

    monkeypatch.setattr(core, 'decide_retrieval', clarify)
    monkeypatch.setattr(core, 'request_llm', summarize)
    database = tmp_path / 'patient_status.db'
    with sqlite3.connect(database) as ddl:
        ddl.execute("""CREATE TRIGGER reject_optional_summary BEFORE INSERT ON agent_memories
                       BEGIN SELECT RAISE(ABORT, 'simulated summary constraint'); END""")
    data = {'question': 'Please help me clarify this.', 'conversation_id': 'f' * 32,
            'use_llm': True, 'remember': True}
    response = client.post('/api/knowledge/ask', headers=headers, json=data)
    assert response.status_code == 200, response.text
    assert response.json()['clarification_step'] == 1
    assert response.json()['memory_saved'] is False
    with sqlite3.connect(database) as ddl:
        assert ddl.execute('SELECT count(*) FROM agent_memories').fetchone() == (0,)
        ddl.execute('DROP TRIGGER reject_optional_summary')
    response = client.post('/api/knowledge/ask', headers=headers, json=data)
    assert response.status_code == 200, response.text
    assert response.json()['clarification_step'] == 2
    assert response.json()['memory_saved'] is True


CHAT = '/api/assistant/chat'
MEMORY = '/api/assistant/memory'


def test_chat_rolls_back_new_turn_and_summary_together(status_client, monkeypatch):
    client, _ = status_client
    headers = register(client, 'Owner')
    params = {'thread_id': '1' * 32}
    first = {'question': 'Find day care in Kuala Lumpur under RM 3000 per month.', **params}
    assert client.post(CHAT, headers=headers, json=first).status_code == 200
    before = client.get(MEMORY, headers=headers, params=params).json()

    def fail_after_summary(*args, **kwargs):
        care_memory.set_summary(*args, **kwargs)
        raise RuntimeError('simulated error before chat commit')

    followup = {'question': 'Budget RM 3500', **params}
    with monkeypatch.context() as patch:
        patch.setattr(assistant, 'set_summary', fail_after_summary)
        with pytest.raises(RuntimeError, match='before chat commit'):
            client.post(CHAT, headers=headers, json=followup)
    assert client.get(MEMORY, headers=headers, params=params).json() == before
    assert client.post(CHAT, headers=headers, json=followup).status_code == 200
    after = client.get(MEMORY, headers=headers, params=params).json()
    assert len(after['recent']) == len(before['recent']) + 2
    assert '3500' in after['summary']


def test_all_drafts_in_one_preference_request_roll_back_on_failure(status_client, monkeypatch):
    client, _ = status_client
    headers = register(client, 'Owner')
    request = {'question': 'Remember my monthly budget is RM 3000 for day care in Kuala Lumpur.',
               'thread_id': '2' * 32}
    created = []

    def fail_on_second_draft(*args, **kwargs):
        if created:
            raise RuntimeError('simulated error on second preference')
        draft = care_memory.prepare_preference(*args, **kwargs)
        created.append(draft['id'])
        return draft

    with monkeypatch.context() as patch:
        patch.setattr(assistant, 'prepare_preference', fail_on_second_draft)
        with pytest.raises(RuntimeError, match='second preference'):
            client.post(CHAT, headers=headers, json=request)
    assert client.post(f'{MEMORY}/preferences/drafts/{created[0]}/confirm', headers=headers).status_code == 404
    assert client.get(MEMORY, headers=headers, params={'thread_id': request['thread_id']}).json()['recent'] == []
    result = client.post(CHAT, headers=headers, json=request)
    assert result.status_code == 200
    assert len(result.json()['preference_drafts']) >= 2


def test_failed_preference_write_leaves_draft_ready_to_confirm(status_client, monkeypatch):
    client, _ = status_client
    headers = register(client, 'Owner')
    response = client.post(f'{MEMORY}/preferences/drafts', headers=headers, json={'key': 'language', 'value': 'zh'})
    assert response.status_code == 200
    confirm_url = f"{MEMORY}/preferences/drafts/{response.json()['id']}/confirm"

    def fail_write(*args, **kwargs):
        raise RuntimeError('simulated preference write error')

    with monkeypatch.context() as patch:
        patch.setattr(care_memory, '_write_row', fail_write)
        with pytest.raises(RuntimeError, match='preference write error'):
            client.post(confirm_url, headers=headers)
    assert client.get(MEMORY, headers=headers).json()['preferences'] == {}
    assert client.post(confirm_url, headers=headers).status_code == 200
    assert client.get(MEMORY, headers=headers).json()['preferences'] == {'language': 'zh'}
