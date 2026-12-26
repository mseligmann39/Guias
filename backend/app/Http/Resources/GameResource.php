<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class GameResource extends JsonResource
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
            'description' => $this->description,
            'cover_image_url' => $this->cover_image_url,
            'release_date' => $this->release_date,
            'guides_count' => $this->when(
                array_key_exists('guides_count', $attributes),
                fn () => (int) $attributes['guides_count']
            ),
            'categories' => CategoryResource::collection($this->whenLoaded('categories')),
            'guides' => GuideResource::collection($this->whenLoaded('guides')),
        ];
    }
}
