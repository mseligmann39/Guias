<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserPublicResource;
use App\Models\Game;
use App\Models\Guide;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SearchController extends Controller
{
    /**
     * Global search across games, guides, and public users.
     */
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'q' => ['required', 'string', 'min:3', 'max:100'],
        ]);

        $escaped = addcslashes($validated['q'], '%_\\');
        $searchTerm = "%{$escaped}%";

        $games = Game::where('title', 'LIKE', $searchTerm)
            ->select('id', 'title', 'slug', 'cover_image_url')
            ->limit(5)
            ->get();

        $guides = Guide::published()
            ->where('title', 'LIKE', $searchTerm)
            ->select('id', 'title', 'slug', 'game_id')
            ->with('game:id,title')
            ->limit(5)
            ->get();

        $users = User::where('name', 'LIKE', $searchTerm)
            ->select('id', 'name', 'profileIcon')
            ->limit(5)
            ->get();

        return response()->json([
            'games' => $games,
            'guides' => $guides,
            'users' => UserPublicResource::collection($users),
        ]);
    }
}
