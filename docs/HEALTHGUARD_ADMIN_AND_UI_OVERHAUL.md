# HealthGuard: Singleton Admin Portal + Frontend UI Quality Overhaul

**Repository:** `https://github.com/TMRakaP26/Health-Guard-Claim-Asurance.git`  
**Task type:** Full-stack architecture change + frontend quality improvement  
**Priority:** High  
**Execution mode:** Inspect first, plan, implement in small verified stages, then independently QA  
**Primary rule:** Preserve existing working business behavior unless this task explicitly changes it.

---

## 0. Mission

Implement the following as one coordinated change:

1. Remove `Admin` as a normal assignable application role.
2. Introduce exactly one privileged administrator account for the entire installation.
3. Give that account a dedicated administration portal and layout, separate from Client and Analyst experiences.
4. Give the administrator safe CRUD management of supported application data through authenticated backend APIs.
5. Improve frontend layout quality across the whole application, especially inconsistent padding, spacing, alignment, responsive behavior, typography, forms, tables, and page composition.
6. Add and use a reusable frontend-design skill so future agentic frontend work follows consistent design and implementation standards.
7. Add tests, migration/rollback considerations, security controls, and documentation.

Do not interpret “Admin can CRUD the database” as permission to expose SQL, database credentials, a database console, or arbitrary table/column access to the browser. Build a controlled data-management interface backed by explicit Laravel endpoints and policies.

## 1. Non-negotiable execution rules

- Start by inspecting the actual repository and current branch. Do not assume paths, framework versions, component libraries, route names, database schema, or current behavior from this task description.
- Read the root README, `IMPROVEMENT.md`, relevant architecture/security/deployment docs, backend routes/controllers/models/migrations/policies/middleware, frontend routes/layouts/pages/components/styles, tests, and CI workflows.
- Inspect Git status before changing anything. Do not overwrite or discard existing user changes.
- Identify the current Admin implementation and all places where the Admin role is assumed: database enum/string values, migrations, factories, seeders, registration, login, Sanctum authentication, middleware, policies, frontend auth context, route guards, navigation, tests, fixtures, and documentation.
- Write a concise implementation plan and risk list before editing.
- Work incrementally. After each stage, run the narrowest relevant tests, then the full available checks.
- Do not create parallel implementations or duplicate existing components/services. Extend the established architecture.
- Do not add a UI library, CSS framework, icon library, or dependency until checking what is already installed and whether the existing stack can solve the problem.
- Do not weaken validation, authorization, CSRF protections, rate limits, file privacy, claim ownership, or audit behavior to make a feature easier.
- Never hardcode admin credentials, secrets, tokens, database passwords, or production identifiers in source code, migrations, documentation, screenshots, or test output.
- Do not use real production data in tests. Use factories and isolated test databases.
- Keep business logic in the backend. Frontend route hiding is not authorization.
- Avoid broad refactors unrelated to the requested work.
- Keep documentation synchronized with actual implementation. Never document an endpoint or feature as complete before it exists and is tested.
- If a requirement conflicts with current architecture or creates a security risk, explain the conflict and implement the safest compatible design. Do not silently make a risky assumption.

## 2. Stage A: Repository discovery and baseline

Before implementation, establish the current facts.

### 2.1 Inspect

Backend:
- Laravel version and PHP version.
- Authentication mechanism, Sanctum configuration, session/cookie behavior, login/logout flows.
- User model, role representation, registration flow, password reset, middleware, policies, gates.
- Existing admin endpoints, controllers, services, resources, request validators, and tests.
- All database tables and relationships, especially users, claims, claim documents, claim history/audit logs, payments, notifications, catalogs, and settings.
- Existing audit log design and whether audit events can be modified or deleted.
- File upload/storage authorization and download routes.
- Current database constraints and indexes.

Frontend:
- React/TypeScript/Vite versions and router.
- Auth context/store and token/session handling.
- Existing Client and Analyst layouts, navigation, route guards, pages, shared components, CSS approach, design tokens, and responsive breakpoints.
- Existing form, table, modal, toast, loading, error, and empty-state components.
- Current icon and chart libraries.
- Existing frontend tests and end-to-end test setup.

Operations:
- Docker Compose, Nginx/Apache routing, environment variables, Terraform/Azure VM setup, GitHub Actions, migrations, seeders, backup/restore, and deployment scripts.
- Determine whether frontend and API are served from one origin or different origins. Admin separation must work with the actual deployment topology.

### 2.2 Baseline checks

Run and record existing checks before modifications where practical:
- Backend test suite.
- Frontend test suite.
- TypeScript typecheck.
- Lint.
- Production frontend build.
- Existing smoke/E2E tests.
- Migration status and schema inspection in a safe local/test environment.

Record pre-existing failures separately. Do not claim a regression was introduced if it was already present, but do not ignore failures caused by your changes.

### 2.3 Required discovery artifact

Create or update `docs/implementation/admin-portal-and-ui-overhaul-plan.md` with:
- Existing architecture findings.
- Current Admin-role references.
- Relevant tables and data relationships.
- Proposed account/authentication design.
- Proposed route and navigation structure.
- CRUD resource matrix.
- UI audit findings.
- Migration risks and rollback plan.
- Test plan.
- Explicit assumptions and unresolved blockers.

Do not stop after writing the plan. Continue implementation unless a genuinely blocking ambiguity requires owner input.

---

## 3. Stage B: Replace the Admin role with one singleton administrator account

### 3.1 Desired identity model

The application must have:
- Normal application users: Client and Analyst only, using the existing account model and workflows where possible.
- Exactly one privileged administrator identity for a given installation.
- No public Admin registration.
- No user-editable role selector that can grant administrative access.
- No ability for an Analyst or Client to promote themselves or another normal user into the administrator account.
- No second administrator account created through the UI, API, seeder reruns, or concurrent requests.

“Singleton” means one administrator identity in the installation, not one administrator session. Decide the safest implementation after inspecting the current authentication architecture.

Preferred design, subject to repository compatibility:
- Represent the administrator as a dedicated singleton administrative identity, isolated from normal Client/Analyst user records and role assignment.
- Use a dedicated `admin_accounts` or equivalent table with a database-enforced singleton invariant, or another equally strong design that the current Laravel/Sanctum architecture can securely support.
- Store only a password hash, never a plaintext password.
- Provision the initial account through a secure one-time command or controlled deployment/bootstrap process.
- Require secrets to be supplied through environment variables or an interactive secure prompt. Never commit credentials.
- Prevent normal account creation and normal user-management endpoints from creating or modifying this identity.
- Do not rely only on a hardcoded email address, frontend condition, hidden route, or `is_admin` request parameter as the security boundary.

If a dedicated admin guard/provider is appropriate, configure it explicitly and test session isolation. If the current Sanctum setup can safely support separate admin authentication without a second guard, document why. Avoid unnecessary authentication duplication.

### 3.2 Provisioning and recovery

Implement a safe, documented process:
- A command such as `php artisan admin:provision` or a repository-consistent equivalent.
- Refuse to create another account if the singleton already exists.
- Do not print the supplied password or hash.
- Require a strong password and validate it using the project's existing password policy, strengthened if necessary.
- Do not expose an API endpoint that allows unauthenticated users to create the first admin.
- Do not seed a known default production password.
- Define a safe password-reset/recovery procedure that requires server/operator access.
- Ensure rerunning migrations, seeders, or deployments cannot silently reset the admin password.
- Add setup instructions to deployment documentation and `.env.example` using placeholders only.

### 3.3 Remove Admin from normal role handling

Find and update all relevant locations:
- Role enum/constants/types.
- User registration and account creation.
- User profile update validation.
- Admin/user management endpoints.
- Authorization middleware and policies.
- Factories and seeders.
- Frontend role types and auth state.
- Role badges and role-based navigation.
- Login redirects and route guards.
- Tests, fixtures, docs, API examples, and diagrams.

Do not blindly delete every occurrence of the word “admin”: the dedicated administrator portal and its permissions will still exist. Remove the concept of Admin as a normal assignable user role.

### 3.4 Existing-data migration

Plan and implement a safe migration for existing installations:
- Identify any existing user rows with the old Admin role.
- Do not automatically select one if multiple candidates exist or identity ownership is ambiguous.
- Do not silently delete, demote, or lock out an existing administrator.
- Provide a documented explicit conversion/bootstrap path that requires the operator to select/confirm the intended account and securely establish the singleton credential.
- Preserve relevant historical audit references.
- Remove the old role value only after migration safety is proven.
- Include rollback behavior and explain any irreversible step.
- Test fresh installs and upgrades from the current schema.
- Ensure the migration is compatible with the actual supported database engine, not just SQLite if production uses MySQL.

If a safe automated conversion is impossible, fail clearly with an actionable instruction rather than guessing.

---

## 4. Stage C: Separate Admin portal and navigation

### 4.1 Experience separation

The administrator must have a dedicated portal, not another item in the Client/Analyst dashboard navigation.

Suggested route structure, adapt to the existing router:
- `/admin/login`
- `/admin`
- `/admin/users`
- `/admin/claims`
- `/admin/claim-documents`
- `/admin/payments`
- `/admin/catalogs`
- `/admin/notifications` (only if administration is appropriate)
- `/admin/audit-logs`
- `/admin/system` or `/admin/settings`

The normal application must not display:
- Admin navigation items.
- Admin dashboard links.
- Admin role badges.
- Admin account creation controls.
- Admin-only actions or data.

The Admin portal should have:
- A separate layout shell and navigation.
- A distinct login entry point and logout behavior.
- Clear administrator identity and session status.
- A desktop sidebar and responsive mobile navigation.
- A consistent but visually distinct visual treatment, while still belonging to the HealthGuard product.
- No route transition that accidentally exposes the normal Client/Analyst layout to the admin session.

A separate frontend application/deployment is not automatically required. Use a separately routed and isolated portal in the current frontend unless repository/deployment findings show a separate application is necessary. Do not create a second frontend build without a concrete reason.

### 4.2 Route and session isolation

- Protect all `/admin/*` routes in Laravel, not only in React.
- Protect every admin API endpoint with dedicated authentication and authorization.
- A Client or Analyst token/session must never authorize Admin API calls.
- An Admin session must not accidentally acquire Client or Analyst permissions.
- Verify login, logout, session expiration, refresh behavior, CSRF, and cookie attributes for the actual deployment topology.
- Prevent open redirects after login.
- Use secure, HttpOnly, appropriately SameSite cookies where cookie-based auth is used. Use Secure in production.
- Apply rate limiting and generic authentication failure messages to admin login.
- Require re-authentication for especially sensitive operations, such as changing administrator credentials or destructive bulk operations, if compatible with the current auth design.
- Do not store long-lived admin credentials in localStorage.
- Ensure API responses do not expose password hashes, secrets, internal file paths, or unnecessary personal data.

### 4.3 Admin landing page

Build a useful operational overview based on real backend data:
- Claim totals and status distribution.
- Pending/unassigned/overdue claim indicators where those states exist.
- Recent operational events.
- Payment totals/statuses if payment data exists.
- Recent failed or important administrative events if reliably available.

Do not invent metrics or hardcode dashboard values. Use existing services/queries where appropriate, with pagination and efficient aggregation. Respect privacy and avoid showing sensitive claim documents or medical information unnecessarily on the landing page.

---

## 5. Stage D: Safe database CRUD management

### 5.1 Resource matrix

First inspect the actual schema and produce a resource matrix. The following is a starting proposal, not permission to invent tables:

| Resource | List/read | Create | Update | Delete |
|---|---:|---:|---:|---:|
| Client accounts | Yes | Controlled | Yes | Restricted |
| Analyst accounts | Yes | Controlled | Yes | Restricted |
| Claims | Yes | Only if business workflow permits | Restricted | Normally no |
| Claim documents | Metadata only by default | Through upload workflow | Restricted | Controlled |
| Payments | Yes | Through payment workflow | Restricted | Normally no |
| Claim types/catalogs | Yes | Yes | Yes | Only if unused |
| Notifications | Yes | If supported | Limited | Controlled |
| Audit logs/history | Yes | System-generated only | No | No |
| System settings | Yes | Allowlisted settings only | Yes | No |

Refine this table using the real database schema, foreign keys, business rules, and current API behavior. Record the final matrix in the implementation plan and documentation.

### 5.2 CRUD implementation requirements

- Implement explicit Laravel endpoints, controllers/services, Form Requests, policies, and API resources consistent with the existing codebase.
- Validate all input on the backend.
- Use allowlisted fields. Never accept arbitrary model attributes or mass-assign untrusted request bodies.
- Use pagination, sorting allowlists, filtering allowlists, and search limits.
- Return consistent validation and error responses.
- Use database transactions for multi-step operations.
- Respect foreign keys and dependent records.
- Prevent deletion of records that are referenced by claims, payments, audit history, or other critical entities.
- Prefer soft deletion or deactivation for accounts/catalog entries when appropriate and supported.
- For claims, decisions, payments, and documents, preserve domain workflows rather than offering unrestricted generic CRUD.
- Never let the admin UI bypass the established claim state machine or payment rules.
- Never allow an administrator to rewrite or delete immutable audit history.
- Use dedicated service methods for sensitive actions.
- Log before/after values for important changes, excluding passwords, tokens, secrets, and unnecessary sensitive medical data.
- Record actor identity as the singleton administrator, action, target type/ID, timestamp, outcome, and a safe change summary.
- Ensure audit logging cannot be disabled or edited through the Admin portal.
- Apply file access controls. Do not expose private storage paths or public document URLs without authorization.
- Do not provide a SQL console, raw query editor, arbitrary table browser, schema editor, or database credential display.

### 5.3 CRUD UI

For each approved resource:
- Search and filter.
- Server-side pagination.
- Clear loading, empty, error, and success states.
- Detail view with relevant relationships.
- Create/edit forms with field-level validation.
- Explicit confirmation for destructive actions.
- Display immutable/locked fields as read-only.
- Explain why an action is unavailable when practical.
- Prevent duplicate submissions and stale updates.
- Refresh or reconcile the list after successful mutations.
- Handle 401, 403, 404, 409, and 422 responses correctly.
- Never report success before the backend confirms it.

---

## 6. Stage E: Frontend UI overhaul

This is a whole-application quality pass, not just an Admin page redesign.

### 6.1 Audit before changing

Inspect every Client and Analyst page, shared component, Admin page being created, and global stylesheet. Identify:
- Inconsistent page padding.
- Different content widths without a reason.
- Misaligned headings, cards, buttons, and form fields.
- Inconsistent vertical rhythm and gaps.
- Tables overflowing or becoming unusable on smaller screens.
- Forms with inconsistent label/input spacing.
- Modal/drawer sizing problems.
- Headers and sidebars with inconsistent dimensions.
- Typography hierarchy problems.
- Unclear status colors or excessive visual noise.
- Missing loading, empty, error, disabled, and success states.
- Poor keyboard focus and contrast.
- Horizontal overflow and broken mobile layouts.

Create a concise UI audit checklist in the implementation plan.

### 6.2 Design-system foundations

Create or consolidate shared design tokens using the styling approach already in the repository.

At minimum define consistent tokens for:
- Page background and surface colors.
- Primary, secondary, text, muted, border, success, warning, danger, and info colors.
- Spacing scale.
- Content max-widths.
- Sidebar width and header height.
- Border radius.
- Shadows/elevation.
- Typography scale, line heights, and font weights.
- Focus ring.
- Breakpoints.

Use a coherent spacing scale. A reasonable starting scale is 4, 8, 12, 16, 20, 24, 32, 40, and 48 px, but adapt it to existing conventions.

### 6.3 Padding and layout standards

Establish shared layout primitives or conventions:
- One consistent page container.
- One standard page-header pattern.
- Consistent horizontal page padding across pages at the same breakpoint.
- Consistent vertical spacing between page title, description, actions, filters, content, and sections.
- Cards use consistent internal padding.
- Forms use consistent field spacing and label alignment.
- Tables use consistent cell padding and row heights.
- Modals and drawers use consistent spacing and max-widths.
- Avoid nested padding that causes content to become unnecessarily narrow.
- Avoid arbitrary one-off margin values unless a clear layout reason exists.

Suggested starting values, adapt after visual inspection:
- Mobile page gutters: 16 px.
- Medium viewport page gutters: 24 px.
- Large viewport page gutters: 32 px.
- Card padding: 20–24 px.
- Form field vertical gap: 16–20 px.
- Section gap: 24–32 px.

Do not apply these values blindly. Make the design consistent and test real pages.

### 6.4 Visual direction

Aim for a polished, modern, trustworthy healthcare/insurance operations product:
- Clean and restrained, not flashy.
- Clear hierarchy and readable density.
- Strong contrast and accessible status indicators.
- Neutral surfaces with a controlled brand accent.
- Consistent icon style and sizing.
- Subtle borders and shadows, not excessive glassmorphism or gradients.
- Tables optimized for scanning and operational work.
- Dashboard cards that prioritize useful information over decoration.
- Avoid oversized headings, giant empty spaces, decorative charts without purpose, and excessive rounded cards.
- Do not redesign the brand/logo without a specific need.

Use the current brand assets and colors if they are established in the repository. Do not invent a new brand identity.

### 6.5 Responsive behavior

Verify at minimum:
- 360 px wide mobile.
- 390 px wide mobile.
- 768 px tablet.
- 1024 px small desktop.
- 1440 px desktop.

Requirements:
- No unintended horizontal page overflow.
- Navigation collapses appropriately.
- Tables have a deliberate mobile strategy, such as responsive columns, horizontal scroll inside the table container, or a card/list alternative.
- Forms remain usable.
- Modals fit within the viewport.
- Actions remain reachable.
- Admin portal is responsive independently of Client/Analyst layouts.

### 6.6 Accessibility and interaction quality

- Semantic headings and landmarks.
- Labels associated with inputs.
- Keyboard-accessible navigation and controls.
- Visible focus states.
- Dialog focus management and Escape behavior where appropriate.
- Buttons have clear accessible names.
- Do not communicate claim status using color alone.
- Respect reduced-motion preferences.
- Maintain sufficient text/background contrast.
- Use appropriate table semantics.
- Show clear validation messages and associate them with invalid fields.

### 6.7 Component reuse

Prefer shared components for:
- Page container and page header.
- Sidebar/navigation items.
- Buttons and icon buttons.
- Inputs/selects/textareas.
- Form field wrappers.
- Cards and stat cards.
- Tables and pagination.
- Status badges.
- Alerts/toasts.
- Loading skeletons/spinners.
- Empty states.
- Confirmation dialogs.
- Drawers/modals.
- Breadcrumbs.

Do not turn every small element into an abstraction. Reuse components when behavior or visual rules are genuinely shared. Keep Client/Analyst and Admin layout shells separate while reusing appropriate low-level components.

---

## 7. Stage F: Frontend design skill for the agent

Create this reusable skill file in the repository:

**Preferred location:** `.agents/skills/healthguard-frontend-design/SKILL.md`

If the agent framework uses another established skills directory (for example `.claude/skills/`, `.opencode/skills/`, or `skills/`), inspect existing conventions and place it there instead. Do not create duplicate skill directories. Link to the final location from the implementation plan.

Use the following content as the skill definition:

---

# Skill: HealthGuard Frontend Design and Implementation

## Purpose

Design, improve, and implement production-quality HealthGuard frontend interfaces. Prioritize clarity, consistency, accessibility, responsive behavior, maintainability, and functional correctness.

## When to use

Use this skill whenever:
- Creating or redesigning a page.
- Changing layouts, spacing, padding, typography, colors, or responsive behavior.
- Creating or modifying forms, tables, dashboards, navigation, dialogs, or shared components.
- Fixing visual inconsistencies.
- Implementing the Admin portal.
- Reviewing frontend quality before declaring a task complete.

## Required workflow

1. Inspect the existing page and related components before editing.
2. Identify the existing design tokens, styling system, icon library, component conventions, and router.
3. Inspect nearby pages for consistency.
4. State the visual/layout problems being solved.
5. Reuse existing components where appropriate.
6. Implement the smallest coherent change.
7. Check loading, empty, error, success, disabled, and validation states.
8. Check keyboard interaction and accessibility.
9. Check mobile, tablet, and desktop layouts.
10. Run typecheck, lint, tests, and production build.
11. Review the final page for regressions and inconsistent spacing.

## Design principles

### Hierarchy
- Every page needs a clear primary heading.
- Descriptions should be concise and secondary to the heading.
- Primary actions must be visually distinguishable from secondary actions.
- Related information should be grouped.
- Use typography, spacing, and alignment to establish hierarchy, not decoration.

### Spacing
- Use design tokens or the established spacing scale.
- Align page gutters across related pages.
- Keep card, form, table, and modal padding consistent.
- Avoid arbitrary margins and repeated compensating offsets.
- Avoid double padding from nested wrappers.
- Use consistent vertical rhythm between sections.

### Typography
- Use a limited, consistent type scale.
- Keep body text comfortably readable.
- Use weight and size consistently for headings, labels, values, and helper text.
- Avoid too many font sizes or weights on one page.
- Use tabular numerals for financial values and metrics when supported.

### Color
- Use semantic design tokens.
- Keep text contrast strong.
- Use success, warning, danger, and info colors consistently.
- Do not use color as the only indicator of state.
- Avoid unnecessary gradients, saturated backgrounds, and decorative color blocks.

### Components
- Reuse established buttons, fields, cards, badges, tables, dialogs, and feedback components.
- Keep component APIs typed and predictable.
- Avoid duplicated CSS and duplicated business logic.
- Avoid creating abstractions that are used only once without a clear reason.
- Keep business rules and API calls out of presentational components where the architecture provides service/hooks layers.

### Forms
- Every field has a visible label.
- Required and optional fields are clear.
- Validation errors appear near the relevant field.
- Preserve user input after recoverable server errors.
- Disable duplicate submission while a request is pending.
- Use appropriate input types and constraints.
- Destructive actions require confirmation.

### Tables and data-heavy pages
- Optimize for scanning and comparison.
- Align numeric columns consistently.
- Keep status badges consistent.
- Provide loading, empty, error, and pagination states.
- Use server-side pagination for large datasets.
- Avoid squeezing all columns into a tiny mobile viewport.
- Make row actions discoverable without clutter.

### Responsive layout
- Design for narrow screens rather than merely shrinking desktop.
- Use the repository's breakpoint conventions.
- Prevent page-level horizontal overflow.
- Keep interactive targets comfortably usable.
- Adapt sidebars, tables, forms, dialogs, and headers intentionally.
- Test at 360, 390, 768, 1024, and 1440 px widths.

### Accessibility
- Use semantic HTML.
- Associate labels with fields.
- Support keyboard navigation.
- Show focus indicators.
- Give icon-only buttons accessible names.
- Use correct dialog behavior.
- Maintain contrast.
- Respect reduced-motion settings.
- Announce important async feedback accessibly where supported.

### Healthcare/insurance product context
- Favor a calm, professional, trustworthy visual language.
- Prioritize data clarity and operational speed.
- Do not hide important claim status, payment state, ownership, or validation information.
- Avoid decorative visualizations that do not answer a real operational question.
- Avoid exposing sensitive medical or personal information unnecessarily.
- Preserve the distinction between Client, Analyst, and the singleton Admin portal.

## Anti-patterns

Do not:
- Add random padding/margins to fix one screenshot without understanding the layout.
- Use different spacing for equivalent components across pages.
- Add unnecessary gradients, glass effects, animations, or oversized cards.
- Use emoji as interface icons.
- Use color alone to communicate status.
- Add a new UI framework without checking existing dependencies.
- replace functional UI with static mockups.
- hardcode dashboard metrics or fake data in production paths.
- bypass API services or authorization for convenience.
- ignore mobile behavior.
- suppress TypeScript errors with `any`, `@ts-ignore`, or unsafe casts to make the build pass.
- claim visual quality based only on a successful build.

## Definition of done

A frontend change is complete only when:
- It follows the existing architecture and design tokens.
- It is visually consistent with related pages.
- It has all relevant async and interaction states.
- It works at mobile, tablet, and desktop sizes.
- It is keyboard-accessible and uses semantic markup.
- It passes typecheck, lint, relevant tests, and production build.
- No unrelated page or shared component regresses.
- Any necessary screenshots or visual QA notes are recorded.

---

## 8. Stage G: Additional improvements to include where justified

These are recommended improvements. Implement only when they fit the existing architecture and can be tested safely.

### Security
- Add explicit security tests proving Client and Analyst cannot access any Admin page data or API.
- Add tests proving normal user creation/update cannot grant Admin privileges.
- Add rate limiting and security event logging for admin authentication.
- Add re-authentication for high-risk operations if appropriate.
- Ensure secrets and personal/medical data are redacted from logs.
- Add concurrency tests proving a second singleton administrator cannot be created.
- Add authorization tests for every CRUD resource and action.

### Data integrity
- Use optimistic concurrency/version checks where stale edits could overwrite newer data.
- Add safe conflict responses for duplicate or stale operations.
- Preserve audit history and payment/claim invariants.
- Add database indexes for real admin search/filter workloads only after checking query patterns.
- Avoid N+1 queries and unbounded list endpoints.

### Usability
- Add breadcrumbs and clear page titles to the Admin portal.
- Add consistent search/filter patterns.
- Add clear confirmation summaries for destructive actions.
- Add success/error feedback with actionable messages.
- Preserve filters and pagination when returning from a detail/edit view where practical.
- Add a clear “read-only / system-managed” treatment for immutable records.

### Operations
- Document singleton-admin provisioning and recovery.
- Ensure backups include required database data and private document storage.
- Ensure deployments do not recreate/reset the admin account.
- Verify migration execution in the actual MySQL deployment path.
- Add an admin smoke test that verifies login, access denial for normal users, and a safe read-only listing.
- Do not expose a public health/status endpoint with sensitive operational details.

---

## 9. Stage H: Testing and acceptance criteria

The task is not complete until the following criteria are verified.

### 9.1 Singleton administrator

- [ ] Fresh installation can provision exactly one admin account securely.
- [ ] Provisioning a second admin is refused.
- [ ] Concurrent provisioning cannot create duplicates.
- [ ] No public registration path creates an admin.
- [ ] Client cannot become Admin by changing a request payload.
- [ ] Analyst cannot become Admin by changing a request payload.
- [ ] Normal user management cannot promote users to Admin.
- [ ] Admin password is hashed and never returned by an API.
- [ ] Admin credentials are not hardcoded or committed.
- [ ] Admin login is rate-limited.
- [ ] Admin logout and session expiration work.
- [ ] Existing Admin data migration is explicit and safe.
- [ ] Fresh install and upgrade migration paths both pass.

### 9.2 Portal separation and authorization

- [ ] Admin has a dedicated login route and separate layout/navigation.
- [ ] Client and Analyst interfaces do not show Admin navigation or controls.
- [ ] Client cannot read or mutate Admin APIs.
- [ ] Analyst cannot read or mutate Admin APIs.
- [ ] Normal user tokens/sessions cannot authorize Admin endpoints.
- [ ] Admin routes cannot be accessed by unauthenticated users.
- [ ] Admin session does not grant Client/Analyst permissions.
- [ ] Direct API requests are protected even if frontend route guards are bypassed.
- [ ] Admin portal works with the actual production origin/proxy configuration.

### 9.3 CRUD safety

- [ ] Resource matrix matches actual database schema.
- [ ] Every enabled resource/action has backend validation and authorization.
- [ ] Pagination/filter/sort are bounded and validated.
- [ ] Critical claim/payment workflows cannot be bypassed.
- [ ] Audit logs are immutable through the portal.
- [ ] Referenced critical records cannot be deleted unsafely.
- [ ] Sensitive fields are not exposed in list/detail responses unnecessarily.
- [ ] Important mutations produce audit events.
- [ ] Invalid and conflicting operations return appropriate errors.
- [ ] No raw SQL/database console is exposed.

### 9.4 UI quality

- [ ] Client pages have consistent page gutters and spacing.
- [ ] Analyst pages have consistent page gutters and spacing.
- [ ] Admin pages use a consistent separate shell.
- [ ] Cards, forms, tables, buttons, dialogs, and headings follow shared patterns.
- [ ] No unintended horizontal overflow at target widths.
- [ ] Loading, empty, error, success, and disabled states are present where relevant.
- [ ] Keyboard navigation and focus states work.
- [ ] Text contrast and status communication are accessible.
- [ ] No unnecessary visual dependency or duplicated component system was introduced.
- [ ] No existing functional workflow regressed.

### 9.5 Engineering checks

- [ ] Backend tests pass.
- [ ] Frontend tests pass.
- [ ] TypeScript typecheck passes.
- [ ] Lint passes.
- [ ] Production frontend build passes.
- [ ] Relevant E2E/smoke tests pass.
- [ ] MySQL migration/integration path is verified, not inferred from SQLite-only tests.
- [ ] Docker/deployment configuration remains valid.
- [ ] Documentation and `.env.example` match the implementation.
- [ ] No secrets, real personal data, or generated artifacts were accidentally committed.

---

## 10. Required final deliverables

At completion, provide:

1. A concise summary of architectural changes.
2. The exact files created, modified, and removed.
3. The final singleton-admin authentication and provisioning design.
4. The final Admin route map.
5. The final CRUD resource/action matrix, including intentionally prohibited operations.
6. The frontend design-system changes and examples of padding/layout fixes.
7. The frontend skill file path and how the agent should invoke it in future work.
8. Database migration and rollback instructions.
9. Commands executed and their actual results.
10. Tests passed, failed, skipped, and not run, with reasons.
11. Known limitations and remaining risks.
12. Deployment steps and any required environment variables, using placeholder names only.
13. A clear statement of whether the change is safe to deploy or still requires manual migration/owner action.

Do not report “complete” if any critical security acceptance criterion is unverified.

## 11. Suggested execution order

1. Repository discovery and baseline.
2. Architecture/risk plan.
3. Singleton admin identity and provisioning.
4. Backend authorization and normal-role cleanup.
5. Safe migration of existing installations.
6. Dedicated Admin portal shell, login, and route isolation.
7. Admin overview and CRUD resource matrix.
8. Backend CRUD endpoints and audit protections.
9. Admin CRUD UI.
10. Shared frontend design tokens and layout primitives.
11. Client/Analyst spacing and responsive cleanup.
12. Accessibility and interaction-state pass.
13. Automated tests, E2E, MySQL/Compose/deployment checks.
14. Documentation, migration/rollback guide, final QA.

Do not polish the UI while the authentication/authorization architecture is still insecure. Do not postpone security tests until after deployment.

---

## 12. Final instruction to the coding agent

Treat this as a security-sensitive architecture change plus a product-wide frontend quality improvement.

The goal is not merely to hide the Admin role or move a dashboard link. The goal is to create a genuinely separate, singleton administrative identity with server-enforced access control, a safe and auditable data-management interface, and a consistent, responsive HealthGuard frontend.

Inspect first. Preserve existing business rules. Implement the smallest safe architecture that meets the requirements. Verify every security boundary from direct API requests, not only through the UI. Use the `HealthGuard Frontend Design and Implementation` skill for all frontend work. Report evidence, not assumptions.
