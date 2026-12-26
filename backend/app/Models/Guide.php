<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Guide extends Model
{
    use HasFactory;

    public const PER_PAGE = 15;

    protected $fillable = [
        'game_id',
        'user_id',
        'title',
        'slug',
        'status',
    ];

    protected $attributes = [
        'views' => 0,
        'status' => 'published',
    ];

    protected $casts = [
        'views' => 'integer',
    ];

    public function scopePublished($query)
    {
        return $query->where('status', 'published');
    }

    public function isPublished(): bool
    {
        return $this->status === 'published';
    }

    public function isVisibleTo(?User $user): bool
    {
        if ($this->isPublished()) {
            return true;
        }

        return $user !== null && ((int) $user->id === (int) $this->user_id || (bool) $user->is_admin);
    }

    public function resolveRouteBinding($value, $field = null)
    {
        if ($field) {
            return parent::resolveRouteBinding($value, $field);
        }

        if (is_numeric($value)) {
            return $this->where('id', (int) $value)->firstOrFail();
        }

        return $this->where('slug', (string) $value)->firstOrFail();
    }

    public function game(): BelongsTo
    {
        return $this->belongsTo(Game::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
    public function comments(): HasMany
    {
        return $this->hasMany(Comment::class);
    }

    public function ratings(): HasMany
    {
        return $this->hasMany(Rating::class);
    }

    public function getAverageRatingAttribute(): float
    {
        $avg = $this->ratings()->avg('rating');

        return $avg !== null ? round((float) $avg, 1) : 0.0;
    }

    public function getRatingCountAttribute()
    {
        return $this->ratings()->count();
    }
    public function users()
    {
        return $this->belongsToMany(User::class)
            ->withPivot('is_favorite', 'progress_status')
            ->withTimestamps();
    }

    public function sections(): HasMany
    {
        return $this->hasMany(GuideSection::class)->orderBy('order', 'asc');
    }

    /**
     * Reportes asociados a la guía
     */
    public function reportes(): HasMany
    {
        return $this->hasMany(ReporteGuia::class, 'guide_id');
    }
}