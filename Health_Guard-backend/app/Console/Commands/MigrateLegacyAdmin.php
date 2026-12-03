<?php

namespace App\Console\Commands;

use App\Models\AdminAccount;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Explicit, operator-confirmed conversion of a legacy role=admin user into the
 * singleton administrator identity. Nothing happens without --user, and the
 * legacy account is kept (demoted) so claims, invitations and audit references
 * are preserved.
 */
class MigrateLegacyAdmin extends Command
{
    protected $signature = 'healthguard:admin:migrate-legacy
        {--user= : ID of the existing role=admin user to convert}
        {--demote-to=client : Role to keep on the legacy user record (client or analyst)}';

    protected $description = 'Convert one legacy role=admin user into the singleton administrator account';

    public function handle(): int
    {
        if (AdminAccount::provisioned()) {
            $this->error('An administrator already exists. Refusing to create a second identity.');

            return self::FAILURE;
        }

        $id = (int) $this->option('user');
        $demoteTo = (string) $this->option('demote-to');
        if ($id <= 0) {
            $this->error('Select the intended operator explicitly, e.g. --user=4.');
            $candidates = User::where('role', 'admin')->get(['id', 'email']);
            if ($candidates->isNotEmpty()) {
                $this->table(['id', 'email'], $candidates->map(fn ($u) => [$u->id, $u->email])->all());
            }

            return self::FAILURE;
        }
        if (! in_array($demoteTo, ['client', 'analyst'], true)) {
            $this->error('--demote-to must be client or analyst.');

            return self::FAILURE;
        }

        $user = User::where('role', 'admin')->find($id);
        if (! $user) {
            $this->error("User #{$id} does not hold the legacy admin role.");

            return self::FAILURE;
        }

        DB::transaction(function () use ($user, $demoteTo) {
            AdminAccount::create([
                'name' => $user->name,
                'email' => $user->email,
                'password' => $user->password,
                'is_active' => true,
            ]);
            $user->forceFill(['role' => $demoteTo])->save();
            $user->tokens()->delete();
        });

        $this->info("Administrator identity created for {$user->email}; legacy user #{$user->id} is now {$demoteTo}.");
        $this->warn('The administrator keeps the previous password. Rotate it now with `php artisan healthguard:admin:reset-password`.');

        return self::SUCCESS;
    }
}
