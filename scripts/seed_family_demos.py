"""Import isolated fictional caregiver accounts and histories."""

import argparse
from datetime import date, timedelta
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from sqlalchemy import ForeignKey, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Mapped, mapped_column

from backend.app import (
    Base, CareLog, Circle, DemoFamilySeed, Membership, PatientProfile,
    SessionLocal, User, initialize_schema, pass_hash,
)


SEEDS = [
    ('sleep', 'family.sleep@demo.local', 'EVAL-P036'),
    ('bathing', 'family.bathing@demo.local', 'EVAL-P016'),
    ('repetition', 'family.repetition@demo.local', 'EVAL-P006'),
]
RECENT_STATUS = {
    'sleep': (
        ('MockMed-S (fictional label) recorded this morning.', 'Woke twice at night and returned to bed after reassurance.'),
        ('昨天记录了 MockMed-S（虚构药品标签）。', '凌晨醒来一次，在卧室里来回走动。'),
        ('', 'Pesakit terjaga awal dan bertanya waktu beberapa kali.'),
    ),
    'bathing': (
        ('Catatan pagi menyenaraikan MockMed-B (label rekaan).', 'Pesakit enggan mandi pada waktu pagi dan berehat selepas itu.'),
        ('', 'Asked to pause while preparing for a bath and later chose to wash at the sink.'),
        ('记录中列有 MockMed-B（虚构药品标签）。', '洗澡前感到不安，稍后平静下来。'),
    ),
    'repetition': (
        ('今天记录了 MockMed-R（虚构药品标签）。', '午饭后多次询问家属几点回家。'),
        ('MockMed-R (fictional label) was listed in the evening log.', 'Asked when the family visit would happen three times.'),
        ('', 'Pesakit mengulang soalan tentang jadual makan tengah hari.'),
    ),
}


class DemoRecentStatusSeed(Base):
    """Persist this optional import independently of editable log fields."""

    __tablename__ = 'demo_recent_status_seeds'
    seed_key: Mapped[str] = mapped_column(ForeignKey('demo_family_seeds.seed_key'), primary_key=True)


def load(path):
    return [json.loads(line) for line in path.read_text(encoding='utf-8-sig').splitlines() if line.strip()]


def seed_family(db, name, email, patient, events):
    key = 'family-demo-v1-' + name
    marker = db.get(DemoFamilySeed, key)
    if marker:
        print(name + ': already imported; existing data kept')
        return marker
    if db.scalar(select(User).where(User.email == email)):
        print(name + ': skipped because account already exists without the seed marker')
        return None
    if not patient.get('synthetic') or len(events) != 3 or any(not event.get('synthetic') for event in events):
        raise ValueError('Invalid fictional family data')

    user = User(name='Family Caregiver — ' + name.capitalize(), email=email, password_hash=pass_hash('Demo12345!'), role='caregiver')
    db.add(user)
    db.flush()
    circle = Circle(name=patient['display_name'] + ' Family Care Circle', recipient_name=patient['display_name'],
                    stage=patient['care_stage'].capitalize(), created_by=user.id)
    db.add(circle)
    db.flush()
    marker = DemoFamilySeed(seed_key=key, user_id=user.id, circle_id=circle.id)
    db.add_all([
        Membership(circle_id=circle.id, user_id=user.id, role='owner'),
        PatientProfile(circle_id=circle.id, age=patient['age'], background=patient['background'],
                       needs=', '.join(patient['care_needs']), synthetic=True),
        marker,
    ])
    db.add_all(CareLog(circle_id=circle.id, created_by=user.id, date=event['date'],
                       notes=event['observation']) for event in events)
    db.commit()
    print(name + ': imported 1 fictional patient and 3 history records')
    return marker


def seed_recent_status(db, marker, name, today):
    if db.get(DemoRecentStatusSeed, marker.seed_key):
        print(name + ': recent status already imported; existing data kept')
        return
    profile = db.scalar(select(PatientProfile).where(PatientProfile.circle_id == marker.circle_id))
    if not profile or not profile.synthetic:
        print(name + ': skipped recent status because the circle has no fictional patient profile')
        return

    seed_key = marker.seed_key
    db.add(DemoRecentStatusSeed(seed_key=seed_key))
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        if db.get(DemoRecentStatusSeed, seed_key) is None:
            raise
        print(name + ': recent status already imported; existing data kept')
        return
    db.add_all(
        CareLog(circle_id=marker.circle_id, created_by=marker.user_id, date=(today - timedelta(days=days_ago)).isoformat(),
                medications=medications, incidents=incidents, notes='Routine care status check')
        for days_ago, (medications, incidents) in enumerate(RECENT_STATUS[name])
    )
    db.commit()
    print(name + ': added 3 fictional recent medication and incident records')


def seed_all(session_factory=None, recent_status=False):
    """Import every family demo. Safe to repeat; the app also calls this at startup."""
    people = {person['patient_id']: person for person in load(ROOT / 'data/evaluation/patients_eval.jsonl')}
    events = load(ROOT / 'data/evaluation/patient_history_eval.jsonl')
    today = date.today()
    with (session_factory or SessionLocal)() as db:
        for name, email, patient_id in SEEDS:
            history = [event for event in events if event['patient_id'] == patient_id]
            marker = seed_family(db, name, email, people[patient_id], history)
            if recent_status and marker is not None:
                seed_recent_status(db, marker, name, today)


def main(argv=()):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--recent-status', action='store_true', help='Add fictional medication and incident records.')
    args = parser.parse_args(argv)
    initialize_schema()
    seed_all(recent_status=args.recent_status)


if __name__ == '__main__':
    main(sys.argv[1:])
