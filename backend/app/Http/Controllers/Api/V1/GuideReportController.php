<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreGuideReportRequest;
use App\Http\Resources\GuideReportResource;
use App\Models\Guide;
use App\Models\ReporteGuia;
use Illuminate\Http\JsonResponse;

class GuideReportController extends Controller
{
    public function store(StoreGuideReportRequest $request, Guide $guide): JsonResponse
    {
        if (! $guide->isPublished()) {
            return response()->json(['message' => 'Guide not found'], 404);
        }

        $data = $request->validated();

        $reporte = ReporteGuia::create([
            'guide_id' => $guide->id,
            'usuario_id' => $request->user('sanctum')?->id,
            'razon' => $data['razon'],
            'detalle_opcional' => $data['detalle_opcional'] ?? null,
            'estado' => 'pendiente',
        ]);

        return response()->json(new GuideReportResource($reporte), 201);
    }
}
