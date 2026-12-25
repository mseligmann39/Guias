<?php

namespace Tests\Feature;

use App\Models\Comment;
use App\Models\Game;
use App\Models\Guide;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class GuideCrudAndPolicyTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_guide_endpoints_never_expose_user_emails(): void
    {
        $author = User::factory()->create(['email' => 'author-private@example.com']);
        $commenter = User::factory()->create(['email' => 'commenter-private@example.com']);
        $game = Game::factory()->create();

        $guide = Guide::factory()->create([
            'title' => 'Public Privacy Check Guide',
            'slug' => 'public-privacy-check-guide',
            'user_id' => $author->id,
            'game_id' => $game->id,
        ]);

        Comment::create([
            'guide_id' => $guide->id,
            'user_id' => $commenter->id,
            'body' => 'Great walkthrough!',
        ]);

        $this->getJson('/api/guides')
            ->assertOk()
            ->assertJsonMissingPath('data.0.user.email');

        $this->getJson("/api/guides/{$guide->id}")
            ->assertOk()
            ->assertJsonMissingPath('user.email')
            ->assertJsonMissingPath('comments.0.user.email');
    }

    public function test_authenticated_user_can_create_and_delete_guide_with_uploaded_image(): void
    {
        Storage::fake('public');

        $user = User::factory()->create();
        $game = Game::factory()->create();
        $fakeImage = UploadedFile::fake()->image('boss-fight.jpg', 640, 480);

        $createResponse = $this->actingAs($user, 'sanctum')->post('/api/guides', [
            'title' => 'Elden Ring Boss Guide',
            'game_id' => $game->id,
            'sections' => [
                [
                    'order' => 0,
                    'type' => 'text',
                    'content' => '## Estrategia inicial',
                ],
                [
                    'order' => 1,
                    'type' => 'image',
                    'image' => $fakeImage,
                ],
            ],
        ], ['Accept' => 'application/json']);

        $createResponse->assertStatus(201)
            ->assertJsonPath('title', 'Elden Ring Boss Guide');

        $guideId = $createResponse->json('id');
        $storedPath = $createResponse->json('sections.1.image_path');

        $this->assertNotNull($storedPath);
        Storage::disk('public')->assertExists($storedPath);

        $this->actingAs($user, 'sanctum')
            ->deleteJson("/api/guides/{$guideId}")
            ->assertStatus(204);

        $this->assertDatabaseMissing('guides', ['id' => $guideId]);
        Storage::disk('public')->assertMissing($storedPath);
    }

    public function test_non_author_cannot_update_or_delete_guide_but_admin_can(): void
    {
        $author = User::factory()->create();
        $otherUser = User::factory()->create();
        $admin = User::factory()->create(['is_admin' => true]);
        $game = Game::factory()->create();

        $guide = Guide::factory()->create([
            'title' => 'Protected Guide',
            'slug' => 'protected-guide',
            'user_id' => $author->id,
            'game_id' => $game->id,
        ]);

        $payload = [
            'title' => 'Hijacked Title',
            'game_id' => $game->id,
            'sections' => [
                ['order' => 0, 'type' => 'text', 'content' => 'Updated text'],
            ],
        ];

        $this->actingAs($otherUser, 'sanctum')
            ->putJson("/api/guides/{$guide->id}", $payload)
            ->assertStatus(403);

        $this->actingAs($otherUser, 'sanctum')
            ->deleteJson("/api/guides/{$guide->id}")
            ->assertStatus(403);

        $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/guides/{$guide->id}")
            ->assertStatus(204);
    }
}
