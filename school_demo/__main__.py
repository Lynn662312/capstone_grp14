"""Run from the repository root: python -m school_demo."""
import argparse

import uvicorn

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description="Taylor's Design School / Memora")
    parser.add_argument('--port', type=int, default=8765)
    parser.add_argument('--host', default='127.0.0.1')
    parser.add_argument('--reload', action='store_true')
    args = parser.parse_args()
    print(f'Open http://{args.host}:{args.port} (Ctrl+C to stop)', flush=True)
    uvicorn.run('school_demo.app:app', host=args.host, port=args.port, reload=args.reload)
