<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateGuideListStatusRequest;
use App\Http\Resources\GuideResource;
use App\Models\Guide;
use App\Models\GuideUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserListController extends Controller
{
    public function update(UpdateGuideListStatusRequest $request, Guide $guide): JsonResponse
    {
        $validated = $request->validated();
        $user = $request->user();

        $isFavorite = (bool) $validated['is_favorite'];
        $progressStatus = $validated['progress_status'] ?? null;

        if (! $isFavorite && $progressStatus === null) {
            GuideUser::where('user_id', $user->id)
                ->where('guide_id', $guide->id)
                ->delete();

            return response()->json(['message' => 'Guide removed from lists'], 200);
        }

        $listEntry = GuideUser::updateOrCreate(
            [
                'user_id' => $user->id,
                'guide_id' => $guide->id,
            ],
            [
                'is_favorite' => $isFavorite,
                'progress_status' => $progressStatus,
            ]
        );

        return response()->json($listEntry, 200);
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $favorites = $user->savedGuides()
            ->wherePivot('is_favorite', true)
            ->with('game')
            ->get();

        $todo = $user->savedGuides()
            ->wherePivot('progress_status', 'todo')
            ->with('game')
            ->get();

        $completed = $user->savedGuides()
            ->wherePivot('progress_status', 'completed')
            ->with('game')
            ->get();

        return response()->json([
            'favorites' => GuideResource::collection($favorites),
            'todo' => GuideResource::collection($todo),
            'completed' => GuideResource::collection($completed),
        ]);
    }
}
