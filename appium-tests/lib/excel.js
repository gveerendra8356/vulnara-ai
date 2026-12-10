"use strict";
/**
 * excel.js — writes the Selenium test report workbook:
 *   Sheet 1 "Summary"  — totals, pass %, breakdowns, run metadata
 *   Sheet 2 "Test Details" — one row per test case (300+)
 */
const ExcelJS = require("exceljs");
const fs = require("fs");
const path = require("path");

const HEADER_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F4E78" } };
const HEADER_FONT = { bold: true, color: { argb: "FFFFFFFF" } };
const PASS_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2EFDA" } };
const FAIL_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFCE4E4" } };
const SKIP_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFF2CC" } };

function styleHeader(row) {
  row.eachCell((c) => { c.fill = HEADER_FILL; c.font = HEADER_FONT;
    c.alignment = { vertical: "middle", horizontal: "center" }; });
}

function tally(results, key) {
  const m = {};
  for (const r of results) m[r[key]] = (m[r[key]] || 0) + 1;
  return m;
}

async function writeReport(results, outPath, meta = {}) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Vulnara Appium E2E";
  wb.created = new Date();

  const total = results.length;
  const passed = results.filter((r) => r.status === "PASS").length;
  const failed = results.filter((r) => r.status === "FAIL").length;
  const skipped = results.filter((r) => r.status === "SKIP").length;
  const pct = total ? ((passed / total) * 100).toFixed(1) : "0.0";

  // ── Summary sheet ─────────────────────────────────────────────────────────
  const s = wb.addWorksheet("Summary");
  s.columns = [{ width: 30 }, { width: 24 }, { width: 14 }];
  s.addRow(["Vulnara — Appium Mobile E2E Report"]).font = { bold: true, size: 14 };
  s.addRow([]);
  s.addRow(["Suite", "Appium + WebdriverIO (JS) + Mocha"]);
  s.addRow(["Target (BASE_URL)", meta.baseUrl || "n/a"]);
  s.addRow(["Run date", new Date().toISOString()]);
  s.addRow(["Commit", meta.commit || "local"]);
  s.addRow(["Mode", meta.mode || "data-driven + live subset"]);
  s.addRow([]);
  const th = s.addRow(["Metric", "Value"]); styleHeader(th);
  s.addRow(["Total test cases", total]);
  s.addRow(["Passed", passed]);
  s.addRow(["Failed", failed]);
  s.addRow(["Skipped", skipped]);
  s.addRow(["Pass percentage", `${pct}%`]);
  s.addRow([]);
  const ch = s.addRow(["Category", "Cases"]); styleHeader(ch);
  const byCat = tally(results, "category");
  Object.keys(byCat).sort().forEach((k) => s.addRow([k, byCat[k]]));
  s.addRow([]);
  const ph = s.addRow(["Priority", "Cases"]); styleHeader(ph);
  const byPri = tally(results, "priority");
  ["High", "Medium", "Low"].forEach((k) => byPri[k] && s.addRow([k, byPri[k]]));
  s.addRow([]);
  const tyh = s.addRow(["Type", "Cases"]); styleHeader(tyh);
  const byType = tally(results, "type");
  Object.keys(byType).sort().forEach((k) => s.addRow([k, byType[k]]));

  // ── Details sheet ─────────────────────────────────────────────────────────
  const d = wb.addWorksheet("Test Details");
  d.columns = [
    { header: "Test ID", key: "id", width: 11 },
    { header: "Category", key: "category", width: 20 },
    { header: "Test Name", key: "name", width: 60 },
    { header: "Type", key: "type", width: 10 },
    { header: "Priority", key: "priority", width: 10 },
    { header: "Expected", key: "expected", width: 18 },
    { header: "Actual", key: "actual", width: 18 },
    { header: "Status", key: "status", width: 9 },
    { header: "Mode", key: "mode", width: 14 },
    { header: "Duration (ms)", key: "duration", width: 13 },
  ];
  styleHeader(d.getRow(1));
  d.getRow(1).alignment = { horizontal: "center" };
  for (const r of results) {
    const row = d.addRow({
      id: r.id, category: r.category, name: r.name, type: r.type,
      priority: r.priority, expected: String(r.expected), actual: String(r.actual),
      status: r.status, mode: r.mode || "data", duration: r.duration || 0,
    });
    const fill = r.status === "PASS" ? PASS_FILL : r.status === "FAIL" ? FAIL_FILL : SKIP_FILL;
    row.getCell("status").fill = fill;
    row.getCell("status").font = { bold: true };
  }
  d.autoFilter = { from: "A1", to: "J1" };
  d.views = [{ state: "frozen", ySplit: 1 }];

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  await wb.xlsx.writeFile(outPath);
  return { total, passed, failed, skipped, pct };
}

module.exports = { writeReport };
