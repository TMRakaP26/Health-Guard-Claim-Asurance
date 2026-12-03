<?php

namespace Tests\Feature;

use App\Models\AdminAccount;
use App\Models\Claim;
use App\Models\User;
use App\Services\AdminAuditService;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use RuntimeException;
use Tests\TestCase;

class AdminAccountsTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): AdminAccount
    {
        return AdminAccount::factory()->create();
    }

    private function data(string $role = 'client'): array
    {
        return ['name' => 'Managed account', 'email' => $role.'@example.test', 'role' => $role,
            'password' => 'managed-password', 'password_confirmation' => 'managed-password', 'is_active' => true];
    }

    public function test_admin_can_create_read_update_and_delete_both_account_roles(): void
    {
        Storage::fake('public');
        $admin = $this->admin();
        Sanctum::actingAs($admin, ['*'], 'admin');
        foreach (['client', 'analyst'] as $role) {
            $data = $this->data($role);
            $id = $this->postJson('/api/admin/users', $data)->assertCreated()->assertJsonPath('role', $role)->assertJsonMissingPath('password')->json('id');
            $this->assertTrue(Hash::check('managed-password', User::findOrFail($id)->password));
            $this->assertDatabaseHas('admin_audit_logs', ['admin_account_id' => $admin->id, 'action' => 'user.created', 'target_id' => (string) $id]);
            $this->assertArrayNotHasKey('password', $this->getJson('/api/admin/users/'.$id)->assertOk()->assertJsonPath('name', 'Managed account')->json());
            $this->putJson('/api/admin/users/'.$id, array_merge($data, ['name' => 'Edited account', 'phone' => '0812345678', 'password' => '', 'password_confirmation' => '']))
                ->assertOk()->assertJsonPath('name', 'Edited account')->assertJsonPath('phone', '0812345678');
            $this->assertTrue(Hash::check('managed-password', User::findOrFail($id)->password));
            $this->assertDatabaseHas('admin_audit_logs', ['action' => 'user.updated', 'target_id' => (string) $id]);
            $this->deleteJson('/api/admin/users/'.$id, ['confirm' => true])->assertNoContent();
            $this->assertDatabaseMissing('users', ['id' => $id]);
            $this->assertDatabaseHas('admin_audit_logs', ['action' => 'user.deleted', 'target_id' => (string) $id]);
        }
    }

    public function test_clients_and_analysts_cannot_use_any_account_crud_endpoint(): void
    {
        $target = User::factory()->create(['role' => 'client']);
        foreach (['client', 'analyst'] as $role) {
            Sanctum::actingAs(User::factory()->create(['role' => $role]), ['*'], 'sanctum');
            $this->getJson('/api/admin/users')->assertUnauthorized();
            $this->getJson('/api/admin/users/'.$target->id)->assertUnauthorized();
            $this->postJson('/api/admin/users', $this->data())->assertUnauthorized();
            $this->putJson('/api/admin/users/'.$target->id, $this->data())->assertUnauthorized();
            $this->deleteJson('/api/admin/users/'.$target->id, ['confirm' => true])->assertUnauthorized();
        }
        $this->assertDatabaseHas('users', ['id' => $target->id]);
    }

    public function test_validation_and_administrator_protection(): void
    {
        $admin = $this->admin();
        Sanctum::actingAs($admin, ['*'], 'admin');
        $this->postJson('/api/admin/users', $this->data('admin'))->assertUnprocessable();
        $this->postJson('/api/admin/users', array_merge($this->data(), ['password_confirmation' => 'wrong']))->assertUnprocessable();
        $this->postJson('/api/admin/users', array_merge($this->data(), ['email' => ['invalid']]))->assertUnprocessable();
        $this->postJson('/api/admin/users', array_merge($this->data(), ['email' => ' CLIENT@example.test ']))->assertCreated()->assertJsonPath('email', 'client@example.test');
        $this->postJson('/api/admin/users', $this->data())->assertUnprocessable();
        // The singleton administrator email can never be reused by an account.
        $this->postJson('/api/admin/users', array_merge($this->data('analyst'), ['email' => $admin->email]))->assertUnprocessable();
        $this->assertSame(1, AdminAccount::count());
    }

    public function test_sensitive_updates_revoke_sessions_and_clear_email_verification(): void
    {
        $user = User::factory()->create(['role' => 'client', 'email_verified_at' => now()]);
        $user->createToken('old-session');
        Sanctum::actingAs($this->admin(), ['*'], 'admin');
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
        Sanctum::actingAs($this->admin(), ['*'], 'admin');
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
        Sanctum::actingAs($this->admin(), ['*'], 'admin');
        foreach ([$client, $analyst] as $user) {
            $this->deleteJson('/api/admin/users/'.$user->id, ['confirm' => true])->assertConflict();
            $this->assertDatabaseHas('users', ['id' => $user->id]);
        }
        $this->putJson('/api/admin/users/'.$client->id, $this->data('analyst'))->assertConflict();
        $this->assertDatabaseHas('claims', ['claim_id' => $claimId]);
        $this->assertDatabaseHas('claim_histories', ['event' => 'submitted']);
    }

    public function test_failed_audit_insert_rolls_the_account_mutation_back(): void
    {
        Sanctum::actingAs($this->admin(), ['*'], 'admin');
        $this->mock(AdminAuditService::class, function ($mock) {
            $mock->shouldReceive('record')->andThrow(new RuntimeException('audit storage unavailable'));
        });

        $this->postJson('/api/admin/users', $this->data())->assertStatus(500);
        $this->assertDatabaseMissing('users', ['email' => 'client@example.test']);
        $this->assertDatabaseCount('admin_audit_logs', 0);

        $existing = User::factory()->create(['role' => 'client', 'name' => 'Before']);
        $this->putJson('/api/admin/users/'.$existing->id, array_merge($this->data(), ['name' => 'After']))->assertStatus(500);
        $this->assertSame('Before', $existing->fresh()->name);

        $this->deleteJson('/api/admin/users/'.$existing->id, ['confirm' => true])->assertStatus(500);
        $this->assertDatabaseHas('users', ['id' => $existing->id]);
    }

    public function test_failed_audit_insert_rolls_catalog_and_payment_mutations_back(): void
    {
        $owner = User::factory()->create(['role' => 'client']);
        $claim = Claim::create([
            'user_id' => $owner->id, 'claim_id' => 'CLM-2026-500', 'client_name' => 'Patient',
            'provider_name' => 'Provider', 'type' => 'Consultation', 'amount' => 500,
            'approved_amount' => 400, 'status' => 'Approved', 'date_submitted' => now(),
        ]);
        Sanctum::actingAs($this->admin(), ['*'], 'admin');
        $this->mock(AdminAuditService::class, function ($mock) {
            $mock->shouldReceive('record')->andThrow(new RuntimeException('audit storage unavailable'));
        });

        $this->postJson('/api/admin/catalogs/providers', ['name' => 'Rollback Hospital', 'code' => 'RB-1'])->assertStatus(500);
        $this->assertDatabaseMissing('providers', ['code' => 'RB-1']);

        $this->postJson('/api/admin/claims/'.$claim->claim_id.'/payment', [
            'status' => 'paid', 'amount' => 400, 'reference' => 'BANK-RB', 'paid_at' => now()->toDateString(),
        ])->assertStatus(500);
        $this->assertDatabaseCount('claim_payments', 0);
    }

    public function test_database_rejects_a_second_administrator_identity(): void
    {
        AdminAccount::factory()->create(['email' => 'primary@example.test']);

        // A different singleton key has no parent row to reference.
        try {
            DB::table('admin_accounts')->insert([
                'singleton_key' => 'secondary', 'name' => 'Second', 'email' => 'second@example.test',
                'password' => Hash::make('second-password'), 'is_active' => true,
                'created_at' => now(), 'updated_at' => now(),
            ]);
            $this->fail('A second administrator identity was inserted.');
        } catch (QueryException) {
            // Expected: foreign key to admin_singleton.
        }

        // The only legal key is still unique, so it cannot be used twice.
        try {
            DB::table('admin_accounts')->insert([
                'singleton_key' => 'primary', 'name' => 'Third', 'email' => 'third@example.test',
                'password' => Hash::make('third-password'), 'is_active' => true,
                'created_at' => now(), 'updated_at' => now(),
            ]);
            $this->fail('A second primary administrator identity was inserted.');
        } catch (QueryException) {
            // Expected: unique singleton_key.
        }

        $this->assertSame(1, AdminAccount::count());
    }
}
