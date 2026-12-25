<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserPrivateResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;

class UserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = User::query();

        if ($request->filled('search')) {
            $searchTerm = (string) $request->input('search');
            $query->where(function ($q) use ($searchTerm) {
                $q->where('name', 'LIKE', "%{$searchTerm}%")
                    ->orWhere('email', 'LIKE', "%{$searchTerm}%");
            });
        }

        $perPage = min(max((int) $request->get('per_page', 50), 1), 50);

        $users = $query->orderBy('name', 'asc')
            ->paginate($perPage)
            ->through(fn (User $user) => new UserPrivateResource($user));

        return response()->json($users);
    }

    public function destroy(User $user): JsonResponse
    {
        if ($user->id === Auth::id()) {
            return response()->json(['message' => 'No puedes eliminar tu propia cuenta de administrador.'], 403);
        }

        $guides = $user->guides()->with('sections')->get();
        foreach ($guides as $guide) {
            foreach ($guide->sections as $section) {
                if ($section->image_path && Storage::disk('public')->exists($section->image_path)) {
                    Storage::disk('public')->delete($section->image_path);
                }
            }
        }

        $user->tokens()->delete();
        $user->delete();

        return response()->json(null, 204);
    }
}
