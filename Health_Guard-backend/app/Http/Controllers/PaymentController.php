<?php

namespace App\Http\Controllers;

use App\Models\Claim;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

/**
 * Payment records are read by the owning client and analysts. Only the
 * administrator portal may create or settle a payment.
 */
class PaymentController extends Controller
{
    public function show(Request $request, string $id)
    {
        abort_unless(config('healthguard.features.payments'), 404);
        $claim = Claim::where('claim_id', $id)->firstOrFail();
        Gate::authorize('view', $claim);

        return response()->json(['data' => $claim->payments()->first()]);
    }
}
