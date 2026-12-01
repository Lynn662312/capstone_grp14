from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
import sqlite3
from threading import Barrier

from fastapi.testclient import TestClient
import pytest

from backend.tests.test_patient_status import create_circle, register, status_client


def test_circle_and_owner_membership_are_created_together(status_client, tmp_path):
    client, app_module = status_client
    headers = register(client, 'Owner')
    request = {'name': 'Sample family', 'recipient_name': 'Aida', 'stage': 'Mild'}
    with closing(sqlite3.connect(tmp_path / 'patient_status.db')) as db:
        db.execute("""
            CREATE TRIGGER reject_owner BEFORE INSERT ON memberships
            WHEN NEW.role = 'owner'
            BEGIN SELECT RAISE(ABORT, 'test owner write failure'); END
        """)
        with closing(TestClient(app_module.app, raise_server_exceptions=False)) as failing_client:
            assert failing_client.post('/api/circles', headers=headers, json=request).status_code == 500
        assert db.execute('SELECT COUNT(*) FROM circles').fetchone()[0] == 0
        assert db.execute('SELECT COUNT(*) FROM memberships').fetchone()[0] == 0

        db.execute('DROP TRIGGER reject_owner')
        saved = client.post('/api/circles', headers=headers, json=request)
        assert saved.status_code == 200, saved.text
        assert db.execute('SELECT circle_id, role FROM memberships').fetchall() == [(saved.json()['id'], 'owner')]


@pytest.mark.parametrize('kind', ['task', 'log'])
def test_draft_completion_rolls_back_on_failure_and_can_be_retried_concurrently(status_client, tmp_path, kind):
    client, app_module = status_client
    headers = register(client, 'Owner')
    circle_id = create_circle(client, headers, 'Aida')
    if kind == 'task':
        draft = client.post('/api/agent/run', headers=headers, json={
            'action': 'task', 'question': 'Call the day centre', 'circle_id': circle_id})
        assert draft.status_code == 200, draft.text
        draft_id = draft.json()['draft']['id']
        confirm = f'/api/agent/drafts/{draft_id}/confirm'
        body = {}
        draft_table, result_table, receipt, id_field = 'agent_action_drafts', 'tasks', 'completed_task_id', 'task_id'
    else:
        draft = client.post('/api/agent/care-log-drafts', headers=headers, json={
            'circle_id': circle_id, 'text': 'Took a short walk.'})
        assert draft.status_code == 200, draft.text
        draft_id = draft.json()['id']
        confirm = f'/api/agent/care-log-drafts/{draft_id}/confirm'
        body = {'date': '2026-11-25', 'activities': 'Took a short walk.'}
        draft_table, result_table, receipt, id_field = 'care_log_drafts', 'care_logs', 'completed_log_id', 'log_id'

    with closing(sqlite3.connect(tmp_path / 'patient_status.db')) as db:
        db.execute(f"""
            CREATE TRIGGER reject_completion BEFORE UPDATE OF {receipt} ON {draft_table}
            WHEN NEW.{receipt} IS NOT NULL
            BEGIN SELECT RAISE(ABORT, 'test draft completion failure'); END
        """)
        with closing(TestClient(app_module.app, raise_server_exceptions=False)) as failing_client:
            assert failing_client.post(confirm, headers=headers, json=body).status_code == 500

        receipt_query = f'SELECT {receipt} FROM {draft_table} WHERE id = ?'
        assert db.execute(receipt_query, (draft_id,)).fetchone() == (None,)
        assert db.execute(f'SELECT id FROM {result_table}').fetchall() == []
        db.execute('DROP TRIGGER reject_completion')

        ready = Barrier(2)

        def retry():
            ready.wait(timeout=10)
            response = client.post(confirm, headers=headers, json=body)
            assert response.status_code == 200, response.text
            return response.json()

        with ThreadPoolExecutor(max_workers=2) as pool:
            futures = [pool.submit(retry) for _ in range(2)]
            first, second = [future.result() for future in futures]

        saved_id = first[id_field]
        assert second[id_field] == saved_id
        assert {first['already_confirmed'], second['already_confirmed']} == {False, True}
        assert db.execute(receipt_query, (draft_id,)).fetchone() == (saved_id,)
        assert db.execute(f'SELECT id FROM {result_table}').fetchall() == [(saved_id,)]
