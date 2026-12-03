<?php

namespace App\Http\Controllers;

use App\Enums\ClaimStatus;
use App\Http\Resources\AdminResource;
use App\Http\Resources\UserResource;
use App\Models\AdminAuditLog;
use App\Models\AnalystInvitation;
use App\Models\Claim;
use App\Models\ClaimCategory;
use App\Models\ClaimHistory;
use App\Models\ClaimPayment;
use App\Models\DeletionRequest;
use App\Models\Document;
use App\Models\Notification;
use App\Models\Provider;
use App\Models\User;
use App\Services\AdminAuditService;
use App\Services\ClaimHistoryService;
use App\Services\MailService;
use App\Services\NotificationService;
use App\Services\RetentionService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * Explicit, allowlisted data management for the singleton administrator.
 * There is no generic table browser, raw SQL, credential display or document
 * download here: every action maps to a named endpoint that validates input,
 * respects domain workflows and writes an audit event.
 */
class AdminPortalController extends Controller
{
    private const MAX_PER_PAGE = 100;

    public function overview(Request $request)
    {
        $slaHours = (int) config('healthguard.sla_hours');
        $byStatus = Claim::query()
            ->selectRaw('status, COUNT(*) as count, COALESCE(SUM(amount), 0) as amount')
            ->groupBy('status')->get();

        return response()->json([
            'claims' => [
                'total' => (int) $byStatus->sum('count'),
                'amount' => (string) $byStatus->sum('amount'),
                'by_status' => $byStatus,
                'pending_overdue' => Claim::where('status', ClaimStatus::Pending->value)
                    ->where('date_submitted', '<', now()->subHours($slaHours))->count(),
                'unassigned' => Claim::whereNull('assigned_to')->where('status', ClaimStatus::Pending->value)->count(),
            ],
            'payments' => ClaimPayment::query()
                ->selectRaw('status, COUNT(*) as count, COALESCE(SUM(amount), 0) as amount')
                ->groupBy('status')->get(),
            'accounts' => User::query()->selectRaw('role, COUNT(*) as count')->groupBy('role')->get(),
            'recent_claims' => Claim::query()->latest('date_submitted')->limit(5)
                ->get(['id', 'claim_id', 'client_name', 'status', 'amount', 'date_submitted']),
            'recent_activity' => ClaimHistory::query()->with('claim:id,claim_id')->latest('created_at')->limit(10)
                ->get(['id', 'claim_id', 'event', 'from_status', 'to_status', 'created_at'])
                ->map(fn (ClaimHistory $row) => [
                    'id' => $row->id,
                    'claim_id' => optional($row->claim)->claim_id,
                    'event' => $row->event,
                    'from_status' => $row->from_status,
                    'to_status' => $row->to_status,
                    'created_at' => $row->created_at,
                ]),
            'administrator' => (new AdminResource($request->user()))->resolve(),
        ])->header('Cache-Control', 'no-store');
    }

    public function users(Request $request)
    {
        $data = $request->validate([
            'page' => 'sometimes|integer|min:1',
            'q' => 'sometimes|nullable|string|max:255',
            'role' => 'sometimes|in:client,analyst',
        ]);
        $query = User::query()
            ->whereIn('role', ['client', 'analyst'])
            ->withCount(['claims', 'assignments']);

        if (! empty($data['q'])) {
            $term = '%'.addcslashes($data['q'], '%_\\').'%';
            $query->where(fn ($q) => $q->where('name', 'like', $term)->orWhere('email', 'like', $term));
        }
        if (! empty($data['role'])) {
            $query->where('role', $data['role']);
        }

        $page = $query->orderBy('id')->paginate($this->perPage($request));

        return response()->json($page->through(fn (User $user) => array_merge(
            (new UserResource($user))->resolve(),
            ['claims_count' => $user->claims_count, 'assignments_count' => $user->assignments_count],
        )));
    }

    public function showUser(int $id)
    {
        $user = User::whereIn('role', ['client', 'analyst'])->findOrFail($id);

        return response()->json(array_merge((new UserResource($user))->resolve(), [
            'claims_count' => $user->claims()->count(),
            'assignments_count' => $user->assignments()->count(),
        ]))->header('Cache-Control', 'no-store');
    }

    public function updateUser(Request $request, int $id, AdminAuditService $audit)
    {
        $data = $request->validate(['is_active' => 'required|boolean']);
        $user = User::whereIn('role', ['client', 'analyst'])->findOrFail($id);
        $before = (bool) $user->is_active;
        DB::transaction(function () use ($user, $data) {
            $user->update(['is_active' => $data['is_active']]);
            if (! $data['is_active']) {
                $user->tokens()->delete();
            }
        });
        $audit->record($request->user(), 'user.access_updated', 'user', $user->id, 'success',
            ['is_active' => ['from' => $before, 'to' => (bool) $data['is_active']]], $request);

        return response()->json((new UserResource($user->fresh()))->resolve());
    }

    public function invite(Request $request, AdminAuditService $audit, MailService $mail)
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email'), Rule::unique('admin_accounts', 'email')],
        ]);
        $email = strtolower($data['email']);
        $token = bin2hex(random_bytes(32));
        $invite = AnalystInvitation::create([
            'email' => $email,
            'token_hash' => hash('sha256', $token),
            'invited_by_admin_id' => $request->user()->id,
            'expires_at' => now()->addDay(),
        ]);
        $url = rtrim(config('healthguard.frontend_url'), '/').'/accept-invitation?token='.$token;
        if ($mail->available()) {
            $mail->send($email, 'HealthGuard analyst invitation', "An administrator invited you to HealthGuard. This link expires in 24 hours:\n".$url);
        }
        $audit->record($request->user(), 'analyst.invited', 'analyst_invitation', $invite->id, 'success', ['email' => $email], $request);

        return response()->json(['id' => $invite->id, 'email' => $email, 'expires_at' => $invite->expires_at, 'invitation_url' => $url], 201)
            ->header('Cache-Control', 'no-store');
    }

    public function claims(Request $request)
    {
        $data = $request->validate([
            'page' => 'sometimes|integer|min:1',
            'q' => 'sometimes|nullable|string|max:255',
            'status' => 'sometimes|in:Pending,Approved,Rejected,Needs Info,Partially Approved',
            'date_from' => 'sometimes|date',
            'date_to' => 'sometimes|date',
            'sort' => 'sometimes|in:newest,oldest,amount_asc,amount_desc',
        ]);
        $query = Claim::query()->with('assignedAnalyst:id,name');
        if (! empty($data['q'])) {
            $term = '%'.addcslashes($data['q'], '%_\\').'%';
            $query->where(fn ($q) => $q->where('claim_id', 'like', $term)
                ->orWhere('client_name', 'like', $term)
                ->orWhere('provider_name', 'like', $term)
                ->orWhere('disease_name', 'like', $term));
        }
        if (! empty($data['status'])) {
            $query->where('status', $data['status']);
        }
        if (! empty($data['date_from'])) {
            $query->whereDate('date_submitted', '>=', $data['date_from']);
        }
        if (! empty($data['date_to'])) {
            $query->whereDate('date_submitted', '<=', $data['date_to']);
        }
        [$column, $direction] = match ($data['sort'] ?? 'newest') {
            'oldest' => ['date_submitted', 'asc'],
            'amount_asc' => ['amount', 'asc'],
            'amount_desc' => ['amount', 'desc'],
            default => ['date_submitted', 'desc'],
        };
        $page = $query->orderBy($column, $direction)->orderBy('id', $direction)
            ->paginate($this->perPage($request));

        return response()->json($page->through(fn (Claim $claim) => $this->claimSummary($claim)));
    }

    public function claim(string $claimId)
    {
        $claim = Claim::where('claim_id', $claimId)
            ->with(['assignedAnalyst:id,name', 'histories' => fn ($q) => $q->latest('created_at')->limit(50), 'payments'])
            ->firstOrFail();

        return response()->json([
            'claim' => array_merge($this->claimSummary($claim), [
                'notes' => $claim->notes,
                'description' => $claim->description,
                'service_date' => $claim->service_date?->format('Y-m-d'),
            ]),
            'documents' => $claim->documents->map(fn (Document $document) => $this->documentSummary($document)),
            'history' => $claim->histories->map(fn (ClaimHistory $row) => [
                'id' => $row->id,
                'event' => $row->event,
                'from_status' => $row->from_status,
                'to_status' => $row->to_status,
                'notes' => $row->notes,
                'created_at' => $row->created_at,
                'actor' => optional($row->actor)->name,
            ]),
            'payment' => $claim->payments->first(),
        ])->header('Cache-Control', 'no-store');
    }

    public function documents(Request $request)
    {
        $page = Document::query()->with('claim:id,claim_id')
            ->orderByDesc('id')->paginate($this->perPage($request));

        return response()->json($page->through(fn (Document $document) => $this->documentSummary($document)));
    }

    public function payments(Request $request)
    {
        $request->validate(['status' => 'sometimes|in:paid,settled', 'page' => 'sometimes|integer|min:1']);
        $query = ClaimPayment::query()->with('claim:id,claim_id');
        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }
        $page = $query->orderByDesc('id')->paginate($this->perPage($request));

        return response()->json($page->through(fn (ClaimPayment $payment) => [
            'id' => $payment->id,
            'claim_id' => optional($payment->claim)->claim_id,
            'status' => $payment->status,
            'amount' => $payment->amount,
            'reference' => $payment->reference,
            'paid_at' => $payment->paid_at,
            'settled_at' => $payment->settled_at,
        ]));
    }

    /**
     * Payment state follows the existing domain rules: only approved claims,
     * never above the approved amount, paid before settled, settlement
     * preserves amount and reference.
     */
    public function recordPayment(Request $request, string $claimId, ClaimHistoryService $history, NotificationService $notifications, AdminAuditService $audit)
    {
        $data = $request->validate([
            'status' => 'required|in:paid,settled',
            'amount' => 'required|numeric|decimal:0,2|gt:0|max:'.config('healthguard.max_amount'),
            'reference' => 'required|string|max:100',
            'paid_at' => 'required|date|before_or_equal:now',
        ]);
        $payment = DB::transaction(function () use ($request, $claimId, $data, $history, $notifications) {
            $claim = Claim::where('claim_id', $claimId)->lockForUpdate()->firstOrFail();
            abort_unless(in_array($claim->status->value, [ClaimStatus::Approved->value, ClaimStatus::PartiallyApproved->value], true), 409, 'Claim must be approved before recording payment.');
            abort_if((float) $data['amount'] > (float) $claim->approved_amount, 422, 'Payment exceeds approved amount.');
            $payment = $claim->payments()->first();
            if ($payment) {
                abort_unless($payment->status === 'paid' && $data['status'] === 'settled', 409, 'Only paid to settled is permitted.');
                abort_unless((float) $payment->amount === (float) $data['amount'] && $payment->reference === $data['reference'], 422, 'A settled payment must preserve the recorded amount and reference.');
                $payment->update(['status' => 'settled', 'settled_at' => now(), 'recorded_by_admin_id' => $request->user()->id]);
            } else {
                abort_unless($data['status'] === 'paid', 409, 'Record payment before settlement.');
                $payment = $claim->payments()->create($data + ['recorded_by_admin_id' => $request->user()->id]);
            }
            $history->record($claim, $request->user(), 'payment_'.$data['status'], $claim->status->value, $claim->status->value,
                metadata: ['payment_id' => $payment->id, 'amount' => $payment->amount, 'reference' => $payment->reference]);
            $notifications->send($claim->user, $claim, 'payment_updated', 'Payment record updated', 'A reimbursement record has been updated.');

            return $payment;
        }, 5);
        $audit->record($request->user(), 'payment.'.$data['status'], 'claim_payment', $payment->id, 'success',
            ['claim' => $claimId, 'amount' => $payment->amount], $request);

        return response()->json($payment);
    }

    public function catalogs()
    {
        return response()->json([
            'providers' => Provider::orderBy('name')->get(),
            'categories' => ClaimCategory::orderBy('name')->get(),
        ]);
    }

    public function storeCatalog(Request $request, string $kind, AdminAuditService $audit)
    {
        $model = $this->catalogModel($kind);
        $item = $model::create($this->catalogData($request, $kind));
        $audit->record($request->user(), 'catalog.created', $kind, $item->id, 'success', ['code' => $item->code], $request);

        return response()->json($item, 201);
    }

    public function updateCatalog(Request $request, string $kind, int $id, AdminAuditService $audit)
    {
        $model = $this->catalogModel($kind);
        $item = $model::findOrFail($id);
        $before = $item->only(['name', 'code', 'is_active']);
        $item->update($this->catalogData($request, $kind, $item->id));
        $audit->record($request->user(), 'catalog.updated', $kind, $item->id, 'success',
            ['before' => $before, 'after' => $item->only(['name', 'code', 'is_active'])], $request);

        return response()->json($item->fresh());
    }

    public function destroyCatalog(Request $request, string $kind, int $id, AdminAuditService $audit)
    {
        $model = $this->catalogModel($kind);
        $item = $model::findOrFail($id);
        $inUse = $kind === 'providers'
            ? Claim::where('provider_name', $item->name)->exists()
            : Claim::where('type', $item->name)->exists();
        abort_if($inUse, 409, 'This catalog entry is referenced by existing claims. Deactivate it instead.');
        $item->delete();
        $audit->record($request->user(), 'catalog.deleted', $kind, $id, 'success', ['code' => $item->code], $request);

        return response()->json(['message' => 'Catalog entry deleted.']);
    }

    public function notifications(Request $request)
    {
        $page = Notification::query()->orderByDesc('id')->paginate($this->perPage($request));

        return response()->json($page->through(fn (Notification $notification) => [
            'id' => $notification->id,
            'user_id' => $notification->user_id,
            'type' => $notification->type,
            'title' => $notification->title,
            'body' => $notification->body,
            'claim_id' => $notification->claim_id,
            'is_read' => (bool) $notification->is_read,
            'created_at' => $notification->created_at,
        ]));
    }

    public function auditLogs(Request $request)
    {
        $request->validate(['action' => 'sometimes|string|max:100', 'page' => 'sometimes|integer|min:1']);
        $query = AdminAuditLog::query()->with('admin:id,name');
        if ($request->filled('action')) {
            $query->where('action', 'like', '%'.addcslashes($request->input('action'), '%_\\').'%');
        }
        $page = $query->orderByDesc('id')->paginate($this->perPage($request));

        return response()->json($page->through(fn (AdminAuditLog $log) => [
            'id' => $log->id,
            'administrator' => optional($log->admin)->name,
            'action' => $log->action,
            'target_type' => $log->target_type,
            'target_id' => $log->target_id,
            'outcome' => $log->outcome,
            'changes' => $log->changes,
            'ip' => $log->ip,
            'created_at' => $log->created_at,
        ]));
    }

    public function deletionRequests(Request $request)
    {
        $page = DeletionRequest::query()->orderByDesc('id')->paginate($this->perPage($request));

        return response()->json($page);
    }

    public function reviewDeletion(Request $request, int $id, RetentionService $retention, AdminAuditService $audit)
    {
        $data = $request->validate([
            'status' => 'required|in:approved,rejected',
            'review_notes' => 'required|string|max:2000',
            'confirm' => 'required|accepted',
        ]);
        $item = $retention->review($id, $data);
        $audit->record($request->user(), 'retention.'.$data['status'], 'deletion_request', $id, 'success',
            ['review_notes' => $data['review_notes']], $request);

        return response()->json($item);
    }

    public function settings()
    {
        $features = config('healthguard.features');

        return response()->json([
            'max_amount' => config('healthguard.max_amount'),
            'sla_hours' => (int) config('healthguard.sla_hours'),
            'retention_days' => (int) config('healthguard.retention_days'),
            'frontend_url' => config('healthguard.frontend_url'),
            'features' => $features,
            'note' => 'Configuration is read-only in the portal; change it through environment variables and redeploy.',
        ])->header('Cache-Control', 'no-store');
    }

    private function claimSummary(Claim $claim): array
    {
        return [
            'id' => $claim->id,
            'claim_id' => $claim->claim_id,
            'client_id' => User::clientIdFor($claim->user_id),
            'client_name' => $claim->client_name,
            'provider_name' => $claim->provider_name,
            'type' => $claim->type,
            'disease_name' => $claim->disease_name,
            'amount' => $claim->amount,
            'approved_amount' => $claim->approved_amount,
            'status' => $claim->status->value,
            'date_submitted' => $claim->date_submitted,
            'assigned_to' => $claim->assigned_to,
            'assigned_analyst' => optional($claim->assignedAnalyst)->name,
            'sla_due_at' => $claim->sla_due_at ?? null,
        ];
    }

    private function documentSummary(Document $document): array
    {
        return [
            'id' => $document->id,
            'claim_id' => optional($document->claim)->claim_id,
            'file_name' => $document->file_name,
            'mime_type' => $document->mime_type,
            'file_size' => $document->file_size,
            'created_at' => $document->created_at,
        ];
    }

    private function perPage(Request $request): int
    {
        return min(self::MAX_PER_PAGE, max(1, $request->integer('per_page', 20)));
    }

    private function catalogModel(string $kind): string
    {
        abort_unless(in_array($kind, ['providers', 'categories'], true), 404);

        return $kind === 'providers' ? Provider::class : ClaimCategory::class;
    }

    private function catalogData(Request $request, string $kind, ?int $id = null): array
    {
        $table = $kind === 'providers' ? 'providers' : 'claim_categories';
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'code' => ['required', 'string', 'max:30', Rule::unique($table)->ignore($id)],
            'is_active' => 'sometimes|boolean',
            'address' => 'sometimes|nullable|string|max:1000',
            'diagnosis_code' => 'sometimes|nullable|string|max:30',
            'coverage_rules' => 'sometimes|nullable|string|max:4000',
            'coverage_limit' => 'sometimes|nullable|numeric|decimal:0,2|gt:0|max:'.config('healthguard.max_amount'),
        ]);
        $allowed = $kind === 'providers'
            ? ['name', 'code', 'is_active', 'address']
            : ['name', 'code', 'is_active', 'diagnosis_code', 'coverage_rules', 'coverage_limit'];
        if ($request->has('is_active')) {
            $data['is_active'] = $request->boolean('is_active');
        }

        return array_intersect_key($data, array_flip($allowed));
    }
}
