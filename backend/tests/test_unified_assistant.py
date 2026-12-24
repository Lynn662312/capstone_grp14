from datetime import date, timedelta
import json

# The server reads "today" and "tomorrow" in Malaysia time, so the tests must too.
from backend.care_schedule import today_local

from backend.tests.test_patient_status import create_circle, create_log, register, status_client


CHAT = '/api/assistant/chat'
MEMORY = '/api/assistant/memory'


def chat(client, headers, question, **options):
    response = client.post(CHAT, headers=headers, json={'question': question, **options})
    assert response.status_code == 200, response.text
    return response.json()


def test_model_organizes_editable_log_before_confirmation(status_client, monkeypatch):
    client, core = status_client
    from backend import assistant

    owner = register(client, 'Owner')
    other = register(client, 'Visitor')
    circle = create_circle(client, owner, 'Aida')
    today = date(2026, 11, 22)
    yesterday = (today - timedelta(days=1)).isoformat()
    monkeypatch.setattr(assistant, 'today_local', lambda: today)
    calls = []

    async def model(messages):
        calls.append(messages)
        return json.dumps({'date': yesterday, 'medications': 'MockMed A recorded',
                           'incidents': 'Woke twice', 'mood': 'Calm', 'notes': ''})

    monkeypatch.setattr(core, 'request_llm', model)
    reply = chat(client, owner, 'Please record that MockMed A was listed yesterday and the patient woke twice.',
                 circle_id=circle, use_ai=True)
    assert reply['intent'] == 'log_draft'
    draft = reply['log_draft']
    assert draft['organized_by_ai'] is True
    assert draft['values']['date'] == yesterday
    assert draft['values']['medications'] == 'MockMed A recorded'
    assert 'date' in calls[0][0]['content']
    assert not client.get('/api/circles', headers=owner).json()[0]['logs']

    confirmation_url = f'/api/agent/care-log-drafts/{draft["id"]}/confirm'
    edited = {**draft['values'], 'incidents': 'Woke once', 'notes': 'Checked by a family caregiver.'}
    assert client.post(confirmation_url, headers=other, json=edited).status_code == 404
    invalid = client.post(confirmation_url, headers=owner, json={**edited, 'date': '2026-02-30'})
    assert invalid.status_code == 422
    saved = client.post(confirmation_url, headers=owner, json=edited).json()
    retried = client.post(confirmation_url, headers=owner, json={**edited, 'incidents': 'Do not overwrite'}).json()
    assert saved == {'log_id': retried['log_id'], 'already_confirmed': False}
    assert retried['already_confirmed'] is True
    logs = client.get('/api/circles', headers=owner).json()[0]['logs']
    assert len(logs) == 1
    assert logs[0]['incidents'] == edited['incidents'] and logs[0]['medications'] == edited['medications']
    memory = client.get(MEMORY, params={'thread_id': reply['thread_id'], 'circle_id': circle}, headers=owner)
    assert 'MockMed A' not in memory.text


def test_facility_query_context_resumes_within_thread_and_from_recent_summary(status_client):
    client, _ = status_client
    owner = register(client, 'Owner')
    stranger = register(client, 'Visitor')
    circle = create_circle(client, owner, 'Aida')
    first = chat(client, owner, 'Find day care in Kuala Lumpur under RM 3000 per month.', circle_id=circle)
    assert first['intent'] == 'facilities'
    initial = first['tool_result']['facility_filters']
    assert initial['city'].casefold() == 'kuala lumpur'
    assert initial['service'] == 'day_care' and initial['max_budget'] == 3000

    same_thread = chat(client, owner, 'Budget RM 3500', thread_id=first['thread_id'], circle_id=circle)
    assert same_thread['intent'] == 'facilities'
    assert same_thread['tool_result']['facility_filters'] == {**initial, 'max_budget': 3500}
    next_thread = chat(client, owner, 'Budget RM 3800', circle_id=circle)
    assert next_thread['thread_id'] != first['thread_id']
    assert next_thread['intent'] == 'facilities'
    assert next_thread['tool_result']['facility_filters'] == {**initial, 'max_budget': 3800}

    next_circle = create_circle(client, owner, 'Ming')
    separate = chat(client, owner, 'Budget RM 3900', circle_id=next_circle, thread_id=first['thread_id'])
    assert separate['intent'] != 'facilities'
    other_account = chat(client, stranger, 'Budget RM 4000', thread_id=first['thread_id'])
    assert other_account['intent'] != 'facilities'
    rejected = client.post(CHAT, headers=stranger, json={
        'question': 'Budget RM 4200', 'circle_id': circle, 'thread_id': first['thread_id'],
    })
    assert rejected.status_code == 403


def test_saved_facility_preference_applies_after_confirmation_and_can_be_overridden(status_client):
    client, _ = status_client
    owner = register(client, 'Owner')
    reply = chat(client, owner, 'Remember my monthly budget is RM 3000.')
    assert reply['intent'] == 'preference'
    draft = reply['preference_draft']
    assert {'key': draft['key'], 'value': draft['value']} == {'key': 'max_budget', 'value': 3000}

    before = chat(client, owner, 'Find day care in Kuala Lumpur')['tool_result']
    assert 'max_budget' not in before['facility_filters']
    confirmation = client.post(f'{MEMORY}/preferences/drafts/{draft["id"]}/confirm', headers=owner)
    assert confirmation.status_code == 200, confirmation.text
    after = chat(client, owner, 'Find day care in Kuala Lumpur')['tool_result']
    assert after['facility_filters']['max_budget'] == 3000
    assert after['used_preferences'] == {'max_budget': 3000}
    assert after['items'] and all(row['monthly_cost_myr'] <= 3000 and row['match_reasons'] for row in after['items'])
    override = chat(client, owner, 'Find day care in Kuala Lumpur under RM 3500')['tool_result']
    assert override['facility_filters']['max_budget'] == 3500
    assert 'max_budget' not in override['used_preferences']
    assert client.get(MEMORY, headers=owner).json()['preferences'] == {'max_budget': 3000}


def test_status_follow_up_retains_language_and_requery_context_without_persisting_record_content(status_client, monkeypatch):
    client, core = status_client
    owner = register(client, 'Owner')
    circle = create_circle(client, owner, 'Aida')
    source = create_log(client, owner, circle, days_ago=1, medications='SampleMed-private-status-marker')
    first = chat(client, owner, 'Which medication was recorded in the last 7 days?', circle_id=circle)
    assert first['intent'] == 'status' and first['response_language'] == 'en'
    assert first['status']['sources'][0]['id'] == source['id']
    assert 'SampleMed-private-status-marker' in first['answer']

    follow_up = chat(client, owner, '说中文lah', thread_id=first['thread_id'], circle_id=circle)
    assert follow_up['intent'] == 'status' and follow_up['response_language'] == 'zh'
    assert follow_up['status']['sources'] == first['status']['sources']
    memory = client.get(MEMORY, params={'thread_id': first['thread_id'], 'circle_id': circle}, headers=owner)
    assert 'SampleMed-private-status-marker' not in memory.text

    requests = []
    monkeypatch.setenv('LLM_API_KEY', 'test-only-fake-key')

    async def model(messages):
        requests.append(messages)
        instructions = messages[0]['content']
        if 'single best CareBridge intent' in instructions:
            return '{"intent":"knowledge"}'
        if 'routing component' in instructions:
            return '{"needs_retrieval":false,"tool":"none","response_language":"en","search_query":""}'
        return 'CareBridge supports family caregivers.'

    monkeypatch.setattr(core, 'request_llm', model)
    ordinary = chat(client, owner, 'Could you introduce CareBridge?', thread_id=first['thread_id'],
                    circle_id=circle, use_ai=True)
    assert ordinary['intent'] == 'knowledge' and requests
    assert 'SampleMed-private-status-marker' not in json.dumps(requests, ensure_ascii=False)


def test_availability_confirmation_can_prepare_plan_and_handover_in_same_workflow(status_client):
    client, _ = status_client
    owner = register(client, 'Owner')
    visitor = register(client, 'Visitor')
    circle = create_circle(client, owner, 'Aida')
    observed = create_log(client, owner, circle, days_ago=1, notes='Fictional handover observation')
    day = today_local().isoformat()
    schedule = {'start': day, 'end': day}
    question = f'I am unavailable on {day} from 9 am to 12 pm. Please replan the roster and give me the handover.'
    reply = chat(client, owner, question, circle_id=circle, schedule=schedule)
    assert reply['intent'] == 'availability'
    draft = reply['availability_draft']
    assert draft['followup'] == {'plan': True, 'handover': True}
    assert draft['blocks'] == [{'date': day, 'start_time': '09:00', 'end_time': '12:00'}]
    schedule_url = f'/api/circles/{circle}/schedule'
    assert not client.get(schedule_url, params=schedule, headers=owner).json()['availability']

    url = f'/api/assistant/availability/{draft["workflow_id"]}/confirm'
    confirm_body = {'confirm': True, **schedule, 'blocks': draft['blocks']}
    assert client.post(url, headers=visitor, json=confirm_body).status_code == 404
    confirmation = client.post(url, headers=owner, json=confirm_body)
    assert confirmation.status_code == 200, confirmation.text
    result = confirmation.json()
    assert result['availability']['availability'][0]['blocks'] == draft['blocks']
    assert any(issue['kind'] == 'gap' for issue in result['schedule_preview']['issues'])
    assert result['handover']['observations'][0]['id'] == observed['id']
    overview = client.get(schedule_url, params=schedule, headers=owner).json()
    assert overview['availability'][0]['blocks'] == draft['blocks']
    assert overview['plans'] == []
    assert client.post(url, headers=owner, json={**confirm_body, 'blocks': []}).json() == result


def test_chat_availability_preserves_existing_blocks_and_leaves_unmentioned_days_unknown(status_client):
    client, _ = status_client
    owner = register(client, 'Owner')
    circle = create_circle(client, owner, 'Aida')
    today = today_local()
    tomorrow = (today + timedelta(days=1)).isoformat()
    later = (today + timedelta(days=2)).isoformat()
    previous = {'date': tomorrow, 'start_time': '16:00', 'end_time': '17:00'}
    unrelated = {'date': today.isoformat(), 'start_time': '11:00', 'end_time': '12:00'}
    prefix = f'/api/circles/{circle}/schedule'
    existing = {'start': today.isoformat(), 'end': tomorrow, 'confirm': True, 'blocks': [previous, unrelated]}
    assert client.put(prefix + '/availability', headers=owner, json=existing).status_code == 200
    window = {'start': today.isoformat(), 'end': later}
    reply = chat(client, owner, 'I am unavailable tomorrow from 9 am to 12 pm.', circle_id=circle, schedule=window)
    draft = reply['availability_draft']
    assert previous in draft['blocks'] and unrelated not in draft['blocks']
    confirmed = client.post(
        f'/api/assistant/availability/{draft["workflow_id"]}/confirm',
        headers=owner, json={**window, 'confirm': True, 'blocks': draft['blocks']},
    )
    assert confirmed.status_code == 200, confirmed.text
    overview = client.get(prefix, params=window, headers=owner).json()
    by_day = {row['date']: row['blocks'] for row in overview['availability']}
    assert by_day == {today.isoformat(): [unrelated], tomorrow: draft['blocks']}
