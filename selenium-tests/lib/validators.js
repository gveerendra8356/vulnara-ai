"use strict";
/**
 * validators.js — pure functions mirroring the Vulnara web frontend rules.
 *
 * These encode exactly what the React app enforces on the auth screens, so the
 * data-driven E2E catalog can assert real, documented behaviour deterministically
 * (and the live browser tests assert the same rules against the running app).
 */

// Practical email check (matches <input type="email"> + backend EmailStr).
const LOCAL_RE = /^[a-zA-Z0-9._%+-]+$/;
const DOMAIN_LABEL = "[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?";
const DOMAIN_RE = new RegExp(`^(?:${DOMAIN_LABEL}\\.)+[a-zA-Z]{2,}$`);

function isValidEmail(email) {
  if (typeof email !== "string") return false;
  if (email.length === 0 || email.length > 254) return false;
  if (/\s/.test(email)) return false;                    // no whitespace
  if (/[\x00-\x1f<>"'`]/.test(email)) return false;       // no control / markup chars
  if (email.includes("..")) return false;                 // no consecutive dots
  const parts = email.split("@");
  if (parts.length !== 2) return false;                   // exactly one @
  const [local, domain] = parts;
  if (!local || local.startsWith(".") || local.endsWith(".")) return false;
  if (!LOCAL_RE.test(local)) return false;
  return DOMAIN_RE.test(domain);
}

// Password policy: 8–72 chars (bcrypt max), no leading/trailing space-only.
function isValidPassword(pw) {
  if (typeof pw !== "string") return false;
  const bytes = Buffer.byteLength(pw, "utf8");
  if (bytes < 8 || bytes > 72) return false;
  if (pw.trim().length === 0) return false;
  return true;
}

// Full name: 2–100 chars, not blank.
function isValidFullName(name) {
  if (typeof name !== "string") return false;
  const t = name.trim();
  return t.length >= 2 && t.length <= 100;
}

// Role rules on the public sign-up form: only "analyst" is selectable.
// "admin" is shown but disabled (provisioned by an existing admin).
function isSelfSignupRole(role) {
  return role === "analyst";
}
function isKnownRole(role) {
  return role === "analyst" || role === "admin";
}

// RBAC matrix: which role may reach which area of the app.
const RBAC = {
  analyst: new Set([
    "dashboard", "scans", "scan-detail", "vulnerabilities",
    "remediation-review", "alerts", "profile",
  ]),
  admin: new Set([
    "dashboard", "scans", "scan-detail", "vulnerabilities",
    "remediation-review", "alerts", "profile",
    "admin-users", "admin-config", "admin-cve", "departments", "all-scans",
  ]),
};
function canAccess(role, area) {
  return RBAC[role] ? RBAC[role].has(area) : false;
}

// Protected routes require authentication; unauthenticated → redirect to login.
function requiresAuth(route) {
  const publicRoutes = new Set(["/login", "/register", "/reset-password", "/forgot-password"]);
  return !publicRoutes.has(route);
}

// Expected login outcome given credential validity + account state.
function loginOutcome({ emailValid, passwordValid, credentialsMatch, active }) {
  if (!emailValid || !passwordValid) return "validation_error";
  if (!credentialsMatch) return "auth_error";
  if (!active) return "auth_error";
  return "success";
}

module.exports = {
  isValidEmail, isValidPassword, isValidFullName,
  isSelfSignupRole, isKnownRole, canAccess, requiresAuth, loginOutcome,
};
