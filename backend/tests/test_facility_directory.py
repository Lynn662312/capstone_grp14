from collections import Counter

from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.facility_directory import (
    SAMPLE_LABEL, SAMPLE_NOTICE, FacilitySearch, infer_facility_filters, looks_like_facility_search, router, search_facilities,
)


app = FastAPI()
app.include_router(router)
client = TestClient(app)


def test_directory_serves_50_fictional_listings_with_map_and_review_data():
    response = client.get('/api/facilities-map')
    assert response.status_code == 200
    listings = response.json()
    assert len(listings) == len({listing['id'] for listing in listings}) == 50
    assert set(Counter(listing['city'] for listing in listings).values()) == {5}
    assert len({(listing['latitude'], listing['longitude']) for listing in listings}) == 50
    for listing in listings:
        # Every invented record, with its fee, rating and reviews, says it is sample data.
        assert listing['demo'] and listing['sample_label'] == SAMPLE_LABEL == 'Sample data, not real'
        assert '(Demo)' not in listing['name']
        assert 1 <= listing['latitude'] <= 7 and 100 <= listing['longitude'] <= 118
        assert listing['monthly_cost_myr'] > 0 and len(listing['reviews']) == 3
        assert listing['rating'] == round(sum(review['rating'] for review in listing['reviews']) / 3, 1)


def test_combined_filters_support_mixed_language_queries_and_budget_boundary():
    filters = {'city': '槟城', 'service': 'penjagaan siang', 'max_budget': 1100,
               'min_rating': 4.5, 'language': 'zh', 'availability': 'available',
               'wheelchair': False, 'transport': True}
    response = client.get('/api/facilities-map', params=filters)
    assert response.status_code == 200
    assert [row['id'] for row in response.json()] == ['MY-MOCK-016']
    assert client.get('/api/facilities-map', params={**filters, 'max_budget': 1099}).json() == []
    assert client.get('/api/facilities-map', params={'min_rating': 5.5}).status_code == 422


def test_keyword_and_sort_are_shared_with_chat():
    rows = search_facilities(FacilitySearch(q='Selangor', sort='price_asc'))
    assert len(rows) == 10 and all(row.state == 'Selangor' for row in rows)
    assert [row.monthly_cost_myr for row in rows] == sorted(row.monthly_cost_myr for row in rows)
    assert search_facilities(FacilitySearch(q='MY-MOCK-050'))[0].city == 'Kuching'


def test_chat_query_extracts_only_filters_asked_for_in_chinese():
    question = '找槟城日托，预算RM１，５００，每月，评分至少4.5星，要会说中文、有空位、轮椅通道和接送，最便宜的优先'
    assert looks_like_facility_search(question)
    filters = infer_facility_filters(question)
    assert filters.service == 'day_care' and filters.max_budget == 1500
    assert filters.min_rating == 4.5 and filters.language == 'zh'
    assert filters.availability == 'available' and filters.wheelchair and filters.transport
    assert filters.sort == 'price_asc' and not filters.q
    assert search_facilities(filters) == []  # The one matched fixture is not wheelchair accessible.


def test_chat_distinguishes_monthly_prices_from_other_numbers_and_periods():
    question = 'Cari penjagaan di rumah berdekatan Ipoh untuk umur 72, bajet RM 1.5k sebulan'
    assert looks_like_facility_search(question)
    assert infer_facility_filters(question) == FacilitySearch(city='ipoh', service='home_care', max_budget=1500)
    assert infer_facility_filters('Find day care in KL under RM80/day, answer in Chinese') == FacilitySearch(
        city='kuala lumpur', service='day_care',
    )
    assert infer_facility_filters('新山的居家护理，1500令吉以内').max_budget == 1500
    assert not looks_like_facility_search('请用中文说说病人这三天用了什么药')
    assert not looks_like_facility_search('How do I care for someone with dementia at home?')


def test_sample_notice_says_the_data_is_invented_in_every_language():
    assert set(SAMPLE_NOTICE) == {'en', 'zh', 'ms'}
    assert SAMPLE_NOTICE['en'].startswith('Sample data, not real')
    assert all(word in SAMPLE_NOTICE['en'] for word in ('fees', 'ratings', 'reviews', 'Find support'))
    assert SAMPLE_NOTICE['zh'].startswith('示例数据') and SAMPLE_NOTICE['ms'].startswith('Data contoh')
