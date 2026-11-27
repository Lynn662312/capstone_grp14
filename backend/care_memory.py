"""Scoped conversational memory and confirmed preferences for the care assistant."""

from datetime import datetime, timedelta, timezone
import re
from secrets import token_hex
from typing import Literal, get_args

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import (
    JSON, Column, DateTime, ForeignKey, Index, Integer, MetaData, String,
    Table, Text, delete, insert, select, update,
)
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.facility_directory import Availability, CITY_ALIASES, Language, STATE_ALIASES, Service, normalize


THREAD_ID = r'^[A-Za-z0-9_-]{1,64}$'
THREAD_TTL = timedelta(days=7)
SUMMARY_TTL = timedelta(days=30)
DRAFT_TTL = timedelta(minutes=30)
MAX_TURN_PAIRS = 3
MAX_QUESTION = 1000
MAX_ANSWER = 1600
MAX_SUMMARY = 1200
PRIVATE_QUESTION = 'The user queried authorized care information.'
PRIVATE_ANSWER = 'The assistant showed care information from local records.'
PreferenceValue = str | int | float | bool
PreferenceKey = Literal[
    'language', 'city', 'max_budget', 'service', 'facility_language',
    'min_rating', 'availability', 'wheelchair', 'transport',
]

metadata = MetaData()
thread_turns = Table(
    'care_assistant_turns', metadata,
    Column('id', Integer, primary_key=True),
    Column('user_id', Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
    Column('scope', String(40), nullable=False),
    Column('thread_id', String(64), nullable=False),
    Column('question', Text, nullable=False),
    Column('answer', Text, nullable=False),
    Column('created_at', DateTime, nullable=False),
    Index('ix_care_turns_user_scope_thread_id', 'user_id', 'scope', 'thread_id', 'id'),
)
summaries = Table(
    'care_assistant_summaries', metadata,
    Column('user_id', Integer, ForeignKey('users.id', ondelete='CASCADE'), primary_key=True),
    Column('scope', String(40), primary_key=True),
    Column('summary', Text, nullable=False),
    Column('updated_at', DateTime, nullable=False),
)
preferences = Table(
    'care_assistant_preferences', metadata,
    Column('user_id', Integer, ForeignKey('users.id', ondelete='CASCADE'), primary_key=True),
    Column('key', String(32), primary_key=True),
    Column('value', JSON, nullable=False),
    Column('updated_at', DateTime, nullable=False),
)
preference_drafts = Table(
    'care_assistant_preference_drafts', metadata,
    Column('id', String(32), primary_key=True),
    Column('user_id', Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True),
    Column('key', String(32), nullable=False),
    Column('value', JSON, nullable=False),
    Column('expires_at', DateTime, nullable=False),
    Column('confirmed_at', DateTime),
)


class PreferenceDraftInput(BaseModel):
    key: PreferenceKey
    value: PreferenceValue


class PreferenceEditInput(BaseModel):
    value: PreferenceValue


def _now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _scope(circle_id: int | None) -> str:
    return f'circle:{circle_id}' if circle_id is not None else 'general'


def _validate_thread(thread_id: str) -> None:
    if not re.fullmatch(THREAD_ID, thread_id):
        raise HTTPException(422, 'Invalid assistant thread identifier')


def _thread_filter(user_id: int, scope: str, thread_id: str):
    return (thread_turns.c.user_id == user_id, thread_turns.c.scope == scope,
            thread_turns.c.thread_id == thread_id)


def load_memory(db: Session, user_id: int, thread_id: str | None = None,
                circle_id: int | None = None) -> dict:
    """Read one authorized scope. Callers resolve circle membership before calling."""
    scope = _scope(circle_id)
    now = _now()
    recent = []
    if thread_id is not None:
        _validate_thread(thread_id)
        rows = db.execute(
            select(thread_turns.c.question, thread_turns.c.answer)
            .where(*_thread_filter(user_id, scope, thread_id), thread_turns.c.created_at >= now - THREAD_TTL)
            .order_by(thread_turns.c.id.desc()).limit(MAX_TURN_PAIRS)
        ).all()
        for question, answer in reversed(rows):
            recent.extend(({'role': 'user', 'content': question}, {'role': 'assistant', 'content': answer}))
    summary = db.scalar(select(summaries.c.summary).where(
        summaries.c.user_id == user_id, summaries.c.scope == scope,
        summaries.c.updated_at >= now - SUMMARY_TTL,
    ))
    saved = db.execute(select(preferences.c.key, preferences.c.value).where(
        preferences.c.user_id == user_id,
    )).all()
    return {'recent': recent, 'summary': summary or '', 'preferences': dict(saved)}


def append_turn(db: Session, user_id: int, thread_id: str, circle_id: int | None,
                question: str, answer: str, *, private_result: bool = False, commit: bool = True) -> None:
    """Record one exchange. Replace sensitive tool turns with context placeholders."""
    _validate_thread(thread_id)
    scope = _scope(circle_id)
    now = _now()
    if private_result:
        question, answer = PRIVATE_QUESTION, PRIVATE_ANSWER
    db.execute(insert(thread_turns).values(
        user_id=user_id, scope=scope, thread_id=thread_id,
        question=question[:MAX_QUESTION], answer=answer[:MAX_ANSWER], created_at=now,
    ))
    current_thread = _thread_filter(user_id, scope, thread_id)
    latest_ids = (select(thread_turns.c.id).where(*current_thread)
                  .order_by(thread_turns.c.id.desc()).limit(MAX_TURN_PAIRS))
    db.execute(delete(thread_turns).where(*current_thread, thread_turns.c.id.not_in(latest_ids)))
    db.execute(delete(thread_turns).where(thread_turns.c.user_id == user_id,
                                          thread_turns.c.created_at < now - THREAD_TTL))
    if commit:
        db.commit()


def _write_row(db: Session, table: Table, identity: dict, fields: dict) -> None:
    filters = [table.c[key] == value for key, value in identity.items()]
    if db.execute(update(table).where(*filters).values(**fields)).rowcount:
        return
    try:
        with db.begin_nested():
            db.execute(insert(table).values(**identity, **fields))
    except IntegrityError:
        # Another request created the same key between our update and insert.
        if not db.execute(update(table).where(*filters).values(**fields)).rowcount:
            raise


def set_summary(db: Session, user_id: int, circle_id: int | None, summary: str, *, commit: bool = True) -> None:
    """Save a bounded summary of eligible conversation content, with a 30-day lifetime."""
    bounded = summary.strip()[:MAX_SUMMARY]
    if not bounded:
        return
    now = _now()
    _write_row(db, summaries, {'user_id': user_id, 'scope': _scope(circle_id)},
               {'summary': bounded, 'updated_at': now})
    db.execute(delete(summaries).where(summaries.c.user_id == user_id,
                                        summaries.c.updated_at < now - SUMMARY_TTL))
    if commit:
        db.commit()


def _preference_value(key: str, value: PreferenceValue) -> PreferenceValue:
    choices = {
        'language': ('en', 'zh', 'ms'),
        'facility_language': get_args(Language),
        'service': get_args(Service),
        'availability': get_args(Availability),
    }
    if key in choices and isinstance(value, str) and value in choices[key]:
        return value
    if key == 'city' and isinstance(value, str) and len(value) <= 80:
        place = normalize(value)
        for options in (CITY_ALIASES, STATE_ALIASES):
            for name, aliases in options.items():
                if place in (normalize(name), *(normalize(alias) for alias in aliases)):
                    return name.title()
    if key == 'max_budget' and type(value) is int and 0 <= value <= 100_000_000:
        return value
    if key == 'min_rating' and type(value) in (int, float) and 1 <= value <= 5:
        return value
    if key in ('wheelchair', 'transport') and type(value) is bool:
        return value
    raise HTTPException(422, 'Unsupported assistant preference or value')


def prepare_preference(db: Session, user_id: int, key: str, value: PreferenceValue, *, commit: bool = True) -> dict:
    """Create an expiring confirmation draft without changing saved preferences."""
    valid_value = _preference_value(key, value)
    now = _now()
    draft = {'id': token_hex(16), 'key': key, 'value': valid_value}
    db.execute(delete(preference_drafts).where(preference_drafts.c.user_id == user_id,
                                                preference_drafts.c.expires_at <= now))
    db.execute(insert(preference_drafts).values(**draft, user_id=user_id, expires_at=now + DRAFT_TTL))
    if commit:
        db.commit()
    return draft


def confirm_preference(db: Session, user_id: int, draft_id: str) -> dict:
    filters = (preference_drafts.c.id == draft_id, preference_drafts.c.user_id == user_id)
    now = _now()
    # Claim before reading: expiry cleanup or a concurrent confirmation may have won.
    claimed = db.execute(update(preference_drafts).where(
        *filters, preference_drafts.c.confirmed_at.is_(None), preference_drafts.c.expires_at > now,
    ).values(confirmed_at=now))
    draft = db.execute(select(preference_drafts).where(*filters)).mappings().one_or_none()
    if draft is None:
        raise HTTPException(404, 'Preference draft not found')
    if draft['expires_at'] <= now:
        raise HTTPException(410, 'Preference draft expired')
    fields = {'key': draft['key'], 'value': draft['value']}
    if claimed.rowcount:
        _write_row(db, preferences, {'user_id': user_id, 'key': fields['key']},
                   {'value': fields['value'], 'updated_at': now})
    db.commit()
    return fields


def register_memory(app, base, db_session, current_user, agent_member) -> None:
    """Register schema metadata and authenticated CRUD routes on the existing application."""
    for table in (thread_turns, summaries, preferences, preference_drafts):
        if table.name not in base.metadata.tables:
            table.to_metadata(base.metadata)

    router = APIRouter(prefix='/api/assistant/memory', tags=['assistant memory'])

    @router.get('')
    def get_memory(thread_id: str | None = Query(default=None, pattern=THREAD_ID),
                   circle_id: int | None = Query(default=None, gt=0),
                   db: Session = Depends(db_session), user=Depends(current_user)):
        if circle_id is not None:
            agent_member(db, circle_id, user)
        return load_memory(db, user.id, thread_id, circle_id)

    @router.delete('/thread/{thread_id}')
    def clear_thread(thread_id: str, circle_id: int | None = Query(default=None, gt=0),
                     db: Session = Depends(db_session), user=Depends(current_user)):
        _validate_thread(thread_id)
        if circle_id is not None:
            agent_member(db, circle_id, user)
        result = db.execute(delete(thread_turns).where(*_thread_filter(user.id, _scope(circle_id), thread_id)))
        db.commit()
        return {'deleted': bool(result.rowcount)}

    @router.delete('/summary')
    def clear_summary(circle_id: int | None = Query(default=None, gt=0),
                      db: Session = Depends(db_session), user=Depends(current_user)):
        if circle_id is not None:
            agent_member(db, circle_id, user)
        result = db.execute(delete(summaries).where(summaries.c.user_id == user.id,
                                                    summaries.c.scope == _scope(circle_id)))
        db.commit()
        return {'deleted': bool(result.rowcount)}

    @router.post('/preferences/drafts')
    def draft_preference(request: PreferenceDraftInput, db: Session = Depends(db_session),
                         user=Depends(current_user)):
        return prepare_preference(db, user.id, request.key, request.value)

    @router.post('/preferences/drafts/{draft_id}/confirm')
    def apply_preference(draft_id: str, db: Session = Depends(db_session), user=Depends(current_user)):
        return confirm_preference(db, user.id, draft_id)

    @router.patch('/preferences/{key}')
    def edit_preference(key: PreferenceKey, request: PreferenceEditInput,
                        db: Session = Depends(db_session), user=Depends(current_user)):
        value = _preference_value(key, request.value)
        result = db.execute(update(preferences).where(
            preferences.c.user_id == user.id, preferences.c.key == key,
        ).values(value=value, updated_at=_now()))
        if not result.rowcount:
            raise HTTPException(404, 'Save this preference before editing it')
        db.commit()
        return {'key': key, 'value': value}

    @router.delete('/preferences/{key}')
    def delete_preference(key: PreferenceKey, db: Session = Depends(db_session), user=Depends(current_user)):
        result = db.execute(delete(preferences).where(preferences.c.user_id == user.id,
                                                     preferences.c.key == key))
        db.commit()
        return {'deleted': bool(result.rowcount)}

    app.include_router(router)
