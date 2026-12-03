<?php

namespace App\Http\Controllers;

use App\Http\Resources\UserResource;
use App\Models\AnalystInvitation;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/**
 * Public invitation acceptance. Administrator-facing invitation creation lives
 * in AdminPortalController behind the admin guard.
 */
class AdminController extends Controller
{
    public function accept(Request $request)
    {
        $data = $request->validate(['token' => 'required|string|size:64', 'name' => 'required|string|max:255', 'password' => 'required|string|min:8|max:128|confirmed']);
        $user = DB::transaction(function () use ($data) {
            $invite = AnalystInvitation::where('token_hash', hash('sha256', $data['token']))->lockForUpdate()->first();
            abort_unless($invite && ! $invite->accepted_at && $invite->expires_at->isFuture(), 422, 'Invitation invalid or expired.');
            abort_if(User::where('email', $invite->email)->exists(), 409, 'This email already has an account.');
            // The invited role is fixed by the administrator who created the
            // invitation. A client-supplied role is ignored, and "admin" can
            // never be stored here.
            abort_unless(in_array($invite->role, ['client', 'analyst'], true), 422, 'Invalid invitation role.');
            $user = User::create(['name' => $data['name'], 'email' => $invite->email, 'password' => Hash::make($data['password']), 'role' => $invite->role]);
            $invite->update(['accepted_at' => now()]);

            return $user;
        }, 5);

        return response()->json(['user' => (new UserResource($user))->resolve(), 'message' => 'Account created. Sign in and enable two-factor authentication.'], 201);
    }
}
