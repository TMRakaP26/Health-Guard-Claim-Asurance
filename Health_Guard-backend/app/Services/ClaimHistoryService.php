<?php

namespace App\Services;

use App\Models\AdminAccount;
use App\Models\Claim;
use App\Models\ClaimHistory;
use App\Models\User;

class ClaimHistoryService
{
    /**
     * `actor_id` references users, so an administrator action is attributed in
     * metadata instead; the administrator's own audit log records the action.
     */
    public function record(Claim $claim, User|AdminAccount|null $actor, string $event, ?string $from, ?string $to, ?string $notes = null, ?string $amount = null, array $metadata = []): ClaimHistory
    {
        if ($actor instanceof AdminAccount) {
            $metadata['administrator'] = ['id' => $actor->id, 'name' => $actor->name];
        }

        return $claim->histories()->create([
            'actor_id' => $actor instanceof User ? $actor->id : null, 'event' => $event, 'from_status' => $from,
            'to_status' => $to, 'notes' => $notes, 'approved_amount' => $amount,
            'metadata' => $metadata,
        ]);
    }
}
