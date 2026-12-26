<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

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
            'status' => ['sometimes', 'in:draft,published'],
            'sections' => ['required', 'array', 'min:1'],
            'sections.*.order' => ['required', 'integer', 'min:0'],
            'sections.*.type' => ['required', 'in:text,image,video'],
            'sections.*.content' => ['nullable', 'string', 'max:65000'],
            'sections.*.image' => ['nullable', 'image', 'mimes:jpeg,png,jpg,gif,webp', 'max:2048'],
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
                } elseif ($type === 'image' && ! $this->hasFile("sections.$index.image")) {
                    $validator->errors()->add("sections.$index.image", 'Debes subir una imagen para esta sección.');
                }
            }
        });
    }
}

