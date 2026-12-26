<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreRatingRequest;
use App\Models\Guide;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;

class RatingController extends Controller
{
    public function store(StoreRatingRequest $request, Guide $guide): JsonResponse
    {
        if (! $guide->isPublished()) {
            return response()->json(['message' => 'Guide not found'], 404);
        }

        $validated = $request->validated();

        $rating = $guide->ratings()->updateOrCreate(
            ['user_id' => Auth::id()],
            ['rating' => $validated['rating']]
        );

        return response()->json([
            'id' => $rating->id,
            'user_id' => $rating->user_id,
            'guide_id' => $rating->guide_id,
            'rating' => (int) $rating->rating,
            'average_rating' => $guide->average_rating,
            'rating_count' => (int) $guide->rating_count,
        ], 200);
    }
}
