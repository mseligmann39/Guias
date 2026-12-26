<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class GuideResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $attributes = $this->resource->getAttributes();

        return [
            'id' => $this->id,
            'title' => $this->title,
            'slug' => $this->slug,
            'views' => (int) ($this->views ?? 0),
            'status' => $this->status ?? 'published',
            'game_id' => $this->game_id,
            'user_id' => $this->user_id,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
            'user' => $this->whenLoaded('user', fn () => $this->user ? new UserPublicResource($this->user) : null),
            'game' => $this->whenLoaded('game', fn () => $this->game ? new GameResource($this->game) : null),
            'sections' => GuideSectionResource::collection($this->whenLoaded('sections')),
            'comments' => CommentResource::collection($this->whenLoaded('comments')),
            'ratings_avg_rating' => $this->when(
                array_key_exists('ratings_avg_rating', $attributes),
                fn () => $attributes['ratings_avg_rating'] !== null
                    ? round((float) $attributes['ratings_avg_rating'], 1)
                    : null
            ),
            'ratings_count' => $this->when(
                array_key_exists('ratings_count', $attributes),
                fn () => (int) $attributes['ratings_count']
            ),
            'average_rating' => $this->when(
                array_key_exists('average_rating', $attributes),
                fn () => $attributes['average_rating']
            ),
            'rating_count' => $this->when(
                array_key_exists('rating_count', $attributes),
                fn () => $attributes['rating_count']
            ),
            'user_rating' => $this->when(
                array_key_exists('user_rating', $attributes),
                fn () => $attributes['user_rating']
            ),
            'list_status' => $this->when(
                array_key_exists('list_status', $attributes),
                fn () => $attributes['list_status']
            ),
            'reportes_pendientes_count' => $this->when(
                array_key_exists('reportes_pendientes_count', $attributes),
                fn () => (int) $attributes['reportes_pendientes_count']
            ),
        ];
    }
}
