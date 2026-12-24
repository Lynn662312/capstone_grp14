"use strict";

// City centres from GeoNames. A listing an administrator placed on the map also gets a dot of its own.
const directoryCentres = [
    ['Kuala Lumpur', 3.1412, 101.68653],
    ['Petaling Jaya', 3.10726, 101.60671],
    ['Shah Alam', 3.08507, 101.53281],
    ['Subang Jaya', 3.04384, 101.58062],
];
const directoryBounds = { south: 3.01, west: 101.48, north: 3.18, east: 101.74 };
// Dots are drawn for listings in the Klang Valley and the rest of Selangor; the map widens to fit them.
const directoryRegion = { south: 2.55, west: 100.75, north: 3.9, east: 102.0 };
const listingOnMap = (r) => Number.isFinite(r.latitude) && Number.isFinite(r.longitude)
    && r.latitude >= directoryRegion.south && r.latitude <= directoryRegion.north && r.longitude >= directoryRegion.west && r.longitude <= directoryRegion.east;

class DirectoryMap extends React.Component {
    constructor(props) {
        super(props);
        this.state = { streetMap: false };
    }

    render() {
        const { resources, city, onSelect, onOpen } = this.props;
        const { streetMap } = this.state;
        const located = resources.filter(listingOnMap);
        const pad = 0.015;
        const { south, west, north, east } = located.reduce((b, r) => ({
            south: Math.min(b.south, r.latitude - pad), north: Math.max(b.north, r.latitude + pad),
            west: Math.min(b.west, r.longitude - pad), east: Math.max(b.east, r.longitude + pad),
        }), directoryBounds);
        const place = (latitude, longitude) => ({ left: (longitude - west) / (east - west) * 100 + '%', top: (north - latitude) / (north - south) * 100 + '%' });
        // Other cities show only their listings' dots; the Location filter still lists them.
        const active = directoryCentres.find(([name]) => name === city);
        // A city centre gets a numbered pin only when it has listings (or is the chosen location).
        const markers = directoryCentres.map(([name, latitude, longitude]) => ({
            name, latitude, longitude, count: resources.filter(resource => resource.city === name).length,
        })).filter(marker => marker.count > 0 || marker.name === city);
        const mapURL = new URL('https://www.openstreetmap.org/export/embed.html');
        mapURL.searchParams.set('bbox', [west, south, east, north].join(','));
        mapURL.searchParams.set('layer', 'mapnik');
        if (active) mapURL.searchParams.set('marker', active.slice(1).join(','));
        return h('section', { className: 'area-map', 'aria-labelledby': 'area-map-title' },
            h('div', { className: 'map-title' },
                h('h2', { id: 'area-map-title' }, 'Klang Valley area map'),
                h('button', { type: 'button', className: 'map-link', 'aria-pressed': streetMap,
                    onClick: () => this.setState({ streetMap: !streetMap }) }, streetMap ? 'Area overview' : 'Street map')),
            h('div', { className: 'map-plot' },
                streetMap
                    ? h('iframe', { title: 'OpenStreetMap street map of Klang Valley', src: mapURL.href, loading: 'lazy', referrerPolicy: 'no-referrer' })
                    : h('div', { className: 'map-overview' },
                        h('span', { className: 'map-north', 'aria-hidden': true }, 'N ↑'),
                        located.map(r => h('button', {
                            key: 'listing-' + r.id, type: 'button', className: 'map-dot' + (city && r.city !== city ? ' is-other-city' : ''),
                            style: place(r.latitude, r.longitude), title: cleanDisplayLabel(r.name),
                            'aria-label': cleanDisplayLabel(r.name) + ', ' + r.city + '. ' + window.carebridgeTranslate('View details'),
                            onClick: () => onOpen && onOpen(r),
                        }, h('span', { 'aria-hidden': true }))),
                        markers.map(({ name, latitude, longitude, count }) => h('button', {
                            key: name, type: 'button', className: 'map-pin',
                            style: place(latitude, longitude),
                            'aria-pressed': city === name, onClick: () => onSelect(city === name ? '' : name),
                        }, h('span', { className: 'map-count' }, count), h('span', { className: 'map-pin-label' }, name))))),
            streetMap && h('div', { className: 'map-city-list' }, markers.map(({ name, count }) =>
                h('button', { key: name, type: 'button', 'aria-pressed': city === name, onClick: () => onSelect(city === name ? '' : name) }, name, ' · ', count))),
            h('p', { className: 'map-caption' }, located.length ? 'Numbered markers show city centres. Dots show where each service is.' : 'Markers indicate city centres.',
                ' ', 'City centres:', ' ', h('a', { href: 'https://www.geonames.org/', rel: 'noopener noreferrer', target: '_blank' }, 'GeoNames'), '.',
                located.length ? [' ', 'Service locations:', ' ', h('a', { key: 'osm', href: 'https://www.openstreetmap.org/copyright', rel: 'noopener noreferrer', target: '_blank' }, '\u00A9 OpenStreetMap contributors'), '.'] : null));
    }

}

function calendarDate(date) {
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part, i) => String(part).padStart(i === 0 ? 4 : 2, '0')).join('-');
}

class CareSchedule extends React.Component {
    constructor(props) {
        super(props);
        this.state = { month: new Date(), day: '', saving: false };
    }

    render() {
        const { app } = this.props;
        const { month, day, saving } = this.state;
        const circle = app.activeCircle();
        const locale = { en: 'en-MY', ms: 'ms-MY', zh: 'zh-MY' }[app.state.language] || 'en-MY';
        const year = month.getFullYear();
        const index = month.getMonth();
        const start = (new Date(year, index, 1).getDay() + 6) % 7;
        const days = new Date(year, index + 1, 0).getDate();
        const monthLabel = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long' }).format(month);
        const dayFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'full' });
        const weekdays = new Intl.DateTimeFormat(locale, { weekday: 'short' });
        const tasks = [...(circle?.tasks || [])].sort((a, b) => (a.due_date || '9999').localeCompare(b.due_date || '9999'));
        const tasksToShow = day ? tasks.filter(task => task.due_date === day) : tasks;
        const move = offset => {
            this.setState({ month: new Date(year, index + offset, 1), day: '' });
        };
        const selectDay = key => {
            this.setState({ day: key });
            app.setState({ taskDate: key });
        };
        return h('div', { className: 'page care-workspace schedule-page' },
            h(Heading, { title: 'Care schedule', subtitle: 'Plan and track tasks for your care circle.' }),
            !app.state.user ? app.renderLock('Sign in to view your care schedule') :
                h('div', null, app.renderCirclePicker(),
                    !circle ? h(Empty, { icon: 'users', title: 'No care circle selected', detail: 'Create one from Care Circles to schedule tasks.' }) :
                        h('div', { className: 'schedule-layout' },
                            h('section', { className: 'panel schedule-calendar', 'aria-label': 'Task calendar' },
                                h('div', { className: 'schedule-toolbar' },
                                    h('h2', { 'aria-live': 'polite' }, monthLabel),
                                    h('div', { className: 'schedule-navigation' },
                                        h('button', { type: 'button', className: 'neo-action', 'aria-label': 'Previous month', onClick: () => move(-1) }, '‹'),
                                        h('button', { type: 'button', className: 'neo-action', onClick: () => this.setState({ month: new Date(), day: '' }) }, 'Today'),
                                        h('button', { type: 'button', className: 'neo-action', 'aria-label': 'Next month', onClick: () => move(1) }, '›'))),
                                h('div', { className: 'calendar-grid' },
                                    Array.from({ length: 7 }, (_, i) => h('span', { key: 'weekday-' + i, className: 'calendar-weekday' }, weekdays.format(new Date(2026, 0, 5 + i)))),
                                    Array.from({ length: start }, (_, i) => h('span', { key: 'pad-' + i, 'aria-hidden': true })),
                                    Array.from({ length: days }, (_, i) => {
                                        const date = new Date(year, index, i + 1);
                                        const key = calendarDate(date);
                                        const count = tasks.filter(task => task.due_date === key).length;
                                        return h('button', { key, type: 'button', className: 'calendar-day', 'aria-label': dayFormat.format(date),
                                            'aria-current': key === calendarDate(new Date()) ? 'date' : undefined,
                                            'aria-pressed': key === day, onClick: () => selectDay(key) },
                                            i + 1, count > 0 && h('span', { className: 'calendar-count' }, count));
                                    }))),
                            h('section', { className: 'panel schedule-agenda', 'aria-label': 'Care tasks' },
                                h('div', { className: 'schedule-toolbar' },
                                    h('h2', null, day ? dayFormat.format(new Date(day + 'T12:00')) : 'Care tasks'),
                                    day && h('button', { type: 'button', className: 'map-link', onClick: () => this.setState({ day: '' }) }, 'All dates')),
                                tasksToShow.length ? h('ul', { className: 'schedule-tasks' }, tasksToShow.map(task =>
                                    h('li', { key: task.id },
                                        h('label', null, h('input', { type: 'checkbox', checked: task.done, onChange: () => app.toggleTask(task) }),
                                            h('span', null, task.title, h('small', null, task.due_date || 'No date')))))) :
                                    h('p', { className: 'schedule-empty' }, 'No tasks for this view.'),
                                h('form', { className: 'schedule-form', onSubmit: async event => {
                                    event.preventDefault();
                                    if (saving || !app.state.taskName.trim()) return;
                                    this.setState({ saving: true });
                                    const due = app.state.taskDate;
                                    try {
                                        if (await app.addTask() && due) {
                                            this.setState({ month: new Date(due + 'T12:00'), day: due });
                                            app.setState({ taskDate: due });
                                        }
                                    } finally { this.setState({ saving: false }); }
                                } },
                                    h(Field, { label: 'Task name' }, h('input', { required: true, maxLength: 150,
                                        value: app.state.taskName, onChange: e => app.setState({ taskName: e.target.value }) })),
                                    h(Field, { label: 'Due date' }, h('input', { type: 'date', value: app.state.taskDate, onChange: e => app.setState({ taskDate: e.target.value }) })),
                                    h('button', { className: 'neo-action neo-primary', type: 'submit', disabled: saving }, 'Add task'))))));
    }
}
