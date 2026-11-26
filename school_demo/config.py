"""Configure the school process before importing the shared backend."""
import os
import secrets
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent


def configure():
    # Never inherit the other site's root .env file.
    load_dotenv(ROOT / '.env')
    os.environ['PYTHON_DOTENV_DISABLED'] = 'true'
    runtime = ROOT / 'runtime'
    runtime.mkdir(exist_ok=True)
    database_url = os.getenv('SCHOOL_DATABASE_URL', 'sqlite:///' + (runtime / 'school.db').as_posix())
    for prefix in ('postgres://', 'postgresql://'):
        if database_url.startswith(prefix):
            database_url = 'postgresql+psycopg://' + database_url[len(prefix):]
            break
    hosted = os.getenv('SCHOOL_HOSTED', 'false').lower() == 'true'
    if hosted and not database_url.startswith('postgresql+psycopg://'):
        raise RuntimeError('Hosted school app requires SCHOOL_DATABASE_URL pointing to a dedicated PostgreSQL database')
    if database_url.startswith('postgresql+psycopg://'):
        # Keep all account tables out of Supabase's public Data API schema.
        from sqlalchemy import create_engine, text
        from sqlalchemy.engine import make_url
        bootstrap = create_engine(database_url, pool_pre_ping=True)
        try:
            with bootstrap.begin() as connection:
                if not connection.scalar(text("SELECT to_regnamespace('school_private')")):
                    connection.execute(text('CREATE SCHEMA school_private'))
                    connection.execute(text('REVOKE ALL ON SCHEMA school_private FROM PUBLIC'))
        finally:
            bootstrap.dispose()
        url = make_url(database_url)
        database_url = url.update_query_dict({'options': '-csearch_path=school_private'}).render_as_string(hide_password=False)
    os.environ['DATABASE_URL'] = database_url
    secret = os.getenv('SCHOOL_SESSION_SECRET') or os.getenv('SESSION_SECRET')
    if hosted and (not secret or len(secret) < 32):
        raise RuntimeError('Set a stable SCHOOL_SESSION_SECRET of at least 32 characters')
    if not secret:
        secret_file = runtime / 'session-secret'
        if not secret_file.exists():
            secret_file.write_text(secrets.token_urlsafe(48), encoding='utf-8')
        secret = secret_file.read_text(encoding='utf-8').strip()
    os.environ['SESSION_SECRET'] = secret
    os.environ['DEMO_SEED'] = os.getenv('SCHOOL_DEMO_SEED', 'false' if hosted else 'true')
    os.environ['EMBEDDING_SEARCH'] = 'false'
    for key in ('LLM_API_KEY', 'LLM_BASE_URL', 'LLM_MODEL'):
        os.environ[key] = ''  # TDS chat is mock-only, even if keys exist in the environment.
