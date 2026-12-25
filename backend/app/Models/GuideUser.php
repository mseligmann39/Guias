<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\Pivot;

class GuideUser extends Pivot
{
    use HasFactory;

    public $incrementing = true;

    protected $table = 'guide_user';

    protected $fillable = [
        'user_id',
        'guide_id',
        'is_favorite',
        'progress_status',
    ];

    protected $casts = [
        'is_favorite' => 'boolean',
    ];
}
