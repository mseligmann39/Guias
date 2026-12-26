<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Comment;
use App\Models\Game;
use App\Models\Guide;
use App\Models\Rating;
use App\Models\ReporteGuia;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class StatsController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'total_users' => User::count(),
            'total_games' => Game::count(),
            'total_guides' => Guide::count(),
            'published_guides' => Guide::where('status', 'published')->count(),
            'draft_guides' => Guide::where('status', 'draft')->count(),
            'pending_reports' => ReporteGuia::where('estado', 'pendiente')->count(),
            'total_comments' => Comment::count(),
            'total_ratings' => Rating::count(),
            'total_views' => (int) Guide::sum('views'),
        ]);
    }
}
