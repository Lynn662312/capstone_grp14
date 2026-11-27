from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
import sqlite3
from threading import Barrier

from fastapi.testclient import TestClient
import pytest

from backend.tests.test_patient_status import create_circle, register, status_client
from backend.tests.test_unified_assistant import chat


WINDOW = {'start': '2026-11-23', 'end': '2026-11-24'}


@pytest.fixture
def draft_scenario(status_client):
    client, core = status_client
    owner = register(client, 'Owner')
    circle = create_circle(client, owner, 'Aida')
    reply = chat(client, owner, 'I am unavailable 2026-11-23 to 2026-11-24 from 9 am to 12 pm.',
                 circle_id=circle, use_ai=False)
    draft = reply['availability_draft']
    assert len(draft['blocks']) == 2
    return (client, core, owner, f'/api/circles/{circle}/schedule',
            f'/api/assistant/availability/{draft["workflow_id"]}/confirm',
            {**WINDOW, 'blocks': draft['blocks'], 'confirm': True})


def test_newer_manual_hours_are_preserved_and_no_other_day_is_partly_confirmed(draft_scenario):
    client, _, owner, schedule, confirm, body = draft_scenario
    later = WINDOW['end']
    hours = {'date': later, 'start_time': '17:00', 'end_time': '19:00'}
    saved = client.put(schedule + '/availability', headers=owner, json={
        'start': later, 'end': later, 'blocks': [hours], 'confirm': True})
    assert saved.status_code == 200
    for _ in range(2):
        assert client.post(confirm, headers=owner, json=body).status_code == 409
    overview = client.get(schedule, headers=owner, params=WINDOW).json()
    assert overview['availability'] == saved.json()['availability']


def test_database_receipt_failure_rolls_back_all_days_and_allows_retry(draft_scenario, tmp_path):
    client, core, owner, schedule, confirm, body = draft_scenario
    # Fail only the final receipt, after the day rows have already been written.
    with sqlite3.connect(tmp_path / 'patient_status.db') as ddl:
        ddl.execute("""
            CREATE TRIGGER reject_receipt BEFORE UPDATE OF receipt ON assistant_availability_workflows
            WHEN NEW.receipt <> '{}'
            BEGIN SELECT RAISE(ABORT, 'receipt test failure'); END
        """)
    with closing(TestClient(core.app, raise_server_exceptions=False)) as failing_client:
        assert failing_client.post(confirm, headers=owner, json=body).status_code == 500
    assert not client.get(schedule, headers=owner, params=WINDOW).json()['availability']

    with sqlite3.connect(tmp_path / 'patient_status.db') as ddl:
        ddl.execute('DROP TRIGGER reject_receipt')
    saved = client.post(confirm, headers=owner, json=body)
    assert saved.status_code == 200
    assert len(saved.json()['availability']['availability']) == 2
    assert client.post(confirm, headers=owner, json=body).json() == saved.json()


def test_simultaneous_confirmations_return_one_saved_decision(draft_scenario):
    client, _, owner, schedule, confirm, body = draft_scenario
    ready = Barrier(2)

    def submit(blocks):
        ready.wait(timeout=5)
        response = client.post(confirm, headers=owner, json={**body, 'blocks': blocks})
        assert response.status_code == 200, response.text
        return response.json()

    with ThreadPoolExecutor(max_workers=2) as pool:
        first, second = pool.map(submit, [body['blocks'], []])
    assert first == second
    days = client.get(schedule, params=WINDOW, headers=owner).json()['availability']
    assert len(days) == 2 and days == first['availability']['availability']


def test_failure_building_publication_result_rolls_back_new_plan(draft_scenario, monkeypatch):
    client, core, owner, schedule, confirm, body = draft_scenario
    assert client.post(confirm, headers=owner, json=body).status_code == 200
    preview = {**WINDOW, 'slots': [{'start_time': '12:00', 'end_time': '13:00'}]}
    shifts = client.post(schedule + '/plan/preview', headers=owner, json=preview).json()['shifts']
    publish = {**preview, 'shifts': shifts, 'confirm': True}

    def fail_after_plan_insert(*args):
        raise RuntimeError('Could not prepare the saved plan')

    with monkeypatch.context() as patch:
        patch.setattr(core.schedule_service, 'published_result', fail_after_plan_insert)
        with closing(TestClient(core.app, raise_server_exceptions=False)) as failing_client:
            assert failing_client.post(schedule + '/plans', headers=owner, json=publish).status_code == 500
    assert client.get(schedule, headers=owner, params=WINDOW).json()['plans'] == []
    saved = client.post(schedule + '/plans', headers=owner, json=publish)
    assert saved.status_code == 201
    assert client.post(schedule + '/plans', headers=owner, json=publish).json()['id'] == saved.json()['id']
