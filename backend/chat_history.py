"""Saved chat sessions for signed-in users, listed like a chat app's history.

Each session id is the same 32-hex conversation id the browser already sends
to /api/knowledge/ask, so a saved chat and its follow-up state stay linked.
Titles and messages can describe a person's health, so they are stored with
the same AES-256-GCM field encryption as care logs.
"""
from __future__ import annotations

from datetime import datetime, timezone
import json
from typing import Any, Literal

from fastapi import APIRouter, Depends, HTTPException, Path
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Table, delete, func, insert, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.security_controls import EncryptedText

SESSION_ID = r'^[a-f0-9]{32}$'
MAX_SESSIONS = 200
MAX_MESSAGES = 400
MAX_TITLE = 80
MAX_CONTENT = 8000
MAX_DATA_BYTES = 60_000


def _now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _iso(value: datetime | None) -> str | None:
    return value.isoformat() + 'Z' if value else None


def _title_from(text: str) -> str:
    title = ' '.join(text.split())
    return title if len(title) <= MAX_TITLE else title[:MAX_TITLE - 1].rstrip() + '\u2026'


class ChatMessageIn(BaseModel):
    role: Literal['user', 'assistant']
    content: str = Field(max_length=MAX_CONTENT)
    data: dict[str, Any] | None = None

    @field_validator('data')
    @classmethod
    def limit_data(cls, value):
        if value is not None and len(json.dumps(value, ensure_ascii=False)) > MAX_DATA_BYTES:
            raise ValueError('Message details are too large to save')
        return value


class ChatMessagesIn(BaseModel):
    messages: list[ChatMessageIn] = Field(min_length=1, max_length=4)


class ChatSessionPatch(BaseModel):
    title: str = Field(min_length=1, max_length=MAX_TITLE)


def register_chat_history(app, base, db_session, current_user, clarification_model):
    sessions = Table(
        'chat_sessions', base.metadata,
        Column('id', String(32), primary_key=True),
        Column('user_id', Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True),
        Column('title', EncryptedText, nullable=False),
        Column('created_at', DateTime, nullable=False),
        Column('updated_at', DateTime, nullable=False, index=True),
    )
    messages = Table(
        'chat_messages', base.metadata,
        Column('id', Integer, primary_key=True),
        Column('session_id', String(32), ForeignKey('chat_sessions.id', ondelete='CASCADE'), nullable=False, index=True),
        Column('user_id', Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True),
        Column('role', String(16), nullable=False),
        Column('content', EncryptedText, nullable=False),
        Column('data', EncryptedText, nullable=False, default=''),
        Column('created_at', DateTime, nullable=False),
    )
    router = APIRouter(prefix='/api/chat/sessions', tags=['chat history'])
    session_id_path = Path(pattern=SESSION_ID)

    def owned(db: Session, session_id: str, user_id: int):
        row = db.execute(select(sessions).where(sessions.c.id == session_id, sessions.c.user_id == user_id)).first()
        if not row:
            raise HTTPException(404, 'Chat not found')
        return row

    def summary(row, count: int) -> dict:
        return {'id': row.id, 'title': row.title, 'created_at': _iso(row.created_at),
                'updated_at': _iso(row.updated_at), 'message_count': count}

    @router.get('')
    def list_sessions(db: Session = Depends(db_session), user=Depends(current_user)):
        counts = select(messages.c.session_id, func.count().label('n')).where(
            messages.c.user_id == user.id).group_by(messages.c.session_id).subquery()
        rows = db.execute(
            select(sessions, func.coalesce(counts.c.n, 0).label('n'))
            .outerjoin(counts, counts.c.session_id == sessions.c.id)
            .where(sessions.c.user_id == user.id)
            .order_by(sessions.c.updated_at.desc()).limit(MAX_SESSIONS)
        ).all()
        return [summary(row, row.n) for row in rows]

    @router.get('/{session_id}')
    def get_session(session_id: str = session_id_path, db: Session = Depends(db_session), user=Depends(current_user)):
        row = owned(db, session_id, user.id)
        items = db.execute(select(messages).where(messages.c.session_id == session_id)
                           .order_by(messages.c.id.asc()).limit(MAX_MESSAGES)).all()
        out = summary(row, len(items))
        out['messages'] = []
        for item in items:
            try:
                data = json.loads(item.data) if item.data else None
            except (TypeError, ValueError):
                data = None  # Unreadable or tampered details: show the text only.
            out['messages'].append({'role': item.role, 'content': item.content,
                                    'data': data if isinstance(data, dict) else None,
                                    'created_at': _iso(item.created_at)})
        return out

    @router.post('/{session_id}/messages', status_code=201)
    def add_messages(body: ChatMessagesIn, session_id: str = session_id_path,
                     db: Session = Depends(db_session), user=Depends(current_user)):
        """Append messages; the first save creates the session and names it."""
        now = _now()
        row = db.execute(select(sessions).where(sessions.c.id == session_id)).first()
        if row and row.user_id != user.id:
            raise HTTPException(404, 'Chat not found')
        if not row:
            total = db.scalar(select(func.count()).select_from(sessions).where(sessions.c.user_id == user.id))
            if total >= MAX_SESSIONS:
                raise HTTPException(409, 'Chat history is full. Delete older chats to save new ones.')
            first_user = next((m.content for m in body.messages if m.role == 'user' and m.content.strip()), '')
            try:
                db.execute(insert(sessions).values(id=session_id, user_id=user.id,
                                                   title=_title_from(first_user) or 'New chat',
                                                   created_at=now, updated_at=now))
                db.flush()
            except IntegrityError:
                db.rollback()  # Created by a parallel request; continue if it is ours.
                owned(db, session_id, user.id)
        stored = db.scalar(select(func.count()).select_from(messages).where(messages.c.session_id == session_id))
        if stored + len(body.messages) > MAX_MESSAGES:
            raise HTTPException(409, 'This chat is full. Start a new chat to continue.')
        for message in body.messages:
            db.execute(insert(messages).values(
                session_id=session_id, user_id=user.id, role=message.role, content=message.content,
                data=json.dumps(message.data, ensure_ascii=False) if message.data else '', created_at=now))
        db.execute(update(sessions).where(sessions.c.id == session_id).values(updated_at=now))
        db.commit()
        return summary(owned(db, session_id, user.id), stored + len(body.messages))

    @router.patch('/{session_id}')
    def rename_session(body: ChatSessionPatch, session_id: str = session_id_path,
                       db: Session = Depends(db_session), user=Depends(current_user)):
        owned(db, session_id, user.id)
        title = _title_from(body.title)
        if not title:
            raise HTTPException(422, 'Title cannot be empty')
        db.execute(update(sessions).where(sessions.c.id == session_id).values(title=title))
        db.commit()
        count = db.scalar(select(func.count()).select_from(messages).where(messages.c.session_id == session_id))
        return summary(owned(db, session_id, user.id), count)

    @router.delete('/{session_id}', status_code=204)
    def delete_session(session_id: str = session_id_path, db: Session = Depends(db_session), user=Depends(current_user)):
        owned(db, session_id, user.id)
        db.execute(delete(messages).where(messages.c.session_id == session_id))
        db.execute(delete(sessions).where(sessions.c.id == session_id))
        db.execute(delete(clarification_model).where(clarification_model.conversation_id == session_id,
                                                     clarification_model.user_id == user.id))
        db.commit()

    app.include_router(router)
    return sessions, messages
