"""
core/target_validation.py

Shared validation for scan targets. A scan target must be a *real* host,
not arbitrary text. Accepted forms:

  - IP address            e.g. 10.0.4.22, ::1
  - CIDR network range    e.g. 10.0.0.0/24
  - Fully-qualified name   e.g. staging.example.com (needs a dot + TLD)
  - URL with a valid host e.g. https://api.internal.corp/login

This exists because the Authorization Gate previously accepted any non-empty
string as a target (e.g. "asdf"), which let a scan be launched against a
meaningless value. Rejecting malformed targets up front is the first,
cheapest layer of the gate — enforced server-side so it cannot be bypassed
by calling the API directly.
"""

from __future__ import annotations

import ipaddress
import re
from urllib.parse import urlparse

# FQDN: 1-253 chars total, dot-separated labels (each 1-63 chars, no leading/
# trailing hyphen), and an alphabetic TLD of at least 2 chars. Requires at
# least one dot, so single-label junk like "asdf" or "localhost" is rejected.
_HOSTNAME_RE = re.compile(
    r"^(?=.{1,253}$)"
    r"(?!-)[A-Za-z0-9-]{1,63}(?<!-)"
    r"(?:\.(?!-)[A-Za-z0-9-]{1,63}(?<!-))*"
    r"\.[A-Za-z]{2,63}$"
)

_TARGET_ERROR = (
    "target must be a valid hostname (e.g. staging.example.com), "
    "IP address (e.g. 10.0.4.22), CIDR range, or URL"
)


def _is_ip_or_cidr(v: str) -> bool:
    try:
        ipaddress.ip_address(v)
        return True
    except ValueError:
        pass
    if "/" in v:
        try:
            ipaddress.ip_network(v, strict=False)
            return True
        except ValueError:
            return False
    return False


def _is_hostname(v: str) -> bool:
    return bool(_HOSTNAME_RE.match(v))


def is_valid_target(value: str) -> bool:
    """True if `value` is a valid IP, CIDR range, FQDN, or URL with a real host."""
    if not value:
        return False
    v = value.strip()
    if not v or " " in v:
        return False

    # URL form: pull out the host and validate that.
    if "://" in v:
        parsed = urlparse(v)
        host = parsed.hostname or ""
        return bool(host) and (_is_ip_or_cidr(host) or _is_hostname(host))

    # A bare value must not contain a path.
    if "/" in v and not _is_ip_or_cidr(v):
        return False

    return _is_ip_or_cidr(v) or _is_hostname(v)


def validate_target(value: str) -> str:
    """Return the cleaned target, or raise ValueError if it is not a real host."""
    v = (value or "").strip()
    if not v:
        raise ValueError("target cannot be blank")
    if not is_valid_target(v):
        raise ValueError(_TARGET_ERROR)
    return v
