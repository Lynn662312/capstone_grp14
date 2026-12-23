"use strict";

// The platform administrator's workspace. Administrators manage public content
// (care guides, service listings) and anonymous feedback; they have no care
// circles, care logs or assistant chats, so they get their own layout instead
// of the caregiver site. Caregiver pages are not changed by anything here.

const ADMIN_SECTIONS = ['overview', 'questions', 'guides', 'services', 'security'];
// Pages a caregiver uses that an administrator never sees.
const CAREGIVER_ONLY_VIEWS = ['overview', 'agent', 'schedule', 'circles', 'logs', 'chat', 'profile'];
const QUESTION_STATUSES = [
    ['new', 'To review'],
    ['planned', 'Guide planned'],
    ['answered', 'Answered'],
    ['dismissed', 'Dismissed'],
];
const GUIDE_TOPICS = ['General', 'Communication', 'Safety', 'Sleep', 'Support', 'Planning'];
const MAX_UPLOAD_BYTES = 200 * 1024;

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
        const field = lines.length && lines[0].match(/^(topic|stage|source)\s*:\s*(.+)$/i);
        if (!field) break;
        values[field[1].toLowerCase()] = field[2].trim();
        lines.shift();
    }
    values.body = lines.join('\n').trim();
    if (!values.title) values.title = fileName.replace(/\.(md|markdown|txt)$/i, '').replace(/[-_]+/g, ' ').trim();
    return values;
}

// Shows the placeholders the anonymiser put in, so admins can see what was removed.
function redactedText(text) {
    return text.split(/(\[(?:NAME|REDACTED_[A-Z_]+)\])/g).map((part, i) => /^\[(NAME|REDACTED_[A-Z_]+)\]$/.test(part)
        ? h('span', { key: i, className: 'admin-redaction', title: 'Removed to protect privacy' }, part.slice(1, -1).replace('REDACTED_', '').replace('MY_', '').replace('_', ' ').toLowerCase())
        : part);
}

class AdminConsole extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            questions: [], questionsStatus: 'idle', questionFilter: 'new', linking: null, linkQuery: '',
            guideFilter: 'all', guideQuery: '', guideLimit: 30, editor: null, busy: false, navOpen: false,
        };
        this.fileInput = null;
    }

    componentDidMount() { this.loadQuestions(); }

    get app() { return this.props.app; }

    async loadQuestions() {
        this.setState({ questionsStatus: 'loading' });
        try {
            const questions = await api('/admin/unanswered-questions?status=all');
            this.setState({ questions, questionsStatus: 'ready' });
        }
        catch (error) {
            this.setState({ questionsStatus: 'error' });
        }
    }

    go(section, patch) {
        this.setState({ navOpen: false, ...(patch || {}) });
        this.app.setState({ view: 'admin', adminSection: section, resourceDetail: null, knowledgeArticleId: null }, () => {
            const heading = document.querySelector('.admin-main h1');
            if (heading) heading.focus({ preventScroll: true });
            window.scrollTo(0, 0);
        });
    }

    preview(view) {
        this.setState({ navOpen: false });
        this.app.changeView(view);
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
    async setQuestion(question, body, message) {
        const updated = await this.run(() => api('/admin/unanswered-questions/' + question.id, 'PATCH', body), message);
        if (updated) {
            this.setState({ questions: this.state.questions.map(q => q.id === question.id ? updated : q), linking: null, linkQuery: '' });
            this.app.refreshPrivate();
        }
    }

    writeGuideFor(question) {
        this.go('guides', {
            editor: { id: null, questionId: question.id, library: false, origin: 'question',
                values: { title: question.redacted_question.slice(0, 170), topic: 'General', stage: 'All stages', source: '', body: '' } },
        });
    }

    renderQuestions(compact) {
        const { questions, questionsStatus, questionFilter, linking, linkQuery, busy } = this.state;
        const guides = this.app.state.knowledge;
        const counts = Object.fromEntries(QUESTION_STATUSES.map(([key]) => [key, questions.filter(q => q.status === key).length]));
        const shown = compact ? questions.filter(q => q.status === 'new').slice(0, 5) : questions.filter(q => q.status === questionFilter);
        const guideTitle = (id) => (guides.find(g => g.id === id) || {}).title;
        const matches = linkQuery.trim().length > 1
            ? guides.filter(g => g.title.toLowerCase().includes(linkQuery.trim().toLowerCase())).slice(0, 6) : [];
        const row = (q) => h('li', { key: q.id, className: 'admin-question' },
            h('div', { className: 'admin-question-main' },
                h('p', { className: 'admin-question-text' }, redactedText(q.redacted_question)),
                h('p', { className: 'admin-meta' },
                    h('strong', null, q.times_asked === 1 ? 'Asked once' : 'Asked ' + q.times_asked + ' times'),
                    ' \u00B7 last ', q.last_asked, ' \u00B7 ', q.language.toUpperCase(), ' \u00B7 ', q.reason,
                    q.pii_redacted ? ' \u00B7 personal details removed' : ''),
                q.knowledge_id && h('p', { className: 'admin-meta' }, 'Answered by: ',
                    h('button', { type: 'button', className: 'admin-link', onClick: () => this.app.goToGuide(q.knowledge_id) }, guideTitle(q.knowledge_id) || 'Guide #' + q.knowledge_id)),
                linking === q.id && h('div', { className: 'admin-link-picker' },
                    h(Field, { label: 'Find the care guide that answers this' },
                        h('input', { type: 'search', autoFocus: true, value: linkQuery, placeholder: 'Type part of a guide title',
                            onChange: (e) => this.setState({ linkQuery: e.target.value }) })),
                    linkQuery.trim().length > 1 && (matches.length
                        ? h('ul', { className: 'admin-link-results' }, matches.map(g => h('li', { key: g.id },
                            h('button', { type: 'button', disabled: busy, onClick: () => this.setQuestion(q, { status: 'answered', knowledge_id: g.id }, 'Question linked to \u201C' + g.title + '\u201D.') },
                                h('strong', null, g.title), h('small', null, g.topic + ' \u00B7 ' + g.stage)))))
                        : h('p', { className: 'admin-meta' }, 'No guide title matches. Write a new guide instead.')),
                    h('button', { type: 'button', className: 'btn btn-outline micro', onClick: () => this.setState({ linking: null, linkQuery: '' }) }, 'Cancel'))),
            h('div', { className: 'admin-question-actions' },
                (q.status === 'new' || q.status === 'planned') && [
                    h('button', { key: 'write', type: 'button', className: 'btn btn-primary micro', disabled: busy, onClick: () => this.writeGuideFor(q) }, 'Write a guide'),
                    h('button', { key: 'link', type: 'button', className: 'btn btn-outline micro', disabled: busy, onClick: () => this.setState({ linking: q.id, linkQuery: '' }) }, 'Link a guide'),
                    !compact && q.status === 'new' && h('button', { key: 'plan', type: 'button', className: 'btn btn-outline micro', disabled: busy, onClick: () => this.setQuestion(q, { status: 'planned' }, 'Marked as guide planned.') }, 'Plan a guide'),
                    !compact && h('button', { key: 'dismiss', type: 'button', className: 'btn btn-outline micro', disabled: busy, onClick: () => this.setQuestion(q, { status: 'dismissed' }, 'Question dismissed.') }, 'Dismiss'),
                ],
                (q.status === 'answered' || q.status === 'dismissed') && h('button', { type: 'button', className: 'btn btn-outline micro', disabled: busy,
                    onClick: () => this.setQuestion(q, { status: 'new' }, 'Question reopened.') }, 'Reopen')));
        const list = questionsStatus === 'loading' && !questions.length ? h('p', { className: 'admin-empty', role: 'status' }, 'Loading questions\u2026')
            : questionsStatus === 'error' ? h('p', { className: 'admin-empty' }, 'Questions could not load. ', h('button', { type: 'button', className: 'admin-link', onClick: () => this.loadQuestions() }, 'Try again'))
                : shown.length ? h('ul', { className: 'admin-questions' }, shown.map(row))
                    : h('p', { className: 'admin-empty' }, compact || questionFilter === 'new' ? 'No new questions. The guides answered everything asked so far.' : 'Nothing here yet.');
        if (compact) return list;
        return h('div', null,
            h('div', { className: 'admin-tabs', role: 'tablist', 'aria-label': 'Question status' }, QUESTION_STATUSES.map(([key, label]) =>
                h('button', { key, type: 'button', role: 'tab', 'aria-selected': questionFilter === key, className: questionFilter === key ? 'active' : '',
                    onClick: () => this.setState({ questionFilter: key, linking: null }) }, label, h('span', { className: 'admin-count' }, counts[key])))),
            h('div', { role: 'tabpanel' }, list));
    }

    // ---- Guides ---------------------------------------------------------
    openGuideEditor(guide) {
        if (guide && guide.demo && !window.confirm(window.carebridgeTranslate('This guide is part of the assistant\u2019s tutorial dataset. Changing it changes what the assistant answers from. Continue?'))) return;
        const values = guide ? { title: guide.title, topic: guide.topic, stage: guide.stage, source: guide.source || '', body: guide.body }
            : { title: '', topic: 'General', stage: 'All stages', source: '', body: '' };
        this.setState({ editor: { id: guide ? guide.id : null, library: Boolean(guide && guide.demo), values, origin: guide ? 'edit' : 'new' } }, () => {
            const field = document.getElementById('admin-guide-title');
            if (field) field.focus();
        });
    }

    readFile(file) {
        if (!file) return;
        if (file.size > MAX_UPLOAD_BYTES) { this.app.showToast('That file is larger than 200 KB. Upload a plain text or Markdown file.', 'error'); return; }
        if (!/\.(md|markdown|txt)$/i.test(file.name)) { this.app.showToast('Upload a .md or .txt file.', 'error'); return; }
        const reader = new FileReader();
        reader.onload = () => {
            const parsed = parseGuideFile(String(reader.result || ''), file.name);
            const editor = this.state.editor || { id: null, library: false, origin: 'upload', values: { title: '', topic: 'General', stage: 'All stages', source: '', body: '' } };
            const filled = Object.keys(parsed).filter(key => parsed[key]);
            this.setState({ editor: { ...editor, fileName: file.name, values: { ...editor.values, ...Object.fromEntries(filled.map(key => [key, parsed[key]])) } } });
            this.app.showToast('Filled from ' + file.name + '. Check the fields, then publish.');
        };
        reader.onerror = () => this.app.showToast('The file could not be read.', 'error');
        reader.readAsText(file);
    }

    async saveGuide(event) {
        event.preventDefault();
        const { editor } = this.state;
        const saved = await this.run(() => editor.id
            ? api('/admin/knowledge/' + editor.id, 'PUT', editor.values)
            : api('/admin/knowledge', 'POST', editor.values), editor.id ? 'Guide updated. It needs a clinician\u2019s check again.' : 'Guide published in Care guides.');
        if (!saved) return;
        if (editor.questionId) {
            try {
                const updated = await api('/admin/unanswered-questions/' + editor.questionId, 'PATCH', { status: 'answered', knowledge_id: saved.id });
                this.setState({ questions: this.state.questions.map(q => q.id === updated.id ? updated : q) });
                this.app.showToast('Guide published and the question marked answered.');
            }
            catch (error) { this.app.showToast(error.message, 'error'); }
        }
        this.setState({ editor: null, guideFilter: 'all', guideQuery: '' });
        await this.refreshContent();
        window.scrollTo(0, 0);
    }

    async setReviewed(guide, reviewed) {
        if (reviewed && !window.confirm(window.carebridgeTranslate('Confirm that a doctor, nurse or other clinician has checked this guide.'))) return;
        if (await this.run(() => api('/admin/knowledge/' + guide.id + '/reviewed', 'PATCH', { reviewed }), reviewed ? 'Marked as checked by a clinician.' : 'Clinical check removed.')) await this.refreshContent();
    }

    async removeGuide(guide) {
        const warning = guide.demo ? '\n\nThis guide is part of the assistant\u2019s tutorial dataset; the assistant will stop using it.' : '';
        if (!window.confirm(guide.title + '\n\n' + window.carebridgeTranslate('Remove this guide from the public site?') + warning)) return;
        if (await this.run(() => api('/admin/knowledge/' + guide.id, 'DELETE'), 'Guide removed.')) {
            if (this.state.editor && this.state.editor.id === guide.id) this.setState({ editor: null });
            await this.refreshContent();
        }
    }

    renderGuideEditor() {
        const { editor, busy } = this.state;
        const values = editor.values;
        const set = (key) => (e) => this.setState({ editor: { ...editor, values: { ...values, [key]: e.target.value } } });
        const question = editor.questionId && this.state.questions.find(q => q.id === editor.questionId);
        return h('form', { className: 'admin-card admin-editor', onSubmit: (e) => this.saveGuide(e), 'aria-labelledby': 'admin-editor-title' },
            h('div', { className: 'admin-card-head' },
                h('h2', { id: 'admin-editor-title' }, editor.id ? 'Edit guide' : 'New guide'),
                h('button', { type: 'button', className: 'btn btn-outline micro', disabled: busy, onClick: () => this.fileInput && this.fileInput.click() },
                    h(Icon, { name: 'file', size: 14 }), ' Fill from a file')),
            question && h('p', { className: 'admin-callout' }, h(Icon, { name: 'chat', size: 16 }),
                h('span', null, 'Answering an anonymous question: \u201C', redactedText(question.redacted_question), '\u201D. Publishing marks it answered.')),
            editor.library && h('p', { className: 'admin-callout warning' }, h(Icon, { name: 'info', size: 16 }),
                h('span', null, 'This guide is part of the assistant\u2019s tutorial dataset. Changes alter what the assistant answers from on the live site.')),
            editor.fileName && h('p', { className: 'admin-meta' }, 'Filled from ', h('strong', null, editor.fileName), '. Check every field before publishing.'),
            h('div', { className: 'admin-form-grid' },
                h('div', { className: 'admin-field-wide' }, h(Field, { label: 'Title' },
                    h('input', { id: 'admin-guide-title', required: true, minLength: 3, maxLength: 170, value: values.title, disabled: busy, onChange: set('title') }))),
                h(Field, { label: 'Topic' }, h('select', { value: values.topic, disabled: busy, onChange: set('topic') },
                    [...new Set([...GUIDE_TOPICS, values.topic])].map(t => h('option', { key: t }, t)))),
                h(Field, { label: 'Care stage' }, h('select', { value: values.stage, disabled: busy, onChange: set('stage') },
                    [...new Set(['All stages', ...STAGES, values.stage])].map(s => h('option', { key: s }, s)))),
                h('div', { className: 'admin-field-wide' }, h(Field, { label: 'Source' },
                    h('input', { value: values.source, maxLength: 255, disabled: busy, onChange: set('source'), placeholder: 'https://\u2026 link to the paper or health organisation page',
                        'aria-describedby': 'admin-source-hint' })),
                    h('p', { id: 'admin-source-hint', className: 'admin-hint' }, 'Link the published paper or healthcare organisation page this guide is based on. Readers see it as the guide\u2019s source.')),
                h('div', { className: 'admin-field-wide' }, h(Field, { label: 'Guide text' },
                    h('textarea', { required: true, minLength: 20, rows: 14, value: values.body, disabled: busy, onChange: set('body') })),
                    h('p', { className: 'admin-hint' }, values.body.trim().split(/\s+/).filter(Boolean).length + ' words. Shown to readers exactly as written.'))),
            h('div', { className: 'admin-form-actions' },
                h('button', { type: 'submit', className: 'btn btn-primary', disabled: busy }, busy ? 'Saving\u2026' : editor.id ? 'Save changes' : 'Publish guide'),
                h('button', { type: 'button', className: 'btn btn-outline', disabled: busy, onClick: () => this.setState({ editor: null }) }, 'Cancel'),
                h('span', { className: 'admin-hint' }, 'New and edited guides show \u201CNot yet checked by a clinician\u201D until you record a check.')));
    }

    renderGuides() {
        const { guideFilter, guideQuery, guideLimit, editor, busy } = this.state;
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
        const shown = guides.filter(test).filter(g => !term || (g.title + ' ' + g.topic + ' ' + g.source).toLowerCase().includes(term))
            .sort((a, b) => (a.demo - b.demo) || (b.id - a.id));
        return h('div', { className: editor ? 'admin-split' : undefined },
            editor && this.renderGuideEditor(),
            h('section', { className: 'admin-card', 'aria-labelledby': 'admin-guides-title' },
                h('div', { className: 'admin-card-head' },
                    h('h2', { id: 'admin-guides-title' }, 'Care guides ', h('span', { className: 'admin-count' }, shown.length)),
                    h('div', { className: 'admin-head-actions' },
                        h('button', { type: 'button', className: 'btn btn-outline micro', disabled: busy, onClick: () => this.fileInput && this.fileInput.click() },
                            h(Icon, { name: 'file', size: 14 }), ' Upload a file'),
                        h('button', { type: 'button', className: 'btn btn-primary micro', disabled: busy, onClick: () => this.openGuideEditor() },
                            h(Icon, { name: 'plus', size: 14 }), ' New guide'))),
                h('div', { className: 'admin-toolbar' },
                    h(Field, { label: 'Search guides' }, h('input', { type: 'search', value: guideQuery, onChange: (e) => this.setState({ guideQuery: e.target.value, guideLimit: 30 }), placeholder: 'Title, topic or source' })),
                    h(Field, { label: 'Show' }, h('select', { value: guideFilter, onChange: (e) => this.setState({ guideFilter: e.target.value, guideLimit: 30 }) },
                        filters.map(([key, label]) => h('option', { key, value: key }, label))))),
                h('p', { className: 'admin-hint' }, 'Upload a .md or .txt file: a \u201C# Title\u201D line, optional \u201CTopic:\u201D, \u201CStage:\u201D and \u201CSource:\u201D lines, then the guide text. ',
                    methods.length ? 'The assistant\u2019s ' + methods.length + ' care methods come from its research dataset and are read only here.' : ''),
                shown.length ? h('ul', { className: 'admin-rows' }, shown.slice(0, guideLimit).map(g => h('li', { key: g.id, className: 'admin-row' },
                    h('div', { className: 'admin-row-main' },
                        h('strong', null, g.title),
                        h('span', { className: 'admin-meta' }, g.topic, ' \u00B7 ', g.stage, ' \u00B7 ',
                            g.source ? (sourceHost(g.source) ? h('a', { href: g.source, target: '_blank', rel: 'noopener noreferrer' }, sourceHost(g.source), h('span', { className: 'visually-hidden' }, ' (opens in a new tab)')) : g.source) : h('em', null, 'No source'))),
                    h('div', { className: 'admin-row-badges' },
                        h('span', { className: 'admin-badge ' + (g.demo ? 'muted' : 'info') }, g.demo ? 'Tutorial library' : 'Published'),
                        h('span', { className: 'admin-badge ' + (g.reviewed ? 'ok' : 'warn') }, g.reviewed ? 'Checked' : 'Not yet checked')),
                    h('div', { className: 'admin-row-actions' },
                        h('button', { type: 'button', className: 'btn btn-outline micro', onClick: () => this.app.goToGuide(g.id) }, 'View'),
                        h('button', { type: 'button', className: 'btn btn-outline micro', disabled: busy, onClick: () => this.openGuideEditor(g) }, 'Edit'),
                        h('button', { type: 'button', className: 'btn btn-outline micro', disabled: busy, onClick: () => this.setReviewed(g, !g.reviewed) }, g.reviewed ? 'Clear check' : 'Record check'),
                        h('button', { type: 'button', className: 'btn btn-outline micro danger', disabled: busy, onClick: () => this.removeGuide(g) }, 'Remove')))))
                    : h('p', { className: 'admin-empty' }, 'No guides match.'),
                shown.length > guideLimit && h('div', { className: 'admin-more' },
                    h('p', { className: 'admin-meta', role: 'status' }, 'Showing ' + guideLimit + ' of ' + shown.length + ' guides.'),
                    h('button', { type: 'button', className: 'btn btn-outline micro', onClick: () => this.setState({ guideLimit: guideLimit + 30 }) }, 'Show 30 more'))));
    }

    // ---- Overview -------------------------------------------------------
    renderOverview() {
        const { knowledge, resources, adminOverview } = this.app.state;
        const { questions } = this.state;
        const open = questions.filter(q => q.status === 'new');
        const repeated = open.filter(q => q.times_asked > 1).length;
        const published = knowledge.filter(g => !g.demo);
        const unchecked = published.filter(g => !g.reviewed);
        const pendingServices = resources.filter(r => !r.demo && !r.verified);
        const card = (key, icon, value, label, detail, section, alert) => h('li', { key },
            h('button', { type: 'button', className: 'admin-kpi' + (alert ? ' alert' : ''), onClick: () => this.go(section) },
                h('span', { className: 'admin-kpi-icon', 'aria-hidden': 'true' }, h(Icon, { name: icon, size: 20 })),
                h('span', { className: 'admin-kpi-value' }, value),
                h('span', { className: 'admin-kpi-label' }, label),
                h('span', { className: 'admin-kpi-detail' }, detail)));
        return [
            h('ul', { key: 'kpis', className: 'admin-kpis' },
                card('q', 'chat', open.length, 'Questions to review', repeated ? repeated + ' asked more than once' : 'From the assistant', 'questions', open.length > 0),
                card('g', 'book', knowledge.length, 'Care guides', published.length ? unchecked.length + ' of ' + published.length + ' new guides not yet checked' : 'None published by admins yet', 'guides', unchecked.length > 0),
                card('s', 'building', resources.length, 'Service listings', pendingServices.length ? pendingServices.length + ' awaiting verification' : 'All verified', 'services', pendingServices.length > 0),
                card('a', 'shield', adminOverview ? adminOverview.open_security_alerts : '\u2013', 'Open security alerts', 'Audit and breach review', 'security', adminOverview && adminOverview.open_security_alerts > 0)),
            h('div', { key: 'grid', className: 'admin-split even' },
                h('section', { className: 'admin-card', 'aria-labelledby': 'admin-top-questions' },
                    h('div', { className: 'admin-card-head' },
                        h('h2', { id: 'admin-top-questions' }, 'Most asked, not yet answered'),
                        h('button', { type: 'button', className: 'admin-link', onClick: () => this.go('questions') }, 'All questions ', h(Icon, { name: 'arrow', size: 14 }))),
                    this.renderQuestions(true)),
                h('section', { className: 'admin-card', 'aria-labelledby': 'admin-recent-guides' },
                    h('div', { className: 'admin-card-head' },
                        h('h2', { id: 'admin-recent-guides' }, 'Guides published by admins'),
                        h('button', { type: 'button', className: 'admin-link', onClick: () => this.go('guides', { guideFilter: 'published' }) }, 'Manage guides ', h(Icon, { name: 'arrow', size: 14 }))),
                    published.length ? h('ul', { className: 'admin-rows compact' }, published.slice().sort((a, b) => b.id - a.id).slice(0, 6).map(g => h('li', { key: g.id, className: 'admin-row' },
                        h('div', { className: 'admin-row-main' }, h('strong', null, g.title), h('span', { className: 'admin-meta' }, g.topic + ' \u00B7 ' + g.stage)),
                        h('span', { className: 'admin-badge ' + (g.reviewed ? 'ok' : 'warn') }, g.reviewed ? 'Checked' : 'Not yet checked'))))
                        : h('div', { className: 'admin-empty' }, h('p', null, 'No guides published yet.'),
                            h('button', { type: 'button', className: 'btn btn-primary micro', onClick: () => { this.go('guides'); this.openGuideEditor(); } }, 'Write the first guide')))),
        ];
    }

    renderSection(section) {
        const app = this.app;
        if (section === 'questions') return h('section', { className: 'admin-card', 'aria-label': 'Unanswered questions' }, this.renderQuestions(false));
        if (section === 'guides') return this.renderGuides();
        if (section === 'services') return h(AdminCatalog, { only: 'resources', resources: app.state.resources, guides: app.state.knowledge,
            refresh: () => this.refreshContent(), notify: (message, type) => app.showToast(message, type) });
        if (section === 'security') return typeof AdminSecurityGovernance !== 'undefined'
            && h(AdminSecurityGovernance, { hideQuestions: true, notify: (message, type) => app.showToast(message, type) });
        return this.renderOverview();
    }

    render() {
        const app = this.app;
        const { user, view, language } = app.state;
        const section = view === 'admin' ? (app.state.adminSection || 'overview') : null;
        const open = this.state.questions.filter(q => q.status === 'new').length;
        const titles = {
            overview: ['Admin console', 'Public content and anonymous feedback at a glance.'],
            questions: ['Unanswered questions', 'Questions the care guides could not answer, with personal details removed. Use them to decide which guides to write next.'],
            guides: ['Care guides', 'Write, upload, edit and remove the guides readers and the assistant use, and record clinical checks.'],
            services: ['Service listings', 'Add, edit, verify and remove care services in the public directory.'],
            security: ['Security and audit', 'Audit chain, sign-in anomalies and breach-review alerts.'],
        };
        const nav = [
            ['overview', 'grid', 'Overview'],
            ['questions', 'chat', 'Questions', open],
            ['guides', 'book', 'Care guides'],
            ['services', 'building', 'Service listings'],
            ['security', 'shield', 'Security'],
        ];
        const previews = [['knowledge', 'eye', 'Care guides'], ['resources', 'eye', 'Find support'], ['navigator', 'eye', 'Care navigator']];
        const name = cleanDisplayLabel(user.name);
        const navButton = ([key, icon, label, count], isPreview) => {
            const current = isPreview ? view === key : section === key;
            return h('li', { key },
                h('button', { type: 'button', className: 'admin-nav-item', 'aria-current': current ? 'page' : undefined,
                    onClick: () => isPreview ? this.preview(key) : this.go(key) },
                    h(Icon, { name: icon, size: 18 }), h('span', null, label),
                    count ? h('span', { className: 'admin-nav-count', 'aria-label': count + ' to review' }, count) : null));
        };
        let content;
        if (section) {
            const [title, subtitle] = titles[section] || titles.overview;
            content = h('div', { className: 'admin-page' },
                h('header', { className: 'admin-page-head' },
                    h('h1', { tabIndex: -1 }, title),
                    h('p', null, subtitle)),
                this.renderSection(section));
        }
        else if (view === 'privacy') {
            content = h('div', { className: 'admin-page' }, typeof PrivacySecurityCenter !== 'undefined' && h(PrivacySecurityCenter, { app }));
        }
        else {
            content = h('div', { className: 'admin-preview' },
                h('p', { className: 'admin-preview-bar', role: 'note' }, h(Icon, { name: 'eye', size: 16 }),
                    h('span', null, 'Public preview: this is what visitors and caregivers see.'),
                    h('button', { type: 'button', className: 'admin-link', onClick: () => this.go('overview') }, 'Back to the console')),
                h('div', { className: 'edition-view' },
                    view === 'resources' && h(EditorialDirectory, { app }),
                    view === 'navigator' && app.renderNavigator(),
                    view === 'knowledge' && app.renderKnowledge()));
        }
        return h('div', { className: 'admin-shell' + (this.state.navOpen ? ' nav-open' : '') },
            h('input', { type: 'file', accept: '.md,.markdown,.txt,text/markdown,text/plain', hidden: true, ref: (el) => { this.fileInput = el; },
                onChange: (e) => { const file = e.target.files[0]; e.target.value = ''; if (section !== 'guides') this.go('guides'); this.readFile(file); } }),
            h('header', { className: 'admin-topbar' },
                h('button', { type: 'button', className: 'admin-menu-btn', 'aria-label': 'Menu', 'aria-expanded': this.state.navOpen,
                    onClick: () => this.setState({ navOpen: !this.state.navOpen }) }, h(Icon, { name: 'menu', size: 20 })),
                h('button', { type: 'button', className: 'admin-brand', onClick: () => this.go('overview'), 'aria-label': 'Admin console home' },
                    h(BrandLogo, { size: 28 }), h('span', null, 'CareBridge'), h('span', { className: 'admin-brand-tag' }, 'Admin')),
                h('div', { className: 'admin-topbar-tools' },
                    h('button', { type: 'button', className: 'admin-icon-btn', title: 'Toggle dark mode', 'aria-label': 'Toggle dark mode', onClick: () => window.carebridgeTheme.toggle() }, h(Icon, { name: 'moon', size: 16 })),
                    h('select', { className: 'admin-language', 'aria-label': 'Language / Bahasa / 语言', value: language, onChange: (event) => {
                        const value = event.target.value;
                        localStorage.setItem('carebridge_language', value);
                        document.documentElement.lang = value === 'zh' ? 'zh-Hans' : value;
                        app.setState({ language: value });
                    } }, h('option', { value: 'en' }, 'English'), h('option', { value: 'ms' }, 'Bahasa Melayu'), h('option', { value: 'zh' }, '中文')),
                    h('span', { className: 'admin-user' }, h('span', { className: 'admin-avatar', 'aria-hidden': 'true' }, name.charAt(0).toUpperCase()),
                        h('span', { className: 'admin-user-text' }, h('strong', null, name), h('small', null, 'Platform administrator'))),
                    h('button', { type: 'button', className: 'admin-icon-btn', title: 'Sign out', 'aria-label': 'Sign out', onClick: () => app.logout() }, h(Icon, { name: 'logout', size: 16 })))),
            h('div', { className: 'admin-body' },
                h('nav', { className: 'admin-sidebar', 'aria-label': 'Admin navigation' },
                    h('p', { className: 'admin-nav-label' }, 'Manage'),
                    h('ul', null, nav.map(item => navButton(item, false))),
                    h('p', { className: 'admin-nav-label' }, 'Public site preview'),
                    h('ul', null, previews.map(item => navButton(item, true))),
                    h('p', { className: 'admin-nav-label' }, 'Account'),
                    h('ul', null, navButton(['privacy', 'settings', 'Sign-in security'], true)),
                    h('p', { className: 'admin-boundary' }, h(Icon, { name: 'shield', size: 14 }),
                        h('span', null, 'Administrators cannot view, join or change families\u2019 care circles, care logs or chats.'))),
                h('main', { className: 'admin-main edition-main', id: 'main' }, content)));
    }
}
