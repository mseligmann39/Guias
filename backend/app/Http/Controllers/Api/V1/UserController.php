<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class UserController extends Controller
{
    public function update(Request $request): JsonResponse
    {
        $user = Auth::user();

        if (! $user) {
            return response()->json(['message' => 'No autenticado'], 401);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users,email,'.$user->id,
            'password' => 'nullable|string|min:8|confirmed',
            'current_password' => 'nullable|string',
            'profileIcon' => 'required|string|max:8',
        ]);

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
            'user' => $user,
        ]);
    }
}
