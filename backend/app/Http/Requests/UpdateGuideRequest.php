<?php

namespace App\Http\Requests;

use App\Models\Guide;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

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
            'status' => ['sometimes', 'in:draft,published'],
            'sections' => ['required', 'array', 'min:1'],
            'sections.*.order' => ['required', 'integer', 'min:0'],
            'sections.*.type' => ['required', 'in:text,image,video'],
            'sections.*.content' => ['nullable', 'string', 'max:65000'],
            'sections.*.image' => ['nullable', 'image', 'mimes:jpeg,png,jpg,gif,webp', 'max:2048'],
            'sections.*.image_path' => ['nullable', 'string', 'max:500'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            foreach ($this->input('sections', []) as $index => $section) {
                $type = $section['type'] ?? null;
                $content = $section['content'] ?? '';

                if ($type === 'text' && trim((string) $content) === '') {
                    $validator->errors()->add("sections.$index.content", 'La sección de texto no puede estar vacía.');
                } elseif ($type === 'video' && filter_var($content, FILTER_VALIDATE_URL) === false) {
                    $validator->errors()->add("sections.$index.content", 'La sección de vídeo debe contener una URL válida.');
                } elseif ($type === 'image' && ! $this->hasFile("sections.$index.image") && empty($section['image_path'])) {
                    $validator->errors()->add("sections.$index.image", 'Debes subir o conservar una imagen para esta sección.');
                }
            }
        });
    }
}

