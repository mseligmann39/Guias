<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreGuideRequest;
use App\Http\Requests\UpdateGuideRequest;
use App\Http\Resources\GuideResource;
use App\Models\Guide;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class GuideController extends Controller
{
    /**
     * Muestra todas las guías.
     */
    public function index(Request $request)
    {
        $query = Guide::query()
            ->published()
            ->with('user', 'game')
            ->withAvg('ratings', 'rating')
            ->withCount('ratings');

        if ($request->has('game_id')) {
            $query->where('game_id', $request->game_id);
        }
        if ($request->has('category_id')) {
            $query->whereHas('game.categories', function ($q) use ($request) {
                $q->where('categories.id', $request->category_id);
            });
        }

        $sort = $request->input('sort', 'newest');
        if ($sort === 'rating_desc') {
            $query->orderByDesc('ratings_avg_rating');
        } else {
            $query->orderByDesc('created_at');
        }

        $guides = $query->paginate(Guide::PER_PAGE)
            ->through(fn (Guide $guide) => new GuideResource($guide));

        return response()->json($guides);
    }

    /**
     * Almacena una nueva guía con secciones.
     */
    public function store(StoreGuideRequest $request)
    {
        $validatedData = $request->validated();

        $guide = DB::transaction(function () use ($request, $validatedData) {

            $guide = Guide::create([
                'title' => $validatedData['title'],
                'slug' => $this->generateUniqueSlug($validatedData['title']),
                'status' => $validatedData['status'] ?? 'published',
                'game_id' => $validatedData['game_id'],
                'user_id' => Auth::id(),
            ]);

            foreach ($request->input('sections') as $index => $sectionData) {
                $imagePath = null;
                $content = $sectionData['content'] ?? null;

                if ($sectionData['type'] === 'image' && $request->hasFile("sections.$index.image")) {
                    $file = $request->file("sections.$index.image");
                    $imagePath = $file->store('guides_images', 'public');
                    $content = null;
                }

                $guide->sections()->create([
                    'order' => $sectionData['order'],
                    'type' => $sectionData['type'],
                    'content' => $content,
                    'image_path' => $imagePath,
                ]);
            }

            return $guide;
        });

        return response()->json(new GuideResource($guide->load('user', 'game', 'sections')), 201);
    }

    /**
     * Muestra una guía específica.
     */
    public function show(Request $request, string $id)
    {
        try {
            $query = Guide::with([
                'user',
                'game',
                'comments.user',
                'sections',
            ]);

            $guide = is_numeric($id)
                ? $query->findOrFail((int) $id)
                : $query->where('slug', $id)->firstOrFail();

            $authUser = Auth::guard('sanctum')->user();

            if ($guide->status !== 'published') {
                if (! $authUser || ($authUser->id !== $guide->user_id && ! $authUser->is_admin)) {
                    return response()->json(['message' => 'Guide not found'], 404);
                }
            }

            if ($guide->status === 'published' && (! $authUser || $authUser->id !== $guide->user_id)) {
                $viewKey = 'guide_view:'.$guide->id.':'.sha1((string) ($request->ip() ?? 'unknown'));
                if (Cache::add($viewKey, true, now()->addMinutes(30))) {
                    $guide->increment('views');
                    $guide->refresh();
                }
            }

            $averageRating = $guide->average_rating;
            $ratingCount = $guide->rating_count;

            $userRating = null;
            if ($authUser) {
                $rating = $guide->ratings()->where('user_id', $authUser->id)->first();
                if ($rating) {
                    $userRating = $rating->rating;
                }
            }
            $userListStatus = [
                'is_favorite' => false,
                'progress_status' => null,
            ];

            if ($authUser) {
                $entry = $authUser->savedGuides()->where('guide_id', $guide->id)->first();
                if ($entry) {
                    $userListStatus['is_favorite'] = (bool) $entry->pivot->is_favorite;
                    $userListStatus['progress_status'] = $entry->pivot->progress_status;
                }
            }

            $guide->setAttribute('average_rating', $averageRating);
            $guide->setAttribute('rating_count', $ratingCount);
            $guide->setAttribute('user_rating', $userRating);
            $guide->setAttribute('list_status', $userListStatus);

            return response()->json(new GuideResource($guide));

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json(['message' => 'Guide not found'], 404);
        }
    }

    /**
     * Muestra las guías de un usuario específico por su ID.
     */
    public function guidesByUser($userId)
    {
        $authUser = Auth::guard('sanctum')->user();
        $includeDrafts = $authUser && ((int) $authUser->id === (int) $userId || $authUser->is_admin);

        $guides = Guide::where('user_id', $userId)
            ->when(! $includeDrafts, fn ($q) => $q->published())
            ->with('user', 'game')
            ->withAvg('ratings', 'rating')
            ->withCount('ratings')
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json(GuideResource::collection($guides));
    }

    /**
     * Actualiza una guía.
     */
    public function update(UpdateGuideRequest $request, Guide $guide)
    {
        $validatedData = $request->validated();

        $existingImagePaths = $guide->sections()
            ->whereNotNull('image_path')
            ->pluck('image_path')
            ->all();

        $keptImagePaths = [];
        foreach ($request->input('sections', []) as $index => $sectionData) {
            if (($sectionData['type'] ?? null) === 'image' && ! empty($sectionData['image_path']) && ! $request->hasFile("sections.$index.image")) {
                $submittedPath = (string) $sectionData['image_path'];

                if (! in_array($submittedPath, $existingImagePaths, true)) {
                    throw ValidationException::withMessages([
                        "sections.$index.image_path" => ['La ruta de imagen proporcionada no pertenece a esta guía.'],
                    ]);
                }

                $keptImagePaths[] = $submittedPath;
            }
        }

        DB::transaction(function () use ($request, $guide, $validatedData, $existingImagePaths, $keptImagePaths) {
            $guide->update([
                'title' => $validatedData['title'],
                'slug' => $this->generateUniqueSlug($validatedData['title'], $guide->id),
                'status' => $validatedData['status'] ?? $guide->status,
                'game_id' => $validatedData['game_id'],
            ]);

            foreach ($existingImagePaths as $oldImagePath) {
                if (! in_array($oldImagePath, $keptImagePaths, true)) {
                    if (Storage::disk('public')->exists($oldImagePath)) {
                        Storage::disk('public')->delete($oldImagePath);
                    }
                }
            }

            $guide->sections()->delete();

            foreach ($request->input('sections') as $index => $sectionData) {
                $imagePath = null;
                $content = $sectionData['content'] ?? null;

                if ($sectionData['type'] === 'image') {
                    if ($request->hasFile("sections.$index.image")) {
                        $file = $request->file("sections.$index.image");
                        $imagePath = $file->store('guides_images', 'public');
                        $content = null;
                    } elseif (! empty($sectionData['image_path'])) {
                        $imagePath = (string) $sectionData['image_path'];
                        $content = null;
                    }
                }

                $guide->sections()->create([
                    'order' => $sectionData['order'],
                    'type' => $sectionData['type'],
                    'content' => $content,
                    'image_path' => $imagePath,
                ]);
            }
        });

        return response()->json(new GuideResource($guide->load('user', 'game', 'sections')));
    }

    /**
     * Elimina una guía.
     */
    public function destroy(Guide $guide)
    {
        Gate::authorize('delete', $guide);

        foreach ($guide->sections as $section) {
            if ($section->image_path) {
                if (Storage::disk('public')->exists($section->image_path)) {
                    Storage::disk('public')->delete($section->image_path);
                }
            }
        }

        $guide->delete();

        return response()->json(null, 204);
    }

    /**
     * Muestra guías populares.
     */
    public function popular(Request $request)
    {
        $limit = min(max((int) $request->input('limit', 5), 1), 20);

        $guides = Guide::query()
            ->published()
            ->with('user', 'game')
            ->withAvg('ratings', 'rating')
            ->withCount('ratings')
            ->orderByDesc('ratings_avg_rating')
            ->take($limit)
            ->get();

        return response()->json(GuideResource::collection($guides));
    }

    private function generateUniqueSlug(string $title, ?int $ignoreId = null): string
    {
        $baseSlug = Str::slug($title) ?: 'guide';
        $slug = $baseSlug;
        $counter = 2;

        while (Guide::where('slug', $slug)->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))->exists()) {
            $slug = "{$baseSlug}-{$counter}";
            $counter++;
        }

        return $slug;
    }
}