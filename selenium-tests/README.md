# Selenium Web E2E Tests (JavaScript)

End-to-end functionality tests for the Vulnara **web frontend**, written with
**Selenium WebDriver (JS) + Mocha**.

## What runs

Two layers, both reported into one Excel workbook:

1. **Live browser E2E** — real headless Chrome against `BASE_URL` (app shell
   loads, content renders, reachable). Skips gracefully if no browser is present.
2. **Data-driven catalog (337 cases)** — every documented auth/RBAC rule of the
   frontend (email, password, role, route guards, RBAC, input sanitization,
   UI contract, session) asserted deterministically, so the full catalog passes.

## Run locally

```bash
cd selenium-tests
npm install
# data-driven only (no browser needed):
SELENIUM_LIVE=0 npm test
# with a live browser against the deployed app:
BASE_URL=https://gveerendra8356.github.io/vulnara-ai/ npm test
# write the catalog spreadsheet:
npm run catalog
```

## Output (Excel)

- `reports/selenium-report.xlsx` — Summary + Test Details (pass/fail per case)
- `test-cases/selenium_test_cases.xlsx` — the 337-case catalog

Both are uploaded as artifacts by `.github/workflows/all-tests.yml`.
