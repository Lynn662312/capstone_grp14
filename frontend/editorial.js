"use strict";

const CAREBRIDGE_LOGO_PATHS = {
    chamber: "M170.0 62.2C175.8 61.7 183.2 63.6 188.6 66.6C194.1 69.5 199.1 74.6 202.5 79.8C206.0 85.0 208.3 91.6 209.3 97.8C210.4 104.0 210.0 110.9 208.8 117.1C207.6 123.3 204.9 129.4 202.1 135.3C199.4 141.1 196.1 146.7 192.5 152.1C189.0 157.5 185.1 162.6 181.1 167.7C177.1 172.8 172.8 177.7 168.5 182.5C164.3 187.4 159.8 192.0 155.6 196.9C151.4 201.8 147.7 207.3 143.3 212.0C139.0 216.6 134.7 223.1 129.2 224.7C123.7 226.2 116.4 223.4 110.6 221.2C104.7 219.0 99.1 215.1 93.8 211.4C88.5 207.8 83.5 203.6 78.7 199.3C74.0 194.9 69.4 190.3 65.4 185.2C61.5 180.1 58.0 174.6 55.1 168.8C52.3 163.0 49.9 156.9 48.4 150.6C47.0 144.4 46.3 137.8 46.3 131.4C46.3 125.0 47.0 118.4 48.5 112.2C50.0 106.0 52.3 99.8 55.3 94.1C58.2 88.4 62.8 80.5 66.1 78.1C69.4 75.6 74.0 76.2 75.1 79.6C76.1 83.1 71.9 92.5 72.6 98.7C73.3 104.9 75.8 111.6 79.3 116.7C82.7 121.9 90.3 124.6 93.5 129.7C96.7 134.8 98.3 141.3 98.4 147.4C98.6 153.5 94.8 160.0 94.5 166.4C94.2 172.7 94.2 179.9 96.7 185.5C99.2 191.0 104.1 196.9 109.3 199.8C114.5 202.6 122.0 203.7 127.9 202.6C133.9 201.6 139.7 197.1 144.8 193.3C149.9 189.6 154.4 184.7 158.7 179.9C163.1 175.1 167.0 169.9 170.8 164.7C174.5 159.4 178.2 154.0 181.1 148.3C183.9 142.5 186.6 136.4 188.0 130.2C189.5 124.0 190.6 117.2 189.8 111.0C189.0 104.8 186.5 98.4 183.2 93.0C180.0 87.5 175.3 82.5 170.4 78.6C165.4 74.7 153.7 72.1 153.6 69.4C153.5 66.7 164.1 62.7 170.0 62.2Z",
    heart: "M172.2 51.3C167.0 51.3 161.7 52.4 156.7 54.1C151.8 55.7 147.0 58.2 142.8 61.2C138.5 64.2 132.3 68.5 131.3 71.9C130.3 75.3 133.1 80.0 136.6 81.6C140.1 83.3 147.3 80.8 152.3 81.9C157.3 83.0 162.5 85.2 166.6 88.3C170.7 91.3 174.3 95.7 176.8 100.1C179.4 104.6 181.2 109.8 181.9 114.9C182.6 120.0 182.0 125.5 180.9 130.6C179.8 135.6 177.8 140.6 175.5 145.3C173.2 150.0 170.2 154.4 167.1 158.7C164.1 162.9 160.6 167.0 157.1 170.8C153.5 174.6 149.8 178.5 145.6 181.6C141.4 184.7 136.9 188.1 132.0 189.4C127.2 190.7 121.1 191.0 116.5 189.4C112.0 187.9 106.9 184.0 104.7 179.8C102.5 175.6 103.0 169.5 103.3 164.3C103.6 159.2 105.0 153.8 106.7 149.0C108.4 144.1 109.8 137.9 113.5 135.1C117.2 132.3 124.0 133.9 128.9 132.3C133.9 130.8 138.9 128.6 143.2 125.7C147.5 122.9 152.2 119.4 154.8 115.2C157.4 111.0 160.5 104.1 159.0 100.6C157.6 97.0 150.7 94.2 146.0 94.0C141.4 93.7 135.7 96.5 131.2 99.0C126.8 101.6 123.0 105.5 119.3 109.3C115.7 113.0 113.4 119.8 109.5 121.5C105.5 123.3 99.5 122.1 95.8 119.6C92.1 117.1 89.0 111.4 87.3 106.6C85.6 101.9 85.2 96.1 85.7 91.1C86.2 86.0 89.4 81.2 90.5 76.2C91.5 71.1 93.7 64.2 91.8 60.7C90.0 57.2 83.6 54.5 79.5 55.2C75.4 55.8 70.9 61.2 67.0 64.6C63.1 68.1 59.5 72.0 56.3 76.2C53.0 80.3 50.0 84.7 47.6 89.3C45.1 93.9 43.0 98.8 41.4 103.7C39.7 108.7 38.6 113.9 37.9 119.1C37.1 124.3 36.9 129.6 37.0 134.8C37.2 140.0 37.7 145.3 38.8 150.4C39.8 155.6 41.4 160.6 43.4 165.5C45.3 170.4 47.7 175.1 50.4 179.6C53.1 184.1 56.1 188.4 59.4 192.5C62.7 196.5 66.4 200.3 70.2 203.9C74.0 207.6 78.1 211.0 82.2 214.2C86.3 217.5 90.5 220.6 94.8 223.6C99.2 226.6 103.6 229.5 108.1 232.1C112.7 234.7 117.3 238.5 122.1 239.2C127.0 239.8 132.7 238.4 136.9 235.9C141.2 233.4 144.0 228.1 147.5 224.2C150.9 220.2 154.3 216.3 157.7 212.2C161.1 208.2 164.3 204.0 167.6 200.0C170.9 195.9 174.3 191.8 177.5 187.7C180.8 183.6 184.0 179.4 187.1 175.2C190.1 170.9 193.2 166.6 196.0 162.2C198.8 157.8 201.5 153.2 204.0 148.6C206.6 144.1 209.4 139.5 211.5 134.8C213.7 130.0 215.8 125.1 217.1 120.0C218.3 115.0 219.0 109.6 218.9 104.4C218.9 99.2 218.2 93.9 216.9 88.8C215.6 83.8 213.6 78.7 211.0 74.3C208.3 69.8 205.0 65.4 201.1 62.1C197.2 58.7 192.4 55.9 187.6 54.1C182.8 52.3 177.3 51.3 172.2 51.3Z M170.0 62.2C175.6 61.9 182.0 63.3 187.1 65.8C192.2 68.2 197.1 72.4 200.6 76.9C204.1 81.3 206.7 87.1 208.2 92.7C209.7 98.2 210.2 104.4 209.7 110.2C209.3 116.0 207.7 121.8 205.7 127.3C203.8 132.8 200.8 138.0 197.9 143.1C195.1 148.3 191.9 153.3 188.5 158.1C185.1 162.9 181.3 167.4 177.6 171.9C173.8 176.5 169.9 180.9 166.0 185.3C162.2 189.7 158.0 193.9 154.2 198.4C150.4 202.9 147.1 207.9 143.2 212.2C139.3 216.5 135.6 222.5 130.6 224.2C125.7 226.0 119.0 224.2 113.5 222.5C108.1 220.9 102.9 217.4 98.0 214.3C93.0 211.1 88.4 207.5 83.8 203.7C79.3 199.9 74.9 196.0 70.9 191.6C67.0 187.3 63.3 182.6 60.1 177.7C57.0 172.8 54.2 167.5 52.1 162.0C49.9 156.6 48.3 150.8 47.3 145.1C46.4 139.3 46.1 133.3 46.3 127.5C46.6 121.6 47.5 115.7 49.0 110.0C50.5 104.4 52.8 98.8 55.5 93.7C58.2 88.5 61.9 81.9 65.3 79.0C68.7 76.1 74.8 73.9 76.0 76.3C77.1 78.7 72.5 87.8 72.5 93.5C72.4 99.3 73.5 105.5 75.8 110.7C78.2 115.9 82.7 120.2 86.5 124.6C90.2 129.0 96.6 132.0 98.3 137.0C100.1 141.9 97.6 148.6 96.9 154.4C96.3 160.2 94.1 166.1 94.3 171.8C94.5 177.5 95.5 183.9 98.3 188.8C101.1 193.6 106.0 198.4 111.0 200.7C115.9 203.1 122.7 203.7 128.1 202.6C133.5 201.6 138.8 197.7 143.6 194.4C148.3 191.0 152.4 186.6 156.5 182.3C160.5 178.1 164.2 173.5 167.8 168.8C171.3 164.1 174.8 159.3 177.7 154.2C180.6 149.1 183.4 143.8 185.4 138.3C187.5 132.9 189.3 127.0 189.8 121.3C190.3 115.5 189.9 109.3 188.3 103.8C186.7 98.3 183.6 92.9 180.1 88.3C176.5 83.7 171.5 79.9 167.1 76.5C162.7 73.0 153.1 69.9 153.6 67.5C154.0 65.2 164.4 62.5 170.0 62.2Z M144.9 103.0C146.0 103.0 147.4 103.3 148.1 104.0C148.7 104.7 148.8 106.2 148.7 107.2C148.5 108.2 147.7 109.3 147.1 110.2C146.4 111.2 145.8 112.1 145.0 113.0C144.2 113.8 143.3 114.5 142.4 115.3C141.5 116.0 140.6 116.6 139.6 117.3C138.7 118.0 137.8 118.6 136.8 119.3C135.9 119.9 134.9 120.5 133.9 121.1C132.9 121.7 131.9 122.2 130.9 122.7C129.8 123.2 128.8 123.7 127.7 124.0C126.6 124.3 125.4 124.5 124.3 124.6C123.2 124.7 121.5 125.0 120.9 124.5C120.3 124.0 120.5 122.5 120.8 121.5C121.1 120.6 122.2 119.7 122.9 118.8C123.7 117.9 124.5 117.2 125.3 116.3C126.1 115.5 126.9 114.7 127.7 113.8C128.5 113.0 129.2 112.1 130.1 111.4C130.9 110.6 131.7 109.8 132.7 109.1C133.6 108.4 134.5 107.8 135.5 107.2C136.5 106.6 137.5 106.1 138.6 105.6C139.6 105.0 140.6 104.5 141.7 104.1C142.7 103.7 143.9 103.0 144.9 103.0Z",
    leftHead: "M112.4 18.8C110.6 19.0 108.8 19.6 107.2 20.4C105.6 21.2 104.1 22.4 102.8 23.6C101.6 24.9 100.5 26.5 99.6 28.1C98.7 29.6 98.2 31.4 97.5 33.1C96.8 34.8 96.0 36.4 95.5 38.2C94.9 39.9 94.5 41.7 94.4 43.5C94.3 45.3 94.3 47.2 94.6 49.0C95.0 50.8 95.5 52.6 96.5 54.1C97.4 55.6 98.8 57.0 100.2 58.1C101.7 59.2 103.3 60.1 105.0 60.8C106.7 61.4 108.5 61.7 110.3 61.9C112.1 62.1 114.1 62.4 115.8 62.1C117.6 61.8 119.3 61.1 120.9 60.1C122.4 59.2 123.5 57.6 124.9 56.4C126.3 55.2 127.9 54.2 129.1 52.9C130.3 51.6 131.4 50.0 132.2 48.4C133.1 46.9 133.8 45.1 134.2 43.3C134.6 41.6 134.8 39.7 134.7 37.9C134.6 36.1 134.3 34.2 133.8 32.5C133.2 30.8 132.4 29.1 131.4 27.6C130.4 26.1 129.1 24.7 127.7 23.5C126.4 22.4 124.8 21.3 123.1 20.6C121.5 19.9 119.7 19.4 117.9 19.1C116.1 18.8 114.2 18.6 112.4 18.8Z M117.7 28.4C118.9 28.4 120.3 28.6 121.4 29.0C122.6 29.5 123.7 30.2 124.7 31.0C125.6 31.9 126.4 32.9 127.0 34.1C127.6 35.2 128.0 36.4 128.2 37.7C128.4 38.9 128.5 40.3 128.3 41.5C128.1 42.7 127.6 44.0 126.9 45.1C126.3 46.2 125.4 47.2 124.5 48.0C123.5 48.8 122.3 49.4 121.1 49.8C119.9 50.2 118.6 50.5 117.4 50.5C116.1 50.4 114.8 50.1 113.6 49.7C112.5 49.2 111.3 48.5 110.3 47.7C109.4 46.9 108.5 45.8 107.9 44.7C107.3 43.7 106.8 42.4 106.5 41.2C106.3 40.0 106.0 38.5 106.3 37.4C106.5 36.2 107.4 35.1 108.2 34.1C109.0 33.1 109.9 32.3 110.9 31.4C111.8 30.6 112.7 29.6 113.9 29.1C115.0 28.6 116.4 28.4 117.7 28.4Z",
    rightHead: "M138.9 16.1C137.2 16.2 135.4 16.7 133.9 17.4C132.4 18.2 130.2 19.2 129.9 20.4C129.7 21.7 131.1 23.6 132.2 24.8C133.3 26.0 135.3 26.5 136.3 27.8C137.4 29.1 138.0 30.8 138.4 32.4C138.9 34.1 139.0 35.8 139.0 37.5C139.0 39.2 138.8 41.0 138.4 42.6C138.0 44.3 137.3 45.9 136.6 47.5C135.9 49.0 134.6 50.4 134.0 51.9C133.5 53.4 132.4 55.5 133.1 56.5C133.7 57.4 136.3 57.6 138.0 57.6C139.6 57.6 141.4 57.1 142.9 56.5C144.5 55.9 145.9 54.8 147.4 53.9C148.8 53.0 150.3 52.1 151.7 51.1C153.0 50.0 154.5 49.0 155.6 47.7C156.7 46.5 157.6 44.9 158.4 43.4C159.1 41.9 159.8 40.3 160.2 38.6C160.6 37.0 160.9 35.2 160.8 33.6C160.7 31.9 160.2 30.2 159.5 28.6C158.9 27.0 158.0 25.5 157.0 24.1C156.0 22.7 154.8 21.4 153.4 20.4C152.1 19.4 150.5 18.6 148.9 18.0C147.4 17.4 145.7 16.9 144.0 16.6C142.3 16.3 140.6 15.9 138.9 16.1Z",
};

function cleanDisplayLabel(text) {
    if (typeof text !== 'string') return text;
    return text
        .replace(/\s*\(Demo\)\s*/gi, '')
        .replace(/^Demo\s+Caregiver$/i, 'Sarah Lim')
        .replace(/^Demo\s+Administrator$/i, 'CareBridge Admin')
        .replace(/^Sample\s+/i, '');
}

let _carebridgeLogoSeq = 0;

class BrandLogo extends React.Component {
    constructor(props) {
        super(props);
        _carebridgeLogoSeq += 1;
        this.uid = 'cbl-' + _carebridgeLogoSeq;
    }
    render() {
        const size = this.props.size || 32;
        const hero = this.props.variant === 'hero';
        const id = this.uid;
        return React.createElement('svg', {
            className: 'cb-logo ' + (hero ? 'cb-logo-hero ' : '') + (this.props.className || ''),
            width: size,
            height: size,
            viewBox: '0 0 256 256',
            fill: 'none',
            'aria-hidden': 'true',
        },
            React.createElement('defs', null,
                React.createElement('linearGradient', { id: id + '-heart', gradientUnits: 'userSpaceOnUse', x1: '36', y1: '28', x2: '218', y2: '236' },
                    React.createElement('stop', { offset: '0%', stopColor: hero ? '#ffffff' : 'var(--cb-logo-heart-start, #1b6f5d)' }),
                    React.createElement('stop', { offset: '54%', stopColor: hero ? '#d9faee' : 'var(--cb-logo-heart-mid, #2f967d)' }),
                    React.createElement('stop', { offset: '100%', stopColor: hero ? '#9ce6cd' : 'var(--cb-logo-heart-end, #58c4a7)' })),
                React.createElement('linearGradient', { id: id + '-head', gradientUnits: 'userSpaceOnUse', x1: '88', y1: '16', x2: '142', y2: '66' },
                    React.createElement('stop', { offset: '0%', stopColor: hero ? '#ffffff' : 'var(--cb-logo-head-start, #186252)' }),
                    React.createElement('stop', { offset: '100%', stopColor: hero ? '#d6f8eb' : 'var(--cb-logo-head-end, #349c83)' })),
                React.createElement('linearGradient', { id: id + '-comp', gradientUnits: 'userSpaceOnUse', x1: '126', y1: '14', x2: '168', y2: '62' },
                    React.createElement('stop', { offset: '0%', stopColor: hero ? '#ffd3bc' : 'var(--cb-logo-comp-start, #f29673)' }),
                    React.createElement('stop', { offset: '100%', stopColor: hero ? '#f49573' : 'var(--cb-logo-comp-end, #d66445)' })),
                React.createElement('linearGradient', { id: id + '-chamber', gradientUnits: 'userSpaceOnUse', x1: '56', y1: '64', x2: '202', y2: '224' },
                    React.createElement('stop', { offset: '0%', stopColor: hero ? '#ffffff' : '#4ab89b', stopOpacity: hero ? '0.16' : '0.15' }),
                    React.createElement('stop', { offset: '100%', stopColor: hero ? '#ffd3bc' : '#ee8b68', stopOpacity: hero ? '0.14' : '0.11' }))),
            React.createElement('path', { d: CAREBRIDGE_LOGO_PATHS.chamber, fill: 'url(#' + id + '-chamber)' }),
            React.createElement('path', { d: CAREBRIDGE_LOGO_PATHS.heart, fill: 'url(#' + id + '-heart)', fillRule: 'evenodd' }),
            React.createElement('path', { d: CAREBRIDGE_LOGO_PATHS.leftHead, fill: 'url(#' + id + '-head)', fillRule: 'evenodd' }),
            React.createElement('path', { d: CAREBRIDGE_LOGO_PATHS.rightHead, fill: 'url(#' + id + '-comp)' }));
    }
}

function HeroEmblem({ size = 128 }) {
    return React.createElement(BrandLogo, { size, variant: 'hero', className: 'hero-emblem-svg' });
}

const editorialMainNav = [
    ['overview', 'Home'],
    ['resources', 'Find support'],
    ['navigator', 'Care navigator'],
    ['knowledge', 'Care guides'],
    ['chat', 'Chat'],
];

const editorialCareNav = [
    ['circles', 'Care circles'],
    ['schedule', 'Care schedule'],
    ['logs', 'Daily care logs'],
    ['agent', 'Care Agent'],
    ['profile', 'My profile'],
    ['privacy', 'Privacy & security'],
];

// Icons beside each page in the phone menu, so a page can be recognised at a glance.
const editorialNavIcons = {
    overview: 'home', resources: 'search', navigator: 'compass', knowledge: 'book', chat: 'chat',
    circles: 'users', schedule: 'calendar', logs: 'clipboard', agent: 'sparkles', profile: 'user',
    privacy: 'shield', admin: 'settings',
};

// Phones, and screens too short for two rows of header (a phone turned sideways), get a menu
// button and a side panel instead of the row of tabs. The same query is in mobile.css.
const MOBILE_NAV_QUERY = '(max-width: 760px), (max-height: 500px)';

function changeLanguage(app, value) {
    localStorage.setItem('carebridge_language', value);
    document.documentElement.lang = value === 'zh' ? 'zh-Hans' : value;
    app.setState({ language: value });
}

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

// The header row. When the logo, the tabs and the account controls do not fit on one line
// (a narrow window, a long name, or a language with longer words), the wordmark is dropped
// first and the logo stays; if that is still not enough, the tabs move to a row of their own.
class EditorialMast extends React.Component {
    constructor(props) {
        super(props);
        this.state = { layout: 'full' };
        this.fit = this.fit.bind(this);
    }
    componentDidMount() {
        if (typeof ResizeObserver !== 'undefined') {
            this.observer = new ResizeObserver(this.fit);
            this.observer.observe(this.node);
        } else window.addEventListener('resize', this.fit);
        this.fit();
    }
    componentDidUpdate() { this.fit(); }
    componentWillUnmount() {
        if (this.observer) this.observer.disconnect();
        else window.removeEventListener('resize', this.fit);
    }
    fit() {
        const mast = this.node;
        const brand = mast && mast.querySelector('.edition-brand');
        const nav = mast && mast.querySelector('.edition-nav');
        const account = mast && mast.querySelector('.edition-account');
        const menu = mast && mast.querySelector('.edition-menu-btn');
        if (!brand || !nav || !account) return;
        // Each part is measured at its natural width, which is the same in every layout, so the
        // header cannot flip back and forth. The wordmark is hidden in the compact layout, so its
        // width (with the gap before it) is remembered from when it last showed.
        // Widths are fractional (not rounded), so the wordmark's width plus the logo's adds up to
        // the brand's in both layouts.
        const word = brand.querySelector('.edition-brand-text');
        const wordShown = Boolean(word && word.getClientRects().length);
        if (wordShown) this.wordWidth = word.getBoundingClientRect().width + (parseFloat(getComputedStyle(brand).columnGap) || 0);
        const logo = brand.getBoundingClientRect().width - (wordShown ? this.wordWidth : 0);
        const gap = parseFloat(getComputedStyle(mast).columnGap) || 0;
        const room = mast.clientWidth;
        // A roomier layout comes back only with a pixel to spare, so a width right at the limit
        // cannot make the header switch back and forth.
        const order = { full: 0, compact: 1, stacked: 2 };
        const fits = (width, layout) => width <= room - (order[this.state.layout] > order[layout] ? 1 : 0);
        let layout;
        if (!nav.getClientRects().length && menu) {
            // Phone header: the tabs are in the side panel. Only the wordmark can give way, when a
            // long "Sign in" label (or a narrow phone) leaves no room for it.
            const rest = menu.getBoundingClientRect().width + account.scrollWidth + gap * 2;
            layout = fits(logo + (this.wordWidth || 0) + rest, 'full') ? 'full' : 'compact';
        } else {
            const navGap = parseFloat(getComputedStyle(nav).columnGap) || 0;
            const tabs = Array.from(nav.children).reduce((sum, tab) => sum + tab.getBoundingClientRect().width, 0) + navGap * (nav.children.length - 1);
            const rest = tabs + account.scrollWidth + gap * 2;
            layout = fits(logo + (this.wordWidth || 0) + rest, 'full') ? 'full' : fits(logo + rest, 'compact') ? 'compact' : 'stacked';
        }
        if (layout !== this.state.layout) this.setState({ layout });
    }
    render() {
        const { layout } = this.state;
        return h('div', { ref: node => { this.node = node; },
            className: 'edition-wrap edition-mast' + (layout === 'compact' ? ' is-compact' : layout === 'stacked' ? ' is-stacked' : '') }, this.props.children);
    }
}

function EditorialHeader({ app }) {
    const { user, view, language } = app.state;
    const careRoutes = user?.role === 'admin' ? [...editorialCareNav, ['admin', 'Admin console']] : editorialCareNav;
    const displayName = user ? cleanDisplayLabel(user.name) : '';
    return h('header', { className: 'editorial-header' },
        h(EditorialMast, null,
            // Shown on phones only. Labelled "Menu" as well as drawn, so it is recognised at once.
            h('button', { id: 'mobile-nav-toggle', type: 'button', className: 'edition-menu-btn', 'aria-haspopup': 'dialog',
                'aria-expanded': app.state.mobileNavOpen ? 'true' : 'false', 'aria-controls': 'mobile-nav',
                onClick: () => app.setState({ mobileNavOpen: true }) },
                h(Icon, { name: 'menu', size: 20 }), h('span', null, 'Menu')),
            h('button', { className: 'edition-brand', type: 'button', onClick: () => app.changeView('overview'), 'aria-label': 'CareBridge home' },
                h('span', { className: 'edition-brand-badge' }, h(BrandLogo, { size: 30 })),
                h('span', { className: 'edition-brand-text' }, 'CareBridge')),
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
                h('button', {
                    type: 'button',
                    className: 'edition-theme-btn',
                    title: 'Toggle dark mode',
                    'aria-label': 'Toggle dark mode',
                    onClick: () => window.carebridgeTheme.toggle(),
                }, h(Icon, { name: 'moon', size: 16 })),
                h('label', { className: 'edition-language' },
                    h('select', {
                        'aria-label': 'Language / Bahasa / 语言',
                        value: language,
                        onChange: (event) => changeLanguage(app, event.target.value),
                    }, h('option', { value: 'en' }, 'English'), h('option', { value: 'ms' }, 'Bahasa Melayu'), h('option', { value: 'zh' }, '中文'))),
                user ? h('div', { className: 'edition-user' },
                    h('button', { type: 'button', className: 'edition-user-link', title: 'My profile', 'aria-label': 'My profile: ' + displayName,
                        'aria-current': view === 'profile' ? 'page' : undefined, onClick: () => app.changeView('profile') },
                        h('span', { className: 'edition-avatar', 'aria-hidden': 'true' }, displayName.charAt(0).toUpperCase()),
                        h('span', { className: 'edition-user-name' }, displayName)),
                    h('button', { type: 'button', className: 'edition-account-action edition-logout-btn', title: 'Sign out', 'aria-label': 'Sign out', onClick: () => app.requestSignOut() },
                        h(Icon, { name: 'logout', size: 16 })))
                    : h('button', { type: 'button', className: 'edition-account-action edition-signin-btn', onClick: () => app.setState({ loginOpen: true }) },
                        'Sign in', h(Icon, { name: 'arrow', size: 14 })))));
}

// A side panel that slides in from the left, where the menu button is, over a dimmed page.
// The caregiver site uses it on phones and the admin console wherever its sidebar does not fit.
// It closes with the X, a tap on the page beside it, Escape, a swipe to the left, or by choosing
// a page, and the rest of the site cannot be reached until it does (the caller makes the page
// behind it inert). Props: open, onClose, id, label, toggleId (the button that opened it, which
// gets focus back), query (the screens it is used on: it closes when the window leaves them),
// brand, children (the body) and foot (kept apart at the bottom).
class SidePanel extends React.Component {
    constructor(props) {
        super(props);
        this.onMedia = this.onMedia.bind(this);
        this.onKeyDown = this.onKeyDown.bind(this);
        this.onTouchStart = this.onTouchStart.bind(this);
        this.onTouchMove = this.onTouchMove.bind(this);
        this.onTouchEnd = this.onTouchEnd.bind(this);
        this.wasOpen = false;
    }
    componentDidMount() {
        this.media = window.matchMedia(this.props.query);
        if (this.media.addEventListener) this.media.addEventListener('change', this.onMedia);
        else this.media.addListener(this.onMedia);
    }
    componentWillUnmount() {
        if (this.media.removeEventListener) this.media.removeEventListener('change', this.onMedia);
        else this.media.removeListener(this.onMedia);
        if (this.wasOpen) document.documentElement.classList.remove('mobile-nav-locked');
    }
    componentDidUpdate() {
        const open = Boolean(this.props.open);
        if (open === this.wasOpen) return;
        this.wasOpen = open;
        // The page behind does not scroll while the panel is open.
        document.documentElement.classList.toggle('mobile-nav-locked', open);
        if (open) {
            if (this.closeButton) this.closeButton.focus();
            return;
        }
        // Back to the menu button, unless a new page has taken focus to its heading.
        const active = document.activeElement;
        if (!active || active === document.body || (this.panel && this.panel.contains(active))) {
            const toggle = document.getElementById(this.props.toggleId);
            if (toggle && toggle.getClientRects().length) toggle.focus();
        }
    }
    // A window widened past the panel's screens shows the full navigation again, so it closes.
    onMedia(event) { if (!event.matches && this.props.open) this.close(); }
    close() { this.props.onClose(); }
    onKeyDown(event) {
        if (event.key === 'Escape') {
            event.preventDefault();
            this.close();
            return;
        }
        if (event.key !== 'Tab' || !this.panel) return;
        const items = Array.from(this.panel.querySelectorAll('button, select, a[href]')).filter(el => !el.disabled && el.getClientRects().length);
        if (!items.length) return;
        const first = items[0], last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    // The panel follows a finger dragging it to the left, and closes when let go far enough.
    onTouchStart(event) {
        const touch = event.touches[0];
        this.drag = { x: touch.clientX, y: touch.clientY, dx: 0, axis: null };
    }
    onTouchMove(event) {
        const drag = this.drag;
        if (!drag || !this.panel) return;
        const touch = event.touches[0];
        const dx = touch.clientX - drag.x, dy = touch.clientY - drag.y;
        if (!drag.axis && Math.abs(dx) + Math.abs(dy) > 10) drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        if (drag.axis !== 'x') return;
        drag.dx = Math.min(0, dx);
        this.panel.style.transition = 'none';
        this.panel.style.transform = 'translateX(' + drag.dx + 'px)';
    }
    onTouchEnd() {
        const drag = this.drag;
        this.drag = null;
        if (!drag || !this.panel) return;
        this.panel.style.transition = '';
        this.panel.style.transform = '';
        if (drag.axis === 'x' && drag.dx < -Math.min(90, this.panel.offsetWidth / 3)) this.close();
    }
    render() {
        const { open, id, label, brand, foot, className } = this.props;
        return h('div', { className: 'mnav' + (className ? ' ' + className : '') + (open ? ' is-open' : ''), onKeyDown: this.onKeyDown },
            h('div', { className: 'mnav-scrim', 'aria-hidden': 'true', onClick: () => this.close() }),
            h('div', { id, className: 'mnav-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': label,
                ref: node => { this.panel = node; },
                onTouchStart: this.onTouchStart, onTouchMove: this.onTouchMove, onTouchEnd: this.onTouchEnd, onTouchCancel: this.onTouchEnd },
                h('div', { className: 'mnav-head' },
                    brand,
                    h('button', { type: 'button', className: 'mnav-close', 'aria-label': 'Close menu', title: 'Close menu',
                        ref: node => { this.closeButton = node; }, onClick: () => this.close() },
                        h(Icon, { name: 'close', size: 22 }))),
                h('div', { className: 'mnav-body' }, this.props.children),
                foot && h('div', { className: 'mnav-foot' }, foot)));
    }
}

function PanelBrand({ tag }) {
    return h('span', { className: 'mnav-brand' },
        h('span', { className: 'edition-brand-badge' }, h(BrandLogo, { size: 28 })),
        h('span', { className: 'mnav-brand-text' }, 'CareBridge'),
        tag && h('span', { className: 'admin-tag' }, tag));
}

// Who is signed in, as a row that opens their account page.
function PanelAccount({ name, detail, current, onClick }) {
    return h('button', { type: 'button', className: 'mnav-account', 'aria-current': current ? 'page' : undefined, onClick },
        h('span', { className: 'edition-avatar', 'aria-hidden': 'true' }, name.charAt(0).toUpperCase()),
        h('span', { className: 'mnav-account-copy' }, h('strong', null, name), h('span', null, detail)),
        h(Icon, { name: 'chevron', size: 18 }));
}

// Each language named in itself, so a reader finds their own whatever the page is in.
const PANEL_LANGUAGES = [['en', 'English', 'en'], ['ms', 'Bahasa Melayu', 'ms'], ['zh', '中文', 'zh-Hans']];

// Language and dark mode, each named in words. The three languages are all on show, with the
// current one filled in, and one tap changes it (radio buttons, so arrow keys move between them);
// the switch shows whether dark mode is on.
class PanelSettings extends React.Component {
    toggleTheme() {
        window.carebridgeTheme.toggle();
        this.forceUpdate();
    }
    render() {
        const { app } = this.props;
        const { language } = app.state;
        const dark = document.documentElement.dataset.theme === 'dark';
        return h('div', { className: 'mnav-settings' },
            h('fieldset', { className: 'mnav-language' },
                h('legend', null, h(Icon, { name: 'globe', size: 20 }), h('span', null, 'Language / Bahasa / 语言')),
                h('div', { className: 'mnav-segments' }, PANEL_LANGUAGES.map(([value, label, lang]) =>
                    h('label', { key: value, className: 'mnav-segment' + (language === value ? ' is-on' : '') },
                        h('input', { type: 'radio', name: 'mnav-language', value, checked: language === value,
                            onChange: () => changeLanguage(app, value) }),
                        h('span', { lang }, label))))),
            h('button', { type: 'button', role: 'switch', 'aria-checked': dark ? 'true' : 'false', className: 'mnav-setting mnav-switch',
                onClick: () => this.toggleTheme() },
                h(Icon, { name: 'moon', size: 20 }),
                h('span', { className: 'mnav-setting-name' }, 'Dark mode'),
                h('span', { className: 'mnav-switch-track', 'aria-hidden': 'true' }, h('span', { className: 'mnav-switch-knob' }))));
    }
}

// The caregiver site's phone menu. Every page is listed with an icon and its full name, the
// current one highlighted; signing out sits apart at the bottom.
function MobileNav({ app }) {
    const { user, view, adminPreview, loginOpen } = app.state;
    const close = () => app.setState({ mobileNavOpen: false });
    const go = (route) => app.changeView(route);
    // Like opening a page: the sign-in form shows from its top, with focus on its heading.
    const signIn = () => {
        window.scrollTo({ top: 0, behavior: 'instant' });
        app.setState({ loginOpen: true, mobileNavOpen: false }, () => {
            const heading = document.querySelector('.edition-main h1, .edition-main h2');
            if (!heading) return;
            heading.tabIndex = -1;
            heading.focus({ preventScroll: true });
        });
    };
    const careRoutes = user?.role === 'admin' ? [...editorialCareNav, ['admin', 'Admin console']] : editorialCareNav;
    const name = user ? cleanDisplayLabel(user.name) : '';
    const item = ([route, label]) => h('li', { key: route },
        h('button', { type: 'button', className: 'mnav-item', 'aria-current': view === route && !loginOpen ? 'page' : undefined, onClick: () => go(route) },
            h(Icon, { name: editorialNavIcons[route] || 'grid', size: 20 }),
            h('span', null, label)));
    const foot = adminPreview
        ? h('button', { type: 'button', className: 'mnav-item mnav-exit', onClick: () => { close(); endAdminPreview(app); } },
            h(Icon, { name: 'eye', size: 20 }), h('span', null, 'Leave preview: back to the admin console'))
        : user && h('button', { type: 'button', className: 'mnav-item mnav-exit', onClick: () => app.requestSignOut() },
            h(Icon, { name: 'logout', size: 20 }), h('span', null, 'Sign out'));
    return h(SidePanel, { open: Boolean(app.state.mobileNavOpen), onClose: close, id: 'mobile-nav', toggleId: 'mobile-nav-toggle', query: MOBILE_NAV_QUERY,
        label: 'Menu', brand: h(PanelBrand, null), foot },
        user
            ? h(PanelAccount, { name, detail: adminPreview ? 'Demo caregiver account' : 'View your profile', current: view === 'profile' && !loginOpen, onClick: () => go('profile') })
            : h('div', { className: 'mnav-signin' },
                h('p', null, 'Sign in to keep your care circles, tasks and chats in one place.'),
                h('button', { type: 'button', className: 'btn btn-primary', onClick: signIn }, 'Sign in', h(Icon, { name: 'arrow', size: 16 }))),
        h('nav', { 'aria-label': 'Main navigation' },
            h('h2', { className: 'mnav-label', id: 'mnav-explore' }, 'Explore'),
            h('ul', { className: 'mnav-list', 'aria-labelledby': 'mnav-explore' }, editorialMainNav.map(item)),
            h('h2', { className: 'mnav-label', id: 'mnav-care' }, 'My care'),
            h('ul', { className: 'mnav-list', 'aria-labelledby': 'mnav-care' }, careRoutes.map(item))),
        h('section', { 'aria-labelledby': 'mnav-settings' },
            h('h2', { className: 'mnav-label', id: 'mnav-settings' }, 'Settings'),
            h(PanelSettings, { app })));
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
            h('div', { className: 'editorial-lead-actions' },
                h('button', { type: 'button', className: 'btn btn-primary', onClick: () => app.changeView('resources') },
                    'Browse the directory', h(Icon, { name: 'arrow', size: 16 })),
                h('button', { type: 'button', className: 'btn btn-outline', onClick: () => app.setState({ loginOpen: true }) },
                    'Sign in to CareBridge'))),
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
                resources.length > 0 &&
                    h('span', { className: 'neo-label' }, [resources.length, ' ', 'available services'])),
            h(EditorialFilters, { app, compact: true })));
}

function EditorialDirectory({ app }) {
    const { resources, search, city, resourceType, stageFilter, publicStatus } = app.state;
    const query = search.toLowerCase();
    const candidates = resources.filter(resource =>
        (!query || (resource.name + ' ' + resource.description + ' ' + resource.type + ' ' + resource.city).toLowerCase().includes(query)) &&
        (!resourceType || resource.type === resourceType) &&
        // A provider that does not publish the stages it accepts may still take this one.
        (!stageFilter || !resource.stage || resource.stage === stageFilter || resource.stage === 'All stages'));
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
                    h('div', { className: 'editorial-result-type' }, resource.type, ' · ', resource.city, resource.stage ? ' · ' : null, resource.stage || null),
                    h('h3', null, cleanDisplayLabel(resource.name)),
                    h('p', null, resource.description)),
                h('div', { className: 'editorial-result-actions' },
                    h('span', { className: 'neo-label', 'data-status': resource.verified ? 'verified' : 'community' },
                        resource.verified ? 'Verified' : resource.demo ? 'Sample listing' : 'Community listing'),
                    h('button', { type: 'button', className: 'neo-action', onClick: () => app.setState({ resourceDetail: resource }) },
                        'View details', h(Icon, { name: 'arrow', size: 15 })))))),
        h('p', { className: 'editorial-disclaimer' }, 'Confirm current operating hours, fees, and care suitability directly with each service provider.')),
        h(DirectoryMap, { resources: candidates, city, onSelect: value => app.setState({ city: value }), onOpen: resource => app.setState({ resourceDetail: resource }) })));
}

function EditorialFooter({ app }) {
    return h('footer', { className: 'editorial-footer' },
        h('div', { className: 'edition-wrap edition-footer-row' },
            h('span', { className: 'edition-footer-brand' },
                h(BrandLogo, { size: 22 }),
                h('strong', null, 'CareBridge'),
                ' · ',
                'Dementia Care & Family Coordination'),
            h('div', { className: 'edition-footer-actions' },
                h('button', { type: 'button', className: 'edition-footer-action', onClick: () => app.changeView('knowledge') }, 'Help'))));
}
