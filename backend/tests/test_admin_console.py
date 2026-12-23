"""Administrator boundary and content tools (role table in docs/API_CONTRACT.md).

Administrators manage public content and anonymous feedback. They never create,
join or read a family's care circle, and the unanswered questions they review
carry no account, circle or exact time, with known names and identifiers removed.
"""
import os

import pytest
from fastapi.testclient import TestClient


@pytest.fixture(scope='module')
def client(tmp_path_factory):
    test_dir = tmp_path_factory.mktemp('carebridge_admin_console')
    os.environ['DATABASE_URL'] = 'sqlite:///' + str(test_dir / 'test.db')
    os.environ['SESSION_SECRET'] = 'automated-test-secret-only'
    os.environ['EMBEDDING_SEARCH'] = 'false'
    from backend.app import app
    with TestClient(app) as c:
        yield c


def sign_in(client, email, password='Demo12345!'):
    response = client.post('/api/auth/login', json={'email': email, 'password': password})
    assert response.status_code == 200, response.text
    client.cookies.clear()
    return {'Authorization': 'Bearer ' + response.json()['token']}


def test_admin_cannot_create_join_or_read_care_circles(client):
    from backend.app import Membership, SessionLocal, User
    admin = sign_in(client, 'admin@demo.local')
    owner = sign_in(client, 'caregiver@demo.local')
    circle = client.get('/api/circles', headers=owner).json()[0]

    assert client.post('/api/circles', headers=admin, json={'name': 'Admin circle', 'recipient_name': 'Someone', 'stage': 'Mild'}).status_code == 403
    added = client.post(f"/api/circles/{circle['id']}/members", headers=owner, json={'email': 'admin@demo.local', 'role': 'member'})
    assert added.status_code == 403

    # Even a membership written straight into the database grants nothing.
    with SessionLocal() as db, db.begin():
        admin_id = db.query(User).filter_by(email='admin@demo.local').one().id
        db.add(Membership(circle_id=circle['id'], user_id=admin_id, role='member'))
    assert client.get('/api/circles', headers=admin).json() == []
    assert client.post(f"/api/circles/{circle['id']}/tasks", headers=admin, json={'title': 'Probe', 'due_date': '2026-12-30'}).status_code == 403
    assert client.get(f"/api/circles/{circle['id']}/logs/verify-integrity", headers=admin).status_code == 403
    with SessionLocal() as db, db.begin():
        db.query(Membership).filter_by(circle_id=circle['id'], user_id=admin_id).delete()


def test_unanswered_questions_are_anonymous_and_grouped(client):
    from backend.app import SessionLocal, UnansweredQuestion, User, record_unanswered_question
    with SessionLocal() as db, db.begin():
        caregiver = db.query(User).filter_by(email='caregiver@demo.local').one()
        question = 'Can Sarah take Madam Aida to the Penang ferry? Call me on 012-345 6789'
        record_unanswered_question(db, question, 'en', 'retrieval_only', caregiver)
        record_unanswered_question(db, question.upper(), 'en', 'retrieval_only', caregiver)
        record_unanswered_question(db, 'zzz ferry rules for dementia?', 'en', 'retrieval_only', None)
    with SessionLocal() as db:
        rows = db.query(UnansweredQuestion).filter(UnansweredQuestion.redacted_question.contains('ferry')).all()
    assert len(rows) == 2

    admin = sign_in(client, 'admin@demo.local')
    queue = client.get('/api/admin/unanswered-questions?status=new', headers=admin).json()
    item = next(q for q in queue if 'Penang ferry' in q['redacted_question'])
    for secret in ('Sarah', 'Aida', '012-345', '6789'):
        assert secret not in item['redacted_question']
    assert item['redacted_question'].count('[NAME]') == 2 and 'Madam [NAME]' in item['redacted_question']
    assert item['times_asked'] == 2 and item['pii_redacted'] is True
    assert len(item['created_at']) == 10 and len(item['last_asked']) == 10  # day only
    assert not {'user_id', 'circle_id', 'ip', 'email', 'question_hash'} & set(item)
    assert queue[0]['times_asked'] >= queue[-1]['times_asked']  # most asked first

    caregiver = sign_in(client, 'caregiver@demo.local')
    assert client.get('/api/admin/unanswered-questions', headers=caregiver).status_code == 403


def test_question_workflow_links_guides(client):
    admin = sign_in(client, 'admin@demo.local')
    item = next(q for q in client.get('/api/admin/unanswered-questions?status=new', headers=admin).json() if 'zzz ferry' in q['redacted_question'])
    path = f"/api/admin/unanswered-questions/{item['id']}"

    assert client.patch(path, headers=admin, json={'status': 'answered'}).status_code == 422
    assert client.patch(path, headers=admin, json={'status': 'planned'}).json()['status'] == 'planned'

    guide = client.post('/api/admin/knowledge', headers=admin, json={
        'title': 'Travelling by ferry with dementia', 'topic': 'Planning', 'stage': 'All stages',
        'body': 'Plan the trip at a calm time of day and keep familiar items close.', 'source': 'https://example.test/ferry'}).json()
    answered = client.patch(path, headers=admin, json={'status': 'answered', 'knowledge_id': guide['id']}).json()
    assert answered['status'] == 'answered' and answered['knowledge_id'] == guide['id'] and answered['resolved'] is True
    assert all(q['id'] != item['id'] for q in client.get('/api/admin/unanswered-questions', headers=admin).json())

    # Removing the guide reopens the question it answered.
    assert client.delete(f"/api/admin/knowledge/{guide['id']}", headers=admin).status_code == 204
    reopened = next(q for q in client.get('/api/admin/unanswered-questions?status=all', headers=admin).json() if q['id'] == item['id'])
    assert reopened['status'] == 'new' and reopened['knowledge_id'] is None

    # The older {"resolved": true} request still closes a question.
    assert client.patch(path, headers=admin, json={'resolved': True}).json()['status'] == 'dismissed'


def test_clinical_check_is_recorded_and_cleared_by_edits(client):
    admin = sign_in(client, 'admin@demo.local')
    caregiver = sign_in(client, 'caregiver@demo.local')
    body = {'title': 'Checked guide example', 'topic': 'General', 'stage': 'All stages',
            'body': 'Example text long enough to publish as a guide.', 'source': 'https://example.test/checked'}
    guide = client.post('/api/admin/knowledge', headers=admin, json=body).json()
    path = f"/api/admin/knowledge/{guide['id']}"
    assert guide['reviewed'] is False
    assert client.patch(path + '/reviewed', headers=caregiver, json={'reviewed': True}).status_code == 403
    assert client.patch(path + '/reviewed', headers=admin, json={'reviewed': True}).json()['reviewed'] is True
    assert next(d for d in client.get('/api/knowledge').json() if d['id'] == guide['id'])['reviewed'] is True
    edited = client.put(path, headers=admin, json={**body, 'body': body['body'] + ' Updated.'}).json()
    assert edited['reviewed'] is False


def test_admin_pages_serve_the_app(client):
    for path in ('/admin', '/admin/questions', '/admin/guides', '/admin/services', '/admin/security'):
        assert 'CareBridge' in client.get(path).text
    assert 'class AdminConsole' in client.get('/static/admin-console.js').text
