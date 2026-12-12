"""Search the synthetic Malaysian care facility directory used by the map and chat."""

import re
from functools import lru_cache
from pathlib import Path
from typing import Annotated, Literal
from unicodedata import normalize as normalize_unicode

from fastapi import APIRouter, Query
from pydantic import BaseModel, Field


Service = Literal['day_care', 'residential', 'respite', 'home_care', 'memory_care']
Language = Literal['en', 'ms', 'zh', 'ta']
Availability = Literal['available', 'waitlist']
Sort = Literal['recommended', 'price_asc', 'rating_desc']
DATA = Path(__file__).resolve().parents[1] / 'data/mock/facilities.jsonl'
router = APIRouter(tags=['facility directory'])

CITY_ALIASES = {
    'kuala lumpur': ('kl', '吉隆坡'),
    'petaling jaya': ('pj', '八打灵再也', '八打靈再也'),
    # Present in the wider resource directory, but currently has no synthetic listing.
    'subang jaya': ('梳邦再也',),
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
    'day_care': (
        'day care', 'daycare', 'day centre', 'day center', 'adult day services',
        'penjagaan siang', 'jagaan siang', 'penjagaan harian', 'jagaan harian',
        'pusat jagaan harian', 'pusat penjagaan harian', 'pusat jagaan siang',
        '日间护理', '日間護理', '日间照护', '日間照護', '日间照护中心', '日間照護中心',
        '日间照料', '日间托管', '日托', '日間托管', '日间看护', '日間看護',
    ),
    'residential': (
        'residential care', 'residential home', 'nursing home', 'nursing homes', 'long term care',
        'kediaman', 'penjagaan kediaman', 'jagaan kediaman', 'rumah orang tua', 'rumah jagaan warga emas',
        'penjagaan jangka panjang', 'jagaan jangka panjang', 'penjagaan berasrama',
        '住养护理', '住養護理', '住宿护理', '住宿照护', '长期照护', '長期照護',
        '长期护理', '長期護理', '长期住养', '長期住養', '养老院', '養老院', '护理院', '護理院',
    ),
    'respite': (
        'respite care', 'temporary care', 'short term care', 'short term respite',
        'penjagaan sementara', 'jagaan sementara', 'penjagaan respite', 'jagaan respite', 'penjagaan jangka pendek',
        '喘息护理', '喘息照护', '喘息照護', '喘息服務', '喘息服务', '临时照护', '臨時照護',
        '短期照护', '短期托护', '短期托管', '短期护理', '短托', '短期照護', '短期護理',
    ),
    'home_care': (
        'home care', 'homecare', 'in home care', 'home nursing', 'home based care', 'home visit', 'home visits',
        'penjagaan di rumah', 'jagaan di rumah', 'penjagaan rumah', 'jururawat di rumah',
        '居家护理', '居家照护', '上门护理', '上门照护', '到家护理', '居家護理', '居家照護', '上門護理', '上門照護',
    ),
    'memory_care': (
        'memory care', 'dementia care', 'dementia specialist care', 'penjagaan demensia', 'jagaan demensia', 'jagaan memori',
        'penjagaan khusus demensia', 'jagaan khas demensia', 'penjagaan memori',
        '记忆照护', '记忆护理', '失智症照护', '失智照护', '失智专护', '失智护理', '失智专项照护',
        '失智症护理', '認知症照護', '认知症照护', '記憶照護', '記憶護理', '失智症照護', '失智照護',
    ),
}
LANGUAGE_ALIASES = {
    'en': ('english', 'bahasa inggeris', 'inggeris', '英文', '英语', '英語'),
    'ms': ('malay', 'bahasa melayu', 'bahasa malaysia', 'melayu', '马来语', '馬來語'),
    'zh': ('chinese', 'mandarin', 'bahasa cina', 'cina', '中文', '华语', '華語', '普通话', '普通話'),
    'ta': ('tamil', 'bahasa tamil', '泰米尔语', '淡米尔语'),
}

PRICE_NUMBER = r'([0-9]{1,3}(?:[, ][0-9]{3})+|[0-9]+(?:\.[0-9]+)?)\s*([kK])?(?!\d|\.\d)'
CURRENCY = r'(?:(?<![a-z])(?:rm|myr)\s*|马币\s*|馬幣\s*|令吉\s*)'
MAXIMUM = r'(?:budget|under|up to|below|less than|within|no more than|max(?:imum)?|bajet|di bawah|hingga|tidak lebih(?: daripada)?|kurang daripada|预算|預算|不(?:要|能)?超过|别超过|不超過|低于|低於|最多|上限|月费|月費)'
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


@lru_cache(maxsize=16)
def _option_terms(options: tuple) -> tuple[re.Pattern, dict[str, str]]:
    # Prefer the longest alias at the same position, e.g. "Pulau Pinang" over "Pinang".
    terms = {}
    for key, aliases in options:
        for alias in (key, *aliases):
            terms.setdefault(normalize(alias), key)
    return re.compile('|'.join(phrase_pattern(t) for t in sorted(terms, key=len, reverse=True))), terms


EXCLUDE_OPTION = re.compile(
    r'(?:不要|不想要?|不用|不考虑|不考慮|不需要|不是|别选|排除|而非|而不是|不去|不在|暂时不选|'
    r'\b(?:not|no|without|except|exclude|instead of|rather than|don.t want|do not want|'
    r'bukan|bukan di|tidak mahu|tak nak|jangan|kecuali|tanpa))\s*(?:(?:a|an|the|in|any)\s+)?$',
    re.I,
)


def negated_option(question: str, start: int) -> bool:
    return bool(EXCLUDE_OPTION.search(question[max(0, start - 40):start]))


def mentioned_option(question: str, options: dict[str, tuple[str, ...]]) -> str:
    pattern, terms = _option_terms(tuple(options.items()))
    chosen = ''
    for match in pattern.finditer(question):
        if negated_option(question, match.start()):
            continue
        if re.match(r'\s*(?:不考虑|暂不考虑|以后再|以后才)', question[match.end():]):
            continue
        if not chosen or re.search(
            r'(?:改到|改成|换成|換成|换到|換到|改为|改為|\bto|\bke|\bkepada)\s*$', question[:match.start()]
        ):
            chosen = terms[normalize(match[0])]
    return chosen


def is_option_label(text: str) -> bool:
    """Whether a fragment is just a location or type of service."""
    return any(_option_terms(tuple(options.items()))[0].fullmatch(text)
               for options in (CITY_ALIASES | STATE_ALIASES, SERVICE_ALIASES))


def other_price_period(text: str, start: int, end: int) -> bool:
    """Reject daily / hourly amounts in both explicit and approximate monthly budgets."""
    before = text[:start]
    after = re.sub(r'^\s*(?:令吉|马币|馬幣|块|塊|元|rm|myr)?\s*', '', text[end:])
    return bool(re.match(OTHER_PERIOD, after) or re.search(
        r'(?:每天|每日|每周|每週|每小时|每小時|每次|一天|一周|\b(?:daily|weekly|hourly|sehari|seminggu))'
        r'\s*(?:预算|預算|budget|bajet|大约|大概|about|around)?\s*$', before
    ))


def monthly_budget(question: str) -> int | None:
    patterns = (
        # A correction owns the *new* amount, even if both amounts carry RM.
        rf'(?:从|\bfrom\b|\bdari(?:pada)?\b)\s*(?:{CURRENCY})?\d[\d,. ]*(?:令吉|马币|馬幣|k)?\s*'
        rf'(?:改到|改成|调到|加到|降到|提高到|降低到|换成|\bto\b|\bke(?:pada)?\b)\s*(?:{CURRENCY})?{PRICE_NUMBER}',
        rf'{CURRENCY}{PRICE_NUMBER}',
        rf'{PRICE_NUMBER}\s*(?:令吉|马币|馬幣|\b(?:rm|myr)\b)',
        rf'{MAXIMUM}\s*(?:[=:≤]|is|of|(?:up )?to|(?:change[d]?|set|raised?|lowered?) to|'
        rf'ialah|(?:naikkan |turunkan |tukar )?(?:ke|kepada)|为|為|改成|改到|调到|降到|提高到)?\s*{PRICE_NUMBER}',
        rf'{PRICE_NUMBER}\s*{MONTHLY}',
        rf'{MONTHLY}\s*{PRICE_NUMBER}',
    )
    for index, pattern in enumerate(patterns):
        for match in re.finditer(pattern, question):
            if index == 0 and not re.search(
                rf'{CURRENCY}|预算|預算|budget|bajet', question[max(0, match.start() - 12):match.end()]
            ):
                continue
            tail = question[match.end():]
            if re.match(r'\s*(?:stars?\b|bintang\b|years?\b|tahun\b|people\b|orang\b|星|岁|歲|人)', tail):
                continue
            if other_price_period(question, match.start(), match.end()):
                continue
            amount = float(match[1].replace(',', '').replace(' ', ''))
            amount *= 1000 if match[2] else 1
            if amount <= 100_000_000:
                return int(amount)
    # Common spoken monthly limits, e.g. 两千五百令吉 and 预算三千.
    digits = '零一二三四五六七八九'
    for match in re.finditer(r'([一二两兩三四五六七八九])千(?:零?([一二两兩三四五六七八九])百)?', question):
        if not (re.search(r'(?:预算|預算|上限|每月|月费|不超过|令吉|马币|rm).{0,6}$', question[:match.start()])
                or re.match(r'\s*(?:令吉|马币|元|块|以内|以下)', question[match.end():])):
            continue
        if not other_price_period(question, match.start(), match.end()):
            number = (match[1] + (match[2] or '零')).replace('两', '二').replace('兩', '二')
            return digits.index(number[0]) * 1000 + digits.index(number[1]) * 100
    return None


def requested_language(question: str) -> Language | None:
    for language, aliases in LANGUAGE_ALIASES.items():
        group = '|'.join(phrase_pattern(alias) for alias in aliases)
        if re.search(
            rf'(?:speaks?|speaking|staff (?:in|who speak)|care in|language support(?: in)?|berbahasa|'
            rf'bertutur(?:\s+dalam)?|kakitangan\s+boleh(?:\s+bercakap)?|会说|會說|能说|能說|会讲|會講|能讲|能講|会|會|懂|提供|支持)\s*(?:{group})'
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
        r'(?:at\s+least|above|over|of|≥|>=|至少|不低于|不低於|高于|sekurang-kurangnya)?\s*([1-5](?:\.\d+)?)\s*'
        r'(?=\s*(?:stars?|bintang|星|分|以上)|\b)|(?<![\d.])([1-5](?:\.\d+)?)\s*(?:stars?|bintang|星|分以上)',
        question,
    )
    if rating:
        score = float(rating[1] or rating[2])
        if 1 <= score <= 5:
            filters.min_rating = score
    if re.search(r'wait\s*list|senarai\s+menunggu|候补|候補|等候名单|等候名單', question):
        filters.availability = 'waitlist'
    if re.search(
        r'\b(?:available|vacanc(?:y|ies)|open\s+slots?|kekosongan|ada\s+tempat|no (?:waiting|wait)(?:\s*list)?|'
        r'without (?:a )?wait(?:ing)?\s*list|tanpa senarai menunggu|tak (?:nak|mahu) menunggu)\b|'
        r'有空位|有床位|可入住|(?:无需|無需|不用|不想|不要|不接受|不需要)(?:候补|候補|排队|排隊|等候)', question
    ):
        filters.availability = 'available'
    if re.search(r'wheelchair|step[- ]free|kerusi\s+roda|轮椅|輪椅|无障碍|無障礙', question):
        filters.wheelchair = True
    if re.search(r'\b(?:transport|shuttle|pickup|pick[- ]up|pengangkutan)\b|接送', question):
        filters.transport = True
    if re.search(r'cheapest|lowest\s+(?:cost|price)|price\s+(?:low|ascending)|sort by (?:price|cost)|'
                 r'termurah|harga (?:terendah|menaik)|ikut harga|最便宜|价格最低|價格最低|按(?:价格|月费|费用)', question):
        filters.sort = 'price_asc'
    elif re.search(r'highest\s+rat|best[- ]rated|top[- ]rated|sort by rating|penilaian\s+tertinggi|'
                   r'ikut (?:penilaian|rating)|评分最高|評分最高|按(?:评分|評分|口碑)', question):
        filters.sort = 'rating_desc'
    return filters


# The same boundaries apply to an opening search and to short replies in a directory thread.
NON_SERVICE_GUARD = re.compile(
    r'^(?:please\s+|请|請|请帮我|帮我|sila\s+)?(?:添加任务|新增任务|添加任務|新增任務|记录|記錄|记下|記下|保存护理|'
    r'(?:add|create|make) (?:a )?task|record\b|log\b|tambah tugas|catat(?:kan)?\b)'
    r'|日[记記志誌]|护理记录|護理記錄|查看记录|查记录|记住|'
    r'排班|调班|换班|值班|交接|预约|預約|教程|指南|教学|科普|讲解|示例|教学视频|'
    r'怎么办|怎麼辦|怎么处理|怎麼處理|如何应对|如何應對|吃什么药|吃什麼藥|用什么药|用什麼藥|'
    r'^(?:什么是|什麼是)|是什么|是什麼|(?:区别|差别|不同)(?:是什么|在哪|[？?]|$)|'
    r'(?:如何|怎么|怎样)(?!找|寻找|搜|筛选|查找|换|改|选|比较)|(?:买|购买|维修|租用).{0,8}(?:轮椅|輪椅)|'
    r'\b(?:how (?:can (?:i|we)|do (?:i|we)|to)|bagaimana (?:saya|kami))\b(?!\s*(?:find|look|search|compare|choose|locate|cari|mencari|pilih))'
    r'|\b(?:i am|i.m|i will be|are you|is he|is she) available\b|'
    r'\b(?:buy|rent|repair|beli|sewa)\b.{0,32}\b(?:wheelchair|kerusi roda)\b|'
    r'\b(?:appointments?|temu janji|schedule a visit|book a visit|care logs?|diary|records?|'
    r'catatan|rekod|diari|jadual|syif|roster|reschedule|handover|shift handoff|serah tugas|'
    r'tutorials?|guides?|explain|definitions?|tips|instructions?|panduan|terangkan|apa itu|'
    r'what is|define|what are the differences?|how to use|remember my|ingati)\b', re.I,
)


def looks_like_facility_search(question: str) -> bool:
    question = normalize_unicode('NFKC', question).casefold()
    if NON_SERVICE_GUARD.search(question):
        return False
    if re.search(r'\b(?:care (?:facilit(?:y|ies)|cent(?:re|er)s?|homes?|providers?|services?)|nursing homes?|'
                 r'pusat penjagaan|pusat jagaan|rumah jagaan|rumah penjagaan)\b|照护机构|照護機構|护理机构|護理機構|'
                 r'护理中心|護理中心|照护中心|照護中心|养老院|養老院|托老所|护理院|護理院', question):
        return True
    service = mentioned_option(question, SERVICE_ALIASES)
    if service and is_option_label(question.strip(' \t\n.,?!。')):
        return True
    return bool(service and (mentioned_option(question, CITY_ALIASES | STATE_ALIASES) or re.search(
        rf'\b(?:find|where|nearby|search|recommend|compare|locations?|price|cost|cari|mana|berdekatan|'
        rf'cadang(?:kan)?|kos|harga|looking for|need|options?|providers?)\b|找|查询|查詢|附近|哪里|哪裡|推荐|推薦|费用|費用|{MAXIMUM}',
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
