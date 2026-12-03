<?php

namespace App\Console\Commands;

use App\Models\AdminAccount;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Explicit, operator-confirmed conversion of a legacy role=admin user into the
 * singleton administrator identity.
 *
 * The legacy User row is kept so claims, assignments and history references
 * stay intact, but it is no longer a usable credential: its role becomes the
 * least-privileged assignable role, every API token is revoked and the account
 * is disabled. Login through the Client/Analyst portal checks is_active, so
 * the old password cannot authenticate anywhere.
 */
class MigrateLegacyAdmin extends Command
{
    protected $signature = 'healthguard:admin:migrate-legacy
        {--user= : ID of the existing role=admin user to convert}';

    protected $description = 'Convert one legacy role=admin user into the singleton administrator account';

    public function handle(): int
    {
        if (AdminAccount::provisioned()) {
            $this->error('An administrator already exists. Refusing to create a second identity.');

            return self::FAILURE;
        }

        $id = (int) $this->option('user');
        if ($id <= 0) {
            $this->error('Select the intended operator explicitly, e.g. --user=4.');
            $candidates = User::where('role', 'admin')->get(['id', 'email']);
            if ($candidates->isNotEmpty()) {
                $this->table(['id', 'email'], $candidates->map(fn ($u) => [$u->id, $u->email])->all());
            }

            return self::FAILURE;
        }

        $user = User::where('role', 'admin')->find($id);
        if (! $user) {
            $this->error("User #{$id} does not hold the legacy admin role.");

            return self::FAILURE;
        }

        DB::transaction(function () use ($user) {
            AdminAccount::create([
                'name' => $user->name,
                'email' => $user->email,
                'password' => $user->password,
                'is_active' => true,
            ]);
            // Least privilege: a converted operator keeps its row (and every
            // foreign-key reference) but has no assignable privileges left.
            $user->forceFill([
                'role' => 'client',
                'is_active' => false,
                'remember_token' => null,
            ])->save();
            $user->tokens()->delete();
        });

        $this->info("Administrator identity created for {$user->email}; legacy user #{$user->id} is now a disabled client account with all sessions revoked.");
        $this->warn('The administrator inherits the previous password. Rotate it now with `php artisan healthguard:admin:reset-password`.');

        return self::SUCCESS;
    }
}
