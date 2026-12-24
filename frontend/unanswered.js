"use strict";
// Sending a question the guides could not answer to the CareBridge team.
//
// Nothing leaves the page unless the person reads why it is asked and chooses to
// send it (PDPA 2010 General and Notice and Choice principles; ACM Code of Ethics
// 1.3 honesty and 1.6 privacy). The card shows exactly what will be sent, with
// personal details already removed by the server, says what is not sent and how
// long it is kept, and lets the person edit the text, decline, or take it back.
// The take-back receipt lives only in this component's memory: it is never saved
// with the chat, so nothing on the server links the question to an account.

const SHARE_PURPOSES = [
    'Write a guide that answers it',
    'Help the assistant answer similar questions from other families',
];
const SHARE_FACTS = [
    'Not sent: your name, account, email, care circle, the person you care for, your IP address or the time you asked.',
    'The team sees only the question, its language and how many people asked it.',
    'It is deleted 12 months after it was last asked.',
    'You can take it back while this page is open.',
];
const SHARE_REMOVED = { NAME: 'name removed', MYKAD: 'MyKad removed', ID: 'ID number removed', EMAIL: 'email removed', PHONE: 'phone removed', ADDRESS: 'address removed' };
let shareCardCount = 0;
// What happened to each offer, for as long as the page is open, so moving between
// pages neither asks again nor loses the take-back receipt. Never written to storage.
const shareOutcomes = new Map();

// The person's own words, never run through the interface translation, with each
// detail the server removed shown as a small label.
function shareQuoteParts(text) {
    return text.split(/(\[(?:NAME|REDACTED_[A-Z_]+)\])/g).map((part, i) => {
        const token = /^\[(?:REDACTED_)?(?:MY_)?([A-Z]+)\]$/.exec(part);
        if (!token) return part;
        return h('span', { key: i, className: 'share-removed' }, SHARE_REMOVED[token[1]] || 'detail removed');
    });
}

class ShareQuestionCard extends React.Component {
    constructor(props) {
        super(props);
        const offer = props.offer || null;
        const settled = props.memoryKey ? shareOutcomes.get(props.memoryKey) : null;
        this.state = settled ? { status: settled.status, offer, text: settled.text, editing: false, error: '' }
            : { status: offer ? 'ask' : 'loading', offer, text: offer ? offer.question : '', editing: false, error: '' };
        this.id = 'share-question-' + (++shareCardCount);
        this.receipt = settled ? settled.receipt : null;
        this.resultRef = null;
    }

    remember(status) {
        if (this.props.memoryKey) shareOutcomes.set(this.props.memoryKey, { status, receipt: this.receipt, text: this.state.text });
    }

    componentDidMount() {
        if (!this.state.offer) this.loadPreview();
    }

    componentDidUpdate(_props, previous) {
        // The buttons that were pressed are gone; keep keyboard and screen reader users in place.
        if (previous.status === this.state.status) return;
        if (['sent', 'withdrawn', 'declined', 'preview'].includes(this.state.status)) this.remember(this.state.status);
        if (this.resultRef) this.resultRef.focus();
    }

    async loadPreview() {
        const { question, source, language } = this.props;
        try {
            const offer = await api('/unanswered-questions/preview', 'POST', { question, source, language: language || 'en' });
            this.setState({ status: 'ask', offer, text: offer.question });
        }
        catch (err) {
            this.setState({ status: 'failed', error: err.message });
        }
    }

    async send() {
        const { offer, text } = this.state;
        if (!text.trim()) return;
        this.setState({ status: 'sending', error: '' });
        try {
            const result = await api('/unanswered-questions', 'POST', {
                question: text.trim(), language: offer.language, source: offer.source,
                consent: true, notice_version: offer.notice_version,
            });
            this.receipt = result.receipt || null;
            this.setState({ status: result.saved ? 'sent' : 'preview', text: result.question || text, editing: false });
        }
        catch (err) {
            this.setState({ status: 'ask', error: err.message });
        }
    }

    async takeBack() {
        if (!this.receipt) return;
        this.setState({ status: 'withdrawing', error: '' });
        try {
            await api('/unanswered-questions/withdraw', 'POST', { receipt: this.receipt });
            this.receipt = null;
            this.setState({ status: 'withdrawn' });
        }
        catch (err) {
            this.setState({ status: 'sent', error: err.message });
        }
    }

    result(icon, message, extra) {
        return h('div', { className: 'share-card share-result', role: 'status' },
            h('p', { tabIndex: -1, ref: el => { this.resultRef = el; } }, h(Icon, { name: icon, size: 16 }), h('span', null, message)),
            this.state.error && h('p', { className: 'share-error', role: 'alert' }, this.state.error),
            extra);
    }

    render() {
        const { status, offer, text, editing, error } = this.state;
        const id = this.id;
        if (status === 'loading') return h('p', { className: 'share-card share-result', role: 'status' }, 'Preparing the question\u2026');
        if (status === 'failed') return h('p', { className: 'share-card share-result share-error', role: 'alert' }, 'This question could not be prepared for sending.', ' ', error);
        if (status === 'sent' || status === 'withdrawing') return this.result('check', 'Sent without your name. Thank you: the team will use it to write a guide.',
            this.receipt && h('button', { type: 'button', className: 'btn btn-outline small', disabled: status === 'withdrawing', onClick: () => this.takeBack() }, 'Take it back'));
        if (status === 'withdrawn') return this.result('check', 'Taken back. The team will not see this question.');
        if (status === 'declined') return this.result('close', 'Not sent. Your question was not shared with the team.');
        if (status === 'preview') return this.result('eye', 'Preview only: questions sent while previewing are not saved.');
        const sending = status === 'sending';
        return h('section', { className: 'share-card', 'aria-labelledby': id + '-title' },
            h('h3', { id: id + '-title' }, h(Icon, { name: 'shield', size: 17 }), h('span', null, 'Send this question to the CareBridge team?')),
            h('p', null, 'No guide answers it yet. If you agree, we will send the question below to the team without your name or account, so they can:'),
            h('ul', { className: 'share-purposes' }, SHARE_PURPOSES.map(purpose => h('li', { key: purpose }, purpose))),
            h('div', { className: 'share-preview' },
                h('p', { className: 'share-label', id: id + '-text' }, 'What will be sent'),
                editing
                    ? h('textarea', { value: text, rows: 3, maxLength: 1000, disabled: sending, 'aria-labelledby': id + '-text',
                        onChange: event => this.setState({ text: event.target.value }) })
                    // The person's own words: never run through the interface translation.
                    : React.createElement('blockquote', null, ...shareQuoteParts(text)),
                offer.redacted && h('p', { className: 'share-note' }, 'Names, phone numbers, emails, MyKad numbers and addresses were removed.'),
                h('button', { type: 'button', className: 'text-link share-edit', disabled: sending, 'aria-expanded': editing,
                    onClick: () => this.setState({ editing: !editing }) }, editing ? 'Done editing' : 'Edit what is sent')),
            h('details', { className: 'share-details' },
                h('summary', null, 'What is not sent, and how long it is kept'),
                h('ul', null, SHARE_FACTS.map(fact => h('li', { key: fact }, fact)))),
            h('p', { className: 'share-choice' }, "Sending is your choice. If you don't send it, nothing else changes."),
            error && h('p', { className: 'share-error', role: 'alert' }, error),
            h('div', { className: 'share-actions' },
                h('button', { type: 'button', className: 'btn btn-primary small', disabled: sending || !text.trim(), onClick: () => this.send() },
                    sending ? 'Sending\u2026' : 'Send without my name'),
                h('button', { type: 'button', className: 'btn btn-outline small', disabled: sending, onClick: () => this.setState({ status: 'declined' }) }, "Don't send")));
    }
}
