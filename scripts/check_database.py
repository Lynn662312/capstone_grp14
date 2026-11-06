"""Read-only connection check and rolled-back write probe; no credentials printed."""
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from sqlalchemy import select, text
from backend.app import engine, User, Resource, Circle

with engine.connect() as connection:
    print('Database:', connection.execute(text('SELECT current_database()')).scalar_one())
    print('User:', connection.execute(text('SELECT current_user')).scalar_one())
    print('Server:', connection.execute(text('SELECT version()')).scalar_one())
    print('Tables:', ', '.join(connection.execute(text(
        "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename"
    )).scalars()))
    connection.execute(text('CREATE TEMP TABLE carebridge_connection_probe (value text)'))
    connection.execute(text("INSERT INTO carebridge_connection_probe VALUES ('write-read-ok')"))
    assert connection.execute(text('SELECT value FROM carebridge_connection_probe')).scalar_one() == 'write-read-ok'
    connection.rollback()
    print('Write/read transaction: PASS (rolled back)')
