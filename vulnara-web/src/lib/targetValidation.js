// Client-side mirror of backend/app/core/target_validation.py.
// A scan target must be a real host, not arbitrary text. Accepted forms:
//   - IP address          (10.0.4.22, ::1)
//   - CIDR range          (10.0.0.0/24)
//   - FQDN                 (staging.example.com — needs a dot + TLD)
//   - URL with a valid host (https://api.internal.corp/login)
// Single-label junk like "asdf" or "localhost" is rejected. The server
// enforces the same rule authoritatively.

const HOSTNAME_RE =
  /^(?=.{1,253}$)(?!-)[A-Za-z0-9-]{1,63}(?<!-)(?:\.(?!-)[A-Za-z0-9-]{1,63}(?<!-))*\.[A-Za-z]{2,63}$/;

const IPV4_RE =
  /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;

// Loose IPv6 check; the server does strict validation.
const IPV6_RE = /^(([0-9a-fA-F]{1,4}:){2,7}[0-9a-fA-F]{0,4})$/;

export const TARGET_ERROR =
  "Enter a valid hostname (e.g. staging.example.com), IP address (e.g. 10.0.4.22), CIDR range, or URL.";

function isIpOrCidr(v) {
  const host = v.split("/")[0];
  if (IPV4_RE.test(host)) {
    const bits = v.includes("/") ? Number(v.split("/")[1]) : null;
    if (bits !== null && (Number.isNaN(bits) || bits < 0 || bits > 32)) return false;
    return true;
  }
  if (host.includes(":") && IPV6_RE.test(host)) return true;
  return false;
}

function isHostname(v) {
  return HOSTNAME_RE.test(v);
}

export function isValidTarget(value) {
  if (!value) return false;
  const v = String(value).trim();
  if (!v || v.includes(" ")) return false;

  // URL form: validate the host part.
  if (v.includes("://")) {
    try {
      const host = new URL(v).hostname;
      return !!host && (isIpOrCidr(host) || isHostname(host));
    } catch {
      return false;
    }
  }

  // A bare value with a slash is only valid as a CIDR range.
  if (v.includes("/") && !isIpOrCidr(v)) return false;

  return isIpOrCidr(v) || isHostname(v);
}
