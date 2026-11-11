"""Refresh the committed API schema without starting services or seeding data."""
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from backend.app import app

def main():
    target = ROOT / 'docs' / 'api' / 'openapi.json'
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(app.openapi(), ensure_ascii=False, indent=2, sort_keys=True) + '\n', encoding='utf-8')
    print(f'Updated {target.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
