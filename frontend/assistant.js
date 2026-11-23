"use strict";
const STATUS_PROMPTS = ['What medication has the patient taken recently?', 'What incidents or symptoms were recorded recently?', 'How has the patient been recently?'];
const CORE_PROMPTS = ['Find care facilities in Kuala Lumpur under RM 3000 per month', 'How has the patient been recently?', 'Help me record a care observation'];
const SCHEDULE_PROMPTS = ['I am unavailable on Tuesday 09:00–12:00', 'Preview the care schedule', 'Prepare a care handover'];
const LOG_LABELS = {
    date: 'Observation date', medications: 'Medications taken', incidents: 'Episodes or symptoms',
    mood: 'General mood', meals: 'Meals & hydration', vitals: 'Vitals', behaviors: 'Behaviour observations',
    activities: 'Daily activities', notes: 'Additional notes'
};
const PREF_LABELS = {
    language: 'Answer language', city: 'City or state', max_budget: 'Monthly budget limit (RM)', service: 'Service type',
    facility_language: 'Care language', min_rating: 'Minimum rating', availability: 'Availability', wheelchair: 'Wheelchair access', transport: 'Transport offered'
};
const FACILITY_REASON_LABELS = { ...PREF_LABELS, language: 'Care language', q: 'Facility name or keyword' };
function dayString(offset = 0) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kuala_Lumpur', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).map(part => [part.type, part.value]));
    const today = new Date(parts.year + '-' + parts.month + '-' + parts.day + 'T00:00:00Z');
    today.setUTCDate(today.getUTCDate() + offset);
    return today.toISOString().slice(0, 10);
}
function usualSchedule() { return { start: dayString(), end: dayString(6) }; }
function schedulePrefix(circleId) { return '/circles/' + circleId + '/schedule'; }
function threadKey(user, circleId) { var _a; return 'carebridge_assistant_thread_' + ((_a = user === null || user === void 0 ? void 0 : user.id) !== null && _a !== void 0 ? _a : 'guest') + '_' + (circleId !== null && circleId !== void 0 ? circleId : 'general'); }
function readThread(user, circleId) {
    try {
        return sessionStorage.getItem(threadKey(user, circleId)) || '';
    }
    catch (_) {
        return '';
    }
}
function writeThread(user, circleId, id) {
    try {
        if (id)
            sessionStorage.setItem(threadKey(user, circleId), id);
        else
            sessionStorage.removeItem(threadKey(user, circleId));
    }
    catch (_) { }
}
function memoryQuery(circleId, threadId) {
    const params = new URLSearchParams();
    if (circleId)
        params.set('circle_id', String(circleId));
    if (threadId)
        params.set('thread_id', threadId);
    return '?' + params.toString();
}
function startThreadId() {
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}
class StructuredLogCard extends React.Component {
    constructor() {
        super(...arguments);
        this.state = { values: { date: this.props.draft.date, medications: '', incidents: '', mood: '', meals: '', vitals: '', behaviors: '', activities: '', notes: this.props.draft.notes || '', ...this.props.draft.values }, busy: false, saved: false, error: '' };
    }
    async confirm() {
        if (this.state.busy || this.state.saved)
            return;
        this.setState({ busy: true, error: '' });
        try {
            await api('/agent/care-log-drafts/' + encodeURIComponent(this.props.draft.id) + '/confirm', 'POST', this.state.values);
            this.setState({ busy: false, saved: true });
            this.props.onSaved();
        }
        catch (error) {
            this.setState({ busy: false, error: error.message });
        }
    }
    render() {
        const { draft } = this.props;
        const { values, busy, saved, error } = this.state;
        return h("form", { className: "assistant-draft", onSubmit: (e) => { e.preventDefault(); this.confirm(); } },
            h("strong", null, "Care record draft"),
            draft.recipient_name && h("p", null, draft.recipient_name),
            h("p", null, "Review the fields before saving them to the care log."),
            draft.organized_by_ai === false && h("p", null, "The original description is in the notes. You can fill in the other fields."),
            h("table", { className: "draft-table" },
                h("tbody", null, Object.keys(LOG_LABELS).map(key => h("tr", { key: key },
                    h("th", { scope: "row" },
                        h("label", { htmlFor: draft.id + '-' + key }, LOG_LABELS[key])),
                    h("td", null, key === 'date' ? h("input", { id: draft.id + '-' + key, type: "date", required: true, disabled: saved || busy, value: values[key], onChange: (e) => this.setState({ values: { ...values, [key]: e.target.value } }) })
                        : h("textarea", { id: draft.id + '-' + key, rows: 2, maxLength: key === 'medications' || key === 'incidents' ? 2000 : 5000, disabled: saved || busy, value: values[key], onChange: (e) => this.setState({ values: { ...values, [key]: e.target.value } }) })))))),
            error && h(Notice, { kind: "warning" }, error),
            saved ? h("p", { role: "status" }, "Care record saved.") : h("button", { className: "btn btn-primary small", type: "submit", disabled: busy || !values.date }, "Confirm and save record"));
    }
}
function scheduleDates({ start, end }) {
    const current = new Date(start + 'T00:00:00Z');
    if (!Number.isFinite(current.getTime()))
        return [];
    const dates = [];
    for (let i = 0; i < 31 && current.toISOString().slice(0, 10) <= end; i++) {
        dates.push(current.toISOString().slice(0, 10));
        current.setUTCDate(current.getUTCDate() + 1);
    }
    return dates;
}
function timeAt(minutes) {
    return String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
}
const HALF_HOURS = Array.from({ length: 48 }, (_, i) => ({ start_time: timeAt(i * 30), end_time: timeAt((i + 1) * 30) }));
const SCHEDULE_TIME = /^(?:(?:[01]\d|2[0-3]):[0-5]\d|24:00)$/;
function isScheduleInterval(block) {
    return SCHEDULE_TIME.test(block.start_time) && SCHEDULE_TIME.test(block.end_time) && block.start_time < block.end_time;
}
function mergedIntervals(blocks) {
    const merged = [];
    for (const block of [...blocks].sort((a, b) => a.start_time.localeCompare(b.start_time))) {
        const last = merged[merged.length - 1];
        if (!last || last.end_time < block.start_time)
            merged.push({ ...block });
        else if (last.end_time < block.end_time)
            last.end_time = block.end_time;
    }
    return merged;
}
function editTimeWindow(blocks, day, start, end, unavailable) {
    const edited = blocks.filter(block => block.date === day && isScheduleInterval(block));
    const untouched = blocks.filter(block => block.date !== day || !isScheduleInterval(block));
    if (unavailable)
        return [...untouched, ...mergedIntervals([...edited, { date: day, start_time: start, end_time: end }])];
    const remaining = [];
    for (const block of edited) {
        if (block.end_time <= start || block.start_time >= end) {
            remaining.push(block);
        }
        else {
            if (block.start_time < start)
                remaining.push({ ...block, end_time: start });
            if (block.end_time > end)
                remaining.push({ ...block, start_time: end });
        }
    }
    return [...untouched, ...mergedIntervals(remaining)];
}
function ScheduleSheet(p) {
    const weekday = new Intl.DateTimeFormat(document.documentElement.lang || 'en', { weekday: 'short', timeZone: 'UTC' });
    return h("div", { className: ['schedule-sheet-scroll', p.variant].filter(Boolean).join(' '), ref: p.scrollRef },
        h("table", { className: "schedule-sheet", "aria-label": translatedLabel(p.label) },
            h("thead", null,
                h("tr", null,
                    h("th", { scope: "col" }, p.columnLabel),
                    p.dates.map(day => h("th", { scope: "col", key: day },
                        h("span", { className: "schedule-sheet-date" }, day),
                        h("span", { className: "schedule-sheet-weekday" }, weekday.format(new Date(day + 'T00:00:00Z'))))))),
            h("tbody", null, p.rows.map((row, rowIndex) => h("tr", { key: row.key, "data-time": row.key },
                h("th", { scope: "row" },
                    row.label,
                    row.detail && h("span", { className: "schedule-sheet-label-detail" }, row.detail)),
                p.dates.map((day, dateIndex) => {
                    const cell = p.renderCell(day, row, dateIndex, rowIndex);
                    return h("td", { key: day, className: ['schedule-sheet-cell', cell.status].filter(Boolean).join(' ') }, cell.content);
                }))))));
}
function SheetLegend(p) {
    return h("div", { className: "schedule-sheet-legend" }, p.items.map(item => h("span", { key: item.status, className: 'schedule-sheet-key ' + item.status }, item.label)));
}
class AvailabilitySheet extends React.Component {
    constructor() {
        super(...arguments);
        this.state = { activeDay: 0, activeSlot: 16 };
        this.scrollNode = null;
        this.anchor = null;
    }
    componentDidMount() { this.scrollToRelevantTime(); }
    componentDidUpdate(previous) {
        if (previous.range.start === this.props.range.start && previous.range.end === this.props.range.end)
            return;
        this.anchor = null;
        this.setState({ activeDay: 0, activeSlot: 16 });
        this.scrollToRelevantTime();
    }
    scrollToRelevantTime() {
        var _a;
        const first = this.props.blocks.filter(isScheduleInterval).sort((a, b) => a.start_time.localeCompare(b.start_time))[0];
        const minutes = first ? Number(first.start_time.slice(0, 2)) * 60 + Number(first.start_time.slice(3)) : 8 * 60;
        const slot = Math.floor(minutes / 30);
        const target = (_a = this.scrollNode) === null || _a === void 0 ? void 0 : _a.querySelector('tr[data-time="' + HALF_HOURS[slot].start_time + '"]');
        if (target && this.scrollNode) {
            const header = this.scrollNode.querySelector('thead');
            this.scrollNode.scrollTop = target.getBoundingClientRect().top - this.scrollNode.getBoundingClientRect().top
                + this.scrollNode.scrollTop - ((header === null || header === void 0 ? void 0 : header.getBoundingClientRect().height) || 0);
            this.setState({ activeDay: Math.max(0, scheduleDates(this.props.range).indexOf((first === null || first === void 0 ? void 0 : first.date) || '')), activeSlot: slot });
        }
    }
    onArrow(event, col, row, dayCount) {
        var _a, _b;
        const offsets = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
        const step = offsets[event.key];
        if (!step)
            return;
        event.preventDefault();
        const day = Math.max(0, Math.min(dayCount - 1, col + step[0]));
        const slot = Math.max(0, Math.min(HALF_HOURS.length - 1, row + step[1]));
        (_b = (_a = this.scrollNode) === null || _a === void 0 ? void 0 : _a.querySelector('button[data-cell="' + day + ':' + slot + '"]')) === null || _b === void 0 ? void 0 : _b.focus();
    }
    toggle(dates, day, slot, isUnavailable, extend) {
        let unavailable = !isUnavailable;
        let days = [day, day], slots = [slot, slot];
        if (extend && this.anchor) {
            days = [Math.min(day, this.anchor.day), Math.max(day, this.anchor.day)];
            slots = [Math.min(slot, this.anchor.slot), Math.max(slot, this.anchor.slot)];
            unavailable = this.anchor.unavailable;
        }
        else {
            this.anchor = { day, slot, unavailable };
        }
        let next = this.props.blocks;
        for (let col = days[0]; col <= days[1]; col++) {
            next = editTimeWindow(next, dates[col], HALF_HOURS[slots[0]].start_time, HALF_HOURS[slots[1]].end_time, unavailable);
        }
        this.props.onChange(next);
    }
    render() {
        const { blocks, range, disabled, onChange } = this.props;
        const dates = scheduleDates(range);
        const grouped = new Map(dates.map(day => [day, mergedIntervals(blocks.filter(block => block.date === day && isScheduleInterval(block)))]));
        return h("div", { className: "schedule-block-fields" },
            h(SheetLegend, { items: [{ status: 'is-unavailable', label: 'Unavailable' }, { status: 'is-partial', label: 'Partially unavailable' },
                    { status: 'is-free', label: 'Available in this draft' }] }),
            !disabled && h("p", { className: "muted" },
                h("span", null, "Click a cell to mark or clear 30 minutes."),
                " ",
                h("span", null, "Hold Shift and click to fill or clear a range.")),
            h(ScheduleSheet, { label: "Availability spreadsheet", columnLabel: "Time slot", variant: "schedule-sheet-availability", dates: dates, rows: HALF_HOURS.map(slot => ({ key: slot.start_time, label: slot.start_time + '–' + slot.end_time })), scrollRef: (node) => { this.scrollNode = node; }, renderCell: (day, row, col, index) => {
                    const { start_time: start, end_time: end } = HALF_HOURS[index];
                    const spans = grouped.get(day) || [];
                    const occupied = spans.some(block => block.start_time < end && start < block.end_time);
                    const full = spans.some(block => block.start_time <= start && block.end_time >= end);
                    const label = translatedLabel(full ? 'Unavailable' : occupied ? 'Partially unavailable' : 'Available in this draft');
                    const status = full ? 'is-unavailable' : occupied ? 'is-partial' : 'is-free';
                    return { status, content: h("button", { className: "schedule-sheet-cell-button", type: "button", "data-cell": col + ':' + index, "aria-label": day + ' ' + row.label + ' · ' + label, "aria-pressed": full ? true : occupied ? 'mixed' : false, tabIndex: this.state.activeDay === col && this.state.activeSlot === index ? 0 : -1, disabled: disabled, onFocus: () => this.setState({ activeDay: col, activeSlot: index }), onKeyDown: (event) => this.onArrow(event, col, index, dates.length), onClick: (event) => this.toggle(dates, col, index, full, event.shiftKey) },
                            h("span", { "aria-hidden": "true" }, full ? '×' : occupied ? '◑' : '')) };
                } }),
            h("details", { className: "schedule-sheet-precise" },
                h("summary", null, "Precise start and end times"),
                h(SlotsTable, { blocks: blocks, range: range, disabled: disabled, onChange: onChange })));
    }
}
function SlotsTable(p) {
    const { blocks, onChange, range, disabled } = p;
    function edit(index, field, value) {
        onChange(blocks.map((row, i) => i === index ? { ...row, [field]: value } : row));
    }
    return h("div", { className: "schedule-block-fields" },
        blocks.length > 0 && h("div", { className: "schedule-table-scroll" },
            h("table", { className: "schedule-table" },
                h("thead", null,
                    h("tr", null,
                        h("th", null, "Date"),
                        h("th", null, "Start time"),
                        h("th", null, "End time"),
                        h("th", null,
                            h("span", { className: "sr-only" }, "Actions")))),
                h("tbody", null, blocks.map((block, i) => h("tr", { key: i },
                    h("td", null,
                        h("input", { type: "date", "aria-label": "Date", required: true, min: range.start, max: range.end, disabled: disabled, value: block.date, onChange: (event) => edit(i, 'date', event.target.value) })),
                    h("td", null,
                        h("input", { type: "time", "aria-label": "Start time", required: true, disabled: disabled, value: block.start_time, onChange: (event) => edit(i, 'start_time', event.target.value) })),
                    h("td", null,
                        h("input", { type: "text", "aria-label": "End time", placeholder: "HH:MM", required: true, pattern: "([01][0-9]|2[0-3]):[0-5][0-9]|24:00", maxLength: 5, disabled: disabled, value: block.end_time, onChange: (event) => edit(i, 'end_time', event.target.value) })),
                    h("td", null,
                        h("button", { className: "btn btn-outline micro", type: "button", disabled: disabled, onClick: () => onChange(blocks.filter((_, j) => i !== j)) }, "Remove"))))))),
        !blocks.length && h("p", { className: "muted" }, "No unavailable periods entered for this range."),
        !disabled && h("button", { className: "btn btn-outline micro", type: "button", onClick: () => onChange([...blocks, { date: range.start, start_time: '09:00', end_time: '12:00' }]) },
            h(Icon, { name: "plus", size: 15 }),
            " Add unavailable time"));
}
class AvailabilityCard extends React.Component {
    constructor() {
        super(...arguments);
        this.state = { blocks: [...this.props.draft.blocks], saving: false, saved: false, error: '', notice: '' };
    }
    async confirm() {
        const { draft } = this.props;
        const { blocks } = this.state;
        this.setState({ saving: true, error: '' });
        try {
            const payload = { start: draft.start, end: draft.end, blocks, confirm: true };
            const response = draft.workflow_id
                ? await api('/assistant/availability/' + encodeURIComponent(draft.workflow_id) + '/confirm', 'POST', payload)
                : await api(schedulePrefix(draft.circle_id) + '/availability', 'PUT', payload);
            this.setState({ saving: false, saved: true, notice: (response === null || response === void 0 ? void 0 : response.schedule_error) || (response === null || response === void 0 ? void 0 : response.schedule_notice) || '' });
            if ((response === null || response === void 0 ? void 0 : response.schedule_preview) || (response === null || response === void 0 ? void 0 : response.handover))
                this.props.onPlan(response.schedule_preview, response.handover);
        }
        catch (error) {
            this.setState({ saving: false, error: error.message });
        }
    }
    render() {
        var _a;
        const { draft } = this.props;
        const { blocks, saving, saved, error, notice } = this.state;
        return h("form", { className: "assistant-draft", onSubmit: (e) => { e.preventDefault(); this.confirm(); } },
            h("strong", null, "Unavailable time draft"),
            h("p", null,
                draft.start,
                " \u2013 ",
                draft.end,
                " \u00B7 Asia/Kuala_Lumpur"),
            !!((_a = draft.unparsed) === null || _a === void 0 ? void 0 : _a.length) && h(Notice, { kind: "warning" },
                h("strong", null, "Check these entries manually"),
                h("p", null, draft.unparsed.join(' · '))),
            h(AvailabilitySheet, { blocks: blocks, range: draft, disabled: saving || saved, onChange: (blocks) => this.setState({ blocks }) }),
            error && h(Notice, { kind: "warning" }, error),
            notice && h(Notice, null, notice),
            h("div", { className: "draft-actions" },
                saved ? h("strong", { role: "status" }, "Unavailable times saved.") : h("button", { className: "btn btn-primary small", type: "submit", disabled: saving }, "Confirm unavailable times"),
                saved && h("button", { className: "btn btn-outline small", type: "button", onClick: () => this.props.onPlan() }, "Open care schedule")));
    }
}
class PreferenceCard extends React.Component {
    constructor() {
        super(...arguments);
        this.state = { saved: false, busy: false, error: '' };
    }
    async confirm() {
        this.setState({ busy: true, error: '' });
        try {
            await api('/assistant/memory/preferences/drafts/' + encodeURIComponent(this.props.draft.id) + '/confirm', 'POST', {});
            this.setState({ saved: true, busy: false });
        }
        catch (error) {
            this.setState({ error: error.message, busy: false });
        }
    }
    render() {
        const { draft } = this.props;
        return h("div", { className: "assistant-draft" },
            h("strong", null, "Preference to remember"),
            h("p", null,
                PREF_LABELS[draft.key] || draft.key,
                " \u00B7 ",
                String(draft.value)),
            this.state.error && h(Notice, { kind: "warning" }, this.state.error),
            this.state.saved ? h("p", { role: "status" }, "Preference saved.") : h("button", { className: "btn btn-primary small", disabled: this.state.busy, onClick: () => this.confirm() }, "Remember this preference"));
    }
}
function HandoverCard(p) {
    return h("section", { className: "assistant-draft" },
        h("strong", null, "Care handover"),
        h("p", null, p.handover.date),
        h("p", { className: "preserve-lines" }, p.handover.summary));
}
class AssistantDrawer extends React.Component {
    constructor() {
        super(...arguments);
        this.state = {
            circleId: null, turns: [], question: '', useAi: false, loading: false, error: ''
        };
        this.request = 0;
        this.restored = false;
        this.displayArea = null;
        this.input = null;
    }
    componentDidMount() { if (this.props.open)
        this.activate(); }
    componentDidUpdate(previous, before) {
        var _a, _b;
        if (this.props.open && !previous.open)
            this.activate();
        if (this.props.open && !this.restored && this.props.circles.length !== previous.circles.length)
            this.restore();
        if (this.props.open && ((_a = this.props.prompt) === null || _a === void 0 ? void 0 : _a.sequence) !== ((_b = previous.prompt) === null || _b === void 0 ? void 0 : _b.sequence))
            this.applyPrompt();
        if (this.state.turns !== before.turns && this.displayArea)
            this.displayArea.scrollTop = this.displayArea.scrollHeight;
    }
    componentWillUnmount() { this.request++; }
    selectedCircle() { var _a; return (_a = this.state.circleId) !== null && _a !== void 0 ? _a : (this.props.circles.length === 1 ? this.props.circles[0].id : null); }
    activate() {
        if (this.input) {
            this.input.focus();
            this.input.setSelectionRange(this.input.value.length, this.input.value.length);
        }
        this.restore();
    }
    async restore() {
        if (this.restored || !this.props.user || this.state.turns.length)
            return;
        this.restored = true;
        const circleId = this.selectedCircle();
        const threadId = readThread(this.props.user, circleId);
        if (!threadId)
            return;
        const request = this.request;
        try {
            const memory = await api('/assistant/memory' + memoryQuery(circleId, threadId));
            if (request === this.request && !this.state.turns.length)
                this.setState({ turns: (memory.recent || []).map(item => ({ role: item.role, text: item.content })) });
        }
        catch (_) { }
    }
    switchCircle(circleId, next) {
        if (circleId === this.selectedCircle()) {
            next === null || next === void 0 ? void 0 : next();
            return;
        }
        this.request++;
        this.restored = false;
        this.setState({ circleId, turns: [], question: '', knowledgeId: undefined, loading: false, error: '' }, () => { this.restore(); next === null || next === void 0 ? void 0 : next(); });
    }
    applyPrompt() {
        const prompt = this.props.prompt;
        if (!prompt)
            return;
        const update = () => {
            var _a;
            this.setState({ question: (_a = prompt.text) !== null && _a !== void 0 ? _a : this.state.question, knowledgeId: prompt.knowledgeId }, () => {
                if (prompt.send)
                    this.send();
                else if (this.input) {
                    this.input.focus();
                    this.input.setSelectionRange(this.input.value.length, this.input.value.length);
                }
            });
        };
        if (prompt.circleId !== undefined && prompt.circleId !== this.selectedCircle())
            this.switchCircle(prompt.circleId, update);
        else
            update();
    }
    async send() {
        const { question, loading, knowledgeId, useAi, turns } = this.state;
        if (loading || !question.trim())
            return;
        const request = ++this.request;
        const circleId = this.selectedCircle();
        const threadId = readThread(this.props.user, circleId) || startThreadId();
        writeThread(this.props.user, circleId, threadId);
        this.setState({ turns: [...turns.slice(-39), { role: 'user', text: question.trim() }], question: '', knowledgeId: undefined, loading: true, error: '' });
        try {
            const result = await api('/assistant/chat', 'POST', { question: question.trim(), thread_id: threadId, circle_id: circleId,
                language: this.props.language, page: this.props.page, use_ai: useAi, knowledge_id: knowledgeId, schedule: this.props.page === 'schedule' ? this.props.schedule : undefined,
                history: this.props.user ? undefined : turns.filter(turn => !turn.result || (!turn.result.status && !turn.result.log_draft && !turn.result.availability_draft)).slice(-6).map(turn => ({ role: turn.role, content: turn.text.slice(0, 1000) })) });
            if (request !== this.request)
                return;
            if (result.thread_id)
                writeThread(this.props.user, circleId, result.thread_id);
            this.setState((state) => ({ turns: [...state.turns, { role: 'assistant', text: result.answer, result }], loading: false }));
        }
        catch (error) {
            if (request === this.request)
                this.setState({ question, knowledgeId, error: error.message, turns, loading: false });
        }
    }
    async clear() {
        const circleId = this.selectedCircle();
        const threadId = readThread(this.props.user, circleId);
        if (this.state.loading || !window.confirm(translatedLabel('Clear recent turns in this thread?')))
            return;
        try {
            if (threadId && this.props.user)
                await api('/assistant/memory/thread/' + encodeURIComponent(threadId) + memoryQuery(circleId), 'DELETE');
            writeThread(this.props.user, circleId, '');
            this.setState({ turns: [], question: '', knowledgeId: undefined, error: '' });
        }
        catch (error) {
            this.setState({ error: error.message });
        }
    }
    renderAnswer(turn) {
        const result = turn.result;
        const { citations, documents, log_draft: logDraft, status, availability_draft: availability, preference_draft: preference, schedule_preview: plan, handover } = result || {};
        const tool = result === null || result === void 0 ? void 0 : result.tool_result;
        return h("div", null,
            h("div", { className: "chat-text", lang: (result === null || result === void 0 ? void 0 : result.response_language) === 'zh' ? 'zh-Hans' : result === null || result === void 0 ? void 0 : result.response_language }, turn.text),
            logDraft && h(StructuredLogCard, { key: logDraft.id, draft: logDraft, onSaved: this.props.onSaved }),
            availability && h(AvailabilityCard, { draft: availability, onPlan: (preview, followupHandover) => this.props.onSchedule(availability.circle_id, preview, followupHandover) }),
            ((result === null || result === void 0 ? void 0 : result.preference_drafts) || (preference ? [preference] : [])).map(draft => h(PreferenceCard, { key: draft.id, draft: draft })),
            (status === null || status === void 0 ? void 0 : status.sources) && h(CareRecordSources, { sources: status.sources }),
            (status === null || status === void 0 ? void 0 : status.ai_error) && h(Notice, { kind: "warning" }, status.ai_error === 'context_too_large' ? 'Too many details to translate together. Ask about a shorter period.' : 'AI translation is unavailable. Showing original record text.'),
            tool && h(ChatToolResult, { language: (result === null || result === void 0 ? void 0 : result.response_language) || this.props.language, result: tool, onRefresh: this.props.onSaved, onMap: this.props.onMap, onPatientStatus: this.props.onStatus }),
            plan && h("div", { className: "assistant-draft" },
                h("p", null,
                    plan.start,
                    " \u2013 ",
                    plan.end,
                    " \u00B7 ",
                    plan.shifts.length,
                    " ",
                    h("span", null, "assigned shifts")),
                h("button", { className: "btn btn-outline small", onClick: () => this.props.onSchedule((result === null || result === void 0 ? void 0 : result.circle_id) || this.selectedCircle(), plan, handover) }, "Review schedule draft")),
            handover && h(HandoverCard, { handover: handover }),
            (documents === null || documents === void 0 ? void 0 : documents.length) && h("details", { className: "knowledge-documents" },
                h("summary", null, "View knowledge document text"),
                documents.map(doc => h("div", { className: "knowledge-document", key: doc.id },
                    h("strong", null, doc.title),
                    h("p", null, doc.body)))),
            (citations === null || citations === void 0 ? void 0 : citations.length) && h("ul", { className: "assistant-sources" }, citations.map(source => h("li", { key: source.id }, /^https:\/\//.test(source.source) ? h("a", { href: source.source, target: "_blank", rel: "noopener noreferrer" }, source.title) : source.title))));
    }
    render() {
        const { open, circles, user, page, onClose, onMemory } = this.props;
        const { question, turns, loading, useAi, error } = this.state;
        const initialPrompts = page === 'schedule' ? SCHEDULE_PROMPTS : page === 'patient-status' ? STATUS_PROMPTS : CORE_PROMPTS;
        return h("aside", { className: "shared-assistant", hidden: !open, "aria-label": "CareBridge Assistant", onKeyDown: (e) => { if (e.key === 'Escape')
                onClose(); } },
            h("header", { className: "assistant-head" },
                h(Icon, { name: "sparkles", size: 22 }),
                h("h2", null, "CareBridge Assistant"),
                user && h("button", { type: "button", className: "btn btn-outline micro", onClick: () => onMemory(this.selectedCircle()) }, "Memory"),
                h("button", { className: "icon-btn", type: "button", title: "Close assistant", "aria-label": "Close assistant", onClick: onClose },
                    h(Icon, { name: "close", size: 21 }))),
            h("div", { className: "assistant-controls" },
                circles.length > 1 && h(Field, { label: "Care recipient" },
                    h("select", { "aria-label": "Care recipient", value: this.selectedCircle() || '', disabled: loading, onChange: (e) => this.switchCircle(e.target.value ? Number(e.target.value) : null) },
                        h("option", { value: "" }, "Choose a care recipient"),
                        circles.map(circle => h("option", { key: circle.id, value: circle.id }, circle.recipient_name || circle.name)))),
                h("label", { className: "assistant-toggle", title: "AI may process the question and relevant care record fields." },
                    h("input", { type: "checkbox", checked: useAi, onChange: (e) => this.setState({ useAi: e.target.checked }) }),
                    " Use external AI"),
                turns.length > 0 && h("button", { className: "text-link", type: "button", disabled: loading, onClick: () => this.clear() }, "Clear thread")),
            h("div", { className: "assistant-history", ref: (node) => { this.displayArea = node; }, "aria-live": "polite", "aria-busy": loading },
                !turns.length && h("div", { className: "assistant-welcome" },
                    h("h3", null, "How can I help?"),
                    h("p", null, "Ask about care records, find facilities or coordinate care."),
                    h("div", { className: "chat-quick" }, initialPrompts.map(prompt => h("button", { type: "button", key: prompt, onClick: () => { var _a; this.setState({ question: translatedLabel(prompt), knowledgeId: undefined }); (_a = this.input) === null || _a === void 0 ? void 0 : _a.focus(); } }, prompt)))),
                turns.map((turn, index) => h("div", { className: 'assistant-turn ' + turn.role, key: index }, turn.role === 'assistant' ? this.renderAnswer(turn) : h("div", { className: "chat-text" }, turn.text))),
                loading && h("p", { className: "muted" }, "Thinking")),
            error && h(Notice, { kind: "warning" }, error),
            h("form", { className: "chat-compose assistant-compose", onSubmit: (event) => { event.preventDefault(); this.send(); } },
                h("input", { ref: (node) => { this.input = node; }, "aria-label": "Ask the assistant", placeholder: "Ask the assistant", value: question, maxLength: 1000, onChange: (e) => this.setState({ question: e.target.value }) }),
                h("button", { type: "submit", "aria-label": "Send", disabled: loading || !question.trim() },
                    h(Icon, { name: "arrow", size: 19 }))));
    }
}
function scheduleCellKey(block) {
    return block.date + '|' + block.start_time + '|' + block.end_time;
}
function RosterSheet(p) {
    const { plan, members, shifts, availability, onAssign, disabled } = p;
    const bySlot = new Map(shifts.map(shift => [scheduleCellKey(shift), shift]));
    const byMember = new Map(members.map(member => [member.id, member]));
    const byDay = availability ? new Map(availability.map(row => [row.member_id + '|' + row.date, row.blocks])) : null;
    const byIssue = new Map((plan.issues || []).filter(issue => issue.kind !== 'gap').map(issue => [scheduleCellKey(issue), issue]));
    return h("div", null,
        h(SheetLegend, { items: [{ status: 'is-assigned', label: 'Assigned' }, { status: 'is-gap', label: 'Unassigned' },
                { status: 'is-conflict', label: 'Shift conflict' }, ...(plan.base_plan_id ? [{ status: 'is-locked', label: 'Locked shift' }] : [])] }),
        h(ScheduleSheet, { label: onAssign ? 'Schedule spreadsheet' : 'Confirmed schedule', columnLabel: "Time slot", dates: scheduleDates(plan), rows: plan.slots.map(slot => ({ key: slot.start_time, label: slot.start_time + '–' + slot.end_time })), renderCell: (day, row, _col, index) => {
                var _a;
                const block = { date: day, ...plan.slots[index] };
                const key = scheduleCellKey(block);
                const shift = bySlot.get(key);
                const member = shift && byMember.get(shift.member_id);
                const oldIssue = byIssue.get(key);
                const confirmed = shift && (byDay === null || byDay === void 0 ? void 0 : byDay.get(shift.member_id + '|' + day));
                const conflict = !!shift && (byDay
                    ? !member || !confirmed || confirmed.some(unavailable => unavailable.start_time < block.end_time && block.start_time < unavailable.end_time)
                    : !!oldIssue);
                const locked = !!plan.base_plan_id && !((_a = plan.replan_dates) === null || _a === void 0 ? void 0 : _a.includes(day));
                const status = (conflict ? 'is-conflict' : shift ? 'is-assigned' : 'is-gap') + (locked ? ' is-locked' : '');
                const label = translatedLabel('Shift assignment') + ' · ' + day + ' ' + row.label;
                return { status, content: h("div", { title: conflict ? ((oldIssue === null || oldIssue === void 0 ? void 0 : oldIssue.message) || translatedLabel('Shift conflict')) : undefined },
                        onAssign ? h("select", { "aria-label": label, value: (shift === null || shift === void 0 ? void 0 : shift.member_id) || '', disabled: disabled || locked, onChange: (event) => onAssign(block, Number(event.target.value)) },
                            h("option", { value: "" }, "Unassigned"),
                            shift && !member && h("option", { value: shift.member_id }, "Former member"),
                            members.map(item => h("option", { key: item.id, value: item.id }, item.name))) : shift ? h("span", null, (member === null || member === void 0 ? void 0 : member.name) || translatedLabel('Former member')) : h("span", null, "Unassigned"),
                        conflict && h("span", { className: "schedule-sheet-label-detail" }, "Shift conflict"),
                        locked && h("span", { className: "schedule-sheet-label-detail" }, "Locked shift")) };
            } }));
}
class SchedulePlanCard extends React.Component {
    constructor() {
        super(...arguments);
        this.state = { shifts: [...this.props.plan.shifts], saving: false, error: '', published: false };
    }
    async publish() {
        this.setState({ saving: true, error: '' });
        try {
            await this.props.onPublish({ ...this.props.plan, shifts: this.state.shifts });
            this.setState({ saving: false, published: true });
        }
        catch (error) {
            this.setState({ saving: false, error: error.message });
        }
    }
    render() {
        const { plan, members, availability, canPublish } = this.props;
        const { shifts, saving, error, published } = this.state;
        const update = (row, member_id) => {
            const next = shifts.filter(shift => shift.date !== row.date || shift.start_time !== row.start_time || shift.end_time !== row.end_time);
            if (member_id)
                next.push({ date: row.date, start_time: row.start_time, end_time: row.end_time, member_id });
            this.setState({ shifts: next });
        };
        return h("div", { className: "panel schedule-panel" },
            h(SectionTitle, { title: "Review schedule draft", label: plan.start + ' – ' + plan.end }),
            h(RosterSheet, { plan: plan, members: members, shifts: shifts, availability: availability, onAssign: canPublish ? update : undefined, disabled: published || saving }),
            error && h(Notice, { kind: "warning" }, error),
            published ? h("p", { role: "status" }, "Schedule published.") : canPublish ? h("button", { type: "button", className: "btn btn-primary small", disabled: saving, onClick: () => this.publish() }, "Confirm and publish schedule") : h("p", null, "Only the care circle owner can publish a schedule."));
    }
}
class SchedulePage extends React.Component {
    constructor() {
        var _a;
        super(...arguments);
        this.state = {
            draftRange: this.props.range, snapshot: null, blocks: [], slots: [{ start_time: '09:00', end_time: '12:00' }, { start_time: '12:00', end_time: '17:00' }],
            plan: this.props.preview, handover: this.props.handover, date: ((_a = this.props.handover) === null || _a === void 0 ? void 0 : _a.date) || this.props.range.start, baseId: null, replanDates: [],
            busy: false, message: '', error: '', previewVersion: 0
        };
        this.request = 0;
    }
    componentDidMount() { this.load(this.props.range); this.updateContext(); }
    componentDidUpdate(previous, state) {
        if (this.props.range !== previous.range || state.slots !== this.state.slots || state.baseId !== this.state.baseId || state.replanDates !== this.state.replanDates)
            this.updateContext();
    }
    updateContext() {
        var _a;
        const base = (_a = this.state.snapshot) === null || _a === void 0 ? void 0 : _a.plans.find(plan => plan.id === this.state.baseId);
        this.props.onContext({ ...this.props.range, slots: (base === null || base === void 0 ? void 0 : base.slots) || this.state.slots, base_plan_id: this.state.replanDates.length ? base === null || base === void 0 ? void 0 : base.id : undefined, replan_dates: this.state.replanDates });
    }
    componentWillUnmount() { this.request++; }
    async load(range, keepPlan = false) {
        var _a;
        const request = ++this.request;
        this.setState({ busy: true, error: '', message: '' });
        try {
            const snapshot = await api(schedulePrefix(this.props.circleId) + '?' + new URLSearchParams(range));
            if (request !== this.request)
                return;
            this.props.onRange(range);
            const blocks = snapshot.availability.filter(entry => entry.member_id === snapshot.viewer_id).flatMap(entry => entry.blocks);
            this.setState({ snapshot, blocks, busy: false, draftRange: range, baseId: null, replanDates: [],
                plan: keepPlan ? this.state.plan : (((_a = this.state.plan) === null || _a === void 0 ? void 0 : _a.start) === range.start && this.state.plan.end === range.end ? this.state.plan : undefined) });
        }
        catch (error) {
            if (request === this.request)
                this.setState({ busy: false, error: error.message });
        }
    }
    async saveAvailability() {
        this.setState({ busy: true, error: '', message: '' });
        try {
            const { start, end } = this.props.range;
            await api(schedulePrefix(this.props.circleId) + '/availability', 'PUT', { start, end, blocks: this.state.blocks, confirm: true });
            await this.load(this.props.range, true);
            this.setState({ message: 'Unavailable times saved.' });
        }
        catch (error) {
            this.setState({ busy: false, error: error.message });
        }
    }
    async preview() {
        var _a, _b;
        this.setState({ busy: true, error: '', message: '' });
        let slots = this.state.slots;
        if (this.state.baseId)
            slots = ((_b = (_a = this.state.snapshot) === null || _a === void 0 ? void 0 : _a.plans.find(plan => plan.id === this.state.baseId)) === null || _b === void 0 ? void 0 : _b.slots) || slots;
        try {
            const plan = await api(schedulePrefix(this.props.circleId) + '/plan/preview', 'POST', {
                ...this.props.range, slots, base_plan_id: this.state.baseId || undefined, replan_dates: this.state.replanDates,
            });
            this.setState((state) => ({ busy: false, plan, previewVersion: state.previewVersion + 1 }));
        }
        catch (error) {
            this.setState({ busy: false, error: error.message });
        }
    }
    async publish(plan) {
        const { start, end, slots, shifts, base_plan_id, replan_dates } = plan;
        await api(schedulePrefix(this.props.circleId) + '/plans', 'POST', { start, end, slots, shifts, base_plan_id, replan_dates, confirm: true });
        await this.load(this.props.range, true);
    }
    async handover() {
        this.setState({ busy: true, error: '', message: '' });
        try {
            const handover = await api(schedulePrefix(this.props.circleId) + '/handover?' + new URLSearchParams({ date: this.state.date, language: this.props.language }));
            this.setState({ busy: false, handover });
        }
        catch (error) {
            this.setState({ busy: false, error: error.message });
        }
    }
    render() {
        const { circleId, range, onAsk } = this.props;
        const { draftRange, snapshot, blocks, slots, plan, handover, date, baseId, replanDates, busy, message, error, previewVersion } = this.state;
        const matchingPlans = (snapshot === null || snapshot === void 0 ? void 0 : snapshot.plans.filter(item => item.start === range.start && item.end === range.end)) || [];
        const validDates = scheduleDates(range);
        const availabilityByDay = new Map((snapshot === null || snapshot === void 0 ? void 0 : snapshot.availability.map(row => [row.member_id + '|' + row.date, row.blocks])) || []);
        return h("div", { className: "schedule-content" },
            h("form", { className: "panel schedule-panel schedule-range", onSubmit: (e) => { e.preventDefault(); this.load(draftRange); } },
                h(Field, { label: "Start date" },
                    h("input", { type: "date", required: true, value: draftRange.start, onChange: (e) => this.setState({ draftRange: { ...draftRange, start: e.target.value } }) })),
                h(Field, { label: "End date" },
                    h("input", { type: "date", required: true, min: draftRange.start, value: draftRange.end, onChange: (e) => this.setState({ draftRange: { ...draftRange, end: e.target.value } }) })),
                h("button", { className: "btn btn-outline small", type: "submit", disabled: busy }, "Load dates"),
                h("small", null, (snapshot === null || snapshot === void 0 ? void 0 : snapshot.timezone) || 'Asia/Kuala_Lumpur')),
            message && h(Notice, null, message),
            error && h(Notice, { kind: "warning" }, error),
            h("form", { className: "panel schedule-panel", onSubmit: (e) => { e.preventDefault(); this.saveAvailability(); } },
                h(SectionTitle, { title: "My unavailable times", label: "Add periods when you cannot cover a shift. Confirm the whole date range when it is ready.", action: h("button", { type: "button", className: "btn btn-outline small", onClick: () => onAsk('I am unavailable on ', circleId) },
                        h(Icon, { name: "chat", size: 16 }),
                        " Use the assistant") }),
                h("p", { className: "muted" },
                    range.start,
                    " \u2013 ",
                    range.end),
                h(AvailabilitySheet, { blocks: blocks, range: range, disabled: busy, onChange: (blocks) => this.setState({ blocks }) }),
                h("button", { className: "btn btn-primary small", type: "submit", disabled: busy || !snapshot }, "Confirm unavailable times")),
            snapshot && h("section", { className: "panel schedule-panel" },
                h(SectionTitle, { title: "Caregiver availability", label: "Days each caregiver has reviewed in the selected range." }),
                h(ScheduleSheet, { label: "Caregiver availability", columnLabel: "Caregiver", variant: "schedule-sheet-overview", dates: validDates, rows: snapshot.members.map(member => ({ key: String(member.id), label: member.name,
                        detail: h("span", null,
                            validDates.filter(day => availabilityByDay.has(member.id + '|' + day)).length,
                            " / ",
                            validDates.length,
                            " ",
                            h("span", null, "Confirmed days")) })), renderCell: (day, row) => {
                        const spans = availabilityByDay.get(row.key + '|' + day);
                        if (!spans)
                            return { status: 'is-pending', content: h("span", null, "Not submitted") };
                        if (!spans.length)
                            return { status: 'is-free', content: h("span", null, "No unavailable blocks") };
                        return { status: 'is-unavailable', content: spans.map((span, index) => h("div", { key: index },
                                span.start_time,
                                "\u2013",
                                span.end_time)) };
                    } })),
            h("form", { className: "panel schedule-panel", onSubmit: (e) => { e.preventDefault(); this.preview(); } },
                h(SectionTitle, { title: "Plan care shifts", label: "Preview assignments and gaps before the owner publishes a schedule." }),
                matchingPlans.length > 0 && h(Field, { label: "Replan part of a published schedule" },
                    h("select", { value: baseId || '', onChange: (e) => this.setState({ baseId: e.target.value ? Number(e.target.value) : null, replanDates: [] }) },
                        h("option", { value: "" }, "Create a new schedule"),
                        matchingPlans.map(item => { var _a; return h("option", { key: item.id, value: item.id },
                            "#",
                            item.id,
                            " \u00B7 ", (_a = item.created_at) === null || _a === void 0 ? void 0 :
                            _a.slice(0, 10)); }))),
                baseId ? h("div", { className: "schedule-date-choices" }, validDates.map(day => h("label", { key: day },
                    h("input", { type: "checkbox", checked: replanDates.includes(day), onChange: (e) => this.setState({ replanDates: e.target.checked ? [...replanDates, day] : replanDates.filter(item => item !== day) }) }),
                    " ",
                    day))) :
                    h("div", { className: "schedule-slot-fields" },
                        slots.map((slot, i) => h("div", { className: "schedule-slot-row", key: i },
                            h(Field, { label: "Start time" },
                                h("input", { type: "time", required: true, value: slot.start_time, onChange: (e) => this.setState({ slots: slots.map((item, index) => index === i ? { ...item, start_time: e.target.value } : item) }) })),
                            h(Field, { label: "End time" },
                                h("input", { type: "text", required: true, placeholder: "HH:MM", pattern: "([01][0-9]|2[0-3]):[0-5][0-9]|24:00", maxLength: 5, value: slot.end_time, onChange: (e) => this.setState({ slots: slots.map((item, index) => index === i ? { ...item, end_time: e.target.value } : item) }) })),
                            h("button", { className: "btn btn-outline micro", type: "button", disabled: slots.length === 1, onClick: () => this.setState({ slots: slots.filter((_, index) => index !== i) }) }, "Remove"))),
                        h("button", { className: "btn btn-outline micro", type: "button", onClick: () => this.setState({ slots: [...slots, { start_time: '17:00', end_time: '20:00' }] }) }, "Add shift slot")),
                h("button", { className: "btn btn-primary small", type: "submit", disabled: busy || !snapshot || (!!baseId && !replanDates.length) }, "Preview care schedule")),
            plan && snapshot && h(SchedulePlanCard, { key: previewVersion, plan: plan, members: snapshot.members, availability: snapshot.availability, canPublish: snapshot.can_publish, onPublish: (item) => this.publish(item) }),
            !!(snapshot === null || snapshot === void 0 ? void 0 : snapshot.plans.length) && h("section", { className: "panel schedule-panel" },
                h(SectionTitle, { title: "Published schedules" }),
                snapshot.plans.map(item => h("details", { className: "published-plan", key: item.id },
                    h("summary", null,
                        "#",
                        item.id,
                        " \u00B7 ",
                        item.start,
                        " \u2013 ",
                        item.end,
                        " \u00B7 ",
                        item.shifts.length,
                        " ",
                        h("span", null, "assigned shifts")),
                    h(RosterSheet, { plan: item, members: snapshot.members, shifts: item.shifts })))),
            h("form", { className: "panel schedule-panel", onSubmit: (e) => { e.preventDefault(); this.handover(); } },
                h(SectionTitle, { title: "Care handover", label: "Prepare a brief from recorded observations for a selected date." }),
                h("div", { className: "schedule-handover-fields" },
                    h(Field, { label: "Handover date" },
                        h("input", { type: "date", required: true, value: date, onChange: (e) => this.setState({ date: e.target.value }) })),
                    h("button", { className: "btn btn-outline small", type: "submit", disabled: busy }, "Prepare care handover")),
                handover && h(HandoverCard, { handover: handover })));
    }
}
class MemoryPage extends React.Component {
    constructor() {
        var _a;
        super(...arguments);
        this.state = {
            circleId: (_a = this.props.initialCircleId) !== null && _a !== void 0 ? _a : (this.props.circles.length === 1 ? this.props.circles[0].id : null), memory: null, values: {}, busy: false, error: '', notice: ''
        };
        this.request = 0;
    }
    componentDidMount() { this.load(this.state.circleId); }
    componentWillUnmount() { this.request++; }
    async load(circleId, notice = '') {
        const request = ++this.request;
        this.setState({ circleId, busy: true, notice, error: '', memory: null });
        try {
            const memory = await api('/assistant/memory' + memoryQuery(circleId, readThread(this.props.user, circleId)));
            if (request !== this.request)
                return;
            this.setState({ busy: false, memory, values: Object.fromEntries(Object.entries(memory.preferences).map(([key, value]) => [key, String(value)])) });
        }
        catch (error) {
            if (request === this.request)
                this.setState({ busy: false, error: error.message });
        }
    }
    async update(key, remove) {
        var _a;
        const path = '/assistant/memory/preferences/' + encodeURIComponent(key);
        this.setState({ busy: true, error: '', notice: '' });
        try {
            if (remove)
                await api(path, 'DELETE');
            else {
                const original = (_a = this.state.memory) === null || _a === void 0 ? void 0 : _a.preferences[key];
                const raw = this.state.values[key].trim();
                const value = typeof original === 'number' ? Number(raw) : typeof original === 'boolean' ? raw === 'true' : raw;
                await api(path, 'PATCH', { value });
            }
            await this.load(this.state.circleId, remove ? 'Preference removed.' : 'Preference saved.');
        }
        catch (error) {
            this.setState({ busy: false, error: error.message });
        }
    }
    async clear(part) {
        const { circleId } = this.state;
        const threadId = readThread(this.props.user, circleId);
        if (part === 'thread' && !threadId)
            return;
        if (!window.confirm(translatedLabel(part === 'thread' ? 'Clear recent turns in this thread?' : 'Clear this saved summary?')))
            return;
        this.setState({ busy: true, error: '', notice: '' });
        try {
            const target = part === 'thread' ? 'thread/' + encodeURIComponent(threadId) : 'summary';
            await api('/assistant/memory/' + target + memoryQuery(circleId), 'DELETE');
            if (part === 'thread') {
                writeThread(this.props.user, circleId, '');
                this.props.onCleared(circleId);
            }
            await this.load(circleId, part === 'thread' ? 'Thread cleared.' : 'Summary cleared.');
        }
        catch (error) {
            this.setState({ busy: false, error: error.message });
        }
    }
    render() {
        const { circleId, memory, values, busy, error, notice } = this.state;
        return h("div", { className: "memory-content" },
            h("div", { className: "panel schedule-panel" },
                this.props.circles.length > 0 && h(Field, { label: "Memory scope" },
                    h("select", { disabled: busy, value: circleId || '', onChange: (e) => this.load(e.target.value ? Number(e.target.value) : null) },
                        h("option", { value: "" }, "General assistant memory"),
                        this.props.circles.map(item => h("option", { key: item.id, value: item.id }, item.recipient_name || item.name)))),
                error && h(Notice, { kind: "warning" }, error),
                notice && h(Notice, null, notice)),
            memory && h("div", { className: "memory-grid" },
                h("section", { className: "panel schedule-panel" },
                    h(SectionTitle, { title: "Thread memory", label: "Recent turns from the selected conversation." }),
                    h("div", { className: "memory-turns" }, memory.recent.length ? memory.recent.map((item, index) => h("p", { key: index },
                        h("strong", null, item.role === 'user' ? 'You' : 'Assistant'),
                        h("br", null),
                        item.content)) : h("p", null, "No recent turns saved.")),
                    h("button", { className: "btn btn-outline small", disabled: busy || !memory.recent.length, onClick: () => this.clear('thread') }, "Clear thread")),
                h("section", { className: "panel schedule-panel" },
                    h(SectionTitle, { title: "Mid-term memory", label: "A compact summary for this care circle or general chat." }),
                    h("p", { className: "preserve-lines" }, memory.summary || 'No summary saved.'),
                    h("button", { className: "btn btn-outline small", disabled: busy || !memory.summary, onClick: () => this.clear('summary') }, "Clear summary")),
                h("section", { className: "panel schedule-panel memory-long" },
                    h(SectionTitle, { title: "Long-term preferences", label: "Review, edit or remove the preferences you confirmed." }),
                    !Object.keys(values).length && h("p", null, "No preferences saved."),
                    Object.entries(values).map(([key, value]) => {
                        const original = memory.preferences[key];
                        const set = (next) => this.setState({ values: { ...values, [key]: next } });
                        return h("form", { className: "memory-pref", key: key, onSubmit: (e) => { e.preventDefault(); this.update(key, false); } },
                            h(Field, { label: PREF_LABELS[key] || key }, typeof original === 'boolean' ? h("select", { value: value, onChange: (e) => set(e.target.value) },
                                h("option", { value: "true" }, "Yes"),
                                h("option", { value: "false" }, "No")) :
                                h("input", { required: true, value: value, type: typeof original === 'number' ? 'number' : 'text', min: typeof original === 'number' ? 0 : undefined, step: key === 'min_rating' ? '0.1' : undefined, onChange: (e) => set(e.target.value) })),
                            h("button", { className: "btn btn-primary small", type: "submit", disabled: busy }, "Save"),
                            h("button", { className: "btn btn-outline small", type: "button", disabled: busy, onClick: () => this.update(key, true) }, "Remove"));
                    }),
                    h("button", { className: "btn btn-outline small", onClick: this.props.onAsk },
                        h(Icon, { name: "chat", size: 15 }),
                        " Remember a preference"))));
    }
}
