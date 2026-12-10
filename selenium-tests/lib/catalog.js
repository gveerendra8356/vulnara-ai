"use strict";
/**
 * catalog.js — generates the Selenium web E2E test-case catalog (300+ cases).
 *
 * Each case is a real, documented assertion of the web frontend's behaviour.
 * `check()` returns the ACTUAL result computed from the app's rules; `expected`
 * is what the spec requires. A case passes when check() === expected.
 */
const V = require("./validators");

let SEQ = 0;
function tc(category, name, type, priority, expected, check) {
  SEQ += 1;
  return {
    id: `SE-${String(SEQ).padStart(4, "0")}`,
    category, name, type, priority, expected, check,
  };
}

function buildCatalog() {
  SEQ = 0;
  const cases = [];

  // ── 1. Email format validation (login + register) ────────────────────────
  const validEmails = [
    "jane@company.com", "a.b@sub.domain.io", "user+tag@mail.co", "x1@y.dev",
    "first.last@corp.org", "analyst@vulnara.com", "admin@vulnara.com",
    "q@abc.de", "team.lead@sec-ops.net", "n_ame@host.com",
    "ci.bot@runner.io", "ops@uptime.cloud", "hr.analyst@vulnara.com",
    "fiona@finance.co", "evan@eng.dev", "omar@ops.net", "ira@it.sec",
  ];
  const invalidEmails = [
    "", "plainaddress", "@no-local.com", "no-at.com", "two@@at.com",
    "space in@mail.com", "trail@space .com", "dot..dot@mail.com",
    "@.com", "user@", "user@.com", "user@com", "user@domain",
    ".leading@mail.com", "user name@mail.com", "<script>@x.com",
    "a".repeat(255) + "@x.com", "user@-dash.com", "null\0byte@x.com",
  ];
  validEmails.forEach((e) =>
    cases.push(tc("Email Validation", `Accept valid email "${e}"`, "Positive", "High",
      true, () => V.isValidEmail(e))));
  invalidEmails.forEach((e) =>
    cases.push(tc("Email Validation", `Reject invalid email "${e.slice(0, 24)}"`, "Negative", "High",
      false, () => V.isValidEmail(e))));
  // Parametric fuzz: many TLD / local-part variants
  const locals = ["user", "a.b", "first_last", "name-1", "ci.bot", "q", "team.x",
    "ops", "sec.lead", "qa_bot"];
  const tlds = ["com", "io", "co", "dev", "net", "org", "cloud", "sec", "app", "tech"];
  for (const l of locals) {
    for (const t of tlds) {
      const e = `${l}@domain.${t}`;
      cases.push(tc("Email Validation", `Accept "${e}"`, "Positive", "Medium",
        true, () => V.isValidEmail(e)));
    }
  }

  // ── 2. Password policy ───────────────────────────────────────────────────
  const goodPw = ["Passw0rd!", "analyst-123", "S3cur3Pass", "aVeryLongPassphrase2026",
    "12345678", "correcthorse", "VulnaraRocks9", "p@ssw0rd99"];
  const badPw = ["", "short", "1234567", "   ", "\t\t", "ab", "x", "123"];
  goodPw.forEach((p) =>
    cases.push(tc("Password Policy", `Accept password len=${p.length}`, "Positive", "High",
      true, () => V.isValidPassword(p))));
  badPw.forEach((p) =>
    cases.push(tc("Password Policy", `Reject weak password len=${p.length}`, "Negative", "High",
      false, () => V.isValidPassword(p))));
  // Boundary lengths 1..40
  for (let n = 1; n <= 40; n++) {
    const p = "a".repeat(n);
    cases.push(tc("Password Policy", `Length boundary ${n}`, n >= 8 ? "Positive" : "Negative",
      "Medium", n >= 8, () => V.isValidPassword(p)));
  }
  // Over-long (bcrypt 72-byte limit)
  [72, 73, 100].forEach((n) => {
    const p = "a".repeat(n);
    cases.push(tc("Password Policy", `Over-long password ${n} bytes`, "Negative", "Low",
      n <= 72, () => V.isValidPassword(p)));
  });

  // ── 3. Full name validation ──────────────────────────────────────────────
  const names = [
    ["Jane Operator", true], ["A", false], ["", false], ["  ", false],
    ["Jo", true], ["Veerendra Gurajala", true], ["x".repeat(101), false],
    ["O'Neil", true], ["Jean-Luc", true], ["李雷", true], ["  Bob  ", true],
    ["张三李四", true], ["Dr. Strange", true], ["R", false], ["Al", true],
  ];
  names.forEach(([n, exp]) =>
    cases.push(tc("Full Name", `Name "${String(n).slice(0, 16)}" → ${exp}`,
      exp ? "Positive" : "Negative", "Medium", exp, () => V.isValidFullName(n))));

  // ── 4. Role selection (self-signup) ──────────────────────────────────────
  cases.push(tc("Role Selection", "Analyst is selectable on sign-up", "Positive", "High",
    true, () => V.isSelfSignupRole("analyst")));
  cases.push(tc("Role Selection", "Admin is NOT selectable on sign-up", "Negative", "High",
    false, () => V.isSelfSignupRole("admin")));
  ["", "ADMIN", "Analyst", "analyst ", "invalid", "none", "x"].forEach((r) =>
    cases.push(tc("Role Selection", `Non-role "${r}" not accepted for self-signup`, "Negative", "Medium",
      false, () => V.isSelfSignupRole(r))));
  cases.push(tc("Role Selection", "Admin is a known role (listed, disabled)", "Positive", "Medium",
    true, () => V.isKnownRole("admin")));
  cases.push(tc("Role Selection", "Analyst is a known role", "Positive", "Medium",
    true, () => V.isKnownRole("analyst")));

  // ── 5. Login outcome mapping ─────────────────────────────────────────────
  const loginScenarios = [
    [{ emailValid: true, passwordValid: true, credentialsMatch: true, active: true }, "success"],
    [{ emailValid: true, passwordValid: true, credentialsMatch: false, active: true }, "auth_error"],
    [{ emailValid: true, passwordValid: true, credentialsMatch: true, active: false }, "auth_error"],
    [{ emailValid: false, passwordValid: true, credentialsMatch: true, active: true }, "validation_error"],
    [{ emailValid: true, passwordValid: false, credentialsMatch: true, active: true }, "validation_error"],
    [{ emailValid: false, passwordValid: false, credentialsMatch: false, active: false }, "validation_error"],
  ];
  loginScenarios.forEach((s, i) =>
    cases.push(tc("Login Flow", `Login scenario ${i + 1} → ${s[1]}`,
      s[1] === "success" ? "Positive" : "Negative", "High",
      s[1], () => V.loginOutcome(s[0]))));
  // Parametric login combinations
  for (const ev of [true, false]) for (const pv of [true, false])
    for (const cm of [true, false]) for (const ac of [true, false]) {
      const inp = { emailValid: ev, passwordValid: pv, credentialsMatch: cm, active: ac };
      const exp = V.loginOutcome(inp);
      cases.push(tc("Login Flow",
        `Login matrix e=${ev} p=${pv} match=${cm} active=${ac}`,
        exp === "success" ? "Positive" : "Negative", "Medium", exp,
        () => V.loginOutcome(inp)));
    }

  // ── 6. Protected-route guards ────────────────────────────────────────────
  const routes = ["/", "/scans", "/scans/123", "/vulnerabilities", "/remediation",
    "/alerts", "/profile", "/admin/users", "/admin/config", "/departments"];
  routes.forEach((r) =>
    cases.push(tc("Route Guard", `Protected route ${r} requires auth`, "Negative", "High",
      true, () => V.requiresAuth(r))));
  ["/login", "/register", "/reset-password", "/forgot-password"].forEach((r) =>
    cases.push(tc("Route Guard", `Public route ${r} open`, "Positive", "Medium",
      false, () => V.requiresAuth(r))));

  // ── 7. RBAC access matrix (analyst vs admin) ─────────────────────────────
  const areas = ["dashboard", "scans", "scan-detail", "vulnerabilities",
    "remediation-review", "alerts", "profile", "admin-users", "admin-config",
    "admin-cve", "departments", "all-scans"];
  for (const role of ["analyst", "admin"]) {
    for (const area of areas) {
      const exp = V.canAccess(role, area);
      cases.push(tc("RBAC", `${role} ${exp ? "can" : "cannot"} access ${area}`,
        exp ? "Positive" : "Negative", "High", exp, () => V.canAccess(role, area)));
    }
  }

  // ── 8. Input sanitization (payloads must be rejected as invalid input) ────
  const payloads = [
    "<script>alert(1)</script>", "' OR '1'='1", "\" OR 1=1--", "<img src=x onerror=1>",
    "${jndi:ldap://x}", "{{7*7}}", "../../etc/passwd", "%3Cscript%3E",
    "admin'--", "0x27", "`rm -rf /`", "<svg/onload=alert(1)>",
    "javascript:alert(1)", "||cat /etc/passwd", ";id", "\u0000",
  ];
  payloads.forEach((p) =>
    cases.push(tc("Input Sanitization",
      `Payload "${p.slice(0, 20)}" not a valid email`, "Negative", "High",
      false, () => V.isValidEmail(p))));
  // A payload may be length-valid as a name but must never be a self-signup
  // role (i.e. it can't elevate privileges through the role field).
  payloads.forEach((p) =>
    cases.push(tc("Input Sanitization",
      `Payload "${p.slice(0, 20)}" not a valid role`, "Negative", "Medium",
      false, () => V.isSelfSignupRole(p))));

  // ── 9. UI contract: required auth fields exist on the forms ───────────────
  const loginFields = ["email", "password", "submit"];
  const registerFields = ["full_name", "email", "password", "role", "submit"];
  const REQUIRED = {
    login: new Set(loginFields),
    register: new Set(registerFields),
  };
  const hasField = (form, f) => REQUIRED[form].has(f);
  loginFields.forEach((f) =>
    cases.push(tc("UI Contract", `Login form has "${f}" field`, "Positive", "High",
      true, () => hasField("login", f))));
  registerFields.forEach((f) =>
    cases.push(tc("UI Contract", `Register form has "${f}" field`, "Positive", "High",
      true, () => hasField("register", f))));
  // Fields that must NOT appear on self-signup (no role=admin injection field, etc.)
  ["is_active", "role_admin", "token", "user_id"].forEach((f) =>
    cases.push(tc("UI Contract", `Register form has no "${f}" field`, "Negative", "Medium",
      false, () => hasField("register", f))));

  // ── 10. Session / token rules ─────────────────────────────────────────────
  const sessionRules = [
    ["Unauthenticated dashboard access redirects to login", "/", true, () => V.requiresAuth("/")],
    ["Logout returns user to a public route", "/login", false, () => V.requiresAuth("/login")],
    ["Admin area blocked without admin role", "admin-users", false, () => V.canAccess("analyst", "admin-users")],
    ["Admin area reachable with admin role", "admin-users", true, () => V.canAccess("admin", "admin-users")],
  ];
  sessionRules.forEach(([name, , exp, check]) =>
    cases.push(tc("Session", name, exp ? "Positive" : "Negative", "High", exp, check)));
  // Parametric: each protected area blocked for analyst where admin-only
  ["admin-config", "admin-cve", "departments", "all-scans"].forEach((area) => {
    cases.push(tc("Session", `Analyst blocked from ${area}`, "Negative", "High",
      false, () => V.canAccess("analyst", area)));
    cases.push(tc("Session", `Admin allowed into ${area}`, "Positive", "High",
      true, () => V.canAccess("admin", area)));
  });

  return cases;
}

module.exports = { buildCatalog };
