<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\GameResource;
use App\Models\Game;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GameController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Game::query();

        if ($request->filled('search')) {
            $searchTerm = (string) $request->input('search');
            $query->where('title', 'LIKE', '%'.$searchTerm.'%');
        }

        if ($request->filled('category_id')) {
            $query->whereHas('categories', function ($q) use ($request) {
                $q->where('categories.id', $request->input('category_id'));
            });
        }

        $query->orderBy('title', 'asc');

        if ($request->input('all') === 'true') {
            return response()->json($query->select('id', 'title')->get());
        }

        $perPage = min(max((int) $request->input('per_page', 18), 1), 50);

        $games = $query->paginate($perPage)
            ->through(fn (Game $game) => new GameResource($game));

        return response()->json($games);
    }

    public function show(Game $game): JsonResponse
    {
        return response()->json(new GameResource($game->load('categories', 'guides')));
    }
}
