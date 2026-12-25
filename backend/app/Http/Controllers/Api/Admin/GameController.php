<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreGameRequest;
use App\Http\Requests\UpdateGameRequest;
use App\Http\Resources\GameResource;
use App\Models\Game;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;

class GameController extends Controller
{
    public function store(StoreGameRequest $request): JsonResponse
    {
        $validatedData = $request->validated();

        $game = Game::create([
            'title' => $validatedData['title'],
            'slug' => Str::slug($validatedData['title']),
            'description' => $validatedData['description'],
            'cover_image_url' => $validatedData['cover_image_url'] ?? null,
            'release_date' => $validatedData['release_date'] ?? null,
        ]);

        return response()->json(new GameResource($game), 201);
    }

    public function update(UpdateGameRequest $request, Game $game): JsonResponse
    {
        $validatedData = $request->validated();
        $validatedData['slug'] = Str::slug($validatedData['title']);

        $game->update($validatedData);

        return response()->json(new GameResource($game));
    }

    public function destroy(Game $game): JsonResponse
    {
        $game->guides()->update(['game_id' => null]);
        $game->delete();

        return response()->json(null, 204);
    }
}
