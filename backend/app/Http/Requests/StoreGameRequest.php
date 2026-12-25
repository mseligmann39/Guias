<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreGameRequest extends FormRequest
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
        return [
            'title' => ['required', 'string', 'max:255', 'unique:games,title'],
            'description' => ['required', 'string'],
            'cover_image_url' => ['nullable', 'url'],
            'release_date' => ['nullable', 'date'],
        ];
    }
}
