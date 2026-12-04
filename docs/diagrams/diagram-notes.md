# Diagram notes

Source snapshot: working tree on 2026-12-02, branch `agent/healthguard/fnc-001-fnc-002`
(commit `735144e` plus pre-existing uncommitted changes). This file records the evidence and
modelling limits for the diagrams; it does not replace them.

## Status

Completed (six diagram types, seven outputs):

- `use-case-sea-level.mmd` / `.svg` / `.png`
- `use-case-fish-level.mmd` / `.svg` / `.png`
- `activity-diagram.mmd` / `.svg` / `.png`
- `class-diagram.mmd` / `.svg` / `.png`
- `sequence-diagram.mmd` / `.svg` / `.png`
- `object-diagram.mmd` / `.svg` / `.png`
- `deployment-diagram.mmd` / `.svg` / `.png`

`0684-P02.pdf`, `P04`, `P05`, `P06`, and `P07` are available under the gitignored `slide/` folder.
`0684-P09.pdf` (Object diagram) and `0684-P10.pdf` (Deployment diagram) are **not present in the
repository and were not supplied**, so those two diagrams follow the element rules summarized in
[../diagram-agent-task.md](../diagram-agent-task.md) and could not be checked against the PDF
visuals. This is the one unresolved source-material limitation of the set; it is reported here
rather than hidden.

## Notation substitutions

Mermaid has no native object or deployment diagram type, and Pele (the pinned renderer) rejects
`classDef` and `style` directives inside `classDiagram`. The substitutes keep the required UML
elements but change the container shapes:

- **Object diagram** — `classDiagram` boxes with the instance name written as
  `instance : Class` inside `<u>…</u>`, which Pele renders as an underlined title (verified in the
  SVG output). Each box holds only attribute values; links are plain `--` lines without
  multiplicity. No operations are shown.
- **Deployment diagram** — `flowchart` with nested `subgraph` blocks: an outer subgraph is a
  «device» node, an inner subgraph is an «execution environment» node, and rectangles inside are
  «artifact»/«database» artifacts. Edges are communication paths labelled with the verified path or
  protocol. UML's 3-D node cube cannot be drawn; the «device»/«execution environment» stereotypes
  carry the node meaning instead.
- **Sequence diagram** — `sequenceDiagram` with `«boundary»`/`«control»`/`«entity»` participant
  stereotypes, `activate`/`deactivate` execution occurrences, and `alt`/`opt` frames. Mermaid does
  not draw an enclosing `sd` border, so the diagram title names the use case.

## Actors

| Actor | Evidence | Notes |
|---|---|---|
| Client | `Health_Guard-backend/app/Models/User.php` (`isClient`), `routes/api.php` (`role:client`), `AuthController::register` (sets `role = client`), `Health_Guard-frontend/src/app/portal/Shell.tsx` | Public registration only creates clients. |
| Analyst | `User.php` (`isAnalyst`), `routes/api.php` (`role:analyst`), `AdminController::accept` (creates `role = analyst` from an invitation), `Shell.tsx` | Analysts are invited, not self-registered. |

**Admin is revoked from every diagram.** The 2026-12-02 scope revision in
[../diagram-agent-task.md](../diagram-agent-task.md) removes the role from the modeled scope. The
application still implements `User::isAdmin` and `role:admin` middleware, but no Admin actor,
admin-only use case, or admin participation is drawn. Admin evidence appears below only to explain
what was excluded.

No external system actor is drawn. Payment is recorded manually and is admin-only, so it is outside
the revoked Admin scope; there is no payment gateway in code or configuration. Invitation e-mail is
delivery infrastructure, not a business actor.

## Course notation applied (P02)

- Actors are roles and are drawn outside the system boundary; use cases are verb–noun goal phrases
  inside it.
- Actor-to-use-case associations are plain lines. No direction arrow is used because the interaction
  is two-way. Client is placed on the left and Analyst on the right in both use case diagrams.
- Both use case sources use `direction LR` with `Client -- UseCase` and `UseCase --- Analyst`.
  `--` and `---` are markerless, so they render as plain association lines; the edge direction
  only drives layout. This is a layout device, not a navigation arrow.
- The fish-level keeps `Submit Claim` on Client's left and puts `Decide Claim` and `Request
  Additional Document` on Analyst's right. Pele has one layout direction per diagram, and a normal
  include edge puts every base on the left of its included behavior. The two analyst bases therefore
  use a backward dashed edge written from the included behavior to the base:
  `Record_Claim_History incRecordDecide @ <-- "«include»" -- Decide_Claim` with
  `style incRecordDecide stroke-dasharray: 5 4, color: var(--_m)`. The arrowhead still points at
  the included behavior, and the explicit label makes it read as a normal `«include»` arrow.
  This is a layout device, not a semantic reversal; the traceability table below is the semantic
  record.
- The included behaviors form the middle column: Submit's four includes sit to its right, and the
  analyst-side includes sit to the left of Decide/Request. `Record Claim History`, `Notify Client`,
  and `Verify Analyst Assignment` receive include arrows from both sides.
- `<<include>>` arrows point from the base use case to the required included behavior.
- No `<<extend>>` or generalization is drawn; no optional extension or specialization in the
  implemented flows warranted one without inventing behavior.
- Only the sea and fish levels are drawn. No kite-level diagram is created.

## Sea-level use cases

Each row is a use case in `use-case-sea-level.mmd`. “Primary evidence” is the actor-facing path; the
API route is included where it clarifies the interaction.

| Use case | Actor(s) | Primary evidence |
|---|---|---|
| Register Account | Client | `AuthPage.tsx` register mode; `AuthController::register`; `POST /api/register` |
| Sign In | Client, Analyst | `AuthPage.tsx`; `AuthController::login`; `POST /api/login` |
| Manage Profile | Client, Analyst | `Profile.tsx`; `AuthController::updateProfile`, photo and 2FA endpoints; `AccountController` |
| View Notifications | Client, Analyst | `Shell.tsx` `Notifications`; `GET /api/notifications`, read/read-all routes |
| Manage Claim Drafts | Client | `ClaimForm.tsx` `Drafts`; `DraftController`; `/api/drafts` |
| Submit Claim | Client | `ClaimForm.tsx`; `ClaimService::submit` / `createOnce`; `POST /api/claims` |
| Track Claim | Client | `ClaimList.tsx`, `ClaimDetail.tsx`; `GET /api/claims`, `/api/claims/{id}`, `/history` |
| Resubmit Claim | Client | `ClaimDetail.tsx` “Edit & resubmit”; `ClaimService::resubmit`; `PUT /api/claims/{id}` |
| Upload Claim Document | Client | `ClaimDetail.tsx` upload; `DocumentController::store`; `ClaimPolicy::uploadDocument` |
| Discuss Claim | Client, Analyst | `ClaimDetail.tsx` chat; `CollaborationController::messages` / `sendMessage`; allowed to claim owner or assigned analyst |
| Browse Claim Queue | Analyst | `ClaimList.tsx` scopes; `/api/claims/unassigned`, `/api/claims/my-assignments`; `Shell.tsx` nav |
| Take Claim | Analyst | `ClaimDetail.tsx` “Assign to me”; `ClaimService::assign`; `POST /api/claims/{id}/assign` |
| Review Claim | Analyst | `ClaimDetail.tsx`; `GET /api/claims/{id}`, history and documents; `ClaimPolicy::view` |
| Decide Claim | Analyst | `ClaimDetail.tsx` decision form; `ClaimService::decide`; `PATCH /api/claims/{id}/status`; `ClaimPolicy::decide` |
| Request Additional Document | Analyst | `ClaimDetail.tsx` request form; `CollaborationController::requestDocument`; `POST /api/claims/{id}/document-requests` |
| View Analytics | Analyst | `Admin.tsx` `Analytics`; `AnalyticsController::index`; analyst/admin API policy |
| Export Claims | Analyst | `ClaimList.tsx` CSV/XLSX controls for non-clients; `ClaimController::export`; `GET /api/claims/export` |

Actor-to-use-case associations are plain lines. The shared use cases (`Sign In`, `Manage Profile`,
`View Notifications`, `Discuss Claim`) deliberately have one association per participating actor.
Client is on the left and Analyst is on the right.

The following implemented admin-only goals are intentionally **not** in the diagram because the
Admin role is revoked: `Manage Users`, `Manage Catalog`, `Record Claim Payment`, and
`Review Deletion Request`. Admin read-only claim monitoring was already not a separate goal.

## Fish-level traceability

The fish-level diagram repeats three sea-level base use cases with exactly the same names and shows
only their required included behavior. No Kite-level diagram is created.

| Sea-level base | Included fish-level behavior | Evidence |
|---|---|---|
| Submit Claim | Validate Claim Data | `ClaimInputRequest` rules (required fields, amount, dates) |
| Submit Claim | Generate Claim Number | `ClaimService::createOnce` claim sequence and `CLM-YYYY-NNN` format |
| Submit Claim | Record Claim History | `ClaimHistoryService::record` on `submitted` |
| Submit Claim | Notify Analyst | `ClaimService::createOnce` notifies every active analyst |
| Decide Claim | Verify Analyst Assignment | `ClaimPolicy::decide` requires `assigned_to` = current analyst |
| Decide Claim | Validate Decision | `ClaimDecisionRequest`; partial approval amount rule in `ClaimService::decide` |
| Decide Claim | Record Claim History | `ClaimHistoryService::record` on `status_changed` |
| Decide Claim | Notify Client | `NotificationService` call in `ClaimService::decide` |
| Request Additional Document | Validate Document Request | `CollaborationController::requestDocument` title/instructions validation |
| Request Additional Document | Verify Analyst Assignment | `Gate::authorize('decide', $claim)` in `requestDocument` |
| Request Additional Document | Set Claim to Needs Info | `requestDocument` calls `ClaimService::decide(..., 'Needs Info')` |
| Request Additional Document | Record Claim History | `status_changed` plus `document_requested` history events |
| Request Additional Document | Notify Client | `ClaimService::decide` sends the status notification |

`Record Claim History` and `Notify Client` are shared includes, so they receive several include
arrows. This is intentional and matches the shared behavior in code.

## Activity diagram (P04)

The activity diagram models the sea-level **Submit Claim** use case end to end. It starts at the
initial node and ends when the saved claim is shown. The client enters the patient and service
details, optionally selects supporting documents, reviews and confirms the claim, and submits it.
The system validates the data, generates the claim number, creates the claim, records the submission
in history, notifies active analysts, and uploads any selected documents. A failed upload can be
retried without resubmitting the claim.

`Submit Claim` was chosen because it is the entry point of the claim lifecycle and exercises the
implemented validation, numbering, history, notification, and upload-retry behavior. The activity
does not combine `Decide Claim`, `Request Additional Document`, or any other use case.

### Notation and layout

- Two vertical swimlanes: `Client` and `HealthGuard Claim System`. The system lane groups SPA and API
  actions; it is not an actor. Admin does not appear.
- Initial node: black circle (`(( ))` plus `style start fill:#222,stroke:#222`).
- Actions: rounded rectangles (`( )`), named after the implemented action.
- Decision nodes: `Valid claim data?` and `Upload failed?` diamonds, with `[valid]`/`[invalid]` and
  `[yes]`/`[no]` guards. Guards are quoted in the source because Mermaid treats a bare `[` as the
  start of a node shape.
- Merge node: the small unlabelled diamond before `Enter claim details` rejoins the initial path and
  the validation-error retry path. It is a merge, not a join.
- Object node: `Claim` rectangle between `Create claim` and `Record claim history`, labelled with the
  `App\Models\Claim` class name. The same claim is used by history, notification, and document
  upload.
- Final-activity node: double circle after `View saved claim`. No final-flow node is used because
  both the validation and upload failure paths loop back rather than terminate a branch.
- No fork/join: claim-number allocation, claim insert, history, and analyst notification run
  sequentially inside the submit transaction. Active-analyst notifications are a sequential loop.
- The optional document selection and upload step is included because it is part of the submit
  wizard. The separate `Upload Claim Document` sea-level goal covers adding documents later from the
  claim detail page.

### Flow evidence

| Activity step | Lane | Evidence |
|---|---|---|
| Open/enter/review/submit | Client | `ClaimForm.tsx` four-step form (`Patient`, `Service`, `Documents`, `Review`) and `submit()` handler; `POST /api/claims` |
| Validate claim data | System | `ClaimInputRequest::rules`; `ClaimService::submit` authorization; form `validation` / `fieldErrors` feedback |
| Review validation errors | Client | `ClaimForm.tsx` validation state and step navigation |
| Generate claim number | System | `ClaimService::createOnce` claim sequence and `CLM-YYYY-NNN` format |
| Create claim | System | `ClaimService::createOnce` (`status = Pending`, `date_submitted`) |
| Claim object | System | `App\Models\Claim` / `claims` table |
| Record claim history | System | `ClaimHistoryService::record(... 'submitted', ...)` in `ClaimService::createOnce` |
| Notify active analysts | System | active-analyst query and `NotificationService::send(... 'claim_submitted')` in `ClaimService::createOnce` |
| Upload selected documents | System | `ClaimForm.tsx` upload loop; `DocumentController::store`; `DocumentUploadRequest` / `SafeUpload` (10 MB limit) |
| Retry failed upload | Client | `ClaimForm.tsx` per-file error and retry control (`savedClaim`, `submit(file)`) |
| View saved claim | Client | `ClaimForm.tsx` success toast and `navigate('/claims/' + claimId)` |

### Activity limitations

- The activity includes the submit wizard's optional attachment step, but does not expand the
  separate `Upload Claim Document` goal. Adding documents from the claim detail page is outside this
  activity.
- Draft conversion is not drawn. `ClaimService::createOnce` deletes the source draft after claim
  creation; `Manage Claim Drafts` is a separate sea-level goal.
- The idempotent `submission_key` replay path is not drawn. It prevents duplicate claims when a
  response is lost; it is an internal retry safeguard, not a separate business branch.
- `Upload failed?` groups client-side file checks and server upload errors. The SPA validates files
  before upload (`validateFile`) and `DocumentUploadRequest` / `SafeUpload` enforce the server
  whitelist and 10 MB limit; the retry path is the same.
- Claim-creation exceptions (for example, a database failure) are not drawn. The SPA action wrapper
  reports the error and leaves the form available.
- Admin is absent; payment and admin-only actions are outside the diagram.

## Class diagram (P05)

Static model of the implemented domain. Classes, attributes and operations come from the Eloquent
models, their casts and relations, the migrations, and `app/Enums/ClaimStatus.php`. It is not an
ERD: relations and domain helpers are drawn as operations, and the status enumeration is a class.

### Classes and evidence

| Class | Evidence |
|---|---|
| `User` | `app/Models/User.php`; `0001_01_01_000000_create_users_table.php`; `2026_06_10_154004_add_role_to_users_table.php`; `2026_06_10_161000_add_profile_fields_to_users_table.php`; `2026_06_10_170000_add_profile_photo_to_users_table.php`; `2026_06_18_100000_add_dob_and_bpjs_to_users_table.php`; `2026_11_01_000002_add_product_workflows.php` (`is_active`, 2FA, `locale`) |
| `Claim` | `app/Models/Claim.php`; `2026_06_10_154021_create_claims_table.php`; `2026_06_10_155000_add_assigned_to_claims.php`; `2026_06_18_000000_add_approved_amount_to_claims_table.php`; `2026_06_18_200000_add_bpjs_number_to_claims_table.php`; `2026_11_01_000001_create_claim_histories_and_indexes.php` (dates); `2026_11_21_000000_add_claim_disease_and_description.php`; `2026_11_27_000000_add_submission_key_to_claims_table.php` |
| `ClaimStatus` | `app/Enums/ClaimStatus.php` (five statuses, `canResubmit()`) |
| `ClaimHistory` | `app/Models/ClaimHistory.php`; `2026_11_01_000001_create_claim_histories_and_indexes.php` |
| `Document` | `app/Models/Document.php`; `2026_06_10_154022_create_documents_table.php`; `request_id`/`message_id` in `2026_11_01_000002_add_product_workflows.php` |
| `ClaimMessage` | `app/Models/ClaimMessage.php`; `claim_messages` in `2026_11_01_000002_add_product_workflows.php` |
| `ClaimDocumentRequest` | `app/Models/ClaimDocumentRequest.php`; `claim_document_requests` in `2026_11_01_000002_add_product_workflows.php` |
| `ClaimPayment` | `app/Models/ClaimPayment.php`; `claim_payments` in `2026_11_01_000002_add_product_workflows.php` |
| `Notification` | `app/Models/Notification.php`; `2026_06_10_162000_create_notifications_table.php` |

`User::clientId()` formats the derived `CL-%06d` client identifier and is drawn as the derived
attribute `/clientId`. The attribute lists are representative rather than exhaustive: timestamps,
Sanctum tokens, sessions, cache and job tables are omitted, and so are the less central `User`
columns (`username`, `address`, `date_of_birth`, `two_factor_*`, `locale`) so the class boxes stay
narrow. They remain in `app/Models/User.php` and the user migrations.

**Two secondary tables are not drawn, for legibility.** `ClaimDraft` (`claim_drafts`) and
`DeletionRequest` (`deletion_requests`) are single-user rows with no methods and no participation in
the claim lifecycle in this diagram: a draft is deleted when it becomes a claim
(`ClaimService::createOnce`), and a deletion request only enters the (revoked) admin review flow.
They are documented here with their evidence instead of adding two more boxes and three more edges
to an already hub-shaped model. `ClaimPayment` is kept because client resubmission and analyst
decisions consult it directly.

### Relationships and multiplicity

| Relationship | Reading in both directions | Evidence |
|---|---|---|
| `User "1" -- "0..*" Claim : submits` | A claim has exactly one owning client; a user may own zero or more claims. | `claims.user_id` FK, `cascadeOnDelete`; `User::claims()`; `Claim::user()` |
| `User "0..1" -- "0..*" Claim : reviews` | A claim has zero or one assigned analyst; an analyst may be assigned zero or more claims. | `claims.assigned_to` nullable FK, `nullOnDelete`; `User::assignments()`; `Claim::assignedAnalyst()` |
| `User "0..1" -- "0..*" ClaimHistory : acts in` | A history row has zero or one actor (system events and retention deletion are null); a user may appear in many rows. | `claim_histories.actor_id` nullable FK; `ClaimHistory::actor()` |
| `User "1" -- "0..*" Notification : receives` | A notification belongs to one user; a user receives zero or more. | `notifications.user_id` FK |
| `User "0..1" -- "0..*" ClaimMessage : writes` | A message has zero or one author (retention can null it); a user writes zero or more. | `claim_messages.user_id` nullable FK |
| `Claim "0..*" -- "1" ClaimStatus : has` | Every claim has exactly one status value; a status value classifies zero or more claims. | `claims.status` cast to the enum; `ClaimStatus.php` |
| `Document "0..*" --* "1" Claim : belongs to` | A claim owns zero or more documents; a document belongs to exactly one claim. | `documents.claim_id` FK, `cascadeOnDelete` |
| `ClaimHistory "1..*" --* "1" Claim : records` | A claim owns at least one history row (submission writes one); a row belongs to one claim. | `ClaimService::createOnce` records `submitted`; `cascadeOnDelete` |
| `ClaimMessage "0..*" --* "1" Claim : discusses` | A claim owns zero or more messages; a message belongs to one claim. | `claim_messages.claim_id` FK, `cascadeOnDelete` |
| `ClaimDocumentRequest "0..*" --* "1" Claim : requests` | A claim owns zero or more requests; a request belongs to one claim. | `claim_document_requests.claim_id` FK, `cascadeOnDelete` |
| `ClaimPayment "0..1" --* "1" Claim : settles` | A claim has zero or one payment (unique `claim_id`); a payment belongs to one claim. | `claim_payments.claim_id` FK, `unique()`, `cascadeOnDelete` |
| `Notification "0..*" -- "0..1" Claim : concerns` | A notification may point at one claim; a claim may have many notifications. | `notifications.claim_id` string, written from `NotificationService::send` |
| `Document "0..*" -- "0..1" ClaimDocumentRequest : fulfils` | A document may answer one request; a request may be answered by zero or more documents. | `documents.request_id` nullable FK, `nullOnDelete` |
| `Document "0..*" -- "0..1" ClaimMessage : posted in` | A document may belong to one chat message; a message may carry zero or more documents. | `documents.message_id` nullable FK, `nullOnDelete` |

**Composition.** The five claim-owned parts all cascade from the claim and cannot be shared between
claims or outlive one, so they are drawn as composition (`part "…" --* "1" Claim`) with the whole on
the right and the right-hand multiplicity `1`, following the P05 rule "Angka di sebelah kanan hanya
boleh 1". **No aggregation is drawn**: nothing in this schema is a shareable, independently existing
part.

### Modelling decisions and exclusions

- Operations are only real `User`/`Claim`/`ClaimHistory`/`Document`/`ClaimMessage`/`Notification`
  relation and helper methods. `ClaimPayment` and `ClaimDocumentRequest` declare no methods, so their
  operation compartment is empty rather than filled with invented behaviour.
- The diagram is laid out top-to-bottom with tight rank spacing (about 1156 × 1582 px at a fixed
  16 px font) so the labels stay large when the figure is scaled to page width. A left-to-right,
  twelve-class version measured 1396 × 1783 px and was rejected as too small to read; dropping the
  two secondary tables above and tightening spacing raised the effective text size by roughly 40%.
- `Notification` has no Eloquent claim relation; its claim link is a `claim_id` string reference. The
  association is drawn from the column and is not a foreign key.
- Associations backed only by a foreign-key column (`ClaimPayment`) are drawn without inventing
  relation methods.
- `ClaimPayment` is kept as a domain entity, not as admin participation: `Claim::payments()` gates
  client resubmission and analyst decisions on a `paid`/`settled` payment. No Admin class, lifeline,
  use case or deployment responsibility appears anywhere in the set.
- `Provider`, `ClaimCategory`, and `AnalystInvitation` are excluded: they are catalog/invitation
  tables managed through admin-only endpoints, have no foreign key to `claims`, and the Admin role is
  revoked. `claim_sequences` is a numbering counter used inside `ClaimService`, not a domain class.
- `ClaimHistory` immutability is enforced in `booted()` (`updating`/`deleting` throw); it is a
  constraint, not listed as an operation.
- The `role` attribute is kept because it is a stored claim-domain field; no `Admin` class or admin
  responsibility is modelled.

## Sequence diagram (P06)

### Chosen use case and why

**Decide Claim** from the sea-level use case diagram. It is the analyst's core goal and the only flow
that exercises request validation, policy authorization, the status enumeration, an immutable
history write, and a client notification in one interaction — enough real messages to show ordering
without inventing any.

### Lifelines

| Lifeline | Stereotype | Evidence |
|---|---|---|
| `Analyst` | actor | `User::isAnalyst`, `role:analyst` routes, `ClaimDetail.tsx` |
| `ClaimDetail` | «boundary» | `Health_Guard-frontend/src/app/portal/ClaimDetail.tsx` decision form and `api.patch("/claims/"+id+"/status")` |
| `ClaimController` | «control» | `app/Http/Controllers/ClaimController.php::updateStatus` |
| `ClaimDecisionRequest` | «control» | `app/Http/Requests/ClaimDecisionRequest.php` (`authorize()` and `rules()`) |
| `ClaimPolicy` | «control» | `app/Policies/ClaimPolicy.php::decide` |
| `ClaimService` | «control» | `app/Services/ClaimService.php::decide` |
| `ClaimHistoryService` | «control» | `app/Services/ClaimHistoryService.php::record` |
| `NotificationService` | «control» | `app/Services/NotificationService.php::send` |
| `Claim`, `ClaimHistory`, `Notification` | «entity» | `app/Models/*`, `claim_histories` / `notifications` tables |

The boundary/control/entity split matches the implemented MVC layering (React view, Laravel
controller/service/policy, Eloquent entity), not a generic textbook mapping. `MailService` has no
lifeline: the conditional post-commit mail is drawn as a note on `NotificationService`, which keeps
the diagram at ten object lifelines instead of eleven.

Layout choice for legibility: one scenario is drawn with a single `alt` frame (`analyst is not the
assignee` versus `assigned analyst`) and with validation rules and the optional mail step as notes.
The guards are still fully traceable in the table below and are not invented behaviour; they were
previously nested `alt`/`opt` frames, which made the figure three times as wide and hard to read.

### Guards, branches and returns

| Guard / branch | Evidence |
|---|---|
| `status` must be a `ClaimStatus` value; `notes` required for `Rejected` and `Needs Info`; `approved_amount` required for `Partially Approved`, `> 0` and `<= claim.amount` | `ClaimDecisionRequest::rules` |
| 403 when `assigned_to` is not the signed-in analyst | `ClaimDecisionRequest::authorize`, `ClaimPolicy::decide`, `Gate::forUser(...)->authorize('decide', …)` in `ClaimService::decide` |
| 422 when a partially approved amount exceeds the claim amount (re-validated inside the service) | `Validator::make(... 'max:'.$claim->amount)` in `ClaimService::decide` |
| Unchanged claim returns the existing claim with no history and no notification | `if (! $claim->isDirty()) { return … }` |
| Success writes `status_changed` history and one `status_changed` notification; the UI then reloads the claim and its history | `ClaimService::decide`; `ClaimDetail.tsx` `reload()` (`query.reload()`, `history.reload()`) |
| Mail is optional and post-commit | `NotificationService::send` (`MailService::available()`, `hasVerifiedEmail()`, `DB::afterCommit`) |

Calls are solid arrows; every return and every HTTP response is a dashed arrow. Execution
rectangles cover the controller, request, service, history and notification activations. No
lifeline is destroyed (`X`), because no participant ceases to exist in this interaction.

### Not drawn

- The 409 guard for a claim that already has a `paid`/`settled` payment
  (`abort_if($claim->payments()->whereIn('status', ['paid','settled'])->exists(), 409)`) sits between
  `fill` and `save`. It would add another branch for a rare state and crowd the frame, so it is
  recorded here instead.
- Transaction retry (`DB::transaction(..., 5)`), rollback, deadlock handling and mail-failure logging
  (`Log::warning('notification.email_failed', …)`).
- The analyst's own claim list and notification bell; the scenario starts when the analyst opens the
  assigned claim.

## Object diagram (P09 — PDF not supplied)

Snapshot of the class model at one moment: **claim `CLM-2026-0142` was just approved by its assigned
analyst and the client has not opened the decision notification yet.**

- Ten objects, each an instance of a class in the class diagram: `client_2041 : User`,
  `analyst_17 : User`, `claim_0142 : Claim`, two `ClaimHistory` rows (`submitted`, `status_changed`),
  one `ClaimDocumentRequest` (`fulfilled`), two `Document`s (the original invoice and the requested
  discharge summary), and one `Notification`.
- Every link corresponds to a class association: claim→client (`submits`), claim→analyst (`reviews`),
  claim→histories / documents / document request (composition parts), history→actor, document→request
  (`fulfils`), notification→client (`receives`) and notification→claim (`concerns`).
- Names follow `instanceName : ClassName` and are underlined in the render.
- **All values are synthetic illustrations.** No real patient, claim, account or document data is
  used, and no secret appears.
- No operations are shown, as required for an instance snapshot.
- The state is consistent with the implemented workflow: `Needs Info` → resubmit → `Pending` →
  `Approved` with `approved_amount = amount`, one fulfilled document request, and an unread
  `status_changed` notification.

## Deployment diagram (P10 — PDF not supplied)

One diagram at the detail level the repository actually supports: the Docker Compose topology.

| Node | Kind | Evidence |
|---|---|---|
| Client workstation | «device» | Browser accessing the published frontend port (`README.md`, `vite.config.ts` for local dev) |
| Docker host | «device» | `compose.yaml`; optional Ubuntu 24.04 VM from `main.tf` (`azurerm_linux_virtual_machine`) |
| frontend container | «execution environment» | `compose.yaml` `frontend`, `Health_Guard-frontend/Dockerfile` (`nginx:stable-alpine`) |
| backend container | «execution environment» | `compose.yaml` `backend`, `Health_Guard-backend/Dockerfile` (`php:8.4-apache`) |
| db container | «execution environment» | `compose.yaml` `db` (`mysql:8.4`) |
| mailpit container | «execution environment» | `compose.yaml` `mailpit` (`axllent/mailpit:v1.27`, profile `mail-dev`) |

| Artifact | Hosted on | Evidence |
|---|---|---|
| Web browser | client workstation | user entry point |
| SPA build (`index.html` + `/assets`) | frontend | `Health_Guard-frontend/Dockerfile` copies `dist` to `/usr/share/nginx/html` |
| `default.conf` | frontend | `Health_Guard-frontend/docker/default.conf` |
| Laravel API (`public/index.php` + `app/`) | backend | `Health_Guard-backend/Dockerfile`, `docker/apache.conf` |
| `healthguard-entrypoint` | backend | `docker/entrypoint.sh` (config cache, migrate, storage link, APP_KEY handling) |
| private claim documents + profile photos, APP_KEY | backend volumes | `compose.yaml` volumes `storage`, `appdata` |
| healthguard schema (`users`, `claims`, `claim_histories`, `documents`, …) | db | migrations; `MYSQL_DATABASE` |
| MySQL data files | db volume `dbdata` | `compose.yaml` |
| captured mail store | mailpit | `axllent/mailpit` |

| Communication path | Label | Evidence |
|---|---|---|
| client → frontend | HTTP :8080, published on `127.0.0.1` | `compose.yaml` ports `127.0.0.1:${HEALTHGUARD_PORT:-8080}:80` |
| frontend → backend | HTTP `/api/` and `/storage/`, `proxy_pass backend:80` | `Health_Guard-frontend/docker/default.conf` |
| backend → db | MySQL protocol `db:3306` | `compose.yaml` `DB_HOST: db`, `DB_PORT: 3306` |
| backend → mailpit | SMTP `mailpit:1025`, optional `mail-dev` profile | `compose.yaml` (`MAIL_PORT`, profile), default `MAIL_MAILER=array` |

Deliberate limits:

- No TLS is drawn. The Compose bootstrap terminates plain HTTP and the README states TLS would come
  from an external proxy; that proxy is not in this repository.
- The Terraform `monolith_mode` variant (host nginx + PHP-FPM + SQLite on the same VM, no containers)
  is a separate deployment route and is not drawn. The host node is labelled so it covers the VM used
  by both routes.
- The Mailpit web UI port 8025, host backups under `docker/`, the CI runner, and external SMTP are
  omitted as not part of the runtime the diagram describes.
- No IP addresses, credentials, tokens or secret values appear; container names, image tags and
  internal service ports are configuration, not secrets.

## Deliberate scope choices and limitations

- **Fish-level is a focused decomposition, not a complete one.** It expands the three core
  claim-handling bases (submit, decide, request documents). The other sea-level goals are not
  decomposed. `Record Claim Payment` is admin-only and is excluded by the Admin revocation, so it is
  not a fourth base.
- **Reset Password** (`AuthPage.tsx`, `/forgot-password`, `/reset-password`,
  `AccountController::forgot`/`reset`) and **Accept Invitation** (`/accept-invitation`,
  `AdminController::accept`) are implemented but omitted from the sea-level goal set to keep the
  account-access area focused. They are alternate entry flows, not preconditions for the claim
  goals shown.
- **Request Account Deletion** is folded into `Manage Profile` because it is submitted from the
  profile page (`Profile.tsx`, `POST /api/deletion-requests`). Admin review is implemented but
  excluded because Admin is revoked.
- **Guide** (`Shell.tsx` `Guide`) is static help content and is not modelled as a system goal.
- **Admin revocation.** Admin-only goals (user management, catalog management, payment recording,
  deletion-request review) are omitted even though the backend still implements and authorizes
  them. This follows the 2026-12-02 scope revision in
  [../diagram-agent-task.md](../diagram-agent-task.md). No Admin actor or admin-only behavior is
  drawn, and `Decide Claim` is associated only with Analyst.
- **Notifications** are in-app. Real-time streaming is an implementation detail; `View
  Notifications` is the actor-facing goal.
- **No `<<extend>>` or generalization is drawn.** `Resubmit Claim` is modelled as a separate
  sea-level goal because it is a complete client-initiated interaction with its own validation and
  notification path. Forcing an extend from resubmit to submit would misrepresent the normal
  submission flow.
- **Upload Claim Document is client-only as a standalone goal.** `ClaimPolicy::uploadDocument`
  permits the owning client. An analyst can attach a file only to a chat message when the analyst
  can decide the claim (`DocumentController::store` checks `message_id` plus the decide policy);
  that is part of `Discuss Claim`, not a separate analyst upload goal.
- **Export Claims follows the SPA, not the raw API surface.** `GET /api/claims/export` is available
  to authenticated roles and clients can export their own filtered rows, but `ClaimList.tsx` shows
  the CSV/XLSX controls only to non-clients. The diagram associates export with Analyst only; Admin
  is revoked.
- **No payment gateway actor.** `PaymentController::record` is a manual admin-only action limited to
  `Approved` / `Partially Approved` claims. It is excluded with the Admin role, and there is no
  gateway integration to model.
- **Claim status model.** The implemented statuses are `Pending`, `Needs Info`, `Approved`,
  `Rejected`, and `Partially Approved` (`ClaimStatus.php`). Assignment is not a status. The
  diagrams use only the `Needs Info` status name where the included behavior requires it.

## Evidence consistency notes

- `Request Additional Document` sets `Needs Info` through `ClaimService::decide`. This is why the
  fish-level diagram shows `Set Claim to Needs Info`, `Record Claim History`, and `Notify Client`
  as includes of the request use case, even though the controller also writes a separate
  `document_requested` history event.
- `Take Claim` is limited to unassigned `Pending` claims and records history/notification in
  `ClaimService::assign`. It is left as a sea-level goal rather than decomposed; its behavior is
  one assignment action, not a reusable included use case in the fish-level scope.
- `Decide Claim` can also set `Needs Info` directly through the decision endpoint. The fish-level
  diagram does not show `Set Claim to Needs Info` as an include of `Decide Claim` because it is an
  optional outcome, not required behavior of every decision.
- The SPA route `/admin` is reachable in the router for any signed-in user, but the API enforces
  `role:admin` on every admin endpoint. That admin surface is implemented, but it is outside the
  diagram scope because the Admin role is revoked; the diagrams follow the enforced role for the
  actors that remain.

## Rendering and verification

Both sources render with Pele 1.13.0:

```powershell
cd docs/diagrams
npm install
npm run render -- --png
```

Results:

- Sea level: 797 × 1846 SVG; Client on the left and Analyst on the right, both outside the
  boundary; all 17 use cases inside; no Admin actor and no admin-only use case.
- Fish level: 1470 × 1092 SVG; Client on the left and Analyst on the right; `Submit Claim` on the
  Client side and `Decide Claim` plus `Request Additional Document` on the Analyst side; three
  sea-level bases plus nine included behaviors; every rendered include arrow points from the base
  to the included use case. Four includes use the normal `..> : include` form; the nine analyst-side
  includes use the backward dashed form described above.
- Activity: 715 × 1893 SVG; two lanes (`Client`, `HealthGuard Claim System`); 12 rounded actions,
  one initial node, one final-activity node, three diamonds (validation decision, merge, upload
  failure), one `Claim` object node, 19 control-flow arrows, and four guards (`[valid]`, `[invalid]`,
  `[yes]`, `[no]`); no Admin.
- Both use case SVGs and their 2x PNG previews were inspected for clipping, missing labels, and
  arrowheads. Actor-to-use-case associations render as plain lines with no arrowheads. The only use
  case arrowheads are on the 13 dashed include arrows; nine of those use the backward-edge layout
  device described above.
- The activity SVG and 2x PNG were inspected for lane order, node shapes, guard labels, loop
  routing, object-node placement, and clipping. The validation-error loop and the upload-retry loop
  both rejoin their upstream action; neither is a fork/join. No Kite-level diagram was created.
- Class: 1156 × 1582 SVG (was 1396 × 1783 before the readability pass); 9 classes plus the
  `ClaimStatus` enumeration, 14 association lines (multiplicities printed at both ends), five of them
  compositions with the whole `Claim` on the right and multiplicity `1`; no Admin class. Operations
  compartment is empty only where the model declares no methods. The 2x PNG was inspected: boxes,
  multiplicities, diamonds and labels are unclipped, and the larger type is readable at page width.
- Sequence: 2620 × 1841 SVG (was 2974 × 2080 before the readability pass); 1 actor and 10 object
  lifelines in call order — `ClaimDetail`, `ClaimController`, `Claim`, `ClaimDecisionRequest`,
  `ClaimPolicy`, `ClaimService`, `ClaimHistoryService`, `NotificationService`, `ClaimHistory`,
  `Notification` — with «boundary»/«control»/«entity» stereotypes; one `alt` frame with two branches
  and single-bracket guard labels; three notes for the decision guards and the optional mail step;
  activation rectangles at the controller, request, service, history and notification lifelines;
  larger type (14 px messages, 15 px actors, 13 px notes) and no destruction `X`.
- Object: 1359 × 833 SVG; 10 underlined instances, 12 plain links, one snapshot note; no synthetic
  value duplicated from repository fixtures.
- Deployment: 1202 × 1043 SVG; 6 nodes (2 «device», 4 «execution environment») and 11 artifacts,
  4 labelled communication paths; no secret, IP address or token in the diagram.
- Every new source was rendered without a parse error by `npm run render -- … --png`, and each PNG
  was visually inspected for clipping, missing labels, arrowheads, diamonds, underlining and frame
  nesting. The sequence tail was corrected once: the success return originally sat outside the
  decision frame and now appears only inside the valid-decision branch.
- The render helper rewrites SVG from `.mmd`; PNG previews are optional and require
  Chrome/Chromium (or a `CHROME` path).

## Working tree

The pre-existing modifications to `DOCKER.md`, `README.md`, and `main.tf` were left untouched.
`docs/diagram-agent-task.md` was updated only to record the Admin revocation and its diagram-scope
consequences. All diagram files are under `docs/diagrams/`. No application code, migration,
environment file, Terraform file, container configuration or database was modified for this task.
