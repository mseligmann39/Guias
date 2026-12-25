<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreGuideReportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'razon' => ['required', Rule::in([
                'contenido_inapropiado',
                'guia_falsa',
                'juego_equivocado',
                'otro',
            ])],
            'detalle_opcional' => ['nullable', 'required_if:razon,otro', 'string', 'max:2000'],
        ];
    }
}
