"""Answer chat requests for care services from the real, admin-verified listings.

The chat looks here first: the `resources` listings that an administrator
verified against a public source (see `public_listing()` in backend/app.py).
Only when none of them matches does it fall back to the invented facilities in
backend/facility_directory.py, which every answer labels as sample data.

A verified listing carries only what its provider publishes. Fees, ratings,
vacancies, care languages, wheelchair access and transport are not part of it,
so a request for those cannot filter verified listings, and the answer says so
instead of guessing.
"""

import re

from sqlalchemy import func, select

from backend.facility_directory import (
    CITY_ALIASES as SAMPLE_CITY_ALIASES,
    STATE_ALIASES,
    FacilitySearch,
    mentioned_option,
    normalize,
    phrase_pattern,
)

# How caregivers name each listing type, in English, Malay and Chinese.
TYPE_ALIASES = {
    'Day Care': ('day care', 'daycare', 'day centre', 'day center', 'adult day care', 'penjagaan siang',
                 'pusat jagaan harian', '日间护理', '日間護理', '日间照护', '日間照護', '日托'),
    'Respite Care': ('respite', 'respite care', 'temporary care', 'short stay', 'penjagaan sementara',
                     'penjagaan rehat', '喘息护理', '喘息照护', '喘息照護', '喘息服务', '喘息服務', '临时照护', '臨時照護'),
    'Home Care': ('home care', 'homecare', 'home nursing', 'penjagaan di rumah', '居家护理', '居家照护', '居家照護',
                  '上门护理', '上門護理'),
    'Residential Care': ('residential', 'residential care', 'nursing home', 'care home', 'old folks home',
                         'rumah jagaan', 'rumah penjagaan', 'penjagaan kediaman', '住宿护理', '住宿照护', '养老院',
                         '養老院', '安老院', '护理院', '護理院', '疗养院', '療養院'),
    'Clinic': ('clinic', 'clinics', 'memory clinic', 'geriatric', 'geriatrics', 'geriatrician', 'psychogeriatric',
               'elderly psychiatry', 'old age psychiatry', 'klinik', 'klinik memori', 'pakar geriatrik', '门诊', '門診',
               '诊所', '診所', '记忆门诊', '記憶門診', '老年科', '老人科'),
    'Community Support': ('support group', 'support groups', 'community centre', 'community center', 'memory cafe',
                          'memory café', 'dementia cafe', 'dementia café', 'kumpulan sokongan', 'pusat komuniti',
                          '支持小组', '支援小組', '互助小组', '互助小組', '社区中心', '社區中心'),
}
# The sample directory's service keys, for the types both directories share.
SAMPLE_SERVICES = {'Day Care': 'day_care', 'Respite Care': 'respite', 'Home Care': 'home_care',
                   'Residential Care': 'residential'}
# Other names for the places verified listings are in, on top of the sample directory's city names.
PLACE_ALIASES = {
    **SAMPLE_CITY_ALIASES,
    'petaling jaya': (*SAMPLE_CITY_ALIASES['petaling jaya'], 'kota damansara', '八打灵', '八打靈'),
    'subang jaya': ('subang', 'usj', 'bandar sunway', 'sunway', '梳邦再也', '梳邦'),
    'sungai buloh': ('sg buloh', 'sg. buloh', '双溪毛糯', '雙溪毛糯'),
    'batu caves': ('selayang', '黑风洞', '黑風洞', '士拉央'),
    'puncak alam': ('bandar puncak alam',),
}
UNPUBLISHED_FILTERS = ('max_budget', 'min_rating', 'language', 'availability', 'wheelchair', 'transport')
SHOWN = 6

TYPE_WORDS = {
    'en': {'Day Care': 'day care', 'Respite Care': 'respite care', 'Home Care': 'home care',
           'Residential Care': 'residential care', 'Clinic': 'clinics', 'Community Support': 'community support'},
    'ms': {'Day Care': 'penjagaan siang', 'Respite Care': 'penjagaan sementara', 'Home Care': 'penjagaan di rumah',
           'Residential Care': 'penjagaan kediaman', 'Clinic': 'klinik', 'Community Support': 'sokongan komuniti'},
    'zh': {'Day Care': '日间护理', 'Respite Care': '喘息护理', 'Home Care': '居家护理', 'Residential Care': '住宿护理',
           'Clinic': '诊所', 'Community Support': '社区支持'},
}
TYPE_LABELS = {
    'en': {key: key for key in TYPE_ALIASES},
    'ms': {'Day Care': 'Penjagaan Siang', 'Respite Care': 'Penjagaan Sementara', 'Home Care': 'Penjagaan di Rumah',
           'Residential Care': 'Penjagaan Kediaman', 'Clinic': 'Klinik', 'Community Support': 'Sokongan Komuniti'},
    'zh': TYPE_WORDS['zh'],
}
# A question that asks where to find a service, as opposed to what one is.
FIND_CUE = re.compile(
    r'\b(?:find|where|nearby|near me|search|recommend|looking for|cari|mana|berdekatan|cadang(?:kan)?)\b'
    r'|查找|帮我找|幫我找|找|哪里|哪裡|附近|推荐|推薦|有没有|有沒有', re.I)
DEFINITION = re.compile(r'^(?:what is|what are|what does|define|apa itu)\b|是什么[？?\s]*$|是什麼[？?\s]*$', re.I)


def language_of(language: str) -> str:
    return language if language in TYPE_WORDS else 'en'


def mentioned_all(text: str, options: dict[str, tuple[str, ...]]) -> list[str]:
    """Every option the text names, in the options' order."""
    text = normalize(text)
    return [key for key, aliases in options.items()
            if any(re.search(phrase_pattern(normalize(alias)), text) for alias in (key, *aliases))]


def looks_like_service_search(question: str) -> bool:
    """A request to find a listing type the sample directory has no word for, such as a memory clinic."""
    text = normalize(question)
    if DEFINITION.search(text) or not mentioned_all(text, TYPE_ALIASES):
        return False
    return bool(FIND_CUE.search(text) or mentioned_option(text, PLACE_ALIASES | STATE_ALIASES))


def describe_request(question: str, context: str, cities: list[str], states: list[str]) -> dict:
    """The listing types and places a question asks for.

    `context` (earlier filters in the conversation) is used for a type or place
    only when the question names none. A place with no verified listing is kept
    as `other_place`, so the answer can say there is nothing verified there yet.
    """
    def places_in(text: str) -> tuple[list[str], list[str], str]:
        found_cities = [city for city in cities if mentioned_all(text, {city: PLACE_ALIASES.get(city.casefold(), ())})]
        found_states = [] if found_cities else [
            state for state in states if mentioned_all(text, {state: STATE_ALIASES.get(state.casefold(), ())})]
        other = '' if found_cities or found_states else mentioned_option(normalize(text), STATE_ALIASES | SAMPLE_CITY_ALIASES)
        return found_cities, found_states, other

    types = mentioned_all(question, TYPE_ALIASES) or mentioned_all(context, TYPE_ALIASES)
    found_cities, found_states, other = places_in(question)
    if not (found_cities or found_states or other) and context:
        found_cities, found_states, other = places_in(context)
    place = ', '.join(found_cities or found_states) or other.title()
    return {'types': types, 'cities': found_cities, 'states': found_states, 'place': place, 'other_place': bool(other)}


def lookup(core, db, question: str, context: str = '') -> dict:
    """Verified listings (`public_listing()`) of the types and places the question asks for."""
    Resource = core.Resource
    listed = db.execute(select(Resource.city, Resource.state).where(core.public_listing()).distinct()).all()
    request = describe_request(question, context, sorted({city for city, _ in listed if city}),
                               sorted({state for _, state in listed if state}))
    total = db.scalar(select(func.count()).select_from(Resource).where(core.public_listing())) or 0
    rows = []
    if total and not request['other_place']:
        stmt = select(Resource).where(core.public_listing())
        if request['types']:
            stmt = stmt.where(Resource.type.in_(request['types']))
        if request['cities']:
            stmt = stmt.where(Resource.city.in_(request['cities']))
        elif request['states']:
            stmt = stmt.where(Resource.state.in_(request['states']))
        rows = db.scalars(stmt.order_by(Resource.name)).all()
    return {**request, 'total': total, 'count': len(rows), 'items': [core.res_out(row) for row in rows[:SHOWN]]}


def unpublished_filters(filters: FacilitySearch) -> list[str]:
    """Requested filters that verified listings cannot answer, because providers do not publish them."""
    asked = [key for key in UNPUBLISHED_FILTERS if getattr(filters, key) is not None]
    return asked + (['sort'] if filters.sort != 'recommended' else [])


def sample_fits(found: dict) -> bool:
    """Whether the sample directory has the kind of service asked for (it has no clinics or support groups)."""
    return not found['types'] or any(kind in SAMPLE_SERVICES for kind in found['types'])


def _asked(language: str, found: dict) -> str:
    """What was asked for, as the end of a sentence: ' for day care in Petaling Jaya'."""
    kinds = [TYPE_WORDS[language][kind] for kind in found['types']]
    place = found['place']
    if language == 'zh':
        named = '、'.join(part for part in (place, '或'.join(kinds)) if part)
        return f'（{named}）' if named else ''
    joiner, kind_word, place_word = (' or ', ' for ', ' in ') if language == 'en' else (' atau ', ' untuk ', ' di ')
    return (kind_word + joiner.join(kinds) if kinds else '') + (place_word + place if place else '')


def no_match_sentence(language: str, found: dict) -> str:
    """Says that no verified listing matches, before any sample results."""
    language = language_of(language)
    total, asked = found['total'], _asked(language, found)
    if not total:
        return {'en': 'CareBridge has no verified services listed yet.',
                'ms': 'CareBridge belum menyenaraikan sebarang perkhidmatan yang disahkan.',
                'zh': 'CareBridge 目前还没有已核实的服务。'}[language]
    service = 'service' if total == 1 else 'services'
    return {
        'en': f'None of the {total} verified {service} in CareBridge is{asked} yet. Find support lists them all.',
        'ms': f'Belum ada perkhidmatan disahkan{asked} antara {total} perkhidmatan disahkan dalam CareBridge. '
              'Cari sokongan menyenaraikan kesemuanya.',
        'zh': f'CareBridge 的 {total} 项已核实服务中，暂时没有符合{asked}的服务。“查找照护支持”列出了全部服务。',
    }[language]


def verified_answer(language: str, found: dict, unpublished: list[str], rationale: str = '') -> str:
    """The chat answer for verified listings: only what the listings hold, and what still needs checking."""
    language = language_of(language)
    count, shown = found['count'], len(found['items'])
    asked = _asked(language, found)
    parts = [rationale] if rationale else []
    service = 'service' if count == 1 else 'services'
    parts.append({
        'en': f'I found {count} verified {service}{asked}. '
              'A CareBridge administrator checked each one against its public source.',
        'ms': f'Saya menemui {count} perkhidmatan disahkan{asked}. '
              'Setiap satu telah disemak oleh pentadbir CareBridge berdasarkan sumber awamnya.',
        'zh': f'找到 {count} 项已核实的服务{asked}。每一项都由 CareBridge 管理员对照公开来源核实过。',
    }[language])
    labels = TYPE_LABELS[language]
    parts.append('\n'.join(f'{index}. {item["name"]} ({labels.get(item["type"], item["type"])} · {item["city"]})'
                           for index, item in enumerate(found['items'], 1)))
    if count > shown:
        parts.append({'en': f'These are the first {shown}. Find support lists all {count}, with a map.',
                      'ms': f'Ini {shown} yang pertama. Cari sokongan menyenaraikan kesemua {count}, dengan peta.',
                      'zh': f'以上是前 {shown} 项。“查找照护支持”列出全部 {count} 项，并附地图。'}[language])
    if unpublished:
        parts.append({
            'en': 'I could not filter or sort by fees, ratings, vacancies, care languages, wheelchair access or '
                  'transport, because verified listings do not have these as searchable details.',
            'ms': 'Saya tidak dapat menapis atau menyusun mengikut yuran, penilaian, kekosongan, bahasa penjagaan, akses '
                  'kerusi roda atau pengangkutan, kerana senarai disahkan tidak mempunyai butiran ini untuk dicari.',
            'zh': '无法按费用、评分、空位、照护语言、轮椅通道或接送筛选或排序，因为已核实服务没有可供搜索的这些信息。',
        }[language])
    parts.append({
        'en': 'Opening hours, fees and accepted dementia stages appear only when the provider publishes them. '
              'Confirm them, and whether there is a place, with the provider before you visit.',
        'ms': 'Waktu operasi, yuran dan tahap demensia yang diterima hanya dipaparkan jika penyedia menerbitkannya. '
              'Sahkan perkara ini, dan sama ada ada tempat, dengan penyedia sebelum berkunjung.',
        'zh': '营业时间、费用和接收的失智症阶段只有在机构公布时才会显示。前往前请向机构确认这些信息以及是否有空位。',
    }[language])
    return '\n\n'.join(parts)


def tool_result(found: dict, filters: FacilitySearch) -> dict:
    """The chat card data for verified listings. `facility_filters` keeps the conversation's filters for follow-ups."""
    return {
        'tool': 'facilities', 'sample_data': False, 'verified_listings': True,
        'items': found['items'], 'count': found['count'], 'verified_total': found['total'],
        'city': found['place'], 'service_types': found['types'],
        'facility_filters': filters.model_dump(exclude_defaults=True),
        'unpublished_filters': unpublished_filters(filters),
    }


def context_for(filters: FacilitySearch) -> str:
    """Earlier filters as text, so a follow-up such as 'what about Subang Jaya?' keeps the service asked for."""
    return ' '.join(part.replace('_', ' ') for part in (filters.city, filters.service) if part)
