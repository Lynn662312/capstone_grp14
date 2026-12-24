"""Questions the guides cannot answer are sent to administrators only with the asker's
permission (PDPA 2010 General and Notice and Choice principles), without who asked.
"""
import os
import sys
import types
from datetime import date, datetime, timedelta

import pytest
from fastapi.testclient import TestClient

NONSENSE = 'zzqx plorf wibblequant 012-345 6789?'


@pytest.fixture(scope='module')
def client(tmp_path_factory):
    test_dir = tmp_path_factory.mktemp('carebridge_unanswered_share')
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


def question_rows(text_part):
    from backend.app import SessionLocal, UnansweredQuestion
    with SessionLocal() as db:
        return db.query(UnansweredQuestion).filter(UnansweredQuestion.redacted_question.contains(text_part)).all()


def send(client, question, headers=None, **extra):
    from backend.app import UNANSWERED_NOTICE_VERSION
    body = {'question': question, 'language': 'en', 'source': 'retrieval_only', 'consent': True,
            'notice_version': UNANSWERED_NOTICE_VERSION, **extra}
    return client.post('/api/unanswered-questions', json=body, headers=headers or {})


def test_a_question_no_guide_answers_offers_to_send_it_and_saves_nothing(client):
    from backend.app import UNANSWERED_NOTICE_VERSION
    result = client.post('/api/knowledge/ask', json={'question': NONSENSE, 'conversation_mode': 'tutorial'}).json()
    assert result['unanswered'] is True and result['citations'] == []
    offer = result['share']
    assert offer['notice_version'] == UNANSWERED_NOTICE_VERSION and offer['source'] == 'retrieval_only'
    assert '012-345' not in offer['question'] and offer['redacted'] is True
    assert question_rows('wibblequant') == []  # nothing is sent until the asker chooses to


def test_preview_shows_what_would_be_sent_without_saving(client):
    owner = sign_in(client, 'caregiver@demo.local')
    me = client.get('/api/auth/me', headers=owner).json()
    first_name = me['name'].split()[0]
    preview = client.post('/api/unanswered-questions/preview', headers=owner, json={
        'question': f'How do I help {first_name} who wanders at night? Email me at aminah@example.com',
        'language': 'en', 'source': 'user_flagged'}).json()
    assert first_name not in preview['question'] and 'example.com' not in preview['question']
    assert question_rows('wanders at night') == []
    assert client.post('/api/unanswered-questions/preview', json={'question': ' ', 'source': 'guide_search'}).status_code == 422


def test_sending_needs_permission_and_the_current_notice(client):
    assert send(client, 'zzqx no permission given', consent=False).status_code == 422
    body = {'question': 'zzqx permission missing', 'language': 'en', 'source': 'retrieval_only', 'notice_version': 'x'}
    assert client.post('/api/unanswered-questions', json=body).status_code == 422
    assert send(client, 'zzqx old notice', notice_version='uq-2020-01').status_code == 409
    assert send(client, 'zzqx unknown source', source='anything').status_code == 422
    assert not question_rows('zzqx no permission') and not question_rows('zzqx old notice')


def test_a_sent_question_carries_no_identity_and_can_be_taken_back(client):
    from backend.app import SessionLocal, UnansweredQuestion, UnansweredReceipt
    owner = sign_in(client, 'caregiver@demo.local')
    first_name = client.get('/api/auth/me', headers=owner).json()['name'].split()[0]
    sent = send(client, f'zzqx Can {first_name} bring Mum on the zzbus? Call 012-345 6789', headers=owner)
    assert sent.status_code == 201, sent.text
    body = sent.json()
    assert body['saved'] is True and len(body['receipt']) >= 20
    assert first_name not in body['question'] and '6789' not in body['question']

    [row] = question_rows('bring Mum on the zzbus')
    columns = set(UnansweredQuestion.__table__.columns.keys())
    assert not {'user_id', 'circle_id', 'ip', 'ip_hash', 'email', 'session_id'} & columns
    assert row.consent_notice and row.created_at.time() == datetime.min.time()  # day only
    with SessionLocal() as db:
        receipt = db.query(UnansweredReceipt).filter_by(question_id=row.id).one()
        assert receipt.token_hash != body['receipt']  # only a hash of the receipt is kept

    assert client.post('/api/unanswered-questions/withdraw', json={'receipt': body['receipt']}).json() == {'withdrawn': True}
    assert question_rows('bring Mum on the zzbus') == []
    assert client.post('/api/unanswered-questions/withdraw', json={'receipt': body['receipt']}).status_code == 404


def test_taking_back_a_repeated_question_only_lowers_its_count(client):
    first = send(client, 'zzqx zzbus timetable for carers').json()
    send(client, 'zzqx zzbus timetable for carers')
    [row] = question_rows('zzbus timetable for carers')
    assert row.times_asked == 2
    client.post('/api/unanswered-questions/withdraw', json={'receipt': first['receipt']})
    [row] = question_rows('zzbus timetable for carers')
    assert row.times_asked == 1


def test_questions_are_deleted_a_year_after_they_were_last_asked(client):
    from backend.app import SessionLocal, UnansweredQuestion
    old = datetime.combine(date.today() - timedelta(days=400), datetime.min.time())
    with SessionLocal() as db, db.begin():
        db.add(UnansweredQuestion(redacted_question='zzqx very old question', question_hash='old', created_at=old,
                                  last_asked_at=old, status='done', consent_notice='uq-2026-12'))
    admin = sign_in(client, 'admin@demo.local')
    queue = client.get('/api/admin/unanswered-questions?status=all', headers=admin).json()
    assert all('very old question' not in q['redacted_question'] for q in queue)
    assert question_rows('very old question') == []


def fake_embedding(monkeypatch, score):
    method = {'method_id': 'METHOD-001', 'title': 'Use short sentences', 'care_steps': ['Speak slowly.'],
              'source_url': 'https://example.test/method', 'seek_help': 'If distress grows.'}
    module = types.ModuleType('backend.embedding')
    module.search = lambda query, limit=3: [(score, method)]
    monkeypatch.setitem(sys.modules, 'backend.embedding', module)
    monkeypatch.setenv('EMBEDDING_SEARCH', 'true')


def test_a_weak_semantic_match_counts_as_unanswered(client, monkeypatch):
    fake_embedding(monkeypatch, 0.41)
    weak = client.post('/api/knowledge/ask', json={'question': 'How do I renew a driving licence for my father with dementia?',
                                                  'conversation_mode': 'tutorial'}).json()
    assert weak['unanswered'] is True and weak['citations'] == [] and weak['share']['source'] == 'embedding_retrieval'

    fake_embedding(monkeypatch, 0.71)
    strong = client.post('/api/knowledge/ask', json={'question': 'How should I talk when instructions are confusing?',
                                                    'conversation_mode': 'tutorial'}).json()
    assert 'unanswered' not in strong and strong['citations'][0]['id'] == 'METHOD-001'


def test_offline_chat_sends_everyday_care_questions_to_the_guides(client, monkeypatch):
    question = 'How should I talk when instructions are confusing?'  # no care keyword
    fake_embedding(monkeypatch, 0.71)
    assert client.post('/api/knowledge/ask', json={'question': question}).json()['mode'] == 'embedding_retrieval'
    fake_embedding(monkeypatch, 0.30)
    assert client.post('/api/knowledge/ask', json={'question': 'What is the capital of France?'}).json()['mode'] == 'chat_unavailable'


def test_sending_is_rate_limited_per_connection(client):
    codes = [send(client, f'zzqx flood question number {n}').status_code for n in range(12)]
    assert 429 in codes
