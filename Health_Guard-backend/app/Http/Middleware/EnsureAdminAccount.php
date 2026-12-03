<?php

namespace App\Http\Middleware;

use App\Models\AdminAccount;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * The `admin` guard is provider-scoped to AdminAccount, but this middleware
 * makes the boundary explicit: a normal User token can never satisfy it and a
 * deactivated administrator loses access immediately. Administrator tokens
 * additionally carry a short absolute `expires_at` that Sanctum enforces.
 */
class EnsureAdminAccount
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        if (! $user instanceof AdminAccount) {
            return response()->json(['message' => 'Forbidden. Administrator credentials required.'], 403);
        }

        if (! $user->is_active) {
            return response()->json(['message' => 'This administrator account is disabled.'], 403);
        }

        return $next($request);
    }
}
