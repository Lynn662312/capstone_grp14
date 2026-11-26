"""Memora school prototype served independently of the CareBridge site."""

from contextlib import asynccontextmanager
from pathlib import Path
import os

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from school_demo.config import configure

configure()

from backend.app import app as carebridge
from backend.app import seed_demo, SessionLocal, Knowledge, TUTORIALS, engine
from school_demo.storage import router as storage_router
from sqlalchemy import select, event

# Session poolers may ignore startup options. Set the schema on each connection.
if engine.dialect.name == 'postgresql':
    @event.listens_for(engine, 'connect')
    def set_school_schema(connection, _record):
        previous = connection.autocommit
        connection.autocommit = True
        try:
            with connection.cursor() as cursor:
                cursor.execute('SET search_path TO school_private')
        finally:
            connection.autocommit = previous

STATIC = Path(__file__).resolve().parent / "frontend"
AUTH_PATHS = {"/api/auth/login", "/api/auth/register", "/api/auth/me"}


@asynccontextmanager
async def lifespan(app: FastAPI):
    seed_demo()
    # Keep the existing knowledge content without creating public demo accounts.
    with SessionLocal() as db:
        for tutorial in TUTORIALS:
            if not db.scalar(select(Knowledge).where(Knowledge.source == tutorial['source'], Knowledge.title == tutorial['title'])):
                db.add(Knowledge(**tutorial, reviewed=False, demo=True))
        db.commit()
    yield


app = FastAPI(title="Memora school demo", lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)

app.include_router(storage_router)

# Reuse the existing account handlers and their validation, database and token dependencies.
SHARED_PATHS = AUTH_PATHS | {"/api/health", "/api/knowledge/ask"}
app.router.routes.extend(route for route in carebridge.routes if getattr(route, "path", None) in SHARED_PATHS)


@app.get("/api/school/config")
def school_config():
    return {"external_ai": bool(os.getenv("LLM_API_KEY", "").strip()), "demo_login": os.getenv("DEMO_SEED") == "true"}


@app.get("/")
def home():
    return FileResponse(STATIC / "index.html")


app.mount("/school-assets", StaticFiles(directory=STATIC), name="school-assets")
