<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminAccountsTest extends TestCase
{
    use RefreshDatabase;

    private function data(string $role = 'client'): array
    {
        return ['name' => 'Managed account', 'email' => $role.'@example.test', 'role' => $role,
            'password' => 'managed-password', 'password_confirmation' => 'managed-password', 'is_active' => true];
    }

    public function test_admin_can_create_read_update_and_delete_both_account_roles(): void
    {
        Storage::fake('public');
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        foreach (['client', 'analyst'] as $role) {
            $data = $this->data($role);
            $id = $this->postJson('/api/admin/users', $data)->assertCreated()->assertJsonPath('role', $role)->assertJsonMissingPath('password')->json('id');
            $this->assertTrue(Hash::check('managed-password', User::findOrFail($id)->password));
            $this->getJson('/api/admin/users/'.$id)->assertOk()->assertJsonPath('name', 'Managed account');
            $this->putJson('/api/admin/users/'.$id, array_merge($data, ['name' => 'Edited account', 'phone' => '0812345678', 'password' => '', 'password_confirmation' => '']))
                ->assertOk()->assertJsonPath('name', 'Edited account')->assertJsonPath('phone', '0812345678');
            $this->assertTrue(Hash::check('managed-password', User::findOrFail($id)->password));
            $this->deleteJson('/api/admin/users/'.$id, ['confirm' => true])->assertNoContent();
            $this->assertDatabaseMissing('users', ['id' => $id]);
        }
    }

    public function test_clients_and_analysts_cannot_use_any_account_crud_endpoint(): void
    {
        $target = User::factory()->create(['role' => 'client']);
        foreach (['client', 'analyst'] as $role) {
            Sanctum::actingAs(User::factory()->create(['role' => $role]));
            $this->getJson('/api/admin/users')->assertForbidden();
            $this->getJson('/api/admin/users/'.$target->id)->assertForbidden();
            $this->postJson('/api/admin/users', $this->data())->assertForbidden();
            $this->putJson('/api/admin/users/'.$target->id, $this->data())->assertForbidden();
            $this->deleteJson('/api/admin/users/'.$target->id, ['confirm' => true])->assertForbidden();
        }
    }

    public function test_validation_and_administrator_protection(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        Sanctum::actingAs($admin);
        $this->postJson('/api/admin/users', $this->data('admin'))->assertUnprocessable();
        $this->postJson('/api/admin/users', array_merge($this->data(), ['password_confirmation' => 'wrong']))->assertUnprocessable();
        $this->postJson('/api/admin/users', array_merge($this->data(), ['email' => ['invalid']]))->assertUnprocessable();
        $this->postJson('/api/admin/users', array_merge($this->data(), ['email' => ' CLIENT@example.test ']))->assertCreated()->assertJsonPath('email', 'client@example.test');
        $this->postJson('/api/admin/users', $this->data())->assertUnprocessable();
        $this->putJson('/api/admin/users/'.$admin->id, $this->data())->assertForbidden();
        $this->deleteJson('/api/admin/users/'.$admin->id, ['confirm' => true])->assertForbidden();
        $this->assertDatabaseHas('users', ['id' => $admin->id, 'role' => 'admin']);
    }

    public function test_sensitive_updates_revoke_sessions_and_clear_email_verification(): void
    {
        $user = User::factory()->create(['role' => 'client', 'email_verified_at' => now()]);
        $user->createToken('old-session');
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $this->putJson('/api/admin/users/'.$user->id, array_merge($this->data('analyst'), ['is_active' => false]))->assertOk();
        $this->assertSame(0, $user->tokens()->count());
        $this->assertNull($user->fresh()->email_verified_at);
        $this->assertFalse($user->fresh()->is_active);
        $this->assertSame('analyst', $user->fresh()->role);
    }

    public function test_deletion_requires_confirmation_and_removes_sessions_and_photo(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('profiles/example.jpg', 'photo');
        $user = User::factory()->create(['role' => 'client', 'profile_photo' => 'profiles/example.jpg']);
        $user->createToken('old-session');
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $this->deleteJson('/api/admin/users/'.$user->id)->assertUnprocessable();
        $this->deleteJson('/api/admin/users/'.$user->id, ['confirm' => true])->assertNoContent();
        $this->assertDatabaseMissing('personal_access_tokens', ['tokenable_id' => $user->id]);
        Storage::disk('public')->assertMissing('profiles/example.jpg');
    }

    public function test_account_crud_cannot_cascade_claim_history_or_change_its_owner_role(): void
    {
        $client = User::factory()->create(['role' => 'client']);
        Sanctum::actingAs($client);
        $claimId = $this->postJson('/api/claims', ['client_name' => 'Patient', 'provider_name' => 'Hospital', 'type' => 'Outpatient', 'amount' => '1000'])->assertCreated()->json('claim_id');
        $analyst = User::factory()->create(['role' => 'analyst']);
        Sanctum::actingAs($analyst);
        $this->postJson('/api/claims/'.$claimId.'/assign')->assertOk();
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        foreach ([$client, $analyst] as $user) {
            $this->deleteJson('/api/admin/users/'.$user->id, ['confirm' => true])->assertConflict();
            $this->assertDatabaseHas('users', ['id' => $user->id]);
        }
        $this->putJson('/api/admin/users/'.$client->id, $this->data('analyst'))->assertConflict();
        $this->assertDatabaseHas('claims', ['claim_id' => $claimId]);
        $this->assertDatabaseHas('claim_histories', ['event' => 'submitted']);
    }
}
