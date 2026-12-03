<?php

namespace App\Console\Commands;

use App\Models\AdminAccount;
use Illuminate\Console\Command;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;

/**
 * Provisions the single administrator of this installation. Refuses to run
 * again, never prints the password, and never ships a default credential.
 */
class CreateAdmin extends Command
{
    protected $signature = 'healthguard:create-admin {email? : Administrator email} {--name= : Display name}';

    protected $description = 'Provision the single administrator account from the trusted operator terminal';

    public function handle(): int
    {
        if (AdminAccount::provisioned()) {
            $this->error('An administrator already exists. This installation supports exactly one.');
            $this->line('Use `php artisan healthguard:admin:reset-password` for recovery.');

            return self::FAILURE;
        }

        $data = [
            'name' => trim((string) ($this->option('name') ?: $this->ask('Name'))),
            'email' => strtolower(trim((string) ($this->argument('email') ?: $this->ask('Email')))),
        ];
        $fromEnvironment = (string) env('ADMIN_PROVISION_PASSWORD', '');
        $data['password'] = $fromEnvironment !== ''
            ? $fromEnvironment
            : (string) $this->secret('Password (at least 12 characters)');
        $confirmation = $fromEnvironment !== ''
            ? $fromEnvironment
            : (string) $this->secret('Confirm password');

        $validator = Validator::make($data + ['password_confirmation' => $confirmation], [
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:admin_accounts,email',
            'password' => ['required', 'string', 'max:128', 'confirmed', Password::min(12)->mixedCase()->numbers()],
        ]);
        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $message) {
                $this->error($message);
            }
            $this->line('No account was created.');

            return self::FAILURE;
        }

        try {
            AdminAccount::create($data);
        } catch (QueryException) {
            // The unique singleton key also guards against two terminals provisioning at once.
            $this->error('An administrator already exists. This installation supports exactly one.');

            return self::FAILURE;
        }
        $this->info('Administrator provisioned. Sign in at /admin/login.');

        return self::SUCCESS;
    }
}
