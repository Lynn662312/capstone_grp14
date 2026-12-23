import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

DATA = Path(__file__).resolve().parents[2] / 'data' / 'mock'


@pytest.fixture(scope='module')
def client(tmp_path_factory):
    import os
    test_dir = tmp_path_factory.mktemp('carebridge_methods')
    os.environ['DATABASE_URL'] = 'sqlite:///' + str(test_dir / 'test.db')
    os.environ['SESSION_SECRET'] = 'automated-test-secret-only'
    from backend.app import app
    with TestClient(app) as c:
        yield c


def test_care_methods_are_served_verbatim_with_sources(client):
    rows = [json.loads(line) for line in (DATA / 'tutorials.jsonl').read_text(encoding='utf-8-sig').splitlines() if line.strip()]
    sources = {s['source_id']: s for s in (json.loads(line) for line in (DATA / 'sources.jsonl').read_text(encoding='utf-8-sig').splitlines() if line.strip())}
    methods = client.get('/api/care-methods').json()
    assert len(methods) == len({r['method_id'] for r in rows}) == 50
    by_id = {m['id']: m for m in methods}
    for row in rows:
        method = by_id[row['method_id']]
        # Text is exactly what the dataset (and so the assistant) gives.
        assert method['title'] == row['title']
        assert method['care_steps'] == row['care_steps']
        assert method['seek_help'] == row['seek_help']
        assert row['scenario'] in method['scenarios']
        assert method['source']['url'] == row['source_url'] and method['source']['url'].startswith('https://')
        assert [r['url'] for r in method['research']] == [sources[i]['url'] for i in row['related_research_ids']]
    one = client.get('/api/care-methods/METHOD-006')
    assert one.status_code == 200 and one.json() == by_id['METHOD-006']
    assert client.get('/api/care-methods/METHOD-999').status_code == 404


def test_guide_pages_serve_the_app(client):
    for path in ('/knowledge', '/knowledge/METHOD-006', '/knowledge/12'):
        response = client.get(path)
        assert response.status_code == 200 and '<div id="root"' in response.text, path
