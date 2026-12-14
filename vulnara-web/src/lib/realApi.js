import { http, TOKEN_KEY, WS_BASE_URL } from "./httpClient";

// Mirrors mockApi.js function-for-function so lib/api.js can switch
// between the two transports with zero changes to any page/component.

async function login({ email, password }) {
  const { data } = await http.post("/auth/login", { email, password });
  localStorage.setItem(TOKEN_KEY, data.access_token);
  if (data.refresh_token) localStorage.setItem("vulnara_refresh_token", data.refresh_token);
  return data;
}

async function register({ email, password, full_name, role }) {
  const { data } = await http.post("/auth/register", { email, password, full_name, role });
  return data;
}

async function me() {
  const { data } = await http.get("/auth/me");
  return data;
}

async function getOverview() {
  const { data } = await http.get("/overview");
  return data;
}

async function scoreRisk(features) {
  const { data } = await http.post("/ml/risk-score", features);
  return data;
}

// Combined trained-model verdict for one finding: exploit priority +
// genuine-vulnerability detection + recommended patch technique.
async function analyzeVuln(features) {
  const { data } = await http.post("/ml/analyze", features);
  return data;
}

async function getScanDiff(scanId) {
  const { data } = await http.get(`/scans/${scanId}/diff`);
  return data;
}

async function listSchedules() {
  const { data } = await http.get("/schedules");
  return data;
}

async function createSchedule(payload) {
  const { data } = await http.post("/schedules", payload);
  return data;
}

async function toggleSchedule(scheduleId, enabled) {
  const { data } = await http.patch(`/schedules/${scheduleId}`, { enabled });
  return data;
}

async function deleteSchedule(scheduleId) {
  await http.delete(`/schedules/${scheduleId}`);
}

async function listDepartments() {
  const { data } = await http.get("/departments");
  return data;
}

async function createDepartment(payload) {
  const { data } = await http.post("/admin/departments", payload);
  return data;
}

async function deleteDepartment(departmentId) {
  await http.delete(`/admin/departments/${departmentId}`);
}

async function assignUserDepartment(userId, departmentId) {
  const { data } = await http.patch(`/admin/users/${userId}/department`, { department_id: departmentId });
  return data;
}

async function forgotPassword(email) {
  const { data } = await http.post("/auth/forgot-password", { email });
  return data;
}

async function resetPassword(token, new_password) {
  const { data } = await http.post("/auth/reset-password", { token, new_password });
  return data;
}

async function logout() {
  const refresh_token = localStorage.getItem("vulnara_refresh_token");
  try {
    if (refresh_token) await http.post("/auth/logout", { refresh_token });
  } finally {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem("vulnara_refresh_token");
  }
}

async function listScans(params = {}) {
  const { data } = await http.get("/scans", { params });
  return Array.isArray(data) ? { items: data } : data;
}

async function createScan(payload) {
  const { data } = await http.post("/scans", payload);
  return data;
}

async function getScan(scanId) {
  const { data } = await http.get(`/scans/${scanId}`);
  return data;
}

async function cancelScan(scanId) {
  const { data } = await http.post(`/scans/${scanId}/cancel`);
  return data;
}

async function listVulnerabilities(scanId, filters = {}) {
  const params = { ...filters };
  if (Array.isArray(params.severity)) params.severity = params.severity.join(",");
  const { data } = await http.get(`/scans/${scanId}/vulnerabilities`, { params });
  return Array.isArray(data) ? { items: data } : data;
}

async function getVulnerability(vulnId) {
  const { data } = await http.get(`/vulnerabilities/${vulnId}`);
  return data;
}

async function updateVulnerability(vulnId, payload) {
  const { data } = await http.patch(`/vulnerabilities/${vulnId}`, payload);
  return data;
}

async function listThreatLogs(scanId, filters = {}) {
  const { data } = await http.get(`/scans/${scanId}/threat-logs`, { params: filters });
  return Array.isArray(data) ? { items: data } : data;
}

async function createRemediation(vulnId, payload) {
  const { data } = await http.post(`/vulnerabilities/${vulnId}/remediations`, payload);
  return data;
}

async function getRemediation(remId) {
  const { data } = await http.get(`/remediations/${remId}`);
  return data;
}

// Not in the original API contract as a global endpoint (contract only
// defines per-scan listing at 5.3) — used for the cross-scan remediation
// queue page. Falls back to fetching per-scan if your backend doesn't
// expose this; adjust to match whatever you implement.
async function listAllRemediations(filters = {}) {
  const { data } = await http.get("/remediations", { params: filters });
  return Array.isArray(data) ? { items: data } : data;
}

async function listScanRemediations(scanId, filters = {}) {
  const { data } = await http.get(`/scans/${scanId}/remediations`, { params: filters });
  return Array.isArray(data) ? { items: data } : data;
}

async function approveRemediation(remId) {
  const { data } = await http.post(`/remediations/${remId}/approve`);
  return data;
}

async function rejectRemediation(remId, reason) {
  const { data } = await http.post(`/remediations/${remId}/reject`, { reason });
  return data;
}

async function markExecuted(remId) {
  const { data } = await http.post(`/remediations/${remId}/mark-executed`);
  return data;
}

async function listConfig() {
  const { data } = await http.get("/admin/config");
  return data;
}

async function updateConfig(key, value) {
  const { data } = await http.patch(`/admin/config/${key}`, { config_value: value });
  return data;
}

async function listCveDefs(filters = {}) {
  const { data } = await http.get("/admin/cve-definitions", { params: filters });
  return Array.isArray(data) ? { items: data } : data;
}

async function syncCveDefs() {
  const { data } = await http.post("/admin/cve-definitions/sync", {});
  return data;
}

// Real WebSocket connection per API contract section 7.
// Returns an unsubscribe function, matching mockApi's connectScanSocket signature.
function connectScanSocket(scanId, onMessage) {
  const token = localStorage.getItem(TOKEN_KEY) || "";
  const socket = new WebSocket(`${WS_BASE_URL}/ws/scans/${scanId}?token=${encodeURIComponent(token)}`);

  socket.onmessage = (evt) => {
    try {
      const parsed = JSON.parse(evt.data);
      if (parsed.event === "pong") return;
      onMessage(parsed);
    } catch {
      // ignore malformed frames
    }
  };

  const heartbeat = setInterval(() => {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ event: "ping" }));
  }, 20000);

  return () => {
    clearInterval(heartbeat);
    socket.close();
  };
}

async function updateProfile(payload) {
  const { data } = await http.patch("/auth/me", payload);
  return data;
}

async function listUsers() {
  const { data } = await http.get("/admin/users");
  return data;
}

async function getUserScans(userId) {
  const { data } = await http.get(`/admin/users/${userId}/scans`);
  return data;
}

async function toggleUserActive(userId, isActive) {
  const { data } = await http.patch(`/admin/users/${userId}`, { is_active: isActive });
  return data;
}

// ── Employees (admin-managed user accounts) ──────────────────────────────────
async function createUser(payload) {
  // payload: { email, full_name, role, temp_password, department_id?, designation?, phone?, joining_date? }
  const { data } = await http.post("/auth/users", payload);
  return data;
}

async function updateUser(userId, payload) {
  // payload: any subset of { full_name, role, is_active, department_id, designation, phone, joining_date }
  const { data } = await http.patch(`/admin/users/${userId}`, payload);
  return data;
}

// ── Organization (single-org onboarding + profile) ───────────────────────────
async function getOrganization() {
  const { data } = await http.get("/organization");
  return data; // { is_setup, organization }
}

async function setupOrganization(payload) {
  const { data } = await http.post("/organization/setup", payload);
  return data;
}

async function updateOrganization(payload) {
  const { data } = await http.put("/organization", payload);
  return data;
}

export const realApi = {
  login,
  register,
  me,
  forgotPassword,
  resetPassword,
  getOverview,
  scoreRisk,
  analyzeVuln,
  getScanDiff,
  listSchedules,
  createSchedule,
  toggleSchedule,
  deleteSchedule,
  listDepartments,
  createDepartment,
  deleteDepartment,
  assignUserDepartment,
  logout,
  updateProfile,
  listScans,
  createScan,
  getScan,
  cancelScan,
  listVulnerabilities,
  getVulnerability,
  updateVulnerability,
  listThreatLogs,
  createRemediation,
  getRemediation,
  listAllRemediations,
  listScanRemediations,
  approveRemediation,
  rejectRemediation,
  markExecuted,
  listConfig,
  updateConfig,
  listCveDefs,
  syncCveDefs,
  connectScanSocket,
  listUsers,
  getUserScans,
  toggleUserActive,
  createUser,
  updateUser,
  getOrganization,
  setupOrganization,
  updateOrganization,
};
