import json

from backend.care_service_agent import (
    infer_situational_needs,
    looks_like_care_service_request,
)
from backend.tests.test_patient_status import register, status_client


RECOMMEND = '/api/care-services/recommend'
CHAT = '/api/assistant/chat'
MEMORY = '/api/assistant/memory'


def test_situational_rules_infer_service_and_soft_constraints_across_languages():
    zh = infer_situational_needs('我白天要上班，吉隆坡有会说中文的地方帮看老人吗？行动不便需要轮椅，没人接送，预算2000左右')
    assert zh['filters']['city'] == 'kuala lumpur'
    assert zh['filters']['service'] == 'day_care'
    assert zh['filters']['language'] == 'zh'
    assert zh['filters']['wheelchair'] is True
    assert zh['filters']['transport'] is True
    assert zh['filters']['max_budget'] == 2000
    assert 'weekday_supervision' in zh['needs']
    assert 'mobility_support' in zh['needs']
    assert 'transport_needed' in zh['needs']

    en = infer_situational_needs('We are going away for a few days and need a short stay in Selangor with wheelchair access')
    assert en['filters']['city'] == 'selangor'
    assert en['filters']['service'] == 'respite'
    assert en['filters']['wheelchair'] is True
    assert 'short_break' in en['needs']

    ms = infer_situational_needs('Ibu bapa saya kerap sesat, cadangkan tempat di Pulau Pinang yang penilaian tinggi')
    assert ms['filters']['city'] == 'george town'
    assert ms['filters']['service'] == 'memory_care'
    assert ms['filters']['sort'] == 'rating_desc'


def test_situational_detection_respects_non_service_boundaries():
    assert looks_like_care_service_request('我白天要上班，吉隆坡有没有能帮看失智老人的地方？预算2000左右')
    assert looks_like_care_service_request('My mum tends to wander in Penang, recommend a care place')
    assert not looks_like_care_service_request('最近三天患者吃了什么药？')
    assert not looks_like_care_service_request('老人晚上睡不着怎么办？')
    assert not looks_like_care_service_request('我周三下午没空，帮我排班')
    assert not looks_like_care_service_request('请记录今天上午情绪平静')


def test_standalone_recommend_endpoint_handles_situational_matches_and_budget_relaxations(status_client):
    client, _ = status_client
    res = client.post(RECOMMEND, json={
        'query': '我白天要上班，想在吉隆坡找每月 2000 左右、会说中文且提供接送的照护服务',
        'language': 'zh',
        'use_ai': False,
    })
    assert res.status_code == 200, res.text
    body = res.json()
    tool = body['tool_result']
    assert body['ai_used'] is False
    assert tool['facility_filters']['city'] == 'kuala lumpur'
    assert tool['facility_filters']['service'] == 'day_care'
    assert tool['facility_filters']['max_budget'] == 2000
    assert tool['facility_filters']['transport'] is True
    assert tool['count'] >= 1
    assert any(item['id'] == 'MY-MOCK-001' for item in tool['items'])
    assert tool['extracted_needs']
    assert 'Cempaka Day Centre (Demo)' in body['answer']

    # Over-constrained budget triggers actionable +25%/+50% and drop-filter relaxations.
    strict = client.post(RECOMMEND, json={
        'query': 'Find day care in Kuala Lumpur under RM 900 per month',
        'language': 'en',
        'use_ai': False,
    })
    assert strict.status_code == 200, strict.text
    strict_tool = strict.json()['tool_result']
    assert strict_tool['count'] == 0
    assert any(item['key'] == 'max_budget' and item['count'] > 0 for item in strict_tool['relaxations'])


def test_standalone_recommend_merges_saved_preferences_and_supports_filter_clearing(status_client):
    client, _ = status_client
    owner = register(client, 'Caregiver')
    draft = client.post(f'{MEMORY}/preferences/drafts', headers=owner, json={'key': 'max_budget', 'value': 2500}).json()
    assert client.post(f'{MEMORY}/preferences/drafts/{draft["id"]}/confirm', headers=owner).status_code == 200

    res = client.post(RECOMMEND, headers=owner, json={
        'query': 'Looking for daytime supervision in Kuala Lumpur',
        'language': 'en',
    })
    assert res.status_code == 200, res.text
    tool = res.json()['tool_result']
    assert tool['facility_filters']['max_budget'] == 2500
    assert tool['used_preferences'] == {'max_budget': 2500}

    cleared = client.post(RECOMMEND, headers=owner, json={
        'query': 'Any budget in Kuala Lumpur, no wheelchair needed',
        'language': 'en',
        'current_filters': {'city': 'kuala lumpur', 'service': 'day_care', 'max_budget': 2500, 'wheelchair': True},
    })
    assert cleared.status_code == 200, cleared.text
    cleared_filters = cleared.json()['tool_result']['facility_filters']
    assert 'max_budget' not in cleared_filters
    assert 'wheelchair' not in cleared_filters
    assert cleared_filters['service'] == 'day_care'


def test_llm_dual_mode_enriches_filters_and_gracefully_falls_back_on_error(status_client, monkeypatch):
    client, core = status_client
    calls = []

    async def mock_llm(messages):
        calls.append(messages)
        system = messages[0]['content']
        if 'Care Service Requirement Extractor' in system:
            return json.dumps({
                'filters': {
                    'city': 'George Town',
                    'service': 'home_care',
                    'language': 'zh',
                    'max_budget': 1800,
                    'min_rating': 99,  # Invalid out-of-bounds value must be ignored safely.
                },
                'clear_filters': [],
                'care_needs': ['home_visit'],
                'service_rationale': 'Home care supports seniors comfortably in their own home.',
            })
        return 'Based on the demo directory, Banyan Home Support (Demo) in George Town offers Mandarin-speaking home visits at RM 1,500/month with a 5.0 rating.'

    monkeypatch.setattr(core, 'request_llm', mock_llm)
    res = client.post(RECOMMEND, json={
        'query': '爸爸行动不太方便，想留在乔治市家里有人来照顾，讲中文',
        'language': 'en',
        'use_ai': True,
    })
    assert res.status_code == 200, res.text
    body = res.json()
    tool = body['tool_result']
    assert body['ai_used'] is True
    assert body['ai_fallback'] is False
    assert tool['facility_filters']['city'] == 'george town'
    assert tool['facility_filters']['service'] == 'home_care'
    assert 'min_rating' not in tool['facility_filters']
    assert any(item['id'] == 'MY-MOCK-019' for item in tool['items'])
    assert 'Banyan Home Support (Demo)' in body['answer']
    assert len(calls) == 2

    # When external AI fails, agent seamlessly falls back to local situational rules.
    async def failing_llm(_messages):
        raise core.LLMServiceError('Provider temporarily unavailable')

    monkeypatch.setattr(core, 'request_llm', failing_llm)
    fallback = client.post(RECOMMEND, json={
        'query': '我白天要上班，吉隆坡预算2000左右',
        'language': 'zh',
        'use_ai': True,
    })
    assert fallback.status_code == 200, fallback.text
    fb = fallback.json()
    assert fb['ai_used'] is False
    assert fb['ai_fallback'] is True
    assert fb['tool_result']['facility_filters']['service'] == 'day_care'
    assert fb['tool_result']['count'] >= 1


def test_unified_assistant_routes_colloquial_care_service_request_and_followup_clear(status_client):
    client, _ = status_client
    owner = register(client, 'Owner')
    first = client.post(CHAT, headers=owner, json={
        'question': '我白天要上班，想在吉隆坡找有轮椅通道、预算2000左右的照护地方',
        'language': 'zh',
    })
    assert first.status_code == 200, first.text
    first_body = first.json()
    assert first_body['intent'] == 'facilities'
    first_filters = first_body['tool_result']['facility_filters']
    assert first_filters['city'] == 'kuala lumpur'
    assert first_filters['service'] == 'day_care'
    assert first_filters['wheelchair'] is True
    assert first_filters['max_budget'] == 2000

    followup = client.post(CHAT, headers=owner, json={
        'question': '不需要轮椅，预算改成3500',
        'thread_id': first_body['thread_id'],
        'language': 'zh',
    })
    assert followup.status_code == 200, followup.text
    followup_body = followup.json()
    assert followup_body['intent'] == 'facilities'
    followup_filters = followup_body['tool_result']['facility_filters']
    assert 'wheelchair' not in followup_filters
    assert followup_filters['max_budget'] == 3500
    assert followup_filters['city'] == 'kuala lumpur'
