import {
  sections, topics, suggestedQuestions, sampleChats, answers, carePrompt, facilities,
  financeGroups, programmes, sampleProfile, asset,
} from '../mocks/data.js';
import { askMock } from '../mocks/chat.js';

const $ = selector => document.querySelector(selector);
const content = $('#content');
const compareDialog = $('#compare-dialog');
const profileDialog = $('#profile-dialog');
const infoDialog = $('#info-dialog');
const quickButton = $('#quick-button');

const esc = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const money = value => 'RM' + value.toLocaleString('en-MY');
const find = (items, id) => items.find(item => item.id === id);
const button = (label, action, id = '', cls = '', attributes = '') =>
  '<button type="button" class="' + cls + '" data-action="' + action + '" data-id="' + esc(id) + '" ' + attributes + '>' + label + '</button>';
const link = (label, url) => '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(label) + ' ↗</a>';

function storage(key, fallback) {
  try {
    const item = localStorage.getItem('memora:' + key);
    return item === null ? fallback : JSON.parse(item);
  } catch {
    return fallback;
  }
}

function persist(key, value) {
  if (key === 'language') { localStorage.setItem('memora:language', JSON.stringify(value)); return Promise.resolve(); }
  if (key.startsWith('profile:')) cloudProfile = value;
  if (!state.user) return Promise.resolve();
  return saveWorkspace();
}

const state = {
  page: 'home',
  language: storage('language', 'EN'),
  token: sessionStorage.getItem('memora:token') || '',
  user: null,
  topic: '',
  topicsOpen: false,
  chatsOpen: false,
  turns: [],
  chatId: '',
  attachment: '',
  editing: null,
  careQuery: '',
  history: [],
  careHistoryOpen: false,
  facility: '',
  zoom: 1,
  category: new Set(),
  financeMode: 'category',
  programme: '',
  tutorial: false,
  financeSearch: '',
  matchValues: {},
  matched: false,
  compare: 'assistant',
  compareChat: 'bathing',
  compareSelected: new Set(),
  compareResult: false,
  compareType: 'overall',
};
const saved = { assistant: [], care: [], finance: [] };
const ownChats = [];
const localRecords = [...sampleChats, ...ownChats];
let cloudProfile = {};
let cloudRevision = 0;
let saveQueue = Promise.resolve();
let saveFailed = false;
let savePending = 0;
let demoLogin = false;

function resetWorkspace(document = {}) {
  cloudProfile = document.profile || {};
  cloudRevision = document.revision || 0;
  saveFailed = false;
  $('#sync-error').textContent = '';
  for (const group of ['assistant', 'care', 'finance']) saved[group] = document.saved?.[group] || [];
  ownChats.splice(0, ownChats.length, ...(document.chats || []));
  localRecords.splice(0, localRecords.length, ...sampleChats, ...ownChats);
  state.history = document.searches || [];
  state.turns = [];
  state.chatId = '';
  state.matchValues = {};
  state.matched = false;
  state.compareSelected = new Set();
  state.compareResult = false;
  state.careQuery = '';
  state.facility = '';
  state.editing = null;
  state.attachment = '';
}

async function loadWorkspace(token) {
  const response = await fetch('/api/school/workspace', { headers: { Authorization: 'Bearer ' + token } });
  if (!response.ok) throw new Error('Unable to load your saved information. Please sign in again.');
  return response.json();
}

function saveWorkspace() {
  savePending += 1;
  const token = state.token;
  const document = structuredClone({ profile: cloudProfile, saved, chats: ownChats, searches: state.history });
  const pending = saveQueue.then(async () => {
    if (token !== state.token) return;
    if (saveFailed) throw new Error('Changes are not saved. Refresh before editing again.');
    const response = await fetch('/api/school/workspace', {
      method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ ...document, revision: cloudRevision }),
    });
    if (!response.ok) throw new Error(response.status === 409 ? 'Another device changed your information. Refresh before editing again.' : 'Changes could not be saved. Keep this page open and try again after checking your connection.');
    const result = await response.json();
    if (token === state.token) { cloudRevision = result.revision; toast('Saved to your account.'); }
  });
  saveQueue = pending.catch(error => {
    if (token === state.token) { saveFailed = true; $('#sync-error').textContent = error.message + ' Copy any unsaved changes before refreshing.'; toast(error.message); }
  }).finally(() => { savePending -= 1; });
  return saveQueue;
}

const labels = {
  EN: ['Care Assistant', 'Find Care', 'Financial Assistance', 'Download App', 'Welcome to Memora'],
  MS: ['Pembantu Penjagaan', 'Cari Penjagaan', 'Bantuan Kewangan', 'Muat Turun Aplikasi', 'Selamat Datang ke Memora'],
  ZH: ['护理助手', '查找照护', '经济援助', '下载应用', '欢迎来到 Memora'],
};

function toast(message) {
  const element = $('#status');
  element.textContent = message;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { element.textContent = ''; }, 3400);
}

function openInfo(title, markup) {
  infoDialog.innerHTML = '<header class="dialog-title"><h2 id="info-title">' + esc(title) + '</h2>' + button('×', 'close', 'info', 'icon', 'aria-label="Close"') + '</header>' + markup;
  if (!infoDialog.open) infoDialog.showModal();
}

function composer(kind, placeholder) {
  const attach = kind === 'assistant'
    ? '<label class="icon attach" title="Attach a file">＋<input type="file" data-upload aria-label="Attach a file"></label>'
    : '';
  return '<form class="composer" data-form="' + kind + '">' + attach +
    '<input name="question" required maxlength="1000" placeholder="' + placeholder + '" aria-label="' + (kind === 'care' ? 'Describe the care you need' : 'Ask the care assistant') + '">' +
    button('♩', 'voice', kind, 'icon mic', 'aria-label="Voice input" title="Voice input"') +
    '<button class="icon send" aria-label="Send" title="Send">➤</button></form>';
}

function nav() {
  const words = labels[state.language];
  $('#header').innerHTML = '<nav class="topbar" aria-label="Main navigation"><a class="wordmark" href="#home" aria-label="Memora home">Memora</a>' +
    '<select class="language" aria-label="Site navigation language">' +
    Object.entries({ EN: 'EN', MS: 'MS', ZH: '中文' }).map(([value, label]) => '<option value="' + value + '"' + (state.language === value ? ' selected' : '') + '>' + label + '</option>').join('') +
    '</select><div class="nav-links">' +
    Object.keys(sections).map((key, i) => '<a href="#' + key + '"' + (state.page === key ? ' aria-current="page"' : '') + '>' + words[i] + '</a>').join('') +
    '</div>' + button(words[3], 'download', '', 'download') +
    button('<span class="person-glyph" aria-hidden="true"></span>', 'profile', '', 'profile-button', 'aria-label="' + (state.user ? 'Care profile' : 'Log in or register') + '"') + '</nav>';
}

function home() {
  const cards = [
    ['assistant', 'care-assistant', 'AI Smart Care Assistant', 'Get answers to your dementia caregiving questions, understand behavioural changes and discover practical care tips.'],
    ['care', 'find-care', 'Find Care', 'Discover and compare nursing homes, day care centres and other care services based on your family’s needs.'],
    ['finance', 'financial-assistance', 'Financial Assistant', 'Explore available financial assistance, government support and other resources to help manage care expenses.'],
  ];
  const benefits = [
    ['trusted', 'Trusted Information', 'Access information from reliable sources and organisations.'],
    ['together', 'All in One Place', 'Explore caregiving guidance, care services & financial support together.'],
    ['support', 'Caregiver Support', 'Find helpful resources to support families throughout their care journey.'],
  ];
  return '<div class="home"><section class="welcome"><div class="home-brand" aria-hidden="true">Memora</div><h1>' + labels[state.language][4] + '</h1>' +
    '<p>Caring for someone with dementia can bring many challenges. Finding reliable information and suitable support should not be another one. Our platform brings together helpful resources to guide family caregivers through their caregiving journey.</p></section>' +
    '<section class="home-section"><h2>How Can We Help You Today?</h2><p>Explore our services and find the support that best fits your caregiving needs.</p>' +
    '<div class="home-grid">' + cards.map(([id, image, title, copy]) => '<a class="service-card" href="#' + id + '"><img src="' + asset(image) + '" alt=""><h3>' + title + ' <span aria-hidden="true">⟶</span></h3><p>' + copy + '</p></a>').join('') +
    '</div></section><section class="home-section benefits"><h2>Why Use Our Platform?</h2><p>Making Dementia Care Support Easier to Access</p><div class="home-grid">' +
    benefits.map(([icon, title, copy]) => '<article class="benefit-card"><img alt="" src="' + asset(icon) + '"><div><h3>' + title + '</h3><p>' + copy + '</p></div></article>').join('') +
    '</div></section></div>';
}

function answerBlock(turn, index, controls = true) {
  const response = answers[turn.response?.mock_topic || turn.answer];
  if (turn.response && !response) {
    return '<article class="turn"><div class="bubble question">' + esc(turn.question) +
      (controls ? button('Edit', 'edit-question', index, 'icon', 'aria-label="Edit question"') : '') + '</div><div class="bubble response">' +
      '<h3>Care guidance</h3><p style="white-space:pre-wrap">' + esc(turn.response.answer) + '</p><h3>Related Sources</h3><ul>' +
      (turn.response.citations || []).map(source => '<li>' + (/^https?:\/\//i.test(source.source) ? link(source.title, source.source) : esc(source.title + ': ' + source.source)) + '</li>').join('') +
      '</ul>' + (controls ? button('Copy answer', 'copy-answer', index) + button(saved.assistant.includes(state.chatId) ? 'Saved' : 'Save chat', 'save', 'assistant:' + state.chatId) : '') + '</div></article>';
  }
  const attached = turn.attachment ? '<small class="attachment">' + esc(turn.attachment) + '</small>' : '';
  return '<article class="turn"><div class="question-row"><div class="bubble question">' + esc(turn.question) + attached + '</div>' +
    (controls ? button('✎', 'edit-question', index, 'icon', 'aria-label="Edit question"') : '') + '</div>' +
    '<div class="bubble response">' + (controls ? button('▢', 'copy-answer', index, 'icon copy', 'aria-label="Copy answer"') : '') +
    '<h3>Why might this happen?</h3><p>' + response.explanation + '</p><h3>What can you do?</h3><ol>' +
    response.steps.map(step => '<li>' + step + '</li>').join('') + '</ol><h3>Related Sources</h3><ul class="sources">' +
    response.sources.map(([source, title, url]) => '<li>' + link(source, url) + '<small>' + title + '</small></li>').join('') + '</ul>' +
    (controls ? button(saved.assistant.includes(state.chatId) ? '✓ Saved' : '♧ Save chat', 'save', 'assistant:' + state.chatId, 'save-chat') : '') + '</div></article>';
}

function assistant() {
  const questions = topics[state.topic] || suggestedQuestions;
  const landing = '<section class="assistant-intro"><span aria-hidden="true">✧</span><h2>How can I help you today?</h2><p>Explore prepared dementia caregiving examples.</p></section>' +
    '<div class="suggestions"><h3>' + (state.topic ? esc(state.topic) : 'Suggested questions') + '</h3>' +
    questions.map(question => button(esc(question), 'ask', question, 'prompt')).join('') + '</div>';
  return '<div class="workspace assistant"><aside class="sidebar"><h2>' + button('Explore Topics <span>' + (state.topicsOpen ? '−' : '+') + '</span>', 'toggle', 'topicsOpen', 'side-heading', 'aria-expanded="' + state.topicsOpen + '"') + '</h2>' +
    (state.topicsOpen ? Object.keys(topics).map(topic => button(esc(topic) + ' <span>→</span>', 'topic', topic, 'side-row' + (topic === state.topic ? ' selected' : ''))).join('') : '') +
    '<h2>' + button('My Chats <span>' + (state.chatsOpen ? '−' : '+') + '</span>', 'toggle', 'chatsOpen', 'side-heading', 'aria-expanded="' + state.chatsOpen + '"') + '</h2>' +
    (state.chatsOpen ? localRecords.map(chat => button(esc(chat.title), 'chat', chat.id, 'side-row' + (chat.id === state.chatId ? ' selected' : ''))).join('') : '') +
    (state.turns.length ? button('+ New chat', 'new-chat', '', 'outline new-chat') : '') + '</aside>' +
    '<section class="work-panel chat-panel"><header class="panel-title"><h1>Smart Care Assistant</h1>' + button('⇧', 'share', 'Smart Care Assistant', 'icon', 'aria-label="Share conversation"') + '</header>' +
    '<div class="chat-scroll">' + (state.turns.length ? state.turns.map((turn, index) => answerBlock(turn, index)).join('') : landing) + '</div>' +
    '<div class="composer-wrap"><small>Demo chat: prepared answers, no external AI.</small>' + (state.attachment ? '<p class="attachment">' + esc(state.attachment) + ' ' + button('×', 'remove-attachment', '', 'icon', 'aria-label="Remove attachment"') + '</p>' : '') +
    (state.editing === null ? '' : '<p class="attachment">Editing question ' + (state.editing + 1) + ' ' +
      button('×', 'cancel-edit', '', 'icon', 'aria-label="Cancel editing"') + '</p>') +
    composer('assistant', 'Ask about dementia caregiving…') + '</div></section></div>';
}

let asking = false;
async function ask(question) {
  const text = question.trim();
  if (!text || asking) return;
  const originalChat = state.chatId;
  const originalTurns = state.turns;
  asking = true;
  toast('Finding care guidance...');
  let response;
  try {
    response = await askMock(text, state.turns);
    if (state.chatId !== originalChat || state.turns !== originalTurns) return;
  } catch (error) {
    toast(error.message);
    return;
  } finally { asking = false; }
  const edited = state.editing === null ? null : state.turns[state.editing];
  const turn = { question: text, response, attachment: state.attachment || edited?.attachment };
  state.attachment = '';
  state.turns = edited
    ? state.turns.map((previous, index) => index === state.editing ? turn : previous)
    : [...state.turns, turn];
  state.editing = null;
  let chat = find(ownChats, state.chatId);
  if (!chat) {
    chat = { id: crypto.randomUUID() };
    ownChats.unshift(chat);
    localRecords.unshift(chat);
  }
  const firstQuestion = state.turns[0].question;
  chat.title = firstQuestion.length > 35 ? firstQuestion.slice(0, 32) + '…' : firstQuestion;
  chat.turns = state.turns;
  state.chatId = chat.id;
  state.chatsOpen = true;
  persist('chats', ownChats);
  render(true);
  $('[data-form="assistant"] input[name="question"]')?.focus();
}

function facilityCard(item) {
  const isDeluxe = item.id === 'deluxe';
  return '<article class="facility"><header>' + (isDeluxe ? '<img src="' + asset('deluxe-room') + '" alt="Example shared room at De Luxe Retirement Home">' : '') +
    button('×', 'close-facility', '', 'icon', 'aria-label="Close facility details"') + '</header><div class="facility-body">' +
    '<div class="facility-title"><h2>' + item.name + '</h2><span>' + item.distance + ' km</span></div>' +
    (isDeluxe ? '<p>★★★★◐ &nbsp; 4.9 (11 reviews)</p>' : '<p>' + item.type + '</p>') +
    '<dl class="facility-details"><dt>Location</dt><dd>' + (item.address || item.area) + '</dd>' +
    (item.phone ? '<dt>Phone</dt><dd>' + item.phone + '</dd>' : '') +
    '<dt>Hours</dt><dd>' + item.hours + '</dd><dt>Languages</dt><dd>' + item.languages + '</dd></dl>' +
    '<h3>Service</h3><div class="chips">' + item.services.map(service => '<span>' + service + '</span>').join('') + '</div>' +
    '<table><caption class="sr-only">Example room pricing</caption><thead><tr><th>Room Type</th><th>Monthly Fee</th></tr></thead><tbody>' +
    item.rooms.map(([room, value]) => '<tr><td>' + room + '</td><td>' + money(value) + '</td></tr>').join('') + '</tbody></table>' +
    (isDeluxe ? '<h3>Certification &amp; Licensing</h3><div class="chips">' +
      ['JKM Registration', 'MOH', 'MBPJ'].map(cert => button(cert, 'certificate', cert, 'chip')).join('') + '</div>' : '') +
    '</div><footer>' + button('↗ Visit Web', 'facility-site', item.id) + button('⇧ Share', 'share', item.name) +
    button(saved.care.includes(item.id) ? '✓ Saved' : '♧ Save', 'save', 'care:' + item.id) + '</footer></article>';
}

function care() {
  const current = find(facilities, state.facility);
  const routeLines = state.careQuery ? '<div class="map-routes" aria-hidden="true">' + facilities.map(item => {
    const dx = item.x - 62;
    const dy = item.y - 48;
    return '<i style="--x:62%;--y:48%;--length:' + Math.hypot(dx, dy) + '%;--angle:' + Math.atan2(dy, dx) + 'rad;--marker:' + item.color + '"></i>';
  }).join('') + '</div>' : '';
  return '<div class="care-layout' + (current ? ' with-facility' : '') + '"><section class="map" aria-label="Demo care map">' +
    '<div class="map-world" style="--zoom:' + state.zoom + '"><img src="' + asset('map') + '" alt="Illustrated map for the Petaling Jaya demo">' + routeLines +
    '<span class="map-home" title="Example home location" style="--x:62%;--y:48%">⌂</span>' +
    (state.careQuery ? facilities.map(item => button('<span class="pin"></span><span class="distance">' + item.distance + ' km</span>', 'facility', item.id, 'marker' + (state.facility === item.id ? ' active' : ''), 'aria-label="' + item.name + ', ' + item.distance + ' km" style="--x:' + item.x + '%;--y:' + item.y + '%;--marker:' + item.color + '"')).join('') : '') +
    '</div><div class="zoom-controls">' + button('+', 'zoom', 'in', 'icon', 'aria-label="Zoom in"') + button('−', 'zoom', 'out', 'icon', 'aria-label="Zoom out"') + button('⌖', 'zoom', 'reset', 'icon', 'aria-label="Reset map view"') + '</div></section>' +
    (current ? facilityCard(current) : '') +
    '<section class="work-panel care-chat chat-panel"><header class="panel-title"><h1>Find Any Care Near you</h1>' +
    button('▤', 'toggle', 'careHistoryOpen', 'icon', 'aria-label="Search history" aria-expanded="' + state.careHistoryOpen + '"') + '</header>' +
    (state.careHistoryOpen ? '<aside class="history"><h2>History</h2>' + (state.history.length ? state.history.map(query => button(esc(query), 'care-search', query, 'side-row')).join('') : '<p>Your searches will appear here.</p>') + '</aside>' : '') +
    '<div class="chat-scroll care-dialogue"><div class="bubble hint"><strong>Tell us what kind of care you are looking for.</strong><br>You can include your location (state or postcode), preferred care type, care recipient’s needs, preferred language, required services and budget.</div>' +
    '<div class="bubble hint"><strong>What care types are available?</strong><br>Home nurse, paid caregiver, day care centre, respite care, nursing home, memory care facility, support group, doctor or clinic.</div>' +
    (state.careQuery ? '<div class="bubble question">' + esc(state.careQuery) + '</div><div class="chips results-chips">' +
      facilities.map(item => button(item.distance + ' km · ' + item.type, 'facility', item.id, 'chip')).join('') + '</div>' : button('Try the Petaling Jaya example', 'care-search', carePrompt, 'prompt')) +
    '</div><div class="composer-wrap">' + composer('care', 'Ask…') + '</div></section></div>';
}

function searchCare(query) {
  state.careQuery = query.trim();
  if (!state.careQuery) return;
  state.history = [state.careQuery, ...state.history.filter(item => item !== state.careQuery)].slice(0, 8);
  persist('searches', state.history);
  state.facility = facilities[0].id;
  state.careHistoryOpen = false;
  state.zoom = 1;
  render(true);
}

function input(label, name, value = '', type = 'text', attrs = '') {
  return '<label class="field"><span>' + label + '</span><input name="' + name + '" type="' + type + '" value="' + esc(value) + '" ' + attrs + '></label>';
}

function select(label, name, options, value = '') {
  return '<label class="field"><span>' + label + '</span><select name="' + name + '"><option value="">Select</option>' +
    options.map(option => '<option' + (value === option ? ' selected' : '') + '>' + esc(option) + '</option>').join('') + '</select></label>';
}

function radios(label, name, options, value) {
  return '<fieldset class="radio-field"><legend>' + label + '</legend>' + options.map(option =>
    '<label><input type="radio" name="' + name + '" value="' + option + '"' + (value === option ? ' checked' : '') + '> ' + option + '</label>').join('') + '</fieldset>';
}

function profileValues() {
  if (!state.user) return {};
  return cloudProfile;
}

function matchForm() {
  const useProfile = state.user && state.matchValues.useProfile !== false;
  const profile = useProfile ? profileValues() : {};
  const fields = { relationship: profile.relationship, age: profile.age, recipientAge: profile.recipientAge, stage: profile.stage, living: profile.living, state: profile.city?.split(',').at(-1).trim(), ...state.matchValues };
  const yesNo = ['Yes', 'No', 'Not sure'];
  return '<form data-form="match" class="match-form"><p>Tell us about your household and caregiving situation to explore potential matches.</p>' +
    (state.user ? '<label class="profile-connected"><input type="checkbox" name="useProfile"' + (useProfile ? ' checked' : '') + '> Use my care profile</label>' : '') +
    '<h3>Applicant &amp; Care Recipient</h3>' +
    select('Who are you applying for?', 'relationship', ['Myself', 'Parent', 'Spouse', 'Other family member'], fields.relationship) +
    radios('Applicant’s nationality', 'nationality', ['Malaysian', 'Non-Malaysian'], fields.nationality || 'Malaysian') +
    input('Care recipient’s age', 'recipientAge', fields.recipientAge, 'number', 'min="0" max="120"') + '<h3>Household &amp; Income</h3>' +
    input('Monthly household income (RM)', 'income', fields.income, 'number', 'min="0"') +
    select('State of residence', 'state', ['Johor', 'Kedah', 'Kelantan', 'Kuala Lumpur', 'Labuan', 'Melaka', 'Negeri Sembilan', 'Pahang', 'Penang', 'Perak', 'Perlis', 'Putrajaya', 'Sabah', 'Sarawak', 'Selangor', 'Terengganu'], fields.state) +
    '<h3>Care Recipient’s Condition</h3>' + input('Your age', 'age', fields.age, 'number', 'min="0" max="120"') +
    select('Dementia stage', 'stage', ['Early', 'Middle', 'Late', 'Not Sure'], fields.stage) +
    radios('Does the recipient need help with daily care?', 'daily', yesNo, fields.daily) +
    radios('Does the recipient have an OKU card?', 'oku', yesNo, fields.oku) +
    select('Current living arrangement', 'living', ['Living Alone', 'With Family', 'Nursing Home', 'Care Centre'], fields.living) +
    radios('Is the recipient receiving government assistance?', 'assistance', yesNo, fields.assistance) +
    '<button class="primary">Match</button></form>';
}

function categoryList() {
  const query = state.financeSearch.toLowerCase();
  return '<form class="search" data-form="finance-search"><input type="search" name="search" placeholder="Search" aria-label="Search programmes" value="' + esc(state.financeSearch) + '"><button aria-label="Search programmes">⌕</button></form>' +
    '<h2>Financial Assistance</h2>' + financeGroups.map((group, index) => {
      const items = programmes.filter(item => item.group === index && (!query || (item.name + ' ' + group).toLowerCase().includes(query)));
      if (!items.length) return '';
      const expanded = state.category.has(index) || Boolean(query);
      return '<div class="category">' + button(group + '<span>' + (expanded ? '−' : '+') + '</span>', 'category', index, 'side-row', 'aria-expanded="' + expanded + '"') +
        (expanded ? items.map(item => button(item.name, 'programme', item.id, 'programme-link' + (state.programme === item.id ? ' selected' : ''))).join('') : '') + '</div>';
    }).join('') + (query && !programmes.some(item => (item.name + ' ' + financeGroups[item.group]).toLowerCase().includes(query)) ? '<p>No matching programmes.</p>' : '');
}

function programmeDetails(item) {
  const generic = 'See the provider’s official site for current policy details.';
  if (state.tutorial) {
    return '<header class="programme-banner' + (item.id === 'manulife' ? ' manulife' : '') + '"><h2>' + item.name + '</h2></header>' +
      '<h3>Application Tutorial</h3><ol class="timeline">' +
      [['Prepare Documents', item.documents || generic], ['Forms to Fill up', 'Use the latest application form provided by the organisation.'], ['Submission Details', item.steps || generic], ['You’re all set', 'Keep a copy of your documents and follow up with the provider.']].map(([title, detail]) =>
        '<li><details><summary>' + title + '</summary><p>' + detail + '</p></details></li>').join('') + '</ol><h3>Application Portal</h3><div class="finance-actions">' +
      button('Back to details', 'programme', item.id, 'outline') + '<span class="outline">' + link('Jump to Site', item.url) + '</span></div>';
  }
  const info = [['Eligibility (Who is it for?)', item.eligibility], ['Benefits / Coverage', item.amount ? item.amount + '. ' + item.summary : ''], ['How to Apply?', item.steps], ['Documents Needed', item.documents], ['Contact', item.contact]];
  return '<h1>Application Details</h1><div class="programme-head"><h2>' + (item.id === 'manulife' ? '<span class="manulife-mark" aria-hidden="true">▥</span> ' : '') + item.name + '</h2>' +
    button('Expand All', 'expand-all', '', 'text-button') + '</div><div class="accordion">' +
    info.map(([title, copy]) => '<details><summary>' + title + '</summary><p>' + (copy || generic) + '</p></details>').join('') +
    '</div><div class="finance-actions">' + button('Proceed to Application', 'tutorial', '', 'outline') +
    button(saved.finance.includes(item.id) ? '✓ Saved' : '♧ Save', 'save', 'finance:' + item.id, 'outline') + '</div>';
}

function matches() {
  const values = state.matchValues;
  const eligible = ['manulife', 'bwe', 'epf'].map(id => find(programmes, id)).filter(item =>
    item.id === 'epf' || (values.nationality !== 'Non-Malaysian' && (item.id !== 'bwe' || !values.recipientAge || Number(values.recipientAge) >= 60)));
  return '<div class="match-header"><h1>Your Matched Assistance</h1><span class="tag">' + eligible.length + ' potential ' + (eligible.length === 1 ? 'match' : 'matches') + '</span></div>' +
    '<div class="match-grid">' + eligible.map(item => '<article class="match-card"><h2>' + item.name + '</h2><small>' + item.subtitle + '</small><p>' + item.summary +
      '</p><strong>' + item.amount + '</strong><h3>Key Eligibility</h3><p>' + item.eligibility + '</p><footer>' +
      button(saved.finance.includes(item.id) ? '✓ Saved' : '♧ Save', 'save', 'finance:' + item.id, 'text-button') +
      button('More Detail →', 'programme', item.id, 'outline') + '</footer></article>').join('') + '</div>';
}

function finance() {
  const item = find(programmes, state.programme);
  const intro = '<h1>Financial Assistance</h1><section class="finance-intro"><h2>Find Financial Support for Your Caregiving Journey</h2>' +
    '<p>Explore available financial assistance, government benefits and other support options for dementia care. Browse all available programmes or answer a few questions to discover support that may match your circumstances.</p>' +
    '<div class="finance-cards">' + button('<strong>Browse All Assistance</strong><span>View all available financial assistance and explore their benefits and eligibility requirements.</span>', 'browse', '', 'finance-card') +
    button('<strong>Find Support That Matches</strong><span>Answer a few questions about your circumstances to discover assistance that may suit your needs.</span>', 'finance-mode', 'customize', 'finance-card') + '</div></section>';
  const customize = state.financeMode === 'customize';
  return '<div class="workspace finance"><aside class="sidebar finance-sidebar"><div class="tabs" aria-label="Financial assistance mode">' +
    button('Category', 'finance-mode', 'category', !customize ? 'active' : '', 'aria-pressed="' + !customize + '"') +
    button('Customize', 'finance-mode', 'customize', customize ? 'active' : '', 'aria-pressed="' + customize + '"') + '</div>' +
    (customize ? matchForm() : categoryList()) + '</aside><section class="work-panel finance-panel">' +
    (item ? programmeDetails(item) : customize ? state.matched ? matches() : '<h1>Your Matched Assistance</h1><p>Complete the questions and select Match to see potential support.</p>' : intro) + '</section></div>';
}

function careComparison() {
  const selected = facilities.filter(item => saved.care.includes(item.id));
  const filters = [
    ['price', 'Monthly Budget', 'Which is the most affordable?'],
    ['distance', 'Maximum Distance', 'Which is closest to my family?'],
    ['type', 'Care Type', 'Which offers more suitable dementia care?'],
    ['overall', 'Dementia Care Available', 'Which is the best overall match?'],
  ];
  if (state.compareResult) {
    const sorted = [...selected].sort((a, b) => {
      if (state.compareType === 'price') return a.price - b.price;
      if (state.compareType === 'distance') return a.distance - b.distance;
      if (state.compareType === 'type') return a.type.localeCompare(b.type);
      return Number(b.dementia) - Number(a.dementia) || a.distance - b.distance;
    });
    return '<h3>Saved care options</h3><div class="table-scroll"><table><thead><tr><th>Care provider</th><th>Monthly from</th><th>Distance</th><th>Care type</th><th>Dementia care</th></tr></thead><tbody>' +
      sorted.map(item => '<tr><th>' + item.name + '</th><td>' + money(item.price) + '</td><td>' + item.distance + ' km</td><td>' + item.type + '</td><td>' + (item.dementia ? 'Yes' : 'No') + '</td></tr>').join('') +
      '</tbody></table></div>' + button('Back to quick filters', 'compare-back', '', 'outline');
  }
  return '<div class="compare-intro"><h2>Quickly compare your saved items.</h2><p>Quickly compare your best matches using shortcuts.</p></div>' +
    (selected.length < 2 ? '<p class="empty-note">Save at least two results from Find Care to compare them.</p>' : '') +
    '<div class="compare-options"><div><h3>Quick Filters</h3>' +
    filters.map(([id, label]) => button(label, 'compare-care', id, 'outline')).join('') + '</div><div><h3>Suggested Compare</h3>' +
    filters.map(([id, , question]) => button(question, 'compare-care', id, 'outline')).join('') + '</div></div>';
}

function financeComparison() {
  const available = programmes.filter(item => saved.finance.includes(item.id));
  const selected = available.filter(item => state.compareSelected.has(item.id));
  if (state.compareResult) {
    return '<h3>Saved financial assistance</h3><div class="table-scroll"><table><thead><tr><th>Programme</th><th>Example benefit</th><th>Key eligibility</th></tr></thead><tbody>' +
      selected.map(item => '<tr><th>' + item.name + '</th><td>' + (item.amount || 'See provider') + '</td><td>' + (item.eligibility || 'See provider') + '</td></tr>').join('') +
      '</tbody></table></div>' + button('Back to saved items', 'compare-back', '', 'outline');
  }
  return '<div class="compare-intro"><h2>Select items to compare</h2><p>Select your saved items to compare their benefits and eligibility.</p></div><h3>Your Saved</h3>' +
    (available.length ? '<form data-form="compare-finance" class="compare-picks">' + available.map(item =>
      '<label class="outline"><input type="checkbox" name="item" value="' + item.id + '"' + (state.compareSelected.has(item.id) ? ' checked' : '') + '> ' + item.name + '</label>').join('') +
      '<button class="outline">Compare Selected</button><p class="message" aria-live="polite"></p></form>' :
      '<p class="empty-note">Save two programmes from Financial Assistance to compare them here.</p>');
}

function drawCompare() {
  const groups = { assistant: localRecords, care: facilities, finance: programmes };
  const chat = saved.assistant.includes(state.compareChat) && find(localRecords, state.compareChat);
  const panel = {
    assistant: () => chat ? '<h3>' + esc(chat.title) + ' history</h3>' + chat.turns.map((turn, index) => answerBlock(turn, index, false)).join('') :
      '<div class="compare-intro"><h2>Review your saved conversations</h2><p>Save a conversation in Care Assistant, then open it here.</p></div>',
    care: careComparison,
    finance: financeComparison,
  };
  compareDialog.innerHTML = '<div class="compare-layout"><aside class="sidebar"><h2>♧ &nbsp; Your saved items</h2>' +
    Object.entries(sections).map(([key, label]) => '<div class="saved-group">' +
      button(label + '<span>' + saved[key].length + '</span>', 'compare-tab', key, 'side-row' + (key === state.compare ? ' selected' : '')) +
      (key === state.compare ? groups[key].filter(item => saved[key].includes(item.id)).map(item =>
        button('↗ ' + esc(item.title || item.name), 'open-saved', key + ':' + item.id, 'saved-link')).join('') : '') +
      '</div>').join('') + '</aside><section class="compare-panel"><header class="panel-title"><h2>' + sections[state.compare] + '</h2>' +
      button('×', 'close', 'compare', 'icon', 'aria-label="Close Quick Compare"') + '</header>' + panel[state.compare]() + '</section></div>';
}

function drawProfile(mode = 'login') {
  const close = button('×', 'close', 'profile', 'icon', 'aria-label="Close profile"');
  if (!state.user) {
    const register = mode === 'register';
    profileDialog.innerHTML = '<header class="dialog-title"><h2>' + (register ? 'Create your account' : 'Log in to Memora') + '</h2>' + close + '</header>' +
      '<p>Sign in to create your care profile and use it in Financial Assistance.</p>' +
      '<form data-form="' + mode + '">' + (register ? input('Full name', 'name', '', 'text', 'autocomplete="name" maxlength="100" required') : '') +
      input('Email address', 'email', '', 'email', 'autocomplete="email" maxlength="200" required') +
      input('Password', 'password', '', 'password', register ? 'autocomplete="new-password" minlength="8" required' : 'autocomplete="current-password" required') +
      '<p class="message" aria-live="polite"></p><button class="primary">' + (register ? 'Register' : 'Log in') + '</button></form>' +
      button(register ? 'Already have an account? Log in' : 'New to Memora? Register', 'auth-mode', register ? 'login' : 'register', 'text-button') +
      (register || !demoLogin ? '' : button('Use the demo account', 'demo-login', '', 'outline demo-login'));
    return;
  }
  const profile = profileValues();
  profileDialog.innerHTML = '<header class="dialog-title"><h2>Create Your Care Profile</h2>' + close + '</header>' +
    '<form data-form="profile"><h3>About You</h3><dl class="account-details"><dt>Full Name</dt><dd>' + esc(state.user.name) + '</dd><dt>Email Address</dt><dd>' + esc(state.user.email) + '</dd></dl>' +
    input('City / State / Postcode', 'city', profile.city) + input('Age', 'age', profile.age, 'number', 'min="0" max="120"') +
    '<h3>About the Care Recipient</h3>' + select('Relationship to you', 'relationship', ['Parent', 'Spouse', 'Other family member', 'Other'], profile.relationship) +
    input('Age', 'recipientAge', profile.recipientAge, 'number', 'min="0" max="120"') +
    select('Dementia Stage', 'stage', ['Early', 'Middle', 'Late', 'Not Sure'], profile.stage) +
    select('Preferred Language', 'language', ['English', 'Malay', 'Mandarin', 'Cantonese', 'Other'], profile.language) +
    select('Current Living Situation', 'living', ['Living Alone', 'With Family', 'Nursing Home', 'Care Centre'], profile.living) +
    '<button class="primary">Save profile</button></form>' + button('Log out', 'logout', '', 'text-button');
}

async function auth(path, payload) {
  const form = profileDialog.querySelector('form');
  const message = form.querySelector('.message');
  const submit = form.querySelector('button');
  message.textContent = '';
  submit.disabled = true;
  try {
    const response = await fetch('/api/auth/' + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Check your account details and try again.');
    const document = await loadWorkspace(data.token);
    resetWorkspace(document);
    state.token = data.token;
    state.user = data.user;
    sessionStorage.setItem('memora:token', state.token);
    state.matchValues = {};
    render();
    drawProfile();
    toast(path === 'register' ? 'Your account was created.' : 'You’re signed in.');
  } catch (error) {
    message.textContent = error.message || 'Sign-in is unavailable. Try again.';
  } finally {
    submit.disabled = false;
  }
}

function render(scrollToLatest = false) {
  nav();
  content.innerHTML = ({ home, assistant, care, finance })[state.page]();
  if (scrollToLatest) {
    const chatScroll = $('.chat-scroll');
    if (chatScroll) chatScroll.scrollTop = chatScroll.scrollHeight;
  }
}

function route() {
  const [page, item] = location.hash.slice(1).split('/');
  state.page = Object.hasOwn(sections, page) ? page : 'home';
  if (page === 'care' && find(facilities, item)) {
    state.careQuery ||= carePrompt;
    state.facility = item;
  }
  const programme = page === 'finance' && find(programmes, item);
  if (programme) {
    state.financeMode = 'category';
    state.category.add(programme.group);
    state.programme = item;
    state.tutorial = false;
  }
  render();
  window.scrollTo(0, 0);
}

function showProgramme(id) {
  const programme = find(programmes, id);
  state.programme = id;
  state.category.add(programme.group);
  state.tutorial = false;
  render();
  if (matchMedia('(max-width: 760px)').matches) $('.finance-panel').scrollIntoView({ block: 'start' });
}

function save(id) {
  const [group, key] = id.split(':');
  const items = saved[group];
  const index = items.indexOf(key);
  if (index < 0) items.push(key); else items.splice(index, 1);
  persist('saved', saved);
  render();
  toast(state.user ? 'Saving to your account...' : 'Saved for this visit. Sign in to save across devices.');
}

async function copy(text, label) {
  try {
    await navigator.clipboard.writeText(text);
    toast(label);
  } catch {
    openInfo('Copy this text', '<textarea class="copy-field" readonly>' + esc(text) + '</textarea>');
  }
}

function share(id) {
  const url = new URL(location.href);
  const facility = facilities.find(item => item.name === id);
  url.hash = facility ? 'care/' + facility.id : 'assistant';
  copy(url.href, 'Link copied.');
}

function voice(kind) {
  const form = $('[data-form="' + kind + '"]');
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    openInfo('Voice input', '<p>Voice input is unavailable in this browser. You can type a question or use a suggested question.</p>');
    return;
  }
  const recognition = new Recognition();
  recognition.lang = 'en-MY';
  recognition.onresult = event => { form.elements.question.value = event.results[0][0].transcript; };
  recognition.onerror = () => toast('Voice input is unavailable. You can type your question.');
  try { recognition.start(); } catch { toast('Voice input is unavailable.'); }
}

const actions = {
  ask: ask,
  topic(id) { state.topic = id; actions['new-chat'](); },
  toggle(id) { state[id] = !state[id]; render(); },
  chat(id) { state.chatId = id; state.editing = null; state.attachment = ''; state.turns = [...find(localRecords, id).turns]; render(true); },
  'new-chat'() { state.chatId = ''; state.turns = []; state.attachment = ''; state.editing = null; render(); },
  'edit-question'(id) {
    state.editing = Number(id);
    render();
    const input = $('[data-form="assistant"] input[name="question"]');
    input.value = state.turns[state.editing].question;
    input.focus();
  },
  'cancel-edit'() { state.editing = null; render(); },
  'copy-answer'(id) {
    const turn = state.turns[Number(id)];
    if (turn.response) { copy(turn.response.answer, 'Answer copied.'); return; }
    const answer = answers[turn.answer];
    copy([answer.explanation, ...answer.steps, ...answer.sources.map(source => source[2])].join('\n'), 'Answer copied.');
  },
  'remove-attachment'() { state.attachment = ''; render(); },
  'care-search': searchCare,
  facility(id) { state.facility = id; render(); },
  'close-facility'() { state.facility = ''; render(); },
  zoom(id) { state.zoom = id === 'reset' ? 1 : Math.min(2, Math.max(1, state.zoom + (id === 'in' ? 0.2 : -0.2))); render(); },
  certificate(id) {
    const descriptions = {
      'JKM Registration': 'Registration with Malaysia’s Department of Social Welfare for applicable care centres.',
      MOH: 'Licensing or oversight by the Ministry of Health for applicable healthcare services.',
      MBPJ: 'Local licensing administered by Majlis Bandaraya Petaling Jaya.',
    };
    openInfo(id, '<p>' + descriptions[id] + '</p><p>Ask the provider directly to confirm any current registration or licence.</p>');
  },
  'facility-site'(id) {
    const facility = find(facilities, id);
    openInfo(facility.name, '<p>Search the web for this provider to verify the listing and contact details.</p><p>' + link('Search for this provider', 'https://www.google.com/search?q=' + encodeURIComponent(facility.name + ' Malaysia')) + '</p>');
  },
  'finance-mode'(id) { state.financeMode = id; state.programme = ''; render(); },
  category(id) { const n = Number(id); if (state.category.has(n)) state.category.delete(n); else state.category.add(n); render(); },
  browse() { state.financeSearch = ''; state.category = new Set([0, 1, 2]); render(); $('.finance-sidebar input').focus(); },
  programme: showProgramme,
  tutorial() { state.tutorial = true; render(); $('.finance-panel').scrollTop = 0; },
  'expand-all'(_id, control) {
    const details = [...document.querySelectorAll('.accordion details')];
    const expand = details.some(item => !item.open);
    for (const item of details) item.open = expand;
    control.textContent = expand ? 'Close All' : 'Expand All';
  },
  save, share, voice,
  profile() { drawProfile(); if (!profileDialog.open) profileDialog.showModal(); },
  'auth-mode': drawProfile,
  'demo-login'() { auth('login', { email: 'caregiver@demo.local', password: 'Demo12345!' }); },
  async logout() {
    await saveQueue;
    if (saveFailed) { toast('Some changes were not saved. Refresh before signing out.'); return; }
    state.user = null;
    state.token = '';
    state.matchValues = {};
    state.matched = false;
    sessionStorage.removeItem('memora:token');
    resetWorkspace();
    profileDialog.close();
    location.hash = 'home';
    render();
    toast('You’re logged out.');
  },
  download() { openInfo('Download App', '<p>Memora is available as a website for this school demonstration.</p>'); },
  close(id) { ({ compare: compareDialog, profile: profileDialog, info: infoDialog })[id].close(); },
  'compare-tab'(id) { state.compare = id; state.compareResult = false; drawCompare(); },
  'open-saved'(id) {
    const [group, key] = id.split(':');
    if (group === 'assistant') { state.compareChat = key; drawCompare(); return; }
    compareDialog.close();
    location.hash = group + '/' + key;
  },
  'compare-care'(id) {
    if (saved.care.length < 2) {
      compareDialog.querySelector('.empty-note').textContent = 'Save at least two results from Find Care, then choose a filter.';
      return;
    }
    state.compareType = id;
    state.compareResult = true;
    drawCompare();
  },
  'compare-back'() { state.compareResult = false; drawCompare(); },
};

document.addEventListener('click', event => {
  const control = event.target.closest('[data-action]');
  if (control) actions[control.dataset.action]?.(control.dataset.id, control);
});

document.addEventListener('submit', event => {
  const form = event.target;
  const type = form.dataset.form;
  if (!type) return;
  event.preventDefault();
  const fields = new FormData(form);
  const values = Object.fromEntries(fields);
  switch (type) {
    case 'assistant': ask(values.question); break;
    case 'care': searchCare(values.question); break;
    case 'finance-search': state.financeSearch = values.search.trim(); render(); break;
    case 'match':
      state.matchValues = { ...values, useProfile: fields.has('useProfile') };
      state.matched = true;
      state.programme = '';
      render();
      if (matchMedia('(max-width: 760px)').matches) $('.finance-panel').scrollIntoView({ block: 'start' });
      break;
    case 'compare-finance':
      state.compareSelected = new Set(fields.getAll('item'));
      if (state.compareSelected.size < 2) { form.querySelector('.message').textContent = 'Select at least two programmes.'; break; }
      state.compareResult = true;
      drawCompare();
      break;
    case 'login':
    case 'register': auth(type, values); break;
    case 'profile':
      persist('profile:' + state.user.id, values);
      state.matchValues = {};
      state.matched = false;
      profileDialog.close();
      render();
      toast('Saving care profile to your account...');
      break;
  }
});

document.addEventListener('change', event => {
  const element = event.target;
  if (element.matches('.language')) {
    state.language = element.value;
    persist('language', state.language);
    nav();
    if (state.page === 'home') content.innerHTML = home();
  }
  if (element.matches('[data-upload]') && element.files.length) {
    const draft = $('[data-form="assistant"] input[name="question"]').value;
    state.attachment = element.files[0].name;
    render();
    $('[data-form="assistant"] input[name="question"]').value = draft;
  }
  if (element.matches('[name="useProfile"]')) {
    state.matchValues = { useProfile: element.checked };
    state.matched = false;
    render();
  }
});

let drag;
quickButton.addEventListener('pointerdown', event => {
  if (event.button !== 0) return;
  const rect = quickButton.getBoundingClientRect();
  drag = { x: event.clientX, y: event.clientY, left: rect.left, top: rect.top, moved: false };
  quickButton.setPointerCapture(event.pointerId);
});
quickButton.addEventListener('pointermove', event => {
  if (!drag) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  drag.moved ||= Math.hypot(dx, dy) > 6;
  if (!drag.moved) return;
  quickButton.style.left = Math.max(4, Math.min(innerWidth - quickButton.offsetWidth - 4, drag.left + dx)) + 'px';
  quickButton.style.top = Math.max(4, Math.min(innerHeight - quickButton.offsetHeight - 4, drag.top + dy)) + 'px';
});
quickButton.addEventListener('pointercancel', () => { drag = null; });
quickButton.addEventListener('click', () => {
  if (!drag?.moved) {
    state.compare = state.page === 'home' ? 'assistant' : state.page;
    state.compareResult = false;
    state.compareChat = saved.assistant[0];
    drawCompare();
    compareDialog.showModal();
  }
  drag = null;
});
window.addEventListener('resize', () => {
  quickButton.style.left = '';
  quickButton.style.top = '';
});

for (const dialog of [compareDialog, profileDialog, infoDialog]) {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
}

window.addEventListener('hashchange', route);
route();
async function restoreSession() {
  try {
    const settings = await fetch('/api/school/config').then(response => response.json());
    demoLogin = settings.demo_login;
    if (!state.token) return;
    const token = state.token;
    const response = await fetch('/api/auth/me', { headers: { Authorization: 'Bearer ' + token } });
    if (!response.ok) throw new Error('Please sign in again.');
    const user = await response.json();
    const document = await loadWorkspace(token);
    if (token !== state.token) return;
    resetWorkspace(document);
    state.user = user;
    render();
  } catch (error) {
    state.token = '';
    state.user = null;
    sessionStorage.removeItem('memora:token');
    resetWorkspace();
    render();
    toast(error.message);
  }
}
restoreSession();

window.addEventListener('beforeunload', event => { if (savePending || saveFailed) { event.preventDefault(); event.returnValue = ''; } });
