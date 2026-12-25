<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateProfileRequest;
use App\Http\Resources\UserPrivateResource;
use App\Http\Resources\UserPublicResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class UserController extends Controller
{
    public function show(User $user): JsonResponse
    {
        return response()->json(new UserPublicResource($user));
    }

    public function update(UpdateProfileRequest $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validated();

        $isChangingPassword = ! empty($validated['password']);
        $isChangingEmail = $validated['email'] !== $user->email;

        if ($isChangingPassword || $isChangingEmail) {
            if (empty($validated['current_password']) || ! Hash::check($validated['current_password'], $user->password)) {
                throw ValidationException::withMessages([
                    'current_password' => ['La contraseña actual es requerida y debe ser válida para cambiar tu email o contraseña.'],
                ]);
            }
        }

        $user->name = $validated['name'];
        $user->email = $validated['email'];
        $user->profileIcon = $validated['profileIcon'];

        if ($isChangingPassword) {
            $user->password = Hash::make($validated['password']);
        }

        $user->save();

        return response()->json([
            'message' => 'Perfil actualizado correctamente',
            'user' => new UserPrivateResource($user),
        ]);
    }
}
