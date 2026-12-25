<?php

namespace App\Http\Requests;

use App\Models\Game;
use Illuminate\Foundation\Http\FormRequest;

class UpdateGameRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->is_admin;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $game = $this->route('game');
        $gameId = $game instanceof Game ? $game->id : $game;

        return [
            'title' => ['required', 'string', 'max:255', 'unique:games,title,'.$gameId],
            'description' => ['required', 'string'],
            'cover_image_url' => ['nullable', 'url'],
            'release_date' => ['nullable', 'date'],
        ];
    }
}
