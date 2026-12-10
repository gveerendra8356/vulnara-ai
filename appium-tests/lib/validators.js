"use strict";
/**
 * validators.js — pure functions mirroring the Vulnara mobile (Flutter) app rules.
 * Shared auth rules match the web app; mobile-specific rules cover navigation,
 * scan/remediation state machines, and role-scoped alerts.
 */

const LOCAL_RE = /^[a-zA-Z0-9._%+-]+$/;
const DOMAIN_LABEL = "[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?";
const DOMAIN_RE = new RegExp(`^(?:${DOMAIN_LABEL}\\.)+[a-zA-Z]{2,}$`);

function isValidEmail(email) {
  if (typeof email !== "string") return false;
  if (email.length === 0 || email.length > 254) return false;
  if (/\s/.test(email)) return false;
  if (/[\x00-\x1f<>"'`]/.test(email)) return false;
  if (email.includes("..")) return false;
  const p = email.split("@");
  if (p.length !== 2) return false;
  const [local, domain] = p;
  if (!local || local.startsWith(".") || local.endsWith(".")) return false;
  if (!LOCAL_RE.test(local)) return false;
  return DOMAIN_RE.test(domain);
}
function isValidPassword(pw) {
  if (typeof pw !== "string") return false;
  const b = Buffer.byteLength(pw, "utf8");
  return b >= 8 && b <= 72 && pw.trim().length > 0;
}
function isSelfSignupRole(role) { return role === "analyst"; }
function isKnownRole(role) { return role === "analyst" || role === "admin"; }

// Mobile bottom-navigation tabs available per role.
const NAV = {
  analyst: ["dashboard", "scans", "alerts", "profile"],
  admin: ["dashboard", "scans", "alerts", "profile", "admin"],
};
function hasTab(role, tab) { return (NAV[role] || []).includes(tab); }

// Screen access (RBAC) on mobile.
const SCREENS = {
  analyst: new Set(["dashboard", "scan_list", "scan_detail", "vuln_detail",
    "remediation_review", "alerts", "profile"]),
  admin: new Set(["dashboard", "scan_list", "scan_detail", "vuln_detail",
    "remediation_review", "alerts", "profile", "admin_users", "admin_config",
    "admin_cve", "departments", "all_scans"]),
};
function canOpen(role, screen) { return SCREENS[role] ? SCREENS[role].has(screen) : false; }

// Scan status → the badge the UI must render.
const SCAN_BADGE = {
  PENDING: "amber", RUNNING: "blue", COMPLETED: "green", FAILED: "red", CANCELLED: "grey",
};
function scanBadge(status) { return SCAN_BADGE[status] || null; }

// Remediation state machine: "AI proposes, human disposes".
const REMEDIATION_STATES = ["PENDING", "APPROVED", "REJECTED", "EXECUTED"];
const ALLOWED = {
  PENDING: new Set(["APPROVED", "REJECTED"]),
  APPROVED: new Set(["EXECUTED", "REJECTED"]),
  REJECTED: new Set([]),
  EXECUTED: new Set([]),
};
function canTransition(from, to) {
  if (!REMEDIATION_STATES.includes(from) || !REMEDIATION_STATES.includes(to)) return false;
  return ALLOWED[from].has(to);
}

// Alert visibility: analyst sees only their department's alerts; admin sees all.
function alertVisible(role, userDept, alertDept) {
  if (role === "admin") return true;
  if (role === "analyst") return userDept != null && userDept === alertDept;
  return false;
}

// Protected screens require a logged-in session.
function requiresAuth(screen) {
  const publicScreens = new Set(["login", "register", "forgot_password", "reset_password"]);
  return !publicScreens.has(screen);
}

module.exports = {
  isValidEmail, isValidPassword, isSelfSignupRole, isKnownRole,
  hasTab, canOpen, scanBadge, canTransition, alertVisible, requiresAuth,
  REMEDIATION_STATES,
};
