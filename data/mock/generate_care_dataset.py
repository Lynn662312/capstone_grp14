"""Reproducible synthetic caregiver-support data; does not write to a database."""
import json
from pathlib import Path
from collections import Counter

ROOT = Path(__file__).resolve().parent
SOURCES = {
 'communication': ('Alzheimer’s Association','Communication','https://www.alz.org/help-support/caregiving/daily-care/communications'),
 'repetition': ('Alzheimer’s Association','Repetition','https://www.alz.org/help-support/caregiving/stages-behaviors/repetition'),
 'agitation': ('National Institute on Aging','Coping With Agitation, Aggression, and Sundowning','https://www.nia.nih.gov/health/alzheimers-changes-behavior-and-communication/coping-agitation-aggression-and-sundowning'),
 'bathing': ('National Institute on Aging','Bathing, Dressing, and Grooming','https://www.nia.nih.gov/health/bathing-dressing-and-grooming-alzheimers-caregiving-tips'),
 'bathing2': ('Alzheimer’s Association','Bathing','https://www.alz.org/help-support/caregiving/daily-care/bathing'),
 'wandering': ('Alzheimer’s Association','Wandering','https://www.alz.org/help-support/caregiving/stages-behaviors/wandering'),
 'safety': ('National Institute on Aging','Home Safety Tips','https://www.nia.nih.gov/health/safety/home-safety-checklist-alzheimers-disease'),
 'eating': ('Alzheimer’s Society','Eating and drinking','https://www.alzheimers.org.uk/sites/default/files/pdf/factsheet_eating_and_drinking.pdf'),
 'eating2': ('National Institute on Aging','Helping People With Alzheimer’s Disease Eat Well','https://www.nia.nih.gov/health/healthy-eating-and-alzheimers-disease'),
 'incontinence': ('Alzheimer’s Association','Incontinence','https://www.alz.org/help-support/caregiving/daily-care/incontinence'),
 'hospital': ('National Institute on Aging','Taking a Person With Alzheimer’s Disease to the Hospital','https://www.nia.nih.gov/alzheimers/publication/hospitalization-happens'),
 'sleep': ('Alzheimer’s Society','Understanding sleep problems, night-time disturbance and dementia','https://www.alzheimers.org.uk/sites/default/files/2021-03/534LP%20Understanding%20sleep%20problems.pdf'),
}
# Each entry is a distinct, source-linked method. Text is a concise original paraphrase.
METHODS = [
 ('communication','difficulty understanding','Speak directly in a quiet space','Move to a quiet place and speak to the person directly, allowing time to respond.','communication'),
 ('communication','difficulty understanding','Ask one question at a time','Use one short question, then pause before adding another.','communication'),
 ('communication','difficulty understanding','Offer a simple choice','Offer a simple yes-or-no question or a limited choice when appropriate.','communication'),
 ('communication','difficulty following a task','Demonstrate one step','Show the first step and use short instructions rather than giving a long sequence at once.','communication'),
 ('communication','difficulty finding words','Listen without correction','Give the person time and listen for meaning; avoid correcting or arguing.','communication'),
 ('repetition','repeated questions','Answer with reassurance','Respond calmly to the question and reassure the person rather than pointing out the repetition.','repetition'),
 ('repetition','repeated questions','Use a visible reminder','If the person can still understand it, place a short reminder or calendar where it is easy to see.','repetition'),
 ('repetition','repetitive behaviour','Look for a pattern','Note whether the repetition occurs at particular times or in particular surroundings and discuss patterns with the care team.','repetition'),
 ('repetition','repetitive behaviour','Respond to the feeling','Consider whether the person may be seeking comfort, and offer reassurance in a calm voice.','repetition'),
 ('repetition','repetitive behaviour','Offer a familiar activity','If the behaviour is harmless, offer an enjoyable familiar activity without forcing participation.','repetition'),
 ('agitation','restlessness','Reduce background noise','Turn down unnecessary noise and give the person space in a calm setting.','agitation'),
 ('agitation','restlessness','Keep a familiar routine','Try to keep daily meals and other familiar activities on a predictable schedule.','agitation'),
 ('agitation','agitation','Listen and reassure','Speak calmly, listen to concerns and avoid arguing; reassure the person that help is nearby.','agitation'),
 ('agitation','aggression','Give space for safety','Keep a safe distance if aggression occurs and protect yourself and others.','agitation'),
 ('agitation','evening restlessness','Adjust the evening routine','Consider a consistent routine and fewer late-day demands; avoid late caffeine.','agitation'),
 ('bathing','refuses bathing','Prepare the bathroom','Gather supplies first and make the bathroom warm and comfortable before inviting the person to wash.','bathing'),
 ('bathing','embarrassment while bathing','Protect privacy','Use a towel to cover areas not being washed and explain what you are doing.','bathing'),
 ('bathing','refuses bathing','Offer a choice of timing','Offer a simple choice about washing now or a little later if this suits the person.','bathing2'),
 ('bathing','refuses shower','Consider a washcloth bath','If a shower is upsetting, consider a washcloth wash instead and respect the person’s preferences.','bathing'),
 ('bathing','unsteady in shower','Use bathroom safety aids','Check the water temperature and consider a nonslip mat, grab bars or a shower seat.','bathing2'),
 ('wandering','wants to go home','Plan a familiar activity','Offer meaningful familiar activities during the day and observe whether surroundings cause confusion.','wandering'),
 ('wandering','getting lost outside','Plan support before going out','Before leaving, agree who will accompany the person if they need help navigating.','wandering'),
 ('wandering','confusion in busy places','Choose a quieter setting','Consider avoiding crowded or unfamiliar places if these make the person distressed or disoriented.','wandering'),
 ('wandering','night-time movement','Improve night lighting','Use night lights to make paths easier to see and review the home for hazards.','wandering'),
 ('wandering','risk of getting lost','Prepare contact information','Prepare a safety plan and current contact information with the family and care team.','wandering'),
 ('safety','tripping at home','Clear walking paths','Remove clutter and loose obstacles from regularly used walking routes.','safety'),
 ('safety','difficulty seeing at night','Improve home lighting','Review lighting in hallways and routes to the bathroom.','safety'),
 ('safety','fall risk in bathroom','Review bathroom safety','Consider nonslip surfaces, grab bars and a stable seat appropriate to the person’s abilities.','safety'),
 ('safety','difficulty using kitchen','Review kitchen hazards','Check the kitchen for hazards and arrange appropriate support for cooking.','safety'),
 ('safety','changes in daily abilities','Review the home room by room','Walk through the home with the care team and identify hazards that fit the person’s current abilities.','safety'),
 ('eating','refuses food','Offer a choice','Offer a simple choice or use pictures if these help the person indicate a preference.','eating'),
 ('eating','tires while eating','Choose an alert time','Offer meals when the person is most alert and allow enough time.','eating'),
 ('eating','poor appetite','Check for discomfort','Consider whether oral pain or uncomfortable dentures could make eating difficult, and ask a dental professional.','eating'),
 ('eating','difficulty focusing on meals','Reduce distractions at mealtime','Offer a calm mealtime environment so the person can focus on eating.','eating2'),
 ('eating','forgets to drink','Offer regular drinks','Offer drinks regularly according to the person’s clinical care plan and preferences.','eating2'),
 ('sleep','trouble sleeping','Keep a regular routine','Consider a consistent daily routine and discuss ongoing sleep changes with a professional.','sleep'),
 ('sleep','restless in evening','Limit late caffeine','Avoid caffeine late in the day and consider an unhurried evening routine.','agitation'),
 ('sleep','night-time disorientation','Make the route visible','Use appropriate night lighting on the route to the bathroom.','wandering'),
 ('sleep','daytime inactivity','Support daytime activity','Offer safe, enjoyable daytime activity suited to the person rather than scheduling too many demands.','agitation'),
 ('sleep','late-day tiredness','Review the daily schedule','Consider whether fatigue and late-day activities coincide with restlessness; record patterns for discussion.','agitation'),
 ('toileting','new incontinence','Discuss a new change with a clinician','Ask a healthcare professional to assess possible causes of newly occurring incontinence.','incontinence'),
 ('toileting','difficulty finding bathroom','Make bathroom easier to identify','Consider a clear bathroom sign or visual cue if this is meaningful to the person.','hospital'),
 ('toileting','embarrassment after accident','Respond respectfully','Protect privacy and offer assistance calmly without blaming or shaming the person.','incontinence'),
 ('toileting','difficulty reaching bathroom','Clear the route to the bathroom','Check lighting and clear obstacles along the route to the bathroom.','safety'),
 ('toileting','care routine changes','Share relevant routine information','Tell the care team about the person’s usual toileting routine and new changes.','hospital'),
 ('hospital','hospital confusion','Share usual routines','Tell hospital staff about normal routines and how the person usually communicates.','hospital'),
 ('hospital','unfamiliar environment','Use simple reminders','With staff agreement, use familiar cues such as a bathroom sign to improve orientation.','hospital'),
 ('hospital','communication difficulty','Share communication preferences','Tell staff the person’s preferred name and communication needs.','hospital'),
 ('hospital','changes in behaviour','Report sudden change','Tell a clinician promptly if the person suddenly seems different or more confused.','hospital'),
 ('hospital','discharge planning','Ask about support after discharge','Discuss the support needed at home with the discharge team before leaving hospital.','hospital'),
]
SCENARIOS = [
 ('general','General family caregiving situation.'),('morning','The family notices the difficulty during the morning routine.'),
 ('afternoon','The family notices the difficulty during the afternoon.'),('evening','The family notices the difficulty in the evening.'),
 ('family_member','A family member is supporting the person at home.'),('shared_care','More than one caregiver is coordinating support.'),
 ('quiet_setting','The family can consider whether the surrounding environment affects comfort.'),('routine_change','The family is reviewing a change to the usual routine.'),
 ('care_team','The family is preparing to discuss the concern with a care professional.'),('follow_up','The family wants to review whether the approach is comfortable for the person.'),
]
GENERAL = 'If symptoms are sudden, rapidly worse or accompanied by acute illness, seek prompt medical assessment. In immediate danger, contact local emergency services.'
SPECIFIC = {
 'wandering':'If the person is missing or in immediate danger, contact local emergency services promptly. Never lock the person in alone.',
 'agitation':'If anyone is at immediate risk of harm, move to safety and seek emergency help. Sudden behaviour changes need medical assessment.',
 'bathing':'Never leave a person alone in a bath or shower when they need supervision; stop if the situation is unsafe.',
 'eating':'If there is choking, breathing trouble or suspected swallowing difficulty, seek urgent clinical help; do not force food or drink.',
 'safety':'After an injury or fall, or when mobility suddenly changes, seek medical advice appropriate to the situation.',
 'toileting':'New or rapidly changing continence problems should be assessed by a clinician.',
 'hospital':'Alert staff promptly to sudden confusion or a sudden change in the person’s condition.',
}

def dump(name, rows):
 with (ROOT/name).open('w',encoding='utf-8',newline='\n') as f:
  for row in rows:f.write(json.dumps(row,ensure_ascii=False)+'\n')

RESEARCH = [
 ('research-004','The Effectiveness and Characteristics of Communication Partner Training Programs for Families of People With Dementia: A Systematic Review','https://pmc.ncbi.nlm.nih.gov/articles/PMC10949353/'),
 ('research-005','What are the communication guidelines for people with dementia and their carers on the internet and are they evidence based? A systematic review','https://pmc.ncbi.nlm.nih.gov/articles/PMC11915767/'),
 ('research-006','A qualitative systematic review of the role of families in supporting communication in people with dementia','https://pmc.ncbi.nlm.nih.gov/articles/PMC9796329/'),
 ('research-007','Online interventions for dementia caregiver burden and self-efficacy: A systematic review and meta-analysis','https://pmc.ncbi.nlm.nih.gov/articles/PMC12886064/'),
 ('research-008','Effectiveness of Internet-Based or Mobile App Interventions for Family Caregivers of Older Adults with Dementia: A Systematic Review','https://pmc.ncbi.nlm.nih.gov/articles/PMC11311318/'),
 ('research-009','What are best practices for involving family caregivers in interventions aimed at responsive behaviour stemming from unmet needs of people with dementia in nursing homes: a scoping review','https://pmc.ncbi.nlm.nih.gov/articles/PMC10711828/'),
]
# These are suggested background readings, not evidence that they evaluated each method.
RELATED = {'communication':['research-005','research-006'], 'repetition':['research-005','research-006'],
 'agitation':['research-009'], 'hospital':['research-009']}
records=[]
for i,(category,symptom,title,method,source_key) in enumerate(METHODS,1):
 org,source_title,url=SOURCES[source_key]
 for j,(scenario_id,scenario) in enumerate(SCENARIOS,1):
  records.append({'tutorial_id':f'CARE-{i:03d}-{j:02d}','method_id':f'METHOD-{i:03d}',
   'title':title,'category':category,'symptom_tags':[symptom,category], 'care_stage':'all',
   'scenario_id':scenario_id,'scenario':scenario,'suitable_when':symptom,
   'related_research_ids':RELATED.get(category,[]),
   'care_steps':[method,'Observe whether the person appears comfortable and respect their preferences; stop if distress or risk increases.'],
   'seek_help':SPECIFIC.get(category,GENERAL),'source_id':source_key,'source_title':source_title,'source_organization':org,'source_url':url,
   'source_type':'caregiver_guidance','content_type':'synthetic_scenario_with_paraphrased_guidance',
   'language':'en','synthetic_scenario':True,'review_status':'not_clinically_reviewed',
   'notes':'A scenario variant of the same method; this is not a separate clinical intervention. Read the source for context.'})
assert len(METHODS)==50 and len(records)==500
sources=[{'source_id':k,'title':v[1],'organization':v[0],'url':v[2],'source_type':'caregiver_guidance','full_text_access':'external_link'} for k,v in SOURCES.items()]
# Retain earlier research source metadata alongside the newly added guidance.
with (ROOT/'research_sources_legacy.jsonl').open(encoding='utf-8') as f:research=[json.loads(line) for line in f if line.strip()]
# Rewrite the previous fictitious patient profiles with observable examples, not diagnoses.
with (ROOT/'patients_legacy.jsonl').open(encoding='utf-8') as f: patients=[json.loads(line) for line in f if line.strip()]
groups=list(dict.fromkeys(x[0] for x in METHODS))
for i,p in enumerate(patients):
 group=groups[i%len(groups)]
 choices=[x[1] for x in METHODS if x[0]==group]
 p['observed_symptoms']=[choices[(i//len(groups))%len(choices)]]
 p['symptom_categories']=[group]
 p['symptoms_are_synthetic']=True
 p['notes']='Fictional scenario for software testing; no clinical assessment is implied.'
additional=[{'source_id':i,'title':t,'url':u,'source_type':'related_research','full_text_access':'external_link','note':'Background reading, not necessarily a direct evaluation of the associated method.'} for i,t,u in RESEARCH if i != 'research-004']
dump('tutorials.jsonl',records);dump('patients.jsonl',patients);dump('sources.jsonl',sources+research+additional)
print(f'Wrote {len(records)} scenario records from {len(METHODS)} distinct methods, {len(patients)} fictional patients, {len(sources)+len(research)+len(additional)} sources.')
