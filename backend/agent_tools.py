"""Deterministic tools for the CareBridge demo agent; no diagnoses or external calls."""
import re
from collections import Counter

TOPICS = {
 'sleep': ['sleep','night','insomnia','wake','睡','失眠','tidur'],
 'communication': ['communicat','conversation','speak','talk','交流','沟通','溝通','说话','bercakap','komunikasi'],
 'repetition': ['repeat','again and again','反复','反覆','重复','重複','mengulang','berulang'],
 'bathing': ['bath','shower','洗澡','沐浴','mandi'],
 'eating': ['eating','appetite','food','meal','饮食','飲食','吃饭','吃飯','食欲','makan','selera'],
 'safety': ['fall','hazard','safety','跌倒','摔倒','安全','jatuh','keselamatan'],
 'wandering': ['wander','lost','走失','迷路','sesat','tersesat'],
 'agitation': ['agitat','restless','焦躁','激动','激動','不安','gelisah'],
 'toileting': ['toilet','incontinen','如厕','如廁','厕所','廁所','失禁','tandas'],
 'support': ['respite','burnout','caregiver','照护者','护理者','休息','喘息','penjaga','rehat'],
}
SERVICE_TERMS = {
 'Day Care':['day care','daycare','日间护理','日間護理','日托','penjagaan siang'],
 'Clinic':['clinic','hospital','诊所','診所','医院','醫院','klinik','hospital'],
 'Home Care':['home care','居家护理','居家護理','上门护理','penjagaan di rumah'],
 'Respite Care':['respite','喘息','临时照护','sementara'],
 'Community Support':['community','社区','社區','komuniti'],
}

def extract(text):
 value=text.casefold()
 return [topic for topic,terms in TOPICS.items() if any(term in value for term in terms)]

def choose_tool(question):
 s=question.casefold()
 if any(x in s for x in ['appointment','预约','預約','temu janji']):return 'appointment'
 if any(x in s for x in ['compare','trend','变化','變化','对比','對比','perubahan','banding']):return 'compare'
 if any(x in s for x in ['summarize','summary','summarise','摘要','总结','總結','ringkasan','rumus']):return 'summary'
 if any(x in s for x in ['hospital','clinic','facility','机构','機構','医院','醫院','诊所','診所','护理中心','pusat','klinik','hospital']):return 'facilities'
 if any(x in s for x in ['care log','care record','护理记录','護理記錄','护理日志','護理日誌','rekod penjagaan']):return 'records'
 if infer_service(question):return 'facilities'
 return 'tutorials'

def infer_service(question):
 q=question.casefold()
 return next((kind for kind,words in SERVICE_TERMS.items() if any(w in q for w in words)), '')

def counts_for(logs):
 counter=Counter()
 for log in logs:
  text=' '.join(str(getattr(log,k,'') or '') for k in ('mood','meals','behaviors','activities','notes'))
  counter.update(set(extract(text)))
 return dict(counter)
