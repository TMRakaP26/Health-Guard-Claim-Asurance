<?php

namespace App\Http\Controllers;

use App\Http\Resources\AdminResource;
use App\Models\AdminAccount;
use App\Services\AdminAuditService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

/**
 * Dedicated authentication for the singleton administrator. Tokens issued here
 * belong to AdminAccount and are rejected by the `sanctum` (User) guard.
 */
class AdminAuthController extends Controller
{
    public function login(Request $request, AdminAuditService $audit)
    {
        $data = $request->validate([
            'email' => 'required|email|max:255',
            'password' => 'required|string|max:128',
        ]);
        $admin = AdminAccount::where('email', strtolower(trim($data['email'])))->first();

        if (! $admin || ! $admin->is_active || ! Hash::check($data['password'], $admin->password)) {
            $audit->record($admin, 'admin.login', 'admin_account', $admin?->id, 'denied', [], $request);
            throw ValidationException::withMessages(['email' => 'The provided credentials are incorrect.']);
        }

        DB::transaction(function () use ($admin, $request) {
            $admin->forceFill(['last_login_at' => now(), 'last_login_ip' => $request->ip()])->save();
        });
        $audit->record($admin, 'admin.login', 'admin_account', $admin->id, 'success', [], $request);

        // Administrator tokens carry an explicit, short absolute expiry that
        // Sanctum's guard enforces on every request, independently of the
        // global API-token lifetime.
        $expiresAt = now()->addMinutes(max(5, (int) config('healthguard.admin_session_minutes', 120)));

        return response()
            ->json(['admin' => (new AdminResource($admin))->resolve(), 'expires_at' => $expiresAt->toIso8601String(),
                'token' => $admin->createToken('admin-portal', ['admin'], $expiresAt)->plainTextToken])
            ->header('Cache-Control', 'no-store');
    }

    public function me(Request $request)
    {
        return response()
            ->json((new AdminResource($request->user()))->resolve())
            ->header('Cache-Control', 'no-store');
    }

    public function logout(Request $request, AdminAuditService $audit)
    {
        $audit->record($request->user(), 'admin.logout', 'admin_account', $request->user()->id, 'success', [], $request);
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Signed out.']);
    }

    /**
     * Changing the installation credential always revokes every admin session,
     * so a stolen token cannot survive a password rotation.
     */
    public function changePassword(Request $request, AdminAuditService $audit)
    {
        $data = $request->validate([
            'current_password' => 'required|string',
            'password' => ['required', 'string', 'max:128', 'confirmed', Password::min(12)->mixedCase()->numbers()],
        ]);
        if (! Hash::check($data['current_password'], $request->user()->password)) {
            abort(403, 'Current password is incorrect.');
        }
        DB::transaction(function () use ($request, $data) {
            $request->user()->forceFill(['password' => Hash::make($data['password'])])->save();
            $request->user()->tokens()->delete();
        });
        $audit->record($request->user(), 'admin.password_changed', 'admin_account', $request->user()->id, 'success', [], $request);

        return response()
            ->json(['message' => 'Password changed. Sign in again.', 'reauthenticate' => true])
            ->header('Cache-Control', 'no-store');
    }
}
