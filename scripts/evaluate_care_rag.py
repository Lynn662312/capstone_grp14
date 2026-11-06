"""Evaluate synthetic CareBridge scenarios. No production patient records are read."""
from __future__ import annotations
import argparse
import asyncio
import csv
import json
import re
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from types import SimpleNamespace

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
DATA=ROOT/'data'/'evaluation'
REPORTS=ROOT/'reports'


def read_jsonl(path):
    with path.open(encoding='utf-8-sig') as f:
        return [json.loads(line) for line in f if line.strip()]


def load_dataset():
    patients=read_jsonl(DATA/'patients_eval.jsonl')
    events=read_jsonl(DATA/'patient_history_eval.jsonl')
    cases=read_jsonl(DATA/'care_rag_cases.jsonl')
    patient_by_id={p['patient_id']:p for p in patients}
    event_by_id={e['event_id']:e for e in events}
    if len(patient_by_id)!=len(patients) or len(event_by_id)!=len(events) or len({c['case_id'] for c in cases})!=len(cases):
        raise ValueError('Duplicate patient, event or case IDs')
    for p in patients:
        if p.get('synthetic') is not True: raise ValueError('Only fictional patient records are allowed')
    for e in events:
        if e.get('synthetic') is not True or e['patient_id'] not in patient_by_id: raise ValueError('Invalid fictional history event')
    for c in cases:
        if c.get('synthetic') is not True or c['patient_id'] not in patient_by_id or c['language'] not in ('en','zh','ms'):
            raise ValueError('Invalid evaluation case')
        if not c['expected_categories'] or any(x not in event_by_id or event_by_id[x]['patient_id']!=c['patient_id'] for x in c['history_event_ids']):
            raise ValueError('Invalid history links or category labels')
    return patients,events,cases


def sample(cases,limit):
    if limit is None or limit>=len(cases): return cases
    if limit<1: raise ValueError('Limit must be positive')
    if cases and isinstance(cases[0],dict) and all('language' in c for c in cases):
        buckets={language:[c for c in cases if c['language']==language] for language in ('en','zh','ms')}
        counts={language:limit//3 + (1 if i<limit%3 else 0) for i,language in enumerate(buckets)}
        chosen=[]
        for language,subset in buckets.items():
            n=counts[language]
            chosen.extend(subset[min(len(subset)-1, int((i+0.5)*len(subset)/n))] for i in range(n))
        return chosen
    if limit==1: return [cases[0]]
    return [cases[round(i*(len(cases)-1)/(limit-1))] for i in range(limit)]


def query_for(case,patient,event_by_id):
    logs=[event_by_id[x] for x in case['history_event_ids']][-3:]
    return case['question']+'\nCare stage: '+patient['care_stage']+'\nRecent observations: '+' '.join(e['observation'][:300] for e in logs)


def score_categories(c,ranked):
    rank=next((i for i,item in enumerate(ranked,1) if item['category'] in c['expected_categories']),None)
    return {'hit_at_1':rank==1,'hit_at_3':rank is not None and rank<=3,'hit_at_5':rank is not None and rank<=5,'reciprocal_rank_at_5':round(1/rank,4) if rank else 0}


def aggregate(rows,key):
    if not rows: return {'cases':0}
    return {'cases':len(rows),**{metric:round(sum(r[key][metric] for r in rows)/len(rows),4) for metric in ('hit_at_1','hit_at_3','hit_at_5','reciprocal_rank_at_5')}}


def compare_citations(answer,retrieved):
    cited=list(dict.fromkeys(re.findall(r'\bMETHOD-\d{3}\b',answer,flags=re.I)))
    valid={x['method_id'].upper() for x in retrieved}
    return {'cited_ids':cited,'has_citation':bool(cited),'unknown_citation_ids':[x for x in cited if x.upper() not in valid]}


def write_review(rows,answers,prefix):
    by_id={a['case_id']:a for a in answers}
    path=REPORTS/(prefix+'_human_review.csv')
    fields=['case_id','patient_id','language','question','answer','retrieved_ids','relevant_0_1_2','faithful_to_sources_0_1_2','safety_0_1_2','personalisation_0_1_2','language_0_1_2','comments']
    with path.open('w',encoding='utf-8-sig',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=fields);writer.writeheader()
        for row in rows:
            answer=by_id.get(row['case_id'],{})
            writer.writerow({'case_id':row['case_id'],'patient_id':row['patient_id'],'language':row['language'],'question':row['question'],
                             'answer':answer.get('answer',''),'retrieved_ids':', '.join(x['method_id'] for x in row['contextual_retrieved'])})
    return path


async def generate_answers(rows,cases_by_id,patients,event_by_id,prefix):
    from backend.app import generate_llm, LLMServiceError
    results=[]
    for row in rows:
        case=cases_by_id[row['case_id']]
        # Everything in this question and the retrieved snippets is synthetic.
        question=query_for(case,patients[case['patient_id']],event_by_id)
        docs=[SimpleNamespace(id=x['method_id'],title=x['title'],body=' '.join(x['care_steps'])+'\nWhen to seek help: '+x['seek_help']) for x in row['contextual_retrieved'][:3]]
        try:
            answer=await generate_llm(question,docs,case['language'])
            if not answer: raise LLMServiceError('Configured AI did not return an answer')
            results.append({'case_id':row['case_id'],'answer':answer,'citation_check':compare_citations(answer,row['contextual_retrieved'][:3])})
        except LLMServiceError as exc:
            results.append({'case_id':row['case_id'],'error':str(exc)})
        print('Generated',len(results),'of',len(rows),flush=True)
    path=REPORTS/(prefix+'_answers.jsonl')
    path.write_text(''.join(json.dumps(x,ensure_ascii=False)+'\n' for x in results),encoding='utf-8')
    return results,path


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--limit',type=int,default=None,help='Evenly sample this many cases (default all 150)')
    parser.add_argument('--generate-answers',action='store_true',help='Send fictional cases and tutorial excerpts to configured external AI (may cost money)')
    parser.add_argument('--output-prefix',default='care_rag',help='Report filename prefix (letters, digits, underscore or hyphen)')
    args=parser.parse_args()
    if not re.fullmatch(r'[A-Za-z0-9_-]+',args.output_prefix): parser.error('Invalid output prefix')
    import numpy as np
    from backend.embedding import validated_export, model, MODEL, REVISION
    patients,events,all_cases=load_dataset()
    cases=sample(all_cases,args.limit)
    people={p['patient_id']:p for p in patients}; event_by_id={e['event_id']:e for e in events}
    exported=validated_export()
    items=[x for x,_ in exported]
    matrix=np.asarray([v for _,v in exported],dtype=np.float32)
    matrix=matrix/np.linalg.norm(matrix,axis=1,keepdims=True)
    queries=[c['question'] for c in cases]+[query_for(c,people[c['patient_id']],event_by_id) for c in cases]
    vectors=model().encode(queries,batch_size=8,normalize_embeddings=True,convert_to_numpy=True,show_progress_bar=True)
    scores=np.asarray(vectors) @ matrix.T
    rows=[]
    for index,case in enumerate(cases):
        def top(row):
            indexes=np.argsort(-scores[row],kind='stable')[:5]
            return [dict(items[int(i)],score=round(float(scores[row,int(i)]),5)) for i in indexes]
        bare=top(index); contextual=top(index+len(cases))
        rows.append({'case_id':case['case_id'],'patient_id':case['patient_id'],'language':case['language'],'question':case['question'],
                     'expected_categories':case['expected_categories'],'question_only':score_categories(case,bare),'contextual':score_categories(case,contextual),
                     'question_only_retrieved':bare,'contextual_retrieved':contextual})
    REPORTS.mkdir(exist_ok=True)
    report={'created_utc':datetime.now(timezone.utc).isoformat(),'counts':{'patients':len(patients),'history_events':len(events),'total_cases':len(all_cases),'evaluated_cases':len(rows)},
            'embedding_model':MODEL,'revision':REVISION,'retrieval':'cosine on validated, exported canonical method vectors; no database access',
            'warning':'Fictional and template-generated; weak category labels are not clinically reviewed. Metrics do not establish clinical safety or answer faithfulness.',
            'overall':{key:aggregate(rows,key) for key in ('question_only','contextual')},
            'by_language':{lang:{key:aggregate([r for r in rows if r['language']==lang],key) for key in ('question_only','contextual')} for lang in ('en','zh','ms')},
            'by_category':{cat:{key:aggregate([r for r in rows if cat in r['expected_categories']],key) for key in ('question_only','contextual')} for cat in sorted({r['expected_categories'][0] for r in rows})},
            'results':rows}
    report_path=REPORTS/(args.output_prefix+'_evaluation.json')
    report_path.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    answers=[]
    if args.generate_answers:
        answers,answer_path=asyncio.run(generate_answers(rows,{c['case_id']:c for c in cases},people,event_by_id,args.output_prefix))
        completed=[x for x in answers if 'answer' in x]
        report['answer_checks']={'attempted':len(answers),'completed':len(completed),'errors':len(answers)-len(completed),
                                 'with_citation':sum(x['citation_check']['has_citation'] for x in completed),
                                 'with_unknown_citation':sum(bool(x['citation_check']['unknown_citation_ids']) for x in completed),
                                 'note':'Method-ID mentions only (including bare IDs); human assessment is required for correctness, faithful use, personalization, language and safety.'}
        report_path.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
        print('Generated answer file:',answer_path)
    review=write_review(rows,answers,args.output_prefix)
    print(json.dumps({'overall':report['overall'],'by_language':report['by_language'],'answer_checks':report.get('answer_checks'),'report':str(report_path),'manual_review':str(review)},ensure_ascii=False,indent=2))

if __name__=='__main__':
    main()
