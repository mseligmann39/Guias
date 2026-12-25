<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class GuideReportResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'guide_id' => $this->guide_id,
            'usuario_id' => $this->usuario_id,
            'razon' => $this->razon,
            'detalle_opcional' => $this->detalle_opcional,
            'estado' => $this->estado,
            'created_at' => $this->created_at,
            'guia' => $this->whenLoaded('guia', fn () => $this->guia ? new GuideResource($this->guia) : null),
            'usuario' => $this->whenLoaded('usuario', fn () => $this->usuario ? new UserPublicResource($this->usuario) : null),
        ];
    }
}
