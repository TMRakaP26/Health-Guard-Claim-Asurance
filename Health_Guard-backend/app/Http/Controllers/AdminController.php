<?php

namespace App\Http\Controllers;

use App\Http\Resources\UserResource;
use App\Models\AnalystInvitation;
use App\Models\User;
use App\Services\MailService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class AdminController extends Controller
{
    public function showUser(int $id)
    {
        return response()->json((new UserResource(User::findOrFail($id)))->resolve());
    }

    public function saveUser(Request $request, ?int $id = null)
    {
        $user = $id ? User::findOrFail($id) : new User;
        abort_if($user->exists && $user->isAdmin(), 403, 'Administrator accounts cannot be edited here.');
        if (is_string($request->input('email'))) {
            $request->merge(['email' => strtolower(trim($request->input('email')))]);
        }
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => ['required', 'email', 'max:255', Rule::unique('users')->ignore($id)],
            'role' => 'required|in:client,analyst',
            'password' => [$id ? 'nullable' : 'required', 'string', 'min:8', 'max:128', 'confirmed'],
            'phone' => 'nullable|string|max:30',
            'address' => 'nullable|string|max:1000',
            'date_of_birth' => 'nullable|date_format:Y-m-d|before_or_equal:today',
            'is_active' => 'required|boolean',
        ]);
        unset($data['password_confirmation']);
        if (empty($data['password'])) {
            unset($data['password']);
        }
        $user = DB::transaction(function () use ($id, $data, $user) {
            $user = $id ? User::whereKey($id)->lockForUpdate()->firstOrFail() : $user;
            abort_if($user->isAdmin(), 403, 'Administrator accounts cannot be edited here.');
            if ($id && $data['role'] !== $user->role) {
                abort_if($user->claims()->exists() || $user->assignments()->exists(), 409,
                    'Peran akun dengan riwayat klaim atau penugasan tidak dapat diubah.');
            }
            $revoke = $id && (isset($data['password']) || ! $data['is_active'] || $data['role'] !== $user->role || $data['email'] !== $user->email);
            if ($id && $data['email'] !== $user->email) {
                $user->email_verified_at = null;
            }
            $user->fill($data)->save();
            if ($revoke) {
                $user->tokens()->delete();
            }

            return $user->fresh();
        }, 5);

        return response()->json((new UserResource($user))->resolve(), $id ? 200 : 201);
    }

    public function deleteUser(Request $request, int $id)
    {
        $request->validate(['confirm' => 'required|accepted']);
        DB::transaction(function () use ($id) {
            $user = User::whereKey($id)->lockForUpdate()->firstOrFail();
            abort_if($user->isAdmin(), 403, 'Administrator accounts cannot be deleted here.');
            // Claim records follow the existing retention workflow, never cascade
            // through a routine account-management action.
            abort_if($user->claims()->exists() || $user->assignments()->exists(), 409,
                'Akun memiliki riwayat klaim atau penugasan. Nonaktifkan akun, atau gunakan alur permintaan penghapusan sesuai kebijakan retensi.');
            if ($user->profile_photo && Storage::disk('public')->exists($user->profile_photo) && ! Storage::disk('public')->delete($user->profile_photo)) {
                throw new \RuntimeException('Photo deletion failed; account retained for retry.');
            }
            $user->tokens()->delete();
            $user->delete();
        }, 5);

        return response()->noContent();
    }

    public function users(Request $request)
    {
        $request->validate(['page' => 'sometimes|integer|min:1', 'q' => 'sometimes|nullable|string|max:255']);
        $query = User::query()->withCount(['claims', 'assignments',
            'assignments as pending_assignments' => fn ($q) => $q->where('status', 'Pending'),
            'assignments as overdue_assignments' => fn ($q) => $q->where('status', 'Pending')->where('date_submitted', '<', now()->subHours(config('healthguard.sla_hours'))),
        ]);
        if ($request->filled('q')) {
            $query->where(fn ($q) => $q->where('name', 'like', '%'.$request->input('q').'%')->orWhere('email', 'like', '%'.$request->input('q').'%'));
        }
        $page = $query->orderBy('id')->paginate(20);

        return response()->json(array_merge($page->toArray(), ['data' => $page->getCollection()->map(fn ($u) => array_merge((new UserResource($u))->resolve(), [
            'claims_count' => $u->claims_count, 'assignments_count' => $u->assignments_count,
            'pending_assignments' => $u->pending_assignments,
            'overdue_assignments' => $u->overdue_assignments,
        ]))]));
    }

    public function active(Request $request, int $id)
    {
        $data = $request->validate(['is_active' => 'required|boolean']);
        abort_if($id === $request->user()->id, 409, 'You cannot deactivate your own administrator account.');
        $user = User::findOrFail($id);
        abort_if($user->isAdmin(), 403, 'Administrator lifecycle must be managed through the trusted operator console.');
        DB::transaction(function () use ($user, $data) {
            $user->update($data);
            if (! $data['is_active']) {
                $user->tokens()->delete();
            }
        });

        return response()->json((new UserResource($user))->resolve());
    }

    public function invite(Request $request, MailService $mail)
    {
        if (is_string($request->input('email'))) {
            $request->merge(['email' => strtolower(trim($request->input('email')))]);
        }
        $data = $request->validate(['email' => 'required|email|max:255|unique:users,email', 'role' => 'sometimes|required|in:client,analyst']);
        $email = strtolower($data['email']);
        $token = bin2hex(random_bytes(32));
        $role = $data['role'] ?? 'analyst';
        $invite = AnalystInvitation::create(['email' => $email, 'role' => $role, 'token_hash' => hash('sha256', $token), 'invited_by' => $request->user()->id, 'expires_at' => now()->addDay()]);
        $url = rtrim(config('healthguard.frontend_url'), '/').'/accept-invitation?token='.$token;
        if ($mail->available()) {
            $mail->send($email, 'HealthGuard '.$role.' invitation', "An administrator invited you to HealthGuard. This link expires in 24 hours:\n".$url);
        }

        return response()->json(['id' => $invite->id, 'email' => $email, 'role' => $role, 'expires_at' => $invite->expires_at, 'invitation_url' => $url], 201)->header('Cache-Control', 'no-store');
    }

    public function accept(Request $request)
    {
        $data = $request->validate(['token' => 'required|string|size:64', 'name' => 'required|string|max:255', 'password' => 'required|string|min:8|max:128|confirmed']);
        $user = DB::transaction(function () use ($data) {
            $invite = AnalystInvitation::where('token_hash', hash('sha256', $data['token']))->lockForUpdate()->first();
            abort_unless($invite && ! $invite->accepted_at && $invite->expires_at->isFuture(), 422, 'Invitation invalid or expired.');
            abort_if(User::where('email', $invite->email)->exists(), 409, 'This email already has an account.');
            abort_unless(in_array($invite->role, ['client', 'analyst'], true), 422, 'Invalid invitation role.');
            $user = User::create(['name' => $data['name'], 'email' => $invite->email, 'password' => Hash::make($data['password']), 'role' => $invite->role]);
            $invite->update(['accepted_at' => now()]);

            return $user;
        }, 5);

        return response()->json(['user' => (new UserResource($user))->resolve(), 'message' => 'Account created. Please sign in.'], 201);
    }
}
