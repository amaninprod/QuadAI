"""Masks personal identifiers before any text leaves the server for the AI model.

Longer numbers (cards) are matched before shorter ones (phone, Aadhaar) so a
card number is never half-redacted. Links and wording are kept, because they
are the evidence the analysis needs.
"""

from __future__ import annotations

import re

_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("[EMAIL]", re.compile(r"\b[\w.+-]+@[\w-]+\.[\w.-]+\b")),
    (
        "[UPI_ID]",
        re.compile(
            r"\b[\w.-]{2,}@(ok\w+|ybl|ibl|axl|paytm|upi|apl|airtel|fbl|icici|sbi|hdfcbank|axisbank|kotak|yesbank|freecharge|slc)\b",
            re.IGNORECASE,
        ),
    ),
    ("[CARD_NUMBER]", re.compile(r"(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)")),
    ("[PHONE]", re.compile(r"(?<!\d)(?:\+?91[ -]?)?[6-9]\d{4}[ -]?\d{5}(?!\d)")),
    ("[AADHAAR]", re.compile(r"(?<!\d)\d{4}[ -]?\d{4}[ -]?\d{4}(?!\d)")),
    ("[PAN]", re.compile(r"\b[A-Z]{5}\d{4}[A-Z]\b")),
    ("[ACCOUNT_NUMBER]", re.compile(r"(?<!\d)\d{9,18}(?!\d)")),
]

# "OTP is 4 8 2 9 1 7", "my PIN 1234": keep the keyword, hide the digits.
_SECRET_CODE = re.compile(
    r"\b(otp|code|pin|password|passcode|cvv)\b([^\d\n]{0,20}?)((?:\d[ -]?){3,7}\d)(?!\d)",
    re.IGNORECASE,
)


def redact(text: str) -> tuple[str, int]:
    """Returns the redacted text and how many items were masked."""
    count = 0

    def _mask_code(match: re.Match[str]) -> str:
        nonlocal count
        count += 1
        return f"{match.group(1)}{match.group(2)}[CODE]"

    out = _SECRET_CODE.sub(_mask_code, text)

    for label, pattern in _PATTERNS:
        out, n = pattern.subn(label, out)
        count += n

    return out, count
