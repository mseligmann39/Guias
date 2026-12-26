<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('guides', function (Blueprint $table) {
            $table->unsignedBigInteger('views')->default(0)->after('slug');
            $table->string('status', 20)->default('published')->index()->after('views');
        });
    }

    public function down(): void
    {
        Schema::table('guides', function (Blueprint $table) {
            $table->dropIndex(['status']);
            $table->dropColumn(['views', 'status']);
        });
    }
};
