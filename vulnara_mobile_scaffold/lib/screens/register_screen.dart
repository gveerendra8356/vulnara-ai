// screens/register_screen.dart -- self-service operator registration.
// Calls POST /auth/register (always creating an `analyst` account, matching
// the web RegisterPage and backend rules) and signs the user in on success.

import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../providers/auth_provider.dart';
import '../theme/vulnara_theme.dart';

class RegisterScreen extends ConsumerStatefulWidget {
  const RegisterScreen({super.key});

  @override
  ConsumerState<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends ConsumerState<RegisterScreen> {
  final _formKey = GlobalKey<FormState>();
  final _fullNameController = TextEditingController();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();
  bool _obscurePassword = true;
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _fullNameController.dispose();
    _emailController.dispose();
    _passwordController.dispose();
    _confirmPasswordController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    final err = await ref.read(authProvider.notifier).register(
          fullName: _fullNameController.text.trim(),
          email: _emailController.text.trim(),
          password: _passwordController.text,
        );
    if (!mounted) return;
    setState(() {
      _busy = false;
      _error = err;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: VulnaraColors.pageBackground,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back, color: VulnaraColors.onSurfaceVariant),
          onPressed: () => context.go('/login'),
        ),
      ),
      body: DecoratedBox(
        decoration: const BoxDecoration(
          gradient: RadialGradient(
            center: Alignment(0, -0.7),
            radius: 0.9,
            colors: [Color(0x0D4A8EFF), Color(0x00131313)],
          ),
        ),
        child: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 24),
              child: Form(
                key: _formKey,
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 420),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const Icon(Icons.person_add_alt_1, color: VulnaraColors.primary, size: 48),
                      const SizedBox(height: 12),
                      Text(
                        'NEW OPERATOR',
                        textAlign: TextAlign.center,
                        style: VulnaraFonts.headlineMd(color: VulnaraColors.onSurface),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        'CREATE ANALYST ACCOUNT',
                        textAlign: TextAlign.center,
                        style: VulnaraFonts.labelCaps(
                            color: VulnaraColors.onSurfaceVariant.withValues(alpha: 0.6)),
                      ),
                      const SizedBox(height: 24),
                      Container(
                        padding: const EdgeInsets.all(VulnaraSpacing.containerPadding),
                        decoration: BoxDecoration(
                          color: VulnaraColors.surface.withValues(alpha: 0.4),
                          borderRadius: BorderRadius.circular(VulnaraRadius.xl),
                          border: Border.all(color: Colors.white.withValues(alpha: 0.05)),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            if (_error != null) ...[
                              Text(
                                _error!,
                                style: const TextStyle(color: VulnaraColors.error, fontSize: 13),
                              ),
                              const SizedBox(height: 12),
                            ],
                            Text('FULL NAME', style: VulnaraFonts.labelCaps()),
                            const SizedBox(height: 8),
                            _RegisterField(
                              controller: _fullNameController,
                              hint: 'Jane Operator',
                              icon: Icons.badge_outlined,
                              validator: (v) =>
                                  (v == null || v.trim().isEmpty) ? 'Enter your full name' : null,
                            ),
                            const SizedBox(height: 16),
                            Text('OPERATOR EMAIL', style: VulnaraFonts.labelCaps()),
                            const SizedBox(height: 8),
                            _RegisterField(
                              controller: _emailController,
                              hint: 'you@company.com',
                              icon: Icons.mail_outline,
                              keyboardType: TextInputType.emailAddress,
                              validator: (v) => (v == null || !v.trim().contains('@'))
                                  ? 'Enter a valid email'
                                  : null,
                            ),
                            const SizedBox(height: 16),
                            Text('PASSWORD', style: VulnaraFonts.labelCaps()),
                            const SizedBox(height: 8),
                            _RegisterField(
                              controller: _passwordController,
                              hint: 'Min 8 characters',
                              icon: Icons.lock_outline,
                              obscureText: _obscurePassword,
                              trailing: IconButton(
                                icon: Icon(
                                  _obscurePassword
                                      ? Icons.visibility_outlined
                                      : Icons.visibility_off_outlined,
                                  size: 18,
                                  color: VulnaraColors.outline,
                                ),
                                onPressed: () =>
                                    setState(() => _obscurePassword = !_obscurePassword),
                              ),
                              validator: (v) {
                                if (v == null || v.length < 8) {
                                  return 'Password must be at least 8 characters';
                                }
                                if (utf8.encode(v).length > 72) {
                                  return 'Password must be at most 72 bytes';
                                }
                                return null;
                              },
                            ),
                            const SizedBox(height: 16),
                            Text('CONFIRM PASSWORD', style: VulnaraFonts.labelCaps()),
                            const SizedBox(height: 8),
                            _RegisterField(
                              controller: _confirmPasswordController,
                              hint: 'Re-enter password',
                              icon: Icons.lock_reset_outlined,
                              obscureText: _obscurePassword,
                              validator: (v) => (v != _passwordController.text)
                                  ? 'Passwords do not match'
                                  : null,
                            ),
                            const SizedBox(height: 14),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                              decoration: BoxDecoration(
                                color: VulnaraColors.primary.withValues(alpha: 0.08),
                                borderRadius: BorderRadius.circular(VulnaraRadius.sm),
                                border: Border.all(
                                    color: VulnaraColors.primary.withValues(alpha: 0.25)),
                              ),
                              child: Row(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  const Icon(Icons.shield_outlined,
                                      size: 16, color: VulnaraColors.primary),
                                  const SizedBox(width: 8),
                                  Expanded(
                                    child: Text(
                                      'Role: Analyst (run scans & review remediations). Admin accounts are provisioned by an existing admin.',
                                      style: VulnaraFonts.codeSm(
                                          color: VulnaraColors.onSurfaceVariant),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(height: 20),
                            SizedBox(
                              height: 48,
                              child: ElevatedButton(
                                onPressed: _busy ? null : _submit,
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: VulnaraColors.primaryContainer,
                                  foregroundColor: Colors.white,
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(VulnaraRadius.lg),
                                  ),
                                  elevation: 0,
                                ),
                                child: _busy
                                    ? const SizedBox(
                                        height: 18,
                                        width: 18,
                                        child: CircularProgressIndicator(
                                            strokeWidth: 2, color: Colors.white),
                                      )
                                    : Text(
                                        'CREATE ACCOUNT',
                                        style: VulnaraFonts.codeSm(
                                          color: Colors.white,
                                          fontWeight: FontWeight.w700,
                                        ).copyWith(letterSpacing: 1.2),
                                      ),
                              ),
                            ),
                            const SizedBox(height: 12),
                            Center(
                              child: TextButton(
                                onPressed: _busy ? null : () => context.go('/login'),
                                child: Text(
                                  'Already have an account? Login',
                                  style: VulnaraFonts.codeSm(color: VulnaraColors.primary),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _RegisterField extends StatelessWidget {
  const _RegisterField({
    required this.controller,
    required this.hint,
    required this.icon,
    this.obscureText = false,
    this.keyboardType,
    this.trailing,
    this.validator,
  });

  final TextEditingController controller;
  final String hint;
  final IconData icon;
  final bool obscureText;
  final TextInputType? keyboardType;
  final Widget? trailing;
  final String? Function(String?)? validator;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: VulnaraColors.inputFill,
        borderRadius: BorderRadius.circular(VulnaraRadius.sm),
        border: Border.all(color: VulnaraColors.outlineVariant),
      ),
      child: TextFormField(
        controller: controller,
        obscureText: obscureText,
        keyboardType: keyboardType,
        validator: validator,
        style: VulnaraFonts.codeSm(color: VulnaraColors.onSurface),
        cursorColor: VulnaraColors.primary,
        decoration: InputDecoration(
          border: InputBorder.none,
          isDense: true,
          contentPadding: const EdgeInsets.symmetric(vertical: 14, horizontal: 12),
          prefixIcon: Icon(icon, size: 18, color: VulnaraColors.outlineVariant),
          prefixIconConstraints: const BoxConstraints(minWidth: 40),
          suffixIcon: trailing,
          hintText: hint,
          hintStyle:
              VulnaraFonts.codeSm(color: VulnaraColors.outlineVariant.withValues(alpha: 0.5)),
        ),
      ),
    );
  }
}
