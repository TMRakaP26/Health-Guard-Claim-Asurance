<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;

/**
 * The single privileged identity of an installation. Deliberately separate
 * from User so Client/Analyst accounts can never gain administrator access
 * through role assignment, mass assignment or a seeded demo row.
 */
class AdminAccount extends Authenticatable
{
    use HasApiTokens, HasFactory;

    protected $fillable = [
        'name',
        'email',
        'password',
        'is_active',
        'last_login_at',
        'last_login_ip',
    ];

    protected $hidden = ['password', 'singleton_key', 'remember_token'];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'last_login_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function auditLogs()
    {
        return $this->hasMany(AdminAuditLog::class);
    }

    public static function provisioned(): bool
    {
        return self::query()->exists();
    }
}
