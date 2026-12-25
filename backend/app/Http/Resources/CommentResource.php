<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CommentResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'body' => $this->body,
            'user_id' => $this->user_id,
            'guide_id' => $this->guide_id,
            'created_at' => $this->created_at,
            'user' => $this->whenLoaded('user', fn () => $this->user ? new UserPublicResource($this->user) : null),
        ];
    }
}
