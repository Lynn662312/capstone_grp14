"""Account-owned school workspace data stored in the configured SQL database."""
import json
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field, model_validator
from sqlalchemy import ForeignKey, Integer, Text, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Mapped, mapped_column, Session
from backend.app import Base, User, current_user, db_session

router = APIRouter()


class SchoolWorkspace(Base):
    __tablename__ = 'school_workspaces'
    user_id: Mapped[int] = mapped_column(ForeignKey('users.id'), primary_key=True)
    revision: Mapped[int] = mapped_column(Integer, default=0)
    document: Mapped[str] = mapped_column(Text, default='{}')


class WorkspaceInput(BaseModel):
    revision: int = Field(ge=0)
    profile: dict[str, str] = Field(default_factory=dict, max_length=30)
    saved: dict[Literal['assistant', 'care', 'finance'], list[str]] = Field(default_factory=dict)
    chats: list[dict] = Field(default_factory=list, max_length=200)
    searches: list[str] = Field(default_factory=list, max_length=50)

    @model_validator(mode='after')
    def limit_document(self):
        if len(self.model_dump_json().encode('utf-8')) > 1_000_000:
            raise ValueError('Workspace is too large (maximum 1 MB)')
        if any(len(v) > 200 for v in self.saved.values()):
            raise ValueError('Too many saved items')
        for chat in self.chats:
            if not isinstance(chat.get('id'), str) or not isinstance(chat.get('title'), str) or not isinstance(chat.get('turns'), list):
                raise ValueError('Invalid chat')
            for turn in chat['turns']:
                if not isinstance(turn, dict) or not isinstance(turn.get('question'), str):
                    raise ValueError('Invalid conversation turn')
                response = turn.get('response')
                if not isinstance(response, dict) or not isinstance(response.get('answer'), str):
                    raise ValueError('Invalid conversation response')
                if not isinstance(response.get('citations', []), list):
                    raise ValueError('Invalid citations')
                if any(not isinstance(c, dict) for c in response.get('citations', [])):
                    raise ValueError('Invalid citation')
        return self


def workspace(db, user):
    row = db.get(SchoolWorkspace, user.id)
    if row is None:
        row = SchoolWorkspace(user_id=user.id, revision=0, document='{}')
        db.add(row)
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
        row = db.get(SchoolWorkspace, user.id)
    return row


@router.get('/api/school/workspace')
def get_workspace(response: Response, db: Session = Depends(db_session), user: User = Depends(current_user)):
    response.headers['Cache-Control'] = 'no-store'
    row = workspace(db, user)
    return {**json.loads(row.document), 'revision': row.revision}


@router.put('/api/school/workspace')
def put_workspace(data: WorkspaceInput, response: Response, db: Session = Depends(db_session), user: User = Depends(current_user)):
    response.headers['Cache-Control'] = 'no-store'
    workspace(db, user)
    result = db.execute(update(SchoolWorkspace).where(
        SchoolWorkspace.user_id == user.id, SchoolWorkspace.revision == data.revision
    ).values(document=json.dumps(data.model_dump(exclude={'revision'})), revision=data.revision + 1))
    if result.rowcount != 1:
        db.rollback()
        raise HTTPException(409, 'Saved information changed on another device. Refresh before editing again.')
    db.commit()
    return {'revision': data.revision + 1}
