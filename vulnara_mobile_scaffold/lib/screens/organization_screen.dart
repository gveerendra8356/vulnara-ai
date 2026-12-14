// screens/organization_screen.dart -- admin view/edit of the organization
// profile (name, domain, industry, logo). Mirrors the web Organization page.

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../providers/core_providers.dart';
import '../theme/vulnara_theme.dart';
import '../widgets/vulnara_app_bar.dart';

class OrganizationScreen extends ConsumerStatefulWidget {
  const OrganizationScreen({super.key});

  @override
  ConsumerState<OrganizationScreen> createState() => _OrganizationScreenState();
}

class _OrganizationScreenState extends ConsumerState<OrganizationScreen> {
  final _name = TextEditingController();
  final _domain = TextEditingController();
  final _industry = TextEditingController();
  final _logoUrl = TextEditingController();
  bool _busy = false;
  bool _loaded = false;

  @override
  void dispose() {
    for (final c in [_name, _domain, _industry, _logoUrl]) {
      c.dispose();
    }
    super.dispose();
  }

  void _seed(Map<String, dynamic>? org) {
    if (_loaded || org == null) return;
    _name.text = (org['name'] as String?) ?? '';
    _domain.text = (org['domain'] as String?) ?? '';
    _industry.text = (org['industry'] as String?) ?? '';
    _logoUrl.text = (org['logo_url'] as String?) ?? '';
    _loaded = true;
  }

  Future<void> _save() async {
    setState(() => _busy = true);
    try {
      await ref.read(organizationRepositoryProvider).updateOrganization(
            name: _name.text.trim(),
            domain: _domain.text.trim().isEmpty ? null : _domain.text.trim(),
            industry: _industry.text.trim().isEmpty ? null : _industry.text.trim(),
            logoUrl: _logoUrl.text.trim().isEmpty ? null : _logoUrl.text.trim(),
          );
      ref.invalidate(organizationStatusProvider);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Organization saved')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Failed: $e')));
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final statusAsync = ref.watch(organizationStatusProvider);

    return Scaffold(
      backgroundColor: VulnaraColors.pageBackground,
      extendBodyBehindAppBar: true,
      appBar: const VulnaraAppBar(),
      body: SafeArea(
        child: statusAsync.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (e, _) => Center(child: Text(e.toString(), style: VulnaraFonts.bodyBase())),
          data: (status) {
            final org = status['organization'] as Map<String, dynamic>?;
            _seed(org);
            return ListView(
              padding: const EdgeInsets.fromLTRB(20, 8, 20, 80),
              children: [
                Text('Organization', style: VulnaraFonts.headlineMd()),
                const SizedBox(height: 4),
                Text('Your organization profile · shown across the apps',
                    style: VulnaraFonts.codeSm(color: VulnaraColors.onSurfaceVariant)),
                const SizedBox(height: 20),
                if (org == null)
                  Text('No organization configured yet.',
                      style: VulnaraFonts.codeSm(color: VulnaraColors.onSurfaceVariant))
                else ...[
                  _field(_name, 'Name', Icons.business),
                  _field(_domain, 'Domain', Icons.language),
                  _field(_industry, 'Industry', Icons.category),
                  _field(_logoUrl, 'Logo URL', Icons.image),
                  const SizedBox(height: 16),
                  FilledButton.icon(
                    onPressed: _busy ? null : _save,
                    icon: _busy
                        ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2))
                        : const Icon(Icons.save),
                    label: Text(_busy ? 'Saving…' : 'Save changes'),
                  ),
                ],
              ],
            );
          },
        ),
      ),
    );
  }

  Widget _field(TextEditingController c, String hint, IconData icon) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: TextField(
        controller: c,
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
