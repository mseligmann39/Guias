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
        $query = Game::query()
            ->withCount(['guides' => fn ($q) => $q->where('status', 'published')]);

        if ($request->filled('search')) {
            $searchTerm = (string) $request->input('search');
            $query->where('title', 'LIKE', '%'.$searchTerm.'%');
        }

        if ($request->filled('category_id')) {
            $query->whereHas('categories', function ($q) use ($request) {
                $q->where('categories.id', $request->input('category_id'));
            });
        }

        if ($request->input('all') === 'true') {
            return response()->json($query->orderBy('title', 'asc')->select('id', 'title')->get());
        }

        $sort = (string) $request->input('sort', 'title_asc');
        match ($sort) {
            'title_desc' => $query->orderBy('title', 'desc'),
            'newest' => $query->orderByDesc('created_at')->orderBy('title', 'asc'),
            'release_desc' => $query->orderByDesc('release_date')->orderBy('title', 'asc'),
            'guides_desc' => $query->orderByDesc('guides_count')->orderBy('title', 'asc'),
            default => $query->orderBy('title', 'asc'),
        };

        $perPage = min(max((int) $request->input('per_page', 18), 1), 50);

        $games = $query->paginate($perPage)
            ->through(fn (Game $game) => new GameResource($game));

        return response()->json($games);
    }

    public function show(Game $game): JsonResponse
    {
        return response()->json(new GameResource($game->load([
            'categories',
            'guides' => fn ($q) => $q->published(),
        ])));
    }
}
