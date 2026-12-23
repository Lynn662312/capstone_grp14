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
    queue = client.get('/api/admin/unanswered-questions?status=review', headers=admin).json()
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


def test_question_status_remark_and_counts(client):
    admin = sign_in(client, 'admin@demo.local')
    item = next(q for q in client.get('/api/admin/unanswered-questions?status=review', headers=admin).json() if 'zzz ferry' in q['redacted_question'])
    path = f"/api/admin/unanswered-questions/{item['id']}"
    before = client.get('/api/admin/unanswered-questions/counts', headers=admin).json()
    assert before['all'] == before['review'] + before['done'] + before['removed']

    noted = client.patch(path, headers=admin, json={'remark': '  Covered next month  '}).json()
    assert noted['remark'] == 'Covered next month' and noted['status'] == 'review'
    done = client.patch(path, headers=admin, json={'status': 'done'}).json()
    assert done['status'] == 'done' and done['resolved'] is True and done['remark'] == 'Covered next month'
    after = client.get('/api/admin/unanswered-questions/counts', headers=admin).json()
    assert after['review'] == before['review'] - 1 and after['done'] == before['done'] + 1
    assert all(q['id'] != item['id'] for q in client.get('/api/admin/unanswered-questions', headers=admin).json())
    assert client.patch(path, headers=admin, json={'status': 'planned'}).status_code == 422
    assert client.patch(path, headers=admin, json={'remark': 'x' * 501}).status_code == 422

    guide = client.post('/api/admin/knowledge', headers=admin, json={
        'title': 'Travelling by ferry with dementia', 'topic': 'Planning', 'stage': 'All stages',
        'body': 'Plan the trip at a calm time of day and keep familiar items close.', 'source': 'https://example.test/ferry'}).json()
    linked = client.patch(path, headers=admin, json={'status': 'done', 'knowledge_id': guide['id']}).json()
    assert linked['knowledge_id'] == guide['id']
    assert client.patch(path, headers=admin, json={'knowledge_id': 999999}).status_code == 404

    # Removing the guide sends the question back to review.
    assert client.delete(f"/api/admin/knowledge/{guide['id']}", headers=admin).status_code == 204
    reopened = next(q for q in client.get('/api/admin/unanswered-questions?status=all', headers=admin).json() if q['id'] == item['id'])
    assert reopened['status'] == 'review' and reopened['knowledge_id'] is None

    # The older {"resolved": true} request still closes a question.
    assert client.patch(path, headers=admin, json={'resolved': True}).json()['status'] == 'removed'
    caregiver = sign_in(client, 'caregiver@demo.local')
    assert client.patch(path, headers=caregiver, json={'status': 'review'}).status_code == 403
    assert client.get('/api/admin/unanswered-questions/counts', headers=caregiver).status_code == 403


def test_questions_can_be_deleted_for_good(client):
    from backend.app import SessionLocal, UnansweredQuestion, record_unanswered_question
    with SessionLocal() as db, db.begin():
        for text in ('zzz delete me one', 'zzz delete me two', 'zzz keep me'):
            record_unanswered_question(db, text, 'en', 'retrieval_only', None)
    admin = sign_in(client, 'admin@demo.local')
    caregiver = sign_in(client, 'caregiver@demo.local')
    rows = {q['redacted_question']: q['id'] for q in client.get('/api/admin/unanswered-questions?status=all', headers=admin).json() if q['redacted_question'].startswith('zzz ')}
    one, two, keep = rows['zzz delete me one'], rows['zzz delete me two'], rows['zzz keep me']

    assert client.delete(f'/api/admin/unanswered-questions/{one}', headers=caregiver).status_code == 403
    assert client.delete(f'/api/admin/unanswered-questions/{one}', headers=admin).status_code == 204
    assert client.delete(f'/api/admin/unanswered-questions/{one}', headers=admin).status_code == 404

    # Deleting in bulk only takes questions already marked removed.
    assert client.delete('/api/admin/unanswered-questions?status=review', headers=admin).status_code == 422
    assert client.delete('/api/admin/unanswered-questions?status=removed', headers=caregiver).status_code == 403
    client.patch(f'/api/admin/unanswered-questions/{two}', headers=admin, json={'status': 'removed'})
    removed_before = client.get('/api/admin/unanswered-questions/counts', headers=admin).json()['removed']
    bulk = client.delete('/api/admin/unanswered-questions?status=removed', headers=admin)
    assert bulk.status_code == 200 and bulk.json() == {'deleted': removed_before}
    assert client.get('/api/admin/unanswered-questions/counts', headers=admin).json()['removed'] == 0
    with SessionLocal() as db:
        left = {r.id for r in db.query(UnansweredQuestion).filter(UnansweredQuestion.id.in_([one, two, keep]))}
    assert left == {keep}
    events = client.get('/api/admin/security-audit', headers=admin).json()['system_events']
    assert any(e['event_type'] == 'question.deleted' and e['target_id'] == str(one) for e in events)
    assert any(e['event_type'] == 'question.bulk_deleted' and e['details'] == {'count': removed_before} for e in events)


def test_preview_signs_in_to_a_demo_caregiver_account(client):
    from backend.app import PREVIEW_EMAIL, SessionLocal, UnansweredQuestion, record_unanswered_question, User
    admin = sign_in(client, 'admin@demo.local')
    caregiver = sign_in(client, 'caregiver@demo.local')
    assert client.post('/api/admin/preview-session', headers=caregiver).status_code == 403

    first = client.post('/api/admin/preview-session', headers=admin).json()
    assert first['user']['email'] == PREVIEW_EMAIL and first['user']['role'] == 'caregiver'
    preview = {'Authorization': 'Bearer ' + first['token']}
    circles = client.get('/api/circles', headers=preview).json()
    assert [c['name'] for c in circles] == ['Demo Family Care Circle']
    assert client.get('/api/circles', headers=admin).json() == []  # the admin itself still sees no circles

    # A second preview reuses the same account and made-up circle.
    second = client.post('/api/admin/preview-session', headers=admin).json()
    assert second['user']['id'] == first['user']['id']
    assert len(client.get('/api/circles', headers={'Authorization': 'Bearer ' + second['token']}).json()) == 1

    # Nobody can sign in to it with a password.
    assert client.post('/api/auth/login', json={'email': PREVIEW_EMAIL, 'password': 'Demo12345!'}).status_code == 401

    # Questions asked while previewing are not queued for review.
    with SessionLocal() as db, db.begin():
        account = db.query(User).filter_by(email=PREVIEW_EMAIL).one()
        record_unanswered_question(db, 'zzz preview only question', 'en', 'retrieval_only', account)
    with SessionLocal() as db:
        assert db.query(UnansweredQuestion).filter(UnansweredQuestion.redacted_question.contains('preview only')).count() == 0

    # Switching the preview off signs that session out.
    assert client.post('/api/auth/logout', headers=preview).status_code == 200
    assert client.get('/api/auth/me', headers=preview).status_code == 401

    events = client.get('/api/admin/security-audit', headers=admin).json()['system_events']
    assert any(e['event_type'] == 'admin.preview_started' and e['actor']['kind'] == 'admin' for e in events)
    logout = next(e for e in events if e['event_type'] == 'auth.logout' and e['actor']['kind'] == 'preview')
    assert logout['actor']['name'] == 'Preview demo account'


def test_older_statuses_are_renamed_at_startup(client):
    from backend.app import SessionLocal, UnansweredQuestion, group_unanswered_questions
    with SessionLocal() as db, db.begin():
        rows = [UnansweredQuestion(redacted_question=f'legacy question {status}', status=status, question_hash=status) for status in ('new', 'planned', 'answered', 'dismissed')]
        db.add_all(rows)
    group_unanswered_questions()
    with SessionLocal() as db:
        found = {r.redacted_question: r.status for r in db.query(UnansweredQuestion).filter(UnansweredQuestion.redacted_question.like('legacy question %'))}
    assert found == {'legacy question new': 'review', 'legacy question planned': 'review',
                     'legacy question answered': 'done', 'legacy question dismissed': 'removed'}


def test_activity_log_says_who_and_when(client):
    admin = sign_in(client, 'admin@demo.local')
    client.post('/api/auth/login', json={'email': 'caregiver@demo.local', 'password': 'wrong-password-1'})
    guide = client.post('/api/admin/knowledge', headers=admin, json={
        'title': 'Audit trail example guide', 'topic': 'General', 'stage': 'All stages',
        'body': 'Example text long enough to publish as a guide.', 'source': ''}).json()
    events = client.get('/api/admin/security-audit', headers=admin).json()['system_events']
    created = next(e for e in events if e['event_type'] == 'knowledge.created' and e['target_id'] == str(guide['id']))
    assert created['actor'] == {'kind': 'admin', 'name': 'CareBridge Admin', 'detail': 'admin@demo.local'}
    assert created['details'] == {'title': 'Audit trail example guide'}
    assert created['created_at'][:4].isdigit() and 'T' in created['created_at']

    # Caregivers are shown by account number and a masked email, with no details.
    failed = next(e for e in events if e['event_type'] == 'auth.login.failed')
    assert failed['actor']['kind'] == 'member' and failed['actor']['name'].startswith('Caregiver account #')
    assert failed['actor']['detail'].startswith('c\u2022\u2022\u2022@') and 'caregiver@' not in failed['actor']['detail']
    assert failed['details'] == {}
    assert len(client.get('/api/admin/security-audit?limit=3', headers=admin).json()['system_events']) == 3


def test_admins_can_add_administrators(client):
    admin = sign_in(client, 'admin@demo.local')
    caregiver = sign_in(client, 'caregiver@demo.local')
    body = {'name': 'Second Admin', 'email': 'Second.Admin@Demo.local', 'password': 'Kopi-Peng-Rainy-41'}
    assert client.post('/api/admin/administrators', headers=caregiver, json=body).status_code == 403
    assert client.post('/api/admin/administrators', headers=admin, json={**body, 'password': 'Short-1x'}).status_code == 422
    assert client.post('/api/admin/administrators', headers=admin, json={**body, 'password': 'password123'}).status_code == 422
    # An email that already belongs to a caregiver is refused, so nobody loses their family's records.
    assert client.post('/api/admin/administrators', headers=admin, json={**body, 'email': 'caregiver@demo.local'}).status_code == 409

    created = client.post('/api/admin/administrators', headers=admin, json=body)
    assert created.status_code == 201 and created.json()['email'] == 'second.admin@demo.local'
    listed = client.get('/api/admin/administrators', headers=admin).json()
    assert {a['email'] for a in listed} >= {'admin@demo.local', 'second.admin@demo.local'}
    assert [a['is_you'] for a in listed if a['email'] == 'admin@demo.local'] == [True]

    second = sign_in(client, 'second.admin@demo.local', 'Kopi-Peng-Rainy-41')
    assert client.get('/api/auth/me', headers=second).json()['role'] == 'admin'
    assert client.get('/api/circles', headers=second).json() == []
    events = client.get('/api/admin/security-audit', headers=second).json()['system_events']
    assert any(e['event_type'] == 'admin.account_created' and e['details'] == {'name': 'Second Admin'} for e in events)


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
    for path in ('/admin', '/admin/questions', '/admin/guides', '/admin/guides/new', '/admin/guides/12', '/admin/services',
                 '/admin/services/new', '/admin/services/4', '/admin/security', '/admin/admins'):
        assert 'CareBridge' in client.get(path).text
    assert 'class AdminConsole' in client.get('/static/admin-console.js').text


LISTING = {'name': 'Example Selangor day centre', 'type': 'Day Care', 'city': 'Testville', 'state': 'Selangor',
           'address': '1 Example Road', 'phone': '03-0000 0000', 'website': 'https://example.test/centre',
           'latitude': 3.0738123456, 'longitude': 101.5183, 'stage': 'All stages', 'source': 'https://example.test/directory',
           'description': 'Example listing for tests.'}


def test_pending_listings_stay_hidden_until_verified(client):
    admin = sign_in(client, 'admin@demo.local')
    caregiver = sign_in(client, 'caregiver@demo.local')
    before = client.get('/api/admin/overview', headers=admin).json()
    created = client.post('/api/admin/resources', headers=admin, json=LISTING).json()
    path = f"/api/admin/resources/{created['id']}"
    assert created['verified'] is False and created['verified_on'] is None
    assert created['latitude'] == 3.073812 and created['state'] == 'Selangor'

    # Caregivers, the filters and the navigator do not see it yet; administrators do.
    def public_ids(headers=None):
        return {r['id'] for r in client.get('/api/resources', headers=headers).json()}
    assert created['id'] not in public_ids() and created['id'] not in public_ids(caregiver)
    assert 'Testville' not in client.get('/api/resources/options').json()['cities']
    navigation = client.get('/api/navigation', params={'stage': 'Mild', 'need': 'Daily care'}).json()
    assert created['id'] not in {r['id'] for r in navigation['resources']}
    assert client.get('/api/admin/resources').status_code == 401
    assert client.get('/api/admin/resources', headers=caregiver).status_code == 403
    listed = next(r for r in client.get('/api/admin/resources', headers=admin).json() if r['id'] == created['id'])
    assert listed['verified_by'] is None and listed['verified_at'] is None
    overview = client.get('/api/admin/overview', headers=admin).json()
    assert overview['pending_resources'] == before['pending_resources'] + 1

    # Verifying records who and when; caregivers see only the day.
    verified = client.patch(path + '/verified', headers=admin, json={'verified': True}).json()
    assert verified['verified'] is True and len(verified['verified_on']) == 10 and 'verified_by' not in verified
    listed = next(r for r in client.get('/api/admin/resources', headers=admin).json() if r['id'] == created['id'])
    from datetime import datetime, timedelta
    malaysia_day = (datetime.fromisoformat(listed['verified_at']) + timedelta(hours=8)).date().isoformat()
    assert listed['verified_by'] == 'CareBridge Admin' and verified['verified_on'] == malaysia_day
    public = next(r for r in client.get('/api/resources').json() if r['id'] == created['id'])
    assert public == verified and 'verified_by' not in public
    assert 'Testville' in client.get('/api/resources/options').json()['cities']
    after = client.get('/api/admin/overview', headers=admin).json()
    assert after['verified_selangor'] == before['verified_selangor'] + 1
    assert after['pending_resources'] == before['pending_resources']

    # An edit hides it again until someone verifies it.
    edited = client.put(path, headers=admin, json={**LISTING, 'phone': '03-0000 0001'}).json()
    assert edited['verified'] is False and edited['verified_on'] is None
    assert created['id'] not in public_ids()
    listed = next(r for r in client.get('/api/admin/resources', headers=admin).json() if r['id'] == created['id'])
    assert listed['verified_by'] is None
    # Saving the same values again keeps it as it is.
    client.patch(path + '/verified', headers=admin, json={'verified': True})
    assert client.put(path, headers=admin, json={**LISTING, 'phone': '03-0000 0001'}).json()['verified'] is True
    assert client.patch(path + '/verified', headers=admin, json={'verified': False}).json()['verified_on'] is None
    assert client.delete(path, headers=admin).status_code == 204


def test_a_listing_needs_a_source_before_it_is_verified(client):
    admin = sign_in(client, 'admin@demo.local')
    created = client.post('/api/admin/resources', headers=admin, json={**LISTING, 'name': 'Listing without a source', 'source': ''}).json()
    refused = client.patch(f"/api/admin/resources/{created['id']}/verified", headers=admin, json={'verified': True})
    assert refused.status_code == 422 and 'source' in refused.json()['detail']
    assert client.delete(f"/api/admin/resources/{created['id']}", headers=admin).status_code == 204


@pytest.mark.parametrize('change, message', [
    ({'state': 'Atlantis'}, 'state'),
    ({'website': 'example.test'}, 'https://'),
    ({'latitude': None}, 'both latitude and longitude'),
    ({'latitude': 101.5, 'longitude': 3.07}, 'outside Malaysia'),
])
def test_listing_fields_are_checked(client, change, message):
    admin = sign_in(client, 'admin@demo.local')
    response = client.post('/api/admin/resources', headers=admin, json={**LISTING, **change})
    assert response.status_code == 422 and message in response.json()['detail']


def test_a_listing_without_a_location_is_allowed(client):
    admin = sign_in(client, 'admin@demo.local')
    created = client.post('/api/admin/resources', headers=admin,
                          json={**LISTING, 'name': 'Listing without a location', 'latitude': None, 'longitude': None, 'state': '', 'website': ''})
    assert created.status_code == 200, created.text
    assert created.json()['latitude'] is None and created.json()['state'] == ''
    assert client.delete(f"/api/admin/resources/{created.json()['id']}", headers=admin).status_code == 204


def test_guides_carry_a_list_of_citations(client):
    admin = sign_in(client, 'admin@demo.local')
    citations = [{'title': 'Caregiver communication review', 'url': 'https://example.test/review'},
                 {'title': '', 'url': ''},
                 {'title': 'Dementia care handbook, chapter 3', 'url': ''}]
    body = {'title': 'Guide with citations', 'topic': 'Communication', 'stage': 'All stages',
            'body': 'Example text long enough to publish as a guide.', 'source': 'https://example.test/main', 'citations': citations}
    guide = client.post('/api/admin/knowledge', headers=admin, json=body).json()
    assert guide['citations'] == [citations[0], citations[2]]
    public = next(d for d in client.get('/api/knowledge').json() if d['id'] == guide['id'])
    assert public['citations'] == guide['citations']
    path = f"/api/admin/knowledge/{guide['id']}"
    client.patch(path + '/reviewed', headers=admin, json={'reviewed': True})
    edited = client.put(path, headers=admin, json={**body, 'citations': [citations[0]]}).json()
    assert edited['citations'] == [citations[0]] and edited['reviewed'] is False
    for bad, message in (([{'title': 'Plain link', 'url': 'http://example.test/a'}], 'https://'),
                         ([{'title': '', 'url': 'https://example.test/a'}], 'title'),
                         ([{'title': f'Paper {i}', 'url': ''} for i in range(11)], 'at most 10')):
        response = client.put(path, headers=admin, json={**body, 'citations': bad})
        assert response.status_code == 422 and message in response.json()['detail']
    # Guides written before citations existed still load.
    assert client.put(path, headers=admin, json={k: v for k, v in body.items() if k != 'citations'}).json()['citations'] == []
