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
        $user = $request->user();

        if (! $guide->isVisibleTo($user)) {
            return response()->json(['message' => 'Guide not found'], 404);
        }

        $validated = $request->validated();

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

        $baseQuery = fn () => $user->savedGuides()
            ->where(function ($query) use ($user) {
                $query->where('guides.status', 'published')
                    ->orWhere('guides.user_id', $user->id);
            })
            ->with(['user', 'game'])
            ->withAvg('ratings', 'rating')
            ->withCount('ratings');

        $favorites = $baseQuery()
            ->wherePivot('is_favorite', true)
            ->get();

        $todo = $baseQuery()
            ->wherePivot('progress_status', 'todo')
            ->get();

        $completed = $baseQuery()
            ->wherePivot('progress_status', 'completed')
            ->get();

        return response()->json([
            'favorites' => GuideResource::collection($favorites),
            'todo' => GuideResource::collection($todo),
            'completed' => GuideResource::collection($completed),
        ]);
    }
}
