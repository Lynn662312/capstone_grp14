"use strict";

const catalogSections = {
    resources: {
        label: 'Service institutions', titleKey: 'name', categoryKey: 'type', locationKey: 'city',
        add: 'Add institution', edit: 'Edit institution', created: 'Institution added.',
        saved: 'Institution updated.', removed: 'Institution removed.',
        fields: [
            { key: 'name', label: 'Resource name', minLength: 2, maxLength: 150 },
            { key: 'city', label: 'City', minLength: 2, maxLength: 70 },
            { key: 'type', label: 'Resource type', options: ['Clinic', 'Day Care', 'Community Support', 'Home Care', 'Respite Care'] },
            { key: 'stage', label: 'Care stage', stages: true },
            { key: 'address', label: 'Address', maxLength: 250 },
            { key: 'phone', label: 'Phone', type: 'tel', maxLength: 60 },
            { key: 'source', label: 'Source (optional)', maxLength: 255 },
            { key: 'description', label: 'Description', rows: 4 },
        ],
    },
    knowledge: {
        label: 'Care guide management', titleKey: 'title', categoryKey: 'topic', locationKey: 'stage',
        add: 'Publish a care method', edit: 'Edit care guide', created: 'Care method published. It is visible in Care guides.',
        saved: 'Care guide updated.', removed: 'Care guide removed.',
        fields: [
            { key: 'title', label: 'Document title', minLength: 3, maxLength: 170 },
            { key: 'topic', label: 'Topic', options: ['General', 'Communication', 'Safety', 'Sleep', 'Support', 'Planning'] },
            { key: 'stage', label: 'Care stage', stages: true },
            { key: 'source', label: 'Source (optional)', maxLength: 255 },
            { key: 'body', label: 'Content', minLength: 20, rows: 8 },
        ],
    },
};

class AdminCatalog extends React.Component {
    constructor(props) {
        super(props);
        this.state = { section: props.only || 'resources', query: '', editor: null, busy: false };
    }

    openEditor(item) {
        const { fields } = catalogSections[this.state.section];
        const values = Object.fromEntries(fields.map(field => [
            field.key, item ? item[field.key] : field.stages ? 'All stages' : field.options?.[0] || '',
        ]));
        this.setState({ editor: { id: item?.id, values } });
    }

    async write(path, method, body, message, closeEditor = false) {
        if (this.state.busy) return;
        this.setState({ busy: true });
        try {
            await api('/admin/' + path, method, body);
            if (closeEditor) this.setState({ editor: null });
            await this.props.refresh();
            this.props.notify(message);
        } catch (error) {
            this.props.notify(error.message, 'error');
        } finally {
            this.setState({ busy: false });
        }
    }

    remove(item) {
        const { section, editor } = this.state;
        const catalog = catalogSections[section];
        const prompt = window.carebridgeTranslate('Remove this entry from the public site?');
        if (window.confirm(item[catalog.titleKey] + '\n\n' + prompt)) {
            this.write(section + '/' + item.id, 'DELETE', undefined, catalog.removed, editor?.id === item.id);
        }
    }

    renderEditor(catalog) {
        const { section, editor, busy } = this.state;
        const editing = Boolean(editor.id);
        const isGuide = section === 'knowledge';
        const renderField = (field, index) => {
            const value = editor.values[field.key];
            const input = {
                value, disabled: busy, minLength: field.minLength, maxLength: field.maxLength, required: Boolean(field.minLength),
                onChange: event => this.setState({ editor: { ...editor, values: { ...editor.values, [field.key]: event.target.value } } }),
            };
            const options = field.stages ? ['All stages', ...STAGES] : field.options;
            const control = options
                ? h('select', input, Array.from(new Set([...options, value]), option => h('option', { key: option }, option)))
                : field.rows ? h('textarea', { ...input, rows: field.rows })
                    : h('input', { ...input, type: field.type || 'text', autoFocus: index === 0 });
            return h('div', { key: field.key, className: field.rows ? 'admin-field-wide' : undefined },
                h(Field, { label: field.label }, control));
        };
        return h('form', { className: 'panel admin-form', key: section + '/' + (editor.id || 'new'),
            onSubmit: event => {
                event.preventDefault();
                const path = editing ? section + '/' + editor.id : section;
                this.write(path, editing ? 'PUT' : 'POST', editor.values, editing ? catalog.saved : catalog.created, true);
            } },
            h(SectionTitle, { title: editing ? catalog.edit : catalog.add,
                label: editing ? undefined : isGuide ? 'Published methods are public and carry a pending clinical review label.' : 'New entries start as unverified.' }),
            h('div', { className: 'form-grid-two' }, catalog.fields.map(renderField)),
            h('div', { className: 'admin-actions' },
                h('button', { type: 'submit', className: 'btn btn-primary', disabled: busy }, editing ? 'Save changes' : isGuide ? 'Publish care method' : catalog.add),
                h('button', { type: 'button', className: 'btn btn-outline', disabled: busy, onClick: () => this.setState({ editor: null }) }, 'Cancel')));
    }

    render() {
        const { section, query, editor, busy } = this.state;
        const catalog = catalogSections[section];
        const isResource = section === 'resources';
        const term = query.trim().toLowerCase();
        const items = (isResource ? this.props.resources : this.props.guides).filter(item =>
            [catalog.titleKey, catalog.categoryKey, catalog.locationKey].some(key => item[key].toLowerCase().includes(term)));
        return h('div', { className: 'admin-catalog' },
            !this.props.only && h('div', { className: 'admin-actions', role: 'group', 'aria-label': 'Content management' },
                Object.entries(catalogSections).map(([key, group]) => h('button', {
                    key, type: 'button', className: 'btn ' + (section === key ? 'btn-primary' : 'btn-outline'),
                    'aria-pressed': section === key, disabled: busy,
                    onClick: () => this.setState({ section: key, query: '', editor: null }),
                }, group.label))),
            h('div', { className: editor ? 'admin-layout admin-catalog-layout' : 'admin-catalog-layout' },
                editor && this.renderEditor(catalog),
                h('section', { className: 'panel admin-list' },
                    h(SectionTitle, { title: catalog.label }),
                    h('div', { className: 'admin-actions admin-catalog-toolbar' },
                        h(Field, { label: 'Search entries' }, h('input', { type: 'search', value: query,
                            onChange: event => this.setState({ query: event.target.value }) })),
                        h('button', { type: 'button', className: 'btn btn-primary', disabled: busy,
                            onClick: () => this.openEditor() }, catalog.add)),
                    h('div', { className: 'admin-catalog-results' },
                        items.length === 0 && h('p', null, 'No matching items found.'),
                        items.map(item => h('div', { className: 'admin-resource', key: item.id },
                            h('div', null, h('strong', null, typeof cleanDisplayLabel === 'function' ? cleanDisplayLabel(item[catalog.titleKey]) : item[catalog.titleKey]),
                                h('small', null, item[catalog.locationKey], ' · ', item[catalog.categoryKey])),
                            h('div', { className: 'admin-actions admin-row-actions' },
                                item.demo && h(Badge, { variant: 'neutral' }, 'Directory'),
                                isResource && !item.demo && h(Badge, { variant: item.verified ? 'verified' : 'warning' }, item.verified ? 'Verified' : 'Pending'),
                                isResource && !item.demo && h('button', { type: 'button', className: 'btn btn-outline micro', disabled: busy,
                                    onClick: () => this.write('resources/' + item.id + '/verified', 'PATCH', { verified: !item.verified }, 'Verification status updated.') },
                                item.verified ? 'Unverify' : 'Mark verified'),
                                h('button', { type: 'button', className: 'btn btn-outline micro', disabled: busy, onClick: () => this.openEditor(item) }, 'Edit'),
                                h('button', { type: 'button', className: 'btn btn-outline micro', disabled: busy, onClick: () => this.remove(item) }, 'Delete'))))))));
    }
}
