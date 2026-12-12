"""Regression cases for the care directory. No external providers or real profiles."""
import asyncio
import json

import pytest

from backend.assistant import AssistantInput, local_intent
from backend.care_service_agent import (
    infer_situational_needs,
    is_service_followup,
    looks_like_care_service_request,
    recommend_care_services,
)
from backend.facility_directory import FacilitySearch, infer_facility_filters, search_facilities
from backend.tests.test_patient_status import register, status_client


@pytest.mark.parametrize('service, labels', [
    ('day_care', ('day care', '日间照护中心', 'pusat jagaan harian')),
    ('home_care', ('home care', '上门照护', 'jagaan di rumah')),
    ('respite', ('respite care', '短期托护', 'jagaan sementara')),
    ('memory_care', ('memory care', '记忆照护', 'jagaan memori')),
    ('residential', ('residential care', '住宿照护', 'jagaan kediaman')),
])
def test_labels_are_identical_in_search_chat_and_map(service, labels):
    expected = search_facilities(FacilitySearch(service=service))
    assert expected
    for label in labels:
        assert looks_like_care_service_request(label), label
        assert infer_facility_filters(label).service == service
        assert search_facilities(FacilitySearch(service=label)) == expected


@pytest.mark.parametrize('question', [
    'Where near KL can Dad spend the day while I work?',
    '我上班时爸爸白天在吉隆坡哪里有人照看？',
    'Di mana di KL ayah boleh dijaga pada waktu siang semasa saya bekerja?',
])
def test_daytime_scenario_selects_day_care_in_three_languages(question):
    assert local_intent(AssistantInput(question=question), []) == 'facilities'
    assert infer_situational_needs(question)['filters'] == {'city': 'kuala lumpur', 'service': 'day_care'}


@pytest.mark.parametrize('question', [
    '请帮我查爸爸昨天在日间照护中心的日志。',
    '请记录爸爸今天在吉隆坡照护中心吃了半碗饭。',
    '护理中心这周怎么排班，谁能接送？',
    '午饭有没有更便宜的做法？',
    '你能给我推荐几个便宜的中文学习网站吗？',
    '用中文介绍一下 CareBridge。',
    '如何照顾容易走失的老人？',
    'What is memory care?',
    'Explain the difference between respite and day care in KL.',
    'How can I make my home wheelchair accessible?',
    'Find food in KL for under RM 2,000.',
    'I am looking for a hotel for a few days in KL.',
    'Recommend cheap movies to watch while I work.',
    'Please log that Dad took a wheelchair to the care centre.',
    'Please show the roster for the day care centre.',
    'Show me a tutorial on day care in KL.',
    'I am available tomorrow morning.',
    'Apa itu penjagaan sementara?',
    'Bagaimana saya boleh menjaga ibu di rumah?',
    'Catatkan ibu pergi ke pusat jagaan harian hari ini.',
    'Boleh tunjuk jadual syif pusat jagaan?',
])
def test_unrelated_turn_does_not_start_or_continue_a_search(question):
    assert not looks_like_care_service_request(question)
    assert not is_service_followup(question)


@pytest.mark.parametrize('question', [
    '推荐适合我爸爸的照护服务', 'Can you help me find a suitable care service?',
    'Boleh cadangkan perkhidmatan penjagaan yang sesuai?',
])
def test_broad_requests_open_selector_without_guessing_criteria(question):
    assert looks_like_care_service_request(question)
    assert not infer_situational_needs(question)['filters']


@pytest.mark.parametrize('question, change', [
    ('槟城呢？', {'city': 'george town'}),
    ('How about PJ?', {'city': 'petaling jaya'}),
    ('Tukar ke Ipoh', {'city': 'ipoh'}),
    ('改成短期托护', {'service': 'respite'}),
    ('Switch to home care instead.', {'service': 'home_care'}),
    ('Tukar ke jagaan kediaman', {'service': 'residential'}),
    ('预算从900令吉改到1100令吉', {'max_budget': 1100}),
    ('Change the budget from RM 900 to RM 1,100', {'max_budget': 1100}),
    ('Naikkan bajet daripada RM 900 kepada RM 1100', {'max_budget': 1100}),
    ('按评分从高到低', {'sort': 'rating_desc'}),
    ('Cheapest first', {'sort': 'price_asc'}),
    ('Show me cheaper ones', {'sort': 'price_asc'}),
    ('Saya nak yang lebih murah', {'sort': 'price_asc'}),
    ('用中文回答', {}),
    ('answer in English', {}),
    ('dalam bahasa Melayu', {}),
])
def test_only_named_fields_change(question, change):
    prior = {'city': 'kuala lumpur', 'service': 'day_care', 'max_budget': 900, 'transport': True}
    assert is_service_followup(question)
    result = asyncio.run(recommend_care_services(None, question, prior_filters=prior))
    assert result['tool_result']['facility_filters'] == {**prior, **change}


def test_negations_and_language_requirements_are_not_inverted():
    for question in ['No waitlist.', '不用排队', '不接受候补', 'Tanpa senarai menunggu.']:
        assert infer_situational_needs(question)['filters'] == {'availability': 'available'}
    for question in ['Waitlist is fine.', '候补也可以', 'Senarai menunggu pun boleh.']:
        assert infer_situational_needs(question)['clear_filters'] == ['availability']
    for question in ['No transport needed.', '不需要接送', 'Tidak perlu pengangkutan.']:
        info = infer_situational_needs(question)
        assert info['clear_filters'] == ['transport']
        assert not info['needs'] and not info['filters']
    for question in ['不要长期照护，先找短期托护。', 'Respite care instead of residential care.',
                     'Bukan jagaan kediaman, tukar ke jagaan sementara.']:
        assert infer_situational_needs(question)['filters'] == {'service': 'respite'}
    assert infer_facility_filters('Kakitangan berbahasa Cina').language == 'zh'
    assert infer_facility_filters('Answer in Chinese').language is None


def test_non_monthly_prices_and_out_of_directory_location():
    for q in ['Need day care from 9 to 12', 'Find day care for adults under 80 years in KL',
              '每天预算500令吉', 'Around RM 500/week', 'Kira-kira RM 500 sehari']:
        assert 'max_budget' not in infer_situational_needs(q)['filters']
    info = asyncio.run(recommend_care_services(None, 'Find day care in Subang Jaya, budget RM 2000.'))
    assert info['tool_result']['facility_filters']['city'] == 'subang jaya'
    assert info['tool_result']['count'] == 0
    assert all(option['count'] > 0 for option in info['tool_result']['relaxations'])


def test_model_cannot_relax_or_override_current_and_existing_requirements():
    class Provider:
        calls = 0

        async def request_llm(self, _messages):
            self.calls += 1
            return json.dumps({
                'filters': {'city': 'Ipoh', 'service': 'residential', 'max_budget': 8000,
                            'wheelchair': True, 'sort': 'price_asc', 'min_rating': 1},
                'clear_filters': ['max_budget', 'service', 'transport', 'min_rating'],
                'care_needs': ['mobility_support', 'overnight_care'],
                'service_rationale': 'A place to stay all night.',
            })

    provider = Provider()
    result = asyncio.run(recommend_care_services(
        provider, 'Day care in KL up to RM 2200, no wheelchair needed.',
        prior_filters={'transport': True}, preferences={'min_rating': 3}, use_ai=True, compose_answer=False,
    ))
    assert result['tool_result']['facility_filters'] == {
        'city': 'kuala lumpur', 'service': 'day_care', 'max_budget': 2200,
        'transport': True, 'min_rating': 3, 'sort': 'price_asc',
    }
    assert result['tool_result']['count'] > 0
    assert provider.calls == 1
    assert result['tool_result']['service_rationale'] == ''
    assert not {'mobility_support', 'overnight_care'} & {x['key'] for x in result['tool_result']['extracted_needs']}


def test_unified_chat_follows_filters_until_a_new_search(status_client):
    client, _ = status_client
    headers = register(client, 'Owner')
    thread = {}

    def ask(question):
        response = client.post('/api/assistant/chat', headers=headers, json={'question': question, **thread})
        assert response.status_code == 200, response.text
        body = response.json()
        thread['thread_id'] = body['thread_id']
        assert body['intent'] == 'facilities'
        return body['tool_result']['facility_filters']

    first = ask('Find day care in KL under RM 1800 with transport.')
    assert first == {'service': 'day_care', 'city': 'kuala lumpur', 'max_budget': 1800, 'transport': True}
    assert ask('换成上门护理') == {**first, 'service': 'home_care'}
    changed = ask('Tukar ke Ipoh. Tidak perlu pengangkutan.')
    assert changed == {'service': 'home_care', 'city': 'ipoh', 'max_budget': 1800}
    assert ask('Use English') == changed
    assert ask('Find residential care in Melaka.') == {'city': 'melaka', 'service': 'residential'}
    assert ask('清空所有筛选条件') == {}


def test_guest_followup_replays_only_the_current_public_search(status_client):
    client, _ = status_client
    history = []
    for question in ['请帮我找吉隆坡日托，有接送，月费最多 2000 令吉。', '不用接送', '换成上门护理']:
        reply = client.post('/api/assistant/chat', json={'question': question, 'history': history})
        assert reply.status_code == 200, reply.text
        assert reply.json()['intent'] == 'facilities'
        history.extend([{'role': 'user', 'content': question}, {'role': 'assistant', 'content': 'Results shown.'}])
    assert reply.json()['tool_result']['facility_filters'] == {
        'city': 'kuala lumpur', 'max_budget': 2000, 'service': 'home_care',
    }
    assert local_intent(AssistantInput(question='给我便宜点的'), history) == 'facilities'
    history[-2]['content'] = 'How can I organise my medication notes?'
    assert local_intent(AssistantInput(question='给我便宜点的'), history) != 'facilities'
