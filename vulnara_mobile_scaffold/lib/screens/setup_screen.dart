// screens/setup_screen.dart -- one-time organization onboarding. Shown on a
// fresh deployment (GET /organization -> is_setup == false). Creates the
// organization and its first admin, then returns to login.

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../core/api_exception.dart';
import '../providers/core_providers.dart';
import '../theme/vulnara_theme.dart';

class SetupScreen extends ConsumerStatefulWidget {
  const SetupScreen({super.key});

  @override
  ConsumerState<SetupScreen> createState() => _SetupScreenState();
}

class _SetupScreenState extends ConsumerState<SetupScreen> {
  final _orgName = TextEditingController();
  final _domain = TextEditingController();
  final _industry = TextEditingController();
  final _adminName = TextEditingController();
  final _adminEmail = TextEditingController();
  final _adminPassword = TextEditingController();

  bool _busy = false;
  String? _error;
  bool _done = false;

  @override
  void dispose() {
    for (final c in [_orgName, _domain, _industry, _adminName, _adminEmail, _adminPassword]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _submit() async {
    if (_orgName.text.trim().isEmpty ||
        _adminName.text.trim().isEmpty ||
        _adminEmail.text.trim().isEmpty ||
        _adminPassword.text.length < 8) {
      setState(() => _error = 'Fill all required fields (password min 8 chars).');
      return;
    }
    setState(() { _busy = true; _error = null; });
    try {
      await ref.read(organizationRepositoryProvider).setupOrganization(
            orgName: _orgName.text.trim(),
            domain: _domain.text.trim(),
            industry: _industry.text.trim(),
            adminFullName: _adminName.text.trim(),
            adminEmail: _adminEmail.text.trim(),
            adminPassword: _adminPassword.text,
          );
      ref.invalidate(organizationStatusProvider);
      if (mounted) setState(() => _done = true);
    } catch (e) {
      if (e is ApiException && e.statusCode == 409) {
        ref.invalidate(organizationStatusProvider);
      }
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final status = ref.watch(organizationStatusProvider).valueOrNull;
    final alreadySetup = !_done && status?['is_setup'] == true;
    final orgName = (status?['organization'] as Map<String, dynamic>?)?['name'] as String?;

    return Scaffold(
      backgroundColor: VulnaraColors.pageBackground,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 480),
              child: _done
                  ? _success()
                  : alreadySetup
                      ? _alreadyConfigured(orgName)
                      : _form(),
            ),
          ),
        ),
      ),
    );
  }

  Widget _alreadyConfigured(String? orgName) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        const Icon(Icons.verified, color: VulnaraColors.primary, size: 48),
        const SizedBox(height: 16),
        Text('Already configured', style: VulnaraFonts.headlineMd()),
        const SizedBox(height: 8),
        Text(
          orgName != null && orgName.isNotEmpty
              ? 'This Vulnara deployment has already been set up for $orgName.'
              : 'This Vulnara deployment has already been set up.',
          textAlign: TextAlign.center,
          style: VulnaraFonts.codeSm(color: VulnaraColors.onSurfaceVariant),
        ),
        const SizedBox(height: 20),
        FilledButton(
          onPressed: () => context.go('/login'),
          child: const Text('Go to login'),
        ),
      ],
    );
  }

  Widget _success() {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        const Icon(Icons.check_circle, color: Colors.green, size: 48),
        const SizedBox(height: 16),
        Text('Organization created', style: VulnaraFonts.headlineMd()),
        const SizedBox(height: 8),
        Text(
          '${_orgName.text.trim()} is ready. Sign in with the admin account you just created.',
          textAlign: TextAlign.center,
          style: VulnaraFonts.codeSm(color: VulnaraColors.onSurfaceVariant),
        ),
        const SizedBox(height: 20),
        FilledButton(
          onPressed: () => context.go('/login'),
          child: const Text('Continue to login'),
        ),
      ],
    );
  }

  Widget _form() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Icon(Icons.corporate_fare, color: VulnaraColors.primary, size: 40),
        const SizedBox(height: 12),
        Text('Set up your organization', textAlign: TextAlign.center, style: VulnaraFonts.headlineMd()),
        const SizedBox(height: 4),
        Text(
          'One-time setup · creates your first admin',
          textAlign: TextAlign.center,
          style: VulnaraFonts.codeSm(color: VulnaraColors.onSurfaceVariant),
        ),
        const SizedBox(height: 24),
        _sectionLabel('ORGANIZATION'),
        _field(_orgName, 'Organization name *', Icons.business),
        _field(_domain, 'Domain (e.g. acme.com)', Icons.language),
        _field(_industry, 'Industry', Icons.category),
        const SizedBox(height: 16),
        _sectionLabel('FIRST ADMIN ACCOUNT'),
        _field(_adminName, 'Full name *', Icons.badge),
        _field(_adminEmail, 'Email *', Icons.mail, keyboard: TextInputType.emailAddress),
        _field(_adminPassword, 'Password * (min 8)', Icons.vpn_key, obscure: true),
        if (_error != null) ...[
          const SizedBox(height: 12),
          Row(children: [
            const Icon(Icons.error_outline, color: VulnaraColors.error, size: 16),
            const SizedBox(width: 6),
            Expanded(child: Text(_error!, style: VulnaraFonts.codeSm(color: VulnaraColors.error))),
          ]),
        ],
        const SizedBox(height: 20),
        FilledButton.icon(
          onPressed: _busy ? null : _submit,
          icon: _busy
              ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2))
              : const Icon(Icons.rocket_launch),
          label: Text(_busy ? 'Creating…' : 'Create organization'),
        ),
        const SizedBox(height: 8),
        TextButton(onPressed: () => context.go('/login'), child: const Text('Back to login')),
      ],
    );
  }

  Widget _sectionLabel(String t) => Padding(
        padding: const EdgeInsets.only(bottom: 8),
        child: Text(t, style: VulnaraFonts.labelCaps(color: VulnaraColors.primary)),
      );

  Widget _field(TextEditingController c, String hint, IconData icon,
      {bool obscure = false, TextInputType? keyboard}) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: TextField(
        controller: c,
        obscureText: obscure,
        keyboardType: keyboard,
        style: VulnaraFonts.codeSm(),
        decoration: InputDecoration(
          hintText: hint,
          hintStyle: VulnaraFonts.codeSm(color: VulnaraColors.onSurfaceVariant.withValues(alpha: 0.5)),
          filled: true,
          fillColor: VulnaraColors.surfaceContainerHigh,
          prefixIcon: Icon(icon, size: 18, color: VulnaraColors.onSurfaceVariant),
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(VulnaraRadius.lg),
            borderSide: const BorderSide(color: VulnaraColors.outlineVariant),
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(VulnaraRadius.lg),
            borderSide: const BorderSide(color: VulnaraColors.outlineVariant),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(VulnaraRadius.lg),
            borderSide: const BorderSide(color: VulnaraColors.primary, width: 1.5),
          ),
          isDense: true,
        ),
      ),
    );
  }
}
