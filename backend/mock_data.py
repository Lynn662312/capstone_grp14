"""Fictional, non-identifying example cases and research summaries for the demo."""
PROFILES = [
 {'id':'aida','name':'Aida (fictional)','age':72,'stage':'Mild','needs':'communication, repeated questions, planning','background':'Lives with family; enjoys gardening and familiar routines.'},
 {'id':'lim','name':'Mr Lim (fictional)','age':78,'stage':'Moderate','needs':'communication, home safety, caregiver support','background':'Lives with a daughter; prefers familiar music and quiet surroundings.'},
 {'id':'maya','name':'Maya (fictional)','age':81,'stage':'Severe','needs':'caregiver support, daily care, family coordination','background':'Receives family assistance with daily activities and prefers a calm environment.'},
]
TUTORIALS = [
 {'title':'Research tutorial: communicating together','topic':'Communication','stage':'All stages','source':'https://pmc.ncbi.nlm.nih.gov/articles/PMC10949353/','body':'This systematic review examined communication partner training for families of people living with dementia. The included programmes varied in content and study quality; the review supports exploring communication training while noting that evidence and individual responses differ. Discuss suitable communication approaches with a qualified professional. This tutorial is an educational summary, not the original paper.'},
 {'title':'Research tutorial: supporting caregiver wellbeing','topic':'Support','stage':'All stages','source':'https://pmc.ncbi.nlm.nih.gov/articles/PMC7849618/','body':'This systematic review examined psychosocial interventions for family caregivers of people living with dementia at home. It discusses differences in intervention content and outcomes and calls for more targeted approaches to caregiver subgroups. Caregivers may wish to discuss appropriate support options with a professional. This tutorial is an educational summary, not the original paper.'},
 {'title':'Research tutorial: family caregiver interventions','topic':'Support','stage':'All stages','source':'https://pmc.ncbi.nlm.nih.gov/articles/PMC8682550/','body':'This meta-analysis examined outcomes for people with dementia in studies of interventions involving family caregivers. Findings varied across intervention types and outcomes, and cannot determine what is appropriate for one individual. Consider discussing care coordination and caregiver education with a qualified care team. This tutorial is an educational summary, not the original paper.'},
]

# Fifty learning units derived from three openly readable reviews. A unit is
# a guided reading prompt, not a claim that each review tested that topic.
LESSONS = [
 ('Communication','Starting a conversation','Consider how a familiar setting may affect a conversation.'),
 ('Communication','Allowing time to respond','Reflect on giving the person time to express a response.'),
 ('Communication','Listening to emotions','Notice emotional cues as well as spoken words.'),
 ('Communication','Responding to repeated questions','Explore ways to respond respectfully to repeated questions.'),
 ('Communication','Offering choices','Consider how to present choices in a way the person can follow.'),
 ('Communication','Using familiar topics','Explore conversations about familiar interests and routines.'),
 ('Communication','Nonverbal communication','Notice facial expression, tone and body language.'),
 ('Communication','Communicating in noisy places','Consider whether the surrounding environment affects understanding.'),
 ('Communication','Checking understanding','Consider how to check whether a message was understood.'),
 ('Communication','Supporting participation','Think about ways to include the person in conversations.'),
 ('Communication','Respecting preferences','Ask about the person’s preferred way of communicating.'),
 ('Communication','Navigating misunderstandings','Reflect on how a family might respond to a misunderstanding.'),
 ('Communication','Planning a care conversation','Prepare questions and allow time for a care discussion.'),
 ('Communication','Family communication training','Explore what a communication partner training programme involves.'),
 ('Communication','Adapting to changing needs','Discuss how communication support might change over time.'),
 ('Communication','Reflecting after a conversation','Consider what worked and what might be adjusted next time.'),
 ('Communication','Discussing communication with a professional','Prepare examples to discuss with a speech-language professional.'),
 ('Support','Recognising caregiver strain','Reflect on signs that a caregiver may need more support.'),
 ('Support','Planning a break','Consider possible ways to schedule a break from caregiving.'),
 ('Support','Mapping sources of support','List trusted people and community support options.'),
 ('Support','Sharing responsibilities','Discuss how family members might share practical responsibilities.'),
 ('Support','Asking for help','Identify a specific task another person could help with.'),
 ('Support','Emotional support','Consider who a caregiver can talk to about their experiences.'),
 ('Support','Caregiver education','Explore information and education available to caregivers.'),
 ('Support','Peer support','Consider whether a caregiver support group might be helpful.'),
 ('Support','Choosing support options','Compare support options based on the caregiver’s preferences.'),
 ('Support','Discussing wellbeing','Prepare to discuss caregiver wellbeing with a professional.'),
 ('Support','Family communication about workload','Invite family members to discuss caregiving responsibilities.'),
 ('Support','Making time for rest','Reflect on opportunities for rest in the weekly routine.'),
 ('Support','Understanding different interventions','Explore how psychosocial interventions can differ.'),
 ('Support','Considering personal circumstances','Consider how available time and resources affect support choices.'),
 ('Support','Reviewing support over time','Revisit support needs as circumstances change.'),
 ('Support','Preparing for a support appointment','Write down questions before meeting a support provider.'),
 ('Support','Interpreting intervention evidence','Notice differences in study design and participant groups.'),
 ('Planning','Introduction to family caregiver interventions','Explore the range of interventions described in the review.'),
 ('Planning','Understanding care coordination','Discuss how a care team might coordinate responsibilities.'),
 ('Planning','Caregiver education in context','Consider caregiver education as one part of a broader care plan.'),
 ('Planning','Considering family preferences','Include the preferences of the person and family in care discussions.'),
 ('Planning','Preparing for a care team meeting','List concerns and questions before a team meeting.'),
 ('Planning','Setting a shared priority','Agree on a topic to discuss with the care team.'),
 ('Planning','Reviewing family roles','Consider who is involved and how responsibilities are shared.'),
 ('Planning','Tracking changes for discussion','Record non-sensitive observations for a professional conversation.'),
 ('Planning','Exploring community resources','Identify local services to verify independently.'),
 ('Planning','Considering individual circumstances','Discuss how a family’s circumstances influence care options.'),
 ('Planning','Involving the person in decisions','Support the person’s participation according to their preferences.'),
 ('Planning','Preparing questions about intervention outcomes','Ask what outcomes an intervention is intended to address.'),
 ('Planning','Understanding limits of research','Consider why group-level findings may not apply to an individual.'),
 ('Planning','Evaluating care options','Compare options with a qualified care team.'),
 ('Planning','Following up on a care plan','Plan when to review questions and next steps with professionals.'),
 ('Planning','Finding the original evidence','Read the source paper and identify its methods and limitations.'),
]
SOURCES = {
 'Communication': ('https://pmc.ncbi.nlm.nih.gov/articles/PMC10949353/', 'a systematic review of communication partner training for families'),
 'Support': ('https://pmc.ncbi.nlm.nih.gov/articles/PMC7849618/', 'a systematic review of psychosocial support for caregivers'),
 'Planning': ('https://pmc.ncbi.nlm.nih.gov/articles/PMC8682550/', 'a meta-analysis of family caregiver interventions and care recipient outcomes'),
}
for index, (topic, title, reflection) in enumerate(LESSONS, 1):
    url, description = SOURCES[topic]
    TUTORIALS.append({'title': f'Tutorial {index:02d}: {title}', 'topic': topic, 'stage':'All stages', 'source':url,
      'body': f'This educational learning unit is informed by {description}. The review considers interventions across groups; results and individual circumstances vary. Learning prompt: {reflection} This prompt is for discussion and is not a finding that the specific strategy was tested or proven. Read the original paper for its methods, results and limitations, and consult a qualified professional for individual advice.'})

# Additional synthetic cases: these are fictional teaching examples, not health records.
_MORE_CASES = [
 ('siti','Siti',67,'Mild','planning, communication','Enjoys cooking with her sister and prefers short conversations.'),
 ('raj','Raj',74,'Mild','repeated questions, communication','Lives with his son and enjoys familiar music.'),
 ('mei','Mei',76,'Moderate','daily care, communication','Family helps with routines; she enjoys quiet afternoons.'),
 ('david','David',80,'Moderate','home safety, family coordination','Lives with family and enjoys gardening.'),
 ('fatimah','Fatimah',83,'Severe','daily care, caregiver support','Family shares daily support; she prefers familiar voices.'),
 ('ong','Ong',69,'Mild','planning, caregiver support','Enjoys walks and conversations with his spouse.'),
 ('devi','Devi',75,'Moderate','communication, caregiver support','Lives with a relative and likes listening to music.'),
 ('amir','Amir',82,'Severe','family coordination, daily care','Relatives share support and want to organise tasks.'),
 ('tan','Tan',73,'Mild','communication, planning','Likes reading and taking part in family decisions.'),
 ('lina','Lina',77,'Moderate','home safety, daily care','Enjoys a predictable routine and visits from friends.'),
 ('arun','Arun',79,'Moderate','repeated questions, caregiver support','Lives with family and prefers familiar surroundings.'),
 ('sarah','Sarah',85,'Severe','caregiver support, family coordination','Family members want help discussing their responsibilities.'),
 ('hani','Hani',68,'Mild','planning, family coordination','Enjoys gardening and wants to discuss future preferences.'),
 ('wong','Wong',72,'Mild','communication, caregiver support','Likes talking about familiar hobbies with family.'),
 ('kumar','Kumar',81,'Moderate','daily care, caregiver support','Lives with his daughter and enjoys listening to the radio.'),
 ('nora','Nora',78,'Moderate','home safety, communication','Prefers quieter spaces and spends time with her family.'),
 ('chen','Chen',84,'Severe','daily care, family coordination','Has several relatives who share daily responsibilities.'),
]
for case_id, name, age, stage, needs, background in _MORE_CASES:
    PROFILES.append({'id':case_id, 'name':f'{name} (fictional)', 'age':age, 'stage':stage, 'needs':needs, 'background':background})

# Two distinct reflective exercises for every base unit. These expand the
# teaching set; they do not represent additional research papers.
for index, (topic, title, reflection) in enumerate(LESSONS, 1):
    url, description = SOURCES[topic]
    for offset, label, activity in [
        (50, 'Family discussion', f'With a trusted family member, discuss this prompt: {reflection} Record questions and differing preferences without assuming a single approach fits everyone.'),
        (100, 'Professional consultation', f'Prepare a question for a qualified professional about this situation: {reflection} Ask how the review’s evidence and limitations relate to the person’s circumstances.'),
    ]:
        TUTORIALS.append({'title':f'Tutorial {index + offset:03d}: {title} — {label}', 'topic':topic, 'stage':'All stages', 'source':url,
            'body':f'This educational exercise accompanies {description}. {activity} This exercise is a discussion prompt, not a claim that the paper tested this exact activity. Read the linked original study for its methods, findings and limitations.'})
