"""Local intent and presentation for queries about caregiver-recorded observations."""
from datetime import date, timedelta
import re


MEDICATION = re.compile(r'药|藥|\b(?:meds?|medicine[s]?|medications?|prescriptions?|ubat(?:an)?)\b', re.I)
INCIDENT = re.compile(
    r'发病|發病|发作|發作|事件|症状|症狀|跌倒|摔倒|抽搐|异常|異常|走失|'
    r'\b(?:episodes?|incidents?|symptoms?|seizures?|falls?|fell|wandering|'
    r'kejadian|insiden|episod|gejala|simptom|sawan|jatuh)\b', re.I,
)
OVERVIEW = re.compile(
    r'情况|情況|状况|狀況|近况|近況|护理记录|護理記錄|怎么样|怎麼樣|病情|'
    r'\b(?:status|doing|recent records?|care (?:logs?|records?)|progress|overview|'
    r'keadaan|perkembangan|rekod penjagaan|khabar)\b', re.I,
)
RECENT = re.compile(r'最近|近期|今天|昨天|这周|這週|过去|過去|\b(?:recent\w*|last|past|today|yesterday|lately|recorded|this week|tadi|terkini|hari ini|semalam|minggu ini|lepas|baru-baru ini)\b', re.I)
ADVICE = re.compile(r'怎么办|怎麼辦|如何|怎么处理|怎麼處理|建议|建議|该不该|能不能|应该|應該|用什么药好|'
                    r'\b(?:should|recommend|how (?:should|can|to)|what can i give|can (?:i|we|they) (?:give|take)|'
                    r'patut|cadang\w*|perlukah)\b', re.I)
RECORD_COMMAND = re.compile(
    r'^(?:(?:请|請)?\s*(?:记录|記錄|保存记录|保存記錄|添加任务|添加任務|新增任务|新增任務)|'
    r'(?:please\s+)?(?:record that|record this|log this|save (?:this|a) record|'
    r'add (?:a )?task|create (?:a )?task|catatkan|tambah tugas)\b)', re.I,
)
LANGUAGE_REQUESTS = {
    'zh': re.compile(r'(?:翻译成?|翻譯成?|译成|譯成|用|说|說|讲|講)\s*(?:简体中文|簡體中文|中文|汉语|漢語|华语|華語)|^中文[\s。.!！]*$|\b(?:in|use|speak) (?:chinese|mandarin)\b', re.I),
    'en': re.compile(r'(?:翻译成?|翻譯成?|译成|譯成|用|说|說|讲|講)\s*(?:英文|英语|英語)|^英文[\s。.!！]*$|\b(?:in|use|speak) english\b', re.I),
    'ms': re.compile(r'(?:翻译成?|翻譯成?|译成|譯成|用|说|說|讲|講)\s*(?:马来语|馬來語|马来文|馬來文)|^马来语[\s。.!！]*$|\b(?:in|use|speak) (?:malay|bahasa melayu)\b|\b(?:dalam|guna(?:kan)?) bahasa melayu\b', re.I),
}
LANGUAGE_ONLY = re.compile(
    r'(?:请|請|please\s+|sila\s+)?(?:(?:翻译成?|翻譯成?|译成|譯成|用|说|說|讲|講)?\s*(?:简体中文|中文|汉语|华语|英文|英语|马来语|马来文)(?:回答|给我)?|'
    r'(?:(?:answer|respond|translate|say)\s+)?(?:in|use|speak)?\s*(?:english|chinese|mandarin|malay|bahasa melayu)|(?:dalam|guna(?:kan)?) bahasa melayu)(?:\s+(?:now|please)|\s*lah)?[\s。.!！?？]*', re.I,
)
MALAY = re.compile(
    r'\b(?:ubat|pesakit|penjagaan|apakah|apa|adakah|gejala|kejadian|terkini|semalam|minggu|bagaimana|lepas|sila|yang|'
    r'jagaan|dijaga|bekerja|bajet|sebulan|cari|cadangkan|pengangkutan|perkhidmatan|senarai menunggu)\b', re.I,
)
ENGLISH = re.compile(r'\b(?:what|which|did|was|were|has|have|how|the|my|patient|recent|records|meds|medication|today|yesterday|last|past|incidents|episodes)\b', re.I)

FIELDS = ('mood', 'meals', 'behaviors', 'activities', 'vitals', 'medications', 'incidents', 'notes')
LABELS = {
    'en': dict(zip(FIELDS, ('mood', 'meals', 'behavior', 'activities', 'vitals', 'medications', 'incidents', 'notes'))),
    'zh': dict(zip(FIELDS, ('情绪', '饮食', '行为', '活动', '体征', '用药', '发病或异常事件', '备注'))),
    'ms': dict(zip(FIELDS, ('emosi', 'makanan', 'tingkah laku', 'aktiviti', 'tanda vital', 'ubat', 'insiden', 'nota'))),
}


def patient_intent(question: str) -> str:
    if ADVICE.search(question) or RECORD_COMMAND.search(question):
        return 'other'
    medication, incident = MEDICATION.search(question), INCIDENT.search(question)
    if medication and incident:
        return 'overview'
    if medication:
        return 'medications'
    if incident:
        return 'incidents'
    return 'overview' if OVERVIEW.search(question) else 'other'


def is_status_lookup(question: str) -> bool:
    intent = patient_intent(question)
    return intent != 'other' and (
        bool(RECENT.search(question)) or
        intent == 'medications' and bool(re.search(
            r'吃了|服了|用了|服用过|服用過|\b(?:took|taken|given|used|diambil|ambil|diberi)\b', question, re.I))
    )


def pick_language(question: str, previous: list[str], default: str | None) -> str:
    for message in [question, *reversed(previous)]:
        explicit = [(match.start(), code) for code, pattern in LANGUAGE_REQUESTS.items()
                    for match in pattern.finditer(message)]
        if explicit:
            return max(explicit)[1]
        if LANGUAGE_ONLY.fullmatch(message.strip()):
            if re.search(r'english|英文|英语|英語', message, re.I):
                return 'en'
            if re.search(r'malay|bahasa melayu|马来语|马来文', message, re.I):
                return 'ms'
            return 'zh'
    if re.search(r'[\u3400-\u9fff]', question):
        return 'zh'
    if MALAY.search(question):
        return 'ms'
    if ENGLISH.search(question):
        return 'en'
    return default or 'en'


def resolve_lookup(question: str, previous: list[str]) -> tuple[str, str]:
    last_question = next((item for item in reversed(previous) if patient_intent(item) != 'other'), '')
    if LANGUAGE_ONLY.fullmatch(question.strip()):
        question = last_question or question
    intent = patient_intent(question)
    if intent == 'other' and last_question and not ADVICE.search(question) and (
        RECENT.search(question) or re.search(r'\d{4}-\d{2}-\d{2}', question)
    ):
        intent = patient_intent(last_question)
    return intent, question


def lookup_range(question: str, today: date) -> tuple[date, date]:
    exact = re.findall(r'(?<!\d)(\d{4}-\d{2}-\d{2})(?!\d)', question)
    if exact:
        start, end = date.fromisoformat(exact[0]), date.fromisoformat(exact[-1])
        if len(exact) > 2 or end < start or end - start > timedelta(days=89):
            raise ValueError('Invalid observation window')
        return start, end
    if re.search(r'昨天|\b(?:yesterday|semalam)\b', question, re.I):
        yesterday = today - timedelta(days=1)
        return yesterday, yesterday
    if re.search(r'今天|\b(?:today|hari ini)\b', question, re.I):
        return today, today
    if re.search(r'这周|這週|本周|本週|\b(?:this week|minggu ini)\b', question, re.I):
        return today - timedelta(days=today.weekday()), today
    if re.search(r'上[周週]|\b(?:last week|minggu lepas)\b', question, re.I):
        monday = today - timedelta(days=today.weekday())
        return monday - timedelta(days=7), monday - timedelta(days=1)
    count = re.search(r'(?<!\d)(\d{1,3})\s*(days?\b|hari\b|天|日|weeks?\b|minggu\b|周|週)', question, re.I)
    days = 7
    chinese = re.search(r'(?:最近|过去|過去|近)\s*([一二两兩三四五六七八九十])\s*(天|周|週)', question)
    if count:
        days = int(count[1]) * (7 if count[2].lower().startswith(('week', 'minggu', '周', '週')) else 1)
    elif chinese:
        days = dict(zip('一二两兩三四五六七八九十', (1,2,2,2,3,4,5,6,7,8,9,10)))[chinese[1]] * (1 if chinese[2] == '天' else 7)
    return today - timedelta(days=max(1, min(days, 90)) - 1), today


def source_fields(log, intent: str) -> dict[str, str]:
    fields = {key: str(getattr(log, key, '') or '').strip() for key in FIELDS}
    fields = {key: value for key, value in fields.items() if value}
    if intent == 'overview':
        return fields
    if intent == 'medications':
        return {key: fields[key] for key in ('medications', 'notes')
                if key in fields and (key == 'medications' or MEDICATION.search(fields[key]))}
    return {key: fields[key] for key in ('incidents', 'behaviors', 'notes')
            if key in fields and (key == 'incidents' or INCIDENT.search(fields[key]))}


def local_answer(intent: str, language: str, sources: list[dict], start: date, end: date, truncated: bool) -> str:
    period = f'{start.isoformat()} – {end.isoformat()}'
    if intent == 'other':
        return {
            'en': 'You can ask what medications were recorded, what incidents were reported, or how the person has been recently.',
            'zh': '你可以问最近记录了哪些用药、发生了哪些异常事件，或了解患者的整体近况。',
            'ms': 'Anda boleh bertanya tentang ubat yang direkodkan, insiden yang dilaporkan atau keadaan terkini pesakit.',
        }[language]
    if not sources:
        topic = LABELS[language].get(intent)
        return {
            'en': f'There are no recorded {topic or "observations"} in the period {period}. The log may be incomplete.',
            'zh': f'{period} 期间没有找到相关{topic or "护理"}记录。护理日志可能存在遗漏。',
            'ms': f'Tiada rekod {topic or "pemerhatian"} bagi tempoh {period}. Rekod penjagaan mungkin tidak lengkap.',
        }[language]
    lead = {
        'en': f'From {period}, I found {len(sources)} matching care log entries. The observations below are quoted as recorded.',
        'zh': f'在 {period} 期间，我找到了 {len(sources)} 条相关护理记录。以下引文保留记录原文。',
        'ms': f'Dalam tempoh {period}, saya menemui {len(sources)} rekod yang sepadan. Pemerhatian di bawah dipetik dalam bahasa asal.',
    }[language]
    if truncated:
        lead += {'en': ' Showing the 10 latest matches.', 'zh': '仅显示最新的 10 条。', 'ms': ' Hanya 10 rekod terkini dipaparkan.'}[language]
    headers = {'en': 'On {date} the caregiver recorded {fields}.', 'zh': '{date}，家属记录了{fields}。', 'ms': 'Pada {date}, penjaga merekodkan {fields}.'}
    lines = []
    for source in sources:
        values = [f'{LABELS[language][key]} “{value}”' for key, value in source['fields'].items()]
        lines.append(headers[language].format(date=source['date'], fields=(', ' if language != 'zh' else '、').join(values)))
    return '\n\n'.join([lead, *lines])
