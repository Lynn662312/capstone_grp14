"use strict";

// The platform administrator's workspace. Administrators manage public content
// (care guides, service listings), anonymous feedback and other administrator
// accounts. They have no care circles, care logs or assistant chats. The pages
// use the caregiver site's header, type, colours and cards; only the menu and
// the content are different. Caregiver pages are not changed by anything here.

const ADMIN_SECTIONS = ['overview', 'questions', 'guides', 'services', 'security', 'admins'];
// Pages a caregiver uses that an administrator never sees.
// While an administrator previews the caregiver site, this tab signs in to the
// demo caregiver account: its token is kept in sessionStorage (this tab only,
// read first by api()), and the admin's own session stays in localStorage.
const ADMIN_PREVIEW_KEY = 'carebridge_admin_preview';
const PREVIEW_TOKEN_KEY = 'carebridge_preview_token';

function readAdminPreview() {
    try {
        const marker = JSON.parse(sessionStorage.getItem(ADMIN_PREVIEW_KEY) || 'null');
        if (marker && marker.user && sessionStorage.getItem(PREVIEW_TOKEN_KEY)) return marker;
        sessionStorage.removeItem(ADMIN_PREVIEW_KEY);
        sessionStorage.removeItem(PREVIEW_TOKEN_KEY);
    }
    catch (_e) { }
    return null;
}

// Public pages an administrator sees through the caregiver preview.
const PUBLIC_VIEWS = ['knowledge', 'resources', 'navigator'];
const CAREGIVER_ONLY_VIEWS = ['overview', 'agent', 'schedule', 'circles', 'logs', 'chat', 'profile'];
const QUESTION_STATUSES = [['review', 'To review'], ['done', 'Done'], ['removed', 'Removed']];
const QUESTION_STATUS_LABEL = Object.fromEntries(QUESTION_STATUSES);
const GUIDE_TOPICS = ['General', 'Communication', 'Safety', 'Sleep', 'Support', 'Planning'];
const MAX_UPLOAD_BYTES = 200 * 1024;
const ADMIN_GUIDES_PER_PAGE = 20;
const ADMIN_EVENTS_PER_PAGE = 25;
const EMPTY_GUIDE = { title: '', topic: 'General', stage: 'All stages', source: '', body: '', citations: [] };
const MAX_CITATIONS = 10;
const SERVICE_TYPES = ['Clinic', 'Day Care', 'Community Support', 'Home Care', 'Respite Care', 'Residential Care'];
const MALAYSIA_STATES = ['Selangor', 'Kuala Lumpur', 'Putrajaya', 'Johor', 'Kedah', 'Kelantan', 'Labuan', 'Melaka', 'Negeri Sembilan',
    'Pahang', 'Perak', 'Perlis', 'Pulau Pinang', 'Sabah', 'Sarawak', 'Terengganu'];
// Stage starts as not published: fill it in only when the provider states which stages it accepts.
const EMPTY_SERVICE = { name: '', type: 'Day Care', stage: '', city: '', state: 'Selangor', address: '', phone: '', website: '',
    latitude: '', longitude: '', source: '', description: '' };

// What each audit entry means, in plain words, and which filter it belongs to.
const AUDIT_EVENTS = {
    'auth.login.succeeded': ['Signed in', 'signin'],
    'auth.login.failed': ['Sign-in failed: wrong email or password', 'signin'],
    'auth.login.rate_limited': ['Sign-in blocked after repeated failures', 'signin'],
    'auth.logout': ['Signed out', 'signin'],
    'auth.logout_all': ['Signed out on every device', 'signin'],
    'auth.register': ['Created an account', 'signin'],
    'auth.password_reset.completed': ['Reset their password', 'account'],
    'auth.2fa.enabled': ['Turned on two-step sign-in', 'account'],
    'auth.2fa.disabled': ['Turned off two-step sign-in', 'account'],
    'auth.2fa.failed': ['Entered a wrong two-step code', 'account'],
    'auth.2fa.backup_codes_regenerated': ['Made new backup codes', 'account'],
    'authz.circle.denied': ['Was refused entry to a care circle', 'access'],
    'ai.prompt_injection.blocked': ['Assistant blocked an attempt to override its rules', 'ai'],
    'ai.unsafe_medication_output.blocked': ['Assistant held back an unsafe medication answer', 'ai'],
    'privacy.consent.updated': ['Changed privacy consent', 'privacy'],
    'privacy.data_exported': ['Downloaded their data', 'privacy'],
    'privacy.account_erased': ['Deleted their account', 'privacy'],
    'knowledge.created': ['Published a care guide', 'admin'],
    'knowledge.updated': ['Edited a care guide', 'admin'],
    'knowledge.removed': ['Removed a care guide', 'admin'],
    'knowledge.review_changed': ['Changed a guide\u2019s clinician check', 'admin'],
    'resource.created': ['Added a service listing', 'admin'],
    'resource.updated': ['Edited a service listing', 'admin'],
    'resource.removed': ['Removed a service listing', 'admin'],
    'resource.verified_changed': ['Changed a listing\u2019s verification', 'admin'],
    'resource.imported': ['Added a real service from the checked list, waiting for verification', 'admin'],
    'question.updated': ['Updated an unanswered question', 'admin'],
    'question.deleted': ['Deleted an unanswered question', 'admin'],
    'question.bulk_deleted': ['Deleted the removed questions', 'admin'],
    'admin.preview_started': ['Previewed the site as the demo caregiver', 'admin'],
    'admin.account_created': ['Created an administrator account', 'admin'],
    'security_alert.status_changed': ['Updated a security alert', 'admin'],
};
const AUDIT_FILTERS = [
    ['all', 'All activity'],
    ['admin', 'Admin changes'],
    ['signin', 'Sign-ins'],
    ['account', 'Account security'],
    ['ai', 'Assistant safety'],
    ['privacy', 'Privacy requests'],
    ['access', 'Refused access'],
];
const OUTCOME_LABELS = { success: ['Done', 'ok'], denied: ['Refused', 'warn'], failed: ['Failed', 'warn'], blocked: ['Blocked', 'warn'], rate_limited: ['Blocked', 'danger'] };
const SEVERITY_LABELS = { critical: ['Critical', 'danger'], high: ['High', 'danger'], medium: ['Medium', 'warn'], low: ['Low', 'muted'] };
const ALERT_TYPES = {
    brute_force_spike: 'Many failed sign-ins from one network',
    integrity_tamper: 'Audit trail or care log changed outside the app',
    bola_probe: 'Repeated attempts to open other families\u2019 records',
    prompt_injection_burst: 'Repeated attempts to override the assistant',
};

// Reads a .md or .txt guide. "# Title" becomes the title, and leading
// "Topic:", "Stage:" and "Source:" lines fill those fields; the rest is the body.
function parseGuideFile(text, fileName) {
    const lines = text.replace(/\r\n?/g, '\n').split('\n');
    const values = {};
    while (lines.length && !lines[0].trim()) lines.shift();
    const heading = lines.length && lines[0].match(/^#\s+(.+)$/);
    if (heading) { values.title = heading[1].trim(); lines.shift(); }
    for (;;) {
        while (lines.length && !lines[0].trim()) lines.shift();
        const field = lines.length && lines[0].match(/^(topic|stage|source|citation)\s*:\s*(.+)$/i);
        if (!field) break;
        if (field[1].toLowerCase() === 'citation') {
            const [first, second] = field[2].split('|').map(part => part.trim());
            const link = (text) => /^https:\/\//i.test(text || '');
            const citation = second !== undefined ? { title: first, url: link(second) ? second : '' }
                : link(first) ? { title: sourceHost(first) || first, url: first } : { title: first, url: '' };
            values.citations = [...(values.citations || []), citation].slice(0, MAX_CITATIONS);
        }
        else values[field[1].toLowerCase()] = field[2].trim();
        lines.shift();
    }
    values.body = lines.join('\n').trim();
    if (!values.title) values.title = fileName.replace(/\.(md|markdown|txt)$/i, '').replace(/[-_]+/g, ' ').trim();
    return values;
}

// Reads a point from "3.0738, 101.5183" or from an OpenStreetMap or Google Maps link.
function parseCoordinates(text) {
    const value = String(text || '').trim();
    const number = '(-?\\d{1,3}(?:\\.\\d+)?)';
    const patterns = [new RegExp('[?&]mlat=' + number + '&mlon=' + number), new RegExp('#map=\\d+(?:\\.\\d+)?/' + number + '/' + number),
        new RegExp('@' + number + ',' + number), new RegExp('^' + number + '\\s*,\\s*' + number + '$')];
    for (const pattern of patterns) {
        const match = value.match(pattern);
        if (match) return [Number(match[1]), Number(match[2])];
    }
    return null;
}

// Malaysia, generously rounded, as the server checks it.
function inMalaysia(latitude, longitude) {
    return latitude >= 0.8 && latitude <= 7.5 && longitude >= 99.5 && longitude <= 119.5;
}

function serviceValues(r) {
    return { name: r.name, type: r.type, stage: r.stage || '', city: r.city, state: r.state || '', address: r.address || '', phone: r.phone || '',
        website: r.website || '', latitude: r.latitude == null ? '' : String(r.latitude), longitude: r.longitude == null ? '' : String(r.longitude),
        source: r.source || '', description: r.description || '' };
}

function guideValues(g) {
    return { title: g.title, topic: g.topic, stage: g.stage, source: g.source || '', body: g.body,
        citations: (g.citations || []).map(c => ({ title: c.title || '', url: c.url || '' })) };
}

function serviceStatus(s) {
    return s.demo ? ['Sample listing', 'muted'] : s.verified ? ['Verified', 'ok'] : ['Waiting for verification', 'warn'];
}

// Shows the placeholders the anonymiser put in, so admins can see what was removed.
function redactedText(text) {
    return text.split(/(\[(?:NAME|REDACTED_[A-Z_]+)\])/g).map((part, i) => /^\[(NAME|REDACTED_[A-Z_]+)\]$/.test(part)
        ? h('span', { key: i, className: 'admin-redaction', title: 'Removed to protect privacy' }, part.slice(1, -1).replace('REDACTED_', '').replace('MY_', '').replace('_', ' ').toLowerCase())
        : part);
}

function adminLocale() {
    const lang = document.documentElement.lang || 'en';
    return lang.startsWith('zh') ? 'zh-CN' : lang === 'ms' ? 'ms-MY' : 'en-GB';
}

// Audit times are stored in UTC without a zone; show them in the reader's time.
function adminTime(iso) {
    if (!iso) return '';
    const date = new Date(/(Z|[+-]\d\d:?\d\d)$/.test(iso) ? iso : iso + 'Z');
    return date.toLocaleString(adminLocale(), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function adminAgo(iso) {
    if (!iso) return '';
    const seconds = (Date.now() - new Date(/(Z|[+-]\d\d:?\d\d)$/.test(iso) ? iso : iso + 'Z').getTime()) / 1000;
    if (seconds < 60) return 'just now';
    if (seconds < 3600) return Math.round(seconds / 60) + ' min ago';
    if (seconds < 86400) return Math.round(seconds / 3600) + ' hours ago';
    const days = Math.round(seconds / 86400);
    return days === 1 ? 'yesterday' : days + ' days ago';
}

// Translates a sentence with {slots} first, then fills them, so a name or date does not stop the translation.
function fillIn(text, values) {
    return Object.keys(values).reduce((out, key) => out.replace('{' + key + '}', values[key]), window.carebridgeTranslate(text));
}

function adminDay(isoDate) {
    if (!isoDate) return '';
    return new Date(isoDate + 'T00:00:00').toLocaleDateString(adminLocale(), { day: 'numeric', month: 'short', year: 'numeric' });
}

function auditLabel(event) {
    const known = AUDIT_EVENTS[event.event_type];
    if (event.event_type === 'knowledge.review_changed' && event.details && 'reviewed' in event.details) {
        return event.details.reviewed ? 'Recorded a clinician check' : 'Cleared a clinician check';
    }
    if (event.event_type === 'resource.imported' && event.details && event.details.verified) {
        return 'Added a real service from the checked list, verified in the prototype data';
    }
    if (event.event_type === 'resource.verified_changed' && event.details && 'verified' in event.details) {
        return event.details.verified ? 'Verified a listing' : 'Removed a listing\u2019s verification';
    }
    return known ? known[0] : event.event_type;
}

function auditCategory(event) {
    const known = AUDIT_EVENTS[event.event_type];
    return known ? known[1] : 'other';
}

// The thing an admin change was made to, e.g. the guide's title.
function auditTarget(event) {
    const d = event.details || {};
    if (d.title) return '\u201C' + d.title + '\u201D';
    if (d.name) return '\u201C' + d.name + '\u201D';
    if (event.event_type === 'question.bulk_deleted') return '(' + (d.count === 1 ? '1 question' : (d.count || 0) + ' questions') + ')';
    if (event.event_type === 'admin.preview_started') return '';
    if (event.event_type === 'question.deleted') return 'Question #' + event.target_id;
    if (event.target_type === 'unanswered_question') return 'Question #' + event.target_id + (d.status ? ' \u2192 ' + (QUESTION_STATUS_LABEL[d.status] || d.status) : '') + (d.remark_changed ? ' (remark edited)' : '');
    if (event.target_type === 'security_alert') return 'Alert #' + event.target_id + (d.status ? ' \u2192 ' + d.status : '');
    return '';
}

function AdminBadge(p) {
    return h('span', { className: 'admin-badge ' + (p.tone || 'muted') }, p.children);
}

// Screens where the sidebar does not fit and is a side panel instead (the same width is in admin.css).
const ADMIN_NAV_QUERY = '(max-width: 960px)';

class AdminConsole extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            questions: [], questionCounts: null, questionsStatus: 'idle', questionFilter: 'review', questionQuery: '', remarkDrafts: {},
            guideFilter: 'all', guideQuery: '', guidePage: 1, editor: null, editorMissing: false,
            security: null, securityStatus: 'idle', alerts: [], alertFilter: 'open', auditFilter: 'all', auditQuery: '', auditLimit: ADMIN_EVENTS_PER_PAGE,
            admins: [], adminsStatus: 'idle', adminForm: { name: '', email: '', password: '' }, showPassword: false,
            services: [], servicesStatus: 'idle', serviceFilter: 'all', serviceQuery: '', serviceEditor: null, serviceMissing: false,
            busy: false, navOpen: false,
        };
        this.fileInput = null;
        this.lastSection = undefined;
    }

    get app() { return this.props.app; }

    currentSection() {
        const { view, adminSection } = this.app.state;
        return view === 'admin' ? (adminSection || 'overview') : null;
    }

    componentDidMount() {
        // A public page's address (e.g. /guides) opens the caregiver preview.
        const { view } = this.app.state;
        if (PUBLIC_VIEWS.includes(view)) { this.startPreview(view); return; }
        this.enterSection();
        // The menu shows how many questions and listings are waiting on every page.
        const section = this.currentSection() || '';
        if (!['overview', 'questions'].includes(section)) this.loadQuestions();
        if (section !== 'overview' && !section.startsWith('services')) this.loadServices();
    }

    componentDidUpdate() {
        const section = this.currentSection();
        if (PUBLIC_VIEWS.includes(this.app.state.view)) { this.startPreview(this.app.state.view); return; }
        if (section !== this.lastSection) this.enterSection();
        else if (section && section.startsWith('guides/') && !this.state.editor && !this.state.editorMissing) this.syncEditor(section);
        else if (section && section.startsWith('services/') && !this.state.serviceEditor && !this.state.serviceMissing) this.syncServiceEditor(section);
    }

    // Loads what a page needs when it opens (also after Back and Forward).
    enterSection() {
        const section = this.currentSection();
        this.lastSection = section;
        if (section === 'overview' || section === 'questions') this.loadQuestions();
        if (section === 'overview' || section === 'security') this.loadSecurity();
        if (section === 'admins') this.loadAdmins();
        if (section && section.startsWith('guides/')) this.syncEditor(section);
        else if (this.state.editor || this.state.editorMissing) this.setState({ editor: null, editorMissing: false });
        if (section === 'overview' || (section || '').startsWith('services')) this.loadServices();
        if (section && section.startsWith('services/')) this.syncServiceEditor(section);
        else if (this.state.serviceEditor || this.state.serviceMissing) this.setState({ serviceEditor: null, serviceMissing: false });
    }

    go(section, patch) {
        this.setState({ navOpen: false, ...(patch || {}) });
        this.app.setState({ view: 'admin', adminSection: section, resourceDetail: null, knowledgeArticleId: null }, () => {
            const heading = document.querySelector('.admin-console h1');
            if (heading) heading.focus({ preventScroll: true });
            window.scrollTo(0, 0);
        });
    }

    async run(task, message) {
        if (this.state.busy) return false;
        this.setState({ busy: true });
        try {
            const result = await task();
            if (message) this.app.showToast(message);
            return result || true;
        }
        catch (error) {
            this.app.showToast(error.message, 'error');
            return false;
        }
        finally {
            this.setState({ busy: false });
        }
    }

    async refreshContent() {
        await this.app.refreshPublic();
        await this.app.refreshPrivate();
    }

    // ---- Questions ------------------------------------------------------
    async loadQuestions() {
        this.setState({ questionsStatus: this.state.questions.length ? 'ready' : 'loading' });
        try {
            const [questions, questionCounts] = await Promise.all([
                api('/admin/unanswered-questions?status=all'),
                api('/admin/unanswered-questions/counts'),
            ]);
            this.setState({ questions, questionCounts, questionsStatus: 'ready' });
        }
        catch (error) {
            this.setState({ questionsStatus: 'error' });
        }
    }

    async updateQuestion(question, body, message) {
        const updated = await this.run(() => api('/admin/unanswered-questions/' + question.id, 'PATCH', body), message);
        if (!updated) return false;
        const remarkDrafts = { ...this.state.remarkDrafts };
        if ('remark' in body) delete remarkDrafts[question.id];
        this.setState({ questions: this.state.questions.map(q => q.id === question.id ? updated : q), remarkDrafts });
        this.refreshQuestionCounts();
        return true;
    }

    // Deleting takes a question out of the database for good; Removed only hides it.
    async deleteQuestion(question) {
        const text = question.redacted_question.replace(/\[[A-Z_]+\]/g, '\u2026');
        if (!window.confirm('\u201C' + text.slice(0, 160) + '\u201D\n\n' + window.carebridgeTranslate('Delete this question for good? It is removed from the database and cannot be brought back.'))) return;
        const deleted = await this.run(() => api('/admin/unanswered-questions/' + question.id, 'DELETE'), 'Question deleted.');
        if (!deleted) return;
        const remarkDrafts = { ...this.state.remarkDrafts };
        delete remarkDrafts[question.id];
        this.setState({ questions: this.state.questions.filter(q => q.id !== question.id), remarkDrafts });
        this.refreshQuestionCounts();
    }

    async deleteRemovedQuestions() {
        const count = this.questionCounts().removed || 0;
        if (!count) return;
        const label = count === 1 ? '1 removed question' : count + ' removed questions';
        if (!window.confirm(window.carebridgeTranslate('Delete') + ' ' + label + '? ' + window.carebridgeTranslate('They are removed from the database and cannot be brought back.'))) return;
        const result = await this.run(() => api('/admin/unanswered-questions?status=removed', 'DELETE'));
        if (!result) return;
        this.app.showToast((result.deleted === 1 ? '1 question' : result.deleted + ' questions') + ' deleted.');
        this.setState({ questions: this.state.questions.filter(q => q.status !== 'removed') });
        this.refreshQuestionCounts();
    }

    refreshQuestionCounts() {
        api('/admin/unanswered-questions/counts').then(questionCounts => this.setState({ questionCounts })).catch(() => {});
        this.app.refreshPrivate();
    }

    writeGuideFor(question) {
        this.openEditor(null, { questionId: question.id, values: { ...EMPTY_GUIDE, title: question.redacted_question.replace(/\[[A-Z_]+\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 170) } });
    }

    questionCounts() {
        const { questions, questionCounts } = this.state;
        if (questionCounts) return questionCounts;
        const counts = { all: questions.length };
        QUESTION_STATUSES.forEach(([key]) => { counts[key] = questions.filter(q => q.status === key).length; });
        return counts;
    }

    renderQuestionTable(rows) {
        const { remarkDrafts, busy } = this.state;
        const guides = this.app.state.knowledge;
        const guideTitle = (id) => (guides.find(g => g.id === id) || {}).title;
        return h('div', { className: 'admin-table-wrap' },
            h('table', { className: 'admin-table admin-question-table' },
                h('caption', { className: 'visually-hidden' }, 'Unanswered questions with their status and remark'),
                h('thead', null, h('tr', null,
                    h('th', { scope: 'col' }, 'Question'),
                    h('th', { scope: 'col' }, 'Asked'),
                    h('th', { scope: 'col' }, 'Status'),
                    h('th', { scope: 'col' }, 'Remark'))),
                h('tbody', null, rows.map(q => {
                    const draft = remarkDrafts[q.id];
                    const remark = draft !== undefined ? draft : q.remark;
                    const dirty = draft !== undefined && draft.trim() !== (q.remark || '');
                    const saveRemark = () => this.updateQuestion(q, { remark: remark.trim() }, remark.trim() ? 'Remark saved.' : 'Remark cleared.');
                    return h('tr', { key: q.id, className: 'status-' + q.status },
                        h('td', { 'data-label': window.carebridgeTranslate('Question'), className: 'admin-question-cell' },
                            h('p', { className: 'admin-question-text' }, redactedText(q.redacted_question)),
                            h('p', { className: 'admin-meta' }, q.language.toUpperCase(), ' \u00B7 ', q.reason, q.pii_redacted ? ' \u00B7 personal details removed' : '',
                                ' \u00B7 ', q.consented ? 'sent with permission' : 'recorded before permission was asked'),
                            q.knowledge_id && h('p', { className: 'admin-meta' }, 'Answered by ',
                                h('button', { type: 'button', className: 'admin-link', onClick: () => this.app.goToGuide(q.knowledge_id) }, guideTitle(q.knowledge_id) || 'guide #' + q.knowledge_id)),
                            h('div', { className: 'admin-row-actions admin-question-actions' },
                                q.status === 'review' && h('button', { type: 'button', className: 'btn btn-outline small', disabled: busy, onClick: () => this.writeGuideFor(q) }, h(Icon, { name: 'edit', size: 14 }), 'Write a guide'),
                                h('button', { type: 'button', className: 'btn btn-outline small danger', disabled: busy, title: 'Delete this question from the database for good',
                                    onClick: () => this.deleteQuestion(q) }, h(Icon, { name: 'trash', size: 14 }), 'Delete'))),
                        h('td', { 'data-label': window.carebridgeTranslate('Asked'), className: 'admin-asked-cell' },
                            h('strong', null, q.times_asked === 1 ? 'Once' : q.times_asked + ' times'),
                            h('span', { className: 'admin-meta' }, 'Last ' + adminDay(q.last_asked))),
                        h('td', { 'data-label': window.carebridgeTranslate('Status') },
                            h('select', { className: 'admin-status-select status-' + q.status, value: q.status, disabled: busy, 'aria-label': 'Status of this question',
                                onChange: (e) => this.updateQuestion(q, { status: e.target.value }, 'Status set to ' + QUESTION_STATUS_LABEL[e.target.value] + '.') },
                                QUESTION_STATUSES.map(([key, label]) => h('option', { key, value: key }, label)))),
                        h('td', { 'data-label': window.carebridgeTranslate('Remark'), className: 'admin-remark-cell' },
                            h('textarea', { rows: 2, maxLength: 500, value: remark, disabled: busy, 'aria-label': 'Remark for this question',
                                placeholder: 'Add a note, e.g. \u201Cplanned for the bathing guide\u201D',
                                onChange: (e) => this.setState({ remarkDrafts: { ...remarkDrafts, [q.id]: e.target.value } }),
                                onKeyDown: (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && dirty) saveRemark(); } }),
                            dirty && h('div', { className: 'admin-remark-actions' },
                                h('button', { type: 'button', className: 'btn btn-primary small', disabled: busy, onClick: saveRemark }, 'Save remark'),
                                h('button', { type: 'button', className: 'btn btn-outline small', disabled: busy, onClick: () => {
                                    const next = { ...remarkDrafts }; delete next[q.id]; this.setState({ remarkDrafts: next });
                                } }, 'Undo'))));
                }))));
    }

    renderQuestionsPage() {
        const { questions, questionsStatus, questionFilter, questionQuery } = this.state;
        const counts = this.questionCounts();
        const term = questionQuery.trim().toLowerCase();
        const shown = questions.filter(q => (questionFilter === 'all' || q.status === questionFilter) && (!term || (q.redacted_question + ' ' + q.remark).toLowerCase().includes(term)));
        const filters = [...QUESTION_STATUSES, ['all', 'All']];
        const emptyText = { review: 'Nothing to review. No one has sent a question the guides could not answer.', done: 'No questions marked done yet.', removed: 'No questions removed.', all: 'No questions sent yet.' };
        return h('div', null,
            h('div', { className: 'guide-toolbar' },
                h('div', { className: 'guide-topics', role: 'group', 'aria-label': 'Show questions by status' }, filters.map(([key, label]) =>
                    h('button', { key, type: 'button', className: 'guide-topic' + (questionFilter === key ? ' active' : ''), 'aria-pressed': questionFilter === key,
                        onClick: () => this.setState({ questionFilter: key }) }, label, h('span', { className: 'admin-chip-count' }, counts[key] || 0)))),
                h('label', { className: 'guide-search' }, h(Icon, { name: 'search', size: 17 }),
                    h('input', { type: 'search', 'aria-label': 'Search questions and remarks', placeholder: 'Search questions and remarks', value: questionQuery,
                        onChange: (e) => this.setState({ questionQuery: e.target.value }) }))),
            h('div', { className: 'admin-count-row' },
                h('p', { className: 'guide-count', 'aria-live': 'polite' },
                    counts.review ? h('strong', null, counts.review + (counts.review === 1 ? ' question still needs' : ' questions still need') + ' review. ') : 'Every question has been reviewed. ',
                    questionFilter === 'removed' ? 'Removed questions stay here until you delete them.' : 'Set the status when you have dealt with one, and use the remark to say what was done.'),
                questionFilter === 'removed' && counts.removed > 0 && h('button', { type: 'button', className: 'btn btn-outline small danger', disabled: this.state.busy, onClick: () => this.deleteRemovedQuestions() },
                    h(Icon, { name: 'trash', size: 14 }), 'Delete all removed (' + counts.removed + ')')),
            h('section', { className: 'panel admin-panel', 'aria-label': 'Questions' },
                questionsStatus === 'loading' ? h('p', { className: 'admin-empty', role: 'status' }, 'Loading questions\u2026')
                    : questionsStatus === 'error' ? h('p', { className: 'admin-empty' }, 'Questions could not load. ', h('button', { type: 'button', className: 'admin-link', onClick: () => this.loadQuestions() }, 'Try again'))
                        : shown.length ? this.renderQuestionTable(shown)
                            : h('p', { className: 'admin-empty' }, term ? 'No questions match \u201C' + questionQuery.trim() + '\u201D.' : emptyText[questionFilter])),
            h('p', { className: 'admin-footnote' }, h(Icon, { name: 'shield', size: 15 }),
                h('span', null, 'A question arrives here only when the person who asked it reads why and chooses to send it. It carries no account, care circle, IP address or exact time: names, phone numbers, emails, MyKad numbers and addresses are removed first, and repeats are counted together. Questions are deleted 12 months after they were last asked, and the asker can take one back soon after sending it. Use them only to write or improve guides.')));
    }

    // ---- Guides ---------------------------------------------------------
    guideById(id) {
        return this.app.state.knowledge.find(g => String(g.id) === String(id));
    }

    openEditor(guide, extra) {
        const key = guide ? String(guide.id) : 'new';
        const values = guide ? guideValues(guide) : { ...EMPTY_GUIDE };
        this.setState({ editorMissing: false, editor: { key, id: guide ? guide.id : null, library: Boolean(guide && guide.demo), values, ...(extra || {}), values: { ...values, ...((extra && extra.values) || {}) } } },
            () => { if (this.currentSection() !== 'guides/' + key) this.go('guides/' + key); });
    }

    // Opens the editor named in the address, e.g. after a refresh or Back.
    syncEditor(section) {
        const key = section.slice('guides/'.length);
        if (this.state.editor && this.state.editor.key === key) return;
        if (key === 'new') { this.setState({ editorMissing: false, editor: { key, id: null, library: false, values: { ...EMPTY_GUIDE } } }); return; }
        const guide = this.guideById(key);
        if (guide) this.setState({ editorMissing: false, editor: { key, id: guide.id, library: Boolean(guide.demo), values: guideValues(guide) } });
        else if (this.app.state.publicStatus !== 'loading' && this.app.state.knowledge.length) this.setState({ editorMissing: true, editor: null });
    }

    readFile(file) {
        if (!file) return;
        if (file.size > MAX_UPLOAD_BYTES) { this.app.showToast('That file is larger than 200 KB. Upload a plain text or Markdown file.', 'error'); return; }
        if (!/\.(md|markdown|txt)$/i.test(file.name)) { this.app.showToast('Upload a .md or .txt file.', 'error'); return; }
        const reader = new FileReader();
        reader.onload = () => {
            const parsed = parseGuideFile(String(reader.result || ''), file.name);
            const filled = Object.fromEntries(Object.keys(parsed).filter(key => parsed[key]).map(key => [key, parsed[key]]));
            const { editor } = this.state;
            if (editor) this.setState({ editor: { ...editor, fileName: file.name, values: { ...editor.values, ...filled } } });
            else this.openEditor(null, { fileName: file.name, values: filled });
            this.app.showToast('Filled from ' + file.name + '. Check the fields, then publish.');
        };
        reader.onerror = () => this.app.showToast('The file could not be read.', 'error');
        reader.readAsText(file);
    }

    closeEditor() {
        this.setState({ editor: null, editorMissing: false });
        this.go('guides');
    }

    async saveGuide(event) {
        event.preventDefault();
        const { editor } = this.state;
        const body = { ...editor.values, citations: editor.values.citations.filter(c => c.title.trim() || c.url.trim()) };
        const saved = await this.run(() => editor.id
            ? api('/admin/knowledge/' + editor.id, 'PUT', body)
            : api('/admin/knowledge', 'POST', body), editor.id ? 'Guide saved. It needs a clinician\u2019s check again.' : 'Guide published in Care guides.');
        if (!saved) return;
        if (editor.questionId) {
            try {
                const updated = await api('/admin/unanswered-questions/' + editor.questionId, 'PATCH', { status: 'done', knowledge_id: saved.id });
                this.setState({ questions: this.state.questions.map(q => q.id === updated.id ? updated : q) });
                this.app.showToast('Guide published and the question marked done.');
            }
            catch (error) { this.app.showToast(error.message, 'error'); }
        }
        this.setState({ editor: null, guideFilter: 'all', guideQuery: '', guidePage: 1 });
        this.go('guides');
        await this.refreshContent();
    }

    async setReviewed(guide, reviewed) {
        if (reviewed && !window.confirm(window.carebridgeTranslate('Confirm that a doctor, nurse or other clinician has checked this guide.'))) return;
        if (await this.run(() => api('/admin/knowledge/' + guide.id + '/reviewed', 'PATCH', { reviewed }), reviewed ? 'Marked as checked by a clinician.' : 'Clinical check removed.')) await this.refreshContent();
    }

    async removeGuide(guide) {
        const warning = guide.demo ? '\n\n' + window.carebridgeTranslate('This guide is part of the assistant\u2019s tutorial dataset; the assistant will stop using it.') : '';
        if (!window.confirm('\u201C' + guide.title + '\u201D\n\n' + window.carebridgeTranslate('Remove this guide from the public site?') + warning)) return;
        if (await this.run(() => api('/admin/knowledge/' + guide.id, 'DELETE'), 'Guide removed.')) {
            this.setState({ editor: null });
            this.go('guides');
            await this.refreshContent();
        }
    }

    renderGuidesPage() {
        const { guideFilter, guideQuery, guidePage, busy } = this.state;
        const guides = this.app.state.knowledge;
        const methods = this.app.state.careMethods || [];
        const term = guideQuery.trim().toLowerCase();
        const filters = [
            ['all', 'All guides', () => true],
            ['published', 'Published by admins', g => !g.demo],
            ['library', 'Tutorial library', g => g.demo],
            ['unchecked', 'Not yet checked', g => !g.reviewed],
            ['checked', 'Checked by a clinician', g => g.reviewed],
        ];
        const [, , test] = filters.find(([key]) => key === guideFilter) || filters[0];
        const matches = guides.filter(test).filter(g => !term || (g.title + ' ' + g.topic + ' ' + g.stage + ' ' + g.source).toLowerCase().includes(term))
            .sort((a, b) => (a.demo - b.demo) || (b.id - a.id));
        const pages = Math.max(1, Math.ceil(matches.length / ADMIN_GUIDES_PER_PAGE));
        const page = Math.min(Math.max(1, guidePage), pages);
        const shown = matches.slice((page - 1) * ADMIN_GUIDES_PER_PAGE, page * ADMIN_GUIDES_PER_PAGE);
        const first = matches.length ? (page - 1) * ADMIN_GUIDES_PER_PAGE + 1 : 0;
        const turn = (next) => { this.setState({ guidePage: next }); const list = document.getElementById('admin-guide-count'); if (list) list.scrollIntoView({ block: 'start' }); };
        return h('div', null,
            h('div', { className: 'guide-toolbar' },
                h('label', { className: 'guide-search' }, h(Icon, { name: 'search', size: 17 }),
                    h('input', { type: 'search', 'aria-label': 'Search care guides', placeholder: 'Search by title, topic or source', value: guideQuery,
                        onChange: (e) => this.setState({ guideQuery: e.target.value, guidePage: 1 }) })),
                h('div', { className: 'guide-topics', role: 'group', 'aria-label': 'Show guides' }, filters.map(([key, label, keep]) =>
                    h('button', { key, type: 'button', className: 'guide-topic' + (guideFilter === key ? ' active' : ''), 'aria-pressed': guideFilter === key,
                        onClick: () => this.setState({ guideFilter: key, guidePage: 1 }) }, label, h('span', { className: 'admin-chip-count' }, guides.filter(keep).length))))),
            h('p', { id: 'admin-guide-count', className: 'guide-count', 'aria-live': 'polite' },
                matches.length ? 'Showing ' + first + '\u2013' + (first + shown.length - 1) + ' of ' + matches.length + (matches.length === 1 ? ' guide' : ' guides') : 'No guides match.'),
            h('section', { className: 'panel admin-panel', 'aria-label': 'Care guides' },
                shown.length ? h('div', { className: 'admin-table-wrap' }, h('table', { className: 'admin-table admin-guide-table' },
                    h('caption', { className: 'visually-hidden' }, 'Care guides'),
                    h('thead', null, h('tr', null,
                        h('th', { scope: 'col' }, 'Guide'),
                        h('th', { scope: 'col' }, 'Source'),
                        h('th', { scope: 'col' }, 'Status'),
                        h('th', { scope: 'col' }, h('span', { className: 'visually-hidden' }, 'Actions')))),
                    h('tbody', null, shown.map(g => h('tr', { key: g.id },
                        h('td', { 'data-label': window.carebridgeTranslate('Guide') },
                            h('button', { type: 'button', className: 'admin-title-link', disabled: busy, onClick: () => this.openEditor(g) }, g.title),
                            h('span', { className: 'admin-meta' }, g.topic + ' \u00B7 ' + g.stage)),
                        h('td', { 'data-label': window.carebridgeTranslate('Source') },
                            g.source ? (sourceHost(g.source)
                                ? h('a', { className: 'admin-source', href: g.source, target: '_blank', rel: 'noopener noreferrer' }, sourceHost(g.source), h('span', { className: 'visually-hidden' }, ' (opens in a new tab)'))
                                : h('span', { className: 'admin-meta' }, g.source))
                                : h('span', { className: 'admin-missing' }, 'No source')),
                        h('td', { 'data-label': window.carebridgeTranslate('Status') }, h('div', { className: 'admin-badges' },
                            h(AdminBadge, { tone: g.demo ? 'muted' : 'info' }, g.demo ? 'Tutorial library' : 'Published by admin'),
                            h(AdminBadge, { tone: g.reviewed ? 'ok' : 'warn' }, g.reviewed ? 'Checked' : 'Not yet checked'))),
                        h('td', { 'data-label': window.carebridgeTranslate('Actions'), className: 'admin-action-cell' }, h('div', { className: 'admin-row-actions' },
                            h('button', { type: 'button', className: 'btn btn-outline small', disabled: busy, onClick: () => this.openEditor(g) }, h(Icon, { name: 'edit', size: 14 }), 'Edit'),
                            h('button', { type: 'button', className: 'btn btn-outline small', onClick: () => this.app.goToGuide(g.id), title: 'See it as readers do' }, h(Icon, { name: 'eye', size: 14 }), 'View'))))))))
                    : h('div', { className: 'admin-empty' },
                        h('p', null, term ? 'No guide matches \u201C' + guideQuery.trim() + '\u201D.' : 'No guides here yet.'),
                        (term || guideFilter !== 'all') && h('button', { type: 'button', className: 'btn btn-outline small', onClick: () => this.setState({ guideQuery: '', guideFilter: 'all', guidePage: 1 }) }, 'Show all guides'))),
            pages > 1 && h('nav', { className: 'admin-pager', 'aria-label': 'Guide pages' },
                h('button', { type: 'button', className: 'btn btn-outline small', disabled: page <= 1, onClick: () => turn(page - 1) }, '\u2190 Previous'),
                h('span', { 'aria-current': 'page' }, 'Page ' + page + ' of ' + pages),
                h('button', { type: 'button', className: 'btn btn-outline small', disabled: page >= pages, onClick: () => turn(page + 1) }, 'Next \u2192')),
            h('details', { className: 'admin-help' },
                h('summary', null, 'How to write an upload file'),
                h('p', null, 'Upload a .md or .txt file of up to 200 KB. Start with a \u201C# Title\u201D line, then optional \u201CTopic:\u201D, \u201CStage:\u201D and \u201CSource:\u201D lines, and a \u201CCitation: title | link\u201D line for each further source, then the guide text. You can check and change every field before publishing.'),
                h('pre', null, '# Bathing when someone refuses\n\nTopic: Safety\nStage: Moderate\nSource: https://www.nia.nih.gov/health/...\nCitation: Bathing and dementia review | https://pmc.ncbi.nlm.nih.gov/articles/...\n\nOffer a choice of time. Keep the room warm\u2026'),
                methods.length ? h('p', null, 'The assistant\u2019s ' + methods.length + ' care methods come from its research dataset and cannot be changed here.') : null));
    }

    renderEditorPage() {
        const { editor, editorMissing, busy } = this.state;
        const back = h('button', { type: 'button', className: 'admin-back', onClick: () => this.closeEditor() }, h(Icon, { name: 'arrow', size: 15, className: 'flip' }), 'All care guides');
        if (editorMissing) {
            return h('div', null, back, h('section', { className: 'panel admin-panel' },
                h(Empty, { icon: 'book', title: 'Guide not found', detail: 'It may have been removed. Go back to the list of guides.' })));
        }
        if (!editor) return h('p', { className: 'admin-empty', role: 'status' }, 'Loading guide\u2026');
        const values = editor.values;
        const set = (key) => (e) => this.setState({ editor: { ...editor, values: { ...values, [key]: e.target.value } } });
        const setCitations = (citations) => this.setState({ editor: { ...editor, values: { ...values, citations } } });
        const setCitation = (index, key) => (e) => setCitations(values.citations.map((c, i) => i === index ? { ...c, [key]: e.target.value } : c));
        const citations = values.citations.filter(c => c.title.trim());
        const question = editor.questionId && this.state.questions.find(q => q.id === editor.questionId);
        const guide = editor.id ? this.guideById(editor.id) : null;
        const words = values.body.trim().split(/\s+/).filter(Boolean).length;
        const paragraphs = values.body.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
        return h('div', null,
            back,
            question && h('p', { className: 'admin-callout' }, h(Icon, { name: 'chat', size: 17 }),
                h('span', null, 'Answering an anonymous question: \u201C', redactedText(question.redacted_question), '\u201D. Publishing marks it done.')),
            editor.library && h('p', { className: 'admin-callout warning' }, h(Icon, { name: 'info', size: 17 }),
                h('span', null, 'This guide is part of the assistant\u2019s tutorial dataset. Changing it changes what the assistant answers from on the live site.')),
            editor.fileName && h('p', { className: 'admin-callout' }, h(Icon, { name: 'file', size: 17 }),
                h('span', null, 'Filled from ', h('strong', null, editor.fileName), '. Check every field before publishing.')),
            h('div', { className: 'admin-editor-layout' },
                h('form', { className: 'panel admin-panel admin-editor', onSubmit: (e) => this.saveGuide(e), 'aria-label': editor.id ? 'Edit guide' : 'New guide' },
                    h('div', { className: 'admin-panel-head' },
                        h('h2', null, 'Guide details'),
                        h('button', { type: 'button', className: 'btn btn-outline small', disabled: busy, onClick: () => this.fileInput && this.fileInput.click() },
                            h(Icon, { name: 'file', size: 14 }), editor.id ? 'Replace from a file' : 'Fill from a file')),
                    h('div', { className: 'admin-form-grid' },
                        h('div', { className: 'admin-field-wide' }, h(Field, { label: 'Title' },
                            h('input', { id: 'admin-guide-title', required: true, minLength: 3, maxLength: 170, value: values.title, disabled: busy, onChange: set('title') }))),
                        h(Field, { label: 'Topic' }, h('select', { value: values.topic, disabled: busy, onChange: set('topic') },
                            [...new Set([...GUIDE_TOPICS, values.topic])].map(t => h('option', { key: t }, t)))),
                        h(Field, { label: 'Care stage' }, h('select', { value: values.stage, disabled: busy, onChange: set('stage') },
                            [...new Set(['All stages', ...STAGES, values.stage])].map(s => h('option', { key: s }, s)))),
                        h('div', { className: 'admin-field-wide' }, h(Field, { label: 'Source link' },
                            h('input', { value: values.source, maxLength: 255, disabled: busy, onChange: set('source'), placeholder: 'https://\u2026 or the organisation\u2019s name',
                                'aria-describedby': 'admin-source-hint' })),
                            h('p', { id: 'admin-source-hint', className: 'admin-hint' }, 'The published paper or healthcare organisation page this guide is based on. Readers see it as the source.')),
                        h('fieldset', { className: 'admin-field-wide admin-citations' },
                            h('legend', null, 'More sources'),
                            h('p', { className: 'admin-hint' }, 'Other papers or pages this guide draws on. Readers see them under the source as \u201CFurther reading\u201D. Links must start with https://.'),
                            values.citations.map((c, i) => h('div', { key: i, className: 'admin-citation-row' },
                                h(Field, { label: 'Title' }, h('input', { value: c.title, maxLength: 200, required: Boolean(c.url.trim()), disabled: busy,
                                    'aria-label': 'Source ' + (i + 2) + ' title', placeholder: 'Name of the paper or page', onChange: setCitation(i, 'title') })),
                                h(Field, { label: 'Link' }, h('input', { type: 'url', pattern: 'https://.+', value: c.url, maxLength: 500, disabled: busy,
                                    'aria-label': 'Source ' + (i + 2) + ' link', placeholder: 'https://\u2026 (optional)', onChange: setCitation(i, 'url') })),
                                h('button', { type: 'button', className: 'btn btn-outline small admin-citation-remove', disabled: busy, 'aria-label': 'Remove source ' + (i + 2),
                                    onClick: () => setCitations(values.citations.filter((_, j) => j !== i)) }, h(Icon, { name: 'trash', size: 14 }), h('span', null, 'Remove')))),
                            values.citations.length < MAX_CITATIONS && h('button', { type: 'button', className: 'btn btn-outline small', disabled: busy,
                                onClick: () => setCitations([...values.citations, { title: '', url: '' }]) }, h(Icon, { name: 'plus', size: 14 }), values.citations.length ? 'Add another source' : 'Add a source')),
                        h('div', { className: 'admin-field-wide' }, h(Field, { label: 'Guide text' },
                            h('textarea', { required: true, minLength: 20, rows: 16, value: values.body, disabled: busy, onChange: set('body'), 'aria-describedby': 'admin-body-hint' })),
                            h('p', { id: 'admin-body-hint', className: 'admin-hint' }, words + (words === 1 ? ' word' : ' words') + '. Leave an empty line between paragraphs. Readers see the text exactly as written.'))),
                    h('div', { className: 'admin-form-actions' },
                        h('button', { type: 'submit', className: 'btn btn-primary', disabled: busy }, busy ? 'Saving\u2026' : editor.id ? 'Save changes' : 'Publish guide'),
                        h('button', { type: 'button', className: 'btn btn-outline', disabled: busy, onClick: () => this.closeEditor() }, 'Cancel'))),
                h('aside', { className: 'admin-editor-side' },
                    h('section', { className: 'panel admin-panel admin-preview-card', 'aria-label': 'Reader preview' },
                        h('p', { className: 'admin-eyebrow' }, 'Reader preview'),
                        h('p', { className: 'admin-preview-topic' }, (values.topic || 'General') + ' \u00B7 ' + (values.stage || 'All stages')),
                        h('h2', null, values.title.trim() || 'Your guide title'),
                        paragraphs.length ? paragraphs.slice(0, 4).map((p, i) => h('p', { key: i }, p)) : h('p', { className: 'admin-meta' }, 'The guide text appears here as you type.'),
                        paragraphs.length > 4 && h('p', { className: 'admin-meta' }, '\u2026 ' + (paragraphs.length - 4) + ' more paragraphs'),
                        h('p', { className: 'admin-preview-source' }, 'Source: ', values.source.trim() ? (sourceHost(values.source) || values.source) : h('span', { className: 'admin-missing' }, 'not added yet')),
                        citations.length > 0 && h('div', { className: 'admin-preview-citations' }, h('p', null, 'Further reading'),
                            h('ul', null, citations.map((c, i) => h('li', { key: i }, c.title, sourceHost(c.url) ? ' \u00B7 ' + sourceHost(c.url) : ''))))),
                    guide && h('section', { className: 'panel admin-panel', 'aria-label': 'Clinical check' },
                        h('h2', { className: 'admin-side-title' }, 'Clinical check'),
                        h('p', null, h(AdminBadge, { tone: guide.reviewed ? 'ok' : 'warn' }, guide.reviewed ? 'Checked by a clinician' : 'Not yet checked')),
                        h('p', { className: 'admin-hint' }, 'Record a check once a doctor, nurse or other clinician has read this guide. Saving changes clears it.'),
                        h('button', { type: 'button', className: 'btn btn-outline small', disabled: busy, onClick: () => this.setReviewed(guide, !guide.reviewed) },
                            h(Icon, { name: guide.reviewed ? 'close' : 'check', size: 14 }), guide.reviewed ? 'Clear the check' : 'Record a check')),
                    guide && h('section', { className: 'panel admin-panel admin-danger-zone', 'aria-label': 'Remove guide' },
                        h('h2', { className: 'admin-side-title' }, 'Remove this guide'),
                        h('p', { className: 'admin-hint' }, guide.demo ? 'The assistant will stop using it, and readers will no longer see it.' : 'Readers will no longer see it. Questions it answered go back to review.'),
                        h('button', { type: 'button', className: 'btn btn-outline small danger', disabled: busy, onClick: () => this.removeGuide(guide) }, h(Icon, { name: 'trash', size: 14 }), 'Remove guide')))));
    }

    // ---- Services -------------------------------------------------------
    async loadServices() {
        this.setState({ servicesStatus: this.state.services.length ? 'ready' : 'loading' });
        try {
            this.setState({ services: await api('/admin/resources'), servicesStatus: 'ready' });
        }
        catch (error) {
            this.setState({ servicesStatus: 'error' });
        }
    }

    async refreshServices() {
        await Promise.all([this.loadServices(), this.app.refreshPublic()]);
    }

    serviceById(id) {
        return this.state.services.find(s => String(s.id) === String(id));
    }

    openServiceEditor(service) {
        const key = service ? String(service.id) : 'new';
        this.setState({ serviceMissing: false, serviceEditor: { key, id: service ? service.id : null, values: service ? serviceValues(service) : { ...EMPTY_SERVICE }, locationText: '' } },
            () => { if (this.currentSection() !== 'services/' + key) this.go('services/' + key); });
    }

    // Opens the listing named in the address, e.g. after a refresh or Back.
    syncServiceEditor(section) {
        const key = section.slice('services/'.length);
        const { serviceEditor, servicesStatus } = this.state;
        if (serviceEditor && serviceEditor.key === key) return;
        if (key === 'new') { this.setState({ serviceMissing: false, serviceEditor: { key, id: null, values: { ...EMPTY_SERVICE }, locationText: '' } }); return; }
        const service = this.serviceById(key);
        if (service) this.setState({ serviceMissing: false, serviceEditor: { key, id: service.id, values: serviceValues(service), locationText: '' } });
        else if (servicesStatus === 'ready' || servicesStatus === 'error') this.setState({ serviceMissing: true, serviceEditor: null });
    }

    closeServiceEditor() {
        this.setState({ serviceEditor: null, serviceMissing: false });
        this.go('services');
    }

    async saveService(event) {
        event.preventDefault();
        const { serviceEditor: editor } = this.state;
        const values = editor.values;
        const coordinate = (text) => String(text).trim() === '' ? null : Number(text);
        const body = { ...values, latitude: coordinate(values.latitude), longitude: coordinate(values.longitude) };
        const before = editor.id ? this.serviceById(editor.id) : null;
        const saved = await this.run(() => editor.id ? api('/admin/resources/' + editor.id, 'PUT', body) : api('/admin/resources', 'POST', body));
        if (!saved) return;
        this.app.showToast(!before ? 'Listing added. Verify it to show it to caregivers.'
            : before.verified && !saved.verified ? 'Saved. Caregivers will see it again once it is verified.' : 'Listing saved.');
        await this.refreshServices();
        const fresh = this.serviceById(saved.id) || saved;
        this.setState({ serviceEditor: { key: String(saved.id), id: saved.id, values: serviceValues(fresh), locationText: '' } },
            () => { if (this.currentSection() !== 'services/' + saved.id) this.go('services/' + saved.id); });
    }

    async setVerified(service, verified) {
        const question = verified
            ? 'Confirm that you checked this listing\u2019s name, address and phone against its source. Caregivers will see it in the directory, on the map and in the care navigator.'
            : 'Remove the verification? Caregivers will no longer see this listing.';
        if (!window.confirm('\u201C' + service.name + '\u201D\n\n' + window.carebridgeTranslate(question))) return;
        const done = await this.run(() => api('/admin/resources/' + service.id + '/verified', 'PATCH', { verified }),
            verified ? 'Verified. Caregivers can now see this listing.' : 'Verification removed. Caregivers no longer see this listing.');
        if (done) await this.refreshServices();
    }

    async removeService(service) {
        if (!window.confirm('\u201C' + service.name + '\u201D\n\n' + window.carebridgeTranslate('Remove this listing from the directory?'))) return;
        if (await this.run(() => api('/admin/resources/' + service.id, 'DELETE'), 'Listing removed.')) {
            this.setState({ serviceEditor: null });
            this.go('services');
            await this.refreshServices();
        }
    }

    renderServicesPage() {
        const { services, servicesStatus, serviceFilter, serviceQuery, busy } = this.state;
        const term = serviceQuery.trim().toLowerCase();
        const onMap = (s) => Number.isFinite(s.latitude) && Number.isFinite(s.longitude);
        const filters = [
            ['all', 'All', () => true],
            ['pending', 'Waiting for verification', s => !s.demo && !s.verified],
            ['verified', 'Verified', s => s.verified],
            ['sample', 'Sample listings', s => s.demo],
            ['unmapped', 'No map location', s => !onMap(s)],
        ];
        const [, , test] = filters.find(([key]) => key === serviceFilter) || filters[0];
        const order = (s) => s.demo ? 2 : s.verified ? 1 : 0;
        const shown = services.filter(test)
            .filter(s => !term || [s.name, s.type, s.city, s.state, s.address, s.source].join(' ').toLowerCase().includes(term))
            .sort((a, b) => order(a) - order(b) || a.name.localeCompare(b.name));
        const pending = services.filter(filters[1][2]).length;
        const selangor = services.filter(s => s.verified && s.state === 'Selangor').length;
        return h('div', null,
            h('div', { className: 'guide-toolbar' },
                h('div', { className: 'guide-topics', role: 'group', 'aria-label': 'Show listings' }, filters.map(([key, label, keep]) =>
                    h('button', { key, type: 'button', className: 'guide-topic' + (serviceFilter === key ? ' active' : ''), 'aria-pressed': serviceFilter === key,
                        onClick: () => this.setState({ serviceFilter: key }) }, label, h('span', { className: 'admin-chip-count' }, services.filter(keep).length)))),
                h('label', { className: 'guide-search' }, h(Icon, { name: 'search', size: 17 }),
                    h('input', { type: 'search', 'aria-label': 'Search listings', placeholder: 'Search by name, place, type or source', value: serviceQuery,
                        onChange: (e) => this.setState({ serviceQuery: e.target.value }) }))),
            h('div', { className: 'admin-count-row' },
                h('p', { className: 'guide-count', 'aria-live': 'polite' },
                    pending ? h('strong', null, String(pending), ' ', pending === 1 ? 'listing is waiting for verification.' : 'listings are waiting for verification.') : null,
                    pending ? ' ' : null, String(selangor), ' ', selangor === 1 ? 'verified service in Selangor.' : 'verified services in Selangor.', ' ',
                    'Caregivers see only verified listings.')),
            h('section', { className: 'panel admin-panel', 'aria-label': 'Service listings' },
                servicesStatus === 'loading' ? h('p', { className: 'admin-empty', role: 'status' }, 'Loading listings\u2026')
                    : servicesStatus === 'error' ? h('p', { className: 'admin-empty' }, 'Listings could not load. ', h('button', { type: 'button', className: 'admin-link', onClick: () => this.loadServices() }, 'Try again'))
                        : shown.length ? h('div', { className: 'admin-table-wrap' }, h('table', { className: 'admin-table admin-service-table' },
                            h('caption', { className: 'visually-hidden' }, 'Service listings with their location, source and verification'),
                            h('thead', null, h('tr', null,
                                h('th', { scope: 'col' }, 'Service'),
                                h('th', { scope: 'col' }, 'Location'),
                                h('th', { scope: 'col' }, 'Source'),
                                h('th', { scope: 'col' }, 'Status'),
                                h('th', { scope: 'col' }, h('span', { className: 'visually-hidden' }, 'Actions')))),
                            h('tbody', null, shown.map(s => {
                                const [label, tone] = serviceStatus(s);
                                return h('tr', { key: s.id },
                                    h('td', { 'data-label': window.carebridgeTranslate('Service') },
                                        h('button', { type: 'button', className: 'admin-title-link', disabled: busy, onClick: () => this.openServiceEditor(s) }, s.name),
                                        h('span', { className: 'admin-meta' }, s.type, ' \u00B7 ', s.stage || 'Stage not published')),
                                    h('td', { 'data-label': window.carebridgeTranslate('Location') },
                                        h('span', null, s.city + (s.state && s.state !== s.city ? ', ' + s.state : '')),
                                        onMap(s) ? h('span', { className: 'admin-meta admin-on-map' }, h(Icon, { name: 'pin', size: 13 }), 'On the map')
                                            : h('span', { className: 'admin-missing' }, 'No map location')),
                                    h('td', { 'data-label': window.carebridgeTranslate('Source') },
                                        s.source ? (sourceHost(s.source)
                                            ? h('a', { className: 'admin-source', href: s.source, target: '_blank', rel: 'noopener noreferrer' }, sourceHost(s.source), h('span', { className: 'visually-hidden' }, ' (opens in a new tab)'))
                                            : h('span', { className: 'admin-meta' }, s.source))
                                            : h('span', { className: 'admin-missing' }, 'No source')),
                                    h('td', { 'data-label': window.carebridgeTranslate('Status') },
                                        h('div', { className: 'admin-badges' }, h(AdminBadge, { tone }, label)),
                                        s.verified && s.verified_by && h('span', { className: 'admin-meta' }, fillIn('By {name}, {date}', { name: s.verified_by, date: adminDay(s.verified_on) })),
                                        // Listings that arrived verified with the prototype's data, not checked by an administrator here.
                                        s.verified && !s.verified_by && h('span', { className: 'admin-meta' }, fillIn('Verified in the prototype data, {date}', { date: adminDay(s.verified_on) }))),
                                    h('td', { 'data-label': window.carebridgeTranslate('Actions'), className: 'admin-action-cell' }, h('div', { className: 'admin-row-actions' },
                                        !s.demo && !s.verified && h('button', { type: 'button', className: 'btn btn-primary small', disabled: busy || !s.source,
                                            title: s.source ? 'Check it against its source, then verify' : 'Add the source you checked first', onClick: () => this.setVerified(s, true) },
                                            h(Icon, { name: 'check', size: 14 }), 'Verify'),
                                        h('button', { type: 'button', className: 'btn btn-outline small', disabled: busy, onClick: () => this.openServiceEditor(s) }, h(Icon, { name: 'edit', size: 14 }), 'Edit'))));
                            }))))
                            : h('div', { className: 'admin-empty' },
                                h('p', null, term ? ['No listing matches', ' \u201C' + serviceQuery.trim() + '\u201D.'] : serviceFilter === 'pending' ? 'Nothing is waiting for verification.' : 'No listings here yet.'),
                                (term || serviceFilter !== 'all') && h('button', { type: 'button', className: 'btn btn-outline small', onClick: () => this.setState({ serviceQuery: '', serviceFilter: 'all' }) }, 'Show all listings'))),
            h('p', { className: 'admin-footnote' }, h(Icon, { name: 'shield', size: 15 }),
                h('span', null, 'Check each listing against a public source, such as the provider\u2019s own website, the ADFM directory or OpenStreetMap, before verifying it. Leave out details the provider does not publish rather than guessing them.')));
    }

    renderServiceEditorPage() {
        const { serviceEditor: editor, serviceMissing, busy } = this.state;
        const back = h('button', { type: 'button', className: 'admin-back', onClick: () => this.closeServiceEditor() }, h(Icon, { name: 'arrow', size: 15, className: 'flip' }), 'All service listings');
        if (serviceMissing) {
            return h('div', null, back, h('section', { className: 'panel admin-panel' },
                h(Empty, { icon: 'building', title: 'Listing not found', detail: 'It may have been removed. Go back to the list of service listings.' })));
        }
        if (!editor) return h('p', { className: 'admin-empty', role: 'status' }, 'Loading listing\u2026');
        const values = editor.values;
        const service = editor.id ? this.serviceById(editor.id) : null;
        const set = (key) => (e) => this.setState({ serviceEditor: { ...editor, values: { ...values, [key]: e.target.value } } });
        const latitude = String(values.latitude).trim() === '' ? null : Number(values.latitude);
        const longitude = String(values.longitude).trim() === '' ? null : Number(values.longitude);
        const located = Number.isFinite(latitude) && Number.isFinite(longitude);
        const locationOk = located && inMalaysia(latitude, longitude);
        const dirty = service ? JSON.stringify(serviceValues(service)) !== JSON.stringify(values) : true;
        const readLocation = (e) => {
            const found = parseCoordinates(e.target.value);
            this.setState({ serviceEditor: { ...editor, locationText: e.target.value,
                values: found ? { ...values, latitude: String(found[0]), longitude: String(found[1]) } : values } });
        };
        const place = [values.address, values.city, values.state].filter(v => v && v.trim()).join(', ');
        const embed = locationOk && 'https://www.openstreetmap.org/export/embed.html?bbox='
            + [longitude - 0.006, latitude - 0.004, longitude + 0.006, latitude + 0.004].map(n => n.toFixed(6)).join(',') + '&layer=mapnik&marker=' + latitude + ',' + longitude;
        const [statusLabel, statusTone] = service ? serviceStatus(service) : ['New listing', 'muted'];
        return h('div', null,
            back,
            service && service.demo && h('p', { className: 'admin-callout warning' }, h(Icon, { name: 'info', size: 17 }),
                h('span', null, 'This is an invented sample listing, so it cannot be verified and caregivers do not see it. You can remove it.')),
            service && service.verified && h('p', { className: 'admin-callout' }, h(Icon, { name: 'info', size: 17 }),
                h('span', null, 'This listing is verified. If you save changes, caregivers stop seeing it until someone verifies it again.')),
            h('div', { className: 'admin-editor-layout' },
                h('form', { className: 'panel admin-panel admin-editor admin-service-form', onSubmit: (e) => this.saveService(e), 'aria-label': editor.id ? 'Edit listing' : 'New listing' },
                    h('div', { className: 'admin-panel-head' }, h('h2', null, 'Listing details')),
                    h('div', { className: 'admin-form-grid' },
                        h('div', { className: 'admin-field-wide' }, h(Field, { label: 'Service name' },
                            h('input', { required: true, minLength: 2, maxLength: 150, value: values.name, disabled: busy, onChange: set('name') }))),
                        h(Field, { label: 'Service type' }, h('select', { value: values.type, disabled: busy, onChange: set('type') },
                            [...new Set([...SERVICE_TYPES, values.type])].map(t => h('option', { key: t }, t)))),
                        h(Field, { label: 'Care stage' }, h('select', { value: values.stage, disabled: busy, onChange: set('stage') },
                            h('option', { value: '' }, 'Not published'),
                            [...new Set(['All stages', ...STAGES, values.stage])].filter(Boolean).map(st => h('option', { key: st }, st)))),
                        h(Field, { label: 'City or town' }, h('input', { required: true, minLength: 2, maxLength: 70, value: values.city, disabled: busy, onChange: set('city'), placeholder: 'e.g. Petaling Jaya' })),
                        h(Field, { label: 'State' }, h('select', { value: values.state, disabled: busy, onChange: set('state') },
                            h('option', { value: '' }, 'Not set'), MALAYSIA_STATES.map(st => h('option', { key: st }, st)))),
                        h('div', { className: 'admin-field-wide' }, h(Field, { label: 'Address' },
                            h('input', { maxLength: 250, value: values.address, disabled: busy, onChange: set('address') }))),
                        h(Field, { label: 'Phone' }, h('input', { type: 'tel', maxLength: 60, value: values.phone, disabled: busy, onChange: set('phone') })),
                        h(Field, { label: 'Website' }, h('input', { type: 'url', pattern: 'https?://.+', maxLength: 255, value: values.website, disabled: busy, onChange: set('website'), placeholder: 'https://\u2026' })),
                        h('fieldset', { className: 'admin-field-wide admin-location' },
                            h('legend', null, 'Map location'),
                            h('p', { className: 'admin-hint', id: 'admin-location-hint' }, 'Find the service on OpenStreetMap or Google Maps, copy the page address from the browser, and paste it here. CareBridge reads the position from it. You can also type the latitude and longitude.'),
                            h(Field, { label: 'Map link or coordinates' }, h('input', { value: editor.locationText, disabled: busy, onChange: readLocation, 'aria-describedby': 'admin-location-hint',
                                placeholder: 'https://www.openstreetmap.org/#map=18/3.0738/101.5183' })),
                            place && h('a', { className: 'admin-source admin-find-link', href: 'https://www.openstreetmap.org/search?query=' + encodeURIComponent(place + ', Malaysia'), target: '_blank', rel: 'noopener noreferrer' },
                                h(Icon, { name: 'map', size: 14 }), 'Find this address on OpenStreetMap', h('span', { className: 'visually-hidden' }, ' (opens in a new tab)'), ' \u2197'),
                            h('div', { className: 'admin-location-grid' },
                                h(Field, { label: 'Latitude' }, h('input', { type: 'number', step: 'any', min: -90, max: 90, value: values.latitude, disabled: busy, onChange: set('latitude'), placeholder: 'e.g. 3.0738' })),
                                h(Field, { label: 'Longitude' }, h('input', { type: 'number', step: 'any', min: -180, max: 180, value: values.longitude, disabled: busy, onChange: set('longitude'), placeholder: 'e.g. 101.5183' }))),
                            h('p', { className: 'admin-hint', role: 'status' },
                                !located ? 'No location yet. The service is still listed, but without a dot on the map.'
                                    : locationOk ? 'Shown as a dot on the caregiver map.'
                                        : h('span', { className: 'admin-missing' }, 'This point is outside Malaysia. Check that latitude and longitude are not swapped.')),
                            located && h('button', { type: 'button', className: 'btn btn-outline small', disabled: busy,
                                onClick: () => this.setState({ serviceEditor: { ...editor, locationText: '', values: { ...values, latitude: '', longitude: '' } } }) }, h(Icon, { name: 'close', size: 14 }), 'Clear location')),
                        h('div', { className: 'admin-field-wide' }, h(Field, { label: 'Source you checked' },
                            h('input', { maxLength: 255, value: values.source, disabled: busy, onChange: set('source'), 'aria-describedby': 'admin-service-source-hint', placeholder: 'https://\u2026 or the directory\u2019s name' })),
                            h('p', { id: 'admin-service-source-hint', className: 'admin-hint' }, 'A link to the provider\u2019s page or the public directory you checked (such as ADFM or OpenStreetMap). A listing needs one before it can be verified.')),
                        h('div', { className: 'admin-field-wide' }, h(Field, { label: 'Description' },
                            h('textarea', { rows: 5, value: values.description, disabled: busy, onChange: set('description'), placeholder: 'What the service offers, in plain words' })))),
                    h('div', { className: 'admin-form-actions' },
                        h('button', { type: 'submit', className: 'btn btn-primary', disabled: busy || (Boolean(service) && !dirty) }, busy ? 'Saving\u2026' : editor.id ? 'Save changes' : 'Add listing'),
                        h('button', { type: 'button', className: 'btn btn-outline', disabled: busy, onClick: () => this.closeServiceEditor() }, editor.id ? 'Back to the list' : 'Cancel'))),
                h('aside', { className: 'admin-editor-side' },
                    h('section', { className: 'panel admin-panel admin-preview-card', 'aria-label': 'Caregiver preview' },
                        h('p', { className: 'admin-eyebrow' }, 'What caregivers see'),
                        h('p', { className: 'admin-preview-topic' }, [values.type, values.city.trim() || 'City', values.stage].filter(Boolean).join(' \u00B7 ')),
                        h('h2', null, values.name.trim() || 'Service name'),
                        h('p', null, values.description.trim() || h('span', { className: 'admin-meta' }, 'The description appears here as you type.')),
                        h('p', { className: 'admin-preview-source' }, h(AdminBadge, { tone: statusTone }, statusLabel),
                            service && !service.demo && !service.verified ? ' Hidden from caregivers until verified.' : '')),
                    embed && h('section', { className: 'panel admin-panel admin-map-card', 'aria-label': 'Location on the map' },
                        h('h2', { className: 'admin-side-title' }, 'On the map'),
                        h('iframe', { title: 'Map of the location you entered', src: embed, loading: 'lazy', referrerPolicy: 'no-referrer' }),
                        h('a', { className: 'admin-source', href: 'https://www.openstreetmap.org/?mlat=' + latitude + '&mlon=' + longitude + '#map=17/' + latitude + '/' + longitude,
                            target: '_blank', rel: 'noopener noreferrer' }, 'Open in OpenStreetMap', h('span', { className: 'visually-hidden' }, ' (opens in a new tab)'), ' \u2197')),
                    service && !service.demo && h('section', { className: 'panel admin-panel', 'aria-label': 'Verification' },
                        h('h2', { className: 'admin-side-title' }, 'Verification'),
                        h('p', null, h(AdminBadge, { tone: statusTone }, statusLabel)),
                        service.verified
                            ? h('p', { className: 'admin-hint' }, service.verified_by
                                ? fillIn('Verified by {name} on {date}. Caregivers see \u201CChecked by CareBridge\u201D with the date.', { name: service.verified_by, date: adminDay(service.verified_on) })
                                : fillIn('Verified in the prototype data on {date}, not by an administrator here. Caregivers see \u201CChecked by CareBridge\u201D with the date.', { date: adminDay(service.verified_on) }))
                            : h('p', { className: 'admin-hint' }, 'Caregivers cannot see this listing yet. Check its name, address and phone against the source, then verify it.'),
                        !service.verified && !service.source && h('p', { className: 'admin-missing' }, 'Add the source you checked and save before verifying.'),
                        !service.verified && service.source && dirty && h('p', { className: 'admin-missing' }, 'Save your changes before verifying.'),
                        h('button', { type: 'button', className: 'btn ' + (service.verified ? 'btn-outline' : 'btn-primary') + ' small',
                            disabled: busy || (!service.verified && (!service.source || dirty)), onClick: () => this.setVerified(service, !service.verified) },
                            h(Icon, { name: service.verified ? 'close' : 'check', size: 14 }), service.verified ? 'Remove verification' : 'Verify listing')),
                    service && h('section', { className: 'panel admin-panel admin-danger-zone', 'aria-label': 'Remove listing' },
                        h('h2', { className: 'admin-side-title' }, 'Remove this listing'),
                        h('p', { className: 'admin-hint' }, 'It disappears from the directory, the map and the care navigator.'),
                        h('button', { type: 'button', className: 'btn btn-outline small danger', disabled: busy, onClick: () => this.removeService(service) }, h(Icon, { name: 'trash', size: 14 }), 'Remove listing')))));
    }

    // ---- Security -------------------------------------------------------
    async loadSecurity() {
        this.setState({ securityStatus: this.state.security ? 'ready' : 'loading' });
        try {
            const [security, alerts] = await Promise.all([api('/admin/security-audit?limit=300'), api('/admin/security-alerts')]);
            this.setState({ security, alerts, securityStatus: 'ready' });
        }
        catch (error) {
            this.setState({ securityStatus: 'error' });
        }
    }

    async setAlert(alert, status) {
        const labels = { acknowledged: 'Alert marked as seen.', resolved: 'Alert resolved.', open: 'Alert reopened.' };
        if (await this.run(() => api('/admin/security-alerts/' + alert.id, 'PATCH', { status }), labels[status])) {
            await this.loadSecurity();
            this.app.refreshPrivate();
        }
    }

    renderWho(actor) {
        return h('span', { className: 'admin-who' },
            h('span', { className: 'admin-who-avatar ' + actor.kind, 'aria-hidden': 'true' }, actor.kind === 'system' ? h(Icon, { name: 'settings', size: 13 }) : (actor.name || '?').charAt(0).toUpperCase()),
            h('span', { className: 'admin-who-text' },
                h('strong', null, actor.name, actor.kind === 'admin' ? h('span', { className: 'admin-tag small' }, 'Admin') : null),
                h('small', null, actor.detail)));
    }

    renderActivityTable(events) {
        return h('div', { className: 'admin-table-wrap' }, h('table', { className: 'admin-table admin-audit-table' },
            h('caption', { className: 'visually-hidden' }, 'Activity log'),
            h('thead', null, h('tr', null,
                h('th', { scope: 'col' }, 'When'),
                h('th', { scope: 'col' }, 'Who'),
                h('th', { scope: 'col' }, 'What happened'),
                h('th', { scope: 'col' }, 'Result'))),
            h('tbody', null, events.map(e => {
                const [outcome, tone] = OUTCOME_LABELS[e.outcome] || [e.outcome, 'muted'];
                const target = auditTarget(e);
                return h('tr', { key: e.id },
                    h('td', { 'data-label': window.carebridgeTranslate('When'), className: 'admin-when' }, h('time', { dateTime: e.created_at + 'Z' }, adminTime(e.created_at)), h('small', null, adminAgo(e.created_at))),
                    h('td', { 'data-label': window.carebridgeTranslate('Who') }, this.renderWho(e.actor)),
                    h('td', { 'data-label': window.carebridgeTranslate('What happened') }, h('span', null, auditLabel(e)), target && h('small', { className: 'admin-target' }, target)),
                    h('td', { 'data-label': window.carebridgeTranslate('Result') }, h(AdminBadge, { tone }, outcome)));
            }))));
    }

    renderSecurityPage() {
        const { security, securityStatus, alerts, alertFilter, auditFilter, auditQuery, auditLimit, busy } = this.state;
        if (securityStatus === 'loading' && !security) return h('p', { className: 'admin-empty', role: 'status' }, 'Loading security information\u2026');
        if (securityStatus === 'error' && !security) return h('p', { className: 'admin-empty' }, 'Security information could not load. ', h('button', { type: 'button', className: 'admin-link', onClick: () => this.loadSecurity() }, 'Try again'));
        if (!security) return null;
        const chain = security.audit_chain || {};
        const events = security.system_events || [];
        const aiBlocks = (security.prompt_injections_blocked || 0) + (security.unsafe_medication_outputs_blocked || 0);
        const alertCounts = { open: 0, acknowledged: 0, resolved: 0 };
        alerts.forEach(a => { alertCounts[a.status] = (alertCounts[a.status] || 0) + 1; });
        const shownAlerts = alerts.filter(a => a.status === alertFilter);
        const term = auditQuery.trim().toLowerCase();
        const filtered = events.filter(e => (auditFilter === 'all' || auditCategory(e) === auditFilter)
            && (!term || (auditLabel(e) + ' ' + auditTarget(e) + ' ' + e.actor.name + ' ' + e.actor.detail).toLowerCase().includes(term)));
        const card = (key, icon, tone, value, label, detail, onClick, alert) => h('li', { key },
            h('button', { type: 'button', className: 'home-stat ' + tone + (alert ? ' has-alert' : ''), onClick },
                h('span', { className: 'home-stat-icon', 'aria-hidden': 'true' }, h(Icon, { name: icon, size: 20 })),
                h('span', { className: 'home-stat-body' },
                    h('span', { className: 'home-stat-value' }, value),
                    h('span', { className: 'home-stat-label' }, label),
                    h('span', { className: 'home-stat-detail' }, detail)),
                h('span', { className: 'home-stat-go', 'aria-hidden': 'true' }, h(Icon, { name: 'chevron', size: 18 }))));
        const showActivity = (filter) => { this.setState({ auditFilter: filter, auditLimit: ADMIN_EVENTS_PER_PAGE }); const el = document.getElementById('admin-activity'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
        const showAlerts = () => { this.setState({ alertFilter: 'open' }); const el = document.getElementById('admin-alerts'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
        return h('div', { className: 'admin-security' },
            h('ul', { className: 'home-stats admin-stats' },
                card('chain', 'shield', chain.valid ? 'green' : 'rose', chain.valid ? 'Intact' : 'Changed', 'Audit trail',
                    chain.valid ? (chain.checked_entries || 0) + ' entries checked, none changed' : (chain.tampered_ids || []).length + ' entries changed outside the app', () => showActivity('all'), !chain.valid),
                card('alerts', 'bell', 'amber', alertCounts.open, 'Open alerts', alertCounts.open ? 'Need a look' : 'Nothing needs a look', showAlerts, alertCounts.open > 0),
                card('signin', 'users', 'blue', security.failed_logins_recorded || 0, 'Failed sign-ins', (security.rate_limited_events || 0) + ' blocked after repeated tries', () => showActivity('signin')),
                card('ai', 'sparkles', 'rose', aiBlocks, 'Assistant safety blocks', (security.prompt_injections_blocked || 0) + ' rule overrides, ' + (security.unsafe_medication_outputs_blocked || 0) + ' medication answers', () => showActivity('ai'))),
            h('section', { id: 'admin-alerts', className: 'panel admin-panel', 'aria-labelledby': 'admin-alerts-title' },
                h('div', { className: 'admin-panel-head' },
                    h('div', null, h('h2', { id: 'admin-alerts-title' }, 'Security alerts'),
                        h('p', { className: 'admin-hint' }, 'Raised automatically when something looks wrong, such as many failed sign-ins or a changed record. Some need a PDPA breach review within 72 hours.')),
                    h('button', { type: 'button', className: 'btn btn-outline small', disabled: securityStatus === 'loading', onClick: () => this.loadSecurity() }, 'Refresh')),
                h('div', { className: 'guide-topics', role: 'group', 'aria-label': 'Show alerts' }, [['open', 'Open'], ['acknowledged', 'Seen'], ['resolved', 'Resolved']].map(([key, label]) =>
                    h('button', { key, type: 'button', className: 'guide-topic' + (alertFilter === key ? ' active' : ''), 'aria-pressed': alertFilter === key, onClick: () => this.setState({ alertFilter: key }) },
                        label, h('span', { className: 'admin-chip-count' }, alertCounts[key] || 0)))),
                shownAlerts.length ? h('ul', { className: 'admin-alerts' }, shownAlerts.map(a => {
                    const [severity, tone] = SEVERITY_LABELS[a.severity] || [a.severity, 'muted'];
                    return h('li', { key: a.id, className: 'admin-alert' },
                        h('div', { className: 'admin-alert-main' },
                            h('div', { className: 'admin-badges' }, h(AdminBadge, { tone }, severity), a.pdpa_12b_review_required && h(AdminBadge, { tone: 'danger' }, 'PDPA breach review')),
                            h('strong', null, ALERT_TYPES[a.alert_type] || a.summary),
                            ALERT_TYPES[a.alert_type] && h('p', { className: 'admin-meta' }, a.summary),
                            h('p', { className: 'admin-meta' }, 'First seen ', adminTime(a.created_at), ' \u00B7 last seen ', adminTime(a.updated_at), ' \u00B7 ', a.occurrences === 1 ? 'once' : a.occurrences + ' times')),
                        h('div', { className: 'admin-row-actions' },
                            a.status === 'open' && h('button', { type: 'button', className: 'btn btn-outline small', disabled: busy, onClick: () => this.setAlert(a, 'acknowledged') }, 'Mark as seen'),
                            a.status !== 'resolved' && h('button', { type: 'button', className: 'btn btn-primary small', disabled: busy, onClick: () => this.setAlert(a, 'resolved') }, 'Resolve'),
                            a.status === 'resolved' && h('button', { type: 'button', className: 'btn btn-outline small', disabled: busy, onClick: () => this.setAlert(a, 'open') }, 'Reopen')));
                })) : h('p', { className: 'admin-empty' }, alertFilter === 'open' ? 'No open alerts. Nothing needs your attention.' : 'No alerts here.')),
            h('section', { id: 'admin-activity', className: 'panel admin-panel', 'aria-labelledby': 'admin-activity-title' },
                h('div', { className: 'admin-panel-head' },
                    h('div', null, h('h2', { id: 'admin-activity-title' }, 'Activity log'),
                        h('p', { className: 'admin-hint' }, 'Who did what, and when. Times are in your time zone. Caregiver accounts are shown by number and a shortened email; family care records are never listed here.'))),
                h('div', { className: 'guide-toolbar' },
                    h('div', { className: 'guide-topics', role: 'group', 'aria-label': 'Show activity' }, AUDIT_FILTERS.map(([key, label]) =>
                        h('button', { key, type: 'button', className: 'guide-topic' + (auditFilter === key ? ' active' : ''), 'aria-pressed': auditFilter === key,
                            onClick: () => this.setState({ auditFilter: key, auditLimit: ADMIN_EVENTS_PER_PAGE }) },
                            label, h('span', { className: 'admin-chip-count' }, key === 'all' ? events.length : events.filter(e => auditCategory(e) === key).length)))),
                    h('label', { className: 'guide-search' }, h(Icon, { name: 'search', size: 17 }),
                        h('input', { type: 'search', 'aria-label': 'Search the activity log', placeholder: 'Search by person, action or item', value: auditQuery,
                            onChange: (e) => this.setState({ auditQuery: e.target.value, auditLimit: ADMIN_EVENTS_PER_PAGE }) }))),
                filtered.length ? this.renderActivityTable(filtered.slice(0, auditLimit)) : h('p', { className: 'admin-empty' }, 'No activity matches.'),
                filtered.length > auditLimit && h('div', { className: 'admin-more' },
                    h('span', { className: 'admin-meta', role: 'status' }, 'Showing ' + auditLimit + ' of ' + filtered.length),
                    h('button', { type: 'button', className: 'btn btn-outline small', onClick: () => this.setState({ auditLimit: auditLimit + ADMIN_EVENTS_PER_PAGE }) }, 'Show ' + ADMIN_EVENTS_PER_PAGE + ' more'))),
            h('details', { className: 'admin-help' },
                h('summary', null, 'How the site is protected'),
                h('ul', null,
                    h('li', null, 'Passwords are stored as scrypt hashes and checked against common weak passwords.'),
                    h('li', null, 'Anyone can turn on two-step sign-in with an authenticator app.'),
                    h('li', null, 'Care records are encrypted with AES-256-GCM before they are saved.'),
                    h('li', null, 'The assistant refuses attempts to override its rules and holds back medication doses.'),
                    h('li', null, 'Names, MyKad numbers, phone numbers, emails and addresses are removed before text is sent to an outside AI service.'),
                    h('li', null, 'Every entry in this log is chained to the one before with SHA-256, so a changed entry shows as \u201CChanged\u201D above.'),
                    h('li', null, 'Administrators cannot open families\u2019 care circles, care logs or chats.'))));
    }

    // ---- Administrators -------------------------------------------------
    async loadAdmins() {
        this.setState({ adminsStatus: this.state.admins.length ? 'ready' : 'loading' });
        try { this.setState({ admins: await api('/admin/administrators'), adminsStatus: 'ready' }); }
        catch (error) { this.setState({ adminsStatus: 'error' }); }
    }

    async createAdmin(event) {
        event.preventDefault();
        const { adminForm } = this.state;
        const created = await this.run(() => api('/admin/administrators', 'POST', adminForm), 'Administrator account created for ' + adminForm.email.trim() + '.');
        if (!created) return;
        this.setState({ adminForm: { name: '', email: '', password: '' }, showPassword: false, admins: [...this.state.admins, created] });
    }

    renderAdminsPage() {
        const { admins, adminsStatus, adminForm, showPassword, busy } = this.state;
        const set = (key) => (e) => this.setState({ adminForm: { ...adminForm, [key]: e.target.value } });
        return h('div', { className: 'admin-two-col' },
            h('section', { className: 'panel admin-panel', 'aria-labelledby': 'admin-list-title' },
                h('div', { className: 'admin-panel-head' }, h('h2', { id: 'admin-list-title' }, 'Administrators ', h('span', { className: 'admin-chip-count' }, admins.length))),
                adminsStatus === 'loading' ? h('p', { className: 'admin-empty', role: 'status' }, 'Loading administrators\u2026')
                    : adminsStatus === 'error' ? h('p', { className: 'admin-empty' }, 'The list could not load. ', h('button', { type: 'button', className: 'admin-link', onClick: () => this.loadAdmins() }, 'Try again'))
                        : h('ul', { className: 'admin-people' }, admins.map(a => h('li', { key: a.id },
                            this.renderWho({ kind: 'admin', name: a.name, detail: a.email }),
                            a.is_you && h(AdminBadge, { tone: 'info' }, 'You'))))),
            h('form', { className: 'panel admin-panel', onSubmit: (e) => this.createAdmin(e), 'aria-labelledby': 'admin-new-title' },
                h('div', { className: 'admin-panel-head' }, h('h2', { id: 'admin-new-title' }, 'Add an administrator')),
                h('p', { className: 'admin-hint' }, 'The new account can do everything you can here: manage guides, listings and questions, see the security log and add administrators. Like you, it cannot open families\u2019 care circles.'),
                h('div', { className: 'admin-form-grid single' },
                    h(Field, { label: 'Full name' }, h('input', { required: true, minLength: 2, maxLength: 100, autoComplete: 'off', value: adminForm.name, disabled: busy, onChange: set('name') })),
                    h('div', null, h(Field, { label: 'Email' }, h('input', { type: 'email', required: true, maxLength: 200, autoComplete: 'off', value: adminForm.email, disabled: busy, onChange: set('email'), 'aria-describedby': 'admin-email-hint' })),
                        h('p', { id: 'admin-email-hint', className: 'admin-hint' }, 'Use an email that does not already have a caregiver account.')),
                    h('div', null, h(Field, { label: 'First password' },
                        h('span', { className: 'admin-password' },
                            h('input', { type: showPassword ? 'text' : 'password', required: true, minLength: 10, maxLength: 200, autoComplete: 'new-password', value: adminForm.password, disabled: busy, onChange: set('password'), 'aria-describedby': 'admin-password-hint' }),
                            h('button', { type: 'button', className: 'admin-link', 'aria-pressed': showPassword, onClick: () => this.setState({ showPassword: !showPassword }) }, showPassword ? 'Hide' : 'Show'))),
                        h('p', { id: 'admin-password-hint', className: 'admin-hint' }, 'At least 10 characters, not a common password. Give it to the new administrator privately; they can change it with \u201CForgot password\u201D.'))),
                h('div', { className: 'admin-form-actions' },
                    h('button', { type: 'submit', className: 'btn btn-primary', disabled: busy }, h(Icon, { name: 'plus', size: 15 }), busy ? 'Creating\u2026' : 'Create administrator'))));
    }

    // ---- Overview -------------------------------------------------------
    renderOverview() {
        const { knowledge, adminOverview } = this.app.state;
        const { questions, security, services } = this.state;
        const counts = this.questionCounts();
        const toReview = questions.filter(q => q.status === 'review');
        const repeated = toReview.filter(q => q.times_asked > 1).length;
        const unchecked = knowledge.filter(g => !g.demo && !g.reviewed);
        const pendingServices = services.filter(r => !r.demo && !r.verified);
        const verifiedSelangor = services.filter(r => r.verified && r.state === 'Selangor').length;
        const openAlerts = adminOverview ? adminOverview.open_security_alerts : 0;
        const recent = ((security && security.system_events) || []).filter(e => auditCategory(e) === 'admin').slice(0, 6);
        const card = (key, icon, tone, value, label, detail, section, alert) => h('li', { key },
            h('button', { type: 'button', className: 'home-stat ' + tone + (alert ? ' has-alert' : ''), onClick: () => this.go(section) },
                h('span', { className: 'home-stat-icon', 'aria-hidden': 'true' }, h(Icon, { name: icon, size: 20 })),
                h('span', { className: 'home-stat-body' },
                    h('span', { className: 'home-stat-value' }, value),
                    h('span', { className: 'home-stat-label' }, label),
                    h('span', { className: 'home-stat-detail' }, detail)),
                h('span', { className: 'home-stat-go', 'aria-hidden': 'true' }, h(Icon, { name: 'chevron', size: 18 }))));
        return h('div', { className: 'admin-overview' },
            h('ul', { className: 'home-stats admin-stats' },
                card('q', 'chat', 'amber', counts.review || 0, 'Questions to review', repeated ? repeated + ' asked more than once' : 'From the care assistant', 'questions', (counts.review || 0) > 0),
                card('g', 'book', 'green', knowledge.length, 'Care guides', unchecked.length ? unchecked.length + ' new guides not yet checked' : 'Nothing waiting for a check', 'guides', unchecked.length > 0),
                card('s', 'building', 'blue', services.length, 'Service listings', pendingServices.length ? pendingServices.length + ' waiting for verification' : verifiedSelangor + ' verified in Selangor', 'services', pendingServices.length > 0),
                card('a', 'shield', 'rose', openAlerts, 'Open security alerts', openAlerts ? 'Need a look' : 'All clear', 'security', openAlerts > 0)),
            h('div', { className: 'home-layout' },
                h('section', { className: 'home-card', 'aria-labelledby': 'admin-top-questions' },
                    h('div', { className: 'home-card-head' },
                        h('h2', { id: 'admin-top-questions' }, 'Most asked, still to review'),
                        h('button', { type: 'button', className: 'text-link', onClick: () => this.go('questions', { questionFilter: 'review' }) }, 'All questions', h(Icon, { name: 'arrow', size: 14 }))),
                    toReview.length ? h('ul', { className: 'home-list admin-top-list' }, toReview.slice(0, 5).map(q => h('li', { key: q.id },
                        h('div', { className: 'admin-top-question' },
                            h('div', null,
                                h('p', { className: 'admin-question-text' }, redactedText(q.redacted_question)),
                                h('p', { className: 'admin-meta' }, (q.times_asked === 1 ? 'Asked once' : 'Asked ' + q.times_asked + ' times') + ' \u00B7 last ' + adminDay(q.last_asked))),
                            h('button', { type: 'button', className: 'btn btn-outline small', onClick: () => this.writeGuideFor(q) }, 'Write a guide')))))
                        : h('p', { className: 'admin-empty' }, 'Nothing to review. No one has sent a question the guides could not answer.')),
                h('section', { className: 'home-card', 'aria-labelledby': 'admin-recent' },
                    h('div', { className: 'home-card-head' },
                        h('h2', { id: 'admin-recent' }, 'Recent admin changes'),
                        h('button', { type: 'button', className: 'text-link', onClick: () => this.go('security', { auditFilter: 'admin' }) }, 'Activity log', h(Icon, { name: 'arrow', size: 14 }))),
                    recent.length ? h('ul', { className: 'home-list admin-recent-list' }, recent.map(e => h('li', { key: e.id },
                        h('p', null, h('strong', null, e.actor.name), ' ', auditLabel(e).charAt(0).toLowerCase() + auditLabel(e).slice(1), auditTarget(e) ? ' ' + auditTarget(e) : ''),
                        h('p', { className: 'admin-meta' }, h('time', { dateTime: e.created_at + 'Z', title: adminTime(e.created_at) }, adminAgo(e.created_at))))))
                        : h('p', { className: 'admin-empty' }, 'No admin changes recorded yet.'))));
    }

    renderSection(section) {
        const app = this.app;
        if (section === 'questions') return this.renderQuestionsPage();
        if (section === 'guides') return this.renderGuidesPage();
        if (section.startsWith('guides/')) return this.renderEditorPage();
        if (section === 'services') return this.renderServicesPage();
        if (section.startsWith('services/')) return this.renderServiceEditorPage();
        if (section === 'security') return this.renderSecurityPage();
        if (section === 'admins') return this.renderAdminsPage();
        return this.renderOverview();
    }

    renderTopbar() {
        const app = this.app;
        const { view, language, user } = app.state;
        const name = cleanDisplayLabel(user.name);
        return h('header', { className: 'editorial-header admin-topbar' },
            h('div', { className: 'admin-topbar-inner' },
                // Where the sidebar does not fit. Labelled "Menu" as on the caregiver site.
                h('button', { id: 'admin-nav-toggle', type: 'button', className: 'edition-menu-btn', 'aria-haspopup': 'dialog',
                    'aria-expanded': this.state.navOpen ? 'true' : 'false', 'aria-controls': 'admin-nav-panel',
                    onClick: () => this.setState({ navOpen: true }) },
                    h(Icon, { name: 'menu', size: 20 }), h('span', null, 'Menu')),
                h('button', { className: 'edition-brand', type: 'button', onClick: () => this.go('overview'), 'aria-label': 'Admin console home' },
                    h('span', { className: 'edition-brand-badge' }, h(BrandLogo, { size: 30 })),
                    h('span', { className: 'edition-brand-text' }, 'CareBridge'),
                    h('span', { className: 'admin-tag' }, 'Admin')),
                h('div', { className: 'edition-account admin-topbar-tools' },
                    h(AdminPreviewSwitch, { on: false, onChange: () => this.startPreview() }),
                    h('button', { type: 'button', className: 'edition-theme-btn', title: 'Toggle dark mode', 'aria-label': 'Toggle dark mode', onClick: () => window.carebridgeTheme.toggle() }, h(Icon, { name: 'moon', size: 16 })),
                    h('label', { className: 'edition-language' },
                        h('select', { 'aria-label': 'Language / Bahasa / 语言', value: language, onChange: (event) => {
                            const value = event.target.value;
                            localStorage.setItem('carebridge_language', value);
                            document.documentElement.lang = value === 'zh' ? 'zh-Hans' : value;
                            app.setState({ language: value });
                        } }, h('option', { value: 'en' }, 'English'), h('option', { value: 'ms' }, 'Bahasa Melayu'), h('option', { value: 'zh' }, '中文'))),
                    h('div', { className: 'edition-user' },
                        h('button', { type: 'button', className: 'edition-user-link', title: 'Sign-in security', 'aria-label': 'Sign-in security: ' + name,
                            'aria-current': view === 'privacy' ? 'page' : undefined, onClick: () => this.openPrivacy() },
                            h('span', { className: 'edition-avatar', 'aria-hidden': 'true' }, name.charAt(0).toUpperCase()),
                            h('span', { className: 'edition-user-name' }, name)),
                        h('button', { type: 'button', className: 'edition-account-action edition-logout-btn', title: 'Sign out', 'aria-label': 'Sign out', onClick: () => app.requestSignOut() },
                            h(Icon, { name: 'logout', size: 16 }))))));
    }

    // The pages, for the sidebar and the side panel: [key, icon, label, count, what the count is].
    navGroups() {
        const toReview = this.questionCounts().review || 0;
        const toVerify = this.state.services.filter(s => !s.demo && !s.verified).length;
        return {
            manage: [
                ['overview', 'grid', 'Overview'],
                ['questions', 'chat', 'Questions', toReview],
                ['guides', 'book', 'Care guides'],
                ['services', 'building', 'Services', toVerify, 'waiting for verification'],
                ['security', 'shield', 'Security'],
            ],
            settings: [['admins', 'users', 'Administrators'], ['privacy', 'settings', 'Sign-in security']],
        };
    }

    navItem(section, className, iconSize) {
        const { view } = this.app.state;
        const isCurrent = (key) => key === 'privacy' ? view === 'privacy'
            : ['guides', 'services'].includes(key) ? section === key || (section || '').startsWith(key + '/') : section === key;
        return ([key, icon, label, count, countLabel]) => h('li', { key },
            h('button', { type: 'button', className, 'aria-current': isCurrent(key) ? 'page' : undefined,
                onClick: () => key === 'privacy' ? this.openPrivacy() : this.go(key) },
                h(Icon, { name: icon, size: iconSize }), h('span', null, label),
                count ? h('span', { className: 'admin-nav-count', 'aria-label': ', ' + count + ' ' + (countLabel || 'to review') }, count) : null));
    }

    renderSidebar(section) {
        const groups = this.navGroups();
        const item = this.navItem(section, 'admin-nav-item', 18);
        return h('nav', { id: 'admin-sidebar', className: 'admin-sidebar', 'aria-label': 'Admin navigation' },
            h('p', { className: 'admin-nav-label' }, 'Manage'),
            h('ul', null, groups.manage.map(item)),
            h('p', { className: 'admin-nav-label' }, 'Settings'),
            h('ul', null, groups.settings.map(item)),
            h('button', { type: 'button', className: 'admin-nav-item admin-nav-preview', onClick: () => this.startPreview() },
                h(Icon, { name: 'eye', size: 18 }), h('span', null, 'Preview caregiver site')),
            h('p', { className: 'admin-boundary' }, h(Icon, { name: 'shield', size: 14 }),
                h('span', null, 'Administrators cannot view, join or change families\u2019 care circles, care logs or chats.')));
    }

    // The sidebar as a side panel, where the sidebar does not fit (tablets and phones). It has the
    // same pages, plus who is signed in, language and dark mode, and signing out, which the top
    // bar has no room for there.
    renderNavPanel(section) {
        const app = this.app;
        const groups = this.navGroups();
        const item = this.navItem(section, 'mnav-item', 20);
        const name = cleanDisplayLabel(app.state.user.name);
        const close = () => this.setState({ navOpen: false });
        return h(SidePanel, { open: this.state.navOpen, onClose: close, id: 'admin-nav-panel', toggleId: 'admin-nav-toggle', query: ADMIN_NAV_QUERY,
            className: 'admin-mnav', label: 'Admin menu', brand: h(PanelBrand, { tag: 'Admin' }),
            foot: h('button', { type: 'button', className: 'mnav-item mnav-exit', onClick: () => app.requestSignOut() },
                h(Icon, { name: 'logout', size: 20 }), h('span', null, 'Sign out')) },
            h(PanelAccount, { name, detail: 'Administrator', current: app.state.view === 'privacy', onClick: () => this.openPrivacy() }),
            h('nav', { 'aria-label': 'Admin navigation' },
                h('h2', { className: 'mnav-label', id: 'admin-mnav-manage' }, 'Manage'),
                h('ul', { className: 'mnav-list', 'aria-labelledby': 'admin-mnav-manage' }, groups.manage.map(item)),
                h('h2', { className: 'mnav-label', id: 'admin-mnav-settings' }, 'Settings'),
                h('ul', { className: 'mnav-list', 'aria-labelledby': 'admin-mnav-settings' }, groups.settings.map(item))),
            h(PanelSettings, { app }),
            h('button', { type: 'button', className: 'mnav-item mnav-preview', onClick: () => this.startPreview() },
                h(Icon, { name: 'eye', size: 20 }), h('span', null, 'Preview caregiver site')),
            h('p', { className: 'admin-boundary' }, h(Icon, { name: 'shield', size: 14 }),
                h('span', null, 'Administrators cannot view, join or change families\u2019 care circles, care logs or chats.')));
    }

    openPrivacy() {
        this.setState({ navOpen: false });
        this.app.changeView('privacy');
    }

    // Signs this tab in to the demo caregiver account. The admin session is set
    // aside, not signed out, and comes back when the preview is switched off.
    async startPreview(view) {
        if (this.startingPreview) return;
        this.startingPreview = true;
        const app = this.app;
        const admin = app.state.user;
        const section = this.currentSection() || 'overview';
        this.setState({ navOpen: false });
        const session = await this.run(() => api('/admin/preview-session', 'POST', {}));
        this.startingPreview = false;
        if (!session || !session.token) {
            if (!this.currentSection()) this.go('overview');
            return;
        }
        const marker = { user: admin, token: localStorage.getItem('carebridge_token'), section, previewUserId: session.user.id };
        try {
            sessionStorage.setItem(PREVIEW_TOKEN_KEY, session.token);
            sessionStorage.setItem(ADMIN_PREVIEW_KEY, JSON.stringify(marker));
        }
        catch (_e) {
            app.showToast('This browser blocked the preview. Allow site storage and try again.', 'error');
            return;
        }
        app.setState({
            adminPreview: marker, user: session.user, circles: [], activeCircleId: null, tutorialCircleId: null, profileId: '',
            chatMessages: app.loadHistory(session.user, null, ''), view: view || 'overview',
            chatOpen: false, loginOpen: false, resourceDetail: null, knowledgeArticleId: null,
        }, () => { window.scrollTo(0, 0); app.refreshPrivate(session.user); });
    }

    render() {
        const app = this.app;
        const { view } = app.state;
        const section = this.currentSection();
        const name = cleanDisplayLabel(app.state.user.name);
        const editing = section && section.startsWith('guides/');
        const editingService = section && section.startsWith('services/');
        const titles = {
            overview: ['Admin console', 'Hello, ' + name + '. Here is what needs your attention on the public site.'],
            questions: ['Unanswered questions', 'Questions the care guides could not answer, with personal details removed. Use them to decide which guides to write next.'],
            guides: ['Care guides', 'Write, upload, edit and remove the guides that readers and the assistant use.'],
            services: ['Service listings', 'Add, check and verify care services. Caregivers see a listing only after an administrator verifies it.'],
            security: ['Security and audit', 'Alerts, sign-in problems and a record of who did what.'],
            admins: ['Administrators', 'People who can manage the public site. Add another administrator here.'],
        };
        let content = null;
        if (section) {
            const [title, subtitle] = editingService
                ? [this.state.serviceEditor && this.state.serviceEditor.id ? 'Edit service listing' : 'New service listing', 'Caregivers see a listing only after an administrator checks it against a public source and verifies it.']
                : editing
                ? [this.state.editor && this.state.editor.id ? 'Edit care guide' : 'New care guide', 'Readers see the guide exactly as you write it. New and edited guides show \u201CNot yet checked by a clinician\u201D until a check is recorded.']
                : titles[section] || titles.overview;
            const actions = section === 'services' ? h('div', { className: 'admin-head-actions' },
                h('button', { type: 'button', className: 'btn btn-primary', disabled: this.state.busy, onClick: () => this.openServiceEditor(null) }, h(Icon, { name: 'plus', size: 16 }), 'New listing'))
                : section === 'guides' && h('div', { className: 'admin-head-actions' },
                h('button', { type: 'button', className: 'btn btn-outline', disabled: this.state.busy, onClick: () => this.fileInput && this.fileInput.click() }, h(Icon, { name: 'file', size: 16 }), 'Upload a file'),
                h('button', { type: 'button', className: 'btn btn-primary', disabled: this.state.busy, onClick: () => this.openEditor(null) }, h(Icon, { name: 'plus', size: 16 }), 'New guide'));
            content = h('div', { className: 'page care-workspace admin-console' },
                h('div', { className: 'page-heading' },
                    h('div', null, h('h1', { tabIndex: -1 }, title), h('p', null, subtitle)),
                    actions),
                this.renderSection(section));
        }
        else if (view === 'privacy') {
            content = typeof PrivacySecurityCenter !== 'undefined' && h(PrivacySecurityCenter, { app });
        }
        // While the side panel is open, the page behind it cannot be reached.
        const covered = this.state.navOpen;
        return h('div', { className: 'admin-shell' },
            h('input', { type: 'file', accept: '.md,.markdown,.txt,text/markdown,text/plain', hidden: true, ref: (el) => { this.fileInput = el; },
                onChange: (e) => { const file = e.target.files[0]; e.target.value = ''; this.readFile(file); } }),
            h('div', { className: 'admin-frame', inert: covered ? '' : undefined, 'aria-hidden': covered ? true : undefined },
                h('a', { className: 'skip-link admin-skip', href: '#main' }, 'Skip to content'),
                this.renderTopbar(),
                h('div', { className: 'admin-body' },
                    this.renderSidebar(section),
                    h('div', { className: 'admin-main' },
                        h('main', { className: 'edition-main', id: 'main' }, h('div', { className: 'edition-view' }, content)),
                        typeof EditorialFooter !== 'undefined' && h(EditorialFooter, { app })))),
            this.renderNavPanel(section));
    }
}

// The on/off switch for previewing the caregiver site.
function AdminPreviewSwitch({ on, onChange }) {
    return h('button', { type: 'button', role: 'switch', 'aria-checked': on ? 'true' : 'false', className: 'admin-switch' + (on ? ' on' : ''), onClick: onChange,
        title: on ? 'Switch off to go back to the admin console' : 'Sign in to the demo caregiver account and see the site as caregivers do' },
        h('span', { className: 'admin-switch-track', 'aria-hidden': 'true' }, h('span', { className: 'admin-switch-knob' })),
        h('span', { className: 'admin-switch-label' }, 'Preview'));
}

// Signs the demo account out of this tab and brings back the admin session.
async function endAdminPreview(app, section) {
    const marker = app.state.adminPreview;
    if (!marker || app.endingPreview) return;
    app.endingPreview = true;
    if (sessionStorage.getItem(PREVIEW_TOKEN_KEY)) await api('/auth/logout', 'POST', {}).catch(() => { });
    sessionStorage.removeItem(PREVIEW_TOKEN_KEY);
    sessionStorage.removeItem(ADMIN_PREVIEW_KEY);
    // A sign-out from inside the preview may have cleared the admin token.
    if (!localStorage.getItem('carebridge_token') && marker.token) localStorage.setItem('carebridge_token', marker.token);
    let admin = null;
    try { admin = await api('/auth/me'); } catch (_e) { }
    app.endingPreview = false;
    const reset = { adminPreview: null, circles: [], activeCircleId: null, tutorialCircleId: null, profileId: '', chatOpen: false, resourceDetail: null, knowledgeArticleId: null };
    if (admin && admin.role === 'admin') {
        app.setState({ ...reset, user: admin, chatMessages: app.loadHistory(admin, null, ''), view: 'admin', adminSection: section || marker.section, loginOpen: false },
            () => { window.scrollTo(0, 0); app.refreshPrivate(admin); });
    }
    else {
        localStorage.removeItem('carebridge_token');
        app.setState({ ...reset, user: null, chatMessages: app.loadHistory(null, null, ''), view: 'overview', loginOpen: true });
        app.showToast('Your admin session has ended. Please sign in again.', 'error');
    }
}

// Shown above the caregiver site while an administrator previews it.
class AdminPreviewBar extends React.Component {
    componentDidMount() { this.check(); }
    componentDidUpdate() { this.check(); }

    check() {
        const app = this.props.app;
        const { adminPreview, user, view, adminSection, authRestoring } = app.state;
        if (!adminPreview || app.endingPreview || authRestoring || !app.routeReady) return;
        // Back or Forward reached an admin page: leave the preview for it.
        if (view === 'admin') endAdminPreview(app, adminSection);
        // The demo account was signed out or deleted from inside the preview.
        else if (!user) endAdminPreview(app);
    }

    render() {
        const app = this.props.app;
        return h('div', { className: 'admin-preview-bar', role: 'region', 'aria-label': 'Caregiver site preview' },
            h('div', { className: 'admin-preview-inner' },
                h(Icon, { name: 'eye', size: 17 }),
                h('p', null, h('strong', null, 'Preview. '), h('span', null, 'You are signed in as the demo caregiver account. Its care circle, logs and tasks are made up, so try anything here.')),
                h(AdminPreviewSwitch, { on: true, onChange: () => endAdminPreview(app) })));
    }
}
