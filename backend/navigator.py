"""Care needs navigator: a fixed, explainable set of rules (proposal Objective 2).

Given the care stage a clinician identified and the kind of support a family
wants, it suggests a few care guides and verified services, and says why each
one was suggested. There is no scoring model: every suggestion comes from the
tables below, so the same choice always gives the same suggestions and the
same reasons, and anyone can check a reason against these tables.

Every reason is a fixed sentence, not text built from parts, so the interface
can translate it word for word. It is guided browsing, not clinical staging,
diagnosis or triage.
"""

STAGES = ('Mild', 'Moderate', 'Severe')
NEEDS = ('General support', 'Finding services', 'Daily care', 'Safety at home', 'Caregiver wellbeing')
MAX_GUIDES = 3
MAX_SERVICES = 3

# For each need, the kinds of service that help, most suitable first, and why.
# The reasons describe the kind of service, never a particular provider.
SERVICE_RULES = {
    'General support': (
        ('Community Support', 'Usually offers advice, caregiver talks and support groups for families.'),
        ('Clinic', 'A memory or geriatric clinic can confirm the diagnosis and review the care plan.'),
        ('Day Care', 'Runs supervised activities during the day, which also gives the family time to rest.'),
    ),
    'Finding services': (
        ('Clinic', 'A memory or geriatric clinic is a good first contact for assessment and referrals.'),
        ('Community Support', 'Can explain which local services exist and how to reach them.'),
        ('Day Care', 'Runs supervised activities during the day, which also gives the family time to rest.'),
        ('Home Care', 'Sends trained carers to help at home.'),
        ('Respite Care', 'Looks after the person for a short stay so the family can rest.'),
        ('Residential Care', 'Gives care around the clock when care at home is no longer enough.'),
    ),
    'Daily care': (
        ('Home Care', 'Sends trained carers to help with bathing, meals and routines at home.'),
        ('Day Care', 'Gives structured activities and meals during the day.'),
        ('Residential Care', 'Gives help with daily care around the clock.'),
        ('Respite Care', 'Covers daily care for a short stay when the family needs a break.'),
        ('Clinic', 'A clinic can advise when eating, sleep or toileting become harder.'),
    ),
    'Safety at home': (
        ('Home Care', 'Trained carers can spot and reduce risks at home.'),
        ('Community Support', 'Can advise on home safety and what to do if the person gets lost.'),
        ('Day Care', 'Offers a supervised, safe place during the day.'),
        ('Clinic', 'A clinic can review falls, wandering or other safety worries.'),
    ),
    'Caregiver wellbeing': (
        ('Respite Care', 'Looks after the person for a short stay so you can rest.'),
        ('Community Support', 'Usually runs caregiver support groups and talks.'),
        ('Day Care', 'Gives you regular time off during the day.'),
        ('Home Care', 'Shares the daily care load at home.'),
    ),
}

# For each need, the care guide categories that help, in order.
GUIDE_RULES = {
    'General support': ('communication', 'repetition', 'agitation', 'sleep'),
    'Finding services': ('hospital', 'communication'),
    'Daily care': ('bathing', 'eating', 'toileting', 'sleep'),
    'Safety at home': ('safety', 'wandering', 'bathing'),
    'Caregiver wellbeing': ('sleep', 'agitation', 'repetition'),
}

CATEGORY_REASONS = {
    'communication': 'Helps you talk and listen in ways that cause less frustration.',
    'repetition': 'Helps you respond calmly to repeated questions and actions.',
    'agitation': 'Helps you calm restlessness and notice what sets it off.',
    'bathing': 'Makes bathing and personal care calmer and safer.',
    'eating': 'Helps with meals, drinks and loss of appetite.',
    'sleep': 'Helps with night waking and restless evenings.',
    'toileting': 'Helps with toilet routines and accidents, with dignity.',
    'wandering': 'Helps prevent getting lost, and plan what to do if it happens.',
    'safety': 'Helps make the home safer and lower the risk of falls.',
    'hospital': 'Helps you prepare for clinic and hospital visits.',
}
# Where the same guide helps a need for a different reason.
GUIDE_REASON_FOR_NEED = {
    ('Caregiver wellbeing', 'sleep'): 'Calmer nights help you rest as well.',
    ('Caregiver wellbeing', 'agitation'): 'Fewer difficult moments lower the strain on you.',
    ('Caregiver wellbeing', 'repetition'): 'Helps you stay patient when the same question comes again.',
}
CAREGIVER_GUIDE_TOPIC = 'Support'
CAREGIVER_GUIDE_REASON = 'Focuses on looking after yourself as a caregiver.'

# Situations that commonly come up at each stage. A guide for one of these is
# listed first and says so; it is general guidance, not a clinical rule.
STAGE_COMMON = {
    'Mild': ('communication', 'repetition', 'hospital', 'safety'),
    'Moderate': ('agitation', 'wandering', 'bathing', 'sleep', 'repetition'),
    'Severe': ('eating', 'toileting', 'bathing', 'safety', 'communication'),
}
STAGE_GUIDE_NOTE = {
    'Mild': 'Often needed at the mild stage.',
    'Moderate': 'Often needed at the moderate stage.',
    'Severe': 'Often needed at the severe stage.',
}
ANY_STAGE_GUIDE_NOTE = 'Suitable at every stage.'

STAGE_SERVICE_NOTE = {
    'Mild': 'Accepts the mild stage.',
    'Moderate': 'Accepts the moderate stage.',
    'Severe': 'Accepts the severe stage.',
}
ALL_STAGES_SERVICE_NOTE = 'Accepts every stage.'
UNPUBLISHED_STAGE_NOTE = 'Does not publish which stages it accepts, so call to check.'

# The guide shown for a category when the first one is not the best start.
PREFERRED_METHOD = {'toileting': 'METHOD-042'}

NOTICE = 'Guided browsing only. This is not a clinical staging, diagnosis, or emergency triage tool.'


def service_stage_note(listing_stage: str, stage: str) -> str:
    if listing_stage == stage:
        return STAGE_SERVICE_NOTE[stage]
    if listing_stage == 'All stages':
        return ALL_STAGES_SERVICE_NOTE
    return UNPUBLISHED_STAGE_NOTE


def guide_categories(stage: str, need: str) -> list[str]:
    """The need's categories, with those common at this stage first."""
    common = STAGE_COMMON[stage]
    return sorted(GUIDE_RULES[need], key=lambda category: category not in common)


def pick_methods(methods: list[dict], categories: list[str], count: int) -> list[dict]:
    """One guide from each category in turn, then a second from each, until there are enough."""
    by_category = {}
    for method in sorted(methods, key=lambda m: m['id']):
        by_category.setdefault(method['category'], []).append(method)
    for category, preferred in PREFERRED_METHOD.items():
        group = by_category.get(category, [])
        group.sort(key=lambda m: m['id'] != preferred)
    picked, depth = [], 0
    while len(picked) < count and any(len(by_category.get(c, [])) > depth for c in categories):
        for category in categories:
            group = by_category.get(category, [])
            if depth < len(group) and len(picked) < count:
                picked.append(group[depth])
        depth += 1
    return picked


def method_item(method: dict, stage: str, need: str) -> dict:
    category = method['category']
    reason = GUIDE_REASON_FOR_NEED.get((need, category), CATEGORY_REASONS.get(category, ''))
    note = STAGE_GUIDE_NOTE[stage] if category in STAGE_COMMON[stage] else ANY_STAGE_GUIDE_NOTE
    return {'kind': 'method', 'id': method['id'], 'title': method['title'], 'topic': category.capitalize(),
            'teaser': (method.get('care_steps') or [''])[0], 'reasons': [r for r in (reason, note) if r]}


def knowledge_item(doc: dict) -> dict:
    return {'kind': 'knowledge', 'id': doc['id'], 'title': doc['title'], 'topic': doc['topic'],
            'teaser': doc.get('body', '')[:180], 'reasons': [CAREGIVER_GUIDE_REASON, ANY_STAGE_GUIDE_NOTE]}


def recommend(stage: str, need: str, listings: list[dict], methods: list[dict], docs: list[dict]) -> dict:
    """Suggestions for a stage and need.

    `listings` are the verified listings caregivers can see that accept the
    stage or do not say; `methods` are the cited care methods; `docs` are the
    published guides (used for caregiver wellbeing).
    """
    rules = SERVICE_RULES[need]
    rank = {kind: i for i, (kind, _) in enumerate(rules)}
    why = dict(rules)
    matching = sorted((r for r in listings if r['type'] in rank), key=lambda r: (rank[r['type']], r['name'].lower()))
    services = [{**r, 'reasons': [why[r['type']], service_stage_note(r.get('stage') or '', stage)]}
                for r in matching[:MAX_SERVICES]]

    guides = []
    if need == 'Caregiver wellbeing':
        support = sorted((d for d in docs if d.get('topic') == CAREGIVER_GUIDE_TOPIC), key=lambda d: (bool(d.get('demo')), d['id']))
        guides += [knowledge_item(d) for d in support[:1]]
    guides += [method_item(m, stage, need) for m in pick_methods(methods, guide_categories(stage, need), MAX_GUIDES - len(guides))]

    return {'stage': stage, 'need': need, 'guides': guides, 'resources': services,
            'more_resources': max(0, len(matching) - MAX_SERVICES), 'notice': NOTICE}
