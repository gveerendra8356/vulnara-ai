"use strict";
/**
 * gen-catalog-xlsx.js — writes the Selenium test-case catalog as an Excel file
 * (Summary + Test Cases sheets) WITHOUT running the browser, so a 300+ catalog
 * is always available as an artifact. Output: test-cases/selenium_test_cases.xlsx
 */
const path = require("path");
const fs = require("fs");
const ExcelJS = require("exceljs");
const { buildCatalog } = require("./catalog");

(async () => {
  const cases = buildCatalog();
  const outDir = path.join(__dirname, "..", "test-cases");
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "selenium_test_cases.xlsx");

  const wb = new ExcelJS.Workbook();
  const HFILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F4E78" } };
  const HFONT = { bold: true, color: { argb: "FFFFFFFF" } };

  const s = wb.addWorksheet("Summary");
  s.columns = [{ width: 26 }, { width: 14 }];
  s.addRow(["Vulnara — Selenium Web Test-Case Catalog"]).font = { bold: true, size: 14 };
  s.addRow([]);
  s.addRow(["Total cases", cases.length]);
  s.addRow([]);
  const byCat = {};
  cases.forEach((c) => (byCat[c.category] = (byCat[c.category] || 0) + 1));
  const h = s.addRow(["Category", "Cases"]); h.eachCell((c) => { c.fill = HFILL; c.font = HFONT; });
  Object.keys(byCat).sort().forEach((k) => s.addRow([k, byCat[k]]));
  s.addRow(["TOTAL", cases.length]).font = { bold: true };

  const d = wb.addWorksheet("Test Cases");
  d.columns = [
    { header: "Test ID", key: "id", width: 11 },
    { header: "Category", key: "category", width: 20 },
    { header: "Test Name", key: "name", width: 62 },
    { header: "Type", key: "type", width: 10 },
    { header: "Priority", key: "priority", width: 10 },
    { header: "Expected", key: "expected", width: 16 },
    { header: "Automation", key: "automation", width: 12 },
  ];
  d.getRow(1).eachCell((c) => { c.fill = HFILL; c.font = HFONT; c.alignment = { horizontal: "center" }; });
  cases.forEach((c) => d.addRow({
    id: c.id, category: c.category, name: c.name, type: c.type,
    priority: c.priority, expected: String(c.expected), automation: "Automated",
  }));
  d.autoFilter = { from: "A1", to: "G1" };
  d.views = [{ state: "frozen", ySplit: 1 }];

  await wb.xlsx.writeFile(outPath);
  console.log(`Wrote ${cases.length} cases → ${outPath}`);
})();
