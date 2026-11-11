"use strict";
const h = (type, props, ...children) => {
    if (typeof type === 'string') {
        props = { ...props };
        // Keep the original value for controlled select elements while translating the label.
        if (type === 'option' && props.value === undefined && typeof children[0] === 'string')
            props.value = children[0];
        for (const key of ['placeholder', 'title', 'aria-label'])
            if (typeof props[key] === 'string')
                props[key] = window.carebridgeTranslate(props[key]);
        const translateChild = (child) => Array.isArray(child) ? child.map(translateChild) : window.carebridgeTranslate(child);
        children = children.map(translateChild);
    }
    return React.createElement(type, props, ...children);
};
const READABLE_TOOLS = ['records', 'summary', 'facilities', 'compare', 'extract', 'translate_record'];
function associatedReadableTool(messages, index) {
    const current = messages[index];
    if (!current || current.who !== 'assistant')
        return undefined;
    if (current.tool_result && READABLE_TOOLS.includes(current.tool_result.tool))
        return current.tool_result;
    if (!current.translated_previous && !current.tool_replayed)
        return undefined;
    for (let i = index - 1; i >= 0; i--) {
        const prior = messages[i];
        if (prior.who !== 'assistant')
            continue;
        if (prior.tool_result && READABLE_TOOLS.includes(prior.tool_result.tool))
            return prior.tool_result;
        if (!prior.translated_previous && !prior.tool_replayed)
            return undefined;
    }
    return undefined;
}
const TOOL_FIELDS = {
    zh: { 'Translation': '译文', 'Original record': '原始记录', 'Record ID': '记录编号', 'Identified needs:': '识别到的需求：', 'Most recent recorded observations; not a clinical summary or diagnosis.': '以下为近期记录，不是临床摘要或诊断。', 'Keyword matches from your question and selected records; not a diagnosis.': '根据问题和所选记录匹配的关键词，不构成诊断。', 'Counts reflect keyword mentions in at most 30 records, not symptom frequency or a clinical trend.': '计数只表示最多 30 条记录中关键词出现的次数，不代表症状频率或临床趋势。', 'Fictional and unverified listings are not real referrals. Verify current information independently.': '虚构和未核实的机构不是真实转介，请独立核实最新信息。', mood: '情绪', meals: '饮食', behaviors: '行为', activities: '活动', notes: '备注', sleep: '睡眠', communication: '沟通', repetition: '重复提问', bathing: '洗澡', eating: '饮食', safety: '安全', wandering: '走失', agitation: '焦躁', toileting: '如厕', support: '照护支持' },
    ms: { 'Translation': 'Terjemahan', 'Original record': 'Rekod asal', 'Record ID': 'ID rekod', 'Identified needs:': 'Keperluan dikenal pasti:', 'Most recent recorded observations; not a clinical summary or diagnosis.': 'Pemerhatian terkini yang direkodkan; bukan ringkasan klinikal atau diagnosis.', 'Keyword matches from your question and selected records; not a diagnosis.': 'Padanan kata kunci daripada soalan dan rekod; bukan diagnosis.', 'Counts reflect keyword mentions in at most 30 records, not symptom frequency or a clinical trend.': 'Kiraan menunjukkan sebutan dalam sehingga 30 rekod, bukan kekerapan gejala atau trend klinikal.', 'Fictional and unverified listings are not real referrals. Verify current information independently.': 'Senarai rekaan dan belum disahkan bukan rujukan sebenar. Sahkan maklumat secara bebas.', mood: 'Emosi', meals: 'Makanan', behaviors: 'Tingkah laku', activities: 'Aktiviti', notes: 'Catatan', sleep: 'tidur', communication: 'komunikasi', repetition: 'soalan berulang', bathing: 'mandi', eating: 'makan', safety: 'keselamatan', wandering: 'merayau', agitation: 'gelisah', toileting: 'tandas', support: 'sokongan' }
};
const NAV = [
    { view: 'agent', icon: 'sparkles', title: 'Care Agent', subtitle: 'Find personalised support' },
    { view: 'overview', icon: 'grid', title: 'Overview', subtitle: 'See your care dashboard' },
    { view: 'resources', icon: 'map', title: 'Find Support', subtitle: 'Search care services' },
    { view: 'navigator', icon: 'compass', title: 'Care Navigator', subtitle: 'Explore support by care stage' },
    { view: 'knowledge', icon: 'book', title: 'Knowledge Assistant', subtitle: 'Ask about caregiving' },
    { view: 'circles', icon: 'users', title: 'Care Circles', subtitle: 'Coordinate with your care team' },
    { view: 'logs', icon: 'clipboard', title: 'Daily Care Logs', subtitle: 'Record daily observations' },
];
const STAGES = ['Mild', 'Moderate', 'Severe'];
const NEEDS = ['General support', 'Finding services', 'Daily care', 'Safety at home', 'Caregiver wellbeing'];
const TODAY = new Date().toISOString().slice(0, 10);
const DEMO_QUESTIONS = { sleep: 'My family member wakes repeatedly at night. What care can I try?', bathing: 'My family member refuses bathing. How can I help?', repetition: 'My family member asks the same question repeatedly. How should I respond?' };
const ICON_PATHS = {
    grid: ['M3 3h7v7H3z', 'M14 3h7v7h-7z', 'M14 14h7v7h-7z', 'M3 14h7v7H3z'],
    map: ['M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3V6z', 'M9 3v15', 'M15 6v15'],
    compass: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20', 'm16 8-3 5-5 3 3-5 5-3z'],
    book: ['M4 19.5a2.5 2.5 0 0 1 2.5-2.5H20', 'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z'],
    users: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8', 'M22 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75'],
    clipboard: ['M9 4h6v4H9z', 'M6 6H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-1', 'M8 13h8', 'M8 17h6'],
    shield: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', 'm9 12 2 2 4-4'],
    search: ['m21 21-4.3-4.3', 'M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0'],
    heart: ['M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z'],
    chevron: ['m9 18 6-6-6-6'],
    down: ['m6 9 6 6 6-6'],
    arrow: ['M5 12h14', 'm12 5 7 7-7 7'],
    plus: ['M12 5v14', 'M5 12h14'],
    chat: ['M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z'],
    clock: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20', 'M12 6v6l4 2'],
    check: ['m5 12 4 4L19 6'],
    pin: ['M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0z', 'M12 10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5'],
    sparkles: ['m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z', 'M19 19l1 2 1-2-1-2-1 2z'],
    bell: ['M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9', 'M10 21h4'],
    menu: ['M3 6h18', 'M3 12h18', 'M3 18h18'],
    panel: ['M3 3h18v18H3z', 'M9 3v18', 'm15 9-3 3 3 3'],
    moon: ['M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13z'],
    eye: ['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6'],
    logout: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'm16 17 5-5-5-5', 'M21 12H9'],
    settings: ['M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6', 'M19.4 15a2 2 0 0 0 .4 2.2l-2.6 2.6A2 2 0 0 0 15 19.4a2 2 0 0 0-6 0 2 2 0 0 0-2.2.4l-2.6-2.6A2 2 0 0 0 4.6 15a2 2 0 0 0 0-6 2 2 0 0 0-.4-2.2l2.6-2.6A2 2 0 0 0 9 4.6a2 2 0 0 0 6 0 2 2 0 0 0 2.2-.4l2.6 2.6A2 2 0 0 0 19.4 9a2 2 0 0 0 0 6'],
    file: ['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z', 'M14 2v6h6', 'M8 13h8', 'M8 17h8'],
    activity: ['M3 12h4l3-8 4 16 3-8h4'],
    calendar: ['M8 2v4', 'M16 2v4', 'M3 10h18', 'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z'],
    info: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20', 'M12 11v5', 'M12 7h.01'],
    close: ['M18 6 6 18', 'm6 6 12 12'],
    building: ['M4 22V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v18', 'M17 9h3a2 2 0 0 1 2 2v11', 'M2 22h20', 'M8 6h5', 'M8 10h5', 'M8 14h5', 'M8 18h5'],
};
function Icon(p) {
    return h("svg", { className: p.className || '', width: p.size || 19, height: p.size || 19, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, (ICON_PATHS[p.name] || ICON_PATHS.grid).map((d, i) => h("path", { key: i, d: d })));
}
function GoogleIcon() { return h("svg", { width: "20", height: "20", viewBox: "0 0 24 24", "aria-hidden": "true" },
    h("path", { fill: "#4285F4", d: "M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.51h3.24c1.9-1.75 2.98-4.33 2.98-7.36z" }),
    h("path", { fill: "#34A853", d: "M12 22c2.7 0 4.96-.9 6.62-2.41l-3.24-2.51c-.9.6-2.05.97-3.38.97-2.6 0-4.8-1.76-5.59-4.12H3.07v2.59A10 10 0 0 0 12 22z" }),
    h("path", { fill: "#FBBC05", d: "M6.41 13.93a6 6 0 0 1 0-3.86V7.48H3.07a10 10 0 0 0 0 9.04z" }),
    h("path", { fill: "#EA4335", d: "M12 5.95c1.47 0 2.79.5 3.83 1.51l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.93 5.48l3.34 2.59C7.2 7.71 9.4 5.95 12 5.95z" })); }
function Notice(p) { return h("div", { className: 'notice ' + (p.kind || '') },
    h(Icon, { name: "info", size: 18 }),
    h("div", null, p.children)); }
function Badge(p) { return h("span", { className: 'badge ' + (p.variant || '') }, p.children); }
function Heading(p) {
    return h("div", { className: "page-heading" },
        h("div", null,
            h("div", { className: "eyebrow" }, p.eyebrow || 'CAREBRIDGE PLATFORM'),
            h("h1", null, p.title),
            p.subtitle && h("p", null, p.subtitle)),
        p.action);
}
class CollapsiblePanel extends React.Component {
    constructor(props) { super(props); this.state = { collapsed: localStorage.getItem('carebridge_panel_' + props.id) === 'true' }; }
    toggle() { const collapsed = !this.state.collapsed; localStorage.setItem('carebridge_panel_' + this.props.id, String(collapsed)); this.setState({ collapsed }); }
    render() { return h("section", { className: 'panel collapsible-panel ' + (this.props.className || '') + (this.state.collapsed ? ' is-collapsed' : '') },
        h("button", { type: "button", className: "panel-toggle", "aria-expanded": !this.state.collapsed, "aria-controls": this.props.id + '-content', title: this.state.collapsed ? 'Expand panel' : 'Collapse panel', onClick: () => this.toggle() },
            h("strong", null, this.props.title),
            h(Icon, { name: "down", size: 18 })),
        h("div", { id: this.props.id + '-content', className: "panel-content", hidden: this.state.collapsed }, this.props.children)); }
}
function Empty(p) {
    return h("div", { className: "empty" },
        h("div", { className: "empty-icon" },
            h(Icon, { name: p.icon || 'search', size: 28 })),
        h("h3", null, p.title),
        h("p", null, p.detail));
}
function Field(p) { return h("label", { className: "form-field" },
    h("span", null, p.label),
    p.children); }
function SectionTitle(p) { return h("div", { className: "section-title" },
    h("div", null,
        h("h2", null, p.title),
        p.label && h("p", null, p.label)),
    p.action); }
function ResourceTile(p) {
    const r = p.r;
    return h("article", { className: "resource-card" },
        h("div", { className: "resource-top" },
            h("div", { className: "resource-icon" },
                h(Icon, { name: r.type === 'Clinic' ? 'activity' : r.type === 'Day Care' ? 'heart' : r.type === 'Home Care' ? 'shield' : r.type === 'Respite Care' ? 'clock' : 'users', size: 24 })),
            h(Badge, { variant: r.verified ? 'verified' : 'demo' }, r.demo ? 'Sample listing' : r.verified ? 'Verified' : 'Pending verification')),
        h("div", { className: "resource-type" }, r.type),
        h("h3", null, r.name),
        h("p", { className: "clamp-2" }, r.description),
        h("div", { className: "resource-bottom" },
            h("span", null,
                h(Icon, { name: "pin", size: 15 }),
                " ",
                r.city),
            h("button", { className: "link-btn", onClick: () => p.open(r) },
                "View details ",
                h(Icon, { name: "arrow", size: 15 }))));
}
async function api(path, method = 'GET', body) {
    const token = localStorage.getItem('carebridge_token');
    const res = await fetch('/api' + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { 'Authorization': 'Bearer ' + token } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok)
        throw Error(typeof payload.detail === 'string' ? payload.detail : 'Request failed (' + res.status + ')');
    return payload;
}
class CareLogDraftCard extends React.Component {
    constructor(props) { super(props); this.state = { date: props.draft.date, notes: props.draft.notes, busy: false, saved: false, error: '' }; }
    async confirm() {
        this.setState({ busy: true, error: '' });
        try {
            await api('/agent/care-log-drafts/' + encodeURIComponent(this.props.draft.id) + '/confirm', 'POST', { date: this.state.date, notes: this.state.notes });
            this.setState({ busy: false, saved: true });
            this.props.onRefresh();
        }
        catch (e) {
            this.setState({ busy: false, error: e.message });
        }
    }
    render() {
        return h("div", { className: "agent-item" },
            h("strong", null, "Care record draft"),
            h("p", null, this.props.draft.recipient_name),
            h("p", null, "Check the date and edit the observation before saving."),
            h(Field, { label: "Observation date" },
                h("input", { type: "date", value: this.state.date, onChange: (e) => this.setState({ date: e.target.value }), disabled: this.state.saved })),
            h(Field, { label: "Observation" },
                h("textarea", { rows: 3, value: this.state.notes, onChange: (e) => this.setState({ notes: e.target.value }), disabled: this.state.saved })),
            this.state.error && h(Notice, { kind: "warning" }, this.state.error),
            this.state.saved ? h("p", null, "Care record saved.") : h("button", { className: "btn btn-primary small", onClick: () => this.confirm(), disabled: this.state.busy || !this.state.notes.trim() }, "Confirm and save record"));
    }
}
class ChatToolResult extends React.Component {
    constructor() {
        super(...arguments);
        this.state = { busy: false, notice: '', error: '', appointment: null };
    }
    async confirmTask() {
        const draft = this.props.result.draft;
        if (!draft)
            return;
        this.setState({ busy: true, error: '' });
        try {
            const result = await api('/agent/drafts/' + encodeURIComponent(draft.id) + '/confirm', 'POST', {});
            this.setState({ busy: false, notice: result.already_confirmed ? 'Task was already added.' : 'Task added to your care circle.' });
            this.props.onRefresh();
        }
        catch (e) {
            this.setState({ busy: false, error: e.message });
        }
    }
    async save(id, rating) { try {
        await api(rating ? '/agent/feedback' : '/agent/favorites', 'POST', rating ? { kind: 'resource', item_id: String(id), rating } : { kind: 'resource', item_id: String(id) });
        this.setState({ notice: rating ? 'Feedback saved.' : 'Saved to favorites.' });
    }
    catch (e) {
        this.setState({ error: e.message });
    } }
    async prepare(id) { this.setState({ busy: true, error: '' }); try {
        const result = await api('/agent/run', 'POST', { question: 'Prepare appointment questions', action: 'appointment', resource_id: id });
        this.setState({ busy: false, appointment: result });
    }
    catch (e) {
        this.setState({ busy: false, error: e.message });
    } }
    render() {
        var _a, _b, _c, _d, _f, _g;
        const r = this.props.result;
        const labels = TOOL_FIELDS[this.props.language] || {};
        return h("div", { className: "agent-tool-result" },
            r.notice && h("p", null, labels[r.notice] || r.notice),
            this.state.notice && h(Notice, null, this.state.notice),
            this.state.error && h(Notice, { kind: "warning" }, this.state.error),
            ((_a = r.detected_needs) === null || _a === void 0 ? void 0 : _a.length) > 0 && !((_b = r.selected_fields) === null || _b === void 0 ? void 0 : _b.length) && h("p", null,
                h("strong", null,
                    labels['Identified needs:'] || 'Identified needs:',
                    " "),
                r.detected_needs.map((need) => labels[need] || need).join(', ')),
            r.needs_location && h("p", null, "Choose a city to narrow the results."),
            r.comparison && h("div", { className: "agent-item" },
                h("strong", null, "Recorded mentions, not a diagnosis"),
                h("p", null,
                    r.comparison.previous_start,
                    " \u2192 ",
                    r.comparison.current_start,
                    ": ",
                    r.comparison.previous_logs,
                    " logs"),
                h("p", null,
                    r.comparison.current_start,
                    " \u2192 ",
                    r.comparison.current_end,
                    ": ",
                    r.comparison.current_logs,
                    " logs"),
                h("p", null,
                    "Previous: ",
                    JSON.stringify(r.comparison.previous_mentions)),
                h("p", null,
                    "Current: ",
                    JSON.stringify(r.comparison.current_mentions))),
            r.draft && h("div", { className: "agent-item" },
                h("strong", null,
                    "Task draft: ",
                    r.draft.title),
                h("p", null, r.draft.due_date || 'No due date'),
                h("button", { className: "btn btn-primary small", disabled: this.state.busy, onClick: () => this.confirmTask() }, "Confirm and add task")), (_c = r.items) === null || _c === void 0 ? void 0 :
            _c.map((item, i) => h("div", { className: "agent-item", key: item.id || item.date || i },
                h("strong", null, item.title || item.name || item.date),
                item.type && h("p", null,
                    item.city,
                    " \u00B7 ",
                    item.type,
                    " \u00B7 ",
                    item.stage),
                item.demo !== undefined && h("p", null,
                    h(Badge, { variant: item.verified ? 'verified' : 'demo' }, item.demo ? 'Fictional sample listing' : item.verified ? 'Admin verified' : 'Verification pending')),
                item.reason && h("p", null, item.reason),
                item.description && h("p", null, item.description),
                item.date && item.id && h("small", null,
                    labels['Record ID'] || 'Record ID',
                    ": #",
                    item.id),
                item.date && !item.translated && h("div", null, ['mood', 'meals', 'behaviors', 'activities', 'notes'].filter(k => item[k]).map(k => h("p", { key: k },
                    h("strong", null,
                        labels[k] || k,
                        ": "),
                    item[k]))),
                item.translated && h("div", null,
                    h("strong", null, labels['Translation'] || 'Translation'),
                    Object.keys(item.translated).map(k => h("p", { key: k },
                        h("strong", null,
                            labels[k] || k,
                            ": "),
                        item.translated[k])),
                    h("details", null,
                        h("summary", null, labels['Original record'] || 'Original record'),
                        Object.keys(item.original).map(k => h("p", { key: k },
                            h("strong", null,
                                labels[k] || k,
                                ": "),
                            item.original[k])))),
                item.phone && h("p", null, item.phone),
                item.address && h("p", null, item.address),
                item.source && (/^https:\/\//.test(item.source) ? h("a", { href: item.source, target: "_blank", rel: "noopener noreferrer" }, "Read original source \u2197") : h("p", null, item.source)),
                r.tool === 'facilities' && h("div", { className: "agent-item-actions" },
                    h("button", { className: "btn btn-outline micro", onClick: () => this.save(item.id) }, "Save"),
                    h("button", { className: "btn btn-outline micro", onClick: () => this.save(item.id, 'helpful') }, "Helpful"),
                    h("button", { className: "btn btn-outline micro", onClick: () => this.save(item.id, 'not_helpful') }, "Not helpful"),
                    h("button", { className: "btn btn-outline micro", onClick: () => this.prepare(item.id) }, "Prepare appointment questions")))),
            ((_d = r.items) === null || _d === void 0 ? void 0 : _d.length) === 0 && !r.draft && !r.comparison && r.tool !== 'extract' && !((_f = r.selected_fields) === null || _f === void 0 ? void 0 : _f.length) && h("p", null, "No matching items found."),
            this.state.appointment && h("div", { className: "agent-item" },
                h("p", null, this.state.appointment.notice), (_g = this.state.appointment.items) === null || _g === void 0 ? void 0 :
                _g.map((item) => { var _a; return h("div", { key: item.id },
                    h("strong", null, item.name),
                    item.phone && h("p", null, item.phone),
                    item.address && h("p", null, item.address), (_a = item.questions) === null || _a === void 0 ? void 0 :
                    _a.map((q, i) => h("p", { key: i },
                        "\u2022 ",
                        q))); })));
    }
}
class LogHistoryEntry extends React.Component {
    constructor(props) { super(props); this.state = { editing: false, busy: false, error: '', date: props.log.date, mood: props.log.mood, meals: props.log.meals, vitals: props.log.vitals, behaviors: props.log.behaviors, activities: props.log.activities, notes: props.log.notes }; }
    async save() {
        const { date, mood, meals, vitals, behaviors, activities, notes } = this.state;
        this.setState({ busy: true, error: '' });
        try {
            await api('/care-logs/' + this.props.log.id, 'PATCH', { date, mood, meals, vitals, behaviors, activities, notes });
            this.setState({ editing: false, busy: false });
            this.props.onRefresh();
        }
        catch (e) {
            this.setState({ busy: false, error: e.message });
        }
    }
    render() {
        const l = this.props.log;
        if (this.state.editing)
            return h("div", { className: "log-entry" },
                h("strong", null, "Edit care record"),
                h(Field, { label: "Date" },
                    h("input", { type: "date", value: this.state.date, onChange: (e) => this.setState({ date: e.target.value }) })),
                [['mood', 'General mood'], ['meals', 'Meals & hydration'], ['vitals', 'Vitals'], ['behaviors', 'Behaviour observations'], ['activities', 'Daily activities'], ['notes', 'Additional notes']].map(([key, label]) => h(Field, { label: label, key: key },
                    h("textarea", { rows: 2, value: this.state[key], onChange: (e) => this.setState({ [key]: e.target.value }) }))),
                this.state.error && h(Notice, { kind: "warning" }, this.state.error),
                h("button", { className: "btn btn-primary small", disabled: this.state.busy, onClick: () => this.save() }, "Save changes"),
                " ",
                h("button", { className: "btn btn-outline small", onClick: () => this.setState({ editing: false, date: l.date, mood: l.mood, meals: l.meals, vitals: l.vitals, behaviors: l.behaviors, activities: l.activities, notes: l.notes }) }, "Cancel"));
        return h("div", { className: "log-entry" },
            h("div", { className: "log-entry-head" },
                h("div", { className: "log-date-icon" },
                    h(Icon, { name: "calendar", size: 18 })),
                h("div", null,
                    h("strong", null, l.date),
                    h("small", null,
                        "By ",
                        l.created_by_name)),
                h(Badge, { variant: "neutral" }, l.mood || 'No mood')),
            l.meals && h("p", null,
                h("strong", null, "Meals:"),
                " ",
                l.meals),
            l.vitals && h("p", null,
                h("strong", null, "Vitals:"),
                " ",
                l.vitals),
            l.behaviors && h("p", null,
                h("strong", null, "Behaviours:"),
                " ",
                l.behaviors),
            l.activities && h("p", null,
                h("strong", null, "Activities:"),
                " ",
                l.activities),
            l.notes && h("p", null,
                h("strong", null, "Notes:"),
                " ",
                l.notes),
            h("button", { className: "btn btn-outline small", onClick: () => this.setState({ editing: true, date: l.date, mood: l.mood, meals: l.meals, vitals: l.vitals, behaviors: l.behaviors, activities: l.activities, notes: l.notes }) }, "Edit record"));
    }
}
class AgentPanel extends React.Component {
    constructor() {
        super(...arguments);
        this.state = { question: '', action: 'auto', circleId: '', city: '', service: '', dueDate: '', result: null, busy: false, error: '', notice: '' };
    }
    async run(resourceId) {
        if (!this.props.user) {
            this.props.onLogin();
            return;
        }
        const question = this.state.question.trim() || (resourceId ? 'Appointment preparation' : '');
        if (!question) {
            this.setState({ error: 'Enter a question or request first.' });
            return;
        }
        this.setState({ busy: true, error: '', notice: '' });
        try {
            const result = await api('/agent/run', 'POST', { question, action: resourceId ? 'appointment' : this.state.action,
                circle_id: this.state.circleId ? Number(this.state.circleId) : null, city: this.state.city, service_type: this.state.service,
                due_date: this.state.dueDate, resource_id: resourceId || null, language: localStorage.getItem('carebridge_language') || 'en' });
            this.setState({ result, busy: false });
        }
        catch (e) {
            this.setState({ busy: false, error: e.message });
        }
    }
    async favorites() { this.setState({ busy: true, error: '', notice: '' }); try {
        const items = await api('/agent/favorites');
        this.setState({ busy: false, result: { tool: 'favorites', items, notice: 'Saved items are private to your account.' } });
    }
    catch (e) {
        this.setState({ busy: false, error: e.message });
    } }
    async confirm() { var _a; const draft = (_a = this.state.result) === null || _a === void 0 ? void 0 : _a.draft; if (!draft)
        return; this.setState({ busy: true, error: '' }); try {
        const r = await api('/agent/drafts/' + encodeURIComponent(draft.id) + '/confirm', 'POST', {});
        this.setState({ busy: false, notice: r.already_confirmed ? 'Task was already added.' : 'Task added to your care circle.' });
        this.props.onRefresh();
    }
    catch (e) {
        this.setState({ busy: false, error: e.message });
    } }
    async save(kind, id, rating) { try {
        await api(rating ? '/agent/feedback' : '/agent/favorites', 'POST', rating ? { kind, item_id: String(id), rating } : { kind, item_id: String(id) });
        this.setState({ notice: rating ? 'Feedback saved.' : 'Saved to favorites.' });
    }
    catch (e) {
        this.setState({ error: e.message });
    } }
    render() {
        var _a, _b, _c;
        const { user, circles } = this.props;
        const { question, action, circleId, city, service, dueDate, result, busy, error, notice } = this.state;
        if (!user)
            return h("div", { className: "page" },
                h(Heading, { eyebrow: "PERSONALISED SUPPORT", title: "Care Agent", subtitle: "Find care guidance and coordinate support." }),
                h("div", { className: "panel lock-panel" },
                    h("h2", null, "Sign in to use Care Agent"),
                    h("p", null, "Your selected care circle is accessed only with membership."),
                    h("button", { className: "btn btn-primary", onClick: this.props.onLogin }, "Sign in")));
        return h("div", { className: "page agent-page" },
            h(Heading, { eyebrow: "PERSONALISED SUPPORT", title: "Care Agent", subtitle: "Ask about care, explore services and organise tasks." }),
            h(Notice, { kind: "warning" }, "Demo only: resources may be fictional or unverified. This assistant does not diagnose or arrange appointments."),
            h("div", { className: "agent-grid" },
                h("div", { className: "panel agent-form" },
                    h(SectionTitle, { title: "What would you like help with?", label: "Choose a tool or let the assistant select one." }),
                    h(Field, { label: "Care circle (optional)" },
                        h("select", { value: circleId, onChange: (e) => this.setState({ circleId: e.target.value, result: null }) },
                            h("option", { value: "" }, "No care records"),
                            circles.map((c) => h("option", { key: c.id, value: c.id }, c.name)))),
                    h(Field, { label: "Assistant tool" },
                        h("select", { value: action, onChange: (e) => this.setState({ action: e.target.value, result: null }) },
                            h("option", { value: "auto" }, "Automatic"),
                            h("option", { value: "extract" }, "Identify needs"),
                            h("option", { value: "records" }, "Recent care records"),
                            h("option", { value: "summary" }, "Summarise records"),
                            h("option", { value: "compare" }, "Compare recent records"),
                            h("option", { value: "tutorials" }, "Find care tutorials"),
                            h("option", { value: "facilities" }, "Find care services"),
                            h("option", { value: "task" }, "Prepare a care task"),
                            h("option", { value: "appointment" }, "Prepare appointment questions"))),
                    h(Field, { label: action === 'task' ? 'Task title' : 'Question or request' },
                        h("textarea", { rows: 3, value: question, onChange: (e) => this.setState({ question: e.target.value }), placeholder: "For example: find day care in Kuala Lumpur" })),
                    h("div", { className: "form-grid-two" },
                        h(Field, { label: "City (optional)" },
                            h("input", { value: city, onChange: (e) => this.setState({ city: e.target.value }), placeholder: "e.g. Kuala Lumpur" })),
                        h(Field, { label: "Service type (optional)" },
                            h("select", { value: service, onChange: (e) => this.setState({ service: e.target.value }) },
                                h("option", { value: "" }, "All types"),
                                ['Clinic', 'Day Care', 'Community Support', 'Home Care', 'Respite Care'].map(v => h("option", { value: v, key: v }, v))))),
                    action === 'task' && h(Field, { label: "Due date (optional)" },
                        h("input", { type: "date", value: dueDate, onChange: (e) => this.setState({ dueDate: e.target.value }) })),
                    h("button", { className: "btn btn-primary wide", disabled: busy, onClick: () => this.run() },
                        busy ? 'Please wait...' : 'Find support',
                        " ",
                        h(Icon, { name: "arrow", size: 16 })),
                    h("button", { className: "btn btn-outline wide", disabled: busy, onClick: () => this.favorites() }, "View saved items"),
                    h("p", { className: "agent-footnote" }, "Selected care records stay on this server. Keywords are not a diagnosis.")),
                h("div", { className: "panel agent-results" },
                    h(SectionTitle, { title: "Assistant results", label: "Sources and matching details are shown below." }),
                    error && h(Notice, { kind: "warning" }, error),
                    notice && h(Notice, null, notice),
                    !result && h(Empty, { icon: "sparkles", title: "Start with a question", detail: "Ask about care needs, resources or your care circle." }),
                    result && h("div", null,
                        h("div", { className: "agent-tags" },
                            h(Badge, { variant: "neutral" }, result.tool),
                            result.context && h(Badge, { variant: "neutral" },
                                "Care stage: ",
                                result.context.stage,
                                " \u00B7 ",
                                result.context.log_count,
                                " logs")),
                        h("p", { className: "agent-notice" }, result.notice),
                        ((_a = result.detected_needs) === null || _a === void 0 ? void 0 : _a.length) > 0 && h("p", null,
                            h("strong", null, "Identified needs: "),
                            result.detected_needs.join(', ')),
                        result.needs_location && h("p", null, "Choose a city to narrow the results."),
                        result.service_inferred && h("p", null,
                            "Suggested service filter: ",
                            result.service_type,
                            " \u00B7 based on keywords, not a diagnosis."),
                        result.comparison && h("div", { className: "agent-item" },
                            h("strong", null, "Recorded mentions, not a diagnosis"),
                            h("p", null,
                                result.comparison.previous_start,
                                " \u2192 ",
                                result.comparison.current_start,
                                ": ",
                                result.comparison.previous_logs,
                                " logs"),
                            h("p", null,
                                result.comparison.current_start,
                                " \u2192 ",
                                result.comparison.current_end,
                                ": ",
                                result.comparison.current_logs,
                                " logs"),
                            h("p", null,
                                "Previous: ",
                                JSON.stringify(result.comparison.previous_mentions)),
                            h("p", null,
                                "Current: ",
                                JSON.stringify(result.comparison.current_mentions))),
                        result.draft && h("div", { className: "agent-item" },
                            h("strong", null,
                                "Task draft: ",
                                result.draft.title),
                            h("p", null, result.draft.due_date || 'No due date'),
                            h("button", { className: "btn btn-primary small", disabled: busy, onClick: () => this.confirm() }, "Confirm and add task")), (_b = result.items) === null || _b === void 0 ? void 0 :
                        _b.map((item, i) => {
                            var _a, _b;
                            return h("div", { className: "agent-item", key: item.id || item.date || i },
                                h("strong", null, item.title || item.name || item.date),
                                item.type && h("p", null,
                                    item.city,
                                    " \u00B7 ",
                                    item.type,
                                    " \u00B7 ",
                                    item.stage),
                                item.demo !== undefined && item.kind !== 'tutorial' && h("p", null,
                                    h(Badge, { variant: item.verified ? 'verified' : 'demo' }, item.demo ? 'Fictional sample listing' : item.verified ? 'Admin verified' : 'Verification pending')),
                                item.reason && h("p", null, item.reason),
                                item.description && h("p", null, item.description), (_a = item.steps) === null || _a === void 0 ? void 0 :
                                _a.map((step, n) => h("p", { key: n }, step)),
                                item.seek_help && h("p", null,
                                    h("strong", null, "When to seek help:"),
                                    " ",
                                    item.seek_help),
                                item.date && h("div", null, ['mood', 'meals', 'behaviors', 'activities', 'notes'].filter(k => item[k]).map(k => h("p", { key: k },
                                    h("strong", null,
                                        k,
                                        ": "),
                                    item[k]))),
                                item.phone && h("p", null, item.phone),
                                item.address && h("p", null, item.address), (_b = item.questions) === null || _b === void 0 ? void 0 :
                                _b.map((q, n) => h("p", { key: n },
                                    "\u2022 ",
                                    q)),
                                item.source && (/^https:\/\//.test(item.source) ? h("a", { href: item.source, target: "_blank", rel: "noopener noreferrer" }, "Read original source \u2197") : h("p", null, item.source)),
                                (result.tool === 'facilities' || result.tool === 'tutorials') && h("div", { className: "agent-item-actions" },
                                    h("button", { className: "btn btn-outline micro", onClick: () => this.save(result.tool === 'facilities' ? 'resource' : 'tutorial', item.id) }, "Save"),
                                    h("button", { className: "btn btn-outline micro", onClick: () => this.save(result.tool === 'facilities' ? 'resource' : 'tutorial', item.id, 'helpful') }, "Helpful"),
                                    h("button", { className: "btn btn-outline micro", onClick: () => this.save(result.tool === 'facilities' ? 'resource' : 'tutorial', item.id, 'not_helpful') }, "Not helpful"),
                                    result.tool === 'facilities' && h("button", { className: "btn btn-outline micro", onClick: () => this.run(item.id) }, "Prepare appointment questions")));
                        }),
                        result.tool !== 'conversation' && ((_c = result.items) === null || _c === void 0 ? void 0 : _c.length) === 0 && !result.draft && !result.comparison && result.tool !== 'extract' && h("p", { className: "muted" }, "No matching items found.")))));
    }
}
class App extends React.Component {
    constructor() {
        super(...arguments);
        this.state = {
            profiles: [], profileId: '', tutorialCircleId: null, useLlm: true, conversationMode: 'auto', view: 'overview', user: null, resources: [], knowledge: [], circles: [], activeCircleId: null,
            options: { cities: [], types: [] }, busy: false, loginOpen: false, authMode: 'login', authName: '', authEmail: '', authPassword: '',
            authProviders: { google: { enabled: false } }, authError: '', authInfo: '', showPassword: false, resetToken: '', confirmPassword: '',
            sidebarCollapsed: localStorage.getItem('carebridge_sidebar_collapsed') === 'true', sidebarOpen: false, isMobile: window.matchMedia('(max-width:650px)').matches,
            search: '', city: '', resourceType: '', stageFilter: '', resourceDetail: null,
            navStage: 'Mild', navNeed: 'General support', navResult: null,
            chatQuestion: '', chatMessages: [{ who: 'assistant', text: 'Hello! I can help you find relevant information from the caregiving knowledge base. Ask about daily routines, home safety, communication or caregiver support.' }], chatLoading: false, clearChatConfirm: false,
            newCircleName: '', recipientName: '', circleStage: 'Mild', inviteEmail: '',
            taskName: '', taskDate: '', logDate: TODAY, logMood: 'Calm', logMeals: '', logVitals: '', logBehaviors: '', logActivities: '', logNotes: '',
            newResourceName: '', newResourceCity: '', newResourceType: 'Clinic', newResourceDescription: '', newGuideTitle: '', newGuideTopic: 'General', newGuideBody: '',
            adminOverview: null, toast: null, language: localStorage.getItem('carebridge_language') || 'en'
        };
        this.chatSessions = {};
        this.authFocusReturn = null;
        this.consumeResetFragment = () => {
            const resetToken = new URLSearchParams(window.location.hash.slice(1)).get('reset-password');
            if (resetToken) {
                window.history.replaceState({}, '', window.location.pathname + window.location.search);
                const valid = /^[A-Za-z0-9_-]{43}$/.test(resetToken);
                this.setState({ loginOpen: true, authMode: 'reset', authPassword: '', confirmPassword: '', authInfo: '', resetToken: valid ? resetToken : '', authError: valid ? '' : 'This reset link is invalid or has expired. Request a new link.' });
            }
        };
        this.viewportChange = () => this.setState({ isMobile: window.matchMedia('(max-width:650px)').matches, sidebarOpen: false });
        this.restoreFromProvider = (e) => { if (e.persisted)
            this.setState({ busy: false }); };
        this.keyboardNavigation = (e) => {
            var _a;
            if (e.key === 'Escape') {
                if (this.state.loginOpen)
                    this.closeAuth();
                else if (this.state.sidebarOpen) {
                    this.setState({ sidebarOpen: false });
                    (_a = document.getElementById('sidebar-toggle')) === null || _a === void 0 ? void 0 : _a.focus();
                }
            }
            const dialog = document.querySelector(this.state.loginOpen ? '.auth-modal' : '.sidebar-open .sidebar');
            if (e.key === 'Tab' && dialog) {
                const controls = Array.from(dialog.querySelectorAll('button:not(:disabled),input,select,a[href],summary')).filter(el => el.getClientRects().length > 0);
                const first = controls[0], last = controls[controls.length - 1];
                if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault();
                    last === null || last === void 0 ? void 0 : last.focus();
                }
                else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault();
                    first === null || first === void 0 ? void 0 : first.focus();
                }
            }
        };
    }
    historyKey(user, circleId, profileId) { return 'carebridge_history_' + (user ? user.id : 'guest') + '_' + (circleId ? 'circle_' + circleId : profileId ? 'demo_' + profileId : 'general'); }
    conversationId() {
        const key = this.historyKey(this.state.user, this.state.tutorialCircleId, this.state.profileId) + ':conversation';
        if (this.chatSessions[key])
            return this.chatSessions[key];
        try {
            const existing = sessionStorage.getItem(key);
            if (existing && /^[a-f0-9]{32}$/.test(existing)) {
                this.chatSessions[key] = existing;
                return existing;
            }
        }
        catch (_e) { }
        const bytes = new Uint8Array(16);
        window.crypto.getRandomValues(bytes);
        const id = Array.from(bytes).map(n => n.toString(16).padStart(2, '0')).join('');
        this.chatSessions[key] = id;
        try {
            sessionStorage.setItem(key, id);
        }
        catch (_e) { }
        return id;
    }
    async clearChat() {
        if (this.state.chatLoading)
            return;
        const historyKey = this.historyKey(this.state.user, this.state.tutorialCircleId, this.state.profileId);
        const key = historyKey + ':conversation';
        const id = this.conversationId();
        this.setState({ chatLoading: true });
        try {
            await api('/knowledge/conversations/' + encodeURIComponent(id), 'DELETE');
            delete this.chatSessions[key];
            try {
                sessionStorage.removeItem(historyKey);
                sessionStorage.removeItem(key);
            }
            catch (_e) { }
            this.setState({ chatMessages: [], chatQuestion: '', chatLoading: false, clearChatConfirm: false });
        }
        catch (e) {
            this.setState({ chatLoading: false });
            this.showToast(e.message, 'error');
        }
    }
    loadHistory(user, circleId, profileId) { try {
        const raw = sessionStorage.getItem(this.historyKey(user, circleId, profileId));
        const data = raw ? JSON.parse(raw) : [];
        return Array.isArray(data) ? data.filter((m) => m && (m.who === 'user' || m.who === 'assistant') && typeof m.text === 'string').slice(-30) : [];
    }
    catch (_e) {
        return [];
    } }
    componentDidUpdate(_previousProps, previous) {
        var _a, _b, _c;
        if (((_a = previous.user) === null || _a === void 0 ? void 0 : _a.id) === ((_b = this.state.user) === null || _b === void 0 ? void 0 : _b.id) && previous.tutorialCircleId === this.state.tutorialCircleId && previous.profileId === this.state.profileId && previous.chatMessages !== this.state.chatMessages) {
            try {
                sessionStorage.setItem(this.historyKey(this.state.user, this.state.tutorialCircleId, this.state.profileId), JSON.stringify(this.state.chatMessages.slice(-30)));
            }
            catch (_e) { }
        }
        if (!previous.loginOpen && this.state.loginOpen) {
            this.authFocusReturn = document.activeElement;
            requestAnimationFrame(() => { var _a; return (_a = (document.getElementById('auth-email') || document.getElementById('auth-password'))) === null || _a === void 0 ? void 0 : _a.focus(); });
        }
        if (previous.authMode !== this.state.authMode && this.state.loginOpen)
            requestAnimationFrame(() => { var _a; return (_a = (document.getElementById('auth-email') || document.getElementById('auth-password'))) === null || _a === void 0 ? void 0 : _a.focus(); });
        if (previous.loginOpen && !this.state.loginOpen) {
            (_c = this.authFocusReturn) === null || _c === void 0 ? void 0 : _c.focus();
        }
        if (!previous.sidebarOpen && this.state.sidebarOpen) {
            requestAnimationFrame(() => { var _a; return (_a = document.getElementById('sidebar-toggle')) === null || _a === void 0 ? void 0 : _a.focus(); });
        }
        document.body.style.overflow = this.state.loginOpen || this.state.sidebarOpen ? 'hidden' : '';
    }
    componentWillUnmount() { window.removeEventListener('resize', this.viewportChange); window.removeEventListener('keydown', this.keyboardNavigation); window.removeEventListener('pageshow', this.restoreFromProvider); window.removeEventListener('hashchange', this.consumeResetFragment); document.body.style.overflow = ''; }
    async componentDidMount() {
        this.consumeResetFragment();
        window.addEventListener('resize', this.viewportChange);
        window.addEventListener('keydown', this.keyboardNavigation);
        window.addEventListener('pageshow', this.restoreFromProvider);
        window.addEventListener('hashchange', this.consumeResetFragment);
        await this.refreshPublic();
        try {
            const authProviders = await api('/auth/providers');
            this.setState({ authProviders });
        }
        catch (_e) { }
        const params = new URLSearchParams(window.location.search);
        const authResult = params.get('auth'), authError = params.get('auth_error');
        if (authResult || authError) {
            params.delete('auth');
            params.delete('auth_error');
            const query = params.toString();
            window.history.replaceState({}, '', window.location.pathname + (query ? '?' + query : '') + window.location.hash);
        }
        if (authResult === 'success') {
            try {
                await this.acceptSession(await api('/auth/social/session', 'POST', {}));
            }
            catch (_e) {
                this.setState({ loginOpen: true, authError: 'Sign-in has expired. Please try again.' });
            }
        }
        else if (authError) {
            const messages = { unavailable: 'Social sign-in is currently unavailable. Please use email.', account_exists: 'This email already has an account. Please sign in with your existing method.', unverified_email: 'Please verify your email with your sign-in provider first.', provider_failed: 'Sign-in was cancelled or could not be completed. Please try again.' };
            this.setState({ loginOpen: true, authError: messages[authError] || messages.provider_failed });
        }
        try {
            const profiles = await api('/mock-profiles');
            this.setState({ profiles });
        }
        catch (_e) { }
        if (localStorage.getItem('carebridge_token')) {
            try {
                const user = await api('/auth/me');
                this.setState({ user, chatMessages: this.loadHistory(user, null, '') });
                await this.refreshPrivate(user);
            }
            catch (_e) {
                localStorage.removeItem('carebridge_token');
                this.setState({ chatMessages: this.loadHistory(null, null, '') });
            }
        }
        else {
            this.setState({ chatMessages: this.loadHistory(null, null, '') });
        }
    }
    showToast(message, type = 'success') { this.setState({ toast: { message, type } }); }
    async refreshPublic() {
        try {
            const [resources, knowledge, options] = await Promise.all([api('/resources'), api('/knowledge'), api('/resources/options')]);
            this.setState({ resources, knowledge, options });
        }
        catch (err) {
            this.showToast(err.message, 'error');
        }
    }
    async refreshPrivate(user) {
        var _a, _b;
        const who = user || this.state.user;
        if (!who)
            return;
        try {
            const circles = await api('/circles');
            const activeCircleId = ((_a = circles.find(c => c.id === this.state.activeCircleId)) === null || _a === void 0 ? void 0 : _a.id) || ((_b = circles[0]) === null || _b === void 0 ? void 0 : _b.id) || null;
            this.setState({ circles, activeCircleId });
            if (who.role === 'admin') {
                const adminOverview = await api('/admin/overview');
                this.setState({ adminOverview });
            }
        }
        catch (err) {
            this.showToast(err.message, 'error');
        }
    }
    changeView(view) { const closeDrawer = this.state.sidebarOpen; this.setState({ view, resourceDetail: null, sidebarOpen: false }, () => { var _a; if (closeDrawer)
        (_a = document.getElementById('sidebar-toggle')) === null || _a === void 0 ? void 0 : _a.focus(); }); window.scrollTo({ top: 0, behavior: 'smooth' }); if (view === 'navigator' && !this.state.navResult)
        this.runNavigation(); }
    toggleSidebar() { if (this.state.isMobile) {
        this.setState({ sidebarOpen: !this.state.sidebarOpen });
        return;
    } const sidebarCollapsed = !this.state.sidebarCollapsed; localStorage.setItem('carebridge_sidebar_collapsed', String(sidebarCollapsed)); this.setState({ sidebarCollapsed }); }
    async acceptSession(result) {
        localStorage.setItem('carebridge_token', result.token);
        this.setState({ user: result.user, loginOpen: false, authPassword: '', authEmail: '', authError: '', busy: false, view: 'overview', tutorialCircleId: null, profileId: '', chatMessages: this.loadHistory(result.user, null, '') });
        await this.refreshPrivate(result.user);
        this.showToast('Welcome, ' + result.user.name + '!');
    }
    socialSignIn(provider) {
        if (this.state.busy)
            return;
        if (!this.state.authProviders[provider].enabled) {
            this.setState({ authError: 'Social sign-in is currently unavailable. Please use email.' });
            return;
        }
        this.setState({ busy: true, authError: '' });
        window.location.assign('/api/auth/' + provider + '/start');
    }
    closeAuth() { this.setState({ loginOpen: false, authMode: 'login', authPassword: '', confirmPassword: '', resetToken: '', authError: '', authInfo: '' }); }
    async recoverPassword() {
        if (this.state.busy)
            return;
        const resetting = this.state.authMode === 'reset';
        if (resetting && this.state.authPassword !== this.state.confirmPassword) {
            this.setState({ authError: 'Passwords do not match.' });
            return;
        }
        this.setState({ busy: true, authError: '', authInfo: '' });
        try {
            const result = await api(resetting ? '/auth/reset-password' : '/auth/forgot-password', 'POST', resetting ? { token: this.state.resetToken, password: this.state.authPassword } : { email: this.state.authEmail.trim() });
            if (resetting) {
                localStorage.removeItem('carebridge_token');
                this.setState({ user: null, circles: [], activeCircleId: null, tutorialCircleId: null, profileId: '', chatMessages: [], chatQuestion: '', authMode: 'login', resetToken: '', authPassword: '', confirmPassword: '', busy: false, authInfo: result.message });
            }
            else
                this.setState({ busy: false, authInfo: result.message });
        }
        catch (err) {
            this.setState({ busy: false, authError: err.message });
        }
    }
    async auth(email, password) {
        const isRegister = this.state.authMode === 'register' && !email;
        const address = (email || this.state.authEmail).trim();
        const secret = password || this.state.authPassword;
        if (!address || !secret) {
            this.showToast('Enter your email and password.', 'error');
            return;
        }
        if (this.state.busy)
            return;
        this.setState({ busy: true, authError: '' });
        try {
            const result = await api(isRegister ? '/auth/register' : '/auth/login', 'POST', isRegister ? { name: this.state.authName, email: address, password: secret } : { email: address, password: secret });
            await this.acceptSession(result);
        }
        catch (err) {
            this.setState({ busy: false, authError: err.message });
        }
    }
    logout() { localStorage.removeItem('carebridge_token'); this.setState({ user: null, circles: [], activeCircleId: null, tutorialCircleId: null, profileId: '', chatQuestion: '', chatMessages: this.loadHistory(null, null, ''), chatLoading: false, clearChatConfirm: false, view: 'overview' }); this.showToast('Signed out.'); }
    async runNavigation() {
        this.setState({ busy: true });
        try {
            const query = '?stage=' + encodeURIComponent(this.state.navStage) + '&need=' + encodeURIComponent(this.state.navNeed);
            const navResult = await api('/navigation' + query);
            this.setState({ navResult });
        }
        catch (err) {
            this.showToast(err.message, 'error');
        }
        finally {
            this.setState({ busy: false });
        }
    }
    async ask(question, modeOverride, knowledgeId) {
        const text = (question || this.state.chatQuestion).trim();
        if (!text || this.state.chatLoading)
            return;
        const query = text;
        const messages = this.state.chatMessages;
        let previousIndex = messages.length - 1;
        while (previousIndex >= 0 && (messages[previousIndex].who !== 'assistant' || !messages[previousIndex].text.trim()))
            previousIndex--;
        const previousAssistant = messages[previousIndex];
        const previousTool = associatedReadableTool(messages, previousIndex);
        const history = messages.map((m, index) => ({ message: m, index })).filter(x => x.message.text.trim()).slice(-6).map(({ message: m, index }) => {
            const tool = associatedReadableTool(messages, index);
            const circle = (tool === null || tool === void 0 ? void 0 : tool.circle_id) || (this.state.circles.length === 1 ? this.state.circles[0].id : null);
            return { role: m.who === 'user' ? 'user' : 'assistant', content: m.text.slice(0, 8000), ...(m.who === 'assistant' && m.mode === 'clarification' ? { clarification_turn: true } : {}), ...(tool ? { tool_name: tool.tool, ...(circle ? { tool_circle_id: circle } : {}) } : {}) };
        });
        const conversationId = this.conversationId();
        const requestToken = localStorage.getItem('carebridge_token');
        const requestCircle = this.state.tutorialCircleId;
        const requestProfile = this.state.profileId;
        this.setState((s) => ({ chatQuestion: '', chatLoading: true, chatMessages: [...s.chatMessages, { who: 'user', text }] }));
        try {
            const result = await api('/knowledge/ask', 'POST', { question: query, profile_id: requestProfile || null, knowledge_id: knowledgeId || null, circle_id: null, use_llm: true, response_language: this.state.language, conversation_mode: 'auto', history, remember: !!this.state.user, auto_personalize: true, conversation_id: conversationId });
            if (localStorage.getItem('carebridge_token') !== requestToken || this.state.tutorialCircleId !== requestCircle || this.state.profileId !== requestProfile)
                return;
            this.setState((s) => ({ chatLoading: false, chatMessages: [...s.chatMessages, { who: 'assistant', text: result.answer, citations: result.translated_previous ? ((previousAssistant === null || previousAssistant === void 0 ? void 0 : previousAssistant.citations) || []) : result.citations, mode: result.mode, context: result.translated_previous ? previousAssistant === null || previousAssistant === void 0 ? void 0 : previousAssistant.context : result.context, translated_previous: result.translated_previous && !result.carried_tool_result, tool_replayed: !!result.carried_tool_result, tool_language: result.response_language, tool_result: result.carried_tool_result ? previousTool : result.tool_result, clarification_step: result.clarification_step, documents: result.translated_previous ? previousAssistant === null || previousAssistant === void 0 ? void 0 : previousAssistant.documents : result.documents, memory_saved: result.memory_saved, log_draft: result.log_draft }] }));
        }
        catch (err) {
            if (localStorage.getItem('carebridge_token') === requestToken) {
                this.setState({ chatLoading: false });
                this.showToast(err.message, 'error');
            }
        }
    }
    async draftFromMessage(text) {
        if (!this.state.user) {
            this.setState({ loginOpen: true });
            return;
        }
        try {
            const draft = await api('/agent/care-log-drafts', 'POST', { text });
            this.setState((state) => ({ chatMessages: [...state.chatMessages, { who: 'assistant', text: 'Please review the draft before saving.', log_draft: draft }] }));
        }
        catch (e) {
            this.showToast(e.message, 'error');
        }
    }
    async createCircle() {
        if (!this.state.user) {
            this.setState({ loginOpen: true });
            return;
        }
        try {
            const circle = await api('/circles', 'POST', { name: this.state.newCircleName, recipient_name: this.state.recipientName, stage: this.state.circleStage });
            this.setState({ activeCircleId: circle.id, newCircleName: '', recipientName: '' });
            await this.refreshPrivate();
            this.showToast('Care Circle created.');
        }
        catch (err) {
            this.showToast(err.message, 'error');
        }
    }
    async addMember() {
        const id = this.state.activeCircleId;
        if (!id)
            return;
        try {
            await api('/circles/' + id + '/members', 'POST', { email: this.state.inviteEmail });
            this.setState({ inviteEmail: '' });
            await this.refreshPrivate();
            this.showToast('Registered member added.');
        }
        catch (err) {
            this.showToast(err.message, 'error');
        }
    }
    async addTask() {
        const id = this.state.activeCircleId;
        if (!id)
            return;
        try {
            await api('/circles/' + id + '/tasks', 'POST', { title: this.state.taskName, due_date: this.state.taskDate });
            this.setState({ taskName: '', taskDate: '' });
            await this.refreshPrivate();
            this.showToast('Task added.');
        }
        catch (err) {
            this.showToast(err.message, 'error');
        }
    }
    async toggleTask(task) {
        try {
            await api('/tasks/' + task.id, 'PATCH', { done: !task.done });
            await this.refreshPrivate();
        }
        catch (err) {
            this.showToast(err.message, 'error');
        }
    }
    async addLog() {
        const id = this.state.activeCircleId;
        if (!id)
            return;
        try {
            await api('/circles/' + id + '/logs', 'POST', { date: this.state.logDate, mood: this.state.logMood, meals: this.state.logMeals, vitals: this.state.logVitals, behaviors: this.state.logBehaviors, activities: this.state.logActivities, notes: this.state.logNotes });
            this.setState({ logMeals: '', logVitals: '', logBehaviors: '', logActivities: '', logNotes: '' });
            await this.refreshPrivate();
            this.showToast('Care log saved.');
        }
        catch (err) {
            this.showToast(err.message, 'error');
        }
    }
    async createResource() {
        try {
            await api('/admin/resources', 'POST', { name: this.state.newResourceName, type: this.state.newResourceType, city: this.state.newResourceCity, description: this.state.newResourceDescription });
            this.setState({ newResourceName: '', newResourceCity: '', newResourceDescription: '' });
            await this.refreshPublic();
            await this.refreshPrivate();
            this.showToast('Resource added — pending verification.');
        }
        catch (err) {
            this.showToast(err.message, 'error');
        }
    }
    async verifyResource(r) {
        try {
            await api('/admin/resources/' + r.id + '/verified', 'PATCH', { verified: !r.verified });
            await this.refreshPublic();
            await this.refreshPrivate();
            this.showToast('Verification status updated.');
        }
        catch (err) {
            this.showToast(err.message, 'error');
        }
    }
    async createGuide() {
        try {
            await api('/admin/knowledge', 'POST', { title: this.state.newGuideTitle, topic: this.state.newGuideTopic, body: this.state.newGuideBody });
            this.setState({ newGuideTitle: '', newGuideBody: '' });
            await this.refreshPublic();
            await this.refreshPrivate();
            this.showToast('Knowledge document added. Source review is still required.');
        }
        catch (err) {
            this.showToast(err.message, 'error');
        }
    }
    renderSidebar() {
        const { view, user, isMobile, sidebarOpen, sidebarCollapsed, loginOpen } = this.state;
        const expanded = isMobile ? sidebarOpen : !sidebarCollapsed;
        return h("aside", { id: "main-sidebar", className: "sidebar", "aria-label": "Workspace navigation", "aria-hidden": loginOpen ? true : undefined },
            h("div", { className: "sidebar-header" },
                h("div", { className: "sidebar-controls" },
                    h("span", { className: "sidebar-control-label" }, "Navigation"),
                    h("button", { type: "button", id: "sidebar-toggle", className: "icon-btn sidebar-toggle", "aria-controls": "main-sidebar", "aria-expanded": expanded, "aria-label": expanded ? 'Collapse sidebar' : 'Expand sidebar', title: expanded ? 'Collapse sidebar' : 'Expand sidebar', onClick: () => this.toggleSidebar() },
                        h(Icon, { name: "panel", size: 20 }))),
                h("div", { className: "brand" },
                    h("div", { className: "brand-logo" },
                        h(Icon, { name: "heart", size: 23 })),
                    h("div", { className: "brand-name" },
                        h("strong", null, "CareBridge"),
                        h("small", null, "DEMENTIA CARE SUPPORT")))),
            h("div", { className: "sidebar-scroll", role: "region", "aria-label": "Sidebar links", tabIndex: 0 },
                h("div", { className: "sidebar-label" }, "WORKSPACE"),
                h("nav", { className: "nav-list", "aria-label": "Main navigation" },
                    NAV.map(item => h("div", { className: "sidebar-nav-entry", key: item.view },
                        item.view === 'circles' && h("div", { className: "sidebar-label sidebar-section-label" }, "YOUR CARE"),
                        h("button", { className: 'nav-item ' + (view === item.view ? 'selected' : ''), title: item.title, "aria-label": item.title, "aria-current": view === item.view ? 'page' : undefined, onClick: () => this.changeView(item.view) },
                            h(Icon, { name: item.icon, size: 19 }),
                            h("span", { className: "nav-copy" },
                                h("strong", null, item.title),
                                h("small", null, item.subtitle)),
                            view === item.view && h("span", { className: "nav-selection-dot" },
                                h(Icon, { name: "check", size: 12 }))))),
                    (user === null || user === void 0 ? void 0 : user.role) === 'admin' && h("div", { className: "sidebar-nav-entry" },
                        h("div", { className: "sidebar-label sidebar-section-label" }, "MANAGE"),
                        h("button", { className: 'nav-item ' + (view === 'admin' ? 'selected' : ''), title: "Admin Console", "aria-label": "Admin Console", "aria-current": view === 'admin' ? 'page' : undefined, onClick: () => this.changeView('admin') },
                            h(Icon, { name: "settings", size: 19 }),
                            h("span", { className: "nav-copy" },
                                h("strong", null, "Admin Console"),
                                h("small", null, "Manage resources and guides")))))),
            h("div", { className: "sidebar-utilities" },
                h("button", { type: "button", className: "theme-toggle", "aria-label": "Dark mode", title: "Toggle dark mode", "aria-pressed": document.documentElement.dataset.theme === 'dark', onClick: () => window.carebridgeTheme.toggle() },
                    h(Icon, { name: "moon", size: 19 }),
                    h("span", { className: "theme-label" }, "Dark mode"),
                    h("span", { className: "theme-switch", "aria-hidden": "true" })),
                h("div", { className: "sidebar-bottom" },
                    h("button", { className: "sidebar-support", onClick: () => this.changeView('knowledge') },
                        h(Icon, { name: "book", size: 18 }),
                        h("span", null, "Help & guidance"),
                        h(Icon, { name: "chevron", size: 14 })),
                    h("div", { className: "side-footer" },
                        "CAPSTONE MVP ",
                        h("span", null, "v0.1")))));
    }
    renderTopbar() { var _a; const { user, language } = this.state; return h("header", { className: "topbar" },
        h("div", { className: "breadcrumbs" },
            "CareBridge ",
            h(Icon, { name: "chevron", size: 13 }),
            h("b", null, ((_a = NAV.find(i => i.view === this.state.view)) === null || _a === void 0 ? void 0 : _a.title) || 'Admin Console')),
        h("div", { className: "top-actions" },
            h("label", { className: "language-picker" },
                h("span", { className: "sr-only" }, "Language / Bahasa / \u8BED\u8A00"),
                h("select", { "aria-label": "Language / Bahasa / \u8BED\u8A00", value: language, onChange: (e) => { const language = e.target.value; localStorage.setItem('carebridge_language', language); document.documentElement.lang = language === 'zh' ? 'zh-Hans' : language; this.setState({ language }); } },
                    h("option", { value: "en" }, "English"),
                    h("option", { value: "ms" }, "Bahasa Melayu"),
                    h("option", { value: "zh" }, "\u4E2D\u6587"))),
            h("span", { className: "demo-pill" },
                h("span", null),
                " DEMO ENVIRONMENT"),
            user ? h("div", { className: "profile" },
                h("div", { className: "avatar" }, user.name.charAt(0)),
                h("span", null,
                    h("strong", null, user.name),
                    h("small", null, user.role === 'admin' ? 'Administrator' : 'Caregiver')),
                h("button", { className: "icon-btn", title: "Sign out", onClick: () => this.logout() },
                    h(Icon, { name: "logout" }))) : h("button", { className: "btn btn-primary small", onClick: () => this.setState({ loginOpen: true }) },
                "Sign in ",
                h(Icon, { name: "arrow", size: 15 })))); }
    renderOverview() {
        const { resources, knowledge, user, circles } = this.state;
        const done = circles.reduce((n, c) => n + c.tasks.filter(t => t.done).length, 0);
        return h("div", { className: "page" },
            h(Heading, { eyebrow: "YOUR CARE COMPANION", title: user ? 'Welcome back, ' + user.name.split(' ')[0] : 'Better care begins with better support.', subtitle: "One place for reliable navigation, caregiving knowledge, and shared daily care." }),
            h("div", { className: "hero" },
                h("div", { className: "hero-text" },
                    h("span", { className: "hero-kicker" },
                        h(Icon, { name: "sparkles", size: 15 }),
                        " CARE WITH CONFIDENCE"),
                    h("h2", null,
                        "Every small act of care",
                        h("br", null),
                        "makes a difference."),
                    h("p", null, "Explore support services, find practical information, and stay connected with your care team \u2014 all in one place."),
                    h("div", { className: "hero-ctas" },
                        h("button", { className: "btn btn-white", onClick: () => this.changeView('resources') },
                            "Explore resources ",
                            h(Icon, { name: "arrow", size: 17 })),
                        h("button", { className: "hero-link", onClick: () => this.changeView('navigator') },
                            "Find guided support ",
                            h(Icon, { name: "chevron", size: 16 })))),
                h("div", { className: "hero-art", "aria-hidden": "true" },
                    h("div", { className: "halo halo-one" }),
                    h("div", { className: "halo halo-two" }),
                    h("div", { className: "hero-heart" },
                        h(Icon, { name: "heart", size: 94 })),
                    h("span", { className: "art-bubble a" }, "\u2726"),
                    h("span", { className: "art-bubble b" }, "\u2661"),
                    h("span", { className: "art-bubble c" }, "+"))),
            h("div", { className: "stats-grid" },
                h("div", { className: "stat-card" },
                    h("div", { className: "stat-icon blue" },
                        h(Icon, { name: "building" })),
                    h("div", null,
                        h("div", { className: "stat-number" }, resources.length),
                        h("span", null, "Support resources"))),
                h("div", { className: "stat-card" },
                    h("div", { className: "stat-icon green" },
                        h(Icon, { name: "book" })),
                    h("div", null,
                        h("div", { className: "stat-number" }, knowledge.length),
                        h("span", null, "Knowledge guides"))),
                h("div", { className: "stat-card" },
                    h("div", { className: "stat-icon amber" },
                        h(Icon, { name: "users" })),
                    h("div", null,
                        h("div", { className: "stat-number" }, circles.length),
                        h("span", null, "Your care circles"))),
                h("div", { className: "stat-card" },
                    h("div", { className: "stat-icon rose" },
                        h(Icon, { name: "check" })),
                    h("div", null,
                        h("div", { className: "stat-number" }, done),
                        h("span", null, "Tasks completed")))),
            h("div", { className: "dashboard-layout" },
                h("section", null,
                    h(SectionTitle, { title: "How can we help today?", label: "Choose a starting point for your next step." }),
                    h("div", { className: "quick-grid" },
                        h("button", { className: "quick-card", onClick: () => this.changeView('resources') },
                            h("div", { className: "quick-icon sky" },
                                h(Icon, { name: "search", size: 24 })),
                            h("h3", null, "Find nearby support"),
                            h("p", null, "Browse care services and community resources by location and needs."),
                            h("span", null,
                                "Explore directory ",
                                h(Icon, { name: "arrow", size: 15 }))),
                        h("button", { className: "quick-card", onClick: () => this.changeView('navigator') },
                            h("div", { className: "quick-icon mint" },
                                h(Icon, { name: "compass", size: 24 })),
                            h("h3", null, "Navigate care needs"),
                            h("p", null, "Explore resources by care stage and the kind of help you need."),
                            h("span", null,
                                "Get started ",
                                h(Icon, { name: "arrow", size: 15 }))),
                        h("button", { className: "quick-card", onClick: () => this.changeView('knowledge') },
                            h("div", { className: "quick-icon violet" },
                                h(Icon, { name: "chat", size: 24 })),
                            h("h3", null, "Ask the knowledge base"),
                            h("p", null, "Find document-based information on common caregiving questions."),
                            h("span", null,
                                "Ask a question ",
                                h(Icon, { name: "arrow", size: 15 })))),
                    h("div", { className: "overview-resource" },
                        h(SectionTitle, { title: "Featured support resources", action: h("button", { className: "text-link", onClick: () => this.changeView('resources') },
                                "View all ",
                                h(Icon, { name: "arrow", size: 14 })) }),
                        h("div", { className: "featured-grid" }, resources.slice(0, 2).map(r => h(ResourceTile, { key: r.id, r: r, open: (a) => this.setState({ resourceDetail: a }) }))))),
                h("aside", { className: "right-stack" },
                    h("div", { className: "right-panel" },
                        h("div", { className: "right-panel-header" },
                            h("div", { className: "tiny-icon" },
                                h(Icon, { name: "calendar", size: 19 })),
                            h("h3", null, "Care plan at a glance")),
                        circles.length ? circles.slice(0, 1).map(c => h("div", { key: c.id },
                            h("div", { className: "secondary-label" }, c.name),
                            c.tasks.slice(0, 3).map(t => h("div", { className: "mini-task", key: t.id },
                                h("span", { className: 'mini-circle ' + (t.done ? 'completed' : '') },
                                    h(Icon, { name: "check", size: 12 })),
                                h("div", null,
                                    h("span", null, t.title),
                                    h("small", null, t.due_date || 'Flexible')))),
                            h("button", { className: "text-link", onClick: () => this.changeView('circles') },
                                "Open Care Circles ",
                                h(Icon, { name: "arrow", size: 14 })))) : h("div", { className: "support-empty" },
                            "Create a Care Circle to start coordinating tasks with family members.",
                            h("button", { className: "text-link", onClick: () => this.changeView('circles') },
                                "Set up a circle ",
                                h(Icon, { name: "arrow", size: 14 })))),
                    h("div", { className: "tip-panel" },
                        h("div", { className: "tip-icon" },
                            h(Icon, { name: "heart", size: 23 })),
                        h("div", { className: "eyebrow" }, "GENTLE REMINDER"),
                        h("h3", null, "Care for yourself, too."),
                        h("p", null, "Rest, regular breaks, and sharing responsibilities can make caregiving more sustainable."),
                        h("button", { onClick: () => this.changeView('knowledge') },
                            "Read care guides ",
                            h(Icon, { name: "arrow", size: 15 }))))),
            h(Notice, { kind: "warning" },
                h("b", null, "Academic demonstration:"),
                " The listed facilities and starter documents are fictional examples. This platform does not provide diagnosis, prescriptions, emergency response or verified care referrals."));
    }
    renderResources() {
        const { resources, options, search, city, resourceType, stageFilter } = this.state;
        const filtered = resources.filter(r => (!search || (r.name + ' ' + r.description + ' ' + r.type + ' ' + r.city).toLowerCase().includes(search.toLowerCase())) && (!city || r.city === city) && (!resourceType || r.type === resourceType) && (!stageFilter || r.stage === stageFilter || r.stage === 'All stages'));
        return h("div", { className: "page" },
            h(Heading, { eyebrow: "RESOURCE DIRECTORY", title: "Find the right support", subtitle: "Explore facilities, community services, and support options by need and location.", action: h(Badge, { variant: "demo" },
                    filtered.length,
                    " sample resources") }),
            h(CollapsiblePanel, { id: "resource-filters", title: "Search and filters", className: "filter-panel" },
                h("div", { className: "search-large" },
                    h(Icon, { name: "search", size: 20 }),
                    h("input", { placeholder: "Search services, locations, care types...", value: search, onChange: (e) => this.setState({ search: e.target.value }) })),
                h("div", { className: "filters" },
                    h("label", null,
                        h("span", null, "LOCATION"),
                        h("select", { value: city, onChange: (e) => this.setState({ city: e.target.value }) },
                            h("option", { value: "" }, "All locations"),
                            options.cities.map(v => h("option", { key: v }, v)))),
                    h("label", null,
                        h("span", null, "SUPPORT TYPE"),
                        h("select", { value: resourceType, onChange: (e) => this.setState({ resourceType: e.target.value }) },
                            h("option", { value: "" }, "All types"),
                            options.types.map(v => h("option", { key: v }, v)))),
                    h("label", null,
                        h("span", null, "CARE STAGE"),
                        h("select", { value: stageFilter, onChange: (e) => this.setState({ stageFilter: e.target.value }) },
                            h("option", { value: "" }, "All stages"),
                            STAGES.map(v => h("option", { key: v }, v)))),
                    h("button", { className: "reset-btn", onClick: () => this.setState({ search: '', city: '', resourceType: '', stageFilter: '' }) }, "Clear filters"))),
            h("div", { className: "result-heading" },
                h("div", null,
                    h("h2", null, "Available resources"),
                    h("p", null,
                        filtered.length,
                        " matching sample listings")),
                h(Badge, { variant: "neutral" }, "Malaysia \u00B7 Demo")),
            h("div", { className: "resource-grid" }, filtered.map(r => h(ResourceTile, { key: r.id, r: r, open: (a) => this.setState({ resourceDetail: a }) }))),
            !filtered.length && h(Empty, { title: "No matching resources", detail: "Try changing the city, support type, or search terms." }),
            h(Notice, { kind: "warning" }, "All preloaded facilities are fictional placeholders, not real clinics or providers. Replace with independently checked sources and contact information before public use."));
    }
    renderNavigator() {
        const { navStage, navNeed, navResult, busy } = this.state;
        return h("div", { className: "page" },
            h(Heading, { eyebrow: "PERSONALIZED DISCOVERY", title: "Care needs navigator", subtitle: "Choose a care stage and support need to explore relevant resources and guides." }),
            h("div", { className: "navigator-layout" },
                h("div", { className: "panel navigator-form" },
                    h("div", { className: "step-label" },
                        "STEP 01 ",
                        h("span", null, "Care stage")),
                    h("h3", null, "What stage has a clinician identified?"),
                    h("p", { className: "muted" }, "Use an existing clinical assessment. The website cannot determine a dementia stage."),
                    h("div", { className: "stage-options" }, STAGES.map((v, i) => h("button", { key: v, className: 'stage-option ' + (navStage === v ? 'active' : ''), onClick: () => this.setState({ navStage: v }) },
                        h("span", { className: "stage-dot" },
                            "0",
                            i + 1),
                        h("strong", null, v),
                        h("small", null, ['Early-stage support', 'Increasing daily assistance', 'High-support care needs'][i])))),
                    h("div", { className: "soft-divider" }),
                    h("div", { className: "step-label" },
                        "STEP 02 ",
                        h("span", null, "Your priorities")),
                    h("h3", null, "What kind of support would help?"),
                    h("div", { className: "need-options" }, NEEDS.map(v => h("button", { key: v, className: 'need-chip ' + (navNeed === v ? 'selected' : ''), onClick: () => this.setState({ navNeed: v }) },
                        navNeed === v && h(Icon, { name: "check", size: 15 }),
                        " ",
                        v))),
                    h("button", { className: "btn btn-primary wide", onClick: () => this.runNavigation(), disabled: busy },
                        busy ? 'Finding support...' : 'Find recommended resources',
                        " ",
                        h(Icon, { name: "arrow", size: 17 }))),
                h("div", { className: "panel navigator-results" },
                    h("div", { className: "navigator-heading" },
                        h("div", { className: "quick-icon mint" },
                            h(Icon, { name: "compass", size: 22 })),
                        h("div", null,
                            h("h3", null, "Your support pathway"),
                            h("p", null, "Suggested reading and sample listings"))),
                    navResult ? h("div", null,
                        h("div", { className: "selection-summary" },
                            h(Badge, { variant: "verified" },
                                navResult.stage,
                                " stage"),
                            h(Badge, { variant: "neutral" }, navResult.need)),
                        h("h4", null, "Relevant care guides"),
                        navResult.guides.length ? navResult.guides.map(g => h("div", { className: "guide-row", key: g.id },
                            h("div", { className: "guide-mini-icon" },
                                h(Icon, { name: "file", size: 17 })),
                            h("div", null,
                                h("strong", null, g.title),
                                h("p", null,
                                    g.body.slice(0, 118),
                                    "...")))) : h("p", { className: "muted" }, "No documents for this selection."),
                        h("h4", null, "Possible resources"),
                        navResult.resources.length ? navResult.resources.map(r => h("div", { className: "resource-line", key: r.id },
                            h("span", null,
                                r.name,
                                h("small", null,
                                    r.city,
                                    " \u00B7 ",
                                    r.type)),
                            h("button", { className: "icon-btn", onClick: () => this.setState({ resourceDetail: r }) },
                                h(Icon, { name: "chevron", size: 17 })))) : h("p", { className: "muted" }, "No sample listings matched these filters.")) : h(Empty, { icon: "compass", title: "Your path starts here", detail: "Choose your needs on the left and select Find recommended resources." }))),
            h(Notice, null, "This is guided browsing, not diagnosis, clinical staging or emergency triage. Care stages are based on professional evaluation."));
    }
    renderKnowledge() {
        var _a, _b, _c, _d;
        const { knowledge, chatMessages, chatQuestion, chatLoading } = this.state;
        return h("div", { className: "page" },
            h(Heading, { eyebrow: "CAREGIVING KNOWLEDGE", title: "Knowledge assistant", subtitle: "Ask a question and explore source-linked information from the caregiving document library." }),
            h("div", { className: "panel mock-profile" },
                h("p", null, "The assistant automatically uses your authorized care profile and recent records when relevant. Conversation history and saved summaries provide context."),
                h("p", null, "If your account has multiple care recipients, include the person's name when asking about their care. Your question, recent messages, saved summary and retrieved tutorial excerpts may be sent to the AI provider. When you explicitly request translation of a dated care record, its displayed fields are sent to the configured AI for translation.")),
            h("div", { className: "knowledge-layout" },
                h(CollapsiblePanel, { id: "knowledge-library", title: "Knowledge library", className: "library-panel" },
                    h("div", { className: "library-head" },
                        h("div", { className: "quick-icon violet" },
                            h(Icon, { name: "book", size: 24 })),
                        h("p", null, "Start with practical caregiving topics.")),
                    h("div", { className: "topic-list" }, knowledge.map(g => h("button", { className: "topic-item", key: g.id, onClick: () => this.ask('Tell me about ' + g.title.toLowerCase(), 'tutorial', g.id) },
                        h("div", { className: "topic-icon" },
                            h(Icon, { name: "file", size: 17 })),
                        h("span", null,
                            h("strong", null, g.title),
                            h("small", null,
                                g.topic,
                                " \u00B7 ",
                                g.stage)),
                        h(Icon, { name: "chevron", size: 15 })))),
                    h("div", { className: "tutorial-sources" },
                        h("strong", null, "Research tutorials \u00B7 original papers"),
                        knowledge.filter(g => /^https:\/\//.test(g.source)).map(g => h("div", { key: g.id },
                            h("p", null, g.title),
                            h("a", { href: g.source, target: "_blank", rel: "noopener noreferrer" }, "Read original paper \u2197")))),
                    h("div", { className: "library-note" },
                        h(Icon, { name: "shield", size: 17 }),
                        h("span", null, "Starter library contains demonstration documents that have not received clinical review."))),
                h("div", { className: "panel chat-panel" },
                    h("div", { className: "chat-top" },
                        h("div", { className: "chat-avatar" },
                            h(Icon, { name: "sparkles", size: 23 })),
                        h("div", null,
                            h("strong", null, "CareBridge Knowledge Assistant"),
                            h("span", null,
                                h("i", null),
                                " Care guidance and conversation")),
                        h(Badge, { variant: "neutral" }, "AI assistant"),
                        h("button", { className: "btn btn-outline micro", disabled: chatLoading, onClick: () => this.setState({ clearChatConfirm: !this.state.clearChatConfirm }) }, "Clear chat")),
                    this.state.clearChatConfirm && h("div", { className: "chat-clear-confirm" },
                        h("span", null, "Clear this chat? Your saved long-term summary will remain."),
                        h("button", { className: "btn btn-primary micro", disabled: chatLoading, onClick: () => this.clearChat() }, "Confirm clear"),
                        h("button", { className: "btn btn-outline micro", onClick: () => this.setState({ clearChatConfirm: false }) }, "Cancel")),
                    h("div", { className: "chat-history" },
                        chatMessages.map((m, i) => { var _a; return h("div", { key: i, className: 'chat-row ' + m.who },
                            h("div", { className: "chat-speaker" }, m.who === 'assistant' ? h(Icon, { name: "sparkles", size: 16 }) : ((_a = this.state.user) === null || _a === void 0 ? void 0 : _a.name.charAt(0)) || 'U'),
                            h("div", { className: "chat-bubble" },
                                h("div", { className: "chat-text" }, m.text),
                                m.who === 'user' && this.state.user && h("button", { className: "btn btn-outline micro", onClick: () => this.draftFromMessage(m.text) }, "Prepare care record"),
                                m.log_draft && h(CareLogDraftCard, { draft: m.log_draft, onRefresh: () => this.refreshPrivate() }),
                                m.tool_result && h(ChatToolResult, { result: m.tool_result, language: m.tool_language || this.state.language, onRefresh: () => this.refreshPrivate() }),
                                m.documents && m.documents.length > 0 && h("details", { className: "knowledge-documents" },
                                    h("summary", null, "View knowledge document text"),
                                    m.documents.map(d => h("div", { key: d.id, className: "knowledge-document" },
                                        h("strong", null, d.title),
                                        d.demo && h("p", null, "Demonstration document, not clinically reviewed."),
                                        h("p", null, d.body)))),
                                m.mode === 'clarification' && m.clarification_step && h("div", { className: "retrieval-note" },
                                    h("span", null, "Follow-up"),
                                    " ",
                                    m.clarification_step,
                                    "/3"),
                                m.translated_previous && h("div", { className: "retrieval-note" }, "Translated from the previous answer; sources shown are carried over."),
                                m.memory_saved === true && h("div", { className: "retrieval-note" }, "Long-term summary saved"),
                                m.memory_saved === false && h("div", { className: "retrieval-note" }, "Could not save long-term summary"),
                                m.context && h("div", { className: "retrieval-note" },
                                    m.context.recipient_name && h("span", null,
                                        m.context.recipient_name,
                                        " \u00B7 "),
                                    "Care stage: ",
                                    m.context.stage,
                                    " \u00B7 ",
                                    h("span", null, "Recent logs used:"),
                                    " ",
                                    m.context.log_count,
                                    " ",
                                    m.context.log_dates.join(', ')),
                                m.citations && m.citations.length > 0 && h("div", { className: "citation-list" },
                                    h("div", { className: "citation-title" }, "RETRIEVED SOURCES"),
                                    m.citations.map(c => h("span", { className: "citation-chip", key: c.id },
                                        h(Icon, { name: "book", size: 12 }),
                                        " [",
                                        c.id,
                                        "] ",
                                        c.title,
                                        " ",
                                        c.demo ? '(demo)' : '',
                                        /^https:\/\//.test(c.source) && h("a", { href: c.source, target: "_blank", rel: "noopener noreferrer" }, " Read original source"))),
                                    h("span", { className: "retrieval-note" }, m.mode === 'translation_llm' ? 'Sources from the previous answer' : m.mode === 'knowledge_search_llm' ? 'LLM generated from knowledge database documents' : m.mode === 'knowledge_search' ? 'Knowledge database document text' : m.mode === 'rag_llm' ? 'LLM generated with retrieved context' : m.mode === 'embedding_retrieval' ? 'Local BGE-M3 semantic retrieval' : 'Offline retrieval excerpts (LLM not configured)')))); }),
                        chatLoading && h("div", { className: "chat-row assistant" },
                            h("div", { className: "chat-speaker" },
                                h(Icon, { name: "sparkles", size: 16 })),
                            h("div", { className: "chat-bubble thinking" },
                                "Thinking ",
                                h("span", { className: "dots" }, "\u25CF \u25CF \u25CF")))),
                    h("div", { className: "chat-quick" },
                        ((_b = (_a = this.activeCircle()) === null || _a === void 0 ? void 0 : _a.patient) === null || _b === void 0 ? void 0 : _b.synthetic) && DEMO_QUESTIONS[((_d = (_c = this.activeCircle()) === null || _c === void 0 ? void 0 : _c.patient) === null || _d === void 0 ? void 0 : _d.needs) || ''] && h("button", { onClick: () => { var _a, _b; return this.ask(DEMO_QUESTIONS[((_b = (_a = this.activeCircle()) === null || _a === void 0 ? void 0 : _a.patient) === null || _b === void 0 ? void 0 : _b.needs) || '']); }, disabled: chatLoading }, "Try the family care question"),
                        ['How can I improve home safety?', 'Tips for repeated questions', 'How can caregivers avoid burnout?'].map(q => h("button", { key: q, onClick: () => this.ask(q, 'tutorial'), disabled: chatLoading }, q))),
                    h("form", { className: "chat-compose", onSubmit: (e) => { e.preventDefault(); this.ask(); } },
                        h("input", { placeholder: "Ask a caregiving question...", value: chatQuestion, onChange: (e) => this.setState({ chatQuestion: e.target.value }) }),
                        h("button", { type: "submit", disabled: chatLoading || !chatQuestion.trim(), "aria-label": "Send" },
                            h(Icon, { name: "arrow", size: 19 }))),
                    h("div", { className: "chat-disclaimer" }, "Information only \u00B7 No diagnosis or prescriptions \u00B7 Seek professional help for urgent concerns"))));
    }
    activeCircle() { return this.state.circles.find(c => c.id === this.state.activeCircleId) || null; }
    renderLock(title) { return h("div", { className: "panel lock-panel" },
        h("div", { className: "lock-icon" },
            h(Icon, { name: "shield", size: 30 })),
        h("h2", null, title),
        h("p", null, "Create a free account or sign in to manage your shared care information. Your data is private to circle members."),
        h("button", { className: "btn btn-primary", onClick: () => this.setState({ loginOpen: true }) },
            "Sign in to continue ",
            h(Icon, { name: "arrow", size: 16 }))); }
    renderCirclePicker() { return h("div", { className: "circle-picker" }, this.state.circles.map(c => h("button", { className: 'circle-pill ' + (c.id === this.state.activeCircleId ? 'selected' : ''), key: c.id, onClick: () => this.setState({ activeCircleId: c.id }) }, c.name))); }
    renderCircles() {
        const { user, newCircleName, recipientName, circleStage, inviteEmail, taskName, taskDate } = this.state;
        const circle = this.activeCircle();
        return h("div", { className: "page" },
            h(Heading, { eyebrow: "SHARED CARE", title: "Care Circles", subtitle: "Coordinate care, divide responsibilities and stay connected with people you trust." }),
            !user ? this.renderLock('Your care circle, your team') : h("div", null,
                h("div", { className: "circles-top" },
                    h("div", null,
                        h(SectionTitle, { title: "Your care teams", label: "Only invited registered members can access a circle." }),
                        this.renderCirclePicker())),
                h("div", { className: "care-grid" },
                    h("div", { className: "panel care-main" }, circle ? h("div", null,
                        h("div", { className: "circle-heading" },
                            h("div", { className: "quick-icon mint" },
                                h(Icon, { name: "users", size: 23 })),
                            h("div", null,
                                h("h2", null, circle.name),
                                h("p", null,
                                    circle.recipient_name || 'Care recipient not specified',
                                    " \u00B7 ",
                                    circle.stage))),
                        h("div", { className: "member-avatars" }, circle.members.map(m => h("div", { className: "member-tag", key: m.id },
                            h("span", null, m.name.slice(0, 1)),
                            m.name,
                            " ",
                            h("small", null,
                                "\u00B7 ",
                                m.role)))),
                        h("div", { className: "soft-divider" }),
                        h(SectionTitle, { title: "Shared tasks", label: "Keep track of the next care activities." }),
                        h("form", { className: "inline-task-form", onSubmit: (e) => { e.preventDefault(); this.addTask(); } },
                            h("input", { placeholder: "New task (e.g. prepare appointment notes)", value: taskName, onChange: (e) => this.setState({ taskName: e.target.value }), required: true }),
                            h("input", { type: "date", value: taskDate, onChange: (e) => this.setState({ taskDate: e.target.value }) }),
                            h("button", { className: "btn btn-primary", type: "submit" },
                                h(Icon, { name: "plus", size: 15 }),
                                " Add")),
                        h("div", { className: "task-list" }, circle.tasks.map(t => h("button", { className: 'task-row ' + (t.done ? 'done' : ''), key: t.id, onClick: () => this.toggleTask(t) },
                            h("span", { className: "check-box" }, t.done && h(Icon, { name: "check", size: 14 })),
                            h("span", null, t.title),
                            h("small", null, t.due_date || 'No due date')))),
                        circle.tasks.length === 0 && h(Empty, { icon: "clipboard", title: "No tasks yet", detail: "Create your first shared care task above." })) : h(Empty, { icon: "users", title: "Create a care circle", detail: "Start by creating a private space for your care team." })),
                    h("div", { className: "care-side" },
                        h("div", { className: "panel small-panel" },
                            h(SectionTitle, { title: "Create a circle" }),
                            h(Field, { label: "Circle name" },
                                h("input", { placeholder: "e.g. My Family Care Team", value: newCircleName, onChange: (e) => this.setState({ newCircleName: e.target.value }) })),
                            h(Field, { label: "Care recipient (nickname only)" },
                                h("input", { placeholder: "Optional nickname", value: recipientName, onChange: (e) => this.setState({ recipientName: e.target.value }) })),
                            h(Field, { label: "Clinician-assessed stage" },
                                h("select", { value: circleStage, onChange: (e) => this.setState({ circleStage: e.target.value }) },
                                    STAGES.map(v => h("option", { key: v }, v)),
                                    h("option", null, "Not specified"))),
                            h("button", { className: "btn btn-primary wide", onClick: () => this.createCircle(), disabled: !newCircleName.trim() },
                                h(Icon, { name: "plus", size: 16 }),
                                " Create Care Circle")),
                        circle && h("div", { className: "panel small-panel" },
                            h(SectionTitle, { title: "Invite registered member", label: "Add an existing account by email." }),
                            h(Field, { label: "Member email" },
                                h("input", { placeholder: "person@example.com", value: inviteEmail, onChange: (e) => this.setState({ inviteEmail: e.target.value }) })),
                            h("button", { className: "btn btn-outline wide", onClick: () => this.addMember(), disabled: !inviteEmail.trim() },
                                h(Icon, { name: "users", size: 16 }),
                                " Add member"))))),
            h(Notice, { kind: "warning" }, "This is a prototype, not a clinical record system. Do not enter real patient names, diagnoses, or sensitive medical data in the demo."));
    }
    renderLogs() {
        const { user, logDate, logMood, logMeals, logVitals, logBehaviors, logActivities, logNotes } = this.state;
        const circle = this.activeCircle();
        return h("div", { className: "page" },
            h(Heading, { eyebrow: "DAILY CARE TRACKING", title: "Daily care logs", subtitle: "Record day-to-day observations and share a clear, organized update with your care circle." }),
            !user ? this.renderLock('Keep daily care notes together') : h("div", null,
                this.renderCirclePicker(),
                circle ? h("div", { className: "logs-layout" },
                    h("div", { className: "panel log-form" },
                        h(SectionTitle, { title: "New daily entry", label: 'For ' + circle.name }),
                        h("div", { className: "form-grid-two" },
                            h(Field, { label: "Date" },
                                h("input", { type: "date", value: logDate, onChange: (e) => this.setState({ logDate: e.target.value }) })),
                            h(Field, { label: "General mood" },
                                h("select", { value: logMood, onChange: (e) => this.setState({ logMood: e.target.value }) }, ['Calm', 'Content', 'Restless', 'Tired', 'Uncertain', 'Other'].map(v => h("option", { key: v, value: v }, v === 'Content' ? 'Content (mood)' : v))))),
                        h(Field, { label: "Meals & hydration" },
                            h("textarea", { rows: 2, placeholder: "Non-sensitive daily observations", value: logMeals, onChange: (e) => this.setState({ logMeals: e.target.value }) })),
                        h(Field, { label: "Vitals (optional, non-sensitive demo values)" },
                            h("textarea", { rows: 2, placeholder: "Optional demo readings; avoid real patient data", value: logVitals, onChange: (e) => this.setState({ logVitals: e.target.value }) })),
                        h(Field, { label: "Behaviour observations" },
                            h("textarea", { rows: 2, placeholder: "Non-diagnostic observations or triggers", value: logBehaviors, onChange: (e) => this.setState({ logBehaviors: e.target.value }) })),
                        h(Field, { label: "Daily activities" },
                            h("textarea", { rows: 2, placeholder: "Walk, games, conversation, rest...", value: logActivities, onChange: (e) => this.setState({ logActivities: e.target.value }) })),
                        h(Field, { label: "Additional notes" },
                            h("textarea", { rows: 3, placeholder: "Anything the care team should know (avoid sensitive clinical details in demo)", value: logNotes, onChange: (e) => this.setState({ logNotes: e.target.value }) })),
                        h("button", { className: "btn btn-primary wide", onClick: () => this.addLog() },
                            h(Icon, { name: "check", size: 17 }),
                            " Save care log")),
                    h("div", { className: "panel log-history" },
                        h(SectionTitle, { title: "Previous entries", label: circle.logs.length + ' notes in this circle' }),
                        circle.patient && h("div", { className: "agent-item" },
                            h("strong", null, "Care recipient profile"),
                            h("p", null,
                                circle.recipient_name,
                                " \u00B7 ",
                                circle.patient.age,
                                " \u00B7 ",
                                circle.stage),
                            h("p", null, circle.patient.background),
                            h("p", null, circle.patient.needs),
                            circle.patient.synthetic && h(Badge, { variant: "demo" }, "Fictional demo profile")),
                        circle.logs.map(l => h(LogHistoryEntry, { key: l.id, log: l, onRefresh: () => this.refreshPrivate() })),
                        !circle.logs.length && h(Empty, { icon: "file", title: "No entries yet", detail: "Add your first daily care log to see it here." }))) : h(Empty, { icon: "users", title: "No care circle selected", detail: "Create one from Care Circles before writing a care log." })),
            h(Notice, { kind: "warning" }, "Not a medical chart. Store only demonstration or non-sensitive information here until proper privacy, consent, access auditing and data protection measures are implemented."));
    }
    renderAdmin() {
        const { user, resources, adminOverview, newResourceName, newResourceCity, newResourceType, newResourceDescription, newGuideTitle, newGuideTopic, newGuideBody } = this.state;
        return h("div", { className: "page" },
            h(Heading, { eyebrow: "PLATFORM MANAGEMENT", title: "Admin console", subtitle: "Maintain the support directory, review pending listings and add knowledge documents." }),
            (user === null || user === void 0 ? void 0 : user.role) !== 'admin' ? this.renderLock('Administrator access required') : h("div", null,
                h("div", { className: "admin-stats" }, [['Users', (adminOverview === null || adminOverview === void 0 ? void 0 : adminOverview.users) || 0, 'users'], ['Resources', (adminOverview === null || adminOverview === void 0 ? void 0 : adminOverview.resources) || 0, 'building'], ['Verified', (adminOverview === null || adminOverview === void 0 ? void 0 : adminOverview.verified_resources) || 0, 'check'], ['Knowledge docs', (adminOverview === null || adminOverview === void 0 ? void 0 : adminOverview.knowledge_documents) || 0, 'book']].map(([label, value, icon]) => h("div", { className: "admin-stat", key: label },
                    h(Icon, { name: icon, size: 22 }),
                    h("strong", null, value),
                    h("span", null, label)))),
                h("div", { className: "admin-layout" },
                    h("div", { className: "panel admin-form" },
                        h(SectionTitle, { title: "Add support resource", label: "New entries start as unverified." }),
                        h(Field, { label: "Resource name" },
                            h("input", { value: newResourceName, onChange: (e) => this.setState({ newResourceName: e.target.value }), placeholder: "Official facility name" })),
                        h("div", { className: "form-grid-two" },
                            h(Field, { label: "City" },
                                h("input", { value: newResourceCity, onChange: (e) => this.setState({ newResourceCity: e.target.value }), placeholder: "City" })),
                            h(Field, { label: "Resource type" },
                                h("select", { value: newResourceType, onChange: (e) => this.setState({ newResourceType: e.target.value }) }, ['Clinic', 'Day Care', 'Community Support', 'Home Care', 'Respite Care'].map(v => h("option", { key: v }, v))))),
                        h(Field, { label: "Description" },
                            h("textarea", { rows: 3, value: newResourceDescription, onChange: (e) => this.setState({ newResourceDescription: e.target.value }), placeholder: "Brief description and services" })),
                        h("button", { className: "btn btn-primary wide", disabled: !newResourceName.trim() || !newResourceCity.trim(), onClick: () => this.createResource() },
                            h(Icon, { name: "plus", size: 16 }),
                            " Add resource")),
                    h("div", { className: "panel admin-list" },
                        h(SectionTitle, { title: "Review resources", label: "Only independently checked, non-demo entries should be marked verified." }),
                        resources.map(r => h("div", { className: "admin-resource", key: r.id },
                            h("div", null,
                                h("strong", null, r.name),
                                h("small", null,
                                    r.city,
                                    " \u00B7 ",
                                    r.type)),
                            h(Badge, { variant: r.verified ? 'verified' : 'demo' }, r.demo ? 'Sample' : r.verified ? 'Verified' : 'Pending'),
                            !r.demo && h("button", { className: "btn btn-outline micro", onClick: () => this.verifyResource(r) }, r.verified ? 'Unverify' : 'Mark verified'))))),
                h("div", { className: "panel knowledge-admin" },
                    h(SectionTitle, { title: "Add a knowledge document", label: "Documents remain unreviewed until a separate clinical/source review process is completed." }),
                    h("div", { className: "form-grid-two" },
                        h(Field, { label: "Document title" },
                            h("input", { value: newGuideTitle, onChange: (e) => this.setState({ newGuideTitle: e.target.value }), placeholder: "Caregiving guide title" })),
                        h(Field, { label: "Topic" },
                            h("select", { value: newGuideTopic, onChange: (e) => this.setState({ newGuideTopic: e.target.value }) }, ['General', 'Communication', 'Safety', 'Sleep', 'Support', 'Planning'].map(v => h("option", { key: v }, v))))),
                    h(Field, { label: "Content" },
                        h("textarea", { rows: 3, value: newGuideBody, onChange: (e) => this.setState({ newGuideBody: e.target.value }), placeholder: "Paste reviewed source material; include bibliographic details in your final system." })),
                    h("button", { className: "btn btn-primary", onClick: () => this.createGuide(), disabled: !newGuideTitle.trim() || newGuideBody.length < 20 },
                        h(Icon, { name: "plus", size: 16 }),
                        " Add document"))));
    }
    renderLogin() {
        const { authMode, authName, authEmail, authPassword, authError, authInfo, showPassword, confirmPassword, resetToken, busy } = this.state;
        const recovery = authMode === 'forgot' || authMode === 'reset';
        const titles = { login: 'Welcome back', register: 'A little more support starts here', forgot: 'Forgot your password?', reset: 'Choose a new password' };
        const descriptions = { login: 'Sign in to your space for shared care.', register: 'Create an account and bring your care team together.', forgot: 'Enter your email and we will send you a reset link.', reset: 'Choose a strong password to keep your care space secure.' };
        return h("div", { className: "modal-backdrop auth-backdrop", onClick: () => this.closeAuth() },
            h("section", { className: "auth-modal", role: "dialog", "aria-modal": "true", "aria-labelledby": "auth-title", "aria-describedby": "auth-description", onClick: (e) => e.stopPropagation() },
                h("button", { className: "modal-x", "aria-label": "Close sign-in", onClick: () => this.closeAuth() },
                    h(Icon, { name: "close" })),
                h("aside", { className: "auth-story", "aria-label": "Welcome to CareBridge" },
                    h("div", { className: "auth-story-brand" },
                        h("div", { className: "brand-logo" },
                            h(Icon, { name: "heart", size: 24 })),
                        h("strong", null, "CareBridge")),
                    h("div", { className: "auth-story-art", "aria-hidden": "true" },
                        h("div", { className: "auth-orbit orbit-one" }),
                        h("div", { className: "auth-orbit orbit-two" }),
                        h("div", { className: "auth-glass-heart" },
                            h(Icon, { name: "heart", size: 70 })),
                        h("span", { className: "auth-art-spark" },
                            h(Icon, { name: "sparkles", size: 22 }))),
                    h("div", { className: "eyebrow" }, "A LITTLE SUPPORT, EVERY DAY"),
                    h("h2", null,
                        "Care feels better,",
                        h("br", null),
                        "together."),
                    h("p", null, "A calmer space to find guidance, share the little things, and care as a team."),
                    h("div", { className: "auth-story-note" },
                        h(Icon, { name: "users", size: 20 }),
                        h("span", null,
                            "Your care circle.",
                            h("br", null),
                            h("strong", null, "One place to feel supported.")))),
                h("div", { className: "auth-content" },
                    h("span", { className: "auth-welcome eyebrow" }, "YOUR CARE COMPANION"),
                    h("h2", { id: "auth-title" }, titles[authMode]),
                    h("p", { id: "auth-description" }, descriptions[authMode]),
                    !recovery && h("div", { className: "auth-tabs", role: "group", "aria-label": "Account access" },
                        h("button", { type: "button", disabled: busy, "aria-pressed": authMode === 'login', className: authMode === 'login' ? 'active' : '', onClick: () => this.setState({ authMode: 'login', authError: '', authInfo: '' }) }, "Sign in"),
                        h("button", { type: "button", disabled: busy, "aria-pressed": authMode === 'register', className: authMode === 'register' ? 'active' : '', onClick: () => this.setState({ authMode: 'register', authError: '', authInfo: '' }) }, "Register")),
                    authError && h("div", { className: "auth-error", role: "alert" },
                        h(Icon, { name: "info", size: 17 }),
                        h("span", null, authError)),
                    authInfo && h("div", { className: "auth-info", role: "status" },
                        h(Icon, { name: "check", size: 17 }),
                        h("span", null, authInfo)),
                    h("form", { onSubmit: (e) => { e.preventDefault(); recovery ? this.recoverPassword() : this.auth(); }, "aria-busy": busy },
                        authMode === 'register' && h(Field, { label: "Full name" },
                            h("input", { required: true, autoComplete: "name", maxLength: 100, minLength: 2, value: authName, onChange: (e) => this.setState({ authName: e.target.value }), placeholder: "Your name" })),
                        authMode !== 'reset' && h(Field, { label: "Email address" },
                            h("input", { id: "auth-email", required: true, type: "email", autoComplete: "email", maxLength: 200, value: authEmail, onChange: (e) => this.setState({ authEmail: e.target.value }), placeholder: "you@example.com" })),
                        authMode !== 'forgot' && h(Field, { label: authMode === 'reset' ? 'New password' : 'Password' },
                            h("div", { className: "password-input" },
                                h("input", { id: "auth-password", required: true, type: showPassword ? 'text' : 'password', autoComplete: authMode === 'register' || authMode === 'reset' ? 'new-password' : 'current-password', value: authPassword, onChange: (e) => this.setState({ authPassword: e.target.value }), placeholder: authMode === 'login' ? 'Enter password' : 'At least 8 characters', minLength: authMode === 'login' ? 1 : 8, maxLength: authMode === 'reset' ? 128 : undefined }),
                                h("button", { type: "button", className: "icon-btn", "aria-label": showPassword ? 'Hide password' : 'Show password', "aria-pressed": showPassword, onClick: () => this.setState({ showPassword: !showPassword }) },
                                    h(Icon, { name: "eye", size: 18 })))),
                        authMode === 'reset' && h(Field, { label: "Confirm new password" },
                            h("input", { required: true, id: "auth-confirm-password", type: showPassword ? 'text' : 'password', autoComplete: "new-password", minLength: 8, maxLength: 128, value: confirmPassword, onChange: (e) => this.setState({ confirmPassword: e.target.value }), placeholder: "Enter your new password again" })),
                        authMode === 'login' && h("button", { type: "button", className: "forgot-password-link", disabled: busy, onClick: () => this.setState({ authMode: 'forgot', authPassword: '', authError: '', authInfo: '' }) }, "Forgot password?"),
                        h("button", { className: "btn btn-primary wide auth-submit", type: "submit", disabled: busy || (authMode === 'reset' && !resetToken) },
                            busy ? 'Please wait...' : authMode === 'forgot' ? 'Send reset link' : authMode === 'reset' ? 'Reset password' : authMode === 'login' ? 'Sign in' : 'Create account',
                            h(Icon, { name: "arrow", size: 17 }))),
                    !recovery && h("div", { className: "google-login-section" },
                        h("div", { className: "auth-divider" },
                            h("span", null, "or continue with Google")),
                        h("button", { type: "button", className: "social-btn google-btn", disabled: busy, onClick: () => this.socialSignIn('google') },
                            h(GoogleIcon, null),
                            "Continue with Google")),
                    recovery && h("button", { type: "button", className: "auth-back-link", disabled: busy, onClick: () => this.setState({ authMode: authMode === 'reset' ? 'forgot' : 'login', authPassword: '', confirmPassword: '', authError: '', authInfo: '', resetToken: '' }) }, authMode === 'reset' ? 'Request a new link' : 'Back to sign in'),
                    !recovery && h("details", { className: "demo-login" },
                        h("summary", null, "Just exploring? Try a demo account"),
                        h("div", { className: "demo-account-list" }, [['Caregiver demo', 'caregiver@demo.local'], ['Admin demo', 'admin@demo.local'], ['Sleep care family demo', 'family.sleep@demo.local'], ['Bathing care family demo', 'family.bathing@demo.local'], ['Repetition care family demo', 'family.repetition@demo.local']].map(([label, email]) => h("button", { key: email, disabled: busy, onClick: () => this.auth(email, 'Demo12345!') },
                            label,
                            h(Icon, { name: "arrow", size: 14 }))))),
                    h("div", { className: "modal-fineprint" },
                        h(Icon, { name: "shield", size: 13 }),
                        h("span", null, "For Capstone demonstration only. Do not upload real patient data.")))));
    }
    renderDetail() { const r = this.state.resourceDetail; if (!r)
        return null; return h("div", { className: "modal-backdrop", onClick: () => this.setState({ resourceDetail: null }) },
        h("div", { className: "detail-modal", onClick: (e) => e.stopPropagation() },
            h("button", { className: "modal-x", onClick: () => this.setState({ resourceDetail: null }) },
                h(Icon, { name: "close" })),
            h("div", { className: "resource-icon large" },
                h(Icon, { name: "building", size: 28 })),
            h(Badge, { variant: r.verified ? 'verified' : 'demo' }, r.demo ? 'Fictional sample listing' : r.verified ? 'Admin verified' : 'Verification pending'),
            h("h2", null, r.name),
            h("p", null, r.description),
            h("div", { className: "detail-lines" },
                h("div", null,
                    h(Icon, { name: "pin", size: 17 }),
                    h("span", null,
                        r.city,
                        " \u00B7 ",
                        r.address || 'Address not provided')),
                h("div", null,
                    h(Icon, { name: "heart", size: 17 }),
                    h("span", null,
                        r.type,
                        " \u00B7 ",
                        r.stage)),
                h("div", null,
                    h(Icon, { name: "file", size: 17 }),
                    h("span", null, r.source || 'Source not supplied'))),
            h(Notice, { kind: "warning" }, "Demo information is not a real referral. Verify official contact details independently before contacting a service."),
            h("button", { className: "btn btn-primary wide", onClick: () => this.setState({ resourceDetail: null }) }, "Close details"))); }
    render() { return h("div", { className: 'app-shell ' + (this.state.sidebarCollapsed ? 'sidebar-collapsed ' : '') + (this.state.sidebarOpen ? 'sidebar-open' : '') },
        this.state.sidebarOpen && h("button", { className: "sidebar-scrim", "aria-label": "Close navigation", onClick: () => { var _a; this.setState({ sidebarOpen: false }); (_a = document.getElementById('sidebar-toggle')) === null || _a === void 0 ? void 0 : _a.focus(); } }),
        this.renderSidebar(),
        h("div", { className: "main-area", "aria-hidden": this.state.loginOpen || this.state.sidebarOpen ? true : undefined },
            this.renderTopbar(),
            this.state.view === 'agent' && h(AgentPanel, { user: this.state.user, circles: this.state.circles, onLogin: () => this.setState({ loginOpen: true }), onRefresh: () => this.refreshPrivate() }),
            " ",
            this.state.view === 'overview' && this.renderOverview(),
            this.state.view === 'resources' && this.renderResources(),
            this.state.view === 'navigator' && this.renderNavigator(),
            this.state.view === 'knowledge' && this.renderKnowledge(),
            this.state.view === 'circles' && this.renderCircles(),
            this.state.view === 'logs' && this.renderLogs(),
            this.state.view === 'admin' && this.renderAdmin(),
            h("div", { className: "language-note" }, "Language changes the interface. Resource descriptions, knowledge documents, user entries and assistant answers remain in their original language."),
            h("footer", { className: "footer" },
                "\u00A9 2026 CareBridge Academic Prototype ",
                h("span", null, "Designed for dementia care support \u00B7 Not a medical device"))),
        this.state.loginOpen && this.renderLogin(),
        this.renderDetail(),
        this.state.toast && h("div", { className: 'toast ' + this.state.toast.type, role: "alert" },
            this.state.toast.type === 'error' ? h(Icon, { name: "info", size: 18 }) : h(Icon, { name: "check", size: 18 }),
            h("span", null, this.state.toast.message),
            h("button", { onClick: () => this.setState({ toast: null }) },
                h(Icon, { name: "close", size: 15 })))); }
}
ReactDOM.render(h(App, null), document.getElementById('root'));
