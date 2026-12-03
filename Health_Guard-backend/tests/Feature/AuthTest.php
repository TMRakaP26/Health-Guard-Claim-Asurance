<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_register_and_receives_token(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'New Client',
            'email' => 'new-client@example.com',
            'password' => 'password123',
        ]);

        $response->assertCreated()
            ->assertJsonPath('user.role', 'client')
            ->assertJsonStructure(['user' => ['id', 'name', 'email'], 'token']);

        $this->assertDatabaseHas('users', ['email' => 'new-client@example.com']);
    }

    public function test_user_can_register_with_profile_details(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'Profile Client',
            'email' => 'profile-client@example.com',
            'username' => 'profile-client',
            'phone' => '08123456789',
            'date_of_birth' => '1990-05-17',
            'bpjs_number' => '0001234567890',
            'address' => 'Jl. Kesehatan 1',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertCreated()
            ->assertJsonPath('user.username', 'profile-client')
            ->assertJsonPath('user.phone', '08123456789')
            ->assertJsonPath('user.date_of_birth', '1990-05-17')
            ->assertJsonPath('user.bpjs_number', '0001234567890')
            ->assertJsonPath('user.address', 'Jl. Kesehatan 1');

        $this->assertDatabaseHas('users', [
            'email' => 'profile-client@example.com',
            'username' => 'profile-client',
            'phone' => '08123456789',
            'bpjs_number' => '0001234567890',
            'address' => 'Jl. Kesehatan 1',
        ]);
    }

    public function test_registration_accepts_empty_optional_profile_fields(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'Minimal Client',
            'email' => 'minimal-client@example.com',
            'username' => '',
            'phone' => '',
            'date_of_birth' => '',
            'bpjs_number' => '',
            'address' => '',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertCreated();

        $this->assertDatabaseHas('users', [
            'email' => 'minimal-client@example.com',
            'username' => null,
            'phone' => null,
            'date_of_birth' => null,
            'bpjs_number' => null,
            'address' => null,
        ]);
    }

    public function test_user_can_login_with_valid_credentials(): void
    {
        User::factory()->create(['email' => 'john@example.com']);

        $response = $this->postJson('/api/login', [
            'email' => 'john@example.com',
            'password' => 'password',
        ]);

        $response->assertOk()->assertJsonStructure(['user' => ['id'], 'token']);
    }

    public function test_login_fails_with_wrong_password(): void
    {
        User::factory()->create(['email' => 'john@example.com']);

        $this->postJson('/api/login', [
            'email' => 'john@example.com',
            'password' => 'wrong-password',
        ])->assertUnprocessable()->assertJsonValidationErrors('email');
    }

    public function test_unauthenticated_requests_are_rejected(): void
    {
        $this->getJson('/api/claims')->assertUnauthorized();
    }
}
