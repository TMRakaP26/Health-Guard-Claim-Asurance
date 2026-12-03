<?php

namespace App\Services;

use App\Models\Claim;
use App\Models\DeletionRequest;
use App\Models\Notification;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class RetentionService
{
    /**
     * Review a client deletion request. Moved here so both the administrator
     * portal and future operator tooling share one implementation.
     */
    public function review(int $id, array $data): DeletionRequest
    {
        return DB::transaction(function () use ($id, $data) {
            $item = DeletionRequest::whereKey($id)->lockForUpdate()->firstOrFail();
            abort_unless($item->status === 'pending', 409, 'Request already reviewed.');
            $user = User::whereKey($item->user_id)->lockForUpdate()->first();
            if ($data['status'] === 'approved' && $user) {
                abort_unless(config('healthguard.features.retention'), 409, 'Enable the approved retention policy before deleting data.');
                $claims = $user->claims()->lockForUpdate()->get();
                abort_if($claims->contains(fn ($claim) => in_array($claim->status->value, ['Pending', 'Needs Info'], true)), 409, 'Resolve open claims before deletion.');
                foreach ($claims as $claim) {
                    $this->deleteClaim($claim);
                }
                if ($user->profile_photo && Storage::disk('public')->exists($user->profile_photo) && ! Storage::disk('public')->delete($user->profile_photo)) {
                    throw new \RuntimeException('Photo deletion failed; account retained for retry.');
                }
                $user->tokens()->delete();
                $user->delete();
            }
            $item->update(['status' => $data['status'], 'review_notes' => $data['review_notes'], 'reviewed_at' => now()]);

            return $item->fresh();
        }, 5);
    }

    public function deleteClaim(Claim $claim): void
    {
        DB::transaction(function () use ($claim) {
            $locked = Claim::whereKey($claim->id)->lockForUpdate()->firstOrFail();
            abort_if(in_array($locked->status->value, ['Pending', 'Needs Info'], true), 409, 'Resolve open claims before deletion.');
            foreach ($locked->documents as $document) {
                foreach (['private', 'public'] as $disk) {
                    if (Storage::disk($disk)->exists($document->file_path) && ! Storage::disk($disk)->delete($document->file_path)) {
                        throw new \RuntimeException('Document deletion failed; record retained for retry.');
                    }
                }
            }
            Notification::where('claim_id', $locked->claim_id)->delete();
            $locked->delete();
        }, 5);
    }
}
