<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('admin_accounts', function (Blueprint $table) {
            $table->id();
            // A constant unique key makes the "one administrator per
            // installation" rule a database invariant, not a code convention.
            $table->char('singleton_key', 8)->default('primary')->unique();
            $table->string('name');
            $table->string('email')->unique();
            $table->string('password');
            $table->boolean('is_active')->default(true);
            $table->timestamp('last_login_at')->nullable();
            $table->string('last_login_ip', 45)->nullable();
            $table->timestamps();
        });

        Schema::create('admin_audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('admin_account_id')->nullable()->constrained()->nullOnDelete();
            $table->string('action', 100);
            $table->string('target_type', 100)->nullable();
            $table->string('target_id', 100)->nullable();
            $table->string('outcome', 20)->default('success');
            $table->json('changes')->nullable();
            $table->string('ip', 45)->nullable();
            $table->timestamps();
            $table->index(['created_at']);
            $table->index(['target_type', 'target_id']);
        });

        Schema::table('claim_payments', function (Blueprint $table) {
            $table->foreignId('recorded_by_admin_id')->nullable()->after('recorded_by')
                ->constrained('admin_accounts')->nullOnDelete();
        });

        Schema::table('analyst_invitations', function (Blueprint $table) {
            $table->foreignId('invited_by_admin_id')->nullable()->after('invited_by')
                ->constrained('admin_accounts')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('analyst_invitations', function (Blueprint $table) {
            $table->dropConstrainedForeignId('invited_by_admin_id');
        });
        Schema::table('claim_payments', function (Blueprint $table) {
            $table->dropConstrainedForeignId('recorded_by_admin_id');
        });
        Schema::dropIfExists('admin_audit_logs');
        Schema::dropIfExists('admin_accounts');
    }
};
