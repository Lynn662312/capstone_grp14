"use strict";
/// <reference path="./assistant.tsx" />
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
const TOOL_FIELDS = {
    zh: { 'Translation': '译文', 'Original record': '原始记录', 'Record ID': '记录编号', 'Identified needs:': '识别到的需求：', 'Most recent recorded observations; not a clinical summary or diagnosis.': '以下为近期记录，不是临床摘要或诊断。', 'Keyword matches from your question and selected records; not a diagnosis.': '根据问题和所选记录匹配的关键词，不构成诊断。', 'Counts reflect keyword mentions in at most 30 records, not symptom frequency or a clinical trend.': '计数只表示最多 30 条记录中关键词出现的次数，不代表症状频率或临床趋势。', 'Fictional and unverified listings are not real referrals. Verify current information independently.': '虚构和未核实的机构不是真实转介，请独立核实最新信息。', mood: '情绪', meals: '饮食', behaviors: '行为', activities: '活动', notes: '备注', sleep: '睡眠', communication: '沟通', repetition: '重复提问', bathing: '洗澡', eating: '饮食', safety: '安全', wandering: '走失', agitation: '焦躁', toileting: '如厕', support: '照护支持' },
    ms: { 'Translation': 'Terjemahan', 'Original record': 'Rekod asal', 'Record ID': 'ID rekod', 'Identified needs:': 'Keperluan dikenal pasti:', 'Most recent recorded observations; not a clinical summary or diagnosis.': 'Pemerhatian terkini yang direkodkan; bukan ringkasan klinikal atau diagnosis.', 'Keyword matches from your question and selected records; not a diagnosis.': 'Padanan kata kunci daripada soalan dan rekod; bukan diagnosis.', 'Counts reflect keyword mentions in at most 30 records, not symptom frequency or a clinical trend.': 'Kiraan menunjukkan sebutan dalam sehingga 30 rekod, bukan kekerapan gejala atau trend klinikal.', 'Fictional and unverified listings are not real referrals. Verify current information independently.': 'Senarai rekaan dan belum disahkan bukan rujukan sebenar. Sahkan maklumat secara bebas.', mood: 'Emosi', meals: 'Makanan', behaviors: 'Tingkah laku', activities: 'Aktiviti', notes: 'Catatan', sleep: 'tidur', communication: 'komunikasi', repetition: 'soalan berulang', bathing: 'mandi', eating: 'makan', safety: 'keselamatan', wandering: 'merayau', agitation: 'gelisah', toileting: 'tandas', support: 'sokongan' }
};
const NAV = [
    { view: 'overview', icon: 'grid', title: 'Overview', subtitle: 'See your care dashboard' },
    { view: 'resources', icon: 'map', title: 'Find Support', subtitle: 'Search care services' },
    { view: 'facility-map', icon: 'pin', title: 'Care Facility Map', subtitle: 'Compare services and budgets' },
    { view: 'navigator', icon: 'compass', title: 'Care Navigator', subtitle: 'Explore support by care stage' },
    { view: 'knowledge', icon: 'book', title: 'Knowledge Assistant', subtitle: 'Ask about caregiving' },
    { view: 'patient-status', icon: 'activity', title: 'Patient Status', subtitle: 'Ask about recent care records' },
    { view: 'circles', icon: 'users', title: 'Care Circles', subtitle: 'Coordinate with your care team' },
    { view: 'logs', icon: 'clipboard', title: 'Daily Care Logs', subtitle: 'Record daily observations' },
    { view: 'schedule', icon: 'calendar', title: 'Care Schedule', subtitle: 'Coordinate caregiver shifts' },
    { view: 'memory', icon: 'file', title: 'Memory', subtitle: 'Manage assistant memory' },
];
const STAGES = ['Mild', 'Moderate', 'Severe'];
const NEEDS = ['General support', 'Finding services', 'Daily care', 'Safety at home', 'Caregiver wellbeing'];
const TODAY = new Date().toISOString().slice(0, 10);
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
    if (!res.ok) {
        const detail = payload.detail;
        if (detail && typeof detail.message === 'string') {
            const issues = Array.isArray(detail.issues) ? detail.issues.map((issue) => [issue.date, issue.start_time && issue.end_time ? issue.start_time + '–' + issue.end_time : '', issue.message].filter(Boolean).join(' · ')).join(' | ') : '';
            throw Error([detail.message, issues].filter(Boolean).join(' '));
        }
        throw Error(typeof detail === 'string' ? detail : 'Request failed (' + res.status + ')');
    }
    return payload;
}
const FACILITY_CITIES = ['Kuala Lumpur', 'Petaling Jaya', 'Shah Alam', 'George Town', 'Ipoh', 'Johor Bahru', 'Seremban', 'Melaka', 'Kota Kinabalu', 'Kuching'];
const FACILITY_STATES = ['Selangor', 'Penang', 'Perak', 'Johor', 'Negeri Sembilan', 'Sabah', 'Sarawak'];
const FACILITY_SERVICES = { day_care: 'Day care', residential: 'Residential care', respite: 'Respite care', home_care: 'Home care', memory_care: 'Memory care' };
const FACILITY_LANGUAGES = { en: 'English', ms: 'Bahasa Melayu', zh: 'Mandarin', ta: 'Tamil' };
const FACILITY_AVAILABILITY = { available: 'Places available', waitlist: 'Waiting list' };
const FACILITY_FILTER_KEYS = ['q', 'city', 'service', 'max_budget', 'min_rating', 'language', 'availability', 'wheelchair', 'transport', 'sort'];
const STATUS_FIELDS = { medications: 'Medications taken', incidents: 'Episodes or symptoms', mood: 'General mood', meals: 'Meals & hydration', vitals: 'Vitals', behaviors: 'Behaviour observations', activities: 'Daily activities', notes: 'Additional notes' };
function translatedLabel(text) {
    return window.carebridgeTranslate(text);
}
function facilityPrice(value) {
    return Intl.NumberFormat('en-MY', { style: 'currency', currency: 'MYR', maximumFractionDigits: 0 }).format(value);
}
class FacilityMap extends React.Component {
    constructor() {
        super(...arguments);
        this.node = null;
        this.markers = {};
        this.active = false;
    }
    componentDidMount() {
        const leaflet = window.L;
        if (!leaflet || !this.node)
            return;
        this.active = true;
        this.map = leaflet.map(this.node, { zoomControl: true, minZoom: 4, maxZoom: 15, maxBounds: [[-12, 89], [22, 128]], maxBoundsViscosity: 0.85, scrollWheelZoom: false, zoomAnimation: false })
            .setView([4.4, 109.6], 5);
        this.map.attributionControl.setPrefix(false);
        this.map.attributionControl.addAttribution('<a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener noreferrer">Natural Earth</a>');
        this.markerLayer = leaflet.layerGroup().addTo(this.map);
        this.resize = new ResizeObserver(() => this.map.invalidateSize({ pan: false }));
        this.resize.observe(this.node);
        this.renderMarkers();
        fetch('/static/vendor/southeast-asia.geojson').then(result => result.ok ? result.json() : null)
            .then(geo => {
            if (geo && this.active)
                leaflet.geoJSON(geo, { interactive: false, style: (feature) => ({
                        color: '#839da5', weight: 0.8, fillColor: feature.properties.name === 'Malaysia' ? '#cbe2cd' : '#e9eddc', fillOpacity: 1
                    }) }).addTo(this.map);
        }).catch(() => { });
    }
    componentDidUpdate(previous) {
        if (previous.rows !== this.props.rows)
            this.renderMarkers();
        if (previous.selected !== this.props.selected)
            this.highlight();
    }
    componentWillUnmount() {
        var _a, _b;
        this.active = false;
        (_a = this.resize) === null || _a === void 0 ? void 0 : _a.disconnect();
        (_b = this.map) === null || _b === void 0 ? void 0 : _b.remove();
    }
    fitMarkers() {
        if (!this.map)
            return;
        const positions = this.props.rows.map(row => [row.latitude, row.longitude]);
        if (!positions.length) {
            this.map.setView([4.4, 109.6], 5);
            return;
        }
        this.map.fitBounds(positions, { padding: [34, 34], maxZoom: 11, animate: false });
    }
    renderMarkers() {
        if (!this.markerLayer)
            return;
        const leaflet = window.L;
        this.markerLayer.clearLayers();
        this.markers = {};
        this.props.rows.forEach((row, index) => {
            const icon = leaflet.divIcon({ className: 'facility-map-marker', html: String(index + 1), iconSize: [27, 27], iconAnchor: [13, 13] });
            const marker = leaflet.marker([row.latitude, row.longitude], { icon, title: row.name, alt: row.name })
                .addTo(this.markerLayer);
            const label = document.createElement('span');
            label.textContent = row.name;
            marker.bindTooltip(label, { direction: 'top', offset: [0, -14] });
            marker.on('click', () => this.props.onSelect(row.id));
            this.markers[row.id] = marker;
        });
        this.fitMarkers();
        this.highlight();
    }
    highlight() {
        const selected = this.props.selected;
        Object.entries(this.markers).forEach(([id, marker]) => {
            var _a;
            (_a = marker.getElement()) === null || _a === void 0 ? void 0 : _a.classList.toggle('is-active', id === selected);
            marker.setZIndexOffset(id === selected ? 1000 : 0);
        });
        const marker = selected ? this.markers[selected] : null;
        if (marker) {
            if (this.map.getZoom() < 10)
                this.map.setView(marker.getLatLng(), 10, { animate: false });
            else
                this.map.panInside(marker.getLatLng(), { padding: [35, 35], animate: false });
            marker.openTooltip();
        }
    }
    render() {
        return h("div", { className: "facility-map-frame" },
            h("div", { ref: (node) => { this.node = node; }, className: "facility-map-canvas", "aria-label": "Facility locations map" }),
            h("div", { className: "facility-map-toolbar" },
                h("button", { className: "btn btn-outline micro", type: "button", onClick: () => this.fitMarkers() },
                    h(Icon, { name: "compass", size: 14 }),
                    " Fit results")));
    }
}
const SERVICE_AGENT_EXAMPLES = [
    'I work during the day in Kuala Lumpur and need Mandarin-speaking care under RM 2000 with transport',
    'Looking for short-term respite care in Selangor with wheelchair access',
    'My parent tends to wander; recommend highly rated memory care in Penang',
];
class FacilityDirectory extends React.Component {
    constructor() {
        super(...arguments);
        this.state = {
            filters: { ...this.props.initialFilters }, rows: [], selected: null, loading: true, error: '',
            agentQuery: '', agentUseAi: false, agentBusy: false, agentError: '', agentResult: null
        };
        this.request = 0;
    }
    componentDidMount() { this.load(this.state.filters); }
    componentDidUpdate(previous) {
        if (previous.initialFilters !== this.props.initialFilters) {
            const filters = { ...this.props.initialFilters };
            this.setState({ filters });
            this.load(filters);
        }
    }
    componentWillUnmount() { this.request++; }
    async load(filters) {
        const request = ++this.request;
        this.setState({ loading: true, error: '' });
        const params = new URLSearchParams();
        FACILITY_FILTER_KEYS.forEach(key => {
            const value = filters[key];
            if (value !== undefined && value !== null && value !== '' && value !== false)
                params.set(key, String(value));
        });
        try {
            const rows = await api('/facilities-map?' + params.toString());
            if (request === this.request)
                this.setState({ rows, selected: null, loading: false });
        }
        catch (error) {
            if (request === this.request)
                this.setState({ error: error.message, loading: false, rows: [], selected: null });
        }
    }
    async recommend(customQuery) {
        var _a;
        const query = (customQuery !== undefined ? customQuery : this.state.agentQuery).trim();
        if (!query || this.state.agentBusy)
            return;
        this.setState({ agentQuery: query, agentBusy: true, agentError: '' });
        try {
            const result = await api('/care-services/recommend', 'POST', {
                query, language: this.props.language || 'en', use_ai: this.state.agentUseAi, current_filters: {}
            });
            const nextFilters = { ...(((_a = result.tool_result) === null || _a === void 0 ? void 0 : _a.facility_filters) || {}) };
            this.setState({ agentResult: result, agentBusy: false, filters: nextFilters });
            this.load(nextFilters);
        }
        catch (error) {
            this.setState({ agentBusy: false, agentError: error.message });
        }
    }
    applyRelaxation(filters) {
        const nextFilters = { ...filters };
        this.setState({ filters: nextFilters });
        this.load(nextFilters);
    }
    setFilter(key, value) {
        this.setState((state) => ({ filters: { ...state.filters, [key]: value } }));
    }
    selectFacility(id, fromMap) {
        this.setState({ selected: id }, () => {
            var _a;
            if (!fromMap)
                return;
            (_a = document.getElementById('facility-card-' + id)) === null || _a === void 0 ? void 0 : _a.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
    }
    render() {
        var _a, _b, _c, _d;
        const { filters, rows, selected, loading, error, agentQuery, agentUseAi, agentBusy, agentError, agentResult } = this.state;
        const chosen = rows.find(row => row.id === selected);
        const location = String(filters.city || '');
        const knownLocations = [...FACILITY_CITIES, ...FACILITY_STATES];
        const selectedLocation = knownLocations.find(place => place.toLowerCase() === location.toLowerCase()) || location;
        const agentTool = agentResult === null || agentResult === void 0 ? void 0 : agentResult.tool_result;
        return h("div", { className: "page facility-page" },
            h(Heading, { eyebrow: "RESOURCE DIRECTORY", title: "Care Facility Map", subtitle: "Compare example care options by location, service and monthly budget.", action: h("button", { className: "btn btn-outline small", onClick: this.props.onAsk },
                    h(Icon, { name: "chat", size: 16 }),
                    " Ask the assistant") }),
            h(Notice, null, "All facilities, coordinates, prices and reviews on this page are fictional examples."),
            h("section", { className: "panel service-agent-panel", "aria-label": "Natural language care service recommendation" },
                h(SectionTitle, { title: "Natural language care service recommendation", label: "Describe your caregiving situation, location, budget, or support needs." }),
                h("div", { className: "chat-quick" }, SERVICE_AGENT_EXAMPLES.map(example => h("button", { type: "button", key: example, disabled: agentBusy, onClick: () => this.recommend(translatedLabel(example)) }, example))),
                h("form", { className: "service-agent-form", onSubmit: (event) => { event.preventDefault(); this.recommend(); } },
                    h("input", { value: agentQuery, onChange: (e) => this.setState({ agentQuery: e.target.value }), maxLength: 1000, placeholder: "Describe your care needs (e.g. weekday supervision in KL under RM 2000 with transport)..." }),
                    h("label", { className: "assistant-toggle" },
                        h("input", { type: "checkbox", checked: agentUseAi, onChange: (e) => this.setState({ agentUseAi: e.target.checked }) }),
                        " Use external AI"),
                    h("button", { className: "btn btn-primary small", type: "submit", disabled: agentBusy || !agentQuery.trim() },
                        h(Icon, { name: "sparkles", size: 15 }),
                        " ",
                        agentBusy ? 'Analyzing…' : 'Recommend services'),
                    agentResult && h("button", { className: "btn btn-outline small", type: "button", onClick: () => { this.setState({ agentQuery: '', agentResult: null, agentError: '', filters: {} }); this.load({}); } }, "Reset")),
                agentError && h(Notice, { kind: "warning" }, agentError),
                agentResult && h("div", { className: "service-agent-result", "aria-live": "polite" },
                    h("div", { className: "service-agent-meta" },
                        h(Badge, { variant: agentResult.ai_used ? 'verified' : 'neutral' }, agentResult.ai_used ? 'AI recommended' : agentResult.ai_fallback ? 'Local rules (AI unavailable)' : 'Local rules'),
                        (_c = agentTool === null || agentTool === void 0 ? void 0 : agentTool.extracted_needs) === null || _c === void 0 ? void 0 : _c.map((need) => h(Badge, { key: need.key, variant: "neutral" }, need.label))),
                    h("p", { className: "preserve-lines" }, agentResult.answer),
                    (agentTool === null || agentTool === void 0 ? void 0 : agentTool.used_preferences) && Object.keys(agentTool.used_preferences).length > 0 && h("p", { className: "muted" },
                        h("strong", null, "Saved preferences applied"),
                        " \u00B7 ",
                        Object.keys(agentTool.used_preferences).map(key => translatedLabel(FACILITY_REASON_LABELS[key] || key)).join(' · ')),
                    ((_d = agentTool === null || agentTool === void 0 ? void 0 : agentTool.relaxations) === null || _d === void 0 ? void 0 : _d.length) > 0 && h("div", { className: "service-agent-relax" },
                        h("strong", null, "Try a broader search"),
                        h("div", { className: "draft-actions" }, agentTool.relaxations.map((item, idx) => h("button", { className: "btn btn-outline micro", type: "button", key: item.key + '-' + idx, onClick: () => this.applyRelaxation(item.facility_filters) },
                            FACILITY_REASON_LABELS[item.key] || item.key,
                            typeof item.value === 'string' && item.value.startsWith('RM ') ? ' \u2192 ' + item.value : '',
                            " \u00B7 ",
                            item.count,
                            " ",
                            h("span", null, "results"))))))),
            h("form", { className: "panel facility-filter-panel", onSubmit: (event) => { event.preventDefault(); this.load(filters); } },
                h("div", { className: "facility-filters" },
                    h(Field, { label: "Facility name or keyword" },
                        h("input", { value: filters.q || '', onChange: (e) => this.setFilter('q', e.target.value), maxLength: 100 })),
                    h(Field, { label: "City or state" },
                        h("select", { value: selectedLocation, onChange: (e) => this.setFilter('city', e.target.value) },
                            h("option", { value: "" }, "All locations"),
                            FACILITY_CITIES.map(city => h("option", { key: city, value: city }, city)),
                            FACILITY_STATES.map(state => h("option", { key: state, value: state }, state)),
                            selectedLocation && !knownLocations.includes(selectedLocation) && h("option", { value: selectedLocation }, selectedLocation))),
                    h(Field, { label: "Service type" },
                        h("select", { value: filters.service || '', onChange: (e) => this.setFilter('service', e.target.value) },
                            h("option", { value: "" }, "All types"),
                            Object.entries(FACILITY_SERVICES).map(([value, label]) => h("option", { key: value, value: value }, label)))),
                    h(Field, { label: "Monthly budget limit (RM)" },
                        h("input", { type: "number", min: "0", step: "1", value: (_a = filters.max_budget) !== null && _a !== void 0 ? _a : '', onChange: (e) => this.setFilter('max_budget', e.target.value) })),
                    h(Field, { label: "Minimum rating" },
                        h("select", { value: (_b = filters.min_rating) !== null && _b !== void 0 ? _b : '', onChange: (e) => this.setFilter('min_rating', e.target.value) },
                            h("option", { value: "" }, "Any rating"),
                            [3, 3.5, 4, 4.5, 5].map(rating => h("option", { key: rating, value: rating },
                                rating,
                                "+")),
                            typeof filters.min_rating === 'number' && ![3, 3.5, 4, 4.5, 5].includes(filters.min_rating) && h("option", { value: filters.min_rating },
                                filters.min_rating,
                                "+"))),
                    h(Field, { label: "Care language" },
                        h("select", { value: filters.language || '', onChange: (e) => this.setFilter('language', e.target.value) },
                            h("option", { value: "" }, "Any language"),
                            Object.entries(FACILITY_LANGUAGES).map(([value, label]) => h("option", { key: value, value: value }, label)))),
                    h(Field, { label: "Availability" },
                        h("select", { value: filters.availability || '', onChange: (e) => this.setFilter('availability', e.target.value) },
                            h("option", { value: "" }, "Any availability"),
                            Object.entries(FACILITY_AVAILABILITY).map(([value, label]) => h("option", { key: value, value: value }, label)))),
                    h(Field, { label: "Sort by" },
                        h("select", { value: filters.sort || 'recommended', onChange: (e) => this.setFilter('sort', e.target.value) },
                            h("option", { value: "recommended" }, "Recommended"),
                            h("option", { value: "price_asc" }, "Lowest monthly cost"),
                            h("option", { value: "rating_desc" }, "Highest rating")))),
                h("div", { className: "facility-filter-actions" },
                    h("label", null,
                        h("input", { type: "checkbox", checked: filters.wheelchair === true || filters.wheelchair === 'true', onChange: (e) => this.setFilter('wheelchair', e.target.checked) }),
                        " Wheelchair access"),
                    h("label", null,
                        h("input", { type: "checkbox", checked: filters.transport === true || filters.transport === 'true', onChange: (e) => this.setFilter('transport', e.target.checked) }),
                        " Transport offered"),
                    h("button", { className: "btn btn-outline small", type: "button", onClick: () => { this.setState({ filters: {} }); this.load({}); } }, "Clear filters"),
                    h("button", { className: "btn btn-primary small", type: "submit", disabled: loading },
                        h(Icon, { name: "search", size: 16 }),
                        " Apply filters"))),
            h("div", { className: "facility-layout" },
                h("div", { className: "panel facility-map-panel" },
                    h(FacilityMap, { rows: rows, selected: selected, onSelect: (id) => this.selectFacility(id, true) }),
                    h("div", { className: "facility-map-caption" },
                        h(Icon, { name: "pin", size: 16 }),
                        " Select a pin or a listing to see its details."),
                    chosen && h("div", { className: "facility-selected", "aria-live": "polite" },
                        h("strong", null, chosen.name),
                        h("span", null,
                            chosen.city,
                            " \u00B7 ",
                            FACILITY_SERVICES[chosen.service] || chosen.service,
                            " \u00B7 ",
                            facilityPrice(chosen.monthly_cost_myr),
                            " / ",
                            h("span", null, "month")))),
                h("section", { className: "panel facility-list-panel", "aria-label": "Matching facilities" },
                    h("div", { className: "facility-list-heading" },
                        h(SectionTitle, { title: "Matching facilities" }),
                        h("span", { "aria-live": "polite" },
                            loading ? 'Loading facilities…' : rows.length,
                            " ",
                            !loading && h("span", null, "results"))),
                    error && h(Notice, { kind: "warning" }, error),
                    !loading && !error && !rows.length && h(Empty, { title: "No matching facilities", detail: "Try widening your area or budget." }),
                    h("div", { className: "facility-results" }, rows.map((row, index) => h("article", { id: 'facility-card-' + row.id, className: 'facility-result ' + (row.id === selected ? 'selected' : ''), key: row.id },
                        h("button", { className: "facility-result-title", type: "button", "aria-pressed": row.id === selected, onClick: () => this.selectFacility(row.id, false) },
                            h("span", { className: "facility-result-pin" }, index + 1),
                            h("span", null,
                                h("strong", null, row.name),
                                h("small", null,
                                    row.city,
                                    ", ",
                                    row.state,
                                    " \u00B7 ",
                                    FACILITY_SERVICES[row.service] || row.service)),
                            h(Icon, { name: "pin", size: 16 })),
                        h("div", { className: "facility-result-meta" },
                            h("span", null,
                                h("strong", null, facilityPrice(row.monthly_cost_myr)),
                                " / ",
                                h("span", null, "month")),
                            h("span", { className: "facility-rating" },
                                "\u2605 ",
                                row.rating.toFixed(1),
                                " ",
                                h("span", null,
                                    "(",
                                    row.reviews.length,
                                    ")"))),
                        h("div", { className: "facility-chips" },
                            h(Badge, { variant: "neutral" }, FACILITY_AVAILABILITY[row.availability] || row.availability),
                            row.wheelchair && h(Badge, { variant: "neutral" }, "Wheelchair access"),
                            row.transport && h(Badge, { variant: "neutral" }, "Transport offered")),
                        h("details", null,
                            h("summary", null, "Details and demo reviews"),
                            h("p", null, row.description),
                            h("p", null,
                                h("strong", null, "Care language"),
                                " \u00B7 ",
                                row.languages.map(lang => translatedLabel(FACILITY_LANGUAGES[lang] || lang)).join(', ')),
                            h("p", null,
                                h("strong", null, "Staffing"),
                                " \u00B7 ",
                                row.staffing),
                            row.reviews.map((review, i) => h("div", { key: i, className: "facility-review" },
                                h("strong", null,
                                    review.author,
                                    " \u00B7 \u2605 ",
                                    review.rating),
                                h("p", null, review.comment))))))))));
    }
}
function CareRecordSources({ sources }) {
    return sources.length > 0 ? h("details", { className: "knowledge-documents status-sources" },
        h("summary", null, "View original care records"),
        sources.map(source => h("div", { className: "knowledge-document", key: source.id },
            h("strong", null, source.date),
            " ",
            h("small", null,
                "#",
                source.id),
            Object.entries(source.fields).map(([key, value]) => h("p", { key: key },
                h("strong", null, STATUS_FIELDS[key] || key),
                " \u00B7 ",
                value))))) : null;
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
        var _a, _b, _c, _d, _e, _f, _g;
        const r = this.props.result;
        const labels = TOOL_FIELDS[this.props.language] || {};
        if (r.tool === 'patient_status')
            return h("div", { className: "agent-tool-result" },
                h(CareRecordSources, { sources: r.sources || [] }),
                h("button", { className: "btn btn-outline micro", type: "button", onClick: () => this.props.onPatientStatus(r.circle_id) },
                    h(Icon, { name: "activity", size: 15 }),
                    " Open patient status"));
        if (r.tool === 'facilities' && r.facility_filters !== undefined)
            return h("div", { className: "agent-tool-result" },
                ((_a = r.extracted_needs) === null || _a === void 0 ? void 0 : _a.length) > 0 && h("div", { className: "facility-chips" }, r.extracted_needs.map((need) => h(Badge, { key: need.key, variant: "neutral" }, need.label))),
                (r.items || []).map((row) => {
                    var _a;
                    return h("div", { className: "agent-item", key: row.id },
                        h("strong", null, row.name),
                        h("p", null,
                            row.city,
                            " \u00B7 ",
                            FACILITY_SERVICES[row.service] || row.service,
                            " \u00B7 ",
                            facilityPrice(row.monthly_cost_myr),
                            " / ",
                            h("span", null, "month"),
                            " \u00B7 \u2605 ",
                            row.rating),
                        h("div", { className: "facility-chips" },
                            h(Badge, { variant: "neutral" }, FACILITY_AVAILABILITY[row.availability] || row.availability),
                            row.wheelchair && h(Badge, { variant: "neutral" }, "Wheelchair access"),
                            row.transport && h(Badge, { variant: "neutral" }, "Transport offered")),
                        ((_a = row.match_reasons) === null || _a === void 0 ? void 0 : _a.length) ? h("p", null,
                            h("strong", null, "Why it matches"),
                            " \u00B7 ",
                            row.match_reasons.map(reason => translatedLabel(FACILITY_REASON_LABELS[reason.key] || reason.key) + ': ' + String(reason.value)).join(' · ')) : null);
                }),
                r.used_preferences && Object.keys(r.used_preferences).length > 0 && h("p", null,
                    h("strong", null, "Saved preferences applied"),
                    " \u00B7 ",
                    Object.keys(r.used_preferences).map(key => translatedLabel(FACILITY_REASON_LABELS[key] || key)).join(' · ')),
                ((_a = r.relaxations) === null || _a === void 0 ? void 0 : _a.length) > 0 && h("div", null,
                    h("strong", null, "Try a broader search"),
                    h("div", { className: "draft-actions" }, r.relaxations.map((item, idx) => h("button", { className: "btn btn-outline micro", type: "button", key: item.key + '-' + idx, onClick: () => this.props.onMap(item.facility_filters) },
                        FACILITY_REASON_LABELS[item.key] || item.key,
                        typeof item.value === 'string' && item.value.startsWith('RM ') ? ' \u2192 ' + item.value : '',
                        " \u00B7 ",
                        item.count,
                        " ",
                        h("span", null, "results"))))),
                h("button", { className: "btn btn-outline micro", type: "button", onClick: () => this.props.onMap(r.facility_filters || {}) },
                    h(Icon, { name: "pin", size: 15 }),
                    " Open facility map"));
        return h("div", { className: "agent-tool-result" },
            r.notice && h("p", null, labels[r.notice] || r.notice),
            this.state.notice && h(Notice, null, this.state.notice),
            this.state.error && h(Notice, { kind: "warning" }, this.state.error),
            ((_b = r.detected_needs) === null || _b === void 0 ? void 0 : _b.length) > 0 && !((_c = r.selected_fields) === null || _c === void 0 ? void 0 : _c.length) && h("p", null,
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
                h("button", { className: "btn btn-primary small", disabled: this.state.busy, onClick: () => this.confirmTask() }, "Confirm and add task")), (_d = r.items) === null || _d === void 0 ? void 0 :
            _d.map((item, i) => h("div", { className: "agent-item", key: item.id || item.date || i },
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
            ((_e = r.items) === null || _e === void 0 ? void 0 : _e.length) === 0 && !r.draft && !r.comparison && r.tool !== 'extract' && !((_f = r.selected_fields) === null || _f === void 0 ? void 0 : _f.length) && h("p", null, "No matching items found."),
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
    constructor(props) { super(props); this.state = { editing: false, busy: false, error: '', ...this.values(props.log) }; }
    values(log) { return { date: log.date, mood: log.mood, meals: log.meals, vitals: log.vitals, behaviors: log.behaviors, activities: log.activities, notes: log.notes, medications: log.medications || '', incidents: log.incidents || '' }; }
    async save() {
        const { date, mood, meals, vitals, behaviors, activities, notes, medications, incidents } = this.state;
        this.setState({ busy: true, error: '' });
        try {
            await api('/care-logs/' + this.props.log.id, 'PATCH', { date, mood, meals, vitals, behaviors, activities, notes, medications, incidents });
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
                [['mood', 'General mood'], ['meals', 'Meals & hydration'], ['vitals', 'Vitals'], ['behaviors', 'Behaviour observations'], ['medications', 'Medications taken'], ['incidents', 'Episodes or symptoms'], ['activities', 'Daily activities'], ['notes', 'Additional notes']].map(([key, label]) => h(Field, { label: label, key: key },
                    h("textarea", { rows: 2, value: this.state[key], onChange: (e) => this.setState({ [key]: e.target.value }) }))),
                this.state.error && h(Notice, { kind: "warning" }, this.state.error),
                h("button", { className: "btn btn-primary small", disabled: this.state.busy, onClick: () => this.save() }, "Save changes"),
                " ",
                h("button", { className: "btn btn-outline small", onClick: () => this.setState({ editing: false, ...this.values(l) }) }, "Cancel"));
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
            l.medications && h("p", null,
                h("strong", null, "Medications taken"),
                " \u00B7 ",
                l.medications),
            l.incidents && h("p", null,
                h("strong", null, "Episodes or symptoms"),
                " \u00B7 ",
                l.incidents),
            l.activities && h("p", null,
                h("strong", null, "Activities:"),
                " ",
                l.activities),
            l.notes && h("p", null,
                h("strong", null, "Notes:"),
                " ",
                l.notes),
            h("button", { className: "btn btn-outline small", onClick: () => this.setState({ editing: true, ...this.values(l) }) }, "Edit record"));
    }
}
class App extends React.Component {
    constructor() {
        super(...arguments);
        this.state = {
            view: 'overview', user: null, resources: [], knowledge: [], circles: [], activeCircleId: null,
            options: { cities: [], types: [] }, busy: false, loginOpen: false, authMode: 'login', authName: '', authEmail: '', authPassword: '',
            search: '', city: '', resourceType: '', stageFilter: '', resourceDetail: null,
            navStage: 'Mild', navNeed: 'General support', navResult: null,
            assistantOpen: false, assistantPrompt: null, assistantRevision: 0, memoryCircleId: null, scheduleRange: usualSchedule(), scheduleRevision: 0, knowledgeSelection: null,
            newCircleName: '', recipientName: '', circleStage: 'Mild', inviteEmail: '',
            taskName: '', taskDate: '', logDate: TODAY, logMood: 'Calm', logMeals: '', logVitals: '', logBehaviors: '', logActivities: '', logNotes: '', logMedications: '', logIncidents: '',
            facilityFilters: {}, statusCircleId: null,
            newResourceName: '', newResourceCity: '', newResourceType: 'Clinic', newResourceDescription: '', newGuideTitle: '', newGuideTopic: 'General', newGuideBody: '',
            adminOverview: null, toast: null, language: localStorage.getItem('carebridge_language') || 'en'
        };
        this.assistantSequence = 0;
    }
    async componentDidMount() {
        await this.refreshPublic();
        if (localStorage.getItem('carebridge_token')) {
            try {
                const user = await api('/auth/me');
                this.setState({ user });
                await this.refreshPrivate(user);
            }
            catch (_) {
                localStorage.removeItem('carebridge_token');
            }
        }
    }
    openAssistant(text, circleId, knowledgeId) {
        const prompt = text === undefined && circleId === undefined ? null : { text: text === undefined ? undefined : translatedLabel(text), circleId, knowledgeId, sequence: ++this.assistantSequence };
        this.setState({ assistantOpen: true, assistantPrompt: prompt });
    }
    openSchedule(circleId, preview, handover) {
        this.setState((state) => ({ activeCircleId: circleId !== null && circleId !== void 0 ? circleId : state.activeCircleId, assistantOpen: false, schedulePreview: preview,
            scheduleHandover: handover, scheduleRevision: state.scheduleRevision + 1, scheduleRange: preview ? { start: preview.start, end: preview.end } : state.scheduleRange }));
        this.changeView('schedule');
    }
    openMemory(circleId) {
        this.setState({ memoryCircleId: circleId, assistantOpen: false });
        this.changeView('memory');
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
    openFacilityMap(filters = {}) { this.setState({ facilityFilters: filters, assistantOpen: false }); this.changeView('facility-map'); }
    openPatientStatus(circleId) { this.setState({ statusCircleId: circleId, assistantOpen: false }); this.changeView('patient-status'); }
    changeView(view) { this.setState({ view, resourceDetail: null }); window.scrollTo({ top: 0, behavior: 'smooth' }); if (view === 'navigator' && !this.state.navResult)
        this.runNavigation(); }
    async auth(email, password) {
        const isRegister = this.state.authMode === 'register' && !email;
        const address = (email || this.state.authEmail).trim();
        const secret = password || this.state.authPassword;
        if (!address || !secret) {
            this.showToast('Enter your email and password.', 'error');
            return;
        }
        this.setState({ busy: true });
        try {
            const result = await api(isRegister ? '/auth/register' : '/auth/login', 'POST', isRegister ? { name: this.state.authName, email: address, password: secret } : { email: address, password: secret });
            localStorage.setItem('carebridge_token', result.token);
            this.setState({ user: result.user, loginOpen: false, authPassword: '', authEmail: '', busy: false, view: 'overview', assistantPrompt: null, assistantOpen: false });
            await this.refreshPrivate(result.user);
            this.showToast('Welcome, ' + result.user.name + '!');
        }
        catch (err) {
            this.setState({ busy: false });
            this.showToast(err.message, 'error');
        }
    }
    logout() { localStorage.removeItem('carebridge_token'); this.setState({ user: null, circles: [], activeCircleId: null, statusCircleId: null, assistantOpen: false, assistantPrompt: null, view: 'overview' }); this.showToast('Signed out.'); }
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
            await api('/circles/' + id + '/logs', 'POST', { date: this.state.logDate, mood: this.state.logMood, meals: this.state.logMeals, vitals: this.state.logVitals, behaviors: this.state.logBehaviors, activities: this.state.logActivities, notes: this.state.logNotes, medications: this.state.logMedications, incidents: this.state.logIncidents });
            this.setState({ logMeals: '', logVitals: '', logBehaviors: '', logActivities: '', logNotes: '', logMedications: '', logIncidents: '' });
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
        const { view, user } = this.state;
        return h("aside", { className: "sidebar" },
            h("div", { className: "brand" },
                h("div", { className: "brand-logo" },
                    h(Icon, { name: "heart", size: 23 })),
                h("div", null,
                    h("strong", null, "CareBridge"),
                    h("small", null, "DEMENTIA CARE SUPPORT"))),
            h("div", { className: "sidebar-label" }, "WORKSPACE"),
            h("nav", { className: "nav-list", "aria-label": "Main navigation" },
                NAV.map(item => h("button", { key: item.view, className: 'nav-item ' + (view === item.view ? 'selected' : ''), onClick: () => this.changeView(item.view) },
                    h(Icon, { name: item.icon, size: 19 }),
                    h("span", { className: "nav-copy" },
                        h("strong", null, item.title),
                        h("small", null, item.subtitle)),
                    view === item.view && h("span", { className: "nav-selection-dot" }))),
                (user === null || user === void 0 ? void 0 : user.role) === 'admin' && h("button", { className: 'nav-item ' + (view === 'admin' ? 'selected' : ''), onClick: () => this.changeView('admin') },
                    h(Icon, { name: "settings", size: 19 }),
                    h("span", { className: "nav-copy" },
                        h("strong", null, "Admin Console"),
                        h("small", null, "Manage resources and guides")))),
            h("div", { className: "sidebar-bottom" },
                h("div", { className: "side-help" },
                    h("div", { className: "help-spark" },
                        h(Icon, { name: "sparkles", size: 21 })),
                    h("strong", null, "You're not alone."),
                    h("p", null, "Find resources, share care responsibilities, and feel supported."),
                    h("button", { onClick: () => this.changeView('knowledge') },
                        "Explore knowledge ",
                        h(Icon, { name: "arrow", size: 14 }))),
                h("div", { className: "side-footer" },
                    "CAPSTONE MVP ",
                    h("span", null, "v0.1"))));
    }
    renderTopbar() { var _a; const { user, language } = this.state; return h("header", { className: "topbar" },
        h("div", { className: "breadcrumbs" },
            "CareBridge ",
            h(Icon, { name: "chevron", size: 13 }),
            h("b", null, ((_a = NAV.find(i => i.view === this.state.view)) === null || _a === void 0 ? void 0 : _a.title) || 'Admin Console')),
        h("div", { className: "top-actions" },
            h("button", { className: "btn btn-outline small assistant-launcher", type: "button", "aria-expanded": this.state.assistantOpen, onClick: () => this.state.assistantOpen ? this.setState({ assistantOpen: false }) : this.openAssistant() },
                h(Icon, { name: "sparkles", size: 17 }),
                " ",
                h("span", null, "Assistant")),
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
            h(Heading, { eyebrow: "RESOURCE DIRECTORY", title: "Find the right support", subtitle: "Explore facilities, community services, and support options by need and location.", action: h("button", { className: "btn btn-outline small", onClick: () => this.openFacilityMap() },
                    h(Icon, { name: "pin", size: 15 }),
                    " Open facility map") }),
            h("div", { className: "filter-panel" },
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
    renderPatientStatus() {
        var _a, _b;
        const { user, circles, statusCircleId } = this.state;
        const circle = (_a = circles.find(item => item.id === statusCircleId)) !== null && _a !== void 0 ? _a : (circles.length === 1 ? circles[0] : null);
        return h("div", { className: "page" },
            h(Heading, { eyebrow: "DAILY CARE TRACKING", title: "Patient Status", subtitle: "Review recent observations and ask about care records." }),
            !user ? this.renderLock('Sign in to view patient status') : !circles.length ? h(Empty, { icon: "users", title: "No care circle selected", detail: "Create one from Care Circles before writing a care log." }) :
                h("section", { className: "panel schedule-panel" },
                    h(SectionTitle, { title: "Ask about care records", label: "Ask about medications taken, recent symptoms, or daily observations.", action: h("button", { className: "btn btn-outline small", onClick: () => this.openAssistant(undefined, circle === null || circle === void 0 ? void 0 : circle.id) },
                            h(Icon, { name: "sparkles", size: 16 }),
                            " Use the assistant") }),
                    circles.length > 1 && h(Field, { label: "Care recipient" },
                        h("select", { value: (circle === null || circle === void 0 ? void 0 : circle.id) || '', onChange: (e) => this.setState({ statusCircleId: e.target.value ? Number(e.target.value) : null }) },
                            h("option", { value: "" }, "Choose a care recipient"),
                            circles.map(item => h("option", { key: item.id, value: item.id }, item.recipient_name || item.name)))),
                    circle && h("div", null,
                        h("p", { className: "patient-recipient" },
                            h(Icon, { name: "users", size: 16 }),
                            " ",
                            circle.recipient_name || circle.name,
                            ((_b = circle.patient) === null || _b === void 0 ? void 0 : _b.synthetic) && h(Badge, { variant: "demo" }, "Fictional demo profile")),
                        h("div", { className: "chat-quick" }, STATUS_PROMPTS.map(prompt => h("button", { type: "button", key: prompt, onClick: () => this.openAssistant(prompt, circle.id) }, prompt))),
                        h("div", { className: "patient-overview-logs" },
                            h(SectionTitle, { title: "Recent care records", action: h("button", { className: "btn btn-outline micro", onClick: () => { this.setState({ activeCircleId: circle.id }); this.changeView('logs'); } }, "Open care logs") }),
                            circle.logs.length ? h(CareRecordSources, { sources: circle.logs.slice(0, 5).map(log => ({ id: log.id, date: log.date,
                                    fields: Object.fromEntries(Object.keys(STATUS_FIELDS).filter(key => Boolean(log[key])).map(key => [key, log[key]])) })) }) : h("p", null, "No entries yet")))));
    }
    renderSchedule() {
        const { user, scheduleRange, schedulePreview, scheduleHandover, scheduleRevision } = this.state;
        const circle = this.activeCircle();
        return h("div", { className: "page" },
            h(Heading, { eyebrow: "SHARED CARE", title: "Care Schedule", subtitle: "Confirm unavailable times, plan shifts and prepare care handovers." }),
            user ? this.renderCirclePicker() : null,
            !user ? this.renderLock('Sign in to use the care schedule') : circle ? h(SchedulePage, { key: circle.id + ':' + scheduleRevision, circleId: circle.id, language: this.state.language, range: scheduleRange, preview: schedulePreview, handover: scheduleHandover, onRange: (range) => this.setState({ scheduleRange: range }), onContext: (scheduleContext) => this.setState({ scheduleContext }), onAsk: (text, id) => this.openAssistant(text, id) }) : h(Empty, { icon: "users", title: "No care circle selected", detail: "Create one from Care Circles before writing a care log." }));
    }
    renderMemory() {
        const { user, circles, memoryCircleId } = this.state;
        return h("div", { className: "page" },
            h(Heading, { eyebrow: "CAREBRIDGE PLATFORM", title: "Assistant Memory", subtitle: "Review your conversation, saved summary and confirmed preferences." }),
            user ? h(MemoryPage, { key: user.id, user: user, circles: circles, initialCircleId: memoryCircleId, onAsk: () => this.openAssistant('Remember this preference: '), onCleared: () => this.setState((state) => ({ assistantRevision: state.assistantRevision + 1 })) }) : this.renderLock('Sign in to manage assistant memory'));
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
        const { knowledge, knowledgeSelection } = this.state;
        const selected = knowledge.find(guide => guide.id === knowledgeSelection);
        return h("div", { className: "page" },
            h(Heading, { eyebrow: "CAREGIVING KNOWLEDGE", title: "Knowledge library", subtitle: "Explore source-linked information from the caregiving document library.", action: h("button", { className: "btn btn-outline small", onClick: () => this.openAssistant() },
                    h(Icon, { name: "sparkles", size: 16 }),
                    " Use the assistant") }),
            h("div", { className: "knowledge-layout" },
                h("div", { className: "panel library-panel" },
                    h(SectionTitle, { title: "Care guides" }),
                    h("div", { className: "topic-list" }, knowledge.map(guide => h("button", { className: "topic-item", "aria-pressed": guide.id === knowledgeSelection, key: guide.id, onClick: () => this.setState({ knowledgeSelection: guide.id }) },
                        h("div", { className: "topic-icon" },
                            h(Icon, { name: "file", size: 17 })),
                        h("span", null,
                            h("strong", null, guide.title),
                            h("small", null,
                                guide.topic,
                                " \u00B7 ",
                                guide.stage)),
                        h(Icon, { name: "chevron", size: 15 }))))),
                h("div", { className: "panel schedule-panel" }, selected ? h("div", null,
                    h(SectionTitle, { title: selected.title, label: selected.topic + ' · ' + selected.stage }),
                    selected.demo && h(Notice, null, "Demonstration document, not clinically reviewed."),
                    h("p", { className: "preserve-lines" }, selected.body),
                    h("div", { className: "draft-actions" },
                        /^https:\/\//.test(selected.source) && h("a", { className: "text-link", href: selected.source, target: "_blank", rel: "noopener noreferrer" }, "Read original source \u2197"),
                        h("button", { className: "btn btn-primary small", onClick: () => this.openAssistant(translatedLabel('Tell me about this guide') + ' ' + selected.title, undefined, selected.id) }, "Ask about this guide"))) : h(Empty, { icon: "book", title: "Choose a guide", detail: "Select a guide to read it or ask the assistant a question." }))));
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
    renderCirclePicker() { return h("div", { className: "circle-picker" }, this.state.circles.map(c => h("button", { className: 'circle-pill ' + (c.id === this.state.activeCircleId ? 'selected' : ''), key: c.id, onClick: () => this.setState({ activeCircleId: c.id, schedulePreview: undefined, scheduleHandover: undefined }) }, c.name))); }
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
        const { user, logDate, logMood, logMeals, logVitals, logBehaviors, logActivities, logNotes, logMedications, logIncidents } = this.state;
        const circle = this.activeCircle();
        return h("div", { className: "page" },
            h(Heading, { eyebrow: "DAILY CARE TRACKING", title: "Daily care logs", subtitle: "Record day-to-day observations and share a clear, organized update with your care circle.", action: circle && h("button", { className: "btn btn-outline small", onClick: () => this.openAssistant("Record that ", circle.id) },
                    h(Icon, { name: "sparkles", size: 16 }),
                    " Draft from a description") }),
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
                        h(Field, { label: "Medications taken" },
                            h("textarea", { rows: 2, maxLength: 2000, value: logMedications, onChange: (e) => this.setState({ logMedications: e.target.value }) })),
                        h(Field, { label: "Episodes or symptoms" },
                            h("textarea", { rows: 2, maxLength: 2000, value: logIncidents, onChange: (e) => this.setState({ logIncidents: e.target.value }) })),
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
    renderLogin() { const { authMode, authName, authEmail, authPassword, busy } = this.state; return h("div", { className: "modal-backdrop", onClick: () => this.setState({ loginOpen: false }) },
        h("div", { className: "auth-modal", onClick: (e) => e.stopPropagation() },
            h("button", { className: "modal-x", onClick: () => this.setState({ loginOpen: false }) },
                h(Icon, { name: "close" })),
            h("div", { className: "auth-icon" },
                h(Icon, { name: "heart", size: 30 })),
            h("h2", null, authMode === 'login' ? 'Welcome to CareBridge' : 'Create your account'),
            h("p", null, "Keep your care team organized and supported."),
            h("div", { className: "auth-tabs" },
                h("button", { className: authMode === 'login' ? 'active' : '', onClick: () => this.setState({ authMode: 'login' }) }, "Sign in"),
                h("button", { className: authMode === 'register' ? 'active' : '', onClick: () => this.setState({ authMode: 'register' }) }, "Register")),
            h("form", { onSubmit: (e) => { e.preventDefault(); this.auth(); } },
                authMode === 'register' && h(Field, { label: "Full name" },
                    h("input", { required: true, value: authName, onChange: (e) => this.setState({ authName: e.target.value }), placeholder: "Your name" })),
                h(Field, { label: "Email address" },
                    h("input", { required: true, type: "email", value: authEmail, onChange: (e) => this.setState({ authEmail: e.target.value }), placeholder: "you@example.com" })),
                h(Field, { label: "Password" },
                    h("input", { required: true, type: "password", value: authPassword, onChange: (e) => this.setState({ authPassword: e.target.value }), placeholder: authMode === 'register' ? 'At least 8 characters' : 'Enter password', minLength: authMode === 'register' ? 8 : 1 })),
                h("button", { className: "btn btn-primary wide", type: "submit", disabled: busy },
                    busy ? 'Please wait...' : authMode === 'login' ? 'Sign in' : 'Create account',
                    " ",
                    h(Icon, { name: "arrow", size: 17 }))),
            h("div", { className: "demo-login" },
                h("div", { className: "divider-text" }, "OR EXPLORE AS DEMO"),
                h("button", { onClick: () => this.auth('caregiver@demo.local', 'Demo12345!') },
                    "Caregiver demo ",
                    h(Icon, { name: "arrow", size: 14 })),
                h("button", { onClick: () => this.auth('admin@demo.local', 'Demo12345!') },
                    "Admin demo ",
                    h(Icon, { name: "arrow", size: 14 })),
                h("button", { onClick: () => this.auth('family.sleep@demo.local', 'Demo12345!') },
                    "Sleep care family demo ",
                    h(Icon, { name: "arrow", size: 14 })),
                h("button", { onClick: () => this.auth('family.bathing@demo.local', 'Demo12345!') },
                    "Bathing care family demo ",
                    h(Icon, { name: "arrow", size: 14 })),
                h("button", { onClick: () => this.auth('family.repetition@demo.local', 'Demo12345!') },
                    "Repetition care family demo ",
                    h(Icon, { name: "arrow", size: 14 }))),
            h("div", { className: "modal-fineprint" }, "For Capstone demonstration only. Do not upload real patient data."))); }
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
    render() {
        var _a, _b;
        return h("div", { className: "app-shell" },
            this.renderSidebar(),
            h("div", { className: "main-area" },
                this.renderTopbar(),
                this.state.view === 'overview' && this.renderOverview(),
                this.state.view === 'resources' && this.renderResources(),
                this.state.view === 'facility-map' && h(FacilityDirectory, { initialFilters: this.state.facilityFilters, language: this.state.language, onAsk: () => this.openAssistant('Find care facilities in Kuala Lumpur under RM 3000 per month') }),
                " ",
                this.state.view === 'patient-status' && this.renderPatientStatus(),
                this.state.view === 'navigator' && this.renderNavigator(),
                this.state.view === 'knowledge' && this.renderKnowledge(),
                this.state.view === 'circles' && this.renderCircles(),
                this.state.view === 'logs' && this.renderLogs(),
                this.state.view === 'admin' && this.renderAdmin(),
                this.state.view === 'schedule' && this.renderSchedule(),
                this.state.view === 'memory' && this.renderMemory(),
                h("div", { className: "language-note" }, "The website language changes menus and labels. You can ask the assistant to reply in your preferred language."),
                h("footer", { className: "footer" },
                    "\u00A9 2026 CareBridge Academic Prototype ",
                    h("span", null, "Designed for dementia care support \u00B7 Not a medical device"))),
            h(AssistantDrawer, { key: ((_b = (_a = this.state.user) === null || _a === void 0 ? void 0 : _a.id) !== null && _b !== void 0 ? _b : 'guest') + ':' + this.state.assistantRevision, open: this.state.assistantOpen, user: this.state.user, circles: this.state.circles, page: this.state.view, language: this.state.language, prompt: this.state.assistantPrompt, schedule: this.state.scheduleContext || this.state.scheduleRange, onClose: () => this.setState({ assistantOpen: false }), onMemory: (circleId) => this.openMemory(circleId), onMap: (filters) => this.openFacilityMap(filters), onStatus: (circleId) => this.openPatientStatus(circleId), onSchedule: (circleId, plan, handover) => this.openSchedule(circleId, plan, handover), onSaved: () => this.refreshPrivate() }),
            this.state.loginOpen && this.renderLogin(),
            this.renderDetail(),
            this.state.toast && h("div", { className: 'toast ' + this.state.toast.type, role: "alert" },
                this.state.toast.type === 'error' ? h(Icon, { name: "info", size: 18 }) : h(Icon, { name: "check", size: 18 }),
                h("span", null, this.state.toast.message),
                h("button", { onClick: () => this.setState({ toast: null }) },
                    h(Icon, { name: "close", size: 15 }))));
    }
}
ReactDOM.render(h(App, null), document.getElementById('root'));
