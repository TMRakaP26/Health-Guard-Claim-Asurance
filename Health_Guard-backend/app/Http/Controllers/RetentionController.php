<?php

namespace App\Http\Controllers;

use App\Models\DeletionRequest;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Clients request deletion and read their own requests. Reviewing a request is
 * an administrator action exposed through the admin portal only.
 */
class RetentionController extends Controller
{
    public function index(Request $request)
    {
        $request->validate(['page' => 'sometimes|integer|min:1']);

        return response()->json(DeletionRequest::where('user_id', $request->user()->id)
            ->orderByDesc('id')->paginate(20));
    }

    public function request(Request $request)
    {
        $data = $request->validate(['reason' => 'nullable|string|max:2000']);
        $item = DB::transaction(function () use ($request, $data) {
            User::whereKey($request->user()->id)->lockForUpdate()->firstOrFail();
            abort_if(DeletionRequest::where('user_id', $request->user()->id)->where('status', 'pending')->exists(), 409, 'A request is already pending.');

            return DeletionRequest::create($data + ['user_id' => $request->user()->id]);
        }, 5);

        return response()->json($item, 201);
    }
}
