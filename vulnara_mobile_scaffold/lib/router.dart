// router.dart -- go_router config with an auth-aware redirect: anything
// other than /login bounces to /login while AuthState is
// AuthLoggedOut/AuthUnknown, and /login itself bounces forward once
// logged in.

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'providers/auth_provider.dart';
import 'screens/admin_users_screen.dart';
import 'screens/audit_log_screen.dart';
import 'screens/dashboard_screen.dart';
import 'screens/departments_screen.dart';
import 'screens/forgot_password_screen.dart';
import 'screens/login_screen.dart';
import 'screens/network_activity_screen.dart';
import 'screens/new_scan_screen.dart';
import 'screens/notifications_screen.dart';
import 'screens/organization_screen.dart';
import 'screens/setup_screen.dart';
import 'screens/scheduled_scans_screen.dart';
import 'screens/profile_screen.dart';
import 'screens/register_screen.dart';
import 'screens/remediation_approval_screen.dart';
import 'screens/remediation_list_screen.dart';
import 'screens/scan_list_screen.dart';
import 'screens/scan_status_screen.dart';
import 'screens/vulnerability_detail_screen.dart';

/// Global navigator key so code without a BuildContext (e.g. the FCM
/// push handler in core/push_notification_service.dart) can still drive
/// navigation -- deep-linking a notification tap straight to its scan.
final rootNavigatorKey = GlobalKey<NavigatorState>();

final routerProvider = Provider<GoRouter>((ref) {
  return GoRouter(
    navigatorKey: rootNavigatorKey,
    initialLocation: '/scans',
    refreshListenable: _AuthListenable(ref),
    redirect: (context, state) {
      final authState = ref.read(authProvider);
      final loggedIn = authState is AuthLoggedIn;
      final loc = state.matchedLocation;
      // Pages reachable without a session (login + registration + password recovery + one-time setup).
      final onPublicPage =
          loc == '/login' || loc == '/register' || loc == '/forgot-password' || loc == '/setup';

      if (authState is AuthUnknown) return '/login';
      if (!loggedIn && !onPublicPage) return '/login';
      if (loggedIn && onPublicPage) return '/scans';

      if (authState case AuthLoggedIn loggedInState) {
        final role = loggedInState.user.role;
        // Admin-only routes: bounce non-admins (analysts) back to scans.
        if ((loc.startsWith('/admin') || loc == '/audit-log') &&
            role != 'admin') {
          return '/scans';
        }
      }

      return null;
    },
    routes: [
      GoRoute(path: '/login', builder: (context, state) => const LoginScreen()),
      GoRoute(path: '/register', builder: (context, state) => const RegisterScreen()),
      GoRoute(path: '/setup', builder: (context, state) => const SetupScreen()),
      GoRoute(path: '/forgot-password', builder: (context, state) => const ForgotPasswordScreen()),
      GoRoute(path: '/admin/organization', builder: (context, state) => const OrganizationScreen()),
      GoRoute(path: '/dashboard', builder: (context, state) => const DashboardScreen()),
      GoRoute(path: '/scans', builder: (context, state) => const ScanListScreen()),
      GoRoute(path: '/overview', builder: (context, state) => const NetworkActivityScreen()),
      GoRoute(path: '/admin/departments', builder: (context, state) => const DepartmentsScreen()),
      GoRoute(path: '/scans/new', builder: (context, state) => const NewScanScreen()),
      GoRoute(path: '/schedules', builder: (context, state) => const ScheduledScansScreen()),
      GoRoute(path: '/notifications', builder: (context, state) => const NotificationsScreen()),
      GoRoute(path: '/profile', builder: (context, state) => const ProfileScreen()),
      GoRoute(path: '/audit-log', builder: (context, state) => const AuditLogScreen()),
      GoRoute(path: '/admin/users', builder: (context, state) => const AdminUsersScreen()),
      GoRoute(
        path: '/scans/:scanId',
        builder: (context, state) => ScanStatusScreen(scanId: state.pathParameters['scanId']!),
      ),
      GoRoute(
        path: '/scans/:scanId/remediations',
        builder: (context, state) => RemediationListScreen(scanId: state.pathParameters['scanId']!),
      ),
      GoRoute(
        path: '/remediations/:remediationId',
        builder: (context, state) =>
            RemediationApprovalScreen(remediationId: state.pathParameters['remediationId']!),
      ),
      GoRoute(
        path: '/scans/:scanId/vulnerabilities/:vulnId',
        builder: (context, state) => VulnerabilityDetailScreen(
          scanId: state.pathParameters['scanId']!,
          vulnId: state.pathParameters['vulnId']!,
        ),
      ),
    ],
  );
});

/// Bridges Riverpod's authProvider into a Listenable go_router can
/// watch, so a login/logout triggers `redirect` to re-run immediately
/// instead of only on the next navigation.
class _AuthListenable extends ChangeNotifier {
  _AuthListenable(this._ref) {
    _ref.listen(authProvider, (_, __) => notifyListeners());
  }
  final Ref _ref;
}
