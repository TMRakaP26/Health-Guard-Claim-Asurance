<?php

namespace Tests\Feature;

use App\Models\AdminAccount;
use App\Models\AnalystInvitation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PortalUpdatesTest extends TestCase
{
    use RefreshDatabase;

    private function actAsAdmin(): AdminAccount
    {
        $admin = AdminAccount::factory()->create();
        Sanctum::actingAs($admin, ['*'], 'admin');

        return $admin;
    }

    public function test_admin_can_invite_client_and_recipient_cannot_override_role(): void
    {
        $this->actAsAdmin();
        $url = $this->postJson('/api/admin/invitations', ['email' => 'Client@example.test', 'role' => 'client'])
            ->assertCreated()->assertJsonPath('role', 'client')->json('invitation_url');
        parse_str(parse_url($url, PHP_URL_QUERY), $query);
        $data = ['token' => $query['token'], 'name' => 'Invited Client', 'password' => 'secure-password', 'password_confirmation' => 'secure-password', 'role' => 'admin'];
        $this->postJson('/api/invitations/accept', $data)->assertCreated()->assertJsonPath('user.role', 'client');
        $this->assertDatabaseHas('users', ['email' => 'client@example.test', 'role' => 'client']);
        $this->postJson('/api/invitations/accept', $data)->assertUnprocessable();
    }

    public function test_invitation_rejects_admin_role_and_expired_links(): void
    {
        $this->actAsAdmin();
        $this->postJson('/api/admin/invitations', ['email' => 'invalid@example.test', 'role' => 'admin'])->assertUnprocessable();
        $this->postJson('/api/admin/invitations', ['email' => ['invalid@example.test'], 'role' => 'client'])->assertUnprocessable();
        $this->postJson('/api/admin/invitations', ['email' => 'missing-role@example.test'])->assertUnprocessable();
        $url = $this->postJson('/api/admin/invitations', ['email' => 'expired@example.test', 'role' => 'client'])->assertCreated()->json('invitation_url');
        parse_str(parse_url($url, PHP_URL_QUERY), $query);
        AnalystInvitation::query()->update(['expires_at' => now()->subMinute()]);
        $this->postJson('/api/invitations/accept', ['token' => $query['token'], 'name' => 'Expired', 'password' => 'secure-password', 'password_confirmation' => 'secure-password'])->assertUnprocessable();
        $this->assertDatabaseMissing('users', ['email' => 'expired@example.test']);
    }

    public function test_clients_and_analysts_cannot_send_invitations(): void
    {
        foreach (['client', 'analyst'] as $role) {
            Sanctum::actingAs(User::factory()->create(['role' => $role]), ['*'], 'sanctum');
            $this->postJson('/api/admin/invitations', ['email' => 'other@example.test', 'role' => 'client'])->assertUnauthorized();
        }
    }

    public function test_profile_identifiers_match_role_and_cannot_be_overwritten(): void
    {
        foreach (['client', 'analyst'] as $role) {
            $user = User::factory()->create(['role' => $role]);
            Sanctum::actingAs($user, ['*'], 'sanctum');
            $expected = [
                'client_id' => $role === 'client' ? $user->clientId() : null,
                'analyst_id' => $role === 'analyst' ? sprintf('AN-%06d', $user->id) : null,
                'user_id' => sprintf('USR-%06d', $user->id),
            ];
            $this->getJson('/api/user')->assertOk()->assertJson($expected);
            $this->putJson('/api/user', ['client_id' => 'forged', 'analyst_id' => 'forged', 'user_id' => 'forged'])->assertOk();
            $this->getJson('/api/user')->assertOk()->assertJson($expected);
        }
    }
}
