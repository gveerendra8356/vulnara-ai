// repositories/organization_repository.dart -- organization security
// overview (admin "network activity") and department management. Mirrors the
// web app's /overview and /departments endpoints.

import 'package:dio/dio.dart';

import '../core/api_client.dart';

class OrganizationRepository {
  OrganizationRepository(this._client);

  final ApiClient _client;

  // ---- Organization profile / onboarding (single-org) ------------------
  /// Public: { is_setup, organization }. Used to decide whether to show the
  /// one-time setup screen and to brand the login screen.
  Future<Map<String, dynamic>> getOrganizationStatus() async {
    try {
      final response = await _client.dio.get('/organization');
      return response.data as Map<String, dynamic>;
    } on DioException catch (e) {
      throw ApiClient.toApiException(e);
    }
  }

  /// One-time onboarding: creates the organization and its first admin.
  Future<Map<String, dynamic>> setupOrganization({
    required String orgName,
    String? domain,
    String? industry,
    required String adminFullName,
    required String adminEmail,
    required String adminPassword,
  }) async {
    try {
      final response = await _client.dio.post('/organization/setup', data: {
        'org_name': orgName,
        if (domain != null && domain.isNotEmpty) 'domain': domain,
        if (industry != null && industry.isNotEmpty) 'industry': industry,
        'admin_full_name': adminFullName,
        'admin_email': adminEmail,
        'admin_password': adminPassword,
      });
      return response.data as Map<String, dynamic>;
    } on DioException catch (e) {
      throw ApiClient.toApiException(e);
    }
  }

  /// Admin: update the organization profile.
  Future<Map<String, dynamic>> updateOrganization({
    String? name,
    String? domain,
    String? industry,
    String? logoUrl,
  }) async {
    try {
      final response = await _client.dio.put('/organization', data: {
        if (name != null) 'name': name,
        'domain': domain,
        'industry': industry,
        'logo_url': logoUrl,
      });
      return response.data as Map<String, dynamic>;
    } on DioException catch (e) {
      throw ApiClient.toApiException(e);
    }
  }

  /// Org-wide (admin) or department-scoped (analyst) security overview:
  /// metrics, discovered assets, recent activity, department breakdown.
  Future<Map<String, dynamic>> getOverview() async {
    try {
      final response = await _client.dio.get('/overview');
      return response.data as Map<String, dynamic>;
    } on DioException catch (e) {
      throw ApiClient.toApiException(e);
    }
  }

  Future<List<Map<String, dynamic>>> listDepartments() async {
    try {
      final response = await _client.dio.get('/departments');
      return (response.data as List).cast<Map<String, dynamic>>();
    } on DioException catch (e) {
      throw ApiClient.toApiException(e);
    }
  }

  Future<void> createDepartment(String name, {String? description}) async {
    try {
      await _client.dio.post('/admin/departments', data: {
        'name': name,
        if (description != null && description.isNotEmpty) 'description': description,
      });
    } on DioException catch (e) {
      throw ApiClient.toApiException(e);
    }
  }

  Future<void> deleteDepartment(String departmentId) async {
    try {
      await _client.dio.delete('/admin/departments/$departmentId');
    } on DioException catch (e) {
      throw ApiClient.toApiException(e);
    }
  }

  Future<void> assignUserDepartment(String userId, String? departmentId) async {
    try {
      await _client.dio.patch('/admin/users/$userId/department', data: {
        'department_id': departmentId,
      });
    } on DioException catch (e) {
      throw ApiClient.toApiException(e);
    }
  }

  /// ML priority predictor: exploit-likelihood score for a finding.
  Future<Map<String, dynamic>> scoreRisk(Map<String, dynamic> features) async {
    try {
      final r = await _client.dio.post('/ml/risk-score', data: features);
      return r.data as Map<String, dynamic>;
    } on DioException catch (e) {
      throw ApiClient.toApiException(e);
    }
  }

  /// Combined trained-model verdict for one finding: exploit priority +
  /// genuine-vulnerability detection + recommended patch technique.
  Future<Map<String, dynamic>> analyzeVuln(Map<String, dynamic> features) async {
    try {
      final r = await _client.dio.post('/ml/analyze', data: features);
      return r.data as Map<String, dynamic>;
    } on DioException catch (e) {
      throw ApiClient.toApiException(e);
    }
  }

  // ---- Scheduled (recurring) scans -------------------------------------
  Future<List<Map<String, dynamic>>> listSchedules() async {
    try {
      final r = await _client.dio.get('/schedules');
      return (r.data as List).cast<Map<String, dynamic>>();
    } on DioException catch (e) {
      throw ApiClient.toApiException(e);
    }
  }

  Future<void> createSchedule({
    required String target,
    required String justification,
    required int intervalMinutes,
    bool activeTesting = false,
  }) async {
    try {
      await _client.dio.post('/schedules', data: {
        'target': target,
        'authorization_confirmed': true,
        'authorization_justification': justification,
        'active_testing_enabled': activeTesting,
        'interval_minutes': intervalMinutes,
      });
    } on DioException catch (e) {
      throw ApiClient.toApiException(e);
    }
  }

  Future<void> toggleSchedule(String scheduleId, bool enabled) async {
    try {
      await _client.dio.patch('/schedules/$scheduleId', data: {'enabled': enabled});
    } on DioException catch (e) {
      throw ApiClient.toApiException(e);
    }
  }

  Future<void> deleteSchedule(String scheduleId) async {
    try {
      await _client.dio.delete('/schedules/$scheduleId');
    } on DioException catch (e) {
      throw ApiClient.toApiException(e);
    }
  }
}
