<?php

namespace App\Console\Commands;

use App\Models\AdminAccount;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;

/**
 * Operator-only recovery. Requires server/terminal access and revokes every
 * existing administrator token.
 */
class ResetAdminPassword extends Command
{
    protected $signature = 'healthguard:admin:reset-password {--email= : Administrator email (needed if the address changed)}';

    protected $description = 'Reset the singleton administrator password from the trusted operator terminal';

    public function handle(): int
    {
        $admin = AdminAccount::query()->first();
        if (! $admin) {
            $this->error('No administrator is provisioned. Run `php artisan healthguard:create-admin`.');

            return self::FAILURE;
        }
        if ($this->option('email') && strtolower((string) $this->option('email')) !== $admin->email) {
            $this->error('That email does not match the provisioned administrator.');

            return self::FAILURE;
        }

        $fromEnvironment = (string) env('ADMIN_PROVISION_PASSWORD', '');
        $password = $fromEnvironment !== ''
            ? $fromEnvironment
            : (string) $this->secret('New password (at least 12 characters)');
        $confirmation = $fromEnvironment !== ''
            ? $fromEnvironment
            : (string) $this->secret('Confirm new password');

        $validator = Validator::make(
            ['password' => $password, 'password_confirmation' => $confirmation],
            ['password' => ['required', 'string', 'max:128', 'confirmed', Password::min(12)->mixedCase()->numbers()]],
        );
        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $message) {
                $this->error($message);
            }

            return self::FAILURE;
        }

        $admin->forceFill(['password' => Hash::make($password)])->save();
        $admin->tokens()->delete();
        $this->info('Administrator password reset. All administrator sessions were revoked.');

        return self::SUCCESS;
    }
}
