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

// Web Mercator, as used by OpenStreetMap's 256-pixel map images ("tiles").
const MAP_TILE = 256;
const mapX = (longitude, zoom) => (longitude + 180) / 360 * MAP_TILE * 2 ** zoom;
const mapY = (latitude, zoom) => {
    const sin = Math.sin(latitude * Math.PI / 180);
    return (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * MAP_TILE * 2 ** zoom;
};
const MAX_EXTRA_ZOOM = 3;

class DirectoryMap extends React.Component {
    constructor(props) {
        super(props);
        this.state = { streetMap: false, width: 0, height: 0, extraZoom: 0 };
        // The street map is drawn here from map images rather than embedded as another
        // site's page, so it always fills the box (an embedded page kept its first size)
        // and every service gets its own pin. The box's size decides which images to load.
        this.watchPlot = (el) => {
            if (this.resizeWatch) this.resizeWatch.disconnect();
            if (!el || typeof ResizeObserver === 'undefined') return;
            this.resizeWatch = new ResizeObserver(([entry]) => {
                const width = Math.round(entry.contentRect.width), height = Math.round(entry.contentRect.height);
                if (width !== this.state.width || height !== this.state.height) this.setState({ width, height });
            });
            this.resizeWatch.observe(el);
        };
    }

    componentWillUnmount() { if (this.resizeWatch) this.resizeWatch.disconnect(); }

    // Which map images to draw, and where a latitude/longitude lands in the box.
    streetView(bounds, focus) {
        const { width, height, extraZoom } = this.state;
        if (!width || !height) return null;
        let fit = 8;
        for (let zoom = 15; zoom >= 8; zoom--) {
            if (mapX(bounds.east, zoom) - mapX(bounds.west, zoom) <= width && mapY(bounds.south, zoom) - mapY(bounds.north, zoom) <= height) { fit = zoom; break; }
        }
        const zoom = fit + extraZoom;
        // Zoomed in, the map centres on the chosen city; otherwise on all the services.
        const centreX = extraZoom && focus ? mapX(focus[1], zoom) : (mapX(bounds.west, zoom) + mapX(bounds.east, zoom)) / 2;
        const centreY = extraZoom && focus ? mapY(focus[0], zoom) : (mapY(bounds.north, zoom) + mapY(bounds.south, zoom)) / 2;
        const left = centreX - width / 2, top = centreY - height / 2, count = 2 ** zoom, tiles = [];
        for (let ty = Math.floor(top / MAP_TILE); ty <= Math.floor((top + height - 1) / MAP_TILE); ty++) {
            if (ty < 0 || ty >= count) continue;
            for (let tx = Math.floor(left / MAP_TILE); tx <= Math.floor((left + width - 1) / MAP_TILE); tx++) {
                tiles.push({ key: zoom + '/' + tx + '/' + ty, src: 'https://tile.openstreetmap.org/' + zoom + '/' + ((tx % count) + count) % count + '/' + ty + '.png',
                    left: tx * MAP_TILE - left, top: ty * MAP_TILE - top });
            }
        }
        return { tiles, place: (latitude, longitude) => ({ left: (mapX(longitude, zoom) - left) + 'px', top: (mapY(latitude, zoom) - top) + 'px' }) };
    }

    render() {
        const { resources, city, onSelect, onOpen } = this.props;
        const { streetMap, extraZoom } = this.state;
        const located = resources.filter(listingOnMap);
        const pad = 0.015;
        const bounds = located.reduce((b, r) => ({
            south: Math.min(b.south, r.latitude - pad), north: Math.max(b.north, r.latitude + pad),
            west: Math.min(b.west, r.longitude - pad), east: Math.max(b.east, r.longitude + pad),
        }), directoryBounds);
        const { south, west, north, east } = bounds;
        const overviewPlace = (latitude, longitude) => ({ left: (longitude - west) / (east - west) * 100 + '%', top: (north - latitude) / (north - south) * 100 + '%' });
        // Other cities show only their listings' dots; the Location filter still lists them.
        const active = directoryCentres.find(([name]) => name === city);
        const street = streetMap ? this.streetView(bounds, active && active.slice(1)) : null;
        const place = street ? street.place : overviewPlace;
        // A city centre gets a numbered pin only when it has listings (or is the chosen location).
        const markers = directoryCentres.map(([name, latitude, longitude]) => ({
            name, latitude, longitude, count: resources.filter(resource => resource.city === name).length,
        })).filter(marker => marker.count > 0 || marker.name === city);
        const zoomButton = (label, icon, step, disabled) => h('button', { type: 'button', 'aria-label': label, title: label, disabled,
            onClick: () => this.setState({ extraZoom: Math.min(MAX_EXTRA_ZOOM, Math.max(0, extraZoom + step)) }) }, icon);
        return h('section', { className: 'area-map', 'aria-labelledby': 'area-map-title' },
            h('div', { className: 'map-title' },
                h('h2', { id: 'area-map-title' }, 'Klang Valley area map'),
                h('button', { type: 'button', className: 'map-link', 'aria-pressed': streetMap,
                    onClick: () => this.setState({ streetMap: !streetMap, extraZoom: 0 }) }, streetMap ? 'Area overview' : 'Street map')),
            h('div', { className: 'map-plot' + (streetMap ? ' is-street' : ''), ref: this.watchPlot },
                street && h('div', { className: 'map-tiles', 'aria-hidden': true }, street.tiles.map(t =>
                    h('img', { key: t.key, src: t.src, alt: '', width: MAP_TILE, height: MAP_TILE, draggable: false, style: { left: t.left + 'px', top: t.top + 'px' } }))),
                !streetMap && h('span', { className: 'map-north', 'aria-hidden': true }, 'N ↑'),
                (!streetMap || street) && located.map(r => h('button', {
                    key: 'listing-' + r.id, type: 'button', className: 'map-dot' + (city && r.city !== city ? ' is-other-city' : ''),
                    style: place(r.latitude, r.longitude), title: cleanDisplayLabel(r.name),
                    'aria-label': cleanDisplayLabel(r.name) + ', ' + r.city + '. ' + window.carebridgeTranslate('View details'),
                    onClick: () => onOpen && onOpen(r),
                }, h('span', { 'aria-hidden': true }))),
                (!streetMap || street) && markers.map(({ name, latitude, longitude, count }) => h('button', {
                    key: name, type: 'button', className: 'map-pin',
                    style: place(latitude, longitude),
                    'aria-pressed': city === name, onClick: () => onSelect(city === name ? '' : name),
                }, h('span', { className: 'map-count' }, count), h('span', { className: 'map-pin-label' }, name))),
                streetMap && h('div', { className: 'map-zoom' },
                    zoomButton('Zoom in', '+', 1, extraZoom >= MAX_EXTRA_ZOOM),
                    zoomButton('Zoom out', '\u2212', -1, extraZoom <= 0)),
                streetMap && h('a', { className: 'map-attribution', href: 'https://www.openstreetmap.org/copyright', rel: 'noopener noreferrer', target: '_blank' }, '\u00A9 OpenStreetMap')),
            h('p', { className: 'map-caption' }, located.length ? 'Numbered markers show city centres. Dots show where each service is.' : 'Markers indicate city centres.',
                ' ', 'City centres:', ' ', h('a', { href: 'https://www.geonames.org/', rel: 'noopener noreferrer', target: '_blank' }, 'GeoNames'), '.',
                located.length || streetMap ? [' ', streetMap ? 'Map and service locations:' : 'Service locations:', ' ', h('a', { key: 'osm', href: 'https://www.openstreetmap.org/copyright', rel: 'noopener noreferrer', target: '_blank' }, '\u00A9 OpenStreetMap contributors'), '.'] : null));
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
