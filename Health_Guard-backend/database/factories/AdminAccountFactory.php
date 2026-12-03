<?php

namespace Database\Factories;

use App\Models\AdminAccount;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;

/**
 * @extends Factory<AdminAccount>
 */
class AdminAccountFactory extends Factory
{
    protected $model = AdminAccount::class;

    public function definition(): array
    {
        return [
            'name' => 'Test Administrator',
            'email' => 'operator-'.fake()->unique()->numerify('####').'@example.test',
            'password' => Hash::make('Secure-Test-Password-2026'),
            'is_active' => true,
        ];
    }
}
