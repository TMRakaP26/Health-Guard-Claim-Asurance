<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * "admin" is no longer an assignable user role. Administrators live in
 * admin_accounts and authenticate through the dedicated guard.
 *
 * This migration never picks, deletes or demotes an existing administrator on
 * its own. If legacy role=admin rows exist it refuses to finish with an
 * actionable instruction, leaving the schema unchanged so the operator can
 * choose the intended account:
 *
 *     php artisan healthguard:admin:migrate-legacy --user=<id>
 *     php artisan migrate
 */
return new class extends Migration
{
    public function up(): void
    {
        $ids = DB::table('users')->where('role', 'admin')->orderBy('id')->pluck('id');

        if ($ids->isNotEmpty()) {
            throw new RuntimeException(
                'Legacy users with role=admin exist (ids: '.$ids->implode(', ').'). '
                .'Run `php artisan healthguard:admin:migrate-legacy --user=<id>` for the single intended '
                .'operator, then run `php artisan migrate` again. Nothing was changed.'
            );
        }
    }

    public function down(): void
    {
        // No data change to roll back: the guard lives in application code.
    }
};
