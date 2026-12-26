<?php

use App\Http\Controllers\Api\Admin\GameController as AdminGameController;
use App\Http\Controllers\Api\Admin\GuideController as AdminGuideController;
use App\Http\Controllers\Api\Admin\ReporteGuiaController as AdminReporteGuiaController;
use App\Http\Controllers\Api\Admin\StatsController as AdminStatsController;
use App\Http\Controllers\Api\Admin\UserController as AdminUserController;
use App\Http\Controllers\Api\AuthController as ApiAuthController;
use App\Http\Controllers\Api\V1\CategoryController;
use App\Http\Controllers\Api\V1\CommentController;
use App\Http\Controllers\Api\V1\GameController;
use App\Http\Controllers\Api\V1\GuideController;
use App\Http\Controllers\Api\V1\GuideReportController;
use App\Http\Controllers\Api\V1\RatingController;
use App\Http\Controllers\Api\V1\SearchController;
use App\Http\Controllers\Api\V1\UserController;
use App\Http\Controllers\Api\V1\UserListController;
use App\Http\Resources\UserPrivateResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Public auth endpoints (rate-limited)
Route::post('/register', [ApiAuthController::class, 'register'])->middleware('throttle:10,1');
Route::post('/login', [ApiAuthController::class, 'login'])->middleware('throttle:10,1');
Route::post('/forgot-password', [ApiAuthController::class, 'forgotPassword'])->middleware('throttle:6,1');
Route::post('/reset-password', [ApiAuthController::class, 'resetPassword'])->middleware('throttle:6,1');
Route::get('/email/verify/{id}/{hash}', [ApiAuthController::class, 'verifyEmail'])
    ->middleware(['signed', 'throttle:6,1'])
    ->name('api.verification.verify');

// Public resources
Route::apiResource('games', GameController::class)->only(['index', 'show']);
Route::apiResource('categories', CategoryController::class)->only(['index', 'show']);
Route::get('/guides/user/{userId}', [GuideController::class, 'guidesByUser']);
Route::get('/guides/popular', [GuideController::class, 'popular']);
Route::apiResource('guides', GuideController::class)->only(['index', 'show']);
Route::get('/users/{user}/stats', [UserController::class, 'stats']);
Route::get('/users/{user}', [UserController::class, 'show']);

// Guide reporting (supports anonymous or authenticated reports, rate-limited)
Route::post('/guides/{guide}/reports', [GuideReportController::class, 'store'])->middleware('throttle:10,1');
Route::post('/guias/{guide}/reporte', [GuideReportController::class, 'store'])->middleware('throttle:10,1');

Route::get('/search', [SearchController::class, 'index'])->middleware('throttle:30,1');

// Authenticated user routes
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [ApiAuthController::class, 'logout']);
    Route::get('/me', [ApiAuthController::class, 'me']);
    Route::post('/email/verification-notification', [ApiAuthController::class, 'sendVerificationEmail'])
        ->middleware('throttle:6,1');

    Route::prefix('user')->group(function () {
        Route::get('', fn (Request $request) => response()->json(new UserPrivateResource($request->user())));
        Route::put('/profile', [UserController::class, 'update']);
        Route::get('/my-lists', [UserListController::class, 'index']);
    });

    Route::apiResource('guides', GuideController::class)->except(['index', 'show']);

    Route::post('/guides/{guide}/list-status', [UserListController::class, 'update']);
    Route::post('/guides/{guide}/comments', [CommentController::class, 'store']);
    Route::delete('/comments/{comment}', [CommentController::class, 'destroy']);
    Route::post('/guides/{guide}/ratings', [RatingController::class, 'store']);
});

// Admin routes
Route::prefix('admin')->middleware(['auth:sanctum', 'admin'])->group(function () {
    Route::get('/stats', [AdminStatsController::class, 'index']);

    Route::post('/games', [AdminGameController::class, 'store']);
    Route::put('/games/{game}', [AdminGameController::class, 'update']);
    Route::delete('/games/{game}', [AdminGameController::class, 'destroy']);

    Route::get('/guides', [AdminGuideController::class, 'index']);
    Route::delete('/guides/{guide}', [AdminGuideController::class, 'destroy']);

    Route::get('/reports', [AdminReporteGuiaController::class, 'index']);
    Route::get('/reports/{reporte}', [AdminReporteGuiaController::class, 'show']);
    Route::put('/reports/{reporte}', [AdminReporteGuiaController::class, 'update']);

    // Legacy Spanish aliases kept for backwards compatibility
    Route::get('/reportes', [AdminReporteGuiaController::class, 'index']);
    Route::get('/reportes/{reporte}', [AdminReporteGuiaController::class, 'show']);
    Route::put('/reportes/{reporte}', [AdminReporteGuiaController::class, 'update']);

    Route::get('/users', [AdminUserController::class, 'index']);
    Route::delete('/users/{user}', [AdminUserController::class, 'destroy']);
});
