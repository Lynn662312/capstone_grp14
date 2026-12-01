from collections import Counter
from datetime import date

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from backend.care_schedule import AvailabilityPreviewIn, parse_availability


WEEK = {'start': '2026-11-23', 'end': '2026-11-24'}
SLOT = {'start_time': '09:00', 'end_time': '13:00'}


def test_availability_preview_localized_windows_and_unknown_text():
    result = parse_availability(AvailabilityPreviewIn(
        text='周一上午八点到十一点；Selasa petang; Wed 3-5pm; Thursday all day; Friday available; Ask later',
        start='2026-11-23', end='2026-11-29',
    ), today=date(2026, 11, 23))
    assert [(row['date'], row['start_time'], row['end_time']) for row in result['blocks']] == [
        ('2026-11-23', '08:00', '11:00'), ('2026-11-24', '12:00', '18:00'),
        ('2026-11-25', '15:00', '17:00'), ('2026-11-26', '00:00', '24:00'),
    ]
    assert result['unparsed'] == ['Friday available', 'Ask later']
    separate = parse_availability(AvailabilityPreviewIn(
        text='Monday morning and Tuesday 19:00-20:00', **WEEK,
    ))
    assert [block['start_time'] for block in separate['blocks']] == ['06:00', '19:00']


@pytest.fixture
def setup(tmp_path, monkeypatch):
    monkeypatch.setenv('DATABASE_URL', 'sqlite:///' + str(tmp_path / 'schedule_bootstrap.db'))
    from backend import app as backend

    engine = create_engine('sqlite:///' + str(tmp_path / 'schedule.db'), connect_args={'check_same_thread': False})
    backend.Base.metadata.create_all(engine)
    sessions = sessionmaker(engine)

    def test_session():
        with sessions() as db:
            yield db

    monkeypatch.setitem(backend.app.dependency_overrides, backend.db_session, test_session)
    with sessions() as db:
        db.add_all([
            backend.User(id=1, name='Owner', email='owner@example.test', password_hash='unused'),
            backend.User(id=2, name='Member', email='member@example.test', password_hash='unused'),
            backend.User(id=3, name='Other owner', email='other@example.test', password_hash='unused'),
        ])
        db.flush()
        db.add_all([
            backend.Circle(id=1, name='Circle 1', recipient_name='Demo A', created_by=1),
            backend.Circle(id=2, name='Circle 2', recipient_name='Demo B', created_by=3),
        ])
        db.flush()
        db.add_all([
            backend.Membership(circle_id=1, user_id=1, role='owner'),
            backend.Membership(circle_id=1, user_id=2, role='member'),
            backend.Membership(circle_id=2, user_id=3, role='owner'),
            backend.CareLog(circle_id=1, created_by=1, date='2026-11-23', notes='First circle sample'),
            backend.CareLog(circle_id=2, created_by=3, date='2026-11-23', notes='Second circle sample'),
            backend.CareLog(circle_id=1, created_by=1, date='2026-11-01', notes='Outside handover window'),
        ])
        db.commit()
        headers = {i: {'Authorization': f'Bearer {backend.token_for(db.get(backend.User, i))}'} for i in (1, 2, 3)}
    try:
        yield TestClient(backend.app), headers, '/api/circles/1/schedule'
    finally:
        engine.dispose()


def test_availability_preview_is_read_only_and_empty_confirmation_is_explicit(setup):
    client, headers, prefix = setup
    unknown = client.post(prefix + '/plan/preview', json={**WEEK, 'slots': [SLOT]}, headers=headers[2]).json()
    assert unknown['shifts'] == [] and [issue['kind'] for issue in unknown['issues']] == ['gap', 'gap']
    response = client.post(prefix + '/availability/preview', json={**WEEK, 'text': 'Monday morning'}, headers=headers[1])
    assert response.status_code == 200 and len(response.json()['blocks']) == 1
    assert client.get(prefix, params=WEEK, headers=headers[1]).json()['availability'] == []
    assert client.put(prefix + '/availability', json={**WEEK, 'blocks': []}, headers=headers[1]).status_code == 422
    confirmed = client.put(prefix + '/availability', json={**WEEK, 'blocks': [], 'confirm': True}, headers=headers[1])
    assert confirmed.status_code == 200 and len(confirmed.json()['availability']) == 2
    assert client.put(prefix + '/availability', json={**WEEK, 'blocks': [], 'confirm': True}, headers=headers[3]).status_code == 403
    assert client.get(prefix, params=WEEK, headers=headers[3]).status_code == 403
    available = client.post(prefix + '/plan/preview', json={**WEEK, 'slots': [SLOT]}, headers=headers[2]).json()
    assert [shift['member_id'] for shift in available['shifts']] == [1, 1]


def test_fair_plan_publication_manual_conflict_and_partial_replan(setup):
    client, headers, prefix = setup
    for member in (1, 2):
        assert client.put(prefix + '/availability', json={**WEEK, 'blocks': [], 'confirm': True},
                          headers=headers[member]).status_code == 200
    preview = client.post(prefix + '/plan/preview', json={**WEEK, 'slots': [SLOT]}, headers=headers[2]).json()
    assert Counter(shift['member_id'] for shift in preview['shifts']) == {1: 1, 2: 1}
    publish = {**WEEK, 'slots': [SLOT], 'shifts': preview['shifts'], 'confirm': True}
    assert client.post(prefix + '/plans', json=publish, headers=headers[2]).status_code == 403
    outside = {**publish['shifts'][0], 'date': '2026-11-25'}
    assert client.post(prefix + '/plans', json={**publish, 'shifts': [outside]}, headers=headers[1]).status_code == 409
    saved = client.post(prefix + '/plans', json=publish, headers=headers[1])
    assert saved.status_code == 201
    plan_id = saved.json()['id']
    assert client.post(prefix + '/plans', json=publish, headers=headers[1]).json()['id'] == plan_id

    edited_day, unchanged = preview['shifts']
    blocked = {'date': edited_day['date'], 'start_time': '09:30', 'end_time': '10:30'}
    assert client.put(prefix + '/availability', json={**WEEK, 'blocks': [blocked], 'confirm': True},
                      headers=headers[edited_day['member_id']]).status_code == 200
    overview = client.get(prefix, params=WEEK, headers=headers[1]).json()
    assert overview['plans'][0]['issues'][0]['kind'] == 'unavailable'
    edit_scope = {**WEEK, 'slots': [SLOT], 'base_plan_id': plan_id, 'replan_dates': [edited_day['date']]}
    partial = client.post(prefix + '/plan/preview', json=edit_scope, headers=headers[1]).json()
    assert partial['shifts'][1] == unchanged and partial['shifts'][0]['member_id'] != edited_day['member_id']
    assert client.post(prefix + '/plans', json={**edit_scope, 'shifts': partial['shifts'][:1], 'confirm': True},
                       headers=headers[1]).status_code == 422
    revised = client.post(prefix + '/plans', json={**edit_scope, 'shifts': partial['shifts'], 'confirm': True},
                          headers=headers[1])
    assert revised.status_code == 201 and revised.json()['base_plan_id'] == plan_id
    assert client.post(prefix + '/plan/preview', json=edit_scope, headers=headers[1]).status_code == 409


def test_handover_includes_recent_authorized_records_only(setup):
    client, headers, prefix = setup
    params = {'date': '2026-11-24', 'language': 'zh'}
    result = client.get(prefix + '/handover', params=params, headers=headers[2]).json()
    assert len(result['observations']) == 1
    assert '近期照护记录' in result['summary'] and 'First circle sample' in result['summary']
    assert 'Second circle' not in result['summary'] and 'Outside' not in result['summary']
    assert client.get(prefix + '/handover', params=params, headers=headers[3]).status_code == 403
