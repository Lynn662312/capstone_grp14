"""Search the synthetic Malaysian care facility directory used by the map and chat.

Every facility here is invented: names, places, monthly fees, ratings and reviews
are sample data for demonstrating the search, not real services. Each one says so
in `sample_label`, and every answer built from them must say so too. Real,
admin-verified services are the `resources` listings in backend/app.py.
"""

import re
from functools import lru_cache
from pathlib import Path
from typing import Annotated, Literal
from unicodedata import normalize as normalize_unicode

from fastapi import APIRouter, Query
from pydantic import BaseModel, Field, computed_field


Service = Literal['day_care', 'residential', 'respite', 'home_care', 'memory_care']
Language = Literal['en', 'ms', 'zh', 'ta']
Availability = Literal['available', 'waitlist']
Sort = Literal['recommended', 'price_asc', 'rating_desc']
SAMPLE_LABEL = 'Sample data, not real'
# Shown before any answer built from this directory, in the answer's language.
SAMPLE_NOTICE = {
    'en': 'Sample data, not real: these care facilities are invented to demonstrate the search, '
          'and so are their fees, ratings and reviews. For real, verified services, open Find support.',
    'zh': '示例数据，并非真实：以下照护机构及其费用、评分和评价均为演示搜索功能而虚构。'
          '如需真实、已核实的服务，请打开“查找照护支持”。',
    'ms': 'Data contoh, bukan sebenar: pusat penjagaan ini, serta yuran, penilaian dan ulasannya, '
          'direka untuk menunjukkan carian. Untuk perkhidmatan sebenar yang disahkan, buka Cari sokongan.',
}
DATA = Path(__file__).resolve().parents[1] / 'data/mock/facilities.jsonl'
router = APIRouter(tags=['facility directory'])

CITY_ALIASES = {
    'kuala lumpur': ('kl', '吉隆坡'),
    'petaling jaya': ('pj', '八打灵再也', '八打靈再也'),
    'shah alam': ('莎阿南', '莎亞南'),
    'george town': ('georgetown', 'penang', 'pinang', 'pulau pinang', '槟城', '檳城', '乔治市', '喬治市'),
    'ipoh': ('怡保',),
    'johor bahru': ('jb', 'johor', '新山', '柔佛'),
    'seremban': ('芙蓉',),
    'melaka': ('malacca', '马六甲', '馬六甲'),
    'kota kinabalu': ('kk', '沙巴', '亚庇', '亞庇'),
    'kuching': ('古晋', '古晉'),
}
STATE_ALIASES = {
    'selangor': ('雪兰莪', '雪蘭莪'),
    'penang': ('pinang', 'pulau pinang', '槟城', '檳城'),
    'perak': ('霹雳', '霹靂'),
    'johor': ('柔佛',),
    'negeri sembilan': ('森美兰', '森美蘭'),
    'melaka': ('malacca', '马六甲', '馬六甲'),
    'sabah': ('沙巴',),
    'sarawak': ('砂拉越', '沙捞越', '砂勞越'),
}
SERVICE_ALIASES = {
    'day_care': ('day care', 'daycare', 'day centre', 'day center', 'penjagaan siang', '日间护理', '日間護理', '日托'),
    'residential': ('residential care', 'nursing home', 'kediaman', '住养护理', '住宿护理', '养老院'),
    'respite': ('respite care', 'temporary care', 'penjagaan sementara', '喘息护理', '临时照护'),
    'home_care': ('home care', 'penjagaan di rumah', '居家护理', '居家照护', '上门护理'),
    'memory_care': ('memory care', 'dementia care', 'penjagaan demensia', '记忆照护', '失智症照护'),
}
LANGUAGE_ALIASES = {
    'en': ('english', 'bahasa inggeris', '英文', '英语', '英語'),
    'ms': ('malay', 'bahasa melayu', 'bahasa malaysia', '马来语', '馬來語'),
    'zh': ('chinese', 'mandarin', 'bahasa cina', '中文', '华语', '華語', '普通话', '普通話'),
    'ta': ('tamil', 'bahasa tamil', '泰米尔语', '淡米尔语'),
}

PRICE_NUMBER = r'([0-9]{1,3}(?:[, ][0-9]{3})+|[0-9]+(?:\.[0-9]+)?)\s*([kK])?(?!\d|\.\d)'
CURRENCY = r'(?:(?<![a-z])(?:rm|myr)\s*|马币\s*|馬幣\s*|令吉\s*)'
MAXIMUM = r'(?:budget|under|up to|below|less than|within|no more than|max(?:imum)?|bajet|di bawah|hingga|tidak lebih|kurang daripada|预算|預算|不超过|不超過|低于|低於|最多|上限)'
MONTHLY = r'(?:/\s*(?:month|mo|bulan|月)|(?:per|a|se)\s*(?:month|bulan)|monthly|sebulan|每月|每个月|每個月)'
OTHER_PERIOD = r'^\s*(?:/\s*|per\s+|a\s+|se\s*)?(?:hour\b|day\b|week\b|visit\b|jam\b|hari\b|minggu\b|lawatan\b|每小时|每小時|每天|每日|每周|每週|每次|/天|/日|/周|/週|/次)'


class Review(BaseModel):
    author: str
    rating: int = Field(ge=1, le=5)
    comment: str


class Facility(BaseModel):
    id: str
    name: str
    city: str
    state: str
    service: Service
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    monthly_cost_myr: int = Field(gt=0)
    rating: float = Field(ge=1, le=5)
    reviews: list[Review] = Field(min_length=1)
    languages: list[Language] = Field(min_length=1)
    availability: Availability
    wheelchair: bool
    transport: bool
    staffing: str
    description: str
    demo: Literal[True]

    @computed_field
    @property
    def sample_label(self) -> str:
        """Every record is invented, including its fee, rating and reviews."""
        return SAMPLE_LABEL


class FacilitySearch(BaseModel):
    q: str = Field(default='', max_length=120)
    city: str = Field(default='', max_length=80)
    service: str = Field(default='', max_length=60)
    max_budget: int | None = Field(default=None, ge=0)
    min_rating: float | None = Field(default=None, ge=1, le=5)
    language: Language | None = None
    availability: Availability | None = None
    wheelchair: bool | None = None
    transport: bool | None = None
    sort: Sort = 'recommended'


@lru_cache(maxsize=1)
def directory() -> tuple[Facility, ...]:
    with DATA.open(encoding='utf-8') as source:
        return tuple(Facility.model_validate_json(line) for line in source if line.strip())


def normalize(value: str) -> str:
    return ' '.join(normalize_unicode('NFKC', value).casefold().replace('_', ' ').replace('-', ' ').split())


def matches(value: str, key: str, aliases: dict[str, tuple[str, ...]]) -> bool:
    return value in {normalize(item) for item in (key, *aliases.get(key.casefold(), ()))}


def phrase_pattern(phrase: str) -> str:
    if phrase.isascii():
        return r'(?<![a-z0-9])' + re.escape(phrase).replace(r'\ ', r'[\s_-]+') + r'(?![a-z0-9])'
    return re.escape(phrase)


def mentioned_option(question: str, options: dict[str, tuple[str, ...]]) -> str:
    terms = [(normalize(alias), key) for key, aliases in options.items() for alias in (key, *aliases)]
    for alias, key in sorted(terms, key=lambda term: len(term[0]), reverse=True):
        if re.search(phrase_pattern(alias), question):
            return key
    return ''


def monthly_budget(question: str) -> int | None:
    patterns = (
        rf'{CURRENCY}{PRICE_NUMBER}',
        rf'{PRICE_NUMBER}\s*(?:令吉|马币|馬幣|\b(?:rm|myr)\b)',
        rf'{MAXIMUM}\s*(?:[=:≤]|is|of|ialah|为|為)?\s*{PRICE_NUMBER}',
        rf'{PRICE_NUMBER}\s*{MONTHLY}',
    )
    for pattern in patterns:
        for match in re.finditer(pattern, question):
            tail = question[match.end():]
            if re.match(r'\s*(?:stars?\b|bintang\b|星)', tail):
                continue
            if re.match(OTHER_PERIOD, tail) or re.search(
                r'(?:每天|每日|每周|每週|每小时|每小時|每次)\s*$', question[:match.start()]
            ):
                continue
            amount = float(match[1].replace(',', '').replace(' ', ''))
            amount *= 1000 if match[2] else 1
            if amount <= 100_000_000:
                return int(amount)
    return None


def requested_language(question: str) -> Language | None:
    for language, aliases in LANGUAGE_ALIASES.items():
        group = '|'.join(phrase_pattern(alias) for alias in aliases)
        if re.search(
            rf'(?:speaks?|speaking|staff (?:in|who speak)|care in|language support(?: in)?|berbahasa|'
            rf'bertutur(?:\s+dalam)?|kakitangan\s+boleh(?:\s+bercakap)?|会说|會說|能说|能說|会|會|懂|提供|支持)\s*(?:{group})'
            rf'|(?:{group})\s*(?:[- ]speaking|language support|staff\b|care\b|照护|照護|护理|護理|服务|服務|员工|員工)',
            question,
        ):
            return language
    return None


def infer_facility_filters(question: str) -> FacilitySearch:
    question = normalize_unicode('NFKC', question).casefold()
    filters = FacilitySearch(
        city=mentioned_option(question, CITY_ALIASES | STATE_ALIASES),
        service=mentioned_option(question, SERVICE_ALIASES),
        max_budget=monthly_budget(question),
        language=requested_language(question),
    )
    rating = re.search(
        r'(?:rating(?:\s+of)?|rated|minimum\s+rating|penilaian|min(?:imum)?\s+|评分|評分|至少)\s*'
        r'(?:at\s+least|above|over|of|≥|>=|至少|不低于|不低於)?\s*([1-5](?:\.\d+)?)\s*'
        r'(?=\s*(?:stars?|bintang|星)|\b)|([1-5](?:\.\d+)?)\s*(?:stars?|bintang|星)',
        question,
    )
    if rating:
        score = float(rating[1] or rating[2])
        if 1 <= score <= 5:
            filters.min_rating = score
    if re.search(r'wait\s*list|senarai\s+menunggu|候补|候補|等候名单|等候名單', question):
        filters.availability = 'waitlist'
    if re.search(r'available(?: now)?\b|vacanc(?:y|ies)\b|open\s+slots?|kekosongan|ada\s+tempat|有空位|有床位|可入住|无需等候|無需等候', question):
        filters.availability = 'available'
    if re.search(r'wheelchair|step[- ]free|kerusi\s+roda|轮椅|輪椅|无障碍|無障礙', question):
        filters.wheelchair = True
    if re.search(r'\b(?:transport|shuttle|pickup|pick[- ]up|pengangkutan)\b|接送', question):
        filters.transport = True
    if re.search(r'cheapest|lowest\s+(?:cost|price)|price\s+(?:low|ascending)|termurah|最便宜|价格最低|價格最低', question):
        filters.sort = 'price_asc'
    elif re.search(r'highest\s+rat|best[- ]rated|top[- ]rated|penilaian\s+tertinggi|评分最高|評分最高', question):
        filters.sort = 'rating_desc'
    return filters


def looks_like_facility_search(question: str) -> bool:
    question = normalize_unicode('NFKC', question).casefold()
    if re.search(
        r'^(?:please\s+|请|請|sila\s+)?(?:添加任务|新增任务|添加任務|新增任務|记录[:：]|記錄[:：]|'
        r'add (?:a )?task|create (?:a )?task|make (?:a )?task|tambah tugas|catatkan)'
        r'|预约|預約|\b(?:appointment|temu janji|schedule a visit|book a visit)\b',
        question,
    ):
        return False
    if re.search(r'^(?:what is|what are|define|apa itu)\b|是什么[？?\s]*$|是什麼[？?\s]*$', question):
        return False
    if re.search(r'\b(?:care (?:facilit(?:y|ies)|cent(?:re|er)s?|homes?|providers?)|nursing homes?|'
                 r'pusat penjagaan|rumah jagaan|rumah penjagaan)\b|照护机构|照護機構|护理机构|護理機構|'
                 r'护理中心|護理中心|照护中心|照護中心|养老院|養老院|托老所|护理院|護理院', question):
        return True
    service = mentioned_option(question, SERVICE_ALIASES)
    return bool(service and (mentioned_option(question, CITY_ALIASES | STATE_ALIASES) or re.search(
        rf'\b(?:find|where|nearby|search|recommend|compare|locations?|price|cost|cari|mana|berdekatan|'
        rf'cadang(?:kan)?|kos|harga)\b|查找|帮我找|幫我找|查询|查詢|附近|哪里|哪裡|推荐|推薦|费用|費用|{MAXIMUM}',
        question,
    )))


def search_facilities(filters: FacilitySearch) -> list[Facility]:
    query = normalize(filters.q)
    city = normalize(filters.city)
    service = normalize(filters.service)
    results = []
    for facility in directory():
        if city and not (matches(city, facility.state, STATE_ALIASES) or matches(city, facility.city, CITY_ALIASES)):
            continue
        if service and not matches(service, facility.service, SERVICE_ALIASES):
            continue
        if filters.max_budget is not None and facility.monthly_cost_myr > filters.max_budget:
            continue
        if filters.min_rating is not None and facility.rating < filters.min_rating:
            continue
        if filters.language and filters.language not in facility.languages:
            continue
        if filters.availability and facility.availability != filters.availability:
            continue
        if filters.wheelchair is not None and facility.wheelchair != filters.wheelchair:
            continue
        if filters.transport is not None and facility.transport != filters.transport:
            continue
        words = normalize(' '.join((facility.id, facility.name, facility.city, facility.state,
                                    facility.service, facility.description, facility.staffing,
                                    *CITY_ALIASES.get(facility.city.casefold(), ()),
                                    *SERVICE_ALIASES.get(facility.service, ()))))
        if query and not all(word in words for word in query.split()):
            continue
        results.append(facility)

    if filters.sort == 'price_asc':
        results.sort(key=lambda item: (item.monthly_cost_myr, -item.rating, item.id))
    elif filters.sort == 'rating_desc':
        results.sort(key=lambda item: (-item.rating, item.monthly_cost_myr, item.id))
    else:
        results.sort(key=lambda item: (item.availability != 'available', -item.rating, item.id))
    return results


@router.get('/api/facilities-map', response_model=list[Facility])
def facilities_map(
    q: Annotated[str, Query(max_length=120)] = '',
    city: Annotated[str, Query(max_length=80)] = '',
    service: Annotated[str, Query(max_length=60)] = '',
    max_budget: Annotated[int | None, Query(ge=0)] = None,
    min_rating: Annotated[float | None, Query(ge=1, le=5)] = None,
    language: Language | None = None,
    availability: Availability | None = None,
    wheelchair: bool | None = None,
    transport: bool | None = None,
    sort: Sort = 'recommended',
):
    return search_facilities(FacilitySearch(
        q=q, city=city, service=service, max_budget=max_budget, min_rating=min_rating,
        language=language, availability=availability, wheelchair=wheelchair, transport=transport, sort=sort,
    ))
