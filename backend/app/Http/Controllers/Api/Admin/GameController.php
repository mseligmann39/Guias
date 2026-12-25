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
            'slug' => $this->generateUniqueSlug($validatedData['title']),
            'description' => $validatedData['description'],
            'cover_image_url' => $validatedData['cover_image_url'] ?? null,
            'release_date' => $validatedData['release_date'] ?? null,
        ]);

        return response()->json(new GameResource($game), 201);
    }

    public function update(UpdateGameRequest $request, Game $game): JsonResponse
    {
        $validatedData = $request->validated();
        $validatedData['slug'] = $this->generateUniqueSlug($validatedData['title'], $game->id);

        $game->update($validatedData);

        return response()->json(new GameResource($game));
    }

    public function destroy(Game $game): JsonResponse
    {
        $game->guides()->update(['game_id' => null]);
        $game->delete();

        return response()->json(null, 204);
    }

    private function generateUniqueSlug(string $title, ?int $ignoreId = null): string
    {
        $baseSlug = Str::slug($title) ?: 'game';
        $slug = $baseSlug;
        $counter = 2;

        while (Game::where('slug', $slug)->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))->exists()) {
            $slug = "{$baseSlug}-{$counter}";
            $counter++;
        }

        return $slug;
    }
}
