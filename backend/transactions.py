"""Write transactions shared by the care and scheduling services."""

from sqlalchemy import inspect, select, update
from sqlalchemy.orm import Session


def write_transaction(db: Session):
    """Commit on success and roll back on failure, including prior permission reads."""
    # Authentication may already have started this request's transaction.
    return db.get_transaction() or db.begin()


def locked_row(db: Session, model, *conditions):
    """Read the latest matching row while holding a write lock until the transaction ends."""
    if db.get_bind().dialect.name == "sqlite":
        # SQLite has no SELECT FOR UPDATE. Take its write lock before reading the row.
        key, = inspect(model).primary_key
        db.execute(update(model).where(*conditions).values({key: key})
                   .execution_options(synchronize_session=False))
    query = select(model).where(*conditions).with_for_update().execution_options(populate_existing=True)
    return db.scalar(query)
