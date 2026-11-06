"""Create reproducible synthetic CareBridge ingestion fixtures (no database writes)."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from backend.mock_data import LESSONS, PROFILES, SOURCES, TUTORIALS

OUT = Path(__file__).resolve().parent
SOURCE_META = {
 'Communication': ('research-001', 'The Effectiveness and Characteristics of Communication Partner Training Programs for Families of People With Dementia: A Systematic Review', 2024),
 'Support': ('research-002', 'Psychosocial interventions to support the mental health of informal caregivers of persons living with dementia: a systematic literature review', 2021),
 'Planning': ('research-003', 'Do Caregiver Interventions Improve Outcomes in Relatives With Dementia? A Meta-analysis', 2021),
}
ACTIVITIES = [
 ('overview', 'Consider the topic and explain why it may be relevant to a family care conversation.'),
 ('observe', 'Identify what the person and caregiver might wish to observe, without interpreting it as a diagnosis.'),
 ('preferences', 'Ask what the person prefers, and consider how those preferences might guide a discussion.'),
 ('family_discussion', 'Discuss the topic with a trusted family member and compare each person’s perspective.'),
 ('professional_questions', 'Prepare a specific question about this topic for a qualified care professional.'),
 ('environment', 'Consider whether the setting or routine might influence this situation, and what to discuss with the care team.'),
 ('shared_planning', 'Identify who should be included when planning support and how responsibilities could be discussed.'),
 ('barriers', 'List possible practical barriers and questions to raise when exploring available support.'),
 ('follow_up', 'Consider what the family would like to review with a professional during a later conversation.'),
 ('critical_reading', 'Read the original review and distinguish its actual findings from this educational discussion prompt.'),
]

def write_jsonl(name, rows):
    with (OUT / name).open('w', encoding='utf-8', newline='\n') as f:
        for row in rows:
            f.write(json.dumps(row, ensure_ascii=False) + '\n')

source_summaries = {d['source']: d['body'] for d in TUTORIALS[:3]}
sources = []
for topic, (source_id, title, year) in SOURCE_META.items():
    url, _ = SOURCES[topic]
    sources.append({'source_id':source_id,'title':title,'year':year,'url':url,
                    'source_type':'peer_reviewed_review','summary':source_summaries[url],
                    'full_text_access':'external_link','review_status':'summary_not_clinically_reviewed'})

lessons = []
for number, (topic, title, prompt) in enumerate(LESSONS, 1):
    url, description = SOURCES[topic]
    source_id, _, _ = SOURCE_META[topic]
    for variation, (kind, exercise) in enumerate(ACTIVITIES, 1):
        lessons.append({
          'tutorial_id': f'TUT-{number:03d}-{variation:02d}', 'title':f'{title} — {kind.replace("_", " ").title()}',
          'topic':topic.lower(), 'care_stage':'all', 'language':'en',
          'content_type':'synthetic_educational_exercise', 'source_id':source_id,
          'source_url':url, 'source_summary':source_summaries[url],
          'learning_objective':f'Explore {title.lower()} as a topic for dementia care conversations.',
          'background':f'This learning activity is informed by {description}. The original review considers interventions across groups and does not establish an individual treatment plan.',
          'discussion_prompt':prompt, 'exercise':exercise,
          'limitations':'Synthetic teaching material. This exercise is not a reported study finding; group-level evidence may not apply to an individual. Not clinically reviewed.',
          'original_text_location':'See source_url for the original full text; original text is not reproduced in this dataset.',
          'synthetic':True, 'review_status':'not_clinically_reviewed',
        })

patients=[]
for i,p in enumerate(PROFILES,1):
    patients.append({'patient_id':f'PAT-{i:03d}','display_name':p['name'],'age':p['age'],'care_stage':p['stage'].lower(),
       'care_needs':[x.strip() for x in p['needs'].split(',')], 'background':p['background'],
       'profile_type':'fictional_demo','synthetic':True,'language':'en'})
interests=['gardening','music','reading','cooking','family visits','photographs','gentle walks','crafts','radio programmes','board games']
contexts=['lives with family','supported by a spouse','supported by an adult relative','has a small family care team','shares a home with relatives']
needs_sets=[['communication','repeated questions'],['planning','family coordination'],['caregiver support','daily care'],['home safety','communication'],['caregiver support','family coordination'],['communication','daily care']]
for i in range(len(patients)+1,51):
    stage=['mild','moderate','severe'][(i-1)%3]
    patients.append({'patient_id':f'PAT-{i:03d}','display_name':f'Fictional person {i:02d}',
        'age':65+(i*7)%25,'care_stage':stage,'care_needs':needs_sets[(i-1)%len(needs_sets)],
        'background':f'This fictional person {contexts[(i-1)%len(contexts)]} and enjoys {interests[(i-1)%len(interests)]}.',
        'profile_type':'fictional_demo','synthetic':True,'language':'en'})
assert len(lessons)==500 and len(patients)==50
assert len({t['tutorial_id'] for t in lessons})==500 and len({p['patient_id'] for p in patients})==50
write_jsonl('tutorials_learning_legacy.jsonl', lessons)
write_jsonl('patients_legacy.jsonl', patients)
write_jsonl('research_sources_legacy.jsonl', sources)
print(f'Generated {len(lessons)} tutorials, {len(patients)} fictional patients, {len(sources)} research sources.')
