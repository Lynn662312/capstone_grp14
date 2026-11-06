"""Offline BGE-M3 indexing and exact search over shareable synthetic methods."""
from __future__ import annotations
import hashlib, json, os
from functools import lru_cache
from pathlib import Path
from typing import Any

import numpy as np
from sqlalchemy import create_engine, text
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / '.env')
os.environ.setdefault('HF_HOME', str(ROOT / '.model_cache'))
MODEL = 'BAAI/bge-m3'
REVISION = '5617a9f61b028005a4858fdac845db406aefb181'
DIMENSION = 1024
DATA = ROOT / 'data/mock/tutorials.jsonl'
EXPORT = ROOT / 'data/embeddings/bge_m3_methods.jsonl'


def methods():
    selected = {}
    with DATA.open(encoding='utf-8-sig') as f:
        for line in f:
            if line.strip():
                row = json.loads(line)
                if row.get('scenario_id') == 'general':
                    key = row['method_id']
                    if key in selected:
                        raise ValueError(f'Duplicate general method: {key}')
                    selected[key] = row
    if len(selected) != 50:
        raise ValueError(f'Expected 50 canonical methods, found {len(selected)}')
    return list(selected.values())


def passage(row):
    return '\n'.join([f"Topic: {row['category']}", f"Symptom: {row['suitable_when']}",
        f"Care method: {row['title']}", 'Steps: ' + ' '.join(row['care_steps'])])


def digest(row):
    return hashlib.sha256(passage(row).encode('utf-8')).hexdigest()


@lru_cache(maxsize=1)
def model():
    from sentence_transformers import SentenceTransformer
    return SentenceTransformer(MODEL, revision=REVISION, device=os.getenv('EMBEDDING_DEVICE', 'cpu'))


def generate():
    items = methods()
    vectors = model().encode([passage(x) for x in items], batch_size=4,
        normalize_embeddings=True, show_progress_bar=True, convert_to_numpy=True)
    EXPORT.parent.mkdir(parents=True, exist_ok=True)
    temp = EXPORT.with_suffix('.tmp')
    with temp.open('w', encoding='utf-8', newline='\n') as f:
        for row, vector in zip(items, vectors):
            f.write(json.dumps({'method_id':row['method_id'], 'model':MODEL, 'revision':REVISION,
                'dimension':DIMENSION,'text_sha256':digest(row),'embedding':vector.tolist()},ensure_ascii=False)+'\n')
    temp.replace(EXPORT)
    print(f'Exported {len(items)} vectors to {EXPORT}')


def validated_export():
    with EXPORT.open(encoding='utf-8') as f:
        exported = [json.loads(line) for line in f if line.strip()]
    canonical = {x['method_id']:x for x in methods()}
    if len(exported) != len(canonical) or len({x['method_id'] for x in exported}) != len(canonical):
        raise ValueError('Vector count or IDs do not match current methods; regenerate vectors')
    for record in exported:
        if (record['method_id'] not in canonical or record['model'] != MODEL or record['revision'] != REVISION
            or record['dimension'] != DIMENSION or record['text_sha256'] != digest(canonical[record['method_id']])):
            raise ValueError('Embedding metadata is stale or incompatible; regenerate vectors')
        vector = np.asarray(record['embedding'], dtype=np.float32)
        if vector.shape != (DIMENSION,) or not np.isfinite(vector).all() or not np.linalg.norm(vector):
            raise ValueError('Invalid vector')
    return [(canonical[r['method_id']], r['embedding']) for r in exported]


@lru_cache(maxsize=1)
def database_engine():
    url = os.environ.get('DATABASE_URL')
    if not url:
        raise ValueError('Set DATABASE_URL in .env before importing vectors')
    return create_engine(url, pool_pre_ping=True)


def install():
    rows=validated_export()
    engine=database_engine()
    with engine.begin() as conn:
        conn.execute(text('CREATE TABLE IF NOT EXISTS care_method_vectors (method_id VARCHAR(32) PRIMARY KEY, model VARCHAR(100) NOT NULL, revision VARCHAR(80) NOT NULL, text_hash VARCHAR(64) NOT NULL, payload TEXT NOT NULL, embedding vector(1024) NOT NULL)'))
        for item, vector in rows:
            conn.execute(text('''INSERT INTO care_method_vectors(method_id,model,revision,text_hash,payload,embedding)
                VALUES(:id,:model,:revision,:hash,:payload,CAST(:embedding AS vector))
                ON CONFLICT (method_id) DO UPDATE SET model=excluded.model, revision=excluded.revision,
                text_hash=excluded.text_hash, payload=excluded.payload, embedding=excluded.embedding'''),
                {'id':item['method_id'],'model':MODEL,'revision':REVISION,'hash':digest(item),
                 'payload':json.dumps(item,ensure_ascii=False),'embedding':json.dumps(vector)})
    print(f'Imported {len(rows)} method vectors into local database')


def search(question: str, limit=3):
    query = model().encode([question], normalize_embeddings=True, convert_to_numpy=True)[0]
    engine = database_engine()
    expected = {x['method_id']: digest(x) for x in methods()}
    with engine.connect() as conn:
        metadata = conn.execute(text('SELECT method_id, model, revision, text_hash FROM care_method_vectors')).all()
        if len(metadata) != len(expected) or any(r.model != MODEL or r.revision != REVISION or expected.get(r.method_id) != r.text_hash for r in metadata):
            raise ValueError('Database vectors are missing or stale; regenerate and import')
        rows = conn.execute(text("""SELECT payload, 1 - (embedding <=> CAST(:query AS vector)) AS score
             FROM care_method_vectors ORDER BY embedding <=> CAST(:query AS vector) LIMIT :lim"""),
             {'query':json.dumps(query.tolist()),'lim':limit}).all()
    return [(float(r.score), json.loads(r.payload)) for r in rows]
