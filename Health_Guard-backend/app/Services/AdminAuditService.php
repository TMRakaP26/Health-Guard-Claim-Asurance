<?php

namespace App\Services;

use App\Models\AdminAccount;
use App\Models\AdminAuditLog;
use Illuminate\Http\Request;

class AdminAuditService
{
    /** Field names whose values must never reach the audit trail. */
    private const REDACTED = [
        'password', 'password_confirmation', 'current_password', 'token',
        'secret', 'two_factor_secret', 'two_factor_recovery_codes', 'reference',
    ];

    public function record(
        ?AdminAccount $admin,
        string $action,
        ?string $targetType = null,
        string|int|null $targetId = null,
        string $outcome = 'success',
        array $changes = [],
        ?Request $request = null,
    ): AdminAuditLog {
        return AdminAuditLog::create([
            'admin_account_id' => $admin?->id,
            'action' => $action,
            'target_type' => $targetType,
            'target_id' => $targetId === null ? null : (string) $targetId,
            'outcome' => $outcome,
            'changes' => $this->redact($changes),
            'ip' => $request?->ip(),
        ]);
    }

    private function redact(array $changes): array
    {
        $safe = [];
        foreach ($changes as $key => $value) {
            if (in_array((string) $key, self::REDACTED, true)) {
                $safe[$key] = '[redacted]';
            } elseif (is_array($value)) {
                $safe[$key] = $this->redact($value);
            } else {
                $safe[$key] = $value;
            }
        }

        return $safe;
    }
}
