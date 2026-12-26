<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreCommentRequest;
use App\Http\Resources\CommentResource;
use App\Models\Comment;
use App\Models\Guide;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Gate;

class CommentController extends Controller
{
    public function store(StoreCommentRequest $request, Guide $guide): JsonResponse
    {
        if (! $guide->isPublished()) {
            return response()->json(['message' => 'Guide not found'], 404);
        }

        $validated = $request->validated();

        $comment = $guide->comments()->create([
            'user_id' => Auth::id(),
            'body' => $validated['body'],
        ]);

        $comment->load('user');

        return response()->json(new CommentResource($comment), 201);
    }

    public function destroy(Comment $comment): JsonResponse
    {
        Gate::authorize('delete', $comment);

        $comment->delete();

        return response()->json(['message' => 'Comentario eliminado correctamente'], 200);
    }
}
