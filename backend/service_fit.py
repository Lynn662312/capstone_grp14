"""Show families the service types they can explore without changing other filters."""

from collections import Counter

from backend.facility_directory import FacilitySearch, search_facilities


# Each description concerns a care arrangement, never a clinical assessment.
_OPTIONS = {
    'day_care': {
        'en': ('Day care', 'Supervision during the day while family members work.'),
        'zh': ('日间照护', '家属白天上班，长辈需要有人照看。'),
        'ms': ('Jagaan harian', 'Pengawasan pada waktu siang semasa keluarga bekerja.'),
    },
    'home_care': {
        'en': ('Home visits', 'Support at home when travelling to a centre is difficult.'),
        'zh': ('上门照护', '长辈希望留在家里，或不方便出门。'),
        'ms': ('Jagaan di rumah', 'Bantuan di rumah jika sukar ke pusat jagaan.'),
    },
    'respite': {
        'en': ('Respite care', 'Short-term cover while the usual caregiver rests or travels.'),
        'zh': ('短期托护', '主要照护者需要休息或短期外出。'),
        'ms': ('Jagaan sementara', 'Pengganti sementara apabila penjaga berehat atau keluar daerah.'),
    },
    'memory_care': {
        'en': ('Memory care', 'A programme focused on memory support and structured routines.'),
        'zh': ('记忆照护', '希望寻找提供记忆支持和规律活动的服务。'),
        'ms': ('Jagaan memori', 'Program dengan sokongan memori dan rutin berstruktur.'),
    },
    'residential': {
        'en': ('Residential care', 'A place to live with overnight or long-term support.'),
        'zh': ('住宿照护', '需要过夜或长期入住的照护安排。'),
        'ms': ('Jagaan kediaman', 'Tempat tinggal dengan jagaan bermalam atau jangka panjang.'),
    },
}


def service_options(selected: dict, language: str) -> list[dict]:
    """Counts are counterfactual previews. Never merge them into the chosen results."""
    other = {key: value for key, value in selected.items() if key != 'service'}
    counts = Counter(row.service for row in search_facilities(FacilitySearch(**other)))
    choices = []
    for service, labels in _OPTIONS.items():
        label, situation = labels[language]
        choices.append({'service': service, 'label': label, 'situation': situation,
                        'count': counts[service]})
    return choices
