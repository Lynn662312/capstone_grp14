/* Shared by the served chat widget and the TypeScript client. No personal data
   is needed for a directory search. All counts and matches come from the server. */
const ServiceMatch = (() => {
    const h = React.createElement;
    const tr = lang => (en, zh, ms) => ({ zh, ms }[lang] || en);
    const money = amount => 'RM ' + Number(amount).toLocaleString('en-MY');
    const isMatch = tool => tool?.tool === 'facilities' && Array.isArray(tool.service_options);

    function request(previous, chosen) {
        if (chosen) return { service_filters: chosen, apply_service_filters: true };
        return isMatch(previous) ? { service_filters: previous.facility_filters } : {};
    }

    function Start({ language, busy, onApply }) {
        const t = tr(language);
        return h('button', {
            type: 'button', disabled: busy, className: 'service-start',
            onClick: () => onApply(t('Help me choose care services', '帮我选择照护服务', 'Bantu saya memilih jagaan'), {}, language),
        }, t('Find suitable care', '推荐照护服务', 'Cari jagaan sesuai'));
    }

    function labels(t) {
        return {
            city: t('City or state', '城市或州', 'Bandar atau negeri'),
            service: t('Care type', '服务类型', 'Jenis jagaan'),
            max_budget: t('Monthly limit (RM)', '月费上限（RM）', 'Had bulanan (RM)'),
            language: t('Staff language', '服务语言', 'Bahasa kakitangan'),
            min_rating: t('Minimum rating', '最低评分', 'Penilaian minimum'),
            availability: t('Availability', '空位状态', 'Kekosongan'),
            wheelchair: t('Wheelchair access', '轮椅通道', 'Akses kerusi roda'),
            transport: t('Transport', '接送', 'Pengangkutan'),
            sort: t('Sort by', '排序方式', 'Susunan'),
            q: t('Keyword', '关键字', 'Kata kunci'),
        };
    }

    function Editor({ tool, t, onApply, busy, describe }) {
        const f = tool.facility_filters;
        const names = labels(t);
        const any = t('Any', '不限', 'Semua');
        function select(key, options) {
            return h('label', null, names[key],
                h('select', { name: key, defaultValue: f[key] ?? '' },
                    options.map(([value, label]) => h('option', { value, key: value }, label))));
        }
        function checkbox(key) {
            return h('label', { className: 'sm-check' },
                h('input', { type: 'checkbox', name: key, defaultChecked: f[key] === true }), names[key]);
        }
        function apply(event) {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const next = {};
            for (const [key, value] of data.entries()) {
                if (!value) continue;
                if (key === 'transport' || key === 'wheelchair') next[key] = true;
                else if (key === 'min_rating' || key === 'max_budget') next[key] = Number(value);
                else next[key] = value;
            }
            if (f.q) next.q = f.q;
            onApply(describe(next), next);
        }
        const places = new Map((tool.locations || []).map(place => [place.toLowerCase(), place]));
        if (f.city && !places.has(f.city)) places.set(f.city, f.city);
        return h('details', { className: 'sm-editor' },
            h('summary', null, t('Edit search', '修改筛选条件', 'Ubah carian')),
            h('form', { className: 'sm-form', onSubmit: apply },
                select('service', [['', any], ...tool.service_options.map(s => [s.service, s.label])]),
                select('city', [['', any], ...places]),
                h('label', null, names.max_budget, h('input', {
                    name: 'max_budget', type: 'number', inputMode: 'numeric', min: 0, max: 100000000,
                    placeholder: any, defaultValue: f.max_budget ?? '',
                })),
                select('language', [['', any], ['zh', '中文'], ['en', 'English'], ['ms', 'Bahasa Melayu'], ['ta', 'தமிழ்']]),
                select('availability', [['', any], ['available', t('Open places', '有空位', 'Ada tempat')],
                    ['waitlist', t('Waitlist', '候补', 'Senarai menunggu')]]),
                h('label', null, names.min_rating, h('input', {
                    name: 'min_rating', type: 'number', min: 1, max: 5, step: 'any', inputMode: 'decimal',
                    placeholder: '1–5', defaultValue: f.min_rating ?? '',
                })),
                checkbox('wheelchair'), checkbox('transport'),
                select('sort', [['', t('Open places first', '空位优先', 'Kekosongan dahulu')],
                    ['price_asc', t('Lowest fee', '月费最低', 'Yuran terendah')],
                    ['rating_desc', t('Best rating', '评分最高', 'Penilaian tertinggi')]]),
                h('button', { type: 'submit', disabled: busy, className: 'sm-primary' }, t('Apply', '应用', 'Terapkan'))));
    }

    function Listing({ row, t, service, budget }) {
        const open = row.availability === 'available';
        const saved = budget == null ? null : budget - row.monthly_cost_myr;
        return h('article', { className: 'sm-listing' },
            h('strong', null, row.name),
            h('div', null, row.city, ' · ', service, ' · ★ ', row.rating.toFixed(1)),
            h('div', { className: 'sm-cost' },
                h('b', null, money(row.monthly_cost_myr), t('/mo', '/月', '/bln')),
                h('span', { className: open ? 'sm-open' : 'sm-wait' },
                    open ? t('Open places', '有空位', 'Ada tempat') : t('Waitlist', '需候补', 'Senarai menunggu'))),
            saved != null && saved >= 0 && h('div', null, saved === 0 ? t('At your limit', '正好达到预算上限', 'Tepat pada had bajet')
                : t(money(saved) + ' below limit', '比月预算少 ' + money(saved), money(saved) + ' di bawah had')),
            h('div', { className: 'sm-facts' }, [
                row.languages.map(s => ({ zh: '中文', en: 'EN', ms: 'BM', ta: 'தமிழ்' }[s])).join(' / '),
                row.wheelchair && t('Wheelchair access', '轮椅通道', 'Akses kerusi roda'),
                row.transport && t('Transport', '接送', 'Pengangkutan'),
            ].filter(Boolean).join(' · ')),
            h('details', null,
                h('summary', null, t('Directory details', '查看机构资料', 'Butiran direktori')),
                h('p', null, row.description), h('p', null, row.staffing),
                h('small', null, row.id)));
    }

    function Result({ tool, language, onApply: submit, busy }) {
        const onApply = (text, filters) => submit(text, filters, language);
        const t = tr(language);
        const f = tool.facility_filters;
        const opts = tool.service_options;
        const current = opts.find(s => s.service === f.service);
        const names = labels(t);
        function describe(filters) {
            const fields = [
                opts.find(s => s.service === filters.service)?.label,
                tool.locations?.find(s => s.toLowerCase() === filters.city) || filters.city,
                filters.max_budget != null && '≤ ' + money(filters.max_budget) + t('/mo', '/月', '/bln'),
                filters.min_rating && '≥ ' + filters.min_rating + ' ★',
                filters.language && names.language + ' ' + filters.language.toUpperCase(),
                filters.availability === 'available' && t('Open places', '有空位', 'Ada tempat'),
                filters.availability === 'waitlist' && t('Waitlist', '候补', 'Senarai menunggu'),
                filters.wheelchair && names.wheelchair, filters.transport && names.transport,
                filters.sort === 'price_asc' && t('Lowest fee', '月费最低', 'Yuran terendah'),
                filters.sort === 'rating_desc' && t('Best rating', '评分最高', 'Penilaian tertinggi'),
                filters.q,
            ];
            return fields.filter(Boolean).join(' · ') || t('All care types', '所有照护服务', 'Semua jenis jagaan');
        }
        function choose(s) {
            const next = { ...f, service: s.service };
            onApply(describe(next), next);
        }
        const countLabel = n => t(n === 1 ? '1 match' : n + ' matches', n + ' 家', n + ' padanan');
        const choices = opts.filter(s => s !== current).map(s =>
            h('button', { type: 'button', className: 'sm-choice', key: s.service, disabled: busy, onClick: () => choose(s) },
                h('strong', null, s.label, h('span', null, countLabel(s.count) + ' →')),
                h('span', null, s.situation)));
        const onlyGuide = !Object.keys(f).length;
        const changes = tool.relaxations.filter(r => r.count > 0);
        const count = tool.count;
        const heading = onlyGuide ? t('What help do you need?', '你需要哪种帮助？', 'Apakah bantuan yang diperlukan?')
            : count ? t(countLabel(count), '找到 ' + countLabel(count), countLabel(count))
            : t('No exact matches', '没有完全符合的机构', 'Tiada padanan tepat');
        return h('div', { className: 'sm-result' },
            h('div', { className: 'sm-heading' }, heading),
            h('small', null, t('Fictional directory · No bookings', '虚构演示目录 · 不提供预约', 'Direktori rekaan · Tiada tempahan')),
            !onlyGuide && h('div', { className: 'sm-selection' }, describe(f)),
            current && h('p', null, tool.service_rationale || current.situation),
            onlyGuide && h('p', null, t('Describe your situation in chat or choose below.',
                '直接描述你的情况，或选择下方服务。', 'Ceritakan situasi anda atau pilih di bawah.')),
            h(Editor, { tool, t, onApply, busy, describe }),
            !count && h('div', { className: 'sm-changes' },
                h('p', null, changes.length ? t('Try one change. Your search stays as shown until you choose.',
                    '可以尝试以下单项调整，点击后才会更改。', 'Pilih satu perubahan untuk mencuba carian baharu.')
                    : t('Edit your criteria and try again.', '请修改条件再试。', 'Ubah kriteria dan cuba lagi.')),
                changes.map((r, i) => {
                    const next = r.facility_filters;
                    const label = r.key === 'max_budget' && next.max_budget != null
                        ? t('Set limit to ', '月费上限改为 ', 'Tetapkan had ') + money(next.max_budget)
                        : t('Remove ', '取消限制 · ', 'Buang ') + names[r.key];
                    return h('button', { type: 'button', disabled: busy, key: i, onClick: () => onApply(label, next) },
                        label, ' → ', countLabel(r.count));
                })),
            onlyGuide && choices,
            !onlyGuide && count > 0 && h('div', { className: 'sm-list' },
                count > tool.items.length && h('small', null, t('Showing the first six', '显示前六家', 'Enam padanan pertama')),
                tool.items.map(row => h(Listing, { key: row.id, row, t, budget: f.max_budget,
                    service: opts.find(s => s.service === row.service)?.label }))),
            !onlyGuide && h('details', { className: 'sm-alternatives' },
                h('summary', null, t('Compare other care types', '比较其他服务类型', 'Bandingkan jenis jagaan')),
                h('p', null, t('The other filters stay the same.', '保留其他筛选条件。', 'Penapis lain kekal.')), choices));
    }
    return { Start, Result, request, isMatch };
})();
