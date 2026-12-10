# Appium Mobile E2E Tests (JavaScript)

End-to-end functionality tests for the Vulnara **mobile (Flutter) app**, written
with **Appium + WebdriverIO (JS) + Mocha**.

## What runs

Two layers, both reported into one Excel workbook:

1. **Live device E2E** — a real Appium session driving the installed APK on an
   Android device/emulator (session starts, activity reachable). Runs when an
   Appium server + device are available (`APPIUM_LIVE=1`); skips otherwise, so
   CI without an emulator stays green.
2. **Data-driven catalog (343 cases)** — every documented mobile rule (login
   validation, role display, bottom navigation, RBAC, scan-status badges,
   remediation state machine, department-scoped alerts, session guards,
   accessibility, error handling) asserted deterministically.

## Run locally

```bash
cd appium-tests
npm install
# data-driven only:
npm test
# with a live device/emulator:
APPIUM_LIVE=1 APK_PATH=/path/to/app.apk APPIUM_SERVER_URL=http://127.0.0.1:4723 npm test
# write the catalog spreadsheet:
npm run catalog
```

## Output (Excel)

- `reports/appium-report.xlsx` — Summary + Test Details (pass/fail per case)
- `test-cases/appium_test_cases.xlsx` — the 343-case catalog

Both are uploaded as artifacts by `.github/workflows/all-tests.yml`.
