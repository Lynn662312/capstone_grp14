"use strict";

const editorialMainNav = [
    ['overview', 'Home'],
    ['resources', 'Find support'],
    ['navigator', 'Care navigator'],
    ['knowledge', 'Care guides'],
];

const editorialCareNav = [
    ['circles', 'Care Circles'],
    ['schedule', 'Care schedule'],
    ['logs', 'Daily Care Logs'],
    ['agent', 'Care Agent'],
    ['privacy', 'Privacy & security'],
];

function photoUrl(file) {
    return '/static/editorial/' + file + '.jpg';
}

function FamilyPhoto({ className, eager = false }) {
    return h('figure', { className },
        h('img', {
            src: photoUrl('family'), width: 1280, height: 853,
            alt: window.carebridgeTranslate('An older woman and a boy talking together'),
            fetchPriority: eager ? 'high' : undefined,
        }),
        h('figcaption', null, h('a', {
            href: 'https://www.pexels.com/photo/smiling-asian-grandmother-talking-to-grandson-against-fishing-nets-6710948/',
            target: '_blank', rel: 'noopener noreferrer',
        }, 'Photo by', ' ', 'Quang Nguyen Vinh')));
}

function editorialNavButton(app, [route, label]) {
    return h('button', {
        key: route,
        type: 'button',
        className: 'editorial-nav-item',
        'aria-current': app.state.view === route ? 'page' : undefined,
        onClick: (event) => {
            const menu = event.currentTarget.closest('details');
            if (menu) menu.open = false;
            app.changeView(route);
        },
    }, label);
}

function EditorialHeader({ app }) {
    const { user, view, language } = app.state;
    const careRoutes = user?.role === 'admin' ? [...editorialCareNav, ['admin', 'Admin Console']] : editorialCareNav;
    return h('header', { className: 'editorial-header' },
        h('div', { className: 'edition-wrap edition-mast' },
            h('button', { className: 'edition-brand', type: 'button', onClick: () => app.changeView('overview'), 'aria-label': 'CareBridge home' },
                h(Icon, { name: 'heart', size: 24 }), 'CareBridge'),
            h('nav', { className: 'edition-nav', 'aria-label': 'Main navigation' },
                editorialMainNav.map(entry => editorialNavButton(app, entry)),
                h('details', { className: 'edition-menu', 'data-current': careRoutes.some(([route]) => view === route) ? 'true' : undefined,
                    onKeyDown: (event) => {
                        if (event.key === 'Escape' && event.currentTarget.open) {
                            event.currentTarget.open = false;
                            event.currentTarget.querySelector('summary').focus();
                        }
                    } },
                    h('summary', null, 'My care', h(Icon, { name: 'down', size: 13 })),
                    h('div', { className: 'edition-menu-links' }, careRoutes.map(entry => editorialNavButton(app, entry))))),
            h('div', { className: 'edition-account' },
                h('label', { className: 'edition-language' },
                    h('select', {
                        'aria-label': 'Language / Bahasa / 语言',
                        value: language,
                        onChange: (event) => {
                            const value = event.target.value;
                            localStorage.setItem('carebridge_language', value);
                            document.documentElement.lang = value === 'zh' ? 'zh-Hans' : value;
                            app.setState({ language: value });
                        },
                    }, h('option', { value: 'en' }, 'English'), h('option', { value: 'ms' }, 'Bahasa Melayu'), h('option', { value: 'zh' }, '中文'))),
                user ? h('div', { className: 'edition-user' },
                    h('span', { className: 'edition-user-name' }, user.name),
                    h('button', { type: 'button', className: 'edition-account-action', title: 'Sign out', 'aria-label': 'Sign out', onClick: () => app.logout() },
                        h(Icon, { name: 'logout', size: 17 })))
                    : h('button', { type: 'button', className: 'edition-account-action', onClick: () => app.setState({ loginOpen: true }) },
                        'Sign in', h(Icon, { name: 'arrow', size: 13 })))));
}

function EditorialFilters({ app, compact }) {
    const { options, search, city, resourceType, stageFilter } = app.state;
    const select = (key, label, all, values) => h('label', { className: 'neo-field' },
        h('span', null, label),
        h('select', { 'aria-label': label, value: app.state[key], onChange: (event) => app.setState({ [key]: event.target.value }) },
            h('option', { value: '' }, all),
            values.map(value => h('option', { key: value, value }, value))));
    const clear = () => app.setState({ search: '', city: '', resourceType: '', stageFilter: '' });
    const active = Boolean(search || city || resourceType || stageFilter);
    return h('form', {
        className: 'neo-filters' + (compact ? ' neo-filters-compact' : ''),
        role: 'search',
        'aria-label': compact ? 'Find a care service' : 'Search and filters',
        onSubmit: (event) => {
            event.preventDefault();
            if (compact) app.setState({ search: '' }, () => app.changeView('resources'));
        },
    },
        !compact && h('label', { className: 'neo-field neo-keyword' },
            h('span', null, 'Keyword'),
            h('input', { type: 'search', placeholder: 'Search services, locations, care types...', value: search,
                onChange: (event) => app.setState({ search: event.target.value }) })),
        select('city', 'Location', 'All locations', options.cities),
        select('resourceType', 'Support type', 'All types', options.types),
        select('stageFilter', 'Care stage', 'All stages', STAGES),
        compact
            ? h('button', { type: 'submit', className: 'neo-action neo-primary' }, h(Icon, { name: 'search', size: 16 }), 'Search services')
            : h('button', { type: 'button', className: 'neo-action', disabled: !active, onClick: clear }, 'Clear filters'));
}

function EditorialHome({ app }) {
    const features = [
        ['navigator', 'navigator', 'Care navigator', 'Explore resources by the stage identified by a clinician.'],
        ['knowledge', 'guides', 'Care guides', 'Browse topics about communication and daily care.'],
        ['circles', 'circles', 'Care circles', 'Share responsibilities and daily observations with family.'],
    ];
    const { resources } = app.state;
    return h('section', { className: 'edition-wrap editorial-home', 'aria-labelledby': 'editorial-home-title' },
        h('div', { className: 'editorial-lead' },
            h('p', { className: 'editorial-audience' }, 'For families and caregivers'),
            h('h1', { id: 'editorial-home-title' }, 'Find local', ' ', h('em', null, 'dementia care')),
            h('p', { className: 'editorial-intro' }, 'Find day care, home care and community support for someone you care for.'),
            h('button', { type: 'button', className: 'editorial-text-link', onClick: () => app.changeView('resources') },
                'Browse the directory', h(Icon, { name: 'arrow', size: 16 }))),
        h(FamilyPhoto, { className: 'editorial-feature', eager: true }),
        h('div', { className: 'editorial-daily' },
            h('h2', null, 'Help with daily care'),
            h('ul', null, features.map(([route, image, title, description]) =>
                h('li', { key: route }, h('button', { type: 'button', onClick: () => app.changeView(route) },
                    h('img', { src: photoUrl(image), alt: '', width: 69, height: 61 }),
                    h('span', { className: 'editorial-teaser-copy' }, h('strong', null, title), h('span', null, description)),
                    h('span', { className: 'editorial-teaser-arrow', 'aria-hidden': true }, h(Icon, { name: 'arrow', size: 13 }))))))),
        h('section', { className: 'neo-service-search', 'aria-labelledby': 'editorial-search-title' },
            h('div', { className: 'neo-service-heading' },
                h('h2', { id: 'editorial-search-title' }, 'Find a care service'),
                resources.length > 0 && resources.every(resource => resource.demo) &&
                    h('span', { className: 'neo-label' }, 'Sample listings')),
            h(EditorialFilters, { app, compact: true })));
}

function EditorialDirectory({ app }) {
    const { resources, search, city, resourceType, stageFilter, publicStatus } = app.state;
    const query = search.toLowerCase();
    const candidates = resources.filter(resource =>
        (!query || (resource.name + ' ' + resource.description + ' ' + resource.type + ' ' + resource.city).toLowerCase().includes(query)) &&
        (!resourceType || resource.type === resourceType) &&
        (!stageFilter || resource.stage === stageFilter || resource.stage === 'All stages'));
    const filtered = city ? candidates.filter(resource => resource.city === city) : candidates;
    return h('section', { className: 'edition-wrap editorial-directory', 'aria-labelledby': 'editorial-directory-title' },
        h('h1', { id: 'editorial-directory-title' }, 'Find support'),
        h('p', { className: 'editorial-directory-intro' }, 'Explore facilities, community services, and support options by need and location.'),
        h('div', { className: 'neo-service-search directory-search' },
            h(EditorialFilters, { app })),
        h('div', { className: 'directory-map-layout' },
        h('div', { className: 'directory-list' },
        h('div', { className: 'editorial-results-title' },
            h('h2', null, 'Available resources'),
            h('output', { className: 'neo-label', 'aria-live': 'polite' },
                publicStatus === 'ready' ? [filtered.length, ' ', filtered.length === 1 ? 'result' : 'results'] : publicStatus === 'error' ? 'Resources unavailable' : 'Loading resources')),
        publicStatus === 'error' && h('div', { className: 'neo-empty' },
            h('p', null, 'The directory could not load.'),
            h('button', { className: 'neo-action', onClick: () => app.refreshPublic() }, 'Try again')),
        publicStatus === 'ready' && filtered.length === 0 && h('div', { className: 'neo-empty' },
            h(Icon, { name: 'search', size: 24 }),
            h('h3', null, 'No matching resources'),
            h('p', null, 'Try changing the city, support type, or search terms.')),
        publicStatus === 'ready' && filtered.length > 0 && h('ul', { className: 'editorial-results' },
            filtered.map(resource => h('li', { key: resource.id },
                h('div', { className: 'editorial-result-copy' },
                    h('div', { className: 'editorial-result-type' }, resource.type, ' · ', resource.city, ' · ', resource.stage),
                    h('h3', null, resource.name),
                    h('p', null, resource.description)),
                h('div', { className: 'editorial-result-actions' },
                    h('span', { className: 'neo-label', 'data-status': resource.demo ? 'sample' : resource.verified ? 'verified' : 'pending' },
                        resource.demo ? 'Sample listing' : resource.verified ? 'Verified' : 'Pending verification'),
                    h('button', { type: 'button', className: 'neo-action', onClick: () => app.setState({ resourceDetail: resource }) },
                        'View details', h(Icon, { name: 'arrow', size: 15 })))))),
        h('p', { className: 'editorial-disclaimer' }, 'Fictional and unverified listings are not real referrals. Verify current information independently.')),
        h(DirectoryMap, { resources: candidates, city, onSelect: value => app.setState({ city: value }) })));
}

function EditorialFooter({ app }) {
    return h('footer', { className: 'editorial-footer' },
        h('div', { className: 'edition-wrap edition-footer-row' },
            h('span', null, 'CareBridge', ' · ', 'Academic prototype'),
            h('div', { className: 'edition-footer-actions' },
                h('button', { type: 'button', className: 'edition-footer-action', onClick: () => app.changeView('knowledge') }, 'Help'),
                h('button', { type: 'button', className: 'edition-footer-action theme-toggle', 'aria-pressed': document.documentElement.dataset.theme === 'dark',
                    onClick: () => window.carebridgeTheme.toggle() }, h('span', { className: 'neo-theme-indicator', 'aria-hidden': true }), 'Dark mode'))));
}
