<?php

namespace App\Http\Controllers;

use App\Models\ClaimCategory;
use App\Models\Provider;
use Illuminate\Http\Request;

class CatalogController extends Controller
{
    public function index(Request $request)
    {
        return response()->json(['providers' => Provider::where('is_active', true)->orderBy('name')->get(),
            'categories' => ClaimCategory::where('is_active', true)->orderBy('name')->get(),
            'features' => config('healthguard.features'), 'max_amount' => config('healthguard.max_amount')]);
    }
}
