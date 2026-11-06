"""Import three isolated fictional caregiver accounts and histories; reruns never overwrite edits."""
import json
import sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from sqlalchemy import select
from backend.app import Base, engine, SessionLocal, User, Circle, Membership, CareLog, PatientProfile, DemoFamilySeed, pass_hash

SEEDS=[('sleep','family.sleep@demo.local','EVAL-P036'),('bathing','family.bathing@demo.local','EVAL-P016'),('repetition','family.repetition@demo.local','EVAL-P006')]


def load(path):
    return [json.loads(line) for line in path.read_text(encoding='utf-8-sig').splitlines() if line.strip()]


def main():
    people={p['patient_id']:p for p in load(ROOT/'data/evaluation/patients_eval.jsonl')}
    events=load(ROOT/'data/evaluation/patient_history_eval.jsonl')
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        for name,email,patient_id in SEEDS:
            key='family-demo-v1-'+name
            if db.get(DemoFamilySeed,key):
                print(name+': already imported; existing data kept')
                continue
            if db.scalar(select(User).where(User.email==email)):
                print(name+': skipped because account already exists without the seed marker')
                continue
            p=people[patient_id]
            if not p.get('synthetic'): raise ValueError('Refusing to import non-synthetic data')
            logs=[event for event in events if event['patient_id']==patient_id]
            if len(logs)!=3 or any(not event.get('synthetic') for event in logs): raise ValueError('Invalid fictional history')
            user=User(name='Demo family — '+name,email=email,password_hash=pass_hash('Demo12345!'),role='caregiver')
            db.add(user);db.flush()
            circle=Circle(name=p['display_name']+' family (Demo)',recipient_name=p['display_name'],stage=p['care_stage'].capitalize(),created_by=user.id)
            db.add(circle);db.flush()
            db.add_all([Membership(circle_id=circle.id,user_id=user.id,role='owner'),
                        PatientProfile(circle_id=circle.id,age=p['age'],background=p['background'],needs=', '.join(p['care_needs']),synthetic=True),
                        DemoFamilySeed(seed_key=key,user_id=user.id,circle_id=circle.id)])
            for event in logs:
                db.add(CareLog(circle_id=circle.id,created_by=user.id,date=event['date'],notes='[Fictional demo] '+event['observation']))
            db.commit()
            print(name+': imported 1 fictional patient and 3 history records')

if __name__=='__main__': main()
