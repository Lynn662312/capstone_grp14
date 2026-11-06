#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
echo "Starting CareBridge academic demo at http://127.0.0.1:8000"
echo "If dependencies are missing: python -m pip install -r backend/requirements.txt"
python -m uvicorn backend.app:app --host 127.0.0.1 --port 8000
