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
        $validated = $request->validated();

        $rating = $guide->ratings()->updateOrCreate(
            ['user_id' => Auth::id()],
            ['rating' => $validated['rating']]
        );

        return response()->json($rating, 200);
    }
}
