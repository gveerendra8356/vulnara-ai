// Mirror of backend/app/core/target_validation.py. A scan target must be a
// real host (IP, CIDR range, FQDN, or URL with a valid host), not arbitrary
// text like "asdf". The server enforces the same rule authoritatively; this
// is for immediate client-side feedback.

final _hostnameRe = RegExp(
  r'^(?=.{1,253}$)(?!-)[A-Za-z0-9-]{1,63}(?<!-)(?:\.(?!-)[A-Za-z0-9-]{1,63}(?<!-))*\.[A-Za-z]{2,63}$',
);
final _ipv4Re = RegExp(r'^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$');
final _ipv6Re = RegExp(r'^(([0-9a-fA-F]{1,4}:){2,7}[0-9a-fA-F]{0,4})$');

const targetError = 'Enter a valid hostname, IP address, CIDR range, or URL';

bool _isIpOrCidr(String v) {
  final host = v.split('/').first;
  if (_ipv4Re.hasMatch(host)) {
    if (v.contains('/')) {
      final bits = int.tryParse(v.split('/')[1]);
      if (bits == null || bits < 0 || bits > 32) return false;
    }
    return true;
  }
  if (host.contains(':') && _ipv6Re.hasMatch(host)) return true;
  return false;
}

bool isValidScanTarget(String value) {
  final v = value.trim();
  if (v.isEmpty || v.contains(' ')) return false;
  if (v.contains('://')) {
    final host = Uri.tryParse(v)?.host ?? '';
    if (host.isEmpty) return false;
    return _isIpOrCidr(host) || _hostnameRe.hasMatch(host);
  }
  if (v.contains('/') && !_isIpOrCidr(v)) return false;
  return _isIpOrCidr(v) || _hostnameRe.hasMatch(v);
}
