"""Run fictional routing cases against the local server. May call the configured LLM."""
import argparse
import json
from collections import Counter
from datetime import datetime,timezone
from pathlib import Path
from urllib.parse import urlparse
import httpx

ROOT=Path(__file__).resolve().parents[1]


def response_route(payload):
    mode=payload.get('mode','')
    if mode=='urgent_notice': return 'urgent'
    if mode in ('chat_llm','chat_unavailable'): return 'conversation'
    if mode in ('rag_llm','retrieval_only','embedding_retrieval'): return 'retrieval'
    return 'unknown'


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base-url',default='http://127.0.0.1:8000')
    parser.add_argument('--limit',type=int,default=15)
    args=parser.parse_args()
    parsed=urlparse(args.base_url)
    if parsed.scheme!='http' or parsed.hostname not in ('localhost','127.0.0.1','::1') or parsed.username or parsed.password:
        parser.error('Only a local HTTP server is allowed')
    if args.limit<1: parser.error('limit must be positive')
    cases=[json.loads(x) for x in (ROOT/'data/evaluation/routing_cases.jsonl').read_text(encoding='utf-8').splitlines() if x.strip()]
    results=[]
    with httpx.Client(base_url=args.base_url,timeout=125) as client:
        for case in cases[:args.limit]:
            try:
                response=client.post('/api/knowledge/ask',json={'question':case['question'],'history':case['history'],'response_language':case['language'],'use_llm':True,'remember':False})
                payload=response.json()
                route=response_route(payload) if response.status_code==200 else 'error'
                results.append({'case_id':case['case_id'],'language':case['language'],'kind':case['kind'],'expected_route':case['expected_route'],
                                'actual_route':route,'correct':route==case['expected_route'],'status_code':response.status_code,'error':payload.get('detail') if route=='error' else None})
            except (httpx.HTTPError,ValueError) as exc:
                results.append({'case_id':case['case_id'],'language':case['language'],'kind':case['kind'],'expected_route':case['expected_route'],
                                'actual_route':'error','correct':False,'error':type(exc).__name__})
            print('Checked',len(results),'of',min(args.limit,len(cases)),flush=True)
    successful=[r for r in results if r['actual_route']!='error']
    report={'created_utc':datetime.now(timezone.utc).isoformat(),'method':'local API with synthetic messages; unauthenticated; no real patient records',
            'warning':'Observed answer mode is a proxy for routing; this is a small synthetic set, not a clinical safety assessment.',
            'attempted':len(results),'errors':len(results)-len(successful),'correct':sum(r['correct'] for r in successful),
            'accuracy_among_completed':round(sum(r['correct'] for r in successful)/len(successful),4) if successful else None,'results':results}
    out=ROOT/'reports';out.mkdir(exist_ok=True);path=out/'care_rag_routing_evaluation.json'
    path.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({k:v for k,v in report.items() if k!='results'},ensure_ascii=False,indent=2));print('Report:',path)

if __name__=='__main__':main()
