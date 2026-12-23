"""Copy the research papers behind the care guides, word for word, for reading.

The care guides cite open-access papers on PubMed Central. This script downloads
each paper's structured XML from Europe PMC and copies its citation details,
licence and abstract into data/articles/research_papers.json. Nothing is
summarised or reworded: every heading, paragraph and bullet is the paper's own
text with only runs of whitespace collapsed. The downloaded XML is kept beside
it (data/articles/pmc/) so the tests can check every quote against the paper.

The chatbot's retrieval data is only read, never written: the paper list comes
from the tutorial sources in backend/mock_data.py and data/mock/sources.jsonl.

    python scripts/build_research_articles.py            # fetch missing papers, rebuild the JSON
    python scripts/build_research_articles.py --refresh  # download every paper again
    python scripts/build_research_articles.py --offline  # rebuild from the stored XML only
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
import time
import urllib.request
import xml.etree.ElementTree as ET
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

OUT_DIR = ROOT / 'data' / 'articles'
XML_DIR = OUT_DIR / 'pmc'
OUT_FILE = OUT_DIR / 'research_papers.json'
FULLTEXT_URL = 'https://www.ebi.ac.uk/europepmc/webservices/rest/{pmcid}/fullTextXML'
XLINK = '{http://www.w3.org/1999/xlink}href'
PMC_ID = re.compile(r'PMC\d+')

# Abstracts that are part of the paper's summary. Graphical abstracts and
# similar are left out because they are images.
ABSTRACT_TYPES = {None, 'author-highlights', 'summary', 'plain-language-summary', 'executive-summary', 'precis', 'key-points'}
# Abstract sections that are administrative rather than findings.
SKIP_SECTIONS = re.compile(r'^(supplementary|trial registration|registration|funding|prospero|systematic review registration)', re.I)
CONCLUSION = re.compile(r'conclu|implication|interpretation', re.I)


def normalise(text: str) -> str:
    """Collapse runs of whitespace; the characters themselves are kept as published."""
    return ' '.join(text.split())


def text_of(node) -> str:
    return normalise(''.join(node.itertext())) if node is not None else ''


def referenced_pmc_ids() -> list[str]:
    """PMC ids the chatbot's data cites, read without changing anything."""
    from backend.mock_data import TUTORIALS
    ids = {m.group(0) for t in TUTORIALS for m in [PMC_ID.search(t.get('source') or '')] if m}
    with (ROOT / 'data' / 'mock' / 'sources.jsonl').open(encoding='utf-8-sig') as f:
        for line in f:
            if line.strip():
                m = PMC_ID.search(json.loads(line).get('url') or '')
                if m:
                    ids.add(m.group(0))
    return sorted(ids, key=lambda i: int(i[3:]))


def download(pmcid: str) -> bytes:
    request = urllib.request.Request(FULLTEXT_URL.format(pmcid=pmcid), headers={'User-Agent': 'CareBridge research article builder'})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(request, timeout=90) as response:
                body = response.read()
            ET.fromstring(body)  # refuse anything that is not XML
            return body
        except Exception as exc:  # noqa: BLE001 - retried, then reported
            if attempt == 3:
                raise RuntimeError(f'{pmcid}: download failed ({exc})') from exc
            time.sleep(3 * (attempt + 1))
    raise AssertionError('unreachable')


def list_items(p) -> list[str]:
    items = []
    for item in p.iter('list-item'):
        inner = item.find('p')
        items.append(text_of(inner if inner is not None else item))
    return [i for i in items if i]


def blocks_of(sec) -> list[dict]:
    blocks = []
    for child in sec:
        if child.tag == 'p':
            if child.find('.//list') is not None:
                blocks.extend({'type': 'item', 'text': t} for t in list_items(child))
            elif text_of(child):
                blocks.append({'type': 'paragraph', 'text': text_of(child)})
        elif child.tag == 'list':
            blocks.extend({'type': 'item', 'text': text_of(i.find('p') if i.find('p') is not None else i)} for i in child.iter('list-item'))
    return blocks


def sections_of(abstract, kind_hint: str | None) -> tuple[list[dict], list[str]]:
    sections, keywords = [], []

    def add(heading, blocks, group=None):
        if not blocks:
            return
        if kind_hint == 'highlights' or (group and group.lower().startswith('what this paper adds')):
            kind = 'highlights'
        elif heading and CONCLUSION.search(heading):
            kind = 'conclusion'
        else:
            kind = 'abstract'
        sections.append({'heading': heading, 'group': group, 'kind': kind, 'blocks': blocks})

    def walk(node, group=None):
        loose = []
        for child in node:
            if child.tag == 'sec':
                title = text_of(child.find('title'))
                if child.get('sec-type') == 'kwd-group':
                    text = text_of(child)
                    keywords.extend(k.strip() for k in re.sub(r'^Keywords:\s*', '', text, flags=re.I).split(',') if k.strip())
                    continue
                if title and SKIP_SECTIONS.search(title):
                    continue
                if child.find('sec') is not None:
                    walk(child, group=title)
                else:
                    add(title or None, blocks_of(child), group)
            elif child.tag == 'p':
                first = child[0] if len(child) else None
                lead = (child.text or '').strip()
                if first is not None and first.tag == 'bold' and not lead and text_of(first).endswith(':'):
                    # "<bold>Results:</bold> Our review identified..." in one paragraph.
                    heading = text_of(first)[:-1].strip()
                    rest = normalise((first.tail or '') + ''.join(''.join(c.itertext()) + (c.tail or '') for c in list(child)[1:]))
                    add(heading, [{'type': 'paragraph', 'text': rest}], group)
                elif child.find('.//list') is not None:
                    loose.extend({'type': 'item', 'text': t} for t in list_items(child))
                elif text_of(child):
                    loose.append({'type': 'paragraph', 'text': text_of(child)})
        if loose:
            add('Highlights' if kind_hint == 'highlights' else None, loose, group)

    walk(abstract)
    return sections, keywords


def licence_of(meta) -> dict:
    lic = meta.find('.//permissions/license')
    url = ''
    if lic is not None:
        url = lic.get(XLINK) or ''
        if not url:
            link = lic.find('.//ext-link')
            url = link.get(XLINK) if link is not None else ''
        if not url:
            m = re.search(r'https?://creativecommons\.org/licenses/[a-z-]+/\d\.\d/?', text_of(lic))
            url = m.group(0) if m else ''
    m = re.search(r'creativecommons\.org/licenses/([a-z-]+)/(\d\.\d)', url)
    label = f'CC {m.group(1).upper()} {m.group(2)}' if m else ''
    return {'label': label, 'url': url, 'statement': text_of(lic),
            'copyright': text_of(meta.find('.//permissions/copyright-statement'))}


def paper_from_xml(pmcid: str, raw: bytes) -> dict:
    root = ET.fromstring(raw)
    meta = root.find('.//article-meta')
    ids = {a.get('pub-id-type'): normalise(a.text or '') for a in meta.findall('article-id')}
    authors = []
    for group in meta.iter('contrib-group'):
        if group.get('content-type') not in (None, 'author', 'authors'):
            continue  # e.g. the journal's editors
        for contrib in group.findall('contrib'):
            if contrib.get('contrib-type') not in (None, 'author') or 'editor' in text_of(contrib.find('role')).lower():
                continue
            name = contrib.find('name')
            if name is not None:
                authors.append(normalise(f"{text_of(name.find('given-names'))} {text_of(name.find('surname'))}"))
            elif contrib.find('collab') is not None:
                authors.append(text_of(contrib.find('collab')))
    years = [d.findtext('year') for d in meta.findall('pub-date') if d.findtext('year')]
    sections, keywords = [], []
    for abstract in meta.findall('abstract'):
        kind = abstract.get('abstract-type')
        if kind not in ABSTRACT_TYPES:
            continue
        found, kw = sections_of(abstract, 'highlights' if kind == 'author-highlights' else None)
        sections.extend(found)
        keywords.extend(kw)
    return {
        'pmcid': pmcid,
        'pmid': ids.get('pmid', ''),
        'doi': ids.get('doi', ''),
        'title': text_of(meta.find('title-group/article-title')),
        'authors': authors,
        'journal': text_of(root.find('.//journal-meta//journal-title')),
        'year': min(years) if years else '',
        'volume': normalise(meta.findtext('volume') or ''),
        'issue': normalise(meta.findtext('issue') or ''),
        'pages': normalise(meta.findtext('elocation-id') or meta.findtext('fpage') or ''),
        'url': f'https://pmc.ncbi.nlm.nih.gov/articles/{pmcid}/',
        'licence': licence_of(meta),
        'keywords': keywords,
        'sections': sections,
        'xml_file': f'data/articles/pmc/{pmcid}.xml',
        'xml_sha256': hashlib.sha256(raw).hexdigest(),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--refresh', action='store_true', help='download every paper again')
    parser.add_argument('--offline', action='store_true', help='use only the stored XML')
    args = parser.parse_args()
    XML_DIR.mkdir(parents=True, exist_ok=True)
    previous = json.loads(OUT_FILE.read_text(encoding='utf-8')) if OUT_FILE.exists() else {'papers': {}}
    papers, problems = {}, []
    for pmcid in referenced_pmc_ids():
        path = XML_DIR / f'{pmcid}.xml'
        fetched = previous['papers'].get(pmcid, {}).get('fetched', '')
        if args.refresh or not path.exists():
            if args.offline:
                problems.append(f'{pmcid}: no stored XML')
                continue
            print(f'downloading {pmcid}')
            path.write_bytes(download(pmcid))
            fetched = date.today().isoformat()
        paper = paper_from_xml(pmcid, path.read_bytes())
        paper['fetched'] = fetched or date.today().isoformat()
        if not paper['sections']:
            problems.append(f'{pmcid}: no abstract found')
        if not paper['licence']['url']:
            problems.append(f'{pmcid}: no open licence found')
        papers[pmcid] = paper
        print(f"{pmcid}: {len(paper['sections'])} sections, {paper['licence']['label'] or 'no licence'} - {paper['title'][:70]}")
    OUT_FILE.write_text(json.dumps({
        'about': 'Citation, licence and abstract of each paper the care guides cite, copied word for word from Europe PMC. '
                 'Built by scripts/build_research_articles.py; do not edit by hand.',
        'papers': papers,
    }, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
    for problem in problems:
        print('problem:', problem, file=sys.stderr)
    return 1 if problems else 0


if __name__ == '__main__':
    raise SystemExit(main())
