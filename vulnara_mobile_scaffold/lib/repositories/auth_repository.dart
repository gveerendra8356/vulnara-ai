// repositories/auth_repository.dart -- wraps contract section 1 (Auth).

import 'package:dio/dio.dart';

import '../core/api_client.dart';
import '../models/auth_tokens.dart';
import '../models/user.dart';

class AuthRepository {
  AuthRepository(this._client);

  final ApiClient _client;

  Future<LoginResult> login({required String email, required String password}) async {
    try {
      final response = await _client.dio.post('/auth/login', data: {
        'email': email,
        'password': password,
      });
      return LoginResult.fromJson(response.data as Map<String, dynamic>);
    } on DioException catch (e) {
      throw ApiClient.toApiException(e);
    }
  }

  Future<User> register({
    required String email,
    required String password,
    required String fullName,
  }) async {
    try {
      final response = await _client.dio.post('/auth/register', data: {
        'email': email,
        'password': password,
        'full_name': fullName,
        'role': 'analyst',
      });
      return User.fromJson(response.data as Map<String, dynamic>);
    } on DioException catch (e) {
      throw ApiClient.toApiException(e);
    }
  }

  Future<User> me() async {
    try {
      final response = await _client.dio.get('/auth/me');
      return User.fromJson(response.data as Map<String, dynamic>);
    } on DioException catch (e) {
      throw ApiClient.toApiException(e);
    }
  }

  /// Starts the password-reset flow. The backend always responds generically
  /// (it never reveals whether the email is registered) and, when configured,
  /// emails a one-time reset link that opens the web reset page.
  Future<void> forgotPassword(String email) async {
    try {
      await _client.dio.post('/auth/forgot-password', data: {'email': email});
    } on DioException catch (e) {
      throw ApiClient.toApiException(e);
    }
  }

  Future<void> logout(String refreshToken) async {
    try {
      await _client.dio.post('/auth/logout', data: {'refresh_token': refreshToken});
    } on DioException catch (e) {
      // Logout failing server-side (e.g. token already expired) shouldn't
      // block the client from clearing its own local session -- the
      // caller (auth_provider) clears local tokens regardless.
      if (e.response?.statusCode != 401) rethrow;
    }
  }

  Future<User> updateProfile({
    String? fullName,
    String? email,
    String? currentPassword,
    String? newPassword,
  }) async {
    try {
      final body = <String, dynamic>{};
      if (fullName != null) body['full_name'] = fullName;
      if (email != null) body['email'] = email;
      if (currentPassword != null) body['current_password'] = currentPassword;
      if (newPassword != null) body['new_password'] = newPassword;
      final response = await _client.dio.patch('/auth/me', data: body);
      return User.fromJson(response.data as Map<String, dynamic>);
    } on DioException catch (e) {
      throw ApiClient.toApiException(e);
    }
  }
}

// ── Admin user management ──────────────────────────────────────────────────

class AdminRepository {
  AdminRepository(this._client);
  final ApiClient _client;

  Future<List<Map<String, dynamic>>> listUsers() async {
    try {
      final response = await _client.dio.get('/admin/users');
      return (response.data as List).cast<Map<String, dynamic>>();
    } on DioException catch (e) {
      throw ApiClient.toApiException(e);
    }
  }

  Future<Map<String, dynamic>> getUserScans(String userId) async {
    try {
      final response = await _client.dio.get('/admin/users/$userId/scans');
      return response.data as Map<String, dynamic>;
    } on DioException catch (e) {
      throw ApiClient.toApiException(e);
    }
  }

  Future<Map<String, dynamic>> toggleUserActive(String userId, {required bool isActive}) async {
    try {
      final response = await _client.dio.patch('/admin/users/$userId', data: {'is_active': isActive});
      return response.data as Map<String, dynamic>;
    } on DioException catch (e) {
      throw ApiClient.toApiException(e);
    }
  }

  /// Create an employee (admin only). Role is 'analyst' or 'admin'.
  Future<Map<String, dynamic>> createUser({
    required String email,
    required String fullName,
    required String role,
    required String tempPassword,
    String? departmentId,
    String? designation,
    String? phone,
    String? joiningDate, // ISO yyyy-MM-dd
  }) async {
    try {
      final response = await _client.dio.post('/auth/users', data: {
        'email': email,
        'full_name': fullName,
        'role': role,
        'temp_password': tempPassword,
        if (departmentId != null) 'department_id': departmentId,
        if (designation != null && designation.isNotEmpty) 'designation': designation,
        if (phone != null && phone.isNotEmpty) 'phone': phone,
        if (joiningDate != null && joiningDate.isNotEmpty) 'joining_date': joiningDate,
      });
      return response.data as Map<String, dynamic>;
    } on DioException catch (e) {
      throw ApiClient.toApiException(e);
    }
  }

  /// Edit an employee's role/department/HR details (admin only).
  Future<Map<String, dynamic>> updateUser(
    String userId, {
    String? fullName,
    String? role,
    bool? isActive,
    Object? departmentId = _unset,
    String? designation,
    String? phone,
    String? joiningDate,
  }) async {
    try {
      final body = <String, dynamic>{};
      if (fullName != null) body['full_name'] = fullName;
      if (role != null) body['role'] = role;
      if (isActive != null) body['is_active'] = isActive;
      if (!identical(departmentId, _unset)) body['department_id'] = departmentId;
      if (designation != null) body['designation'] = designation;
      if (phone != null) body['phone'] = phone;
      if (joiningDate != null) body['joining_date'] = joiningDate;
      final response = await _client.dio.patch('/admin/users/$userId', data: body);
      return response.data as Map<String, dynamic>;
    } on DioException catch (e) {
      throw ApiClient.toApiException(e);
    }
  }
}

/// Sentinel so `departmentId` can distinguish "not provided" from "set to null".
const Object _unset = Object();

