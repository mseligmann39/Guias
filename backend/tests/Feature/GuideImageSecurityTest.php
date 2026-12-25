<?php

namespace Tests\Feature;

use App\Models\Game;
use App\Models\Guide;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class GuideImageSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_cannot_attach_another_guides_image_path_on_update(): void
    {
        Storage::fake('public');

        $victim = User::factory()->create();
        $attacker = User::factory()->create();
        $game = Game::factory()->create();

        $victimImagePath = 'guides_images/victim-secret.jpg';
        Storage::disk('public')->put($victimImagePath, 'victim-image-bytes');

        $victimGuide = Guide::factory()->create([
            'user_id' => $victim->id,
            'game_id' => $game->id,
        ]);
        $victimGuide->sections()->delete();
        $victimGuide->sections()->create([
            'order' => 0,
            'type' => 'image',
            'content' => null,
            'image_path' => $victimImagePath,
        ]);

        $attackerGuide = Guide::factory()->create([
            'user_id' => $attacker->id,
            'game_id' => $game->id,
        ]);

        $response = $this->actingAs($attacker, 'sanctum')->putJson("/api/guides/{$attackerGuide->id}", [
            'title' => $attackerGuide->title,
            'game_id' => $game->id,
            'sections' => [
                [
                    'order' => 0,
                    'type' => 'image',
                    'image_path' => $victimImagePath,
                ],
            ],
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['sections.0.image_path']);

        Storage::disk('public')->assertExists($victimImagePath);
    }

    public function test_author_can_keep_own_existing_image_path_on_update(): void
    {
        Storage::fake('public');

        $author = User::factory()->create();
        $game = Game::factory()->create();

        $ownImagePath = 'guides_images/author-own.jpg';
        Storage::disk('public')->put($ownImagePath, 'author-image-bytes');

        $guide = Guide::factory()->create([
            'user_id' => $author->id,
            'game_id' => $game->id,
        ]);
        $guide->sections()->delete();
        $guide->sections()->create([
            'order' => 0,
            'type' => 'image',
            'content' => null,
            'image_path' => $ownImagePath,
        ]);

        $response = $this->actingAs($author, 'sanctum')->putJson("/api/guides/{$guide->id}", [
            'title' => 'Guía actualizada manteniendo imagen',
            'game_id' => $game->id,
            'sections' => [
                [
                    'order' => 0,
                    'type' => 'image',
                    'image_path' => $ownImagePath,
                ],
            ],
        ]);

        $response->assertOk();
        Storage::disk('public')->assertExists($ownImagePath);
        $this->assertDatabaseHas('guide_sections', [
            'guide_id' => $guide->id,
            'image_path' => $ownImagePath,
        ]);
    }
}
