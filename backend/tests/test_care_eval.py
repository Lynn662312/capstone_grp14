from collections import Counter
from scripts.evaluate_care_rag import load_dataset, sample, query_for, score_categories, compare_citations


def test_fictional_dataset_links_and_coverage():
    patients, events, cases=load_dataset()
    assert (len(patients),len(events),len(cases))==(50,150,150)
    assert Counter(x['language'] for x in cases)=={'en':50,'zh':50,'ms':50}
    assert len({x['expected_categories'][0] for x in cases})==10
    by_id={x['event_id']:x for x in events}
    patient=patients[0];case=cases[0]
    query=query_for(case,patient,by_id)
    assert all(by_id[x]['observation'] in query for x in case['history_event_ids'])
    assert all(by_id[x]['patient_id']==patient['patient_id'] for x in case['history_event_ids'])


def test_metrics_and_citation_validation():
    case={'expected_categories':['sleep']}
    found=[{'category':'safety'},{'category':'sleep'},{'category':'sleep'}]
    assert score_categories(case,found)=={'hit_at_1':False,'hit_at_3':True,'hit_at_5':True,'reciprocal_rank_at_5':0.5}
    citations=compare_citations('Use [METHOD-001]. Also [METHOD-999].',[{'method_id':'METHOD-001'}])
    assert citations['has_citation'] and citations['unknown_citation_ids']==['METHOD-999']
    assert len(sample(list(range(150)),10))==10


def test_reference_ids_and_routing_cases_are_well_formed():
    import json
    from pathlib import Path
    from scripts.evaluate_care_rag import DATA
    _,_,cases=load_dataset()
    tutorials=[json.loads(x) for x in (DATA.parent/'mock'/'tutorials.jsonl').read_text(encoding='utf-8-sig').splitlines() if x.strip()]
    categories={x['method_id']:x['category'] for x in tutorials if x['scenario_id']=='general'}
    assert all(case['reference_method_ids'] and all(categories.get(mid) in case['expected_categories'] for mid in case['reference_method_ids']) for case in cases)
    routing=[json.loads(x) for x in (DATA/'routing_cases.jsonl').read_text(encoding='utf-8-sig').splitlines() if x.strip()]
    assert len(routing)==15 and all(x['synthetic'] and x['expected_route'] in ('conversation','retrieval','urgent') for x in routing)
    assert Counter(x['language'] for x in routing)=={'en':5,'zh':5,'ms':5}
    assert Counter(x['language'] for x in sample(cases,6))=={'en':2,'zh':2,'ms':2}
    assert compare_citations('Refer to \uff3bMETHOD-001\uff3d.',[{'method_id':'METHOD-001'}])['has_citation']
