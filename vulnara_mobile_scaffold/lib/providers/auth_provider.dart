// providers/auth_provider.dart -- session state for the whole app.
// router.dart reads `authProvider` to decide login-screen vs. app-shell
// redirects; ApiClient.onSessionExpired (wired in build()) routes back
// to logged-out state the moment a refresh fails anywhere in the app,
// not just on a manual logout tap.

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/api_exception.dart';
import '../models/user.dart';
import 'core_providers.dart';

sealed class AuthState {
  const AuthState();
}

class AuthUnknown extends AuthState {
  const AuthUnknown();
}

class AuthLoggedOut extends AuthState {
  const AuthLoggedOut({this.error});
  final String? error;
}

class AuthLoggingIn extends AuthState {
  const AuthLoggingIn();
}

class AuthLoggedIn extends AuthState {
  const AuthLoggedIn(this.user);
  final User user;
}

class AuthNotifier extends StateNotifier<AuthState> {
  AuthNotifier(this._ref) : super(const AuthUnknown()) {
    _ref.read(apiClientProvider).onSessionExpired = () {
      state = const AuthLoggedOut(error: 'Your session expired -- please sign in again.');
    };
    _tryRestoreSession();
  }

  final Ref _ref;

  Future<void> _tryRestoreSession() async {
    final storage = _ref.read(secureStorageProvider);
    if (!await storage.hasSession) {
      state = const AuthLoggedOut();
      return;
    }
    try {
      final user = await _ref.read(authRepositoryProvider).me();
      state = AuthLoggedIn(user);
      await _initPush();
    } catch (_) {
      await storage.clearTokens();
      state = const AuthLoggedOut();
    }
  }

  Future<void> login({required String email, required String password}) async {
    state = const AuthLoggingIn();
    try {
      final result = await _ref.read(authRepositoryProvider).login(email: email, password: password);
      await _ref.read(secureStorageProvider).saveTokens(
            accessToken: result.accessToken,
            refreshToken: result.refreshToken,
          );
      state = AuthLoggedIn(result.user);
      await _initPush();
    } on ApiException catch (e) {
      state = AuthLoggedOut(error: e.message);
    }
  }

  /// Registers a new analyst account via POST /auth/register, then signs in
  /// automatically. Returns null on success or an error message on failure.
  Future<String?> register({
    required String fullName,
    required String email,
    required String password,
  }) async {
    try {
      await _ref.read(authRepositoryProvider).register(
            email: email,
            password: password,
            fullName: fullName,
          );
      await login(email: email, password: password);
      if (state case AuthLoggedOut(:final error)) {
        return error ?? 'Account created — please sign in.';
      }
      return null;
    } on ApiException catch (e) {
      return e.message;
    } catch (e) {
      return e.toString();
    }
  }

  /// Wires push-notification handling (idempotent) and registers this
  /// device's FCM token. Failures here must never break login, so the
  /// whole thing is best-effort.
  Future<void> _initPush() async {
    try {
      final push = _ref.read(pushNotificationServiceProvider);
      await push.initialize();
      await push.registerDevice();
    } catch (_) {
      // Firebase/FCM unavailable (e.g. no Google Play services) -- the
      // rest of the app works fine without push.
    }
  }

  Future<void> logout() async {
    final storage = _ref.read(secureStorageProvider);
    final refreshToken = await storage.refreshToken;
    try {
      if (refreshToken != null) {
        await _ref.read(authRepositoryProvider).logout(refreshToken);
      }
    } finally {
      // Local logout must always complete. A transient backend failure must
      // not leave a user authenticated after they explicitly log out.
      await storage.clearTokens();
      state = const AuthLoggedOut();
    }
  }

  /// Update the user's profile (name / email / password). Returns null on
  /// success or an error message string on failure.
  Future<String?> updateProfile({
    String? fullName,
    String? email,
    String? currentPassword,
    String? newPassword,
  }) async {
    try {
      final updated = await _ref.read(authRepositoryProvider).updateProfile(
            fullName: fullName,
            email: email,
            currentPassword: currentPassword,
            newPassword: newPassword,
          );
      state = AuthLoggedIn(updated);
      return null; // success
    } on ApiException catch (e) {
      return e.message;
    } catch (e) {
      return e.toString();
    }
  }
}

final authProvider = StateNotifierProvider<AuthNotifier, AuthState>((ref) => AuthNotifier(ref));
