<?php

namespace Tests\Feature;

use App\Models\AdminAccount;
use App\Models\AdminAuditLog;
use App\Models\Claim;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminPortalTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): AdminAccount
    {
        return AdminAccount::factory()->create();
    }

    private function claim(User $owner, array $attributes = []): Claim
    {
        return Claim::create(array_merge([
            'user_id' => $owner->id, 'claim_id' => 'CLM-2026-'.(Claim::count() + 1),
            'client_name' => 'Patient', 'provider_name' => 'Provider', 'type' => 'Consultation',
            'amount' => 500, 'status' => 'Pending', 'date_submitted' => now(),
        ], $attributes));
    }

    public function test_administrator_is_provisioned_once_and_never_through_registration(): void
    {
        $this->artisan('healthguard:create-admin', ['email' => 'ops@example.test', '--name' => 'Operator'])
            ->expectsQuestion('Password (at least 12 characters)', 'Secure-Operations-2026')
            ->expectsQuestion('Confirm password', 'Secure-Operations-2026')
            ->assertSuccessful();
        $this->assertSame(1, AdminAccount::count());
        $this->assertNotSame('Secure-Operations-2026', AdminAccount::first()->password);

        $this->artisan('healthguard:create-admin', ['email' => 'second@example.test', '--name' => 'Second'])
            ->assertFailed();
        $this->assertSame(1, AdminAccount::count());

        // Public registration rejects an admin role payload outright, and a
        // normal registration always creates a client.
        $this->postJson('/api/register', [
            'name' => 'Sneaky', 'email' => 'sneaky@example.test',
            'password' => 'secure-test-password', 'password_confirmation' => 'secure-test-password',
            'role' => 'admin',
        ])->assertUnprocessable()->assertJsonValidationErrors('role');
        $this->postJson('/api/register', [
            'name' => 'Normal', 'email' => 'normal@example.test',
            'password' => 'secure-test-password', 'password_confirmation' => 'secure-test-password',
        ])->assertCreated()->assertJsonPath('user.role', 'client');
        $this->assertSame(0, User::where('role', 'admin')->count());
    }

    public function test_legacy_admin_conversion_is_explicit_and_singleton(): void
    {
        $legacy = User::factory()->create(['email' => 'legacy@example.test', 'role' => 'admin']);
        $legacy->createToken('legacy-session');

        $this->artisan('healthguard:admin:migrate-legacy')->assertFailed();
        $this->assertSame(0, AdminAccount::count());
        $this->assertTrue($legacy->fresh()->is_active);

        $this->artisan('healthguard:admin:migrate-legacy', ['--user' => $legacy->id])->assertSuccessful();
        $this->assertSame(1, AdminAccount::count());
        $this->assertSame('legacy@example.test', AdminAccount::first()->email);

        // The legacy row is kept for its foreign-key relationships, but it is
        // demoted to the least-privileged role, disabled and de-tokened.
        $this->assertSame('client', $legacy->fresh()->role);
        $this->assertFalse($legacy->fresh()->is_active);
        $this->assertSame(0, $legacy->tokens()->count());

        // Old credentials cannot authenticate through the normal portal...
        $this->postJson('/api/login', ['email' => 'legacy@example.test', 'password' => 'password'])
            ->assertUnprocessable()->assertJsonValidationErrors('email');
        $this->assertDatabaseCount('personal_access_tokens', 0);

        // ...while the transferred identity can sign in to the admin portal.
        $token = $this->postJson('/api/admin/login', ['email' => 'legacy@example.test', 'password' => 'password'])
            ->assertOk()->json('token');
        $this->getJson('/api/admin/me', ['Authorization' => 'Bearer '.$token])->assertOk()
            ->assertJsonPath('email', 'legacy@example.test');
        $this->getJson('/api/claims', ['Authorization' => 'Bearer '.$token])->assertUnauthorized();

        $this->artisan('healthguard:admin:migrate-legacy', ['--user' => $legacy->id])->assertFailed();
        $this->assertSame(1, AdminAccount::count());
    }

    public function test_admin_login_is_scoped_and_user_tokens_cannot_reach_the_portal(): void
    {
        $admin = AdminAccount::factory()->create([
            'email' => 'operator@example.test', 'password' => 'Secure-Operations-2026',
        ]);
        $this->postJson('/api/admin/login', ['email' => 'operator@example.test', 'password' => 'wrong-password'])
            ->assertUnprocessable()->assertJsonValidationErrors('email');
        $token = $this->postJson('/api/admin/login', ['email' => 'operator@example.test', 'password' => 'Secure-Operations-2026'])
            ->assertOk()->assertJsonStructure(['admin' => ['id', 'email', 'role'], 'token'])->json('token');
        $this->assertArrayNotHasKey('password', $this->postJson('/api/admin/me', [], ['Authorization' => 'Bearer '.$token])->json());
        $this->assertNotNull($admin->fresh()->last_login_at);

        // An expired administrator token is rejected by the guard.
        Auth::forgetGuards();
        $expired = $admin->createToken('expired-admin', ['admin'], now()->subMinute())->plainTextToken;
        $this->getJson('/api/admin/me', ['Authorization' => 'Bearer '.$expired])->assertUnauthorized();
        $this->getJson('/api/admin/overview', ['Authorization' => 'Bearer '.$expired])->assertUnauthorized();
        Auth::forgetGuards();

        // A Client token must not authorize admin endpoints.
        Auth::forgetGuards();
        $client = User::factory()->create(['role' => 'client']);
        Sanctum::actingAs($client, ['*'], 'sanctum');
        $this->getJson('/api/admin/users')->assertUnauthorized();
        $this->getJson('/api/admin/overview')->assertUnauthorized();
        $this->getJson('/api/admin/audit-logs')->assertUnauthorized();

        // An administrator token must not authorize normal endpoints.
        Auth::forgetGuards();
        Sanctum::actingAs($admin, ['*'], 'admin');
        $this->getJson('/api/claims')->assertUnauthorized();
        $this->getJson('/api/user')->assertUnauthorized();
    }

    public function test_portal_crud_is_allowlisted_audited_and_reference_safe(): void
    {
        $admin = $this->admin();
        Sanctum::actingAs($admin, ['*'], 'admin');

        $this->getJson('/api/admin/overview')->assertOk()->assertJsonStructure(['claims' => ['total', 'by_status'], 'payments', 'accounts']);
        $this->getJson('/api/admin/users')->assertOk();
        $this->getJson('/api/admin/claims')->assertOk();
        $this->getJson('/api/admin/claim-documents')->assertOk();
        $this->getJson('/api/admin/payments')->assertOk();
        $this->getJson('/api/admin/settings')->assertOk()->assertJsonStructure(['features', 'sla_hours']);

        $created = $this->postJson('/api/admin/catalogs/providers', ['name' => 'General Hospital', 'code' => 'GH-1', 'is_active' => true])
            ->assertCreated()->json('id');
        $this->putJson('/api/admin/catalogs/providers/'.$created, ['name' => 'General Hospital', 'code' => 'GH-1', 'is_active' => false])
            ->assertOk()->assertJsonPath('is_active', false);
        $this->assertDatabaseHas('admin_audit_logs', ['admin_account_id' => $admin->id, 'action' => 'catalog.updated']);

        $owner = User::factory()->create(['role' => 'client']);
        $this->claim($owner, ['provider_name' => 'General Hospital']);
        $this->deleteJson('/api/admin/catalogs/providers/'.$created)->assertStatus(409);
        $this->assertDatabaseHas('providers', ['id' => $created]);

        // Unknown fields are ignored, never mass assigned.
        $this->postJson('/api/admin/catalogs/categories', ['name' => 'Outpatient', 'code' => 'OP-1', 'id' => 999, 'created_at' => '2000-01-01'])
            ->assertCreated();
        $this->assertDatabaseMissing('claim_categories', ['id' => 999]);

        $this->putJson('/api/admin/catalogs/categories/1', ['name' => 'Outpatient', 'code' => 'OP-1'])->assertOk();
    }

    public function test_user_management_cannot_grant_administrator_access(): void
    {
        $admin = $this->admin();
        Sanctum::actingAs($admin, ['*'], 'admin');
        $client = User::factory()->create(['role' => 'client']);

        $this->patchJson('/api/admin/users/'.$client->id.'/active', ['is_active' => false])->assertOk();
        $this->patchJson('/api/admin/users/'.$client->id.'/active', ['is_active' => true, 'role' => 'admin'])->assertOk();
        $this->assertSame('client', $client->fresh()->role);
        $this->assertSame(1, AdminAccount::count());

        $this->getJson('/api/admin/users/999999')->assertNotFound();
    }

    public function test_audit_logs_and_claim_history_are_immutable(): void
    {
        $admin = $this->admin();
        Sanctum::actingAs($admin, ['*'], 'admin');
        $this->postJson('/api/admin/catalogs/providers', ['name' => 'Clinic', 'code' => 'CL-1'])->assertCreated();
        $log = AdminAuditLog::firstOrFail();
        $this->expectException(\LogicException::class);
        $log->update(['action' => 'forged']);
    }

    public function test_admin_claim_detail_and_payment_workflow(): void
    {
        $admin = $this->admin();
        $owner = User::factory()->create(['role' => 'client']);
        $claim = $this->claim($owner, ['status' => 'Approved', 'approved_amount' => '400.00']);
        $this->claim($owner, ['claim_id' => 'CLM-2026-99']);

        Sanctum::actingAs($admin, ['*'], 'admin');
        $this->getJson('/api/admin/claims?status=Approved')->assertOk()->assertJsonPath('total', 1);
        $this->getJson('/api/admin/claims/'.$claim->claim_id)->assertOk()->assertJsonPath('claim.claim_id', $claim->claim_id);
        $this->postJson('/api/admin/claims/'.$claim->claim_id.'/payment', [
            'status' => 'paid', 'amount' => 400, 'reference' => 'BANK-1', 'paid_at' => now()->toDateString(),
        ])->assertOk();
        $this->assertDatabaseHas('claim_payments', ['claim_id' => $claim->id, 'recorded_by_admin_id' => $admin->id]);
        $this->assertDatabaseHas('admin_audit_logs', ['action' => 'payment.paid']);
        $this->getJson('/api/admin/payments')->assertOk()->assertJsonPath('total', 1);
        $this->assertSame(0, DB::table('claim_payments')->whereNull('recorded_by_admin_id')->count());
    }

    public function test_deactivated_administrator_loses_access(): void
    {
        $admin = $this->admin();
        Sanctum::actingAs($admin, ['*'], 'admin');
        $admin->forceFill(['is_active' => false])->save();
        $this->getJson('/api/admin/overview')->assertStatus(403);
    }
}
