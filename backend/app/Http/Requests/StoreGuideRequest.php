<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreGuideRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255', 'unique:guides,title'],
            'game_id' => ['required', 'exists:games,id'],
            'sections' => ['required', 'array', 'min:1'],
            'sections.*.order' => ['required', 'integer', 'min:0'],
            'sections.*.type' => ['required', 'in:text,image,video'],
            'sections.*.content' => ['nullable', 'string'],
            'sections.*.image' => ['nullable', 'image', 'mimes:jpeg,png,jpg,gif,webp', 'max:2048'],
        ];
    }
}
