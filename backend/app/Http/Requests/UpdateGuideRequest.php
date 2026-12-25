<?php

namespace App\Http\Requests;

use App\Models\Guide;
use Illuminate\Foundation\Http\FormRequest;

class UpdateGuideRequest extends FormRequest
{
    public function authorize(): bool
    {
        $guide = $this->route('guide');

        return $guide instanceof Guide && ($this->user()?->can('update', $guide) ?? false);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $guide = $this->route('guide');
        $guideId = $guide instanceof Guide ? $guide->id : $guide;

        return [
            'title' => ['required', 'string', 'max:255', 'unique:guides,title,'.$guideId],
            'game_id' => ['required', 'exists:games,id'],
            'sections' => ['required', 'array', 'min:1'],
            'sections.*.order' => ['required', 'integer', 'min:0'],
            'sections.*.type' => ['required', 'in:text,image,video'],
            'sections.*.content' => ['nullable', 'string'],
            'sections.*.image' => ['nullable', 'image', 'mimes:jpeg,png,jpg,gif,webp', 'max:2048'],
            'sections.*.image_path' => ['nullable', 'string', 'max:500'],
        ];
    }
}
