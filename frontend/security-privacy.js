"use strict";

class CircleSecurityPanel extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            inviteEmail: '',
            inviteRole: 'member',
            expiresHours: '72',
            integrity: null,
            auditLogs: null,
            auditOpen: false,
            alerts: null,
            alertsOpen: false,
            busy: false,
        };
    }

    componentDidUpdate(prevProps) {
        if (prevProps.circle?.id !== this.props.circle?.id) {
            this.setState({ integrity: null, auditLogs: null, auditOpen: false, alerts: null, alertsOpen: false });
        }
    }

    async inviteMember(event) {
        event.preventDefault();
        const { circle, app } = this.props;
        const { inviteEmail, inviteRole, expiresHours, busy } = this.state;
        if (!circle || !inviteEmail.trim() || busy) return;
        this.setState({ busy: 'invite' });
        try {
            const payload = {
                email: inviteEmail.trim(),
                role: inviteRole,
                expires_in_hours: inviteRole === 'temporary_carer' ? Number(expiresHours) || 72 : null,
            };
            await api('/circles/' + circle.id + '/members', 'POST', payload);
            this.setState({ inviteEmail: '', busy: false });
            await app.refreshPrivate();
            app.showToast(inviteRole === 'temporary_carer' ? 'Temporary carer access granted.' : 'Circle member added.');
        } catch (err) {
            this.setState({ busy: false });
            app.showToast(err.message, 'error');
        }
    }

    async revokeMember(member) {
        const { circle, app } = this.props;
        if (!circle || this.state.busy) return;
        if (!window.confirm('Revoke Care Circle access for ' + member.name + ' (' + member.email + ')?')) return;
        this.setState({ busy: 'revoke:' + member.id });
        try {
            await api('/circles/' + circle.id + '/members/' + member.id, 'DELETE');
            this.setState({ busy: false });
            await app.refreshPrivate();
            app.showToast('Member access revoked immediately.');
        } catch (err) {
            this.setState({ busy: false });
            app.showToast(err.message, 'error');
        }
    }

    async verifyIntegrity() {
        const { circle, app } = this.props;
        if (!circle || this.state.busy) return;
        this.setState({ busy: 'verify' });
        try {
            const integrity = await api('/circles/' + circle.id + '/logs/verify-integrity');
            this.setState({ integrity, busy: false });
        } catch (err) {
            this.setState({ busy: false });
            app.showToast(err.message, 'error');
        }
    }

    async toggleAuditLogs() {
        const { circle, app } = this.props;
        if (!circle) return;
        if (this.state.auditOpen) {
            this.setState({ auditOpen: false });
            return;
        }
        this.setState({ busy: 'audit' });
        try {
            const auditLogs = await api('/circles/' + circle.id + '/audit-logs');
            this.setState({ auditLogs, auditOpen: true, busy: false });
        } catch (err) {
            this.setState({ busy: false });
            app.showToast(err.message, 'error');
        }
    }

    async toggleAlerts() {
        const { circle, app } = this.props;
        if (!circle) return;
        if (this.state.alertsOpen) {
            this.setState({ alertsOpen: false });
            return;
        }
        this.setState({ busy: 'alerts' });
        try {
            const alerts = await api('/circles/' + circle.id + '/security-alerts');
            this.setState({ alerts, alertsOpen: true, busy: false });
        } catch (err) {
            this.setState({ busy: false });
            app.showToast(err.message, 'error');
        }
    }

    async deleteCircle() {
        const { circle, app } = this.props;
        if (!circle || this.state.busy) return;
        if (!window.confirm('Permanently delete "' + circle.name + '" and all its tasks and care logs? This cannot be undone.')) return;
        this.setState({ busy: 'delete' });
        try {
            await api('/circles/' + circle.id, 'DELETE');
            this.setState({ busy: false });
            await app.refreshPrivate();
            app.showToast('Care Circle and associated records permanently erased.');
        } catch (err) {
            this.setState({ busy: false });
            app.showToast(err.message, 'error');
        }
    }

    render() {
        const { circle, app } = this.props;
        if (!circle || !app.state.user) return null;
        const isOwner = circle.created_by === app.state.user.id;
        const { inviteEmail, inviteRole, expiresHours, integrity, auditLogs, auditOpen, alerts, alertsOpen, busy } = this.state;

        return h('section', { className: 'panel security-card', style: { marginTop: '1.25rem' }, 'aria-label': 'Care circle access and integrity controls' },
            h(SectionTitle, {
                title: 'Access control, temporary carers & log integrity',
                label: 'Enforces strict member isolation, instant revocation, AES-256-GCM encryption at rest and SHA-256 hash chaining.',
            }),
            h('div', { className: 'security-member-list' },
                circle.members.map(m => h('div', { className: 'security-member-row', key: m.id },
                    h('div', null,
                        h('strong', null, m.name),
                        ' · ',
                        h('small', null, m.email),
                        ' ',
                        h(Badge, { variant: m.expired ? 'warning' : m.role === 'owner' ? 'verified' : 'neutral' },
                            m.expired ? 'Expired' : m.role === 'temporary_carer' ? 'Temporary carer' : m.role),
                        m.expires_at && h('small', { style: { marginLeft: '0.5rem' } },
                            (m.expired ? 'Expired ' : 'Expires ') + m.expires_at.slice(0, 16).replace('T', ' ') + ' UTC')),
                    isOwner && m.id !== circle.created_by && h('button', {
                        type: 'button',
                        className: 'btn btn-outline micro',
                        disabled: busy,
                        onClick: () => this.revokeMember(m),
                    }, busy === 'revoke:' + m.id ? 'Revoking\u2026' : 'Revoke access')))),
            isOwner && h('form', { className: 'form-grid-two', style: { marginTop: '0.6rem' }, onSubmit: e => this.inviteMember(e) },
                h(Field, { label: 'Registered account email' },
                    h('input', {
                        type: 'email',
                        placeholder: 'helper@example.com',
                        value: inviteEmail,
                        onChange: e => this.setState({ inviteEmail: e.target.value }),
                        required: true,
                    })),
                h(Field, { label: 'Access role' },
                    h('select', { value: inviteRole, onChange: e => this.setState({ inviteRole: e.target.value }) },
                        h('option', { value: 'member' }, 'Family member (ongoing)'),
                        h('option', { value: 'temporary_carer' }, 'Temporary / respite carer (time-bounded)'))),
                inviteRole === 'temporary_carer' && h(Field, { label: 'Temporary access duration' },
                    h('select', { value: expiresHours, onChange: e => this.setState({ expiresHours: e.target.value }) },
                        h('option', { value: '24' }, '24 hours'),
                        h('option', { value: '72' }, '72 hours (3 days)'),
                        h('option', { value: '168' }, '7 days'),
                        h('option', { value: '720' }, '30 days'))),
                h('div', { className: 'security-actions-row', style: { alignSelf: 'end' } },
                    h('button', { type: 'submit', className: 'btn btn-primary small', disabled: busy || !inviteEmail.trim() },
                        busy === 'invite' ? 'Granting access\u2026' : inviteRole === 'temporary_carer' ? 'Grant time-bounded access' : 'Grant member access'))),
            h('div', { className: 'security-actions-row', style: { marginTop: '0.5rem' } },
                h('button', { type: 'button', className: 'btn btn-outline small', disabled: busy, onClick: () => this.verifyIntegrity() },
                    h(Icon, { name: 'shield', size: 15 }), busy === 'verify' ? ' Verifying\u2026' : ' Verify care-log hash chain'),
                isOwner && h('button', { type: 'button', className: 'btn btn-outline small', disabled: busy, onClick: () => this.toggleAuditLogs() },
                    auditOpen ? 'Hide security audit trail' : 'View circle security audit trail'),
                isOwner && h('button', { type: 'button', className: 'btn btn-outline small', disabled: busy, onClick: () => this.toggleAlerts() },
                    alertsOpen ? 'Hide circle alerts' : 'View circle alerts'),
                h('button', { type: 'button', className: 'btn btn-outline small', onClick: () => app.changeView('privacy') },
                    'PDPA Privacy & Data Export'),
                isOwner && h('button', { type: 'button', className: 'btn btn-danger small', disabled: busy, onClick: () => this.deleteCircle() },
                    busy === 'delete' ? 'Deleting circle\u2026' : 'Delete circle (PDPA erasure)')),
            integrity && h(Notice, { kind: integrity.valid ? '' : 'warning' },
                integrity.valid
                    ? 'Integrity verified: ' + integrity.checked_logs + ' care log(s) checked (' + integrity.encrypted_at_rest_logs + ' AES-256-GCM encrypted at rest, ' + integrity.revisions_recorded + ' audited revision(s)). Head SHA-256: ' + String(integrity.head_hash).slice(0, 16) + '...'
                    : 'Tampering detected in care log ID(s): ' + integrity.tampered_log_ids.join(', ')),
            alertsOpen && alerts && h('div', { className: 'security-audit-list' },
                alerts.length === 0
                    ? h('p', { className: 'muted' }, 'No security or breach-review alerts for this circle.')
                    : alerts.map(a => h('div', { className: 'security-audit-row', key: a.id },
                        h('div', null,
                            h('div', { className: 'security-status-row' },
                                h('span', { className: 'alert-severity-pill alert-severity-' + a.severity }, String(a.severity).toUpperCase()),
                                h('strong', null, a.alert_type),
                                a.pdpa_12b_review_required && h('span', { className: 'pdpa-badge' }, 'PDPA Sec 12B Review'),
                                h(Badge, { variant: a.status === 'resolved' ? 'verified' : 'neutral' }, a.status)),
                            h('small', null, a.summary + ' · ' + a.occurrences + 'x · ' + a.created_at.slice(0, 19).replace('T', ' ') + ' UTC'))))),
            auditOpen && auditLogs && h('div', { className: 'security-audit-list' },
                auditLogs.length === 0
                    ? h('p', { className: 'muted' }, 'No circle security events recorded yet.')
                    : auditLogs.map(ev => h('div', { className: 'security-audit-row', key: ev.id },
                        h('div', null,
                            h('strong', null, ev.event_type),
                            ' · ',
                            h('small', null, ev.actor_name + ' · ' + ev.created_at.slice(0, 19).replace('T', ' ') + ' UTC')),
                        h('span', { className: 'hash-pill' }, 'SHA-256 ' + String(ev.entry_hash).slice(0, 12))))));
    }
}

class PrivacySecurityCenter extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            consent: null,
            dataProcessing: true,
            aiTransfer: false,
            exportDigest: '',
            deleteConfirm: '',
            totpStatus: null,
            totpSetup: null,
            totpCode: '',
            backupCodes: null,
            regenCode: '',
            regenOpen: false,
            disableOpen: false,
            disablePassword: '',
            disableCode: '',
            busy: false,
        };
    }

    componentDidMount() {
        if (this.props.app.state.user) {
            this.loadConsent();
            this.loadTotpStatus();
        }
    }

    componentDidUpdate(prevProps) {
        if (!prevProps.app.state.user && this.props.app.state.user) {
            this.loadConsent();
            this.loadTotpStatus();
        }
    }

    async loadTotpStatus() {
        try {
            const totpStatus = await api('/auth/2fa/status');
            this.setState({ totpStatus });
        } catch (_e) { }
    }

    async startTotpSetup() {
        const { app } = this.props;
        this.setState({ busy: true });
        try {
            const totpSetup = await api('/auth/2fa/setup', 'POST', {});
            this.setState({ totpSetup, totpCode: '', backupCodes: null, busy: false });
        } catch (err) {
            this.setState({ busy: false });
            app.showToast(err.message, 'error');
        }
    }

    async enableTotp(event) {
        event.preventDefault();
        const { app } = this.props;
        if (!this.state.totpCode.trim() || this.state.busy) return;
        this.setState({ busy: true });
        try {
            const res = await api('/auth/2fa/enable', 'POST', { code: this.state.totpCode.trim() });
            this.setState({ totpSetup: null, totpCode: '', backupCodes: res.backup_codes || [], busy: false });
            await this.loadTotpStatus();
            app.showToast('Two-factor authentication enabled. Save your backup codes now.');
        } catch (err) {
            this.setState({ busy: false });
            app.showToast(err.message, 'error');
        }
    }

    async regenerateBackupCodes(event) {
        event.preventDefault();
        const { app } = this.props;
        if (!this.state.regenCode.trim() || this.state.busy) return;
        this.setState({ busy: true });
        try {
            const res = await api('/auth/2fa/backup-codes/regenerate', 'POST', { code: this.state.regenCode.trim() });
            this.setState({ backupCodes: res.backup_codes || [], regenCode: '', regenOpen: false, busy: false });
            await this.loadTotpStatus();
            app.showToast('New single-use backup codes generated.');
        } catch (err) {
            this.setState({ busy: false });
            app.showToast(err.message, 'error');
        }
    }

    async disableTotp(event) {
        event.preventDefault();
        const { app } = this.props;
        if (!this.state.disableCode.trim() || this.state.busy) return;
        this.setState({ busy: true });
        try {
            await api('/auth/2fa/disable', 'POST', {
                code: this.state.disableCode.trim(),
                password: this.state.disablePassword,
            });
            this.setState({ disableOpen: false, disablePassword: '', disableCode: '', backupCodes: null, busy: false });
            await this.loadTotpStatus();
            app.showToast('Two-factor authentication disabled.');
        } catch (err) {
            this.setState({ busy: false });
            app.showToast(err.message, 'error');
        }
    }

    copyBackupCodes() {
        const codes = this.state.backupCodes;
        if (!codes || !codes.length) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(codes.join('\n')).then(
                () => this.props.app.showToast('Backup codes copied to clipboard.'),
                () => this.props.app.showToast('Select and copy the codes manually.', 'error'),
            );
        } else {
            this.props.app.showToast('Select and copy the codes manually.', 'error');
        }
    }

    async loadConsent() {
        try {
            const consent = await api('/privacy/consent');
            this.setState({
                consent,
                dataProcessing: Boolean(consent.data_processing),
                aiTransfer: Boolean(consent.ai_external_transfer),
            });
        } catch (_e) { }
    }

    async saveConsent() {
        const { app } = this.props;
        this.setState({ busy: true });
        try {
            const saved = await api('/privacy/consent', 'POST', {
                data_processing: this.state.dataProcessing,
                ai_external_transfer: this.state.aiTransfer,
            });
            this.setState({ busy: false, consent: { ...(this.state.consent || {}), ...saved } });
            app.showToast('PDPA consent preferences recorded.');
        } catch (err) {
            this.setState({ busy: false });
            app.showToast(err.message, 'error');
        }
    }

    async exportData() {
        const { app } = this.props;
        this.setState({ busy: true });
        try {
            const bundle = await api('/privacy/export');
            const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = 'carebridge-pdpa-export-' + new Date().toISOString().slice(0, 10) + '.json';
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            URL.revokeObjectURL(url);
            this.setState({ busy: false, exportDigest: bundle.integrity_sha256 || '' });
            app.showToast('PDPA Section 43A portability bundle downloaded.');
        } catch (err) {
            this.setState({ busy: false });
            app.showToast(err.message, 'error');
        }
    }

    async signOutAll() {
        const { app } = this.props;
        this.setState({ busy: true });
        try {
            await api('/auth/logout-all', 'POST', {});
            localStorage.removeItem('carebridge_token');
            this.setState({ busy: false });
            app.setState({ user: null, circles: [], activeCircleId: null, view: 'overview' });
            app.showToast('Signed out across all devices.');
        } catch (err) {
            this.setState({ busy: false });
            app.showToast(err.message, 'error');
        }
    }

    async eraseAccount(event) {
        event.preventDefault();
        const { app } = this.props;
        if (this.state.deleteConfirm !== 'DELETE' || this.state.busy) return;
        this.setState({ busy: true });
        try {
            await api('/privacy/account', 'DELETE', { confirm: 'DELETE' });
            localStorage.removeItem('carebridge_token');
            this.setState({ busy: false, deleteConfirm: '' });
            app.setState({ user: null, circles: [], activeCircleId: null, view: 'overview' });
            app.showToast('Your account and owned care circles have been permanently erased.');
        } catch (err) {
            this.setState({ busy: false });
            app.showToast(err.message, 'error');
        }
    }

    render() {
        const { app } = this.props;
        const { user } = app.state;
        const {
            consent, dataProcessing, aiTransfer, exportDigest, deleteConfirm,
            totpStatus, totpSetup, totpCode, backupCodes, regenCode, regenOpen,
            disableOpen, disablePassword, disableCode, busy,
        } = this.state;

        return h('div', { className: 'page care-workspace' },
            h(Heading, {
                eyebrow: 'PDPA ACT 709 & ACT A1727 PRIVACY CENTER',
                title: 'Privacy, consent & account security',
                subtitle: 'Manage explicit consent, download your structured care records, revoke active sessions, or exercise right-to-erasure.',
            }),
            !user
                ? app.renderLock('Sign in to manage your privacy and security controls')
                : h('div', { className: 'security-grid' },
                    h('section', { className: 'panel security-card' },
                        h(SectionTitle, { title: 'Explicit consent (PDPA Sections 6 & 40)', label: 'Policy version: ' + (consent?.policy_version || 'PDPA-A1727-2026.1') }),
                        h('label', { className: 'security-checkbox' },
                            h('input', {
                                type: 'checkbox',
                                checked: dataProcessing,
                                onChange: e => this.setState({ dataProcessing: e.target.checked }),
                            }),
                            h('span', null,
                                h('strong', null, 'Care-circle coordination & encrypted observation storage'),
                                h('br'),
                                h('small', null, 'Required to store daily care observations (encrypted at rest with AES-256-GCM) for your authorized family circle.'))),
                        h('label', { className: 'security-checkbox' },
                            h('input', {
                                type: 'checkbox',
                                checked: aiTransfer,
                                onChange: e => this.setState({ aiTransfer: e.target.checked }),
                            }),
                            h('span', null,
                                h('strong', null, 'Optional external AI generation (PDPA Section 129 cross-border safeguard)'),
                                h('br'),
                                h('small', null, 'Malaysian MyKad/NRIC, +60/01x phone numbers, emails and street addresses are automatically redacted before prompts reach the external LLM.'))),
                        consent?.recorded_at && h('small', { className: 'muted' }, 'Last recorded: ' + consent.recorded_at.slice(0, 19).replace('T', ' ') + ' UTC'),
                        h('div', { className: 'security-actions-row' },
                            h('button', { type: 'button', className: 'btn btn-primary small', disabled: busy, onClick: () => this.saveConsent() },
                                'Save consent preferences'))),
                    h('section', { className: 'panel security-card' },
                        h(SectionTitle, { title: 'Data portability & active sessions', label: 'PDPA Amendment Act A1727 Section 43A & OWASP ASVS V3 session revocation' }),
                        h('p', null, 'Export a machine-readable JSON copy of your profile, consent history, saved summaries and authorized care-circle records signed with a SHA-256 integrity digest.'),
                        h('div', { className: 'security-actions-row' },
                            h('button', { type: 'button', className: 'btn btn-primary small', disabled: busy, onClick: () => this.exportData() },
                                'Download my data (JSON)'),
                            h('button', { type: 'button', className: 'btn btn-outline small', disabled: busy, onClick: () => app.requestSignOut() },
                                'Sign out this device'),
                            h('button', { type: 'button', className: 'btn btn-outline small', disabled: busy, onClick: () => app.requestSignOut('all', () => this.signOutAll()) },
                                'Sign out all devices')),
                        exportDigest && h('div', { className: 'hash-pill' }, 'Export SHA-256: ' + exportDigest.slice(0, 24) + '...')),
                    h('section', { className: 'panel security-card' },
                        h(SectionTitle, {
                            title: 'Two-factor authentication (TOTP 2FA)',
                            label: 'Optional RFC 6238 authenticator-app protection with AES-256-GCM encrypted secret and replay protection (OWASP ASVS V2.8).',
                        }),
                        h('div', { className: 'security-status-row' },
                            h(Badge, { variant: totpStatus?.enabled ? 'verified' : 'neutral' },
                                totpStatus?.enabled ? '2FA Enabled' : '2FA Disabled'),
                            totpStatus?.enabled && h('small', { className: 'muted' },
                                totpStatus.backup_codes_remaining + ' single-use backup code(s) remaining')),
                        backupCodes && h('div', { className: 'backup-codes-panel' },
                            h(Notice, { kind: 'warning' }, 'Save these 8 single-use backup codes in a safe place now. They will not be shown again.'),
                            h('div', { className: 'backup-codes-grid' },
                                backupCodes.map(c => h('code', { className: 'backup-code', key: c }, c))),
                            h('div', { className: 'security-actions-row', style: { marginTop: '0.5rem' } },
                                h('button', { type: 'button', className: 'btn btn-outline small', onClick: () => this.copyBackupCodes() }, 'Copy all codes'),
                                h('button', { type: 'button', className: 'btn btn-outline small', onClick: () => this.setState({ backupCodes: null }) }, 'I have saved them'))),
                        !totpStatus?.enabled && !totpSetup && h('div', { className: 'security-actions-row' },
                            h('button', { type: 'button', className: 'btn btn-primary small', disabled: busy, onClick: () => this.startTotpSetup() },
                                h(Icon, { name: 'shield', size: 15 }), ' Set up authenticator 2FA')),
                        !totpStatus?.enabled && totpSetup && h('form', { onSubmit: e => this.enableTotp(e) },
                            totpSetup.qr_svg_data_uri && h('div', { className: 'totp-qr-wrap' },
                                h('img', { className: 'totp-qr', src: totpSetup.qr_svg_data_uri, alt: 'Authenticator QR code' })),
                            h('p', { className: 'muted', style: { fontSize: '0.86rem' } }, 'Scan with Google Authenticator, Microsoft Authenticator or Aegis, or enter setup key manually:'),
                            h('code', { className: 'totp-secret' }, totpSetup.secret),
                            h(Field, { label: '6-digit verification code' },
                                h('input', {
                                    inputMode: 'numeric',
                                    autoComplete: 'one-time-code',
                                    placeholder: '123456',
                                    maxLength: 8,
                                    value: totpCode,
                                    onChange: e => this.setState({ totpCode: e.target.value }),
                                    required: true,
                                })),
                            h('div', { className: 'security-actions-row', style: { marginTop: '0.5rem' } },
                                h('button', { type: 'submit', className: 'btn btn-primary small', disabled: busy || totpCode.trim().length < 6 }, 'Verify & enable 2FA'),
                                h('button', { type: 'button', className: 'btn btn-outline small', disabled: busy, onClick: () => this.setState({ totpSetup: null, totpCode: '' }) }, 'Cancel'))),
                        totpStatus?.enabled && h('div', { className: 'security-actions-row' },
                            h('button', { type: 'button', className: 'btn btn-outline small', disabled: busy, onClick: () => this.setState({ regenOpen: !regenOpen, disableOpen: false }) },
                                regenOpen ? 'Cancel regeneration' : 'Regenerate backup codes'),
                            h('button', { type: 'button', className: 'btn btn-outline small', disabled: busy, onClick: () => this.setState({ disableOpen: !disableOpen, regenOpen: false }) },
                                disableOpen ? 'Cancel' : 'Disable 2FA')),
                        totpStatus?.enabled && regenOpen && h('form', { onSubmit: e => this.regenerateBackupCodes(e), style: { marginTop: '0.4rem' } },
                            h(Field, { label: 'Current 6-digit authenticator code' },
                                h('input', {
                                    inputMode: 'numeric',
                                    autoComplete: 'one-time-code',
                                    placeholder: '123456',
                                    maxLength: 8,
                                    value: regenCode,
                                    onChange: e => this.setState({ regenCode: e.target.value }),
                                    required: true,
                                })),
                            h('button', { type: 'submit', className: 'btn btn-primary small', style: { marginTop: '0.5rem' }, disabled: busy || regenCode.trim().length < 6 }, 'Issue 8 new backup codes')),
                        totpStatus?.enabled && disableOpen && h('form', { onSubmit: e => this.disableTotp(e), style: { marginTop: '0.4rem' } },
                            totpStatus.requires_password_to_disable && h(Field, { label: 'Current password' },
                                h('input', {
                                    type: 'password',
                                    autoComplete: 'current-password',
                                    value: disablePassword,
                                    onChange: e => this.setState({ disablePassword: e.target.value }),
                                    required: true,
                                })),
                            h(Field, { label: 'Authenticator or backup code' },
                                h('input', {
                                    placeholder: '123456 or ABCD-EFGH',
                                    maxLength: 16,
                                    value: disableCode,
                                    onChange: e => this.setState({ disableCode: e.target.value }),
                                    required: true,
                                })),
                            h('button', { type: 'submit', className: 'btn btn-danger small', style: { marginTop: '0.5rem' }, disabled: busy || disableCode.trim().length < 6 }, 'Confirm disable 2FA'))),
                    h('section', { className: 'panel security-card' },
                        h(SectionTitle, { title: 'Questions you send to the CareBridge team', label: 'Asked each time \u00B7 never linked to your account' }),
                        h('p', null, 'When no guide answers a question, the assistant or the Care guides page asks whether you want to send it to the CareBridge team. It is only sent if you choose to, each time.'),
                        h('ul', { className: 'share-privacy-list' },
                            h('li', null, 'Why: so the team can write a guide that answers it, and help the assistant answer similar questions from other families.'),
                            h('li', null, 'What is sent: only the question, after names, phone numbers, emails, MyKad numbers and addresses are removed. You see it, and can edit it, before sending.'),
                            h('li', null, 'Not sent: your name, account, email, care circle, the person you care for, your IP address or the time you asked.'),
                            h('li', null, 'How long: deleted 12 months after it was last asked. You can take it back while the page is open; after that, nothing links it to you, so it cannot be found by account.'))),
                    h('section', { className: 'panel security-card danger-zone' },
                        h(SectionTitle, { title: 'Withdraw consent & erase account', label: 'Permanent erasure of your account and owned Care Circles.' }),
                        h('form', { onSubmit: e => this.eraseAccount(e) },
                            h(Field, { label: 'Type DELETE to confirm permanent account erasure' },
                                h('input', {
                                    value: deleteConfirm,
                                    placeholder: 'DELETE',
                                    onChange: e => this.setState({ deleteConfirm: e.target.value }),
                                })),
                            h('button', {
                                type: 'submit',
                                className: 'btn btn-danger small',
                                style: { marginTop: '0.6rem' },
                                disabled: busy || deleteConfirm !== 'DELETE',
                            }, 'Permanently erase my account')))));
    }
}

class AdminSecurityGovernance extends React.Component {
    constructor(props) {
        super(props);
        this.state = { audit: null, unanswered: [], alerts: [], busy: false };
    }

    componentDidMount() {
        this.load();
    }

    async load() {
        this.setState({ busy: true });
        try {
            const [audit, unanswered, alerts] = await Promise.all([
                api('/admin/security-audit'),
                api('/admin/unanswered-questions'),
                api('/admin/security-alerts'),
            ]);
            this.setState({ audit, unanswered, alerts, busy: false });
        } catch (err) {
            this.setState({ busy: false });
            this.props.notify(err.message, 'error');
        }
    }

    async updateAlert(alert, status) {
        try {
            await api('/admin/security-alerts/' + alert.id, 'PATCH', { status });
            await this.load();
            this.props.notify('Security alert marked ' + status + '.');
        } catch (err) {
            this.props.notify(err.message, 'error');
        }
    }

    async resolveQuestion(item) {
        try {
            await api('/admin/unanswered-questions/' + item.id, 'PATCH', { resolved: true });
            await this.load();
            this.props.notify('Marked unanswered question as resolved.');
        } catch (err) {
            this.props.notify(err.message, 'error');
        }
    }

    render() {
        const { audit, unanswered, alerts, busy } = this.state;
        return h('div', { className: 'security-grid', style: { marginTop: '1.5rem' } },
            h('section', { className: 'panel security-card' },
                h(SectionTitle, {
                    title: 'Zero-identity unanswered caregiving questions',
                    label: 'PII-redacted retrieval misses with no user ID, circle ID or IP stored.',
                }),
                unanswered.length === 0
                    ? h('p', { className: 'muted' }, 'No unresolved retrieval misses in the queue.')
                    : h('div', { className: 'security-audit-list' },
                        unanswered.slice(0, 12).map(q => h('div', { className: 'security-audit-row', key: q.id },
                            h('div', null,
                                h('strong', null, q.redacted_question),
                                h('br'),
                                h('small', null, q.language.toUpperCase() + ' · ' + q.source_mode + (q.pii_redacted ? ' · Malaysian PII scrubbed' : ''))),
                            h('button', {
                                type: 'button',
                                className: 'btn btn-outline micro',
                                disabled: busy,
                                onClick: () => this.resolveQuestion(q),
                            }, 'Mark resolved'))))),
            h('section', { className: 'panel security-card' },
                h(SectionTitle, {
                    title: 'System security posture & audit hash chain',
                    label: 'Separation of duties enforced: administrators cannot read private family care circles.',
                }),
                audit && h('div', null,
                    h('div', { className: 'security-kv', style: { marginBottom: '0.75rem' } },
                        h(Badge, { variant: audit.audit_chain.valid ? 'verified' : 'warning' },
                            audit.audit_chain.valid ? 'Audit SHA-256 chain valid (' + audit.audit_chain.checked_entries + ' entries)' : 'Audit chain tamper alert'),
                        h('span', null, 'Failed logins: ' + audit.failed_logins_recorded),
                        h('span', null, 'Rate-limited bursts: ' + audit.rate_limited_events),
                        h('span', null, 'Injections blocked: ' + (audit.prompt_injections_blocked || 0)),
                        h('span', null, 'Medication outputs blocked: ' + (audit.unsafe_medication_outputs_blocked || 0)),
                        h('span', null, 'Open alerts: ' + (audit.open_security_alerts || 0))),
                    h('div', { className: 'security-audit-list' },
                        (audit.system_events || []).slice(0, 8).map(ev => h('div', { className: 'security-audit-row', key: ev.id },
                            h('span', null, h('strong', null, ev.event_type), ' · ', h('small', null, ev.outcome)),
                            h('span', { className: 'hash-pill' }, '#' + ev.entry_hash)))))),
            h('section', { className: 'panel security-card alert-card-wide' },
                h(SectionTitle, {
                    title: 'Security anomaly & PDPA Section 12B breach-review alerts',
                    label: 'Automated detection of repeated BOLA probing, brute-force spikes, prompt-injection bursts and hash-chain tampering (no private care notes stored).',
                }),
                alerts.length === 0
                    ? h('p', { className: 'muted' }, 'No security anomaly alerts recorded.')
                    : h('div', { className: 'security-audit-list' },
                        alerts.slice(0, 15).map(a => h('div', { className: 'security-audit-row', key: a.id },
                            h('div', null,
                                h('div', { className: 'security-status-row' },
                                    h('span', { className: 'alert-severity-pill alert-severity-' + a.severity }, String(a.severity).toUpperCase()),
                                    h('strong', null, a.alert_type),
                                    a.pdpa_12b_review_required && h('span', { className: 'pdpa-badge' }, 'PDPA Sec 12B Review'),
                                    h(Badge, { variant: a.status === 'resolved' ? 'verified' : 'neutral' }, a.status)),
                                h('small', null, a.summary + ' · ' + a.occurrences + 'x · ' + a.created_at.slice(0, 19).replace('T', ' ') + ' UTC')),
                            h('div', { className: 'security-actions-row' },
                                a.status === 'open' && h('button', {
                                    type: 'button',
                                    className: 'btn btn-outline micro',
                                    disabled: busy,
                                    onClick: () => this.updateAlert(a, 'acknowledged'),
                                }, 'Acknowledge'),
                                a.status !== 'resolved' && h('button', {
                                    type: 'button',
                                    className: 'btn btn-outline micro',
                                    disabled: busy,
                                    onClick: () => this.updateAlert(a, 'resolved'),
                                }, 'Resolve')))))));
    }
}
