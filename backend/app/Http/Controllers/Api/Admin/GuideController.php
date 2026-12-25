<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\GuideResource;
use App\Models\Guide;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class GuideController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Guide::with([
            'user:id,name,profileIcon',
            'game:id,title',
        ]);

        if ($request->get('filter') === 'reportadas') {
            $query->whereHas('reportes', function ($q) {
                $q->where('estado', 'pendiente');
            });

            $query->withCount(['reportes as reportes_pendientes_count' => fn ($q) => $q->where('estado', 'pendiente')]);
        }

        if ($request->filled('search')) {
            $query->where('title', 'LIKE', "%{$request->input('search')}%");
        }

        if ($request->filled('game_id')) {
            $query->where('game_id', $request->input('game_id'));
        }

        $perPage = min(max((int) $request->get('per_page', 20), 1), 50);

        $guides = $query->orderBy('created_at', 'desc')
            ->paginate($perPage)
            ->through(fn (Guide $guide) => new GuideResource($guide));

        return response()->json($guides);
    }

    public function destroy(Guide $guide): JsonResponse
    {
        $guide->load('sections');

        foreach ($guide->sections as $section) {
            if ($section->image_path && Storage::disk('public')->exists($section->image_path)) {
                Storage::disk('public')->delete($section->image_path);
            }
        }

        $guide->delete();

        return response()->json(null, 204);
    }
}
