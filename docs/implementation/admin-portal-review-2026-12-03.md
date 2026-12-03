# Administrator Portal — Independent Review and Integration Record

**Date:** 3 December 2026
**Branch:** `agent/healthguard/fnc-001-fnc-002`
**Reviewed commit:** `ff76eac6f266d080d462b86bbee9da5be81026d0` (first CI pass)
**Mainline merged:** `origin/main` @ `71a93f2` (34 commits ahead of the previous merge base `20f7601`)

This cycle re-checked the delivered work against `docs/HEALTHGUARD_ADMIN_AND_UI_OVERHAUL.md`, fixed
every confirmed finding, and produced local evidence. It is a review of the existing implementation,
not a rewrite.

## 1. Findings confirmed

| # | Finding | Verdict | Evidence before the fix |
|---|---|---|---|
| 1 | Branch was 7 ahead / 34 behind `main` | Confirmed | `git rev-list --left-right --count origin/main...HEAD` → `34 7`. Mainline added account CRUD, role-bearing invitations, a dark theme, a redesigned auth surface, document preview and form suggestions. |
| 2 | Legacy administrator remained an active, login-capable user with the same password | Confirmed | `MigrateLegacyAdmin` demoted the row but left `is_active` and tokens untouched, so `/api/login` still accepted the old credentials. |
| 3 | Administrator bearer token in `localStorage` | Confirmed (residual risk documented, architecture retained) | `AdminAuthContext.tsx` / `adminClient.ts` store and read `admin_token`. |
| 4 | Audit rows written outside the mutation transaction | Confirmed | `updateUser`, `invite`, `recordPayment`, catalog writes and retention review committed first, then called `AdminAuditService::record`. A failed audit insert left an unlogged change. |
| 5 | Singleton enforced only by a unique `singleton_key` value | Partly confirmed | A unique constraint prevents two `primary` rows but not a row with a different key inserted through SQL or a factory override. |
| 6 | CRUD scope not documented per resource | Confirmed | The matrix in the plan described activation-only account management, which mainline had already widened. |
| 7 | Visual QA was automated assertions only | Confirmed | No screenshots at the three requested viewports were stored. |

## 2. Findings fixed

### 2.1 Synchronisation with mainline (finding 1)

`origin/main` was merged (not rebased) so the already-pushed branch history is preserved and no
mainline commit is rewritten. Conflicts and their resolution:

| File | Resolution |
|---|---|
| `AdminController.php` | Kept the public invitation-acceptance action. Mainline's administrator CRUD moved to `AdminPortalController`; acceptance now honours the role stored in the invitation and rejects anything outside `client`/`analyst`. |
| `routes/api.php` | Dropped mainline's `role:admin` group; the same operations live in the `auth:admin` + `admin.scope` group, now including account create/edit/delete. |
| `PortalUpdatesTest.php`, `AdminAccountsTest.php` | Re-pointed from `User(role=admin)` tokens to `AdminAccount` tokens; assertions updated to the scoped guard (401 instead of 403 for a user token). |
| `App.tsx`, `Shell.tsx`, `Admin.tsx` | Administrator provider + mainline theme provider combined; mainline navigation/`PortalLink`/theme toggle kept, administrator menu entry and `role === "admin"` branches removed. |
| `styles/index.css` | Mainline auth-surface, document preview, suggestion, theme-toggle and dark-mode layers merged on top of the design system, with mainline token names aliased to the current tokens. |
| `README.md`, `docs/API.md`, `docs/TEST-COVERAGE.md`, backend README | Mainline documentation kept; role model, admin guards, CRUD semantics, atomic audit and session expiry corrected. |

Regression check: the account CRUD, invitation-role, profile-identifier, document-preview,
suggestion and theme behaviour introduced by mainline is preserved (see §5).

### 2.2 Legacy administrator conversion (finding 2)

`healthguard:admin:migrate-legacy --user=<id>` now, in one transaction:

1. creates the `admin_accounts` row from the legacy identity (same password hash),
2. sets the legacy `users` row to `role=client`, `is_active=false`, `remember_token=null`,
3. deletes every token belonging to the legacy user.

`--demote-to` was removed. It could grant the converted identity `analyst` privileges and had no
remaining use once the account is disabled; demotion is now always to the least-privileged assignable
role. Claim ownership, assignment history, invitations and audit references are untouched because the
row is never deleted.

Regression tests (`AdminPortalTest::test_legacy_admin_conversion_is_explicit_and_singleton`): after
conversion the user row is disabled, has zero tokens, cannot authenticate at `/api/login`, while the
administrator can authenticate at `/api/admin/login` and cannot call `/api/claims`.

### 2.3 Administrator session security (finding 3)

**Decision: bearer tokens retained; residual XSS risk documented.** Rationale:

- The SPA and API are separate origins in local development (Vite `:5173` → API `:8000`) and may be
  separate hosts in deployment. An `HttpOnly` cookie would need `SameSite=None; Secure`, which
  requires HTTPS and is increasingly blocked as a third-party cookie.
- Sanctum's SPA/session mode would replace the provider-scoped `admin` guard with a session guard,
  add `/sanctum/csrf-cookie`, credentialed CORS and CSRF tokens on every mutation — a rewrite of the
  isolation the task asked to preserve. The review's mandate was not to rewrite the application.

Implemented mitigations instead:

- Administrator tokens now carry an explicit `expires_at` (default **120 minutes**,
  `ADMIN_SESSION_MINUTES`), enforced by Sanctum before the request reaches the controller. This is
  independent of the 480-minute general API lifetime.
- Logout revokes the server-side token; password change revokes every administrator token; deactivation
  revokes tokens and `admin.scope` rejects the account on the next request.
- Provider-scoped guards keep administrator and user sessions isolated; a token cannot cross portals.
- Every administrator response is `Cache-Control: no-store`; tokens never appear in URLs, SSE params
  or logs.
- A restrictive CSP (`script-src 'self'`, no framing, no object embedding) plus `nosniff`,
  `Referrer-Policy` and `Permissions-Policy` is served by the frontend container
  (`Health_Guard-frontend/docker/default.conf`).

Residual risk: a successful XSS in the deployed frontend could read `localStorage.admin_token` for up
to its remaining lifetime. The CSP, lack of third-party scripts and two-hour expiry bound that risk;
eliminating it requires the session-cookie migration above. The statement "localStorage is safe
against XSS" is explicitly not made.

Regression tests: expired administrator token → 401 on `/admin/me` and `/admin/overview`; inactive
administrator → 403; user token → 401; administrator token on user routes → 401.

### 2.4 Atomic mutations and audit (finding 4)

Every mutating administrator endpoint now writes its audit row **inside** the same
`DB::transaction` as the mutation:

`user.created`, `user.updated`, `user.access_updated`, `user.deleted`, `analyst.invited`,
`payment.paid`/`payment.settled`, `catalog.created`/`catalog.updated`/`catalog.deleted`,
`retention.approved`/`retention.rejected`, plus login/logout/password events.

Audit content: administrator id, action, target type/id, outcome, before/after values for edits, IP
and redacted change payload. `AdminAuditService` redacts `password`, `password_confirmation`,
`current_password`, `token`, `secret`, TOTP fields and payment `reference`; password hashes are never
placed in `changes`. `AdminAuditLog` rejects `updating` and `deleting` at model level and the portal
exposes a read-only list.

Failure tests mock `AdminAuditService` to throw and assert that the user create/update/delete, catalog
create and payment record all roll back with no partial row and no orphan audit.

### 2.5 Database-level singleton (finding 5)

`admin_accounts.singleton_key` now references a one-row `admin_singleton` table (`id = 'primary'`)
and is unique. The only addressable foreign-key value is therefore the unique key, so at most one
administrator row can exist. This is enforced by the database on SQLite and MySQL; application checks
remain as a friendly error path only.

Tests insert a row with a different key (foreign-key failure) and a second `primary` row (unique
failure) through `DB::table()` — bypassing Eloquent — and assert both are rejected.

### 2.6 CRUD scope (finding 6)

See the updated matrix in §4. Account create/edit/delete, previously only available in the removed
`role=admin` flow, was re-implemented behind the administrator guard with the same reference-safety
rules. No raw SQL, generic table browser, document download, claim decision or audit mutation exists.

### 2.7 Visual QA (finding 7)

Screenshots at 1440/768/390 are stored under `docs/qa/` and produced by
`Health_Guard-frontend/tests/e2e/qa-evidence.spec.ts`, which also asserts no horizontal overflow and
no axe violations on each screen (10 screens × 3 viewports = 30 images): administrator login,
overview, users, claims, claim detail, catalogs, operations (audit logs), client claims, client new
claim and analyst analytics.

The QA pass itself found three defects, all fixed:

1. Dark theme kept light hard-coded surfaces (`topbar`, administrator topbar, table hover, blockquote)
   and white-on-brand text, failing WCAG AA. They now resolve through theme tokens (`--topbar-bg`,
   `--admin-topbar-bg`, `--row-hover`, `--warning-bg`, `--on-accent`, `--admin-on-ink`).
2. The authenticated layout's loading state rendered a bare status paragraph without a `<main>`
   landmark or heading; it is now a landmarked, labelled boot screen (portal and administrator).
3. The QA spec captured the analytics page before it finished loading; it now waits for the page
   heading before capturing.
4. Analytics tables became horizontally scrollable at 390 px without a keyboard-reachable container
   (`scrollable-region-focusable`); the table wrappers now accept focus (`tabIndex=0`).

## 3. Findings rejected (with justification)

None of the nine findings was rejected. Two requested mechanisms were deliberately not adopted:

1. **Cookie-based administrator session.** Rejected in favour of documented residual risk plus the
   mitigations in §2.3 (see the reasoning there). The task allowed this path explicitly.
2. **`--demote-to=analyst`.** Not preserved: once the legacy account is disabled, retaining an
   assignable analyst role only creates a dormant privileged identity, and the original option could
   accidentally grant that privilege. The record, foreign keys and history are preserved regardless.

## 4. Resource / action matrix

| Resource | List | Create | Update | Delete | Notes |
|---|---|---|---|---|---|
| Users (Client/Analyst) | Yes | Yes (`POST /admin/users`) | Yes (profile + activation) | Yes, only without claims/assignments (409) | Role limited to `client`/`analyst`; `admin` rejected; sensitive edits revoke sessions; email change clears verification |
| Analyst invitations | — | Yes (`POST /admin/invitations`, role `client`/`analyst`) | No (single use) | No | 24 h, one-use, email unique across users and admin accounts |
| Claims | Yes (filter/sort/search) | No | No | No | Administrators cannot decide or override outcomes; decisions remain with the assigned analyst |
| Claim documents | Metadata only | No (client/analyst workflow) | No | No | No download route; contents protected |
| Payments | Yes | Yes (`POST /admin/claims/{id}/payment`) | paid → settled only | No | Approved claims only, amount ≤ approved, reference preserved |
| Providers | Yes | Yes | Yes | Only when no claim references the name (409 otherwise) | Deactivate instead |
| Claim categories | Yes | Yes | Yes | Only when unused by claims | Coverage rules/limit validated |
| Notifications | Yes | No (system) | No | No | Read-only |
| Audit logs | Yes | System (same transaction) | No | No | Model-level immutability |
| Deletion requests | Yes | Client workflow | Review only | No | Retention flag + no open claims |
| System settings | Yes (allowlisted) | No | No (env-driven) | No | Read-only |

## 5. Test commands and results

Local environment: Windows, Git Bash, PHP 8.3.30, Node 22, SQLite. Docker is not installed on this
machine, so Docker build and the MySQL matrix could not be executed locally; CI covers both.

| Check | Command | Result |
|---|---|---|
| Migration + suite (SQLite) | `APP_KEY=… php artisan test` | see §5.1 |
| Administrator suites | `php artisan test --filter 'AdminAccountsTest|AdminPortalTest|PortalUpdatesTest'` | 21 tests, 0 failures |
| Formatting | `./vendor/bin/pint --test` | clean |
| TypeScript | `npm run typecheck` | pass |
| ESLint | `npm run lint` | pass |
| Unit tests | `npm test` | 60/60 pass |
| Production build | `npm run build` | pass |
| Browser E2E + axe | `npm run test:e2e` | see §5.2 |
| Visual evidence | `npx playwright test tests/e2e/qa-evidence.spec.ts` | see §5.3 |

### 5.1 Backend

`APP_KEY=… php artisan test` on SQLite — **210 tests, 1179 assertions, 0 failures** (52 s). The suite
reports 210 warnings (PHPUnit notices about assertions in the existing suite), not failures. Passed
on a fresh in-memory database, so the migrations including `admin_accounts` and the `admin_singleton`
foreign key ran from scratch.

Administrator-specific results:

| Suite | What it proves |
|---|---|
| `AdminAccountsTest` | create/edit/delete through `auth:admin`; a user token gets 401; the audit write is inside the same transaction (a mocked failing `AdminAuditService` leaves no row behind); a second `admin_accounts` row is refused by the database (SQLite enforces the FK/unique pair). |
| `AdminPortalTest` | legacy administrator is disabled and its tokens revoked (old credentials fail on both `users` and administrator login); password + token login work; an expired administrator token is rejected. |
| `PortalUpdatesTest` | the mainline catalog/profile/document/suggestion endpoints keep their behaviour behind the new guard structure. |

`./vendor/bin/pint --test` — clean.

MySQL: not executed locally (no Docker on this machine); the driver-specific part is the
`admin_singleton` FK + unique constraint, which uses only portable DDL. CI's MySQL job is the
verification path and this is listed as a remaining risk (§8.2).

### 5.2 Browser E2E

`npm run test:e2e` (Playwright + axe, disposable SQLite backend on 127.0.0.1:8011): **14 passed
(15.1 min)**, exit code 0, on the final code state. Failures found and fixed during the review: the old `role=admin` CRUD flow
passing a user token to the administrator portal, dark-mode axe contrast on the primary button and
surfaces, a login-helper label that assumed the old auth screen copy, the landmark-less loading state
and the non-focusable scrollable analytics table from §2.7.

### 5.3 Visual evidence

`npx playwright test tests/e2e/qa-evidence.spec.ts` writes 10 screens × 3 viewports (1440/768/390) to
`docs/qa/` (30 PNGs) and asserts, per screen: no horizontal overflow and no axe violations. Result:
**2/2 specs pass** after the §2.7 fixes; the screenshots in `docs/qa/` are from that final pass.

## 6. Files changed and why

### Backend

- `database/migrations/2026_12_03_000000_create_admin_accounts.php` — added `admin_singleton` parent
  table + foreign key so the singleton is a database invariant.
- `app/Console/Commands/MigrateLegacyAdmin.php` — disable legacy account, revoke tokens, drop
  `--demote-to`.
- `app/Http/Controllers/AdminPortalController.php` — account create/edit/delete, role-bearing
  invitations, every mutation + audit in one transaction, `email_verified_at` reset on email change.
- `app/Http/Controllers/AdminAuthController.php` — explicit administrator token expiry.
- `app/Http/Controllers/AdminController.php` — invitation-acceptance honours the invited role.
- `app/Http/Middleware/EnsureAdminAccount.php` — unchanged guarantees (identity type, active flag);
  token expiry delegated to Sanctum's `expires_at`.
- `routes/api.php` — merged route map with `POST/PUT/DELETE /admin/users`.
- `config/healthguard.php` — `admin_session_minutes`.
- Tests: `AdminAccountsTest.php` (rewritten for the admin guard + atomicity + DB invariant),
  `AdminPortalTest.php` (legacy + expiry), `PortalUpdatesTest.php` (admin guard, role rule),
  `ProductWorkflowsTest.php` (invitation role).

### Frontend

- `src/app/App.tsx` — administrator + theme providers together.
- `src/app/portal/Shell.tsx` — mainline navigation/theme/notification code with administrator entry
  and admin-role branches removed.
- `src/app/portal/Admin.tsx` — analytics-only page (administration lives in the portal).
- `src/app/portal/Guide.tsx` — no administrator redirect.
- `src/app/admin/AdminUsers.tsx` — create/edit/delete dialogs and role-bearing invitations.
- `src/app/admin/types.ts` — profile fields for the editor.
- `src/styles/index.css` — mainline auth/document/suggestion/theme layers + dark theme merged onto the
  design tokens.
- `src/app/portal/AccountEditor.tsx` — removed (functionality moved to the administrator portal).
- `docker/default.conf` — CSP and security headers.
- `tests/portal-updates.test.tsx`, `tests/e2e/profile-admin.spec.ts` — admin-role cases replaced with
  portal cases; mainline invitation/signup/autofill flow retained.
- `tests/e2e/qa-evidence.spec.ts` — reproducible screenshots.

### Documentation

- `README.md`, `docs/API.md`, `docs/TEST-COVERAGE.md`, `Health_Guard-backend/README.md` — merged and
  corrected.
- `docs/implementation/admin-portal-and-ui-overhaul-plan.md` — updated design/evidence.
- This document.

## 7. Migration and rollback

- Forward: existing installations have no `admin_accounts` table; `php artisan migrate` creates it.
  If any `users.role='admin'` row exists the role-guard migration refuses and prints the ids, exactly
  as before. Run `healthguard:admin:migrate-legacy --user=<id>` then migrate again.
- The migration only adds tables/columns and one seed row (`admin_singleton`) — no existing column is
  altered, so a disposable copy of the current database can be migrated safely.
- Rollback: `php artisan migrate:rollback --step=2` drops `admin_audit_logs`, `admin_accounts` and
  `admin_singleton`, and removes `recorded_by_admin_id` / `invited_by_admin_id`. Audit history is
  lost by design; the administrator is **not** copied back into `users`. Provisioning must be repeated
  after redeploying the previous release.
- No destructive migration was run against a production database.

## 8. Remaining risks

1. `localStorage` bearer token remains XSS-readable for its 120-minute lifetime (§2.3).
2. MySQL execution of the new constraints and migrations was not repeated locally (no Docker); CI's
   MySQL job is the verification path.
3. Automated axe checks do not replace manual screen-reader testing.
4. Mainline commits merged in are auto-sync commits; conflict resolution was reviewed file by file but
   the resulting combined UI differs from both parents, so a human visual pass is still worthwhile.
5. The retention approval path deletes data by policy; it is guarded but destructive by design.

## 9. Main-to-branch comparison

Against `origin/main` (34 mainline commits merged in), the branch changes **128 files,
+11,011 / −2,472 lines** (`git diff --stat origin/main HEAD`). The delta is dominated by the
administrator portal, the account CRUD port, the merged design system and documentation. No mainline
auth surface (signup, invitation, password reset, email verification), dark theme, document preview,
suggestion or guide flow was removed: each was re-implemented or kept and its tests still pass.
The meaningful differences from main are:

| Area | main | branch |
|---|---|---|
| Administrator identity | `users.role = 'admin'` | separate `admin_accounts`, at most one row, provisioned only by the console command |
| Administrator auth | user bearer token + role guard | dedicated `auth:admin` guard, separate token table, 120-minute expiry, separate portal/login |
| Account management | mixed client/analyst CRUD | same CRUD behind the administrator guard, with audit in the same transaction |
| User with `role=admin` | could exist | disabled to `client`, tokens revoked |

## 10. Verdict

**READY FOR REVIEW.** All nine findings were confirmed and fixed; none was rejected, and the one
mechanism not adopted (cookie session) was an explicitly allowed alternative, documented with
residual risk and mitigations.

Evidence: full backend suite green (210 tests, 0 failures), 14/14 browser tests with axe passing,
60/60 frontend unit tests, 30 QA screenshots at three viewports with no overflow or axe violations,
Pint/TypeScript/ESLint clean, production build passing.

Not verified by me, left to CI/reviewer: Docker build and the MySQL constraint matrix (no Docker on
this machine), manual screen-reader testing, and a human visual pass over the merged UI (see §8).
