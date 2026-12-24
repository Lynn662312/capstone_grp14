"use strict";
const h = (type, props, ...children) => {
    if (typeof type === 'string') {
        props = { ...props };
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
    zh: { 'Translation': '译文', 'Original record': '原始记录', 'Record ID': '记录编号', 'Identified needs:': '识别到的需求：', 'Most recent recorded observations; not a clinical summary or diagnosis.': '以下为近期记录，不是临床摘要或诊断。', 'Keyword matches from your question and selected records; not a diagnosis.': '根据问题和所选记录匹配的关键词，不构成诊断。', 'Counts reflect keyword mentions in at most 30 records, not symptom frequency or a clinical trend.': '计数只表示最多 30 条记录中关键词出现的次数，不代表症状频率或临床趋势。', 'Confirm current availability, fees, and care suitability directly with each provider.': '请直接与各服务机构确认最新空位、费用及照护适配性。', mood: '情绪', meals: '饮食', behaviors: '行为', activities: '活动', notes: '备注', sleep: '睡眠', communication: '沟通', repetition: '重复提问', bathing: '洗澡', eating: '饮食', safety: '安全', wandering: '走失', agitation: '焦躁', toileting: '如厕', support: '照护支持' },
    ms: { 'Translation': 'Terjemahan', 'Original record': 'Rekod asal', 'Record ID': 'ID rekod', 'Identified needs:': 'Keperluan dikenal pasti:', 'Most recent recorded observations; not a clinical summary or diagnosis.': 'Pemerhatian terkini yang direkodkan; bukan ringkasan klinikal atau diagnosis.', 'Keyword matches from your question and selected records; not a diagnosis.': 'Padanan kata kunci daripada soalan dan rekod; bukan diagnosis.', 'Counts reflect keyword mentions in at most 30 records, not symptom frequency or a clinical trend.': 'Kiraan menunjukkan sebutan dalam sehingga 30 rekod, bukan kekerapan gejala atau trend klinikal.', 'Confirm current availability, fees, and care suitability directly with each provider.': 'Sila sahkan kekosongan, yuran dan kesesuaian penjagaan terus dengan penyedia perkhidmatan.', mood: 'Emosi', meals: 'Makanan', behaviors: 'Tingkah laku', activities: 'Aktiviti', notes: 'Catatan', sleep: 'tidur', communication: 'komunikasi', repetition: 'soalan berulang', bathing: 'mandi', eating: 'makan', safety: 'keselamatan', wandering: 'merayau', agitation: 'gelisah', toileting: 'tandas', support: 'sokongan' }
};
const STAGES = ['Mild', 'Moderate', 'Severe'];
const NEEDS = ['General support', 'Finding services', 'Daily care', 'Safety at home', 'Caregiver wellbeing'];
const TODAY = new Date().toISOString().slice(0, 10);
const SUGGESTED_CARE_QUESTIONS = { sleep: 'My family member wakes repeatedly at night. What care can I try?', bathing: 'My family member refuses bathing. How can I help?', repetition: 'My family member asks the same question repeatedly. How should I respond?' };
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
    cloudChat: ['M6.4 17.6h-.8a4.1 4.1 0 0 1-.3-8.2 5.2 5.2 0 0 1 10-1.4 4.8 4.8 0 1 1 3.5 9.6h-7.3L6.4 21v-3.4z', 'M8.5 12.8h.1m3.4 0h.1m3.4 0h.1'],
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
    edit: ['M12 20h9', 'M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z'],
    trash: ['M3 6h18', 'M8 6V4h8v2', 'M19 6l-1 14H6L5 6', 'M10 11v6', 'M14 11v6'],
    home: ['M3 10.5 12 3l9 7.5', 'M5 9v11a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9'],
    user: ['M20 21a8 8 0 0 0-16 0', 'M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10'],
    globe: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20', 'M2 12h20', 'M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z'],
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
            h(Badge, { variant: r.verified ? 'verified' : 'neutral' }, r.verified ? 'Verified' : 'Community listing')),
        h("div", { className: "resource-type" }, r.type),
        h("h3", null, cleanDisplayLabel(r.name)),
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
    // An administrator's preview tab uses the demo caregiver's session.
    const token = sessionStorage.getItem('carebridge_preview_token') || localStorage.getItem('carebridge_token');
    const res = await fetch('/api' + path, { method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json', ...(token ? { 'Authorization': 'Bearer ' + token } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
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
                h("strong", null, cleanDisplayLabel(item.title || item.name || item.date)),
                item.type && h("p", null,
                    // A stage left blank was not published, so it is left out rather than shown empty.
                    [item.city, item.type, item.stage].filter(Boolean).flatMap((part, i) => i ? [" \u00B7 ", part] : [part])),
                item.sample_label ? h("p", null, h(Badge, { variant: 'demo' }, item.sample_label))
                    : item.demo !== undefined && h("p", null,
                        h(Badge, { variant: item.verified ? 'verified' : 'neutral' }, item.verified ? 'Verified listing' : 'Directory listing')),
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
                        cleanDisplayLabel(l.created_by_name))),
                h(Badge, { variant: "neutral" }, l.mood || 'No mood'),
                l.entry_hash && h("span", { className: "hash-pill", title: "SHA-256 tamper-evident log digest" }, "SHA-256 " + String(l.entry_hash).slice(0, 10))),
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
            h(Notice, null, "Care guidance only: this assistant helps you explore care options and organise tasks, and does not provide clinical diagnosis or book appointments."),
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
                                h("strong", null, cleanDisplayLabel(item.title || item.name || item.date)),
                                item.type && h("p", null,
                                    [item.city, item.type, item.stage].filter(Boolean).flatMap((part, n) => n ? [" \u00B7 ", part] : [part])),
                                item.sample_label ? h("p", null, h(Badge, { variant: 'demo' }, item.sample_label))
                                    : item.demo !== undefined && item.kind !== 'tutorial' && h("p", null,
                                        h(Badge, { variant: item.verified ? 'verified' : 'neutral' }, item.verified ? 'Verified listing' : 'Directory listing')),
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
// Page URLs mirror the REST resources in docs/API_CONTRACT.md, without the
// /api prefix, so each page can be refreshed, bookmarked and shared.
const VIEW_PATHS = { overview: '/', agent: '/agent', resources: '/resources', navigator: '/navigation', knowledge: '/knowledge', schedule: '/schedule', circles: '/circles', logs: '/care-logs', privacy: '/privacy', admin: '/admin', chat: '/chat', profile: '/profile' };
const VIEW_TITLES = { overview: 'Home', agent: 'Care Agent', resources: 'Find support', navigator: 'Care navigator', knowledge: 'Care guides', schedule: 'Care schedule', circles: 'Care circles', logs: 'Daily care logs', privacy: 'Privacy & security', admin: 'Admin console', chat: 'Chat', profile: 'My profile' };
function routeFromPath(pathname) {
    const parts = pathname.split('/').filter(Boolean).map(decodeURIComponent);
    const numeric = (value) => /^[0-9]+$/.test(value || '') ? Number(value) : null;
    if (!parts.length) return { view: 'overview' };
    if (parts[0] === 'resources' && parts.length === 2) return { view: 'resources', resourceId: parts[1] };
    if (parts[0] === 'circles' && parts.length === 2 && numeric(parts[1])) return { view: 'circles', circleId: numeric(parts[1]) };
    if (parts[0] === 'circles' && parts.length === 3 && parts[2] === 'logs' && numeric(parts[1])) return { view: 'logs', circleId: numeric(parts[1]) };
    if (parts[0] === 'chat' && parts.length === 2 && /^[a-f0-9]{32}$/.test(parts[1])) return { view: 'chat', chatId: parts[1] };
    if (parts[0] === 'knowledge' && parts.length === 2 && (numeric(parts[1]) || /^METHOD-\d{3}$/.test(parts[1]))) return { view: 'knowledge', articleId: numeric(parts[1]) || parts[1] };
    if (parts[0] === 'admin' && parts.length === 2 && ['questions', 'guides', 'services', 'security', 'admins'].includes(parts[1])) return { view: 'admin', adminSection: parts[1] };
    // The guide editor: /admin/guides/new and /admin/guides/{id}.
    if (parts[0] === 'admin' && parts.length === 3 && parts[1] === 'guides' && (parts[2] === 'new' || numeric(parts[2]))) return { view: 'admin', adminSection: 'guides/' + parts[2] };
    // The listing editor: /admin/services/new and /admin/services/{id}.
    if (parts[0] === 'admin' && parts.length === 3 && parts[1] === 'services' && (parts[2] === 'new' || numeric(parts[2]))) return { view: 'admin', adminSection: 'services/' + parts[2] };
    const view = parts.length === 1 && Object.keys(VIEW_PATHS).find(key => VIEW_PATHS[key] === '/' + parts[0]);
    return view ? { view } : { view: 'overview', unknown: true };
}
function pathForState(state) {
    if (state.resourceDetail) return '/resources/' + encodeURIComponent(state.resourceDetail.id);
    if (state.view === 'circles' && state.activeCircleId) return '/circles/' + state.activeCircleId;
    if (state.view === 'logs' && state.activeCircleId) return '/circles/' + state.activeCircleId + '/logs';
    if (state.view === 'chat' && state.user && state.activeChatId) return '/chat/' + state.activeChatId;
    if (state.view === 'knowledge' && state.knowledgeArticleId) return '/knowledge/' + state.knowledgeArticleId;
    if (state.view === 'admin' && state.adminSection && state.adminSection !== 'overview') return '/admin/' + state.adminSection;
    return VIEW_PATHS[state.view] || '/';
}
// The care-guide list keeps its page, topic and search in the query string,
// e.g. /knowledge?topic=Communication&page=2, so each page can be shared.
function queryForState(state) {
    if (state.view !== 'knowledge' || state.knowledgeArticleId) return '';
    const params = new URLSearchParams();
    if (state.knowledgeTopic) params.set('topic', state.knowledgeTopic);
    if (state.knowledgeQuery) params.set('q', state.knowledgeQuery);
    if (state.knowledgePage > 1) params.set('page', String(state.knowledgePage));
    const query = params.toString();
    return query ? '?' + query : '';
}
const GUIDES_PER_PAGE = 12;
const capitalise = (text) => text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
const SOURCE_TYPE_LABELS = { caregiver_guidance: 'Caregiver guidance', peer_reviewed_review: 'Peer-reviewed review', related_research: 'Related research' };
const sourceHost = (url) => {
    try {
        return /^https:\/\//i.test(url) ? new URL(url).hostname.replace(/^www\./, '') : '';
    }
    catch (_e) {
        return '';
    }
};
// Care guides are every document the assistant answers from: the care methods
// (local vector search), the tutorial library in the knowledge database (used
// when vector search is off) and guides an administrator published. Their
// text is shown exactly as provided.
function careGuides(careMethods, knowledge) {
    const fromKnowledge = (k) => ({
        kind: 'knowledge', id: k.id, title: k.title, topic: k.topic, teaser: k.body, doc: k,
        searchText: [k.title, k.topic, k.body].join(' ').toLowerCase(),
        sourceLabel: (k.demo ? 'Tutorial library' : 'Published guide') + (sourceHost(k.source) ? ' \u00B7 Source: ' + sourceHost(k.source) : ''),
    });
    const published = knowledge.filter(k => !k.demo).sort((a, b) => b.id - a.id).map(fromKnowledge);
    // "Tutorial 05" sorts before "Tutorial 051", not between 059 and 060.
    const library = knowledge.filter(k => k.demo)
        .sort((a, b) => a.topic.localeCompare(b.topic) || a.title.localeCompare(b.title, undefined, { numeric: true })).map(fromKnowledge);
    const methods = careMethods.map(m => ({
        kind: 'method', id: m.id, title: m.title, topic: capitalise(m.category), teaser: m.care_steps[0] || '', doc: m,
        searchText: [m.title, m.category, m.suitable_when, ...m.symptom_tags, ...m.care_steps, m.seek_help].join(' ').toLowerCase(),
        sourceLabel: 'Source: ' + m.source.organization + (m.research.length ? ' \u00B7 ' + m.research.length + ' research paper' + (m.research.length === 1 ? '' : 's') : ''),
    }));
    return [...published, ...methods, ...library];
}
function pageNumbers(current, total) {
    const pages = new Set([1, total, current - 1, current, current + 1].filter(n => n >= 1 && n <= total));
    const sorted = [...pages].sort((a, b) => a - b);
    return sorted.flatMap((n, i) => i && n - sorted[i - 1] > 1 ? ['gap-' + n, n] : [n]);
}
class App extends React.Component {
    constructor() {
        super(...arguments);
        this.state = {
            profiles: [], profileId: '', tutorialCircleId: null, useLlm: false, view: 'overview', user: null, resources: [], knowledge: [], circles: [], activeCircleId: null,
            options: { cities: [], types: [] }, busy: false, loginOpen: false, authMode: 'login', authName: '', authEmail: '', authPassword: '',
            authProviders: { google: { enabled: false } }, authError: '', authInfo: '', showPassword: false, resetToken: '', confirmPassword: '',
            mfaRequired: false, mfaToken: '', mfaCode: '', authRestoring: false, pendingAction: '',
            chatSessions: [], chatSessionsStatus: 'idle', activeChatId: '', chatSessionLoading: '', renamingChatId: '', renameTitle: '', chatHistoryOpen: false, chatSidebarCollapsed: localStorage.getItem('carebridge_chat_sidebar') === 'collapsed',
            profileSecurity: null,
            publicStatus: 'loading',
            search: '', city: '', resourceType: '', stageFilter: '', resourceDetail: null,
            knowledgeArticleId: null, knowledgePage: 1, knowledgeTopic: '', knowledgeQuery: '', careMethods: [], researchPapers: {}, researchStatus: 'idle', adminSection: 'overview', adminPreview: typeof readAdminPreview === 'function' ? readAdminPreview() : null,
            navStage: 'Mild', navNeed: 'General support', navResult: null, navLoading: false,
            chatOpen: false, chatQuestion: '', chatMessages: [{ who: 'assistant', text: 'Hello! I can help you find relevant information from the caregiving knowledge base. Ask about daily routines, home safety, communication or caregiver support.' }], chatLoading: false, clearChatConfirm: false, signOutConfirm: null,
            newCircleName: '', recipientName: '', circleStage: 'Mild', inviteEmail: '',
            taskName: '', taskDate: '', logDate: TODAY, logMood: 'Calm', logMeals: '', logVitals: '', logBehaviors: '', logActivities: '', logNotes: '',
            adminOverview: null, toast: null, language: localStorage.getItem('carebridge_language') || 'en',
            mobileNavOpen: false
        };
        this.chatSessions = {};
        this.authFocusReturn = null;
        this.chatFocusReturn = null;
        this.detailFocusReturn = null;
        this.consumeResetFragment = () => {
            const resetToken = new URLSearchParams(window.location.hash.slice(1)).get('reset-password');
            if (resetToken) {
                window.history.replaceState({}, '', window.location.pathname + window.location.search);
                const valid = /^[A-Za-z0-9_-]{43}$/.test(resetToken);
                this.setState({ loginOpen: true, authMode: 'reset', authPassword: '', confirmPassword: '', authInfo: '', resetToken: valid ? resetToken : '', authError: valid ? '' : 'This reset link is invalid or has expired. Request a new link.' });
            }
        };
        this.restoreFromProvider = (e) => { if (e.persisted)
            this.setState({ busy: false }); };
        this.applyRoute = () => {
            const route = routeFromPath(window.location.pathname);
            const patch = { view: route.view, resourceDetail: null };
            if (route.view === 'admin') patch.adminSection = route.adminSection || 'overview';
            if (route.view === 'knowledge') {
                const query = new URLSearchParams(window.location.search);
                patch.knowledgeArticleId = route.articleId || null;
                if (!route.articleId) Object.assign(patch, { knowledgePage: Math.max(1, parseInt(query.get('page'), 10) || 1), knowledgeTopic: query.get('topic') || '', knowledgeQuery: query.get('q') || '' });
            }
            if (route.circleId) patch.activeCircleId = route.circleId;
            this.pendingResourceId = null;
            if (route.resourceId) {
                const resource = this.state.resources.find(r => String(r.id) === route.resourceId);
                if (resource) patch.resourceDetail = resource;
                else this.pendingResourceId = route.resourceId;
            }
            if (route.chatId && route.chatId !== this.state.activeChatId) {
                if (this.routeReady && this.state.user) this.openChatSession(route.chatId);
                else this.pendingChatId = route.chatId;
            }
            else if (route.view === 'chat' && !route.chatId && this.routeReady && this.state.user && this.state.activeChatId) this.newChat();
            if (route.unknown) window.history.replaceState(null, '', '/' + window.location.search + window.location.hash);
            this.applyingRoute = true;
            this.setState(patch, () => { this.applyingRoute = false; });
            if (route.view === 'navigator' && !this.state.navResult) this.runNavigation();
        };
        this.updateTitle = () => {
            const article = this.state.view === 'knowledge' && this.state.knowledgeArticleId && this.findGuide(this.state.knowledgeArticleId);
            const adminTitles = { questions: 'Unanswered questions', guides: 'Manage care guides', 'guides/new': 'New care guide', services: 'Service listings', 'services/new': 'New service listing', security: 'Security and audit', admins: 'Administrators' };
            const adminSection = this.state.adminSection || '';
            const adminTitle = adminTitles[adminSection] || (adminSection.startsWith('guides/') ? 'Edit care guide' : adminSection.startsWith('services/') ? 'Edit service listing' : '');
            const pageTitle = this.state.view === 'admin' && adminTitle ? adminTitle : VIEW_TITLES[this.state.view] || 'Home';
            document.title = (this.state.resourceDetail ? cleanDisplayLabel(this.state.resourceDetail.name) : article ? article.title : pageTitle) + ' \u00B7 CareBridge';
        };
        this.syncUrl = (replace) => {
            const path = pathForState(this.state) + queryForState(this.state);
            this.updateTitle();
            if (path === window.location.pathname + window.location.search) return;
            window.history[replace ? 'replaceState' : 'pushState'](null, '', path + window.location.hash);
        };
        this.keyboardNavigation = (e) => {
            if (e.key === 'Escape') {
                if (this.state.resourceDetail) this.setState({ resourceDetail: null });
                else if (this.state.chatOpen) this.closeChat();
                else if (this.state.loginOpen) this.closeAuth();
            }
            const dialog = document.querySelector('.detail-modal');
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
            if (this.state.user) {
                await api('/chat/sessions/' + id, 'DELETE').catch(() => { });
                this.setState(state => ({ chatSessions: state.chatSessions.filter(c => c.id !== id), activeChatId: '' }));
            }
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
        // A restored message never offers again to send its question to the team.
        return Array.isArray(data) ? data.filter((m) => m && (m.who === 'user' || m.who === 'assistant') && typeof m.text === 'string').slice(-30)
            .map(({ share, asked, flagOpen, shareKey, ...m }) => m) : [];
    }
    catch (_e) {
        return [];
    } }
    componentDidUpdate(_previousProps, previous) {
        if (this.state.view === 'knowledge' && this.state.knowledgeArticleId && this.state.researchStatus === 'idle') this.loadResearchPapers();
        const { user, tutorialCircleId, profileId, chatMessages, chatOpen, chatLoading, loginOpen, authMode, resourceDetail } = this.state;
        if (previous.user?.id === user?.id && previous.tutorialCircleId === tutorialCircleId &&
            previous.profileId === profileId && previous.chatMessages !== chatMessages) {
            try {
                sessionStorage.setItem(this.historyKey(user, tutorialCircleId, profileId), JSON.stringify(chatMessages.slice(-30)));
            }
            catch { }
        }
        if (!previous.loginOpen && loginOpen) {
            this.authFocusReturn = document.activeElement;
            window.scrollTo({ top: 0, behavior: 'instant' });
        }
        if (loginOpen && (!previous.loginOpen || previous.authMode !== authMode || previous.mfaRequired !== this.state.mfaRequired))
            requestAnimationFrame(() => (document.getElementById('auth-mfa-code') || document.getElementById('auth-email') || document.getElementById('auth-password'))?.focus());
        if (previous.loginOpen && !loginOpen) this.authFocusReturn?.focus();
        if (!previous.resourceDetail && resourceDetail) {
            this.detailFocusReturn = document.activeElement;
            requestAnimationFrame(() => document.querySelector('.detail-modal .modal-x')?.focus());
        }
        if (previous.resourceDetail && !resourceDetail) this.detailFocusReturn?.focus();
        document.body.style.overflow = resourceDetail ? 'hidden' : '';
        if (previous.user?.id !== user?.id) {
            // Never show one account's chat list to the next person on this device.
            this.setState({ chatSessions: [], chatSessionsStatus: 'idle', activeChatId: user ? this.storedChatId() : '', renamingChatId: '', profileSecurity: null });
            if (user && this.pendingChatId) { const pending = this.pendingChatId; this.pendingChatId = null; this.openChatSession(pending); }
        }
        if (user && this.state.chatSessionsStatus === 'idle' && (this.state.view === 'chat' || this.state.view === 'profile' || this.state.view === 'overview')) this.refreshChatSessions();
        if (user && this.state.view === 'profile' && !this.state.profileSecurity) this.loadProfileSecurity();
        if (this.state.view === 'chat' && (previous.chatMessages !== chatMessages || previous.chatLoading !== chatLoading || previous.view !== 'chat')) {
            const pageHistory = document.querySelector('.chat-page .chat-history');
            if (pageHistory) pageHistory.scrollTop = pageHistory.scrollHeight;
        }
        const guideMoved = previous.knowledgeArticleId !== this.state.knowledgeArticleId || previous.knowledgePage !== this.state.knowledgePage || previous.knowledgeTopic !== this.state.knowledgeTopic;
        if (this.routeReady && !this.applyingRoute && (previous.knowledge !== this.state.knowledge || previous.careMethods !== this.state.careMethods) && this.state.knowledgeArticleId) this.updateTitle();
        if (this.routeReady && !this.applyingRoute && previous.knowledgeQuery !== this.state.knowledgeQuery && !guideMoved && previous.view === this.state.view) this.syncUrl(true);
        this.enforceAdminView();
        if (this.routeReady && (guideMoved || previous.adminSection !== this.state.adminSection || previous.view !== this.state.view || previous.activeCircleId !== this.state.activeCircleId || previous.resourceDetail !== resourceDetail || previous.activeChatId !== this.state.activeChatId)) {
            // Choosing a page or opening details adds a history entry; the
            // automatic choice of a circle only corrects the current one.
            // Back/Forward already set the URL, so only the title follows.
            // Switching from one chat to another, or to a new chat, is navigation;
            // the first reply naming a new chat only corrects the current entry.
            const chatSwitch = previous.activeChatId !== this.state.activeChatId && !!previous.activeChatId && previous.user?.id === user?.id;
            if (this.applyingRoute) this.updateTitle();
            else this.syncUrl(previous.view === this.state.view && previous.adminSection === this.state.adminSection && previous.resourceDetail === resourceDetail && !chatSwitch && !guideMoved);
        }
        if (chatOpen && (!previous.chatOpen || previous.chatMessages !== chatMessages || previous.chatLoading !== chatLoading)) {
            const history = document.querySelector('#care-chat-panel .chat-history');
            if (history) history.scrollTop = history.scrollHeight;
        }
    }
    componentWillUnmount() { window.removeEventListener('popstate', this.applyRoute); window.removeEventListener('keydown', this.keyboardNavigation); window.removeEventListener('pageshow', this.restoreFromProvider); window.removeEventListener('hashchange', this.consumeResetFragment); document.body.style.overflow = ''; }
    async componentDidMount() {
        this.consumeResetFragment();
        window.addEventListener('keydown', this.keyboardNavigation);
        window.addEventListener('pageshow', this.restoreFromProvider);
        window.addEventListener('hashchange', this.consumeResetFragment);
        window.addEventListener('popstate', this.applyRoute);
        this.applyRoute();
        const params = new URLSearchParams(window.location.search);
        const authResult = params.get('auth'), authError = params.get('auth_error');
        if (authResult || authError) {
            params.delete('auth');
            params.delete('auth_error');
            const query = params.toString();
            window.history.replaceState({}, '', window.location.pathname + (query ? '?' + query : '') + window.location.hash);
        }
        if (authResult === 'success' || localStorage.getItem('carebridge_token'))
            this.setState({ authRestoring: true });
        // Load public content alongside sign-in: on a slow server, waiting for it
        // first left a signed-in user looking signed out for several seconds.
        const publicLoad = Promise.all([
            this.refreshPublic(),
            api('/auth/providers').then(authProviders => this.setState({ authProviders })).catch(() => { }),
            api('/mock-profiles').then(profiles => this.setState({ profiles })).catch(() => { }),
        ]);
        let signedIn = false;
        if (authResult === 'success') {
            try {
                await this.acceptSession(await api('/auth/social/session', 'POST', {}));
                signedIn = true;
            }
            catch (_e) {
                this.setState({ loginOpen: true, authError: 'Sign-in has expired. Please try again.' });
            }
        }
        else if (authError) {
            const messages = { unavailable: 'Social sign-in is currently unavailable. Please use email.', account_exists: 'This email already has an account. Please sign in with your existing method.', unverified_email: 'Please verify your email with your sign-in provider first.', provider_failed: 'Sign-in was cancelled or could not be completed. Please try again.' };
            this.setState({ loginOpen: true, authError: messages[authError] || messages.provider_failed });
        }
        if (!signedIn && localStorage.getItem('carebridge_token')) {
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
        else if (!signedIn) {
            this.setState({ chatMessages: this.loadHistory(null, null, '') });
        }
        this.setState({ authRestoring: false });
        this.routeReady = true;
        this.enforceAdminView();
        if (this.pendingChatId && this.state.user) { const pending = this.pendingChatId; this.pendingChatId = null; this.openChatSession(pending); }
        // Signed out, nothing above waits, so the page read from the URL may not be
        // in state yet; syncing now would rewrite /navigation to /. Sync once it is.
        this.setState({}, () => this.syncUrl(true));
        await publicLoad;
    }
    showToast(message, type = 'success') { this.setState({ toast: { message, type } }); }
    // Administrators have no care circles, logs or chats: caregiver pages open the
    // admin console instead, replacing the URL so Back does not loop.
    enforceAdminView() {
        const { user, view, loginOpen } = this.state;
        if (!this.routeReady || this.applyingRoute || loginOpen || user?.role !== 'admin' || !CAREGIVER_ONLY_VIEWS.includes(view)) return;
        this.applyingRoute = true;
        this.setState({ view: 'admin', adminSection: 'overview', chatOpen: false }, () => {
            this.applyingRoute = false;
            window.history.replaceState(null, '', '/admin');
            this.updateTitle();
        });
    }
    renderToast() {
        return this.state.toast && h("div", { className: 'toast ' + this.state.toast.type, role: "alert" },
            this.state.toast.type === 'error' ? h(Icon, { name: "info", size: 18 }) : h(Icon, { name: "check", size: 18 }),
            h("span", null, this.state.toast.message),
            h("button", { 'aria-label': 'Dismiss notification', onClick: () => this.setState({ toast: null }) },
                h(Icon, { name: "close", size: 15 })));
    }
    // Gives immediate feedback for a save: the button shows progress at once,
    // the result is reported as soon as the server confirms it, and the page
    // data refreshes afterwards instead of delaying the message.
    async runAction(key, save, successMessage) {
        if (this.state.pendingAction) return;
        this.setState({ pendingAction: key });
        try {
            const result = await save();
            this.setState({ pendingAction: '' });
            if (successMessage) this.showToast(successMessage);
            this.refreshPrivate();
            return result || true;
        }
        catch (err) {
            this.setState({ pendingAction: '' });
            this.showToast(err.message, 'error');
        }
    }
    actionLabel(key, idle, busy) { return this.state.pendingAction === key ? h("span", { className: "btn-progress", role: "status" }, busy) : idle; }
    async refreshPublic() {
        try {
            const [resources, knowledge, options, careMethods] = await Promise.all([api('/resources'), api('/knowledge'), api('/resources/options'), api('/care-methods')]);
            const pending = this.pendingResourceId && resources.find(r => String(r.id) === this.pendingResourceId);
            this.pendingResourceId = null;
            this.setState(pending ? { resources, knowledge, options, careMethods, publicStatus: 'ready', resourceDetail: pending } : { resources, knowledge, options, careMethods, publicStatus: 'ready' });
        }
        catch (err) {
            this.setState({ publicStatus: 'error' });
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
    changeView(view) {
        // A dropdown menu left open closes when another page opens.
        document.querySelectorAll('details.edition-menu[open]').forEach(menu => { menu.open = false; });
        const changed = view !== this.state.view || this.state.loginOpen;
        if (this.state.loginOpen) this.closeAuth();
        this.setState({ view, resourceDetail: null, knowledgeArticleId: null, mobileNavOpen: false }, () => {
            if (!changed) return;
            const heading = document.querySelector('.edition-main h1');
            if (heading) {
                heading.tabIndex = -1;
                heading.focus({ preventScroll: true });
            }
        });
        window.scrollTo({ top: 0, behavior: 'instant' });
        if (view === 'navigator' && !this.state.navResult) this.runNavigation();
    }
    async acceptSession(result) {
        localStorage.setItem('carebridge_token', result.token);
        this.setState({ user: result.user, loginOpen: false, authMode: 'login', authPassword: '', authEmail: '', authError: '', authInfo: '', showPassword: false, mfaRequired: false, mfaToken: '', mfaCode: '', busy: false, tutorialCircleId: null, profileId: '', chatMessages: this.loadHistory(result.user, null, '') });
        await this.refreshPrivate(result.user);
        this.showToast('Welcome, ' + cleanDisplayLabel(result.user.name) + '!');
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
    closeAuth() { this.setState({ loginOpen: false, authMode: 'login', authPassword: '', confirmPassword: '', resetToken: '', mfaRequired: false, mfaToken: '', mfaCode: '', authError: '', authInfo: '' }); }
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
        if (isRegister && secret !== this.state.confirmPassword) {
            this.setState({ authError: 'Passwords do not match.' });
            return;
        }
        if (this.state.busy)
            return;
        this.setState({ busy: true, authError: '' });
        try {
            const result = await api(isRegister ? '/auth/register' : '/auth/login', 'POST', isRegister ? { name: this.state.authName, email: address, password: secret } : { email: address, password: secret });
            if (!isRegister && result.mfa_required && result.mfa_token) {
                this.setState({ busy: false, mfaRequired: true, mfaToken: result.mfa_token, mfaCode: '', authPassword: '', authError: '', authInfo: 'Enter the 6-digit code from your authenticator app or an 8-character backup code.' });
                return;
            }
            await this.acceptSession(result);
        }
        catch (err) {
            this.setState({ busy: false, authError: err.message });
        }
    }
    async submitMfa() {
        const code = (this.state.mfaCode || '').trim();
        if (!code || !this.state.mfaToken) {
            this.setState({ authError: 'Enter your authenticator or backup code.' });
            return;
        }
        if (this.state.busy)
            return;
        this.setState({ busy: true, authError: '' });
        try {
            const result = await api('/auth/2fa/login', 'POST', { mfa_token: this.state.mfaToken, code });
            await this.acceptSession(result);
        }
        catch (err) {
            this.setState({ busy: false, authError: err.message });
        }
    }
    logout() { if (this.state.adminPreview && typeof endAdminPreview === 'function') return endAdminPreview(this); api('/auth/logout', 'POST', {}).catch(() => { }); localStorage.removeItem('carebridge_token'); this.setState({ user: null, circles: [], activeCircleId: null, tutorialCircleId: null, profileId: '', chatQuestion: '', chatMessages: this.loadHistory(null, null, ''), chatLoading: false, clearChatConfirm: false, view: 'overview', adminPreview: null }); this.showToast('Signed out.'); }
    // Signing out asks first, so a stray tap on the button does not end the session. "Stay signed
    // in" has focus, so pressing Enter by habit keeps you signed in. In the admin preview the
    // button only leaves the preview (the admin stays signed in), so it does not ask.
    requestSignOut(scope, action) {
        if (this.state.adminPreview && scope !== 'all') { this.setState({ mobileNavOpen: false }); return this.logout(); }
        this.signOutOpener = document.activeElement;
        this.signOutAction = action || (() => this.logout());
        this.setState({ signOutConfirm: scope || 'device' }, () => { if (this.signOutStay) this.signOutStay.focus(); });
    }
    cancelSignOut() {
        this.setState({ signOutConfirm: null }, () => {
            const opener = this.signOutOpener;
            if (opener && opener.isConnected && opener.getClientRects().length && getComputedStyle(opener).visibility === 'visible') opener.focus();
        });
    }
    confirmSignOut() {
        const action = this.signOutAction;
        this.setState({ signOutConfirm: null, mobileNavOpen: false }, () => action());
    }
    renderSignOutConfirm() {
        const scope = this.state.signOutConfirm;
        if (!scope) return null;
        const all = scope === 'all';
        const cancel = () => this.cancelSignOut();
        const onKeyDown = (event) => {
            if (event.key === 'Escape') { event.preventDefault(); cancel(); return; }
            if (event.key !== 'Tab') return;
            const buttons = Array.from(event.currentTarget.querySelectorAll('button'));
            const first = buttons[0], last = buttons[buttons.length - 1];
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        };
        return h('div', { className: 'modal-backdrop signout-backdrop', onClick: cancel },
            h('div', { className: 'detail-modal signout-modal', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'signout-title', 'aria-describedby': 'signout-text',
                onClick: (event) => event.stopPropagation(), onKeyDown },
                h('span', { className: 'signout-icon', 'aria-hidden': 'true' }, h(Icon, { name: 'logout', size: 22 })),
                h('h2', { id: 'signout-title' }, all ? 'Sign out of all devices?' : 'Sign out of CareBridge?'),
                h('p', { id: 'signout-text' }, all
                    ? 'Every phone and computer signed in to your account will need your email and password again.'
                    : 'You will need your email and password to sign in again.'),
                h('div', { className: 'signout-actions' },
                    h('button', { type: 'button', className: 'btn btn-outline', ref: (el) => { this.signOutStay = el; }, onClick: cancel }, 'Stay signed in'),
                    h('button', { type: 'button', className: 'btn btn-primary', onClick: () => this.confirmSignOut() },
                        h(Icon, { name: 'logout', size: 16 }), all ? 'Sign out everywhere' : 'Sign out'))));
    }
    // Suggestions follow the choices straight away, so what is shown always
    // matches what is selected. A slower earlier answer never replaces a newer one.
    async runNavigation(stage = this.state.navStage, need = this.state.navNeed) {
        this.setState({ navStage: stage, navNeed: need, navLoading: true });
        const current = () => this.state.navStage === stage && this.state.navNeed === need;
        try {
            const navResult = await api('/navigation?stage=' + encodeURIComponent(stage) + '&need=' + encodeURIComponent(need));
            if (current()) this.setState({ navResult });
        }
        catch (err) {
            this.showToast(err.message, 'error');
        }
        finally {
            if (current()) this.setState({ navLoading: false });
        }
    }
    // On a phone the suggestions sit below the questions; move between them and
    // put keyboard and screen reader focus where the eyes go.
    scrollNavigatorTo(id) {
        const target = document.getElementById(id);
        if (!target) return;
        target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
        target.focus({ preventScroll: true });
    }
    storedChatId() {
        const key = this.historyKey(this.state.user, this.state.tutorialCircleId, this.state.profileId) + ':conversation';
        if (this.chatSessions[key]) return this.chatSessions[key];
        try {
            const stored = sessionStorage.getItem(key);
            return stored && /^[a-f0-9]{32}$/.test(stored) ? stored : '';
        }
        catch (_e) {
            return '';
        }
    }
    setStoredChatId(id) {
        const key = this.historyKey(this.state.user, this.state.tutorialCircleId, this.state.profileId) + ':conversation';
        if (id) this.chatSessions[key] = id;
        else delete this.chatSessions[key];
        try {
            if (id) sessionStorage.setItem(key, id);
            else sessionStorage.removeItem(key);
        }
        catch (_e) { }
    }
    async refreshChatSessions() {
        if (!this.state.user) return;
        this.setState({ chatSessionsStatus: 'loading' });
        try {
            const chatSessions = await api('/chat/sessions');
            this.setState({ chatSessions, chatSessionsStatus: 'ready' }, () => this.saveUnsavedChat());
        }
        catch (err) {
            this.setState({ chatSessionsStatus: 'error' });
        }
    }
    async openChatSession(id) {
        if (this.state.chatLoading || !this.state.user) return;
        this.setState({ chatSessionLoading: id, chatHistoryOpen: false });
        try {
            const session = await api('/chat/sessions/' + id);
            const chatMessages = session.messages.map(m => m.role === 'user'
                ? { who: 'user', text: m.content }
                : { ...(m.data || {}), who: 'assistant', text: m.content });
            this.setStoredChatId(id);
            this.setState({ chatMessages, activeChatId: id, chatQuestion: '', chatSessionLoading: '', clearChatConfirm: false });
        }
        catch (err) {
            const local = id === this.storedChatId();
            this.setState({ chatSessionLoading: '', activeChatId: this.storedChatId() }, () => { if (local) this.saveUnsavedChat(); });
            if (!local) this.showToast(err.message, 'error');
        }
    }
    newChat() {
        if (this.state.chatLoading) return;
        const historyKey = this.historyKey(this.state.user, this.state.tutorialCircleId, this.state.profileId);
        this.setStoredChatId('');
        try {
            sessionStorage.removeItem(historyKey);
        }
        catch (_e) { }
        this.setState({ chatMessages: [], chatQuestion: '', activeChatId: '', clearChatConfirm: false, chatHistoryOpen: false },
            () => document.querySelector('.chat-page .chat-compose input, #care-chat-panel .chat-compose input')?.focus());
    }
    async saveUnsavedChat() {
        // A conversation kept only in this browser tab (for example one started
        // before chat history existed) is saved once so it appears in the list.
        const { user, chatMessages, chatLoading, chatSessions, chatSessionLoading, activeChatId } = this.state;
        // Only this tab's own conversation: a chat opened from a URL that no
        // longer exists (for example deleted on another device) is not re-saved.
        const id = this.storedChatId();
        if (!user || chatLoading || chatSessionLoading || this.savingChats || this.backfilledChat === id || !id || (activeChatId && activeChatId !== id) || chatSessions.some(c => c.id === id)) return;
        const turns = chatMessages.filter(m => (m.who === 'user' || m.who === 'assistant') && String(m.text || '').trim())
            .map(m => {
                const { who, text, ...data } = m;
                return who === 'user' ? { role: 'user', content: String(text).slice(0, 8000) }
                    : { role: 'assistant', content: String(text).slice(0, 8000), data: JSON.stringify(data).length > 50000 ? null : data };
            });
        if (!turns.some(t => t.role === 'user')) return;
        this.backfilledChat = id;
        try {
            let saved = null;
            for (let i = 0; i < turns.length; i += 4) saved = await api('/chat/sessions/' + id + '/messages', 'POST', { messages: turns.slice(i, i + 4) });
            if (saved) this.setState(state => ({ activeChatId: id, chatSessions: [saved, ...state.chatSessions.filter(c => c.id !== saved.id)] }));
        }
        catch (_e) { }
    }
    async saveChatTurn(id, question, reply) {
        const { who, text, share, asked, flagOpen, shareKey, ...data } = reply;
        let details = data;
        if (JSON.stringify(details).length > 50000) {
            const { documents, tool_result, log_draft, ...rest } = details;
            details = rest;
        }
        this.savingChats = (this.savingChats || 0) + 1;
        try {
            const saved = await api('/chat/sessions/' + id + '/messages', 'POST', { messages: [
                { role: 'user', content: question.slice(0, 8000) },
                { role: 'assistant', content: String(text || '').slice(0, 8000), data: details },
            ] });
            this.setState(state => ({ chatSessions: [saved, ...state.chatSessions.filter(c => c.id !== saved.id)] }));
        }
        catch (err) {
            this.showToast('This reply was not saved to your chat history: ' + err.message, 'error');
        }
        finally {
            this.savingChats -= 1;
        }
    }
    async renameChatSession(id) {
        const title = this.state.renameTitle.trim();
        if (!title) return this.setState({ renamingChatId: '' });
        try {
            const saved = await api('/chat/sessions/' + id, 'PATCH', { title });
            this.setState(state => ({ renamingChatId: '', chatSessions: state.chatSessions.map(c => c.id === id ? saved : c) }));
        }
        catch (err) {
            this.showToast(err.message, 'error');
        }
    }
    async deleteChatSession(chat) {
        if (!window.confirm('Delete the chat "' + chat.title + '"? This cannot be undone.')) return;
        try {
            await api('/chat/sessions/' + chat.id, 'DELETE');
            this.setState(state => ({ chatSessions: state.chatSessions.filter(c => c.id !== chat.id) }));
            if (chat.id === this.state.activeChatId) this.newChat();
            this.showToast('Chat deleted.');
        }
        catch (err) {
            this.showToast(err.message, 'error');
        }
    }
    async loadProfileSecurity() {
        this.setState({ profileSecurity: { status: 'loading' } });
        try {
            const twoFactor = await api('/auth/2fa/status');
            this.setState({ profileSecurity: { status: 'ready', ...twoFactor } });
        }
        catch (_e) {
            this.setState({ profileSecurity: { status: 'error' } });
        }
    }
    async ask(question, knowledgeId) {
        const text = (question || this.state.chatQuestion).trim();
        if (!text || this.state.chatLoading)
            return;
        const messages = this.state.chatMessages;
        let previousIndex = messages.length - 1;
        while (previousIndex >= 0 && (messages[previousIndex].who !== 'assistant' || !messages[previousIndex].text.trim()))
            previousIndex--;
        const previousAssistant = messages[previousIndex];
        const previousTool = associatedReadableTool(messages, previousIndex);
        const onlyCircleId = this.state.circles.length === 1 ? this.state.circles[0].id : null;
        const history = messages.map((message, index) => ({ message, index })).filter(({ message }) => message.text.trim()).slice(-6).map(({ message, index }) => {
            const tool = associatedReadableTool(messages, index);
            const circleId = tool?.circle_id || onlyCircleId;
            return {
                role: message.who === 'user' ? 'user' : 'assistant',
                content: message.text.slice(0, 8000),
                ...(message.who === 'assistant' && message.mode === 'clarification' ? { clarification_turn: true } : {}),
                ...(tool ? { tool_name: tool.tool, ...(circleId ? { tool_circle_id: circleId } : {}) } : {}),
            };
        });
        const conversationId = this.conversationId();
        if (this.state.activeChatId !== conversationId) this.setState({ activeChatId: conversationId });
        const requestToken = localStorage.getItem('carebridge_token');
        const requestCircle = this.state.tutorialCircleId;
        const requestProfile = this.state.profileId;
        this.setState((s) => ({ chatQuestion: '', chatLoading: true, chatMessages: [...s.chatMessages, { who: 'user', text }] }));
        try {
            const { useLlm } = this.state;
            const result = await api('/knowledge/ask', 'POST', {
                question: text, profile_id: requestProfile || null, knowledge_id: knowledgeId || null, circle_id: null,
                use_llm: useLlm, response_language: this.state.language, conversation_mode: 'auto', history,
                remember: !!this.state.user && useLlm, auto_personalize: useLlm, conversation_id: conversationId,
            });
            if (localStorage.getItem('carebridge_token') !== requestToken || this.state.tutorialCircleId !== requestCircle || this.state.profileId !== requestProfile)
                return;
            const translated = result.translated_previous;
            const reply = {
                who: 'assistant',
                text: result.answer,
                citations: translated ? previousAssistant?.citations || [] : result.citations,
                mode: result.mode,
                context: translated ? previousAssistant?.context : result.context,
                translated_previous: translated && !result.carried_tool_result,
                tool_replayed: !!result.carried_tool_result,
                tool_language: result.response_language,
                tool_result: result.carried_tool_result ? previousTool : result.tool_result,
                clarification_step: result.clarification_step,
                documents: translated ? previousAssistant?.documents : result.documents,
                memory_saved: result.memory_saved,
                log_draft: result.log_draft,
                // The offer to send a question no guide answers, and the question itself
                // for "This didn't answer my question". Neither is saved with the chat.
                share: result.share || null,
                asked: text,
                shareKey: conversationId + ':' + Date.now(),
            };
            this.setState(state => ({ chatLoading: false, chatMessages: [...state.chatMessages, reply] }));
            if (this.state.user) this.saveChatTurn(conversationId, text, reply);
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
        await this.runAction('circle', async () => {
            const circle = await api('/circles', 'POST', { name: this.state.newCircleName, recipient_name: this.state.recipientName, stage: this.state.circleStage });
            this.setState({ activeCircleId: circle.id, newCircleName: '', recipientName: '' });
        }, 'Care Circle created.');
    }
    async addMember() {
        const id = this.state.activeCircleId;
        if (!id)
            return;
        await this.runAction('member', async () => {
            await api('/circles/' + id + '/members', 'POST', { email: this.state.inviteEmail });
            this.setState({ inviteEmail: '' });
        }, 'Registered member added.');
    }
    async addTask() {
        const id = this.state.activeCircleId;
        if (!id)
            return;
        return this.runAction('task', async () => {
            await api('/circles/' + id + '/tasks', 'POST', { title: this.state.taskName, due_date: this.state.taskDate });
            this.setState({ taskName: '', taskDate: '' });
        }, 'Task added.');
    }
    async toggleTask(task) {
        // Tick the box at once; the server copy replaces it on refresh.
        const flip = (done) => this.setState(state => ({ circles: state.circles.map(c => ({ ...c, tasks: c.tasks.map(t => t.id === task.id ? { ...t, done } : t) })) }));
        flip(!task.done);
        try {
            await api('/tasks/' + task.id, 'PATCH', { done: !task.done });
            this.refreshPrivate();
        }
        catch (err) {
            flip(task.done);
            this.showToast(err.message, 'error');
        }
    }
    async addLog() {
        const id = this.state.activeCircleId;
        if (!id)
            return;
        await this.runAction('log', async () => {
            await api('/circles/' + id + '/logs', 'POST', { date: this.state.logDate, mood: this.state.logMood, meals: this.state.logMeals, vitals: this.state.logVitals, behaviors: this.state.logBehaviors, activities: this.state.logActivities, notes: this.state.logNotes });
            this.setState({ logMeals: '', logVitals: '', logBehaviors: '', logActivities: '', logNotes: '' });
        }, 'Care log saved.');
    }
    // Signed-in home: what needs attention now, and one click to each task.
    renderOverview() {
        const { resources, user, circles, chatSessions, chatSessionsStatus } = this.state;
        const firstName = user ? cleanDisplayLabel(user.name).split(' ')[0] : '';
        const now = new Date();
        const hour = now.getHours();
        const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
        const pad = (n) => String(n).padStart(2, '0');
        const today = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
        const openTasks = circles.flatMap(c => c.tasks.filter(t => !t.done).map(t => ({ ...t, circle: c })))
            .sort((a, b) => (a.due_date || '9999').localeCompare(b.due_date || '9999'));
        const overdue = openTasks.filter(t => t.due_date && t.due_date < today);
        const dueToday = openTasks.filter(t => t.due_date === today);
        const guideCount = this.guides().length;
        const lastLog = circles.flatMap(c => c.logs || []).map(l => l.date).sort().pop();
        const openCircle = (c) => this.setState({ activeCircleId: c.id }, () => this.changeView('circles'));
        const formatDue = (date) => {
            if (!date) return 'No due date';
            if (date === today) return 'Due today';
            if (date < today) return 'Overdue \u00B7 ' + date;
            return 'Due ' + date;
        };
        const stat = ({ key, icon, tone, value, label, detail, alert, view, action }) => h("li", { key },
            h("button", { type: "button", className: 'home-stat ' + tone + (alert ? ' has-alert' : ''), onClick: action || (() => this.changeView(view)) },
                h("span", { className: "home-stat-icon", "aria-hidden": "true" }, h(Icon, { name: icon, size: 20 })),
                h("span", { className: "home-stat-body" },
                    h("span", { className: "home-stat-value" }, value),
                    h("span", { className: "home-stat-label" }, label),
                    h("span", { className: "home-stat-detail" }, detail)),
                h("span", { className: "home-stat-go", "aria-hidden": "true" }, h(Icon, { name: "arrow", size: 16 }))));
        const actions = [
            ['chat', 'chat', 'Ask the care assistant', 'Get answers from trusted care guides, in plain words.'],
            circles.length ? ['logs', 'clipboard', 'Record today\u2019s care', 'Note mood, meals, sleep and changes for your circle.']
                : ['circles', 'users', 'Create a care circle', 'Invite family to share tasks and daily notes.'],
            ['resources', 'search', 'Find support near you', 'Day care, home care and community services.'],
            ['navigator', 'compass', 'Plan with the care navigator', 'Guides and services for a care stage and need.'],
        ];
        const recentChats = chatSessions.slice(0, 3);
        const topics = [...new Set(this.guides().filter(g => g.kind === 'method').map(g => g.topic))];
        const suggested = topics.slice(0, 3).map(topic => this.guides().find(g => g.kind === 'method' && g.topic === topic)).filter(Boolean);
        return h("div", { className: "page home-page" },
            h("section", { className: "home-welcome", "aria-labelledby": "home-title" },
                h("div", { className: "home-welcome-text" },
                    h("p", { className: "home-date" }, now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })),
                    h("h1", { id: "home-title" }, window.carebridgeTranslate(greeting), this.state.language === 'zh' ? '\uFF0C' : ', ', firstName),
                    h("p", { className: "home-welcome-lead" },
                        overdue.length ? [h("strong", { key: "n" }, overdue.length), overdue.length === 1 ? ' task is overdue. ' : ' tasks are overdue. ', 'Start there, or pick something below.']
                            : dueToday.length ? [h("strong", { key: "n" }, dueToday.length), dueToday.length === 1 ? ' task is due today.' : ' tasks are due today.']
                                : 'Nothing is overdue. What would you like to do today?'),
                    h("div", { className: "home-welcome-actions" },
                        h("button", { type: "button", className: "btn btn-white", onClick: () => this.changeView('chat') },
                            h(Icon, { name: "chat", size: 17 }), " Ask the care assistant"),
                        overdue.length || dueToday.length
                            ? h("button", { type: "button", className: "hero-link", onClick: () => this.changeView('schedule') }, "Review tasks ", h(Icon, { name: "chevron", size: 16 }))
                            : h("button", { type: "button", className: "hero-link", onClick: () => this.changeView('resources') }, "Find support ", h(Icon, { name: "chevron", size: 16 })))),
                h("div", { className: "home-welcome-art", "aria-hidden": "true" }, h(HeroEmblem, { size: 104 }))),
            h("section", { className: "home-section", "aria-labelledby": "home-glance-title" },
                h("h2", { id: "home-glance-title", className: "home-section-title" }, "Your care at a glance"),
                h("ul", { className: "home-stats" },
                    stat({ key: 'circles', icon: 'users', tone: 'amber', value: circles.length, label: 'Care circles',
                        detail: circles.length ? (lastLog ? 'Last care log ' + lastLog : 'No care logs yet') : 'Create your first circle', view: 'circles' }),
                    stat({ key: 'tasks', icon: 'check', tone: 'rose', value: openTasks.length, label: 'Open tasks', alert: overdue.length > 0,
                        detail: overdue.length ? overdue.length + ' overdue' : dueToday.length ? dueToday.length + ' due today' : openTasks.length ? 'None overdue' : 'All caught up', view: 'schedule' }),
                    stat({ key: 'guides', icon: 'book', tone: 'green', value: guideCount, label: 'Care guides', detail: 'Read by topic, with sources', view: 'knowledge' }),
                    stat({ key: 'services', icon: 'building', tone: 'blue', value: resources.length, label: 'Support services', detail: 'Search by city and need', view: 'resources' }))),
            h("div", { className: "home-layout" },
                h("div", { className: "home-main" },
                    h("section", { className: "home-section", "aria-labelledby": "home-actions-title" },
                        h("h2", { id: "home-actions-title", className: "home-section-title" }, "Start a task"),
                        h("ul", { className: "home-actions" }, actions.map(([view, icon, title, text]) => h("li", { key: view },
                            h("button", { type: "button", className: "home-action", onClick: () => this.changeView(view) },
                                h("span", { className: "home-action-icon", "aria-hidden": "true" }, h(Icon, { name: icon, size: 22 })),
                                h("span", { className: "home-action-text" }, h("strong", null, title), h("span", null, text)),
                                h("span", { className: "home-action-go", "aria-hidden": "true" }, h(Icon, { name: "chevron", size: 18 }))))))),
                    h("section", { className: "home-section home-card", "aria-labelledby": "home-chats-title" },
                        h("div", { className: "home-card-head" },
                            h("h2", { id: "home-chats-title" }, "Continue a conversation"),
                            recentChats.length > 0 && h("button", { type: "button", className: "text-link", onClick: () => this.changeView('chat') }, "All chats ", h(Icon, { name: "arrow", size: 14 }))),
                        chatSessionsStatus === 'loading' && !recentChats.length ? h("p", { className: "home-muted", role: "status" }, "Loading your chats\u2026")
                            : recentChats.length ? h("ul", { className: "home-list" }, recentChats.map(c => h("li", { key: c.id },
                                h("button", { type: "button", className: "home-list-item", onClick: () => { this.openChatSession(c.id); this.changeView('chat'); } },
                                    h("span", { className: "home-list-icon", "aria-hidden": "true" }, h(Icon, { name: "chat", size: 16 })),
                                    h("span", { className: "home-list-text" }, h("strong", null, c.title), h("small", null, new Date(c.updated_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }))),
                                    h(Icon, { name: "chevron", size: 16 })))))
                                : h("div", { className: "home-empty" },
                                    h("p", null, "Your saved chats will appear here, so you can pick up where you left off."),
                                    h("button", { type: "button", className: "btn btn-outline small", onClick: () => this.changeView('chat') }, "Start a chat"))),
                    suggested.length > 0 && h("section", { className: "home-section home-card", "aria-labelledby": "home-reading-title" },
                        h("div", { className: "home-card-head" },
                            h("h2", { id: "home-reading-title" }, "Suggested reading"),
                            h("button", { type: "button", className: "text-link", onClick: () => this.changeView('knowledge') }, "All care guides ", h(Icon, { name: "arrow", size: 14 }))),
                        h("ul", { className: "home-reading" }, suggested.map(g => h("li", { key: g.id },
                            h("button", { type: "button", className: "home-reading-item", onClick: () => this.goToGuide(g.id) },
                                h("small", null, g.topic),
                                h("strong", null, g.title),
                                h("span", null, g.teaser))))))),
                h("aside", { className: "home-side" },
                    h("section", { className: "home-card", "aria-labelledby": "home-tasks-title" },
                        h("div", { className: "home-card-head" },
                            h("h2", { id: "home-tasks-title" }, "Coming up"),
                            openTasks.length > 0 && h("button", { type: "button", className: "text-link", onClick: () => this.changeView('schedule') }, "Schedule ", h(Icon, { name: "arrow", size: 14 }))),
                        openTasks.length ? h("ul", { className: "home-list" }, openTasks.slice(0, 5).map(t => h("li", { key: t.id },
                            h("button", { type: "button", className: 'home-list-item home-task' + (t.due_date && t.due_date < today ? ' is-overdue' : ''), onClick: () => this.changeView('schedule') },
                                h("span", { className: "home-list-icon", "aria-hidden": "true" }, h(Icon, { name: t.due_date && t.due_date < today ? 'bell' : 'calendar', size: 16 })),
                                h("span", { className: "home-list-text" },
                                    h("strong", null, t.title),
                                    h("small", null, formatDue(t.due_date), ' \u00B7 ', cleanDisplayLabel(t.circle.name)))))))
                            : h("div", { className: "home-empty" },
                                h("p", null, circles.length ? 'No open tasks. Add one when something needs doing.' : 'Tasks you share with family will appear here.'),
                                h("button", { type: "button", className: "btn btn-outline small", onClick: () => this.changeView(circles.length ? 'schedule' : 'circles') }, circles.length ? 'Add a task' : 'Create a care circle'))),
                    circles.length > 0 && h("section", { className: "home-card", "aria-labelledby": "home-circles-title" },
                        h("div", { className: "home-card-head" }, h("h2", { id: "home-circles-title" }, "Your care circles")),
                        h("ul", { className: "home-list" }, circles.slice(0, 4).map(c => h("li", { key: c.id },
                            h("button", { type: "button", className: "home-list-item", onClick: () => openCircle(c) },
                                h("span", { className: "home-avatar", "aria-hidden": "true" }, (cleanDisplayLabel(c.recipient_name || c.name) || '?').charAt(0).toUpperCase()),
                                h("span", { className: "home-list-text" },
                                    h("strong", null, cleanDisplayLabel(c.name)),
                                    h("small", null, c.stage, ' \u00B7 ', c.members.length, c.members.length === 1 ? ' member' : ' members')),
                                h(Icon, { name: "chevron", size: 16 })))))),
                    h("section", { className: "home-card home-tip", "aria-labelledby": "home-tip-title" },
                        h("p", { className: "home-tip-eyebrow" }, "Gentle reminder"),
                        h("h2", { id: "home-tip-title" }, "Care for yourself, too."),
                        h("p", null, "Rest, regular breaks, and sharing responsibilities can make caregiving more sustainable."),
                        h("button", { type: "button", className: "text-link", onClick: () => this.setState({ knowledgeTopic: 'Support', knowledgeQuery: '', knowledgePage: 1 }, () => this.changeView('knowledge')) },
                            "Guides on caregiver support ", h(Icon, { name: "arrow", size: 14 }))))),
            h("aside", { className: "home-urgent", role: "note" },
                h(Icon, { name: "shield", size: 20 }),
                h("p", null, h("strong", null, "In an emergency, call MERS 999."), " CareBridge offers educational guidance and service discovery. It does not diagnose, prescribe or respond to emergencies.")));
    }
    renderNavigator() {
        const { navStage, navNeed, navResult, navLoading, language } = this.state;
        const stageHints = { Mild: 'Early-stage support', Moderate: 'Increasing daily assistance', Severe: 'High-support care needs' };
        const needHints = {
            'General support': 'Everyday talking, repeated questions and restlessness',
            'Finding services': 'Clinics, day care and other help nearby',
            'Daily care': 'Bathing, meals, the toilet and sleep',
            'Safety at home': 'Falls, getting lost and risks at home',
            'Caregiver wellbeing': 'Rest, support and time for yourself',
        };
        const dateText = (day) => new Intl.DateTimeFormat({ en: 'en-MY', ms: 'ms-MY', zh: 'zh-MY' }[language] || 'en-MY',
            { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(day + 'T00:00:00'));
        const why = (reasons) => reasons && reasons.length > 0 && h("div", { className: "nav-why" },
            h("p", { className: "nav-why-label" }, "Why this is suggested"),
            h("ul", null, reasons.map(reason => h("li", { key: reason }, h(Icon, { name: "check", size: 15 }), h("span", null, reason)))));
        const option = (group, value, title, hint, checked, onPick) => h("label", { key: value, className: 'nav-option' + (checked ? ' selected' : '') },
            h("input", { type: "radio", name: group, value, checked, onChange: onPick }),
            h("span", { className: "nav-option-mark", "aria-hidden": "true" }, checked && h(Icon, { name: "check", size: 14 })),
            h("span", { className: "nav-option-text" }, h("strong", null, title), h("small", null, hint)));
        const guides = navResult ? navResult.guides : [];
        const services = navResult ? navResult.resources : [];
        return h("div", { className: "page navigator-page" },
            h(Heading, { eyebrow: "CARE NAVIGATOR", title: "Find the right support", subtitle: "Answer two questions. We suggest a few guides and services, and say why each one fits." }),
            h("div", { className: "nav-layout" },
                h("form", { className: "panel nav-form", id: "nav-form", tabIndex: -1, "aria-label": "Your choices",
                        onSubmit: (event) => { event.preventDefault(); this.scrollNavigatorTo('nav-results'); } },
                    h("fieldset", { className: "nav-step" },
                        h("legend", null, h("span", { className: "nav-step-count" }, "Step 1 of 2"), h("span", { className: "nav-step-question" }, "What stage has a clinician identified?")),
                        h("p", { className: "nav-hint" }, "Use an existing clinical assessment. The website cannot determine a dementia stage."),
                        h("div", { className: "nav-options nav-stage-options" }, STAGES.map(stage =>
                            option('nav-stage', stage, stage, stageHints[stage], navStage === stage, () => this.runNavigation(stage, navNeed))))),
                    h("fieldset", { className: "nav-step" },
                        h("legend", null, h("span", { className: "nav-step-count" }, "Step 2 of 2"), h("span", { className: "nav-step-question" }, "What would help most right now?")),
                        h("div", { className: "nav-options" }, NEEDS.map(need =>
                            option('nav-need', need, need, needHints[need], navNeed === need, () => this.runNavigation(navStage, need))))),
                    h("button", { type: "submit", className: "btn btn-primary wide nav-show" }, "Show my suggestions", h(Icon, { name: "down", size: 17 }))),
                h("section", { className: "panel nav-results", id: "nav-results", tabIndex: -1, "aria-labelledby": "nav-results-title", "aria-busy": navLoading },
                    h("div", { className: "nav-results-head" },
                        h("div", null,
                            h("h2", { id: "nav-results-title" }, "Your suggestions"),
                            h("div", { className: "nav-chosen" },
                                h("span", { className: "nav-chosen-chip" }, navStage + ' stage'),
                                h("span", { className: "nav-chosen-chip" }, navNeed))),
                        h("button", { type: "button", className: "btn btn-outline small nav-change", onClick: () => this.scrollNavigatorTo('nav-form') },
                            h(Icon, { name: "edit", size: 15 }), "Change choices")),
                    h("p", { className: "nav-status", role: "status" }, navLoading ? 'Updating suggestions\u2026' : navResult ? 'Each suggestion says why it fits your choices.' : ''),
                    !navResult ? h(Empty, { icon: "compass", title: "Your suggestions will appear here", detail: "Choose a stage and what would help." }) : h("div", { className: "nav-results-body" },
                        h("h3", { className: "nav-section-title" }, h(Icon, { name: "book", size: 18 }), "Guides to read first"),
                        guides.length ? h("ul", { className: "nav-list" }, guides.map(g => h("li", { key: g.kind + g.id, className: "nav-card" },
                            h("span", { className: "nav-topic" }, g.topic),
                            h("h4", null, g.title),
                            why(g.reasons),
                            this.findGuide(g.id) && h("button", { type: "button", className: "btn btn-outline small nav-action", onClick: () => this.goToGuide(g.id) },
                                "Read guide", h(Icon, { name: "chevron", size: 15 })))))
                            : h("p", { className: "nav-empty" }, "No guides match these choices yet."),
                        h("h3", { className: "nav-section-title" }, h(Icon, { name: "building", size: 18 }), "Services to contact"),
                        services.length ? h("ul", { className: "nav-list" }, services.map(r => h("li", { key: r.id, className: "nav-card" },
                            h("span", { className: "nav-topic" }, r.type),
                            h("h4", null, cleanDisplayLabel(r.name)),
                            h("p", { className: "nav-meta" }, h(Icon, { name: "pin", size: 14 }), h("span", null, r.city)),
                            why(r.reasons),
                            r.verified_on && h("p", { className: "nav-checked" }, h(Icon, { name: "shield", size: 14 }),
                                h("span", null, 'Checked by CareBridge on', ' ', dateText(r.verified_on))),
                            h("button", { type: "button", className: "btn btn-outline small nav-action", onClick: () => this.setState({ resourceDetail: r }) },
                                "View details", h(Icon, { name: "chevron", size: 15 })))))
                            : h("p", { className: "nav-empty" }, "No verified services match these choices yet."),
                        h("div", { className: "nav-more" },
                            navResult.more_resources > 0 && h("p", null, navResult.more_resources === 1 ? 'One more service also fits.' : 'More services also fit.'),
                            h("div", { className: "nav-more-links" },
                                h("button", { type: "button", className: "text-link", onClick: () => this.changeView('resources') }, h(Icon, { name: "map", size: 15 }), "Browse all services"),
                                h("button", { type: "button", className: "text-link", onClick: () => this.changeView('knowledge') }, h(Icon, { name: "book", size: 15 }), "Browse all guides")))))),
            h(Notice, null, "This is guided browsing, not diagnosis, clinical staging or emergency triage. Care stages are based on professional evaluation."));
    }
    guides() {
        if (this.guideCache && this.guideCache.methods === this.state.careMethods && this.guideCache.knowledge === this.state.knowledge) return this.guideCache.list;
        const list = careGuides(this.state.careMethods, this.state.knowledge);
        this.guideCache = { methods: this.state.careMethods, knowledge: this.state.knowledge, list };
        return list;
    }
    findGuide(id) {
        return this.guides().find(g => g.id === id);
    }
    openGuide(id) {
        this.setState({ knowledgeArticleId: id }, () => {
            window.scrollTo({ top: 0, behavior: 'instant' });
            document.querySelector('.knowledge-article h1')?.focus({ preventScroll: true });
        });
    }
    goToGuide(id) {
        if (this.state.view !== 'chat' && this.state.chatOpen) this.closeChat();
        // One state change, so Back returns to the page the guide was opened from.
        this.setState({ view: 'knowledge', resourceDetail: null, knowledgeArticleId: id }, () => {
            window.scrollTo({ top: 0, behavior: 'instant' });
            document.querySelector('.knowledge-article h1')?.focus({ preventScroll: true });
        });
    }
    setGuidePage(knowledgePage) {
        this.setState({ knowledgePage }, () => {
            window.scrollTo({ top: 0, behavior: 'instant' });
            document.getElementById('guide-results')?.focus({ preventScroll: true });
        });
    }
    askAboutGuide(guide) {
        this.openChat();
        this.ask('Tell me about ' + guide.title.toLowerCase(), guide.kind === 'knowledge' ? guide.id : undefined);
    }
    renderKnowledge() {
        const { knowledgeArticleId, publicStatus } = this.state;
        if (knowledgeArticleId) {
            const guide = this.findGuide(knowledgeArticleId);
            if (guide) return this.renderGuideArticle(guide);
            if (publicStatus === 'loading') return h("div", { className: "page care-workspace knowledge-page" }, h("p", { role: "status" }, "Loading article\u2026"));
            return h("div", { className: "page care-workspace knowledge-page" },
                h(Empty, { icon: "book", title: "Article not found", detail: "It may have been removed. Browse all care guides instead." }),
                h("button", { type: "button", className: "btn btn-primary", onClick: () => this.setState({ knowledgeArticleId: null }) }, "All care guides"));
        }
        return this.renderGuideList();
    }
    renderGuideList() {
        const { knowledgePage, knowledgeTopic, knowledgeQuery, publicStatus } = this.state;
        const guides = this.guides();
        const topics = [...new Set(guides.map(g => g.topic))].sort();
        const query = knowledgeQuery.trim().toLowerCase();
        const matches = guides.filter(g => (!knowledgeTopic || g.topic === knowledgeTopic) && (!query || g.searchText.includes(query)));
        const totalPages = Math.max(1, Math.ceil(matches.length / GUIDES_PER_PAGE));
        const page = Math.min(Math.max(1, knowledgePage), totalPages);
        const shown = matches.slice((page - 1) * GUIDES_PER_PAGE, page * GUIDES_PER_PAGE);
        const first = matches.length ? (page - 1) * GUIDES_PER_PAGE + 1 : 0;
        const topicButton = (value, label) => h("button", { key: label, type: "button", className: 'guide-topic' + (knowledgeTopic === value ? ' active' : ''),
            "aria-pressed": knowledgeTopic === value, onClick: () => this.setState({ knowledgeTopic: value, knowledgePage: 1 }) }, label);
        return h("div", { className: "page care-workspace knowledge-page" },
            h(Heading, { title: 'Care guides', subtitle: 'The guides the assistant answers from, with links to the healthcare organisations and research behind them.' }),
            h("div", { className: "guide-toolbar" },
                h("label", { className: "guide-search" },
                    h(Icon, { name: "search", size: 17 }),
                    h("input", { type: "search", "aria-label": "Search care guides", placeholder: "Search guides, e.g. sleep, bathing, repeated questions",
                        value: knowledgeQuery, onChange: (e) => this.setState({ knowledgeQuery: e.target.value, knowledgePage: 1 }) })),
                h("div", { className: "guide-topics", role: "group", "aria-label": "Filter by topic" },
                    topicButton('', 'All topics'), topics.map(t => topicButton(t, t))),
                // On a phone the 14 topic chips filled the screen; a dropdown shows one line instead.
                h("div", { className: "guide-topic-select" },
                    h("label", { htmlFor: "guide-topic-select" }, "Topic"),
                    h("select", { id: "guide-topic-select", value: knowledgeTopic, onChange: (e) => this.setState({ knowledgeTopic: e.target.value, knowledgePage: 1 }) },
                        h("option", { value: '' }, 'All topics'),
                        topics.map(t => h("option", { key: t, value: t }, t))))),
            h("p", { id: "guide-results", className: "guide-count", tabIndex: -1, "aria-live": "polite" },
                publicStatus === 'loading' ? 'Loading guides\u2026' : matches.length ? 'Showing ' + first + '\u2013' + (first + shown.length - 1) + ' of ' + matches.length + (matches.length === 1 ? ' guide' : ' guides') : 'No guides match your search.'),
            matches.length === 0 && publicStatus !== 'loading' && h("div", { className: "guide-empty-actions" },
                query && h("button", { type: "button", className: "btn btn-primary small", onClick: () => { const asked = knowledgeQuery.trim(); this.changeView('chat'); this.ask(asked); } },
                    h(Icon, { name: "chat", size: 15 }), "Ask the care assistant"),
                query && this.state.guideShareFor !== query && h("button", { type: "button", className: "btn btn-outline small", onClick: () => this.setState({ guideShareFor: query }) },
                    "Ask the team to write a guide on this"),
                h("button", { type: "button", className: "btn btn-outline small",
                    onClick: () => this.setState({ knowledgeQuery: '', knowledgeTopic: '', knowledgePage: 1 }) }, "Clear search and topic")),
            matches.length === 0 && query && this.state.guideShareFor === query && publicStatus !== 'loading'
                && h(ShareQuestionCard, { key: query, question: knowledgeQuery.trim(), source: 'guide_search', memoryKey: 'guide:' + query, language: this.state.language }),
            h("ol", { className: "guide-grid", start: first || undefined }, shown.map(g => h("li", { key: g.id },
                h("article", { className: "guide-card" },
                    h("p", { className: "guide-eyebrow" }, g.topic),
                    h("h2", null, h("button", { type: "button", className: "guide-card-link", onClick: () => this.openGuide(g.id) }, g.title)),
                    h("p", { className: "guide-summary" }, g.teaser),
                    h("p", { className: "guide-meta" }, g.sourceLabel))))),
            totalPages > 1 && h("nav", { className: "guide-pagination", "aria-label": "Care guide pages" },
                h("button", { type: "button", className: "btn btn-outline small", disabled: page === 1, onClick: () => this.setGuidePage(page - 1) }, "\u2190 Previous"),
                h("ol", null, pageNumbers(page, totalPages).map(n => typeof n === 'string'
                    ? h("li", { key: n, "aria-hidden": "true" }, "\u2026")
                    : h("li", { key: n }, h("button", { type: "button", className: 'guide-page-btn' + (n === page ? ' active' : ''),
                        "aria-label": 'Page ' + n, "aria-current": n === page ? 'page' : undefined, onClick: () => this.setGuidePage(n) }, n)))),
                h("button", { type: "button", className: "btn btn-outline small", disabled: page === totalPages, onClick: () => this.setGuidePage(page + 1) }, "Next \u2192")),
            h("div", { className: "library-note" },
                h(Icon, { name: "shield", size: 17 }),
                h("span", null, "Educational caregiving library \u00B7 Consult a qualified healthcare professional for clinical decisions.")));
    }
    // A care method, with its text exactly as the dataset gives it.
    renderMethodBody(m) {
        const tags = m.symptom_tags.filter(t => t !== m.suitable_when);
        return [
            h("section", { key: "when", id: "guide-when", className: "article-section", "aria-labelledby": "guide-when-title" },
                h("h2", { id: "guide-when-title", tabIndex: -1 }, "When this may help"),
                h("p", null, m.suitable_when),
                tags.length > 0 && h("ul", { className: "article-tags", "aria-label": "Related needs" }, tags.map(t => h("li", { key: t }, t)))),
            h("section", { key: "steps", id: "guide-steps", className: "article-section", "aria-labelledby": "guide-steps-title" },
                h("h2", { id: "guide-steps-title", tabIndex: -1 }, "What to do"),
                h("ol", { className: "article-steps" }, m.care_steps.map((step, i) => h("li", { key: i },
                    h("span", { className: "article-step-number", "aria-hidden": "true" }, i + 1),
                    h("span", null, step))))),
            h("aside", { key: "help", id: "guide-help", className: "article-callout caution", "aria-labelledby": "guide-help-title" },
                h("h2", { id: "guide-help-title", tabIndex: -1 }, h(Icon, { name: "info", size: 18 }), "When to seek help"),
                h("p", null, m.seek_help)),
            m.scenarios.length > 0 && h("section", { key: "scenarios", id: "guide-situations", className: "article-section", "aria-labelledby": "guide-situations-title" },
                h("h2", { id: "guide-situations-title", tabIndex: -1 }, "Example situations"),
                h("ul", { className: "article-situations" }, m.scenarios.map(text => h("li", { key: text }, text)))),
            h("section", { key: "sources", id: "guide-sources", className: "article-source", "aria-labelledby": "guide-sources-title" },
                h("h2", { id: "guide-sources-title", tabIndex: -1 }, "Sources"),
                h("ul", { className: "article-source-list" },
                    this.renderSourceLink(m.source.url, m.source.title, (SOURCE_TYPE_LABELS[m.source.type] || m.source.type) + ' \u00B7 ' + m.source.organization),
                    m.research.map(r => this.renderSourceLink(r.url, r.title, (SOURCE_TYPE_LABELS[r.type] || r.type) + (r.year ? ' \u00B7 ' + r.year : ''), r.id))),
                m.notes && h("p", { className: "article-note" }, h("strong", null, "Dataset note: "), m.notes)),
        ];
    }
    // The papers behind the guides, copied word for word by scripts/build_research_articles.py.
    async loadResearchPapers() {
        this.setState({ researchStatus: 'loading' });
        try {
            const papers = await api('/research-papers');
            this.setState({ researchPapers: Object.fromEntries(papers.map(p => [p.pmcid, p])), researchStatus: 'ready' });
        }
        catch (_err) {
            this.setState({ researchStatus: 'error' });
        }
    }
    guidePaperIds(guide) {
        const urls = guide.kind === 'method' ? guide.doc.research.map(r => r.url) : [guide.doc.source];
        return [...new Set(urls.map(url => (String(url || '').match(/PMC\d+/) || [])[0]).filter(Boolean))];
    }
    renderPaperBlocks(blocks) {
        const out = [];
        blocks.forEach((block, i) => {
            if (block.type === 'item') {
                const last = out[out.length - 1];
                if (last && last.items) last.items.push(block.text);
                else out.push({ items: [block.text], key: i });
            }
            else out.push({ text: block.text, key: i });
        });
        return out.map(b => b.items
            ? h("ul", { key: b.key }, b.items.map((text, j) => h("li", { key: j }, text)))
            : h("p", { key: b.key }, b.text));
    }
    renderPaper(paper) {
        const highlights = paper.sections.filter(s => s.kind === 'highlights');
        const abstract = paper.sections.filter(s => s.kind !== 'highlights');
        const conclusions = abstract.filter(s => s.kind === 'conclusion');
        const structured = abstract.some(s => s.heading);
        const authors = paper.authors.length > 3 ? paper.authors.slice(0, 3).join(', ') + ' et al.' : paper.authors.join(', ');
        const titleId = 'paper-' + paper.pmcid;
        const citation = [(authors ? authors + ' ' : '') + (paper.year ? '(' + paper.year + '). ' : '') + paper.title + '. ',
            h("em", { key: "journal" }, paper.journal),
            (paper.volume ? ', ' + paper.volume : '') + (paper.issue ? '(' + paper.issue + ')' : '') + (paper.pages ? ', ' + paper.pages : '') + '.'];
        const section = (s, i) => h("div", { key: i, className: "paper-section" },
            s.heading && h("h4", null, s.heading),
            this.renderPaperBlocks(s.blocks));
        return h("article", { key: paper.pmcid, className: "research-paper", "aria-labelledby": titleId },
            h("header", { className: "research-paper-head" },
                h("p", { className: "research-paper-eyebrow" }, h(Icon, { name: "file", size: 15 }),
                    h("span", null, "Published paper \u00B7 ", paper.journal, paper.year ? ' \u00B7 ' + paper.year : '')),
                h("h3", { id: titleId }, paper.title),
                authors && h("p", { className: "research-paper-authors" }, authors)),
            highlights.length > 0 && h("div", { className: "paper-highlights" },
                highlights.map((s, i) => h("div", { key: i, className: "paper-section" },
                    s.group && s.group !== (highlights[i - 1] || {}).group && h("h4", { className: "paper-group" }, s.group),
                    h(s.group ? "h5" : "h4", null, s.heading || 'Highlights'),
                    this.renderPaperBlocks(s.blocks)))),
            structured && conclusions.length > 0 && h("blockquote", { className: "paper-quote", cite: paper.url },
                h("h4", null, "What the authors concluded"),
                conclusions.map((s, i) => h("div", { key: i },
                    this.renderPaperBlocks(s.blocks),
                    h("p", { className: "paper-quote-from" }, "From the paper\u2019s \u201C", s.heading, "\u201D section")))),
            structured && conclusions.length + highlights.length > 0
                ? h("details", { className: "paper-abstract" },
                    h("summary", null, "Read the full abstract ", h("span", { className: "paper-abstract-count" }, "(" + abstract.length + " sections)")),
                    abstract.map(section))
                : h("div", { className: "paper-abstract is-open" },
                    h("h4", null, "Abstract"),
                    abstract.map(section)),
            h("footer", { className: "research-paper-foot" },
                h("p", { className: "paper-citation" }, citation),
                h("p", { className: "paper-licence" },
                    paper.licence.copyright ? paper.licence.copyright.replace(/\.?$/, '. ') : '',
                    "Quoted unchanged under the ",
                    h("a", { href: paper.licence.url, target: "_blank", rel: "noopener noreferrer" }, paper.licence.label, " licence", h("span", { className: "visually-hidden" }, " (opens in a new tab)")), '.'),
                h("div", { className: "paper-links" },
                    h("a", { className: "btn btn-outline small", href: paper.url, target: "_blank", rel: "noopener noreferrer" },
                        "Read the full paper", h("span", { className: "visually-hidden" }, " on PubMed Central (opens in a new tab)"), " \u2197"),
                    paper.doi && h("a", { className: "text-link", href: 'https://doi.org/' + paper.doi, target: "_blank", rel: "noopener noreferrer" },
                        "DOI: " + paper.doi, h("span", { className: "visually-hidden" }, " (opens in a new tab)")))));
    }
    renderResearch(guide) {
        const ids = this.guidePaperIds(guide);
        if (!ids.length) return null;
        const { researchStatus, researchPapers } = this.state;
        const papers = ids.map(id => researchPapers[id]).filter(Boolean);
        if (researchStatus === 'ready' && !papers.length) return null;
        return h("section", { key: "research", id: "guide-research", className: "article-research", "aria-labelledby": "guide-research-title" },
            h("h2", { id: "guide-research-title", tabIndex: -1 }, "What the research says"),
            researchStatus === 'error'
                ? h("p", { className: "article-research-intro" }, "The research papers could not load. You can still open them from the sources below.")
                : researchStatus !== 'ready'
                    ? h("p", { className: "article-research-intro", role: "status" }, "Loading the research\u2026")
                    : [
                        h("p", { key: "intro", className: "article-research-intro" },
                            papers.length === 1 ? 'This guide draws on the published paper below.' : 'This guide draws on the ' + papers.length + ' published papers below.',
                            ' The text is the authors\u2019 own words, copied unchanged from the paper. CareBridge has not shortened or reworded it.'),
                        papers.map(p => this.renderPaper(p)),
                    ]);
    }
    renderSourceLink(url, title, label, key) {
        return h("li", { key: key || url },
            h("a", { className: "article-source-link", href: url, target: "_blank", rel: "noopener noreferrer" },
                h("small", null, label),
                h("span", { className: "article-source-title" }, title),
                h("span", { className: "article-source-host" }, sourceHost(url), h("span", { className: "visually-hidden" }, " (opens in a new tab)"), " \u2197")));
    }
    // A knowledge-database guide, with its body exactly as written.
    renderKnowledgeBody(k) {
        const host = sourceHost(k.source);
        const citations = (k.citations || []).filter(c => c && c.title);
        return [
            h("div", { key: "body", className: "article-body" }, k.body),
            h("section", { key: "source", id: "guide-sources", className: "article-source", "aria-labelledby": "guide-sources-title" },
                h("h2", { id: "guide-sources-title", tabIndex: -1 }, citations.length ? "Sources" : "Source"),
                host
                    ? h("ul", { className: "article-source-list" },
                        this.renderSourceLink(k.source, host === 'pmc.ncbi.nlm.nih.gov' ? 'Read the original paper' : 'Read the original source',
                            host === 'pmc.ncbi.nlm.nih.gov' ? 'Published paper \u00B7 PubMed Central' : 'Source'))
                    : h("p", null, k.source || 'Published by a CareBridge administrator'),
                citations.length > 0 && h("ul", { className: "article-source-list article-citations", "aria-label": "Further reading" },
                    citations.map((c, i) => sourceHost(c.url)
                        ? this.renderSourceLink(c.url, c.title, 'Further reading', 'citation-' + i)
                        : h("li", { key: 'citation-' + i, className: "article-citation-text" }, h("small", null, 'Further reading'), h("span", null, c.title))))),
        ];
    }
    jumpToSection(id) {
        const heading = document.getElementById(id + '-title');
        if (!heading) return;
        heading.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
        heading.focus({ preventScroll: true });
    }
    renderGuideArticle(guide) {
        const sameTopic = this.guides().filter(g => g.topic === guide.topic);
        const index = sameTopic.findIndex(g => g.id === guide.id);
        const previous = sameTopic[index - 1], next = sameTopic[index + 1];
        const related = sameTopic.filter(g => g.id !== guide.id).slice(Math.max(0, index - 1), Math.max(0, index - 1) + 4);
        const backToTopic = () => this.setState({ knowledgeArticleId: null, knowledgeTopic: guide.topic, knowledgeQuery: '', knowledgePage: 1 });
        const backToAll = () => this.setState({ knowledgeArticleId: null });
        const doc = guide.doc;
        const isMethod = guide.kind === 'method';
        const reviewed = isMethod ? doc.review_status !== 'not_clinically_reviewed' : doc.reviewed;
        const external = (url, text) => h("a", { href: url, target: "_blank", rel: "noopener noreferrer" },
            text, h("span", { className: "visually-hidden" }, " (opens in a new tab)"), " \u2197");
        const hasResearch = this.guidePaperIds(guide).length > 0 && this.state.researchStatus !== 'error';
        const toSources = (text) => h("button", { type: "button", className: "article-fact-link", onClick: () => this.jumpToSection(hasResearch ? 'guide-research' : 'guide-sources') }, text);
        const sourceUrl = isMethod ? doc.source.url : (/^https:\/\//i.test(doc.source) ? doc.source : '');
        const sourceName = isMethod ? doc.source.organization : (sourceHost(doc.source) === 'pmc.ncbi.nlm.nih.gov' ? 'PubMed Central' : sourceHost(doc.source));
        const reviewText = reviewed ? 'Checked by a clinician' : 'Not yet checked by a clinician';
        const facts = isMethod
            ? [['Source', external(sourceUrl, sourceName)], ['Steps', String(doc.care_steps.length)],
                ['Research', doc.research.length ? toSources(doc.research.length + (doc.research.length === 1 ? ' paper' : ' papers')) : 'None linked'], ['Clinical review', reviewText]]
            : [['Type', doc.demo ? 'Tutorial library' : 'Published guide'], ['Stage', doc.stage],
                ['Source', sourceUrl ? external(sourceUrl, sourceName) : toSources('See below')], ['Clinical review', reviewText]];
        const contents = isMethod
            ? [['guide-when', 'When this may help'], ['guide-steps', 'What to do'], ['guide-help', 'When to seek help'], doc.scenarios.length ? ['guide-situations', 'Example situations'] : null, hasResearch ? ['guide-research', 'What the research says'] : null, ['guide-sources', 'Sources']].filter(Boolean)
            : [];
        const pagerCard = (target, direction) => target
            ? h("button", { type: "button", className: 'article-pager-card ' + direction, onClick: () => this.openGuide(target.id),
                "aria-label": (direction === 'previous' ? 'Previous guide: ' : 'Next guide: ') + target.title },
                h("span", { className: "article-pager-arrow", "aria-hidden": "true" }, h(Icon, { name: "arrow", size: 18 })),
                h("span", { className: "article-pager-text" },
                    h("small", null, direction === 'previous' ? 'Previous' : 'Next'),
                    h("strong", null, target.title)))
            : h("button", { type: "button", className: 'article-pager-card ' + direction + ' is-end', onClick: backToTopic },
                h("span", { className: "article-pager-arrow", "aria-hidden": "true" }, h(Icon, { name: "grid", size: 18 })),
                h("span", { className: "article-pager-text" },
                    h("small", null, direction === 'previous' ? 'This is the first guide' : 'You reached the last guide'),
                    h("strong", null, 'All ' + guide.topic + ' guides')));
        return h("div", { className: "page care-workspace knowledge-page" },
            h("nav", { className: "guide-breadcrumb", "aria-label": "Breadcrumb" },
                h("ol", null,
                    h("li", null, h("button", { type: "button", onClick: backToAll }, "Care guides")),
                    h("li", null, h("button", { type: "button", onClick: backToTopic }, guide.topic)),
                    h("li", { "aria-current": "page" }, guide.title))),
            h("div", { className: "guide-article-layout" },
                h("article", { className: "knowledge-article", "aria-labelledby": "guide-title" },
                    h("header", { className: "article-header" },
                        h("p", { className: "guide-eyebrow" }, guide.topic, isMethod ? h("span", { className: "article-id" }, doc.id) : null),
                        h("h1", { id: "guide-title", tabIndex: -1 }, guide.title),
                        h("dl", { className: "article-facts" }, facts.map(([term, value]) => h("div", { key: term, className: term === 'Clinical review' && !reviewed ? 'is-caution' : '' },
                            h("dt", null, term), h("dd", null, value)))),
                        !reviewed && h("details", { className: "article-review-note" },
                            h("summary", null, h(Icon, { name: "info", size: 15 }), " What does \u201Cnot yet checked by a clinician\u201D mean?"),
                            h("p", null, "This guide summarises published guidance or research, but a doctor, nurse or other clinician has not yet checked it for CareBridge. Use it as general information, and talk to a health professional before changing someone\u2019s care."))),
                    (() => {
                        const body = isMethod ? this.renderMethodBody(doc) : this.renderKnowledgeBody(doc);
                        return [...body.slice(0, -1), this.renderResearch(guide), body[body.length - 1]];
                    })(),
                    h("section", { className: "article-ask", "aria-labelledby": "article-ask-title" },
                        h("div", { className: "article-ask-icon", "aria-hidden": "true" }, h(Icon, { name: "chat", size: 22 })),
                        h("div", { className: "article-ask-text" },
                            h("h2", { id: "article-ask-title" }, "Questions about your situation?"),
                            h("p", null, "Ask the CareBridge assistant about this guide. It answers from the same sources and is not medical advice.")),
                        h("button", { type: "button", className: "btn btn-primary", onClick: () => this.askAboutGuide(guide) }, "Ask about this guide")),
                    h("nav", { className: "article-pager", "aria-label": "More " + guide.topic + " guides" },
                        h("div", { className: "article-pager-head" },
                            h("span", null, "Keep reading in ", h("strong", null, guide.topic)),
                            h("span", { className: "article-pager-count" }, 'Guide ' + (index + 1) + ' of ' + sameTopic.length)),
                        h("div", { className: "article-pager-progress", role: "progressbar", "aria-label": "Position in " + guide.topic + " guides",
                            "aria-valuemin": 1, "aria-valuemax": sameTopic.length, "aria-valuenow": index + 1 },
                            h("span", { style: { width: ((index + 1) / sameTopic.length * 100) + '%' } })),
                        h("div", { className: "article-pager-cards" }, pagerCard(previous, 'previous'), pagerCard(next, 'next')),
                        h("button", { type: "button", className: "text-link article-pager-all", onClick: backToAll }, "Browse all care guides"))),
                h("aside", { className: "guide-sidebar" },
                    contents.length > 0 && h("nav", { className: "guide-toc", "aria-labelledby": "toc-title" },
                        h("h2", { id: "toc-title" }, "On this page"),
                        h("ol", null, contents.map(([id, label]) => h("li", { key: id },
                            h("button", { type: "button", onClick: () => this.jumpToSection(id) }, label))))),
                    related.length > 0 && h("section", { className: "guide-related", "aria-labelledby": "related-title" },
                        h("h2", { id: "related-title" }, "More on " + guide.topic),
                        h("ul", null, related.map(g => h("li", { key: g.id },
                            h("button", { type: "button", onClick: () => this.openGuide(g.id) },
                                h("strong", null, g.title), h("small", null, g.teaser))))),
                        h("button", { type: "button", className: "text-link", onClick: backToTopic }, "See all " + guide.topic + " guides \u2192")))));
    }
    openChat() {
        if (this.state.chatOpen) return;
        this.chatFocusReturn = document.activeElement;
        this.setState({ chatOpen: true }, () => {
            document.getElementById('care-chat-title')?.focus({ preventScroll: true });
        });
    }
    closeChat() {
        this.setState({ chatOpen: false, clearChatConfirm: false }, () => {
            const trigger = this.chatFocusReturn?.isConnected ? this.chatFocusReturn : document.getElementById('care-chat-launcher');
            trigger?.focus({ preventScroll: true });
        });
    }
    renderChat() {
        const { chatOpen, chatMessages, chatQuestion, chatLoading } = this.state;
        if (this.state.view === 'chat') return null;
        if (!chatOpen) return h('button', { id: 'care-chat-launcher', className: 'chat-launcher', type: 'button',
            'aria-label': 'Open chatbot', 'aria-expanded': false, title: 'Chatbot', onClick: () => this.openChat() },
            h(Icon, { name: 'cloudChat', size: 31 }));
        const patient = this.activeCircle()?.patient;
        const familyQuestion = patient && SUGGESTED_CARE_QUESTIONS[patient.needs];
        return h('section', { id: 'care-chat-panel', className: 'chat-widget', 'aria-labelledby': 'care-chat-title' },
            h('div', { className: 'widget-heading' },
                h(BrandLogo, { size: 26, className: 'widget-brand-logo' }),
                h('h2', { id: 'care-chat-title', tabIndex: -1 }, 'Care chatbot'),
                h('button', { type: 'button', className: 'widget-tool', title: 'New chat', 'aria-label': 'Start a new chat', disabled: chatLoading, onClick: () => this.newChat() },
                    h(Icon, { name: 'plus', size: 17 })),
                h('button', { type: 'button', className: 'widget-tool', title: 'Open full chat with history', 'aria-label': 'Open full chat page with history',
                    onClick: () => { this.closeChat(); this.changeView('chat'); } },
                    h(Icon, { name: 'panel', size: 17 })),
                h('button', { type: 'button', className: 'widget-close', 'aria-label': 'Close chatbot', onClick: () => this.closeChat() },
                    h(Icon, { name: 'close', size: 19 }))),
            h('details', { className: 'widget-options' },
                h('summary', null, 'Chat settings'),
                h('div', { className: 'widget-settings-body' },
                    h('p', null, 'Answers may include excerpts from the CareBridge library.'),
                    h('div', { className: 'assistant-provider' },
                        h('p', null, 'If an AI provider is configured, questions, recent messages, summaries and relevant excerpts may be sent to it.'),
                        h('label', { className: 'assistant-mode' },
                            h('input', { type: 'checkbox', checked: this.state.useLlm, disabled: chatLoading,
                                onChange: event => this.setState({ useLlm: event.target.checked }) }), 'Use configured AI provider')),
                    h('button', { type: 'button', className: 'btn btn-outline micro', disabled: chatLoading,
                        onClick: () => this.setState({ clearChatConfirm: !this.state.clearChatConfirm }) }, 'Clear chat'),
                    this.state.clearChatConfirm && h('div', { className: 'chat-clear-confirm' },
                        h('p', null, 'Clear this chat? Your saved long-term summary will remain.'),
                        h('button', { type: 'button', className: 'btn btn-primary micro', disabled: chatLoading, onClick: () => this.clearChat() }, 'Confirm clear'),
                        h('button', { type: 'button', className: 'btn btn-outline micro', onClick: () => this.setState({ clearChatConfirm: false }) }, 'Cancel')))),
            ...this.renderConversation());
    }
    renderConversation() {
        const { chatMessages, chatQuestion, chatLoading } = this.state;
        const patient = this.activeCircle()?.patient;
        const familyQuestion = patient && SUGGESTED_CARE_QUESTIONS[patient.needs];
        return [
            h("div", { className: "chat-history", role: "log", tabIndex: 0, "aria-label": "Conversation" },
                !chatMessages.length && h("p", { className: "widget-intro" }, "Ask questions about everyday dementia care."),
                chatMessages.map((m, i) => { var _a; return h("div", { key: i, className: 'chat-row ' + m.who },
                    h("div", { className: "chat-speaker" }, m.who === 'assistant' ? h(BrandLogo, { size: 20 }) : ((_a = this.state.user) === null || _a === void 0 ? void 0 : cleanDisplayLabel(_a.name).charAt(0)) || 'U'),
                    h("div", { className: "chat-bubble" },
                        h("div", { className: "chat-text" }, m.text),
                        m.share && h(ShareQuestionCard, { offer: m.share, memoryKey: m.shareKey, language: this.state.language }),
                        m.who === 'user' && this.state.user && h("button", { className: "btn btn-outline micro", onClick: () => this.draftFromMessage(m.text) }, "Prepare care record"),
                        m.log_draft && h(CareLogDraftCard, { draft: m.log_draft, onRefresh: () => this.refreshPrivate() }),
                        m.tool_result && h(ChatToolResult, { result: m.tool_result, language: m.tool_language || this.state.language, onRefresh: () => this.refreshPrivate() }),
                        m.documents && m.documents.length > 0 && h("details", { className: "knowledge-documents" },
                            h("summary", null, "View knowledge document text"),
                            m.documents.map(d => h("div", { key: d.id, className: "knowledge-document" },
                                h("strong", null, d.title),
                                !d.reviewed && h("p", { className: "muted" }, "Educational reference \u00B7 For informational guidance only."),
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
                                this.findGuide(c.id)
                                    ? h("button", { type: "button", className: "citation-guide-link", title: "Read the full care guide", onClick: () => this.goToGuide(c.id) }, c.title)
                                    : c.title,
                                /^https:\/\//.test(c.source) && h("a", { href: c.source, target: "_blank", rel: "noopener noreferrer" }, " Read original source"))),
                            h("span", { className: "retrieval-note" }, m.mode === 'translation_llm' ? 'Sources from the previous answer' : m.mode === 'knowledge_search_llm' ? 'LLM generated from knowledge database documents' : m.mode === 'knowledge_search' ? 'Knowledge database document text' : m.mode === 'rag_llm' ? 'LLM generated with retrieved context' : m.mode === 'embedding_retrieval' ? 'Local BGE-M3 semantic retrieval' : 'Offline retrieval excerpts (LLM not configured)')),
                        m.who === 'assistant' && m.asked && !m.share && m.citations && m.citations.length > 0 && !m.translated_previous && h("button", {
                            type: "button", className: "text-link chat-flag", "aria-expanded": !!m.flagOpen,
                            onClick: () => this.setState(state => ({ chatMessages: state.chatMessages.map((x, j) => j === i ? { ...x, flagOpen: !x.flagOpen } : x) })) },
                            "This didn't answer my question"),
                        m.flagOpen && h(ShareQuestionCard, { question: m.asked, source: 'user_flagged', memoryKey: m.shareKey + ':flag', language: this.state.language }))); }),
                chatLoading && h("div", { className: "chat-row assistant" },
                    h("div", { className: "chat-speaker" },
                        h(Icon, { name: "sparkles", size: 16 })),
                    h("div", { className: "chat-bubble thinking" },
                        "Thinking ",
                        h("span", { className: "dots" }, "\u25CF \u25CF \u25CF")))),
            h("div", { className: "chat-quick" },
                familyQuestion && h("button", { type: "button", onClick: () => this.ask(familyQuestion), disabled: chatLoading }, "Try the family care question"),
                ['How can I improve home safety?', 'Tips for repeated questions', 'How can caregivers avoid burnout?'].map(q => h("button", { key: q, onClick: () => this.ask(q), disabled: chatLoading }, q))),
            h("form", { className: "chat-compose", onSubmit: (e) => { e.preventDefault(); this.ask(); } },
                h("input", { "aria-label": "Caregiving question", placeholder: "Ask a caregiving question...", value: chatQuestion, onChange: (e) => this.setState({ chatQuestion: e.target.value }) }),
                h("button", { type: "submit", disabled: chatLoading || !chatQuestion.trim(), "aria-label": "Send" },
                    h(Icon, { name: "arrow", size: 19 }))),
            h("div", { className: "chat-disclaimer" }, "Information only \u00B7 No diagnosis or prescriptions \u00B7 Seek professional help for urgent concerns")];
    }
    renderChatSessionList() {
        const { user, chatSessions, chatSessionsStatus, activeChatId, chatSessionLoading, renamingChatId, renameTitle } = this.state;
        if (!user) return h('div', { className: 'chat-sessions-empty' },
            h('p', null, 'Sign in to save your chats and come back to them later.'),
            h('button', { type: 'button', className: 'btn btn-outline small', onClick: () => this.setState({ loginOpen: true }) }, 'Sign in'));
        if (chatSessionsStatus === 'loading' && !chatSessions.length) return h('p', { className: 'chat-sessions-empty', role: 'status' }, 'Loading your chats\u2026');
        if (chatSessionsStatus === 'error') return h('div', { className: 'chat-sessions-empty' },
            h('p', null, 'Your chat history could not be loaded.'),
            h('button', { type: 'button', className: 'btn btn-outline small', onClick: () => this.refreshChatSessions() }, 'Try again'));
        if (!chatSessions.length) return h('p', { className: 'chat-sessions-empty' }, 'No saved chats yet. Your conversations appear here after the first reply.');
        const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
        const groups = [['Today', []], ['Previous 7 days', []], ['Older', []]];
        chatSessions.forEach(chat => {
            const updated = new Date(chat.updated_at);
            const age = (startOfToday.getTime() - updated.getTime()) / 86400000;
            groups[updated >= startOfToday ? 0 : age < 7 ? 1 : 2][1].push(chat);
        });
        return groups.filter(([, items]) => items.length).map(([label, items]) => h('div', { className: 'chat-session-group', key: label },
            h('h3', null, label),
            h('ul', null, items.map(chat => h('li', { key: chat.id, className: 'chat-session-item' + (chat.id === activeChatId ? ' active' : '') },
                renamingChatId === chat.id
                    ? h('form', { className: 'chat-session-rename', onSubmit: (e) => { e.preventDefault(); this.renameChatSession(chat.id); } },
                        h('input', { 'aria-label': 'Chat title', value: renameTitle, maxLength: 80, autoFocus: true,
                            onChange: (e) => this.setState({ renameTitle: e.target.value }),
                            onKeyDown: (e) => { if (e.key === 'Escape') { e.stopPropagation(); this.setState({ renamingChatId: '' }); } } }),
                        h('button', { type: 'submit', className: 'btn btn-primary micro' }, 'Save'))
                    : [
                        h('button', { key: 'open', type: 'button', className: 'chat-session-open', 'aria-current': chat.id === activeChatId ? 'true' : undefined,
                            disabled: !!chatSessionLoading, onClick: () => this.openChatSession(chat.id) },
                            h('span', null, chatSessionLoading === chat.id ? 'Opening\u2026' : chat.title),
                            h('small', null, new Date(chat.updated_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }))),
                        h('div', { key: 'actions', className: 'chat-session-actions' },
                            h('button', { type: 'button', className: 'icon-btn', title: 'Rename', 'aria-label': 'Rename chat ' + chat.title,
                                onClick: () => this.setState({ renamingChatId: chat.id, renameTitle: chat.title }) }, h(Icon, { name: 'edit', size: 14 })),
                            h('button', { type: 'button', className: 'icon-btn', title: 'Delete', 'aria-label': 'Delete chat ' + chat.title,
                                onClick: () => this.deleteChatSession(chat) }, h(Icon, { name: 'trash', size: 14 }))),
                    ])))));
    }
    toggleChatSidebar() {
        // Narrow screens show the list as a drawer; wide screens collapse it.
        if (window.matchMedia('(max-width: 800px)').matches) return this.setState({ chatHistoryOpen: !this.state.chatHistoryOpen });
        const chatSidebarCollapsed = !this.state.chatSidebarCollapsed;
        localStorage.setItem('carebridge_chat_sidebar', chatSidebarCollapsed ? 'collapsed' : 'open');
        this.setState({ chatSidebarCollapsed });
    }
    renderChatPage() {
        const { chatLoading, chatSessions, activeChatId, user, chatHistoryOpen, chatSidebarCollapsed, chatMessages } = this.state;
        const active = chatSessions.find(c => c.id === activeChatId);
        const firstQuestion = chatMessages.find(m => m.who === 'user')?.text;
        const title = active ? active.title : firstQuestion ? (firstQuestion.length > 80 ? firstQuestion.slice(0, 79) + '\u2026' : firstQuestion) : 'New chat';
        const listShown = window.matchMedia('(max-width: 800px)').matches ? chatHistoryOpen : !chatSidebarCollapsed;
        return h('div', { className: 'page chat-page' + (chatHistoryOpen ? ' history-open' : '') + (chatSidebarCollapsed ? ' sidebar-collapsed' : '') },
            chatHistoryOpen && h('button', { type: 'button', className: 'chat-drawer-scrim', 'aria-label': 'Close chat list', onClick: () => this.setState({ chatHistoryOpen: false }) }),
            h('aside', { id: 'chat-session-panel', className: 'chat-sessions', 'aria-label': 'Chat history' },
                h('div', { className: 'chat-sessions-top' },
                    h('button', { type: 'button', className: 'btn btn-primary chat-new-btn', disabled: chatLoading, onClick: () => this.newChat() },
                        h(Icon, { name: 'plus', size: 16 }), ' New chat'),
                    h('button', { type: 'button', className: 'icon-btn chat-sidebar-close', title: 'Hide chat list', 'aria-label': 'Hide chat list',
                        'aria-controls': 'chat-session-panel', onClick: () => this.toggleChatSidebar() }, h(Icon, { name: 'panel', size: 18 }))),
                h('div', { className: 'chat-session-scroll' }, this.renderChatSessionList())),
            h('section', { className: 'chat-main chat-widget', 'aria-labelledby': 'chat-page-title' },
                h('div', { className: 'chat-main-heading' },
                    h('button', { type: 'button', className: 'icon-btn chat-history-toggle', title: listShown ? 'Hide chat list' : 'Show chat list',
                        'aria-label': listShown ? 'Hide chat list' : 'Show chat list', 'aria-expanded': listShown, 'aria-controls': 'chat-session-panel',
                        onClick: () => this.toggleChatSidebar() }, h(Icon, { name: 'panel', size: 18 })),
                    chatSidebarCollapsed && h('button', { type: 'button', className: 'icon-btn chat-heading-new', title: 'New chat', 'aria-label': 'Start a new chat',
                        disabled: chatLoading, onClick: () => this.newChat() }, h(Icon, { name: 'plus', size: 18 })),
                    h('div', null,
                        h('h1', { id: 'chat-page-title' }, title),
                        h('p', null, user ? 'Saved to your private chat history.' : 'Not saved: sign in to keep this chat.')),
                    h('label', { className: 'assistant-mode' },
                        h('input', { type: 'checkbox', checked: this.state.useLlm, disabled: chatLoading,
                            onChange: event => this.setState({ useLlm: event.target.checked }) }), 'Use configured AI provider')),
                ...this.renderConversation()));
    }
    renderProfile() {
        const { user, circles, chatSessions, profileSecurity } = this.state;
        if (!user) return h('div', { className: 'page care-workspace' },
            h(Heading, { title: 'My profile', subtitle: 'Your account details, security and care teams.' }),
            this.renderLock('Your profile'));
        const name = cleanDisplayLabel(user.name);
        const security = profileSecurity && profileSecurity.status === 'ready' ? profileSecurity : null;
        const signInMethod = security ? (security.requires_password_to_disable ? 'Email and password' : 'Google account') : 'Checking\u2026';
        const twoFactor = !profileSecurity || profileSecurity.status === 'loading' ? 'Checking\u2026'
            : !security ? 'Unavailable' : security.enabled ? 'On \u00B7 ' + security.backup_codes_remaining + ' backup codes left' : 'Off';
        const row = (label, value) => h('div', { className: 'profile-row' }, h('dt', null, label), h('dd', null, value));
        return h('div', { className: 'page care-workspace profile-page' },
            h(Heading, { title: 'My profile', subtitle: 'Your account details, security and care teams.' }),
            h('div', { className: 'profile-grid' },
                h('section', { className: 'panel profile-card', 'aria-labelledby': 'profile-name' },
                    h('div', { className: 'profile-identity' },
                        h('span', { className: 'profile-avatar', 'aria-hidden': 'true' }, name.charAt(0).toUpperCase()),
                        h('div', null,
                            h('h2', { id: 'profile-name' }, name),
                            h('p', null, user.email),
                            h(Badge, { variant: user.role === 'admin' ? 'verified' : 'neutral' }, user.role === 'admin' ? 'Administrator' : 'Caregiver'))),
                    h('dl', { className: 'profile-details' },
                        row('Sign-in method', signInMethod),
                        row('Two-factor authentication', twoFactor),
                        row('Saved chats', String(chatSessions.length)),
                        row('Care circles', String(circles.length))),
                    h('div', { className: 'security-actions-row' },
                        h('button', { type: 'button', className: 'btn btn-primary small', onClick: () => this.changeView('privacy') },
                            h(Icon, { name: 'shield', size: 15 }), ' Privacy & security settings'),
                        h('button', { type: 'button', className: 'btn btn-outline small', onClick: () => this.changeView('chat') },
                            h(Icon, { name: 'chat', size: 15 }), ' My chats'),
                        user.role === 'admin' && h('button', { type: 'button', className: 'btn btn-outline small', onClick: () => this.changeView('admin') },
                            h(Icon, { name: 'settings', size: 15 }), ' Admin console'),
                        h('button', { type: 'button', className: 'btn btn-outline small', onClick: () => this.requestSignOut() },
                            h(Icon, { name: 'logout', size: 15 }), ' Sign out'))),
                h('section', { className: 'panel profile-card', 'aria-label': 'My care circles' },
                    h(SectionTitle, { title: 'My care circles', label: 'Teams you can see and contribute to.' }),
                    circles.length ? h('ul', { className: 'profile-circle-list' }, circles.map(c => {
                        const me = c.members.find(m => m.id === user.id);
                        return h('li', { key: c.id },
                            h('button', { type: 'button', className: 'profile-circle-link', onClick: () => this.setState({ activeCircleId: c.id }, () => this.changeView('circles')) },
                                h('strong', null, cleanDisplayLabel(c.name)),
                                h('small', null, (cleanDisplayLabel(c.recipient_name) || 'Care recipient not specified') + ' \u00B7 ' + c.stage)),
                            h(Badge, { variant: me && me.role === 'owner' ? 'verified' : 'neutral' }, me ? (me.role === 'temporary_carer' ? 'Temporary carer' : me.role) : 'member'));
                    })) : h(Empty, { icon: 'users', title: 'No care circles yet', detail: 'Create one to coordinate care with family members.' }))));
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
    renderCirclePicker() { return h("div", { className: "circle-picker" }, this.state.circles.map(c => h("button", { className: 'circle-pill ' + (c.id === this.state.activeCircleId ? 'selected' : ''), key: c.id, onClick: () => this.setState({ activeCircleId: c.id }) }, cleanDisplayLabel(c.name)))); }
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
                                h("h2", null, cleanDisplayLabel(circle.name)),
                                h("p", null,
                                    cleanDisplayLabel(circle.recipient_name) || 'Care recipient not specified',
                                    " \u00B7 ",
                                    circle.stage))),
                        h("div", { className: "member-avatars" }, circle.members.map(m => h("div", { className: "member-tag", key: m.id },
                            h("span", null, cleanDisplayLabel(m.name).slice(0, 1)),
                            cleanDisplayLabel(m.name),
                            " ",
                            h("small", null,
                                "\u00B7 ",
                                m.role)))),
                        h("div", { className: "soft-divider" }),
                        h(SectionTitle, { title: "Shared tasks", label: "Keep track of the next care activities." }),
                        h("form", { className: "inline-task-form", onSubmit: (e) => { e.preventDefault(); this.addTask(); } },
                            h("input", { placeholder: "New task (e.g. prepare appointment notes)", value: taskName, onChange: (e) => this.setState({ taskName: e.target.value }), required: true }),
                            h("input", { type: "date", value: taskDate, onChange: (e) => this.setState({ taskDate: e.target.value }) }),
                            h("button", { className: "btn btn-primary", type: "submit", disabled: !!this.state.pendingAction, "aria-busy": this.state.pendingAction === 'task' || undefined },
                                h(Icon, { name: "plus", size: 15 }),
                                this.actionLabel('task', " Add", " Adding\u2026"))),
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
                            h("button", { className: "btn btn-primary wide", onClick: () => this.createCircle(), disabled: !newCircleName.trim() || !!this.state.pendingAction, "aria-busy": this.state.pendingAction === 'circle' || undefined },
                                h(Icon, { name: "plus", size: 16 }),
                                this.actionLabel('circle', " Create Care Circle", " Creating circle\u2026"))))),
                circle && typeof CircleSecurityPanel !== 'undefined' && h(CircleSecurityPanel, { app: this, circle })),
            h(Notice, null, "Shared observations are encrypted at rest for authorized circle members. Use this workspace for family coordination alongside professional clinical care."));
    }
    renderLogs() {
        const { user, logDate, logMood, logMeals, logVitals, logBehaviors, logActivities, logNotes } = this.state;
        const circle = this.activeCircle();
        return h("div", { className: "page care-workspace journal-page" },
            h(Heading, { title: "Daily care logs", subtitle: "Record day-to-day observations and share a clear, organized update with your care circle." }),
            !user ? this.renderLock('Keep daily care notes together') : h("div", null,
                this.renderCirclePicker(),
                circle ? h("div", { className: "logs-layout" },
                    h("div", { className: "panel log-form" },
                        h(SectionTitle, { title: "New daily entry", label: 'For ' + cleanDisplayLabel(circle.name) }),
                        h("div", { className: "form-grid-two" },
                            h(Field, { label: "Date" },
                                h("input", { type: "date", value: logDate, onChange: (e) => this.setState({ logDate: e.target.value }) })),
                            h(Field, { label: "General mood" },
                                h("select", { value: logMood, onChange: (e) => this.setState({ logMood: e.target.value }) }, ['Calm', 'Content', 'Restless', 'Tired', 'Uncertain', 'Other'].map(v => h("option", { key: v, value: v }, v === 'Content' ? 'Content (mood)' : v))))),
                        h(Field, { label: "Meals & hydration" },
                            h("textarea", { rows: 2, placeholder: "Appetite, meals, and fluid intake...", value: logMeals, onChange: (e) => this.setState({ logMeals: e.target.value }) })),
                        h(Field, { label: "Vitals (optional)" },
                            h("textarea", { rows: 2, placeholder: "e.g. BP 120/78 mmHg, Temp 36.6°C", value: logVitals, onChange: (e) => this.setState({ logVitals: e.target.value }) })),
                        h(Field, { label: "Behaviour observations" },
                            h("textarea", { rows: 2, placeholder: "Daily patterns, comfort cues, or triggers...", value: logBehaviors, onChange: (e) => this.setState({ logBehaviors: e.target.value }) })),
                        h(Field, { label: "Daily activities" },
                            h("textarea", { rows: 2, placeholder: "Walk, games, conversation, rest...", value: logActivities, onChange: (e) => this.setState({ logActivities: e.target.value }) })),
                        h(Field, { label: "Additional notes" },
                            h("textarea", { rows: 3, placeholder: "Anything your care team should know for the next shift...", value: logNotes, onChange: (e) => this.setState({ logNotes: e.target.value }) })),
                        h("button", { className: "btn btn-primary wide", onClick: () => this.addLog(), disabled: !!this.state.pendingAction, "aria-busy": this.state.pendingAction === 'log' || undefined },
                            h(Icon, { name: "check", size: 17 }),
                            this.actionLabel('log', " Save care log", " Saving care log\u2026"))),
                    h("div", { className: "panel log-history" },
                        h(SectionTitle, { title: "Previous entries", label: circle.logs.length + ' notes in this circle' }),
                        circle.patient && h("div", { className: "agent-item" },
                            h("strong", null, "Care recipient profile"),
                            h("p", null,
                                cleanDisplayLabel(circle.recipient_name),
                                " \u00B7 ",
                                circle.patient.age,
                                " \u00B7 ",
                                circle.stage),
                            h("p", null, circle.patient.background),
                            h("p", null, circle.patient.needs)),
                        circle.logs.map(l => h(LogHistoryEntry, { key: l.id, log: l, onRefresh: () => this.refreshPrivate() })),
                        !circle.logs.length && h(Empty, { icon: "file", title: "No entries yet", detail: "Add your first daily care log to see it here." }))) : h(Empty, { icon: "users", title: "No care circle selected", detail: "Create one from Care Circles before writing a care log." })),
            h(Notice, null, "Daily care logs support family coordination with tamper-evident SHA-256 integrity and AES-256-GCM encryption, and do not replace formal hospital medical records."));
    }
    renderAdmin() {
        const { user, resources, knowledge, adminOverview } = this.state;
        return h("div", { className: "page" },
            h(Heading, { eyebrow: "PLATFORM MANAGEMENT", title: "Admin console", subtitle: "Manage service institutions and care guides." }),
            user?.role !== 'admin' ? this.renderLock('Administrator access required') : h("div", null,
                h("div", { className: "admin-stats" }, [
                    ['Users', adminOverview?.users || 0, 'users'],
                    ['Resources', adminOverview?.resources || 0, 'building'],
                    ['Verified', adminOverview?.verified_resources || 0, 'check'],
                    ['Knowledge docs', adminOverview?.knowledge_documents || 0, 'book'],
                    ['Unanswered Qs', adminOverview?.unanswered_questions || 0, 'chat'],
                    ['Security events', adminOverview?.security_events || 0, 'shield'],
                    ['Open alerts', adminOverview?.open_security_alerts || 0, 'bell'],
                ].map(([label, value, icon]) => h("div", { className: "admin-stat", key: label },
                    h(Icon, { name: icon, size: 22 }), h("strong", null, value), h("span", null, label)))),
                h(AdminCatalog, { resources, guides: knowledge,
                    refresh: async () => { await this.refreshPublic(); await this.refreshPrivate(); },
                    notify: (message, type) => this.showToast(message, type) }),
                typeof AdminSecurityGovernance !== 'undefined' && h(AdminSecurityGovernance, {
                    notify: (message, type) => this.showToast(message, type) })));
    }
    renderLogin() {
        const { authMode, authName, authEmail, authPassword, authError, authInfo, showPassword, confirmPassword, resetToken, mfaRequired, mfaCode, busy } = this.state;
        const recovery = authMode === 'forgot' || authMode === 'reset';
        const titles = { login: 'Sign in to CareBridge', register: 'Create an account', forgot: 'Forgot your password?', reset: 'Choose a new password' };
        const descriptions = { login: 'Sign in to your space for shared care.', register: 'Create an account and bring your care team together.', forgot: 'Enter your email and we will send you a reset link.', reset: 'Choose a strong password to keep your care space secure.' };
        if (mfaRequired) {
            return h("section", { className: "edition-wrap account-page care-workspace", "aria-labelledby": "auth-title" },
                h(FamilyPhoto, { className: "account-photo" }),
                h("div", { className: "account-form" },
                    h("div", { className: "account-top-bar" },
                        h("div", { className: "account-brand" },
                            h(BrandLogo, { size: 32 }),
                            h("strong", null, "CareBridge")),
                        h("button", { type: "button", className: "map-link account-back", onClick: () => this.closeAuth() }, "Back")),
                    h("h1", { id: "auth-title" }, "Two-factor verification"),
                    h("p", { id: "auth-description" }, "Enter the 6-digit code from your authenticator app or an 8-character single-use backup code."),
                    authError && h("div", { className: "auth-error", role: "alert" },
                        h(Icon, { name: "info", size: 17 }),
                        h("span", null, authError)),
                    authInfo && h("div", { className: "auth-info", role: "status" },
                        h(Icon, { name: "check", size: 17 }),
                        h("span", null, authInfo)),
                    h("form", { onSubmit: (e) => { e.preventDefault(); this.submitMfa(); }, "aria-busy": busy },
                        h(Field, { label: "Authenticator or backup code" },
                            h("input", { id: "auth-mfa-code", required: true, autoComplete: "one-time-code", maxLength: 16, value: mfaCode, onChange: (e) => this.setState({ mfaCode: e.target.value }), placeholder: "123456 or ABCD-EFGH" })),
                        h("button", { className: "btn btn-primary wide auth-submit", type: "submit", disabled: busy || mfaCode.trim().length < 6 },
                            busy ? 'Verifying...' : 'Verify and sign in',
                            h(Icon, { name: "arrow", size: 17 }))),
                    h("button", { type: "button", className: "auth-back-link", disabled: busy, onClick: () => this.setState({ mfaRequired: false, mfaToken: '', mfaCode: '', authError: '', authInfo: '' }) }, "Back to sign in"),
                    h("div", { className: "modal-fineprint" },
                        h(Icon, { name: "shield", size: 13 }),
                        h("span", null, "Protected by RFC 6238 TOTP two-factor authentication with replay protection."))));
        }
        return h("section", { className: "edition-wrap account-page care-workspace", "aria-labelledby": "auth-title" },
            h(FamilyPhoto, { className: "account-photo" }),
            h("div", { className: "account-form" },
                h("div", { className: "account-top-bar" },
                    h("div", { className: "account-brand" },
                        h(BrandLogo, { size: 32 }),
                        h("strong", null, "CareBridge")),
                    h("button", { type: "button", className: "map-link account-back", onClick: () => this.closeAuth() }, "Back")),
                h("h1", { id: "auth-title" }, titles[authMode]),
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
                h("form", { onSubmit: (e) => {
                    e.preventDefault();
                    if (recovery) this.recoverPassword();
                    else this.auth();
                }, "aria-busy": busy },
                    authMode === 'register' && h(Field, { label: "Full name" },
                        h("input", { required: true, autoComplete: "name", maxLength: 100, minLength: 2, value: authName, onChange: (e) => this.setState({ authName: e.target.value }), placeholder: "Your name" })),
                    authMode !== 'reset' && h(Field, { label: "Email address" },
                        h("input", { id: "auth-email", required: true, type: "email", autoComplete: "email", maxLength: 200, value: authEmail, onChange: (e) => this.setState({ authEmail: e.target.value }), placeholder: "you@example.com" })),
                    authMode !== 'forgot' && h(Field, { label: authMode === 'reset' ? 'New password' : 'Password' },
                        h("div", { className: "password-input" },
                            h("input", { id: "auth-password", required: true, type: showPassword ? 'text' : 'password', autoComplete: authMode === 'register' || authMode === 'reset' ? 'new-password' : 'current-password', value: authPassword, onChange: (e) => this.setState({ authPassword: e.target.value }), placeholder: authMode === 'login' ? 'Enter password' : 'At least 8 characters', minLength: authMode === 'login' ? 1 : 8, maxLength: authMode === 'reset' ? 128 : undefined }),
                            h("button", { type: "button", className: "icon-btn", "aria-label": showPassword ? 'Hide password' : 'Show password', "aria-pressed": showPassword, onClick: () => this.setState({ showPassword: !showPassword }) },
                                h(Icon, { name: "eye", size: 18 })))),
                    (authMode === 'register' || authMode === 'reset') && h(Field, { label: authMode === 'register' ? "Confirm password" : "Confirm new password" },
                        h("input", { required: true, id: "auth-confirm-password", type: showPassword ? 'text' : 'password', autoComplete: "new-password", minLength: 8, maxLength: 128, value: confirmPassword, onChange: (e) => this.setState({ confirmPassword: e.target.value, authError: '' }), placeholder: "Enter your password again" })),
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
                    h("div", { className: "demo-account-list" }, [['Caregiver demo', 'caregiver@demo.local'], ['Sleep care family demo', 'family.sleep@demo.local'], ['Bathing care family demo', 'family.bathing@demo.local'], ['Repetition care family demo', 'family.repetition@demo.local']].map(([label, email]) => h("button", { key: email, disabled: busy, onClick: () => this.auth(email, 'Demo12345!') },
                        label,
                        h(Icon, { name: "arrow", size: 14 }))))),
                h("div", { className: "modal-fineprint" },
                    h(Icon, { name: "shield", size: 13 }),
                    h("span", null, "Protected with AES-256-GCM encrypted care records and PDPA privacy safeguards."))));
    }
    renderDetail() { const r = this.state.resourceDetail; if (!r)
        return null; return h("div", { className: "modal-backdrop", onClick: () => this.setState({ resourceDetail: null }) },
        h("div", { className: "detail-modal", role: "dialog", "aria-modal": true, "aria-labelledby": "resource-detail-title", onClick: (e) => e.stopPropagation() },
            h("button", { className: "modal-x", "aria-label": "Close details", onClick: () => this.setState({ resourceDetail: null }) },
                h(Icon, { name: "close" })),
            h("div", { className: "resource-icon large" },
                h(Icon, { name: "building", size: 28 })),
            h(Badge, { variant: r.verified ? 'verified' : 'neutral' }, r.verified ? 'Verified' : r.demo ? 'Sample listing' : 'Directory listing'),
            h("h2", { id: "resource-detail-title" }, cleanDisplayLabel(r.name)),
            h("p", null, r.description),
            h("div", { className: "detail-lines" },
                h("div", null,
                    h(Icon, { name: "pin", size: 17 }),
                    h("span", null,
                        r.city + (r.state && r.state !== r.city ? ', ' + r.state : ''),
                        " \u00B7 ",
                        r.address || 'Address not provided')),
                Number.isFinite(r.latitude) && Number.isFinite(r.longitude) && h("div", null,
                    h(Icon, { name: "map", size: 17 }),
                    h("span", null, h("a", { href: 'https://www.openstreetmap.org/?mlat=' + r.latitude + '&mlon=' + r.longitude + '#map=17/' + r.latitude + '/' + r.longitude,
                        target: "_blank", rel: "noopener noreferrer" }, 'View on OpenStreetMap', h("span", { className: "visually-hidden" }, " (opens in a new tab)"), " \u2197"))),
                r.phone && h("div", null,
                    h(Icon, { name: "chat", size: 17 }),
                    h("span", null, h("a", { href: 'tel:' + r.phone.replace(/[^0-9+]/g, '') }, r.phone))),
                /^https?:\/\//i.test(r.website || '') && h("div", null,
                    h(Icon, { name: "compass", size: 17 }),
                    h("span", null, h("a", { href: r.website, target: "_blank", rel: "noopener noreferrer" },
                        r.website.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, ''), h("span", { className: "visually-hidden" }, " (opens in a new tab)"), " \u2197"))),
                r.verified && r.verified_on && h("div", null,
                    h(Icon, { name: "check", size: 17 }),
                    h("span", null, 'Checked by CareBridge on', ' ', new Intl.DateTimeFormat({ en: 'en-MY', ms: 'ms-MY', zh: 'zh-MY' }[this.state.language] || 'en-MY',
                        { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(r.verified_on + 'T00:00:00')))),
                h("div", null,
                    h(Icon, { name: "heart", size: 17 }),
                    h("span", null,
                        r.type,
                        " \u00B7 ",
                        r.stage || 'Stages accepted: not published')),
                h("div", null,
                    h(Icon, { name: "file", size: 17 }),
                    h("span", null, sourceHost(r.source)
                        ? h("a", { href: r.source, target: "_blank", rel: "noopener noreferrer" }, 'Source:', ' ', sourceHost(r.source), h("span", { className: "visually-hidden" }, " (opens in a new tab)"), " \u2197")
                        : r.source || 'Source not supplied'))),
            h(Notice, null, "Please confirm current operating hours, availability, and care suitability directly with the service provider."),
            h("button", { className: "btn btn-primary wide", onClick: () => this.setState({ resourceDetail: null }) }, "Close details"))); }
    render() {
        const { view, user, loginOpen, resourceDetail } = this.state;
        const modal = Boolean(resourceDetail);
        const adminCovered = modal || Boolean(this.state.signOutConfirm);
        if (user && user.role === 'admin' && !loginOpen && typeof AdminConsole !== 'undefined') {
            return h("div", { className: "editorial-app admin-app" },
                h("div", { inert: adminCovered ? '' : undefined, "aria-hidden": adminCovered ? true : undefined }, h(AdminConsole, { app: this })),
                this.renderDetail(),
                this.renderSignOutConfirm(),
                this.renderToast());
        }
        // While the phone menu is open, the page behind it cannot be reached.
        const covered = modal || this.state.mobileNavOpen || Boolean(this.state.signOutConfirm);
        return h("div", { className: "editorial-app" + (this.state.chatOpen ? " chat-is-open" : "") + (this.state.view === 'chat' && !this.state.loginOpen ? " chat-view" : "") },
        h("div", { className: "edition-frame", inert: covered ? '' : undefined, "aria-hidden": covered ? true : undefined },
            this.state.adminPreview && typeof AdminPreviewBar !== 'undefined' && h(AdminPreviewBar, { app: this }),
            h(EditorialHeader, { app: this }),
            h("main", { className: "edition-main" },
                loginOpen ? this.renderLogin() : h('div', { className: 'edition-view' },
                view === 'agent' && h(AgentPanel, { user, circles: this.state.circles, onLogin: () => this.setState({ loginOpen: true }), onRefresh: () => this.refreshPrivate() }),
                view === 'overview' && (user ? this.renderOverview() : h(EditorialHome, { app: this })),
                view === 'resources' && h(EditorialDirectory, { app: this }),
                view === 'navigator' && this.renderNavigator(),
                view === 'knowledge' && this.renderKnowledge(),
                view === 'schedule' && h(CareSchedule, { app: this }),
                view === 'circles' && this.renderCircles(),
                view === 'logs' && this.renderLogs(),
                view === 'privacy' && typeof PrivacySecurityCenter !== 'undefined' && h(PrivacySecurityCenter, { app: this }),
                view === 'admin' && this.renderAdmin(),
                view === 'chat' && this.renderChatPage(),
                view === 'profile' && this.renderProfile())),
            h(EditorialFooter, { app: this }),
            this.renderChat()),
        h(MobileNav, { app: this }),
        this.renderDetail(),
        this.renderSignOutConfirm(),
        this.state.authRestoring && !this.state.toast && h("div", { className: "toast", role: "status" }, h("span", null, "Signing you in\u2026")),
        this.state.toast && h("div", { className: 'toast ' + this.state.toast.type, role: "alert" },
            this.state.toast.type === 'error' ? h(Icon, { name: "info", size: 18 }) : h(Icon, { name: "check", size: 18 }),
            h("span", null, this.state.toast.message),
            h("button", { 'aria-label': 'Dismiss notification', onClick: () => this.setState({ toast: null }) },
                h(Icon, { name: "close", size: 15 })))); }
}
ReactDOM.render(h(App, null), document.getElementById('root'));
