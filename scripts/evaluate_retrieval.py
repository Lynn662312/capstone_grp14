"""Run a small synthetic multilingual retrieval evaluation; no patient data."""
import json, sys
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
root=Path(__file__).resolve().parents[1];sys.path.insert(0,str(root))
from backend.embedding import search, MODEL, REVISION

def evaluate(cases, retrieve):
    results=[]
    for c in cases:
        hits=retrieve(c['question'],5)
        categories=[item['category'] for _,item in hits]
        rank=next((i for i,category in enumerate(categories,1) if category in c['expected_categories']),None)
        results.append({'case_id':c['case_id'],'language':c['language'],'question':c['question'],
          'expected_categories':c['expected_categories'],'retrieved':[{'method_id':item['method_id'],'category':item['category'],'score':round(score,5)} for score,item in hits],
          'hit_at_1':rank==1,'hit_at_3':rank is not None and rank<=3,'reciprocal_rank':1/rank if rank else 0})
    return results

def aggregate(rows):
    return {'cases':len(rows),'hit_at_1':round(sum(r['hit_at_1'] for r in rows)/len(rows),3),
       'hit_at_3':round(sum(r['hit_at_3'] for r in rows)/len(rows),3),
       'mrr_at_5':round(sum(r['reciprocal_rank'] for r in rows)/len(rows),3)}

if __name__=='__main__':
    cases=[json.loads(x) for x in (root/'data/evaluation/retrieval_cases.jsonl').read_text(encoding='utf-8').splitlines() if x.strip()]
    rows=evaluate(cases,search)
    langs=sorted({r['language'] for r in rows})
    report={'created_utc':datetime.now(timezone.utc).isoformat(),'model':MODEL,'revision':REVISION,
       'method':'category-level hit rate; synthetic, not expert-validated; no real patient records; exact vector search',
       'overall':aggregate(rows),'by_language':{lang:aggregate([r for r in rows if r['language']==lang]) for lang in langs},'results':rows}
    out=root/'reports';out.mkdir(exist_ok=True);path=out/'retrieval_evaluation.json';path.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({'overall':report['overall'],'by_language':report['by_language'],'output':str(path)},ensure_ascii=False,indent=2))
