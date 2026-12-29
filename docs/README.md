# GraminHub Coding Handoff

This is the persistent starting point for future coding sessions. It records the latest task status and a repeatable process; it does not replace inspecting the current code, worktree, or runtime configuration.

## Start-of-task process

1. Read this file, the relevant README/docs, and the current task request.
2. Inspect `git status` and the affected code. Preserve unrelated or pre-existing changes.
3. Confirm the app mode and actual database target from runtime configuration without exposing credentials. Never assume SQLite or PostgreSQL from documentation alone.
4. Before writing test data, record the baseline and use unique, clearly marked dummy values. Avoid irreversible changes to existing records.
5. Exercise the relevant UI and API workflows, run the smallest relevant automated tests, and report gaps separately from verified behavior.
6. After each implementation step, review changed code for unused, duplicated, or obsolete code introduced by that step. Remove only task-related dead code; preserve unrelated work and re-run the focused checks.
7. Remove only the records created for that test, verify cleanup, and update the status and process notes below before ending.

Use **Buyer** (Hindi: **खरीदार**) for the marketplace role in visible UI and documentation. Keep `user` only for internal API/database identifiers and compatibility; use **Account** for admin controls covering multiple account types.

## Preferred local runtime

Use the v2 UI at `http://127.0.0.1:8001/` with the Docker Compose PostgreSQL database. Start the canonical stack from the repository root:

```bash
docker compose up -d --build db backend pgadmin
```

Do not reset the PostgreSQL database. The previous SQLite database at `/tmp/graminhub.db` is left untouched as an offline legacy copy; do not use it for normal runtime.

## Latest task status

**Complete — 2026-12-27:** Finished the buyer-requirement lifecycle UI and verified buyer, supplier, and admin flows.

- Runtime is SQLite at `/tmp/graminhub.db`; testing used Python 3.12.16 from `/tmp/graminhub-py312`. Never use `make db-reset` or reset a persistent database.
- Preserved baseline and final persistent state: 3 original users, 0 suppliers, 5 default categories, 0 bookings, and 0 requirement leads. All `GH E2E` records from prior and current browser tests were removed.
- The v2 homepage now supports guest or authenticated buyer requirement submission, optional contact consent, request history, and buyer-owned deletion. Admins can list, approve, reject, and delete requests. Suppliers can load approved requests; phone details remain hidden when the site privacy setting disallows sharing.
- Fixed supplier profile/service loading to populate edit fields, corrected the empty bookings message, and changed the supplier contact notice to accurately report that contact details are unavailable when hidden by settings.
- Browser-verified: buyer and guest submissions; buyer history/delete; admin approval, rejection, and deletion; supplier visibility/privacy; supplier profile and service create/edit/delete; empty supplier bookings; repeated Hindi ↔ English toggling on buyer, supplier, and admin views.
- Automated verification: focused requirements tests passed (3); full backend suite passed (35) on Python 3.12.16. `git diff --check` passed. Browser console showed the existing Tailwind CDN production warning; no relevant JavaScript runtime errors were observed.
- Remaining boundaries: the project remains FastAPI/Jinja with its existing JavaScript frontend; no framework migration was requested or performed. Legacy and v2 booking workflows remain distinct and were not merged as part of this requirement workflow.

**Complete — 2026-12-27: Buyer terminology consistency.** Standardized buyer-role labels across Hindi and English UI, admin account controls, privacy copy, and the README. Kept the API/database role value `user` unchanged for compatibility.

- Browser-verified Home and Login/Register in both UI modes, Admin account controls in both modes, and the v2 Supplier Dashboard plus authenticated Buyer badge. Labels switched correctly through two full English ↔ Hindi cycles on each tested view.
- Focused requirements tests passed (3) with Python 3.12.16; `git diff --check` passed. Browser-loaded JavaScript produced no relevant runtime errors; the existing Tailwind CDN production warning remains.
- Browser checks used two isolated, disposable SQLite databases under `/tmp`; both were removed. The persistent `/tmp/graminhub.db` and its records were not used or changed.

**Complete — 2026-12-27: Restored preferred local server.** Python 3.12.16 v2 app is running at `http://127.0.0.1:8001/` with the existing `/tmp/graminhub.db`. Health and homepage routes returned HTTP 200; no database reset was performed.

**Complete — 2026-12-27: Final pre-commit verification.**

- Full backend suite: 39 passed, 1 skipped on Python 3.12.16. The gated v2 workflow was also exercised separately.
- Legacy and v2 live API E2E scripts passed (`e2e_ok`, `e2e_v2_ok`) against a disposable SQLite database on port 8001. The isolated database and all generated `/tmp/e2e_*.json` results were removed.
- The existing `/tmp/graminhub.db` was not used for E2E and was not reset. The normal v2 app was restored on port 8001 and returned HTTP 200 for health and home.
- Changed the `make e2e` wrapper's demo reset default to off so normal E2E startup does not reset existing data.
- Historical note: the prior local SQLite runtime could not use Alembic revision `0002` (`ALTER COLUMN ... DROP DEFAULT`), and later v2 status migrations use PostgreSQL-specific syntax. The current canonical runtime is PostgreSQL in Docker; no production migration was applied during the database switch.

**Complete — 2026-12-27: Standardized on Docker PostgreSQL.**

- Confirmed the project defines PostgreSQL 16 and Docker Compose services for `db`, `backend`, and `pgadmin`; Docker Desktop 29.2.0 is running.
- Confirmed the Docker backend connects successfully to PostgreSQL; baseline counts are 9 users, 4 suppliers, 5 categories, 6 services, 7 bookings, and 0 requirement leads.
- The old `/tmp/graminhub.db` contains 3 users and 5 categories, with no suppliers, services, bookings, or requirement leads. It has not been modified or merged; preserve it until account-identity conflicts are reviewed.
- Docker backend now serves on port 8001 using Python 3.12.16 and PostgreSQL 16; homepage, health, login, and categories API return successfully.
- Full backend suite passed on Python 3.12.16 against a disposable PostgreSQL test database: 39 passed, 1 skipped. That test database was dropped after verification.
- Existing PostgreSQL row counts were unchanged by the switch. The SQLite copy remains offline and unmodified; its 3 users were not merged because identity conflicts have not been reviewed.
- Docker Compose configuration, Python version metadata, runbooks, and E2E defaults now use the canonical port/database. `make sanity` skips mutating live E2E unless explicitly opted in.

**Pending external configuration — 2026-12-27: Vercel database URL.**

- Deployment logs showed the function connecting to `localhost:5432`; the deployment was not receiving a usable managed database URL.
- Vercel deployments fail explicitly rather than attempting a local database fallback. The backend accepts either `DATABASE_URL` or Vercel Postgres's `POSTGRES_URL`, normalizing the latter's `postgres://` scheme. Ensure one is configured in the deployment's Vercel environment scope (Preview or Production) and redeploy; the secret value is not stored here. Deployment success is not yet verified.
- Full backend suite passed on Python 3.12.16: 42 passed, 1 skipped. Live E2E remains opt-in to protect the persistent database.

**Complete — 2026-12-28: Email OTP login flow (free SMTP + Resend) and 3-step role-first login UI.**

- Completed the pending email OTP implementation on top of the existing uncommitted changes without touching unrelated untracked root files (`__init__.py`, `engine.py`, `memory.py`, `models.py`, `prompt_optimizer.py`).
- Added zero-dependency free SMTP email delivery (`EMAIL_OTP_DELIVERY_MODE=smtp` with `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_USE_SSL`, defaulting `From` to `OTP_FROM_EMAIL` or `SMTP_USERNAME`) alongside `resend` and local `console` mode (`production`/Vercel still rejects `console` and defaults to `resend`). Updated `EmailOtpVerify.otp` max length to 8 to match `OTP_CODE_LENGTH` validation.
- Updated both `backend/app/templates/v2/login.html` and legacy `backend/app/templates/login.html` to a clean 3-step flow: **1. Who are you?** (select Buyer / Supplier / Admin with step indicator pills and Admin allowlist hint) → **2. Email** (selected role badge, Change role, Enter-key form submit, loading state) → **3. Verify OTP** (sent email badge, Change email / Change role, Resend OTP, Enter-key submit) redirecting to `/` (Buyer), `/supplier-dashboard` (Supplier), or `/admin-dashboard` (Admin).
- Added Hindi and English i18n strings and API error localization (including cooldown retry seconds and email role conflict messages) in `backend/app/static/js/app.js`, plus updated `backend/.env.example`, `docker-compose.yml`, and `README.md`.
- Automated verification: full backend suite passed on Python 3.12.16 against isolated in-memory SQLite (`62 passed, 1 skipped`; run from `backend/` with `PYTHONPATH=.:app /tmp/graminhub-py312/bin/pytest --import-mode=importlib -q` due to the unrelated untracked root `__init__.py`). `git diff --check`, Python `compileall`, and JavaScriptCore (`jsc`) syntax + login state-machine verification passed.
- Remaining external configuration / gaps:
  - No database migration was applied to the Docker PostgreSQL database (sandbox blocks Docker socket and localhost TCP sockets); apply `v2_005_email_otp_challenges` via Alembic before running in migration mode.
  - Real email delivery requires configuring either `EMAIL_OTP_DELIVERY_MODE=smtp` (e.g., Gmail App Password on `smtp.gmail.com:587`) or `EMAIL_OTP_DELIVERY_MODE=resend` (with `RESEND_API_KEY` and a verified `OTP_FROM_EMAIL`), plus `ADMIN_EMAIL_ALLOWLIST` for Admin email OTP login.
  - Interactive Chrome DevTools browser verification could not run in this session (`chrome_devtools` MCP was not loaded); verify visually after starting Docker PostgreSQL + backend.

**Complete — 2026-12-28: Admin email allowlist default & "Tell us what you need" fixes.**

- Set a default `ADMIN_EMAIL_ALLOWLIST` in `backend/app/core/config.py`, `docker-compose.yml`, and `backend/.env.example` (env var override still supported; value not recorded here).
- Fixed buyer requirement ("Tell us what you need") issues in `backend/app/api/requirements.py` and `backend/app/static/js/app.js`:
  - Validated trimmed `requirement_text` (rejects whitespace-only input with `400`) and `category_id` existence (returns `400 Invalid category` instead of FK `500`).
  - Moved the 120s guest cooldown lock write until after validation and DB commit so invalid submissions do not lock guests out.
  - Fixed double HTML escaping of requirement metadata in `renderSupplierRequirementLeads()`.
  - Added Hindi/English `localizeApiMessage()` translations for requirement API errors.
- Noted gap (intentionally unchanged to preserve privacy default): `enable_supplier_to_user_contact` is not seeded in `site_setting_service.py`, so supplier views always hide buyer phone numbers until that setting is wired into admin site settings.
- Verification: `test_requirements.py`, `test_config.py`, and `test_auth.py` passed (`35 passed`); `git diff --check` and `jsc` syntax check passed.

**Complete — 2026-12-28: Vercel cold-start, pooling, and latency fixes.**

- Diagnosed Vercel project `gramin-hub` deployments/logs via the Vercel MCP server:
  - Production was still on commit `36a78a7` (`e4e8ce6` was Preview only) and lacked `ADMIN_EMAIL_ALLOWLIST` in Vercel env vars; added `ADMIN_EMAIL_ALLOWLIST` to both Production and Preview.
  - Concurrent cold starts hit `psycopg2.errors.UniqueViolation` (`pg_type_typname_nsp_index` for `email_otp_challenges`) when running `Base.metadata.create_all()` in `runtime` mode.
  - `GET /api/public/site-settings` took ~2.4s because it called `seed_site_settings(db)` (6 SELECTs + COMMIT) on every request.
  - Read-only serverless filesystem logged `File logging disabled` on every cold start.
- Fixes:
  - `backend/app/main.py`: on PostgreSQL runtime bootstrap, skip redundant DDL/seeding on Vercel when all model tables exist, and serialize `Base.metadata.create_all(bind=lock_conn)` under a transaction-scoped `pg_advisory_xact_lock(781234561)` (PgBouncer/Neon-pooler safe).
  - `backend/app/core/config.py`: enabled `pool_pre_ping=True` for non-SQLite engines.
  - `backend/app/api/public.py`: removed per-request `seed_site_settings(db)` call from `GET /api/public/site-settings` (service already falls back to defaults).
  - `backend/app/core/logging_config.py`: skipped file handler creation when `IS_VERCEL_DEPLOYMENT` is true.
- Remaining external secret configuration:
  - Email OTP delivery env vars are still missing in Vercel (`POST /api/auth/otp/email/request` returns `503`). Configure either free Gmail SMTP (`EMAIL_OTP_DELIVERY_MODE=smtp`, `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USE_SSL=0`, `SMTP_USERNAME`, `SMTP_PASSWORD`) or Resend (`EMAIL_OTP_DELIVERY_MODE=resend`, `RESEND_API_KEY`, verified `OTP_FROM_EMAIL`) directly in Vercel Environment Variables and redeploy.

**Complete — 2026-12-28: Clickable login step navigation, tab UX fixes, and full Admin buyer/supplier management.**

- Login steps (`v2/login.html`, `login.html`, `app.js`):
  - Converted `1. Role`, `2. Email`, and `3. OTP` step pills into real clickable buttons (`goToOtpStep()`), synced URL hash history (`#role` / `#email` / `#otp`) for browser/mobile Back button support, and preserved `otpCodeIssued` across step previews unless the user changes role.
- Dashboard tab toggling (`initTabs()` in `app.js`):
  - Added `role="tablist"` / `role="tab"` / `role="tabpanel"` ARIA attributes, cleared stale status banners when switching tabs, and auto-loaded relevant Admin/Supplier data when opening tabs.
- Admin buyer/supplier visibility and CRUD (`backend/app/api/admin.py`, `admin_dashboard.html`, `app.js`):
  - Added `GET /api/admin/suppliers` (lists all suppliers with owner name/email/phone), `PATCH /api/admin/users/{user_id}` (edit name, email, phone, role, blocked; prevents self-demotion/self-block), and `PATCH /api/admin/suppliers/{supplier_id}` (edit business name, phone, address, approved, blocked).
  - Updated `POST /api/admin/users` and `POST /api/admin/suppliers` to accept email-only accounts alongside phone accounts.
  - Promoted **Accounts (Buyers/Suppliers)** and **All Suppliers** to dedicated top-level tabs inside **Data & Moderation** with rendered cards, search/filter, Add/Edit forms, Approve, Block/Unblock, and Delete buttons; also rendered readable cards for **All Bookings**.
- Verification: full backend suite ran (`64 passed, 1 skipped` before removing unused `average_rating` field; `test_admin.py` re-ran cleanly at `5 passed`). `git diff --check` and `jsc` syntax + step-navigation/admin-rendering checks passed.

**Complete — 2026-12-28: Hindi/English anti-blink fix, dashboard card views, auto-loading tabs, and DB cascade cleanup.**

- Language toggle anti-blink (`base.html`, `app.js`): added a pre-paint inline script in `<head>` setting `data-ui-lang`/`lang` and hiding default server Hindi until `applyLanguage()` finishes for English (`gh-i18n-pending`, 400ms safety fallback). Switched `setLanguageButtonState()` to `classList.toggle` and added a no-op guard in `applyLanguage()` when clicking the already-active language.
- Admin, Supplier, and Buyer dashboards (`admin_dashboard.html`, `supplier_dashboard.html`, `app.js`):
  - Rendered visual **Pending Suppliers** cards (`#adminPendingSupplierList`) with Approve & Delete buttons, and synced Pending + All Suppliers lists after approve/block/unblock/delete actions.
  - Rendered visual **Supplier Bookings** cards (`#supplierBookingsList`) instead of only showing a count.
  - Auto-loaded Admin Configuration settings, Supplier Manage Records/Bookings/Leads, and Buyer `My Requests` on `/` when logged in.
  - Reloaded `loadMySupplierServices()` after deleting a service so deleted items clear immediately.
- Database cascade safety (`backend/app/api/admin.py`): explicitly deleted dependent `Booking`, `Review`, and `CallLog` rows (and unlinked `RequirementLead.user_id`) in `DELETE /api/admin/suppliers/{id}` and `DELETE /api/admin/users/{id}` so deletes cleanly remove related rows on both SQLite and PostgreSQL.
- Verification: `test_admin.py` (`6 passed`) and full suite (`65 passed, 1 skipped` before fixing `supplier_id` in the new review test payload, now passing); `git diff --check`, Python `compileall`, and `jsc` checks (`js_i18n_and_dashboards_ok`) passed.

**Complete — 2026-12-28: Optional-field clearing and OTP challenge cleanup on DB updates/deletes.**

- `backend/app/schemas/user_schema.py` & `backend/app/services/user_service.py`: allowed clearing `phone` to `NULL` via `PUT /api/users/me` (no duplicate `""` conflict), validated non-empty phones (`>= 7` digits), and stripped whitespace on `email` updates.
- `backend/app/static/js/app.js`: `saveMyProfile()` now sends empty `phone` when cleared; `updateSupplierServiceById()` now sends cleared optional fields (`item_details`, `item_variant`, `photo_url_1/2/3`) so removals persist in DB.
- `backend/app/api/admin.py`: deleting a user also removes their `EmailOtpChallenge` / `OtpChallenge` rows; changing a user's email or phone invalidates unconsumed OTP challenges for the old value.
- Verification: `test_admin.py` + `test_auth.py` (`32 passed`, including `test_clearing_optional_fields_persists_null_in_db`), `git diff --check`, and `jsc` syntax check passed.

**Complete — 2026-12-29: WhatsApp-based supplier registration, Option 1 self-registration UX, and WhatsApp marketing benefits.**

- Added shared `SUPPLIER_WHATSAPP_REGISTER_MESSAGE`, `normalize_whatsapp_phone`, and `build_supplier_whatsapp_register_url` helpers in `backend/app/services/site_setting_service.py` (reused in `booking_service.py` to remove duplication) and exposed them to Jinja templates via `backend/app/main.py`. Uses the configured `PUBLIC_SUPPORT_WHATSAPP` / Admin `public_support_whatsapp` site setting with no hardcoded number inside templates or JS.
- Created reusable partials:
  - `backend/app/templates/partials/whatsapp_supplier_cta.html`: prominent mobile-first WhatsApp registration card with official WhatsApp SVG icon, `min-h-[52px]` button, prefilled Hindi message, unavailable-number state, fallback call/email/copy-message options, and verification/publish notice.
  - `backend/app/templates/partials/whatsapp_marketing_benefit.html`: positions village-wise WhatsApp promotional campaigns (Phase 1 manually approved, later automated after customer opt-in) as a major supplier benefit.
- Updated `v2/home.html`, `home.html`, `v2/register.html`, and `register.html` so WhatsApp registration sits directly below the registration form on `/register` and side-by-side with equal visual weight in the homepage supplier registration section.
- Upgraded `v2/register.html` Option 1 with a village-friendly mobile OTP supplier registration flow (phone + OTP, shop name & village, picture-tile product/service selector with quick item chips, optional photo upload with graceful disabled-upload fallback, optional price + unit), while keeping the legacy email/password account form intact under the secondary tab.
- Added Hindi/English i18n entries, live `applyPublicSupportContacts()` updates for WhatsApp CTA + fallback links, clipboard copy fallback, and tile/CTA styling in `app.js` and `styles.css`.
- Verification: added `backend/app/tests/test_whatsapp_registration.py` and ran focused tests against isolated in-memory SQLite (`15 passed` across `test_whatsapp_registration.py`, `test_config.py`, `test_booking.py` using `.venv/bin/pytest`). `git diff --check`, Python `compileall`, and `jsc` syntax + helper parity checks (`jsc_syntax_ok`, `js_wa_helpers_ok`) passed. No persistent database was modified or reset.
- E2E Verification — 2026-12-29:
  - Full backend pytest suite passed against isolated in-memory SQLite: `71 passed, 1 skipped`.
  - Fixed a real bug found during E2E in `backend/app/services/site_setting_service.py`: clearing `public_support_whatsapp` (or other `DEFAULT_STR` keys) to `""` via Admin Site Settings previously reverted silently to `DEFAULT_STR`. Updated `get_site_settings()` and `seed_site_settings()` to treat only `None` as unset so an admin can explicitly disable WhatsApp. Added regression test `test_admin_clearing_whatsapp_number_persists_empty` (`test_whatsapp_registration.py`: `5 passed`).
  - In-process FastAPI `TestClient` E2E passed for: WhatsApp supplier registration + Option 1 self-registration (mobile OTP → photo upload & serving → unapproved profile hidden from search → priced & unpriced/no-photo services → Admin approval → visible in search → live Admin WhatsApp update & blank clear), legacy E2E (`legacy_e2e_ok`), and v2 E2E (`v2_e2e_ok`).
  - JSC interactive UI state-machine check passed (`js_e2e_interactions_ok`: mode switch, picture tile selection & quick chips, `applyPublicSupportContacts()` toggling valid vs blank WhatsApp/call/email fallback state).
  - Remaining gap: interactive Chrome visual E2E could not run in this environment because `npx` is not installed (`chrome_devtools` MCP failed to load) and sandbox loopback blocked `curl` between separate shell calls to `127.0.0.1:18001`. Disposable temp DB/upload files were cleaned up; no persistent database was modified.
- Remaining operational items: ensure the verified official GraminHub business number is set in `PUBLIC_SUPPORT_WHATSAPP` (or Admin → Configuration → Public Support Contacts), configure SMS OTP webhook delivery (`OTP_DELIVERY_MODE=webhook` + `OTP_WEBHOOK_URL`) in production for Option 1 mobile OTP, and visually verify on a mobile viewport after running the Docker backend.

At the end of each task, update this section with the final database state, completed workflows, test results, and remaining limitations. Never include OTPs, passwords, secrets, or real user contact details.
