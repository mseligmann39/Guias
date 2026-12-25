<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return ['Laravel' => app()->version()];
});

// Web routes kept minimal for API-only usage. Authentication for the API
// is handled under routes/api.php by App\Http\Controllers\Api\AuthController.
