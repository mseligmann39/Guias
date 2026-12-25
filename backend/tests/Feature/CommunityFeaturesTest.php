<?php

namespace Tests\Feature;

use App\Models\Comment;
use App\Models\Game;
use App\Models\Guide;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CommunityFeaturesTest extends TestCase
{
    use RefreshDatabase;

    public function test_comment_creation_and_deletion_respects_policy(): void
    {
        $author = User::factory()->create();
        $otherUser = User::factory()->create();
        $admin = User::factory()->create(['is_admin' => true]);
        $guide = Guide::factory()->create(['title' => 'Comment Target', 'slug' => 'comment-target']);

        $createRes = $this->actingAs($author, 'sanctum')
            ->postJson("/api/guides/{$guide->id}/comments", ['body' => 'Muy buena guía!']);

        $createRes->assertStatus(201)
            ->assertJsonPath('body', 'Muy buena guía!')
            ->assertJsonMissingPath('user.email');

        $commentId = $createRes->json('id');

        $this->actingAs($otherUser, 'sanctum')
            ->deleteJson("/api/comments/{$commentId}")
            ->assertStatus(403);

        $this->actingAs($author, 'sanctum')
            ->deleteJson("/api/comments/{$commentId}")
            ->assertOk();

        $anotherComment = Comment::create([
            'guide_id' => $guide->id,
            'user_id' => $author->id,
            'body' => 'Moderated comment',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/comments/{$anotherComment->id}")
            ->assertOk();
    }

    public function test_ratings_can_be_created_updated_and_validated(): void
    {
        $user = User::factory()->create();
        $guide = Guide::factory()->create(['title' => 'Rating Target', 'slug' => 'rating-target']);

        $this->actingAs($user, 'sanctum')
            ->postJson("/api/guides/{$guide->id}/ratings", ['rating' => 6])
            ->assertStatus(422);

        $this->actingAs($user, 'sanctum')
            ->postJson("/api/guides/{$guide->id}/ratings", ['rating' => 4])
            ->assertOk()
            ->assertJsonPath('rating', 4);

        $this->actingAs($user, 'sanctum')
            ->postJson("/api/guides/{$guide->id}/ratings", ['rating' => 5])
            ->assertOk()
            ->assertJsonPath('rating', 5);

        $this->assertDatabaseCount('ratings', 1);
    }

    public function test_user_lists_add_fetch_and_clean_up_empty_entries(): void
    {
        $user = User::factory()->create();
        $guide = Guide::factory()->create(['title' => 'Saved Guide', 'slug' => 'saved-guide']);

        $this->actingAs($user, 'sanctum')
            ->postJson("/api/guides/{$guide->id}/list-status", [
                'is_favorite' => false,
                'progress_status' => null,
            ])
            ->assertOk();

        $this->assertDatabaseMissing('guide_user', [
            'user_id' => $user->id,
            'guide_id' => $guide->id,
        ]);

        $this->actingAs($user, 'sanctum')
            ->postJson("/api/guides/{$guide->id}/list-status", [
                'is_favorite' => true,
                'progress_status' => 'todo',
            ])
            ->assertOk();

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/user/my-lists')
            ->assertOk()
            ->assertJsonCount(1, 'favorites')
            ->assertJsonCount(1, 'todo')
            ->assertJsonCount(0, 'completed');

        $this->actingAs($user, 'sanctum')
            ->postJson("/api/guides/{$guide->id}/list-status", [
                'is_favorite' => false,
                'progress_status' => null,
            ])
            ->assertOk();

        $this->assertDatabaseMissing('guide_user', [
            'user_id' => $user->id,
            'guide_id' => $guide->id,
        ]);
    }

    public function test_global_search_requires_min_length_and_hides_emails(): void
    {
        $user = User::factory()->create(['name' => 'ZeldaFan', 'email' => 'secret@example.com']);
        $game = Game::factory()->create(['title' => 'Zelda Tears of the Kingdom', 'slug' => 'zelda-totk']);
        Guide::factory()->create([
            'title' => 'Zelda Shrine Guide',
            'slug' => 'zelda-shrine-guide',
            'game_id' => $game->id,
            'user_id' => $user->id,
        ]);

        $this->getJson('/api/search?q=ze')->assertStatus(422);

        $this->getJson('/api/search?q=Zelda')
            ->assertOk()
            ->assertJsonCount(1, 'games')
            ->assertJsonCount(1, 'guides')
            ->assertJsonCount(1, 'users')
            ->assertJsonMissingPath('users.0.email');
    }

    public function test_public_user_profile_endpoint_returns_public_fields_and_404_when_missing(): void
    {
        $user = User::factory()->create([
            'name' => 'Public Profile User',
            'email' => 'hidden@example.com',
            'is_admin' => true,
        ]);

        $this->getJson("/api/users/{$user->id}")
            ->assertOk()
            ->assertJsonPath('id', $user->id)
            ->assertJsonPath('name', 'Public Profile User')
            ->assertJsonMissingPath('email')
            ->assertJsonMissingPath('is_admin');

        $this->getJson('/api/users/999999')
            ->assertStatus(404);
    }
}
