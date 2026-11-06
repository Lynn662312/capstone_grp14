import argparse
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from backend.embedding import generate, install, search

p=argparse.ArgumentParser(description='Create, import, or search CareBridge BGE-M3 vectors')
p.add_argument('action', choices=['generate','import','search'])
p.add_argument('question', nargs='?')
a=p.parse_args()
if a.action=='generate': generate()
elif a.action=='import': install()
elif a.question:
    for score,item in search(a.question): print(f"{score:.3f} {item['method_id']} {item['title']} — {item['source_url']}")
else: p.error('search requires a question')
