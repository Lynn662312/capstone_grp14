"""Password-reset email delivery through Resend's HTTPS API."""
from email.utils import parseaddr
import os

import httpx

from backend.social_auth import public_origin


def email_delivery_ready() -> bool:
    sender = os.getenv('EMAIL_FROM', '').strip()
    address = parseaddr(sender)[1]
    return bool(public_origin() and os.getenv('RESEND_API_KEY', '').strip()
                and '@' in address and '\n' not in sender and '\r' not in sender)


def send_password_reset_email(recipient: str, reset_url: str) -> None:
    # The destination is fixed: a configured secret cannot be forwarded to an
    # arbitrary URL. Keep TLS verification and inherited proxy trust enabled.
    response = httpx.post(
        'https://api.resend.com/emails',
        headers={'Authorization': 'Bearer ' + os.environ['RESEND_API_KEY']},
        json={
            'from': os.environ['EMAIL_FROM'], 'to': [recipient],
            'subject': 'Reset your CareBridge password',
            'text': ('A password reset was requested for your CareBridge account.\n\n'
                     'Open this link to choose a new password:\n' + reset_url + '\n\n'
                     'This link expires in 15 minutes and can be used once.\n'
                     'If you did not request this, you can ignore this email.\n'
                     'Your password has not been changed.'),
        }, timeout=15,
    )
    response.raise_for_status()
