<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use LogicException;

/**
 * Administrative action log. System-generated only: it cannot be rewritten or
 * deleted through the portal, matching ClaimHistory's immutability contract.
 */
class AdminAuditLog extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['changes' => 'array'];
    }

    protected static function booted(): void
    {
        static::updating(fn () => throw new LogicException('Administrator audit logs are immutable.'));
        static::deleting(fn () => throw new LogicException('Administrator audit logs are immutable.'));
    }

    public function admin()
    {
        return $this->belongsTo(AdminAccount::class, 'admin_account_id');
    }
}
