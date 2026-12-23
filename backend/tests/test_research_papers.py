"""The research shown in care guides is the papers' own words, and the chatbot's data is untouched.

data/articles/research_papers.json is built by scripts/build_research_articles.py
from the paper XML kept in data/articles/pmc/. These tests read that XML again,
independently, and check that every quoted heading, paragraph and bullet is in
the paper exactly, that no abstract paragraph was left out, and that the
citation and licence match the paper.
"""
import hashlib
import importlib.util
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parents[2]
ARTICLES = ROOT / 'data' / 'articles'
PAPERS = json.loads((ARTICLES / 'research_papers.json').read_text(encoding='utf-8'))['papers']

spec = importlib.util.spec_from_file_location('build_research_articles', ROOT / 'scripts' / 'build_research_articles.py')
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)

# Checksums of the chatbot's retrieval data (line endings normalised). The research
# articles are built beside this data and must never change it. If the RAG data is
# changed on purpose, update these values in the same commit.
CHATBOT_DATA = {
    'data/mock/tutorials.jsonl': '8459dd5ea4334651ee591c43a43ab8c4f01319ea9748bd20239e82e9d803a9ad',
    'data/mock/sources.jsonl': 'd169a693def0579c986f59b2416d69bcdf2ec96dbb4cc557c7442de87d991f0e',
}
TUTORIALS_SHA256 = '479bdfd29a078d66c9af23e001298c86c910cd6a6c6e8428db44515c37b01e29'


def norm(text):
    return ' '.join(text.split())


def quoted_abstracts(root):
    meta = root.find('.//article-meta')
    return [a for a in meta.findall('abstract') if a.get('abstract-type') in builder.ABSTRACT_TYPES]


def excluded(sec):
    title = norm(''.join(sec.find('title').itertext())) if sec.find('title') is not None else ''
    return sec.get('sec-type') == 'kwd-group' or bool(title and builder.SKIP_SECTIONS.search(title))


def leaf_paragraphs(node, skip=False):
    """Every abstract paragraph with no paragraph inside it, minus keywords and registration notes."""
    for child in node:
        if child.tag == 'sec':
            yield from leaf_paragraphs(child, skip or excluded(child))
        elif child.tag == 'p' and child.find('.//p') is None:
            if not skip and norm(''.join(child.itertext())):
                yield norm(''.join(child.itertext()))
        else:
            yield from leaf_paragraphs(child, skip)


@pytest.mark.parametrize('pmcid', sorted(PAPERS))
def test_quotes_are_the_papers_own_words(pmcid):
    paper = PAPERS[pmcid]
    raw = (ROOT / paper['xml_file']).read_bytes()
    assert hashlib.sha256(raw).hexdigest() == paper['xml_sha256'], 'stored paper XML changed after the build'
    root = ET.fromstring(raw)
    meta = root.find('.//article-meta')
    abstracts = quoted_abstracts(root)
    paragraphs = [p for a in abstracts for p in leaf_paragraphs(a)]
    titles = {norm(''.join(t.itertext())) for a in abstracts for t in a.iter('title')}
    has_highlights = any(a.get('abstract-type') == 'author-highlights' for a in abstracts)

    assert paper['sections'], 'no abstract quoted'
    shown = []
    for section in paper['sections']:
        heading = section['heading']
        if section['group']:
            assert section['group'] in titles, f'group heading not in the paper: {section["group"]!r}'
        if heading == 'Highlights' and 'Highlights' not in titles:
            assert has_highlights, 'labelled Highlights but the paper has no highlights'
        elif heading:
            assert heading in titles or any(p.startswith(heading + ': ') for p in paragraphs), f'heading not in the paper: {heading!r}'
        for block in section['blocks']:
            text = block['text']
            # Each quote is a whole paragraph or bullet of the paper, or the text
            # after its bold lead-in ("Results: ...").
            assert text and any(p == text or p == f'{heading}: {text}' for p in paragraphs), f'not a paragraph of the paper: {text[:80]!r}'
            shown.append((heading, text))

    # Nothing left out: every abstract paragraph is shown.
    for paragraph in paragraphs:
        assert any(paragraph == text or paragraph == f'{heading}: {text}' for heading, text in shown), \
            f'abstract paragraph missing: {paragraph[:80]!r}'

    assert paper['title'] == norm(''.join(meta.find('title-group/article-title').itertext()))
    ids = {a.get('pub-id-type'): norm(a.text or '') for a in meta.findall('article-id')}
    assert paper['doi'] == ids.get('doi') and paper['pmcid'] == pmcid
    assert paper['url'] == f'https://pmc.ncbi.nlm.nih.gov/articles/{pmcid}/'
    licence = meta.find('.//permissions/license')
    assert re.match(r'https?://creativecommons\.org/licenses/by(-nc)?(-nd)?/4\.0/?$', paper['licence']['url'])
    assert paper['licence']['url'] in ET.tostring(licence, encoding='unicode')
    editors = ' '.join(''.join(g.itertext()) for g in meta.iter('contrib-group') if g.get('content-type') == 'editor' or 'ditor' in ''.join(t for r in g.iter('role') for t in r.itertext()))
    authors = ' '.join(''.join(g.itertext()) for g in meta.iter('contrib-group'))
    assert paper['authors'], 'no authors'
    for author in paper['authors']:
        surname = author.split()[-1]
        assert surname in authors and (not editors or surname not in editors), f'not an author: {author}'


def test_every_cited_paper_is_available():
    assert set(builder.referenced_pmc_ids()) == set(PAPERS)


def test_chatbot_data_is_unchanged():
    from backend.mock_data import TUTORIALS
    for path, expected in CHATBOT_DATA.items():
        actual = hashlib.sha256((ROOT / path).read_bytes().replace(b'\r\n', b'\n')).hexdigest()
        assert actual == expected, f'{path} changed'
    tutorials = hashlib.sha256(json.dumps(TUTORIALS, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
    assert tutorials == TUTORIALS_SHA256, 'TUTORIALS in backend/mock_data.py changed'


@pytest.fixture(scope='module')
def client(tmp_path_factory):
    import os
    test_dir = tmp_path_factory.mktemp('carebridge_research')
    os.environ['DATABASE_URL'] = 'sqlite:///' + str(test_dir / 'test.db')
    os.environ['SESSION_SECRET'] = 'automated-test-secret-only'
    from backend.app import app
    with TestClient(app) as c:
        yield c


def test_research_papers_api(client):
    papers = client.get('/api/research-papers').json()
    assert {p['pmcid'] for p in papers} == set(PAPERS)
    assert client.get('/api/research-papers/pmc10949353').json()['title'] == PAPERS['PMC10949353']['title']
    assert client.get('/api/research-papers/PMC1').status_code == 404
