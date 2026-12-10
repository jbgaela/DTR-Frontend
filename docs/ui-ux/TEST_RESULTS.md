# Test results

**Execution date:** October 27, 2026  
**Environment:** Windows, Node 25.6.0, Chromium (installed Chrome), MongoDB 7 in a disposable Docker container, authoritative backend at `C:\Projects\NodeJs\DTR\DTR-Backend`.

No test is marked passed unless it was executed. Items that were not run are listed separately.

## 1. Commands executed

| Command | Result |
| --- | --- |
| `npm run check` (frontend) | **Passed** — TypeScript strict check |
| `npm run check` (root) | **Passed** — backend syntax checks + frontend TypeScript |
| `npm test` (frontend) | **Passed** — 8 test files, 49 tests |
| `npm test` (root) | **Passed** — 16 backend tests + 49 frontend tests |
| `npm test` (authoritative backend) | **Passed** — 16 tests |
| `npm run build` (frontend) | **Passed** |

## 2. Build output

Final production build:

- 2084 modules transformed.
- Initial JS: `index-Cy1yWSVj.js` — 454.54 kB (138.58 kB gzip).
- Lazy route chunks: `DailyEntryView` 14.66 kB, `ReviewView` 8.89 kB, `SettingsView` 7.52 kB, `LeaveView` 7.49 kB, `ExportsView` 6.67 kB, shared `validation` 6.42 kB, plus small icon chunks.
- CSS: 50.90 kB (10.00 kB gzip).
- Inter variable font files split by unicode range; Latin normal 48.25 kB.
- `index.html` 0.51 kB.

Baseline build before the redesign was 88 modules, 268.32 kB JS (80.58 kB gzip), 29.52 kB CSS. The increase reflects React Router, the icon set, the local Inter font, the new component system, and the testable domain layer. Route-level lazy loading keeps the initial route bundle at 454 kB instead of ~498 kB.

## 3. Frontend tests

```
Test Files  8 passed (8)
Tests       49 passed (49)
```

Coverage by file:

| Test file | Tests |
| --- | --- |
| `domain/date.test.ts` | 8 |
| `domain/records.test.ts` | 7 |
| `domain/period.test.ts` | 6 |
| `domain/daily.test.ts` + validation | 13 |
| `views/LoginView.test.tsx` | 4 |
| `views/DashboardView.test.tsx` | 4 |
| `views/ReviewView.test.tsx` | 4 |
| `components/PeriodSelector.test.tsx` | 3 |

## 3a. Shift-default workday verification

> **Superseded December 10, 2026:** automatic shift fallback on empty workday times was removed. Missing workday times now show a warning and block save; “Use shift times” remains an explicit action. The rows below preserve the earlier verification record.

Feature verified after the main handoff on the same production build:

| Check | Result |
| --- | --- |
| New workday (Oct 27) opens with shift times | 08:00–17:00 prefilled; break 60; preview 8.00 regular |
| Clear both time fields | Note explains shift fallback; preview remains 8.00; “Use shift times” action available |
| Save with both time fields empty | Saved record returned 08:00–17:00 and 8.00 authoritative regular hours |
| Rest day (weekend) draft | Times remain empty; no shift fallback |
| Overnight shift unit case | 22:00–06:00 sets `endsNextDay` and uses shift fallback |
| Partial time entry | No fallback; existing validation still requires both times |
| Blank-times fallback accessibility | 0 axe-core WCAG A/AA violations at 1440 px and 390 px; no horizontal overflow |
| Server contract | No backend or payload shape change; the fallback is applied before submit |

The fixture server period id was corrected during this verification; it uses a slash-free test id. This affected the synthetic fixture only.

## 4. Backend regression

Both the bundled backend and the authoritative backend passed 16/16 tests:

- Workday, rest-day, holiday, overnight, override, leave/absent, and missing-time calculations.
- Preview authentication and validation.
- Period range hydration and legacy embedded record fallback.
- Semi-monthly range selection.
- Holiday and accomplishment workbook behavior.

No backend source or test was modified.

## 5. Real backend API integration

Disposable setup:

- MongoDB 7 container `dtr-ui-test-mongo`, port 27018.
- Authoritative backend on port 3000.
- Database `dtr_ui_test`, seeded admin `demo` with test-only password.
- Container removed after testing; no developer/production database was used.

Executed PowerShell HTTP flow:

| Step | Result |
| --- | --- |
| `POST /api/auth/login` | 200, user `demo` |
| `GET /api/auth/session` | 200, user `demo` |
| `PUT /api/profile` | 200, `Demo Employee` persisted |
| `POST /api/daily-hours/preview` | 480 regular minutes, 0 overtime for 09:00–18:00 with 60-minute break |
| `PUT /api/periods/:id/days?date=10/27/2026` | 200, saved record id returned, 480 regular minutes |
| `GET /api/periods/current` | 1 record hydrated |
| `PUT /api/periods/:id/leave` | 200, request hydrated on the period |
| `GET /export/dtr` | 179,609-byte XLSX, ZIP signature `PK` |
| `GET /export/accomplishments` | 7,358-byte XLSX, ZIP signature `PK` |
| `POST /api/auth/logout` | 204 |
| `GET /api/auth/session` after logout | 401 |

Frontend against the same real backend (Vite dev server at 5173, proxied to 3000):

- Login and session restoration.
- Dashboard: `1 of 16 dates entered`, 8.00 regular hours, 0.00 overtime, next missing date October 16.
- Daily Entry October 27: saved values loaded, preview updated to 8.00 regular + 1.00 overtime after changing the start time, save returned a success toast, Save disabled when unchanged.
- Leave: saved request loaded; switching to October 1–15 produced a blank “New request” with “Saved request: No”; switching back restored the saved request.
- Settings: project assignment edit saved and re-rendered as “Saved”.
- Exports: real DTR workbook request initiated; Chrome created a ~179 kB download.

## 6. Accessibility results

axe-core 4.14, WCAG A/AA tags (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`).

| Audit | Result |
| --- | --- |
| 1440 px: all six authenticated screens | **0 violations** |
| 390 px: Dashboard, Daily Entry, Review, Leave, Exports | **0 violations** |
| 360 px: all six authenticated screens | **0 violations** |
| 768 px: all six authenticated screens | **0 violations** |
| 1024 px: all six authenticated screens | **0 violations** |
| 1920 px: all six authenticated screens | **0 violations** |

Manual keyboard smoke test:

- First Tab focused the skip link with a visible 2 px outline.
- Subsequent Tab order: sidebar links → account menu → period selector → page actions → date tiles.
- Focus rings rendered as expected (computed box shadows on ring-based controls).
- Escape closed the account menu and returned focus to its trigger.
- Escape closed the period panel and returned focus to its trigger.
- Escape closed the mobile navigation drawer.
- DOM inspection confirmed every tested input/textarea/select has an associated `<label>`.

## 7. Runtime console

A fresh production-build load was exercised across Login and all six authenticated routes while collecting console errors, warnings, and uncaught exceptions.

- Only the expected `401 Unauthorized` from the pre-login session probe appeared.
- No React runtime warnings, uncaught exceptions, or route-level console errors appeared in the production build.
- The TanStack Query devtools control was absent from the production build.

## 8. Responsive results

Probe at 360, 390, 768, 1024, 1280, 1440, 1920, and 2560 px across all six authenticated routes:

- `document.documentElement.scrollWidth === window.innerWidth` in every case.
- No unintended horizontal page overflow.
- Review table overflows only inside its own scroll container.
- Decorative hero circles are clipped inside their cards.
- No axe violations in the audited responsive combinations.

## 9. Screenshots

Final captures are in `docs/ui-ux/screenshots/`:

- `login-desktop.jpg`
- `dashboard-desktop.jpg`
- `daily-entry-desktop.jpg`
- `period-review-desktop.jpg`
- `leave-desktop.jpg`
- `settings-desktop.jpg`
- `exports-desktop.jpg`
- `dashboard-mobile.jpg`
- `daily-entry-mobile.jpg`
- `mobile-navigation.jpg`

## 10. Not executed

The following were not performed and are not claimed:

- Playwright or Cypress end-to-end suite.
- Automated visual-regression baselines.
- Manual screen-reader pass (NVDA/JAWS/VoiceOver).
- Windows forced-colors/high-contrast validation.
- Browser text-only zoom at 200% (responsive widths were tested instead).
- Cross-browser matrix beyond Chromium/Edge-based Chrome.
- Production load/performance profiling.
- Multi-user stress testing of the shared profile.

## 11. Environment cleanup

- Disposable `dtr-ui-test-mongo` container removed.
- Backend and Vite dev processes stopped.
- Fixture server stopped after screenshot capture.
- No other developer containers, images, or volumes were removed.
- No production or developer database was used.

## 12. Taskless holiday verification

**Execution date:** December 2, 2026  
**Environment:** Windows, Node 25.6.0, npm 11.8.0, owning backend `C:\Projects\NodeJs\DTR\DTR-Backend`, disposable MongoDB 7 container on port 27018.

These results were executed after the taskless-holiday change. No result below is inferred from a prior run.

### Commands executed

| Command | Working directory | Result |
| --- | --- | --- |
| `npm run check` | Owning backend | **Passed** — all syntax checks, including new `src/domain/dailyRecords.js` and `test/serializers.test.js` |
| `npm test` | Owning backend | **Passed** — 40 tests, 0 failures |
| `npm run check` | Frontend | **Passed** — strict TypeScript |
| `npm run test -- --configLoader runner` | Frontend | **Passed** — 11 test files, 69 tests |
| `npm run build` | Frontend | **Passed** |

Final production build: 2087 modules transformed; `index-COMlIZt7.js` 458.38 kB (139.94 kB gzip), `DailyEntryView-TwDtRTlT.js` 18.26 kB, `ReviewView-B9VuyDB1.js` 9.63 kB, CSS 51.43 kB (10.08 kB gzip).

### Synthetic workbook verification

An 11/16–11/30 workbook was generated from synthetic records:

- Nov 21–22 and Nov 28–29 remained merged `REST DAY` bands.
- A taskless Nov 30 with stored times and hours exported as a merged `HOLIDAY` band with a blank `M23` holiday total.
- A taskless Nov 30 with override hours and no times exported as the same band with zero holiday total.
- A worked Nov 30 with task lines and 07:00–16:00 exported `07:00`, `16:00`, 8 holiday hours in row 21, and `M23=8`.
- The accomplishments workbook omitted the taskless Nov 30 and included the worked Nov 30.
- The OT form omitted a taskless holiday with override OT.

### Disposable backend API and running-app scenarios

MongoDB ran in a disposable container and the owning backend on port 3000. The legacy backfill was not run; a migration marker was seeded so startup returned without scanning or copying records.

| Scenario | Result |
| --- | --- |
| Preview, `HOLIDAY` + times + `hasTasks:false` | All seven buckets returned 0 |
| Preview, same input without `hasTasks` | Holiday hours returned 480 (old behavior preserved) |
| Save taskless holiday with times | HTTP 400 `HOLIDAY_TASKS_REQUIRED`, `fields.tasks` |
| Save taskless holiday with override hours and no times | HTTP 400 `HOLIDAY_TASKS_REQUIRED` |
| Save holiday with tasks, time in only | HTTP 400 `HOLIDAY_TIMES_REQUIRED`, `fields.clockOutMinute` |
| Save taskless holiday with no times and zero hours | HTTP 200, zero buckets, `holidayNeedsReview:false` |
| Directly seeded legacy taskless holiday with stored times/hours | API returned clocks, zero effective buckets, `holidayNeedsReview:true` |
| Legacy DTR export | `HOLIDAY` band, blank `M23` |
| Save holiday with tasks and both times | HTTP 200, 480 holiday minutes, `holidayNeedsReview:false` |
| Worked DTR export | `07:00`, `16:00`, 8 holiday hours, `M23=8` |
| Worked accomplishments export | Included 2026-11-30 with the task text |

Running frontend against the same backend:

- Dashboard showed `1 holiday entry needs review`, the `Open flagged date` action, and a `Needs review` marker on the Nov 30 tile.
- Period Review showed the same count alert and a `Needs review` badge beside the Holiday badge; `Edit entry for Nov 30` opened the date.
- Daily Entry showed the taskless-legacy warning, a 0 preview and the non-worked note while the record was unchanged.
- Typing a task line recalculated to 8.00 holiday hours and saved successfully; the review warning cleared.
- Clearing the task line while keeping the times blocked save with `Add a task line or clear the holiday times and hours.` and kept the preview at 0.
- Clearing both clock times then saving produced a taskless zero-hour holiday with no review flag.
- Manual verification found one guidance defect: after adding a task line, the legacy warning switched to the taskful-missing-times copy even though both times were present. The warning now keys off the saved record (`record.tasks`), not the edited form, and the regression test covers it.
- The DTR download itself was verified through the same export endpoint with the API requests above; a browser-download copy was not separately opened. Rest-day bands were confirmed in the generated files.

### Not executed

- No production deployment or live developer database was used.
- Baseline screenshots were not refreshed.
- No screen-reader, visual-regression, or cross-browser pass was run for this change.

## Overtime Activity workbook verification — December 10, 2026

**Environment:** Windows, Node 25.6.0, Docker Desktop 29.10.1, disposable MongoDB 8.0.28 container, backend image built from `C:\Projects\NodeJs\DTR\DTR-Backend`.

### Commands

| Command | Result |
| --- | --- |
| Backend `npm test` | **Passed** — 63 tests |
| Backend `npm run check` | **Passed** |
| Frontend `npm run check` | **Passed** |
| Frontend `npm test` | **Passed** — 12 files, 73 tests |
| Frontend `npm run build` | **Passed** |
| Backend tests inside the disposable container | **Passed** — 63 tests |

### Disposable API scenarios

The containerized API ran against a disposable Mongo container on port 3100.

| Scenario | Result |
| --- | --- |
| `GET /api/health` | `templatesReady:true` for all three templates |
| Overtime export, mixed period | 6 rows, total `22`; workday 8, rest day 4, workday 1, taskless rest day 1, sub-hour rest day blank, rest-day window 8 |
| Actual time out | `09/21` row exported `16:00` start and `00:07` end; workday hours came from OT buckets |
| Rest-day break case | `09/30` 19:00–03:00 with a saved 60-minute break exported `8.00`, not `7.00`; J3 was blank |
| Workday OT start | `09/23` 08:00 time in + 8 regular hours + 60-minute break exported start `5:00 PM` |
| Workday missing times | No times, only time in, and only time out all returned HTTP 400 `WORKDAY_TIMES_REQUIRED`; a valid 08:00–16:00 workday saved successfully |
| Application default | Daily entry saved with Activity `API Development` and no explicit Application; the export used `Credits & Collection System` |
| Excluded records | Non-OT workday, leave, taskless holiday, and worked holiday were absent |
| Overtime workbook | Sheet `Overtime Monitor`, table `OTMonitoring`, `K2` formula/result, task lines, application, and remarks present; J3 blank |
| DTR and accomplishments exports | Still returned valid workbooks with `DTR`/`OT FORM`/`LEAVE FORM` and `Tasks` sheets |
| Unauthenticated export | HTTP 401 |
| Period with no overtime | HTTP 200, blank rows, zero total |
| 105 overtime rows | Table expanded to `A1:H106`; `K2` summed `G2:G106`; total `105` |
| Filename | `Overtime Activity - Test Employee - September 16 - 30.xlsx`; invalid filename characters sanitized |
| Bulk cross-month filename | `Overtime Activity - Test Employee - January 1 - April 30.xlsx` |

### Excel validation

Microsoft Excel 16 opened both generated workbooks read-only without a repair prompt.

- Normal workbook: `OTMonitoring` range `A1:H101`, header row `A1:H1`, headers shown, totals row off, AutoFilter on.
- Bulk workbook: table range `A1:H106`, header row `A1:H1`, last date `04/15/2026`, last hours `1.00`, total `105`.
- Formatted cells in the normal workbook: Start `4:00 PM`, End `12:07 AM`, Time Spent `8.00`, Total `22`; rest-day row `7:00 PM–3:00 AM` showed `8.00`; workday row `5:00 PM–6:00 PM` showed `1.00`; J3 was empty.

### Frontend stack

The production frontend image was served by nginx and proxied `/api` to the containerized backend.

- At 1440 px, the three export cards rendered side by side; the Overtime card and its download action were available.
- Clicking `Download overtime activity` produced the success toast `Overtime activity workbook download started.`
- Daily Entry component tests verified the workday time warning and blocked save when either time was missing; `Use shift times` filled the saved shift and allowed the save flow.
- Daily Entry component tests verified the Application input defaults to `Credits & Collection System` while Activity remains separate.

### Not executed

- No live production deployment or live employee database was used.
- The Exports card was verified manually in the disposable frontend/API stack, including the download toast; the downloaded XLSX bytes were inspected from the API response.
