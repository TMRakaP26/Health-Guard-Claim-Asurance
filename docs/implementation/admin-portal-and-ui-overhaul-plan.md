# Singleton Admin Portal + Frontend UI Overhaul — Implementation Plan and Record

**Status:** implemented on branch `main` (3 December 2026)
**Scope:** replace the `admin` user role with one singleton administrator identity, add a separate `/admin` portal with allowlisted CRUD, and normalise frontend layout quality.

## 1. Discovery findings

### Backend baseline

- Laravel `^13.8`, PHP `^8.3` (Docker/CI 8.4), Sanctum `^4.3`, MySQL 8.4 in Compose, SQLite locally and in tests.
- Authentication is Sanctum bearer-token only; no web session login exists. `users.role` is a `string(20)` defaulting to `client` (migration `2026_11_01_000002`).
- `role` was an assignable value: `role:admin` middleware group, `User::isAdmin()`, admin branches in `ClaimPolicy`, `ClaimController`, `AnalyticsController`, `AccountController`, `CatalogController`, `PaymentController` and `RetentionController`.
- `healthguard:create-admin` inherited `CreateAnalyst` and inserted a `users` row with `role=admin`.
- Claim history, payments, invitations, audit references all point at `users.id`.
- Frontend is React 18 + React Router 7 + Vite 6, one SPA, token in `localStorage` under `auth_token`, a single `Shell` layout, and an `/admin` page inside that shell.
- CSS was a single `index.css` with partial tokens, inconsistent gutters (`2.5rem` desktop, `1.2rem` mobile), one grid sidebar and no design-system primitives.
- Frontend test stack: Vitest + Testing Library, Playwright (+ axe) E2E against a disposable SQLite backend.

### Pre-existing failures / environment notes

- `php artisan test` needs `APP_KEY` in the environment because `Health_Guard-backend/.env` is not present locally. With `APP_KEY` set the suite is green. This is a local setup requirement, not a change in this task.
- Playwright requires the bundled browser and both dev servers; see §9 for what was actually executed.

## 2. Singleton administrator design

- New `admin_accounts` table with `singleton_key` char(8) default `primary`, a **foreign key** to a one-row `admin_singleton` table (only legal key: `primary`) and a **unique constraint** on the key. The only insertable value is therefore the unique one, so the database refuses any second row regardless of seeder reruns, direct SQL or concurrent requests. Tested on SQLite; the same portable constraints are used on MySQL.
- `AdminAccount` is a separate `Authenticatable` model with `HasApiTokens`; `password` is hashed via the `hashed` cast and hidden from serialisation.
- Two provider-scoped Sanctum guards:
  - `sanctum` → provider `users` (Client/Analyst tokens),
  - `admin` → provider `admins` (AdminAccount tokens).
  Sanctum's `Guard::hasValidProvider()` enforces the tokenable model, so a user token cannot authorise `/api/admin/*` and an administrator token cannot authorise user endpoints. `EnsureAdminAccount` (`admin.scope`) re-checks the model type and active flag.
- Provisioning: `php artisan healthguard:create-admin <email> --name="..."`. Refuses when an account exists, prompts for a hidden password (or reads `ADMIN_PROVISION_PASSWORD` in CI), enforces ≥12 chars with mixed case and numbers, never prints the password.
- Recovery: `php artisan healthguard:admin:reset-password` (operator-only, revokes all administrator tokens).
- Password change in the portal requires the current password and revokes every administrator token.

## 3. Existing-data migration

- `2026_12_03_000000_create_admin_accounts.php` adds `admin_accounts`, `admin_audit_logs`, `claim_payments.recorded_by_admin_id` and `analyst_invitations.invited_by_admin_id`. It does not touch existing roles.
- `2026_12_03_000001_enforce_singleton_admin_roles.php` refuses to complete while any `users.role = 'admin'` row exists and prints the ids plus the exact command to run. It never picks, demotes or deletes an administrator automatically.
- Explicit conversion: `php artisan healthguard:admin:migrate-legacy --user=<id>`. It creates the singleton from the chosen user's email/name/password **hash**, then, in the same transaction, demotes the legacy row to the least-privileged `client` role, **disables it** (`is_active=false`, `remember_token=null`) and revokes every token. Claims, assignments, invitations and audit references stay intact. The `--demote-to` option was removed: granting the converted identity analyst privileges was never intended, and a disabled account must not retain an assignable role. Rerunning is refused.
- Rollback: run `php artisan migrate:rollback --step=1` for the role guard (no data change) and `--step=2` to drop the new tables/columns. Rolling back restores the schema but application code no longer reads `role=admin`; an operator must provision through the command again. Documented as irreversible in the sense that legacy admin privileges are not restored automatically.

## 4. Route map

Frontend (separate shell, separate token `admin_token`):

| Route | Purpose |
|---|---|
| `/admin/login` | Dedicated login entry point |
| `/admin` | Operational overview |
| `/admin/users` | Client/Analyst accounts, invite analyst |
| `/admin/claims` | Claim list/filter |
| `/admin/claims/:id` | Claim detail, document metadata, history, payment record |
| `/admin/claims-documents` | Document metadata only |
| `/admin/payments` | Payment records |
| `/admin/catalogs` | Provider/category CRUD |
| `/admin/notifications` | System notifications (read-only) |
| `/admin/audit-logs` | Administrator audit log (read-only) |
| `/admin/deletion-requests` | Retention review |
| `/admin/settings` | Read-only configuration, password change |

API:

- Public: `POST /api/admin/login` (named limiter `admin-login`).
- Guarded by `auth:admin`, `admin.scope`, `throttle:admin-api`: `GET /admin/me`, `POST /admin/logout`, `POST /admin/password`, `GET /admin/overview`, users list/detail/active, `POST /admin/invitations`, claims list/detail, `POST /admin/claims/{id}/payment`, `/admin/claim-documents`, `/admin/payments`, `/admin/catalogs` (GET/POST/PUT/DELETE), `/admin/notifications`, `/admin/audit-logs`, `/admin/deletion-requests` (GET/PATCH), `/admin/settings`.

## 5. Resource / action matrix (as implemented)

| Resource | List | Create | Update | Delete | Notes |
|---|---:|---:|---:|---:|---|
| Client accounts | Yes | Admin portal (`POST /admin/users`) or public registration/invitation | Full profile edit + activation | Yes, only without claims/assignments (409 otherwise) | Role fixed to `client`/`analyst`; `admin` rejected |
| Analyst accounts | Yes | Admin portal or role-bearing invitation | Full profile edit + activation | Same as clients | Administrator cannot be created here |
| Claims | Yes | No (client workflow) | No | No | Decisions stay with assigned analyst |
| Claim documents | Metadata | Upload workflow only | No | No | No download in portal |
| Payments | Yes | Via claim detail | paid → settled only | No | Invariants preserved |
| Providers/categories | Yes | Yes | Yes | Only if unused by claims | Otherwise 409, deactivate |
| Notifications | Yes | System only | No | No | Immutable in portal |
| Audit log / claim history | Yes | System only, written in the same transaction as the mutation | No | No | Model-level immutability; no portal endpoint edits/deletes audit rows |
| Deletion requests | Yes | Client workflow | Review only | No | Retention policy enforced |
| Settings | Yes | No | No | No | Environment-driven |

Explicitly prohibited: SQL/query console, arbitrary table/column browser, database credentials, document downloads, claim decisions, audit rewrite, account role grants.

## 6. UI audit and design-system changes

Problems found:

- Page gutters differed between `Shell` (`2.5rem`), mobile (`1.2rem`) and auth screens.
- Headings had ad-hoc margins; panels/cards used different padding.
- Table wrappers scrolled, but row height, header treatment and numeric alignment were undefined.
- No shared status badge treatment; colour was decorative rather than semantic.
- One admin page mixed five unrelated panels into the user layout.
- Sidebar/header dimensions and mobile navigation were inconsistent.

Implemented:

- Token layer in `src/styles/index.css`: display/body fonts, text scale, semantic colours, 4→48 spacing scale, gutters (32/24/16), radii, shadows, focus ring, sidebar/header sizes, breakpoints.
- Typography: *Instrument Serif* display for editorial headings + *Public Sans* body, replacing Inter/Arial defaults.
- `PageHeader` pattern (eyebrow, title, lede, actions), `.page` container with one max-width and consistent gutters.
- Panels, stat cards, summary tiles, tables, badges (`data-status`), tabs, empty states, skeletons, callouts, inline/form grids, row action groups.
- Admin shell: distinct ink + amber palette, 272px sidebar, sticky breadcrumb topbar, mobile menu dialog, separate login screen.
- Responsive: 360–1440 verified by CSS strategy and E2E overflow checks; sidebar collapses, tables scroll inside their container, forms stack, dialogs fit the viewport.
- Accessibility: semantic headings/landmarks, labelled fields, visible focus ring, keyboard dialog from the existing `Dialog`, no colour-only status (badge includes a glyph), reduced-motion support, tabular numerals for money.

## 7. Frontend skill

- Installed the requested vercel-labs skill at `.agents/skills/frontend-design/SKILL.md` (+ `LICENSE.txt`).
- Added the repository skill at `.agents/skills/healthguard-frontend-design/SKILL.md`.
- Invocation: any agent asked to design or change HealthGuard UI should read the healthguard skill first; use the frontend-design skill for aesthetic direction.

## 8. Test plan

- `tests/Feature/AdminPortalTest.php`: provisioning once/concurrency-refusal via unique key, legacy conversion, admin login scoping, client token rejection, admin token rejection on user routes, CRUD allowlisting, reference-safe delete, audit immutability, payment workflow, deactivated admin denial.
- Existing suites updated: `ProductWorkflowsTest`, `MigrationAndLifecycleTest`, `E2ESeeder`.
- Frontend: typecheck, ESLint, Vitest, production build; Playwright admin spec updated to the new login and portal.
- MySQL path: the migration only uses portable schema builder features (`char`, `unique`, `foreignId`, `json`) and the role guard is a plain query. CI's MySQL matrix remains the verification path.

## 9. Verification evidence

Local verification on 3 December 2026 (SQLite test database, Windows/Git Bash):

| Check | Command | Result |
|---|---|---|
| Backend full suite | `APP_KEY=... php artisan test` | 1044 assertions, 0 failures, exit 0. PHPUnit marks 194 tests as warnings because the existing suite uses doc-comment metadata; every test executed (including `AdminPortalTest`: 8 tests, 77 assertions). |
| Formatting | `php vendor/bin/pint --dirty` | Clean after fixes. |
| Frontend types | `npm run typecheck` | Pass |
| Frontend lint | `npm run lint` | Pass |
| Frontend unit tests | `npm test` | 40/40 pass |
| Production build | `npm run build` | Pass |
| Browser E2E | `npx playwright test` | 9/9 pass in 6.7m, including admin login/CRUD/axe and client/analyst flows |

Not verified here: MySQL CI matrix and real screen-reader sessions (axe is automated only). No production deployment was performed.

## 10. Rollback

1. Record the administrator's name/email first. Rolling the database back **drops** `admin_accounts` and `admin_audit_logs` and removes `recorded_by_admin_id`/`invited_by_admin_id`; it does not copy the administrator into `users`, so admin audit history is lost by design.
2. `php artisan migrate:rollback --step=2` runs the two `down()` methods (the role-guard migration has no data to undo).
3. Deploy the previous backend and frontend together, then recreate the former administrator through the old provisioning path if that install still needs one. Old clients never call `/api/admin/*`.
4. Unset/rotate `ADMIN_PROVISION_PASSWORD` in any environment used for provisioning.

## 11. Post-implementation review — 3 December 2026

Independent review cycle after the first CI pass. Findings, evidence and the integration verdict are
recorded in [admin-portal-review-2026-12-03.md](admin-portal-review-2026-12-03.md). Summary of the
changes made during that cycle:

- Merged `origin/main` (34 commits, including account CRUD, role-bearing invitations, dark theme,
  auth-surface redesign, document preview and suggestions) into the branch and re-ported the account
  CRUD into the dedicated portal.
- Legacy conversion now disables the legacy user and revokes its tokens, so the old credentials
  cannot authenticate through either portal.
- Administrator sessions keep Sanctum bearer tokens (documented residual XSS risk) but now carry an
  explicit 120-minute `expires_at` enforced by Sanctum; see the review document for why cookie
  sessions were rejected.
- Every mutating administrator endpoint writes its audit row inside the mutation transaction.
- Singleton enforcement moved from application logic to a foreign-key + unique invariant.
