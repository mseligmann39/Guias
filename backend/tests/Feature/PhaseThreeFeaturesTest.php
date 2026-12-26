<?php

namespace Tests\Feature;

use App\Models\Game;
use App\Models\Guide;
use App\Models\GuideUser;
use App\Models\Rating;
use App\Models\ReporteGuia;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PhaseThreeFeaturesTest extends TestCase
{
    use RefreshDatabase;

    public function test_games_and_guides_can_be_resolved_by_slug_and_id(): void
    {
        $game = Game::factory()->create([
            'title' => 'The Witcher 3',
            'slug' => 'the-witcher-3',
        ]);
        $guide = Guide::factory()->create([
            'title' => 'Complete Alchemy Guide',
            'slug' => 'complete-alchemy-guide',
            'game_id' => $game->id,
        ]);

        $this->getJson("/api/games/{$game->id}")
            ->assertOk()
            ->assertJsonPath('slug', 'the-witcher-3');

        $this->getJson('/api/games/the-witcher-3')
            ->assertOk()
            ->assertJsonPath('id', $game->id);

        $this->getJson("/api/guides/{$guide->id}")
            ->assertOk()
            ->assertJsonPath('slug', 'complete-alchemy-guide');

        $this->getJson('/api/guides/complete-alchemy-guide')
            ->assertOk()
            ->assertJsonPath('id', $guide->id);
    }

    public function test_games_catalog_supports_sorting_and_guides_count(): void
    {
        $alpha = Game::factory()->create(['title' => 'Alpha Quest', 'slug' => 'alpha-quest']);
        $zeta = Game::factory()->create(['title' => 'Zeta Arena', 'slug' => 'zeta-arena']);

        Guide::factory()->count(2)->create(['game_id' => $zeta->id, 'status' => 'published']);
        Guide::factory()->create(['game_id' => $alpha->id, 'status' => 'draft']);

        $descRes = $this->getJson('/api/games?sort=title_desc');
        $descRes->assertOk()
            ->assertJsonPath('data.0.id', $zeta->id)
            ->assertJsonPath('data.0.guides_count', 2)
            ->assertJsonPath('data.1.id', $alpha->id)
            ->assertJsonPath('data.1.guides_count', 0);

        $guidesRes = $this->getJson('/api/games?sort=guides_desc');
        $guidesRes->assertOk()
            ->assertJsonPath('data.0.id', $zeta->id);
    }

    public function test_guide_views_increment_with_deduplication_and_user_stats_work(): void
    {
        $author = User::factory()->create();
        $reader = User::factory()->create();
        $game = Game::factory()->create();
        $guide = Guide::factory()->create([
            'user_id' => $author->id,
            'game_id' => $game->id,
            'status' => 'published',
        ]);

        // Author viewing own guide does not increment views.
        $this->actingAs($author, 'sanctum')
            ->getJson("/api/guides/{$guide->id}")
            ->assertOk()
            ->assertJsonPath('views', 0);

        // Two requests from same IP within cache window increment views once.
        $this->app['auth']->forgetGuards();
        $this->getJson("/api/guides/{$guide->id}")
            ->assertOk()
            ->assertJsonPath('views', 1);

        $this->getJson("/api/guides/{$guide->id}")
            ->assertOk()
            ->assertJsonPath('views', 1);

        Rating::create(['user_id' => $reader->id, 'guide_id' => $guide->id, 'rating' => 5]);
        GuideUser::create([
            'user_id' => $reader->id,
            'guide_id' => $guide->id,
            'is_favorite' => true,
            'progress_status' => null,
        ]);

        $this->getJson("/api/users/{$author->id}/stats")
            ->assertOk()
            ->assertJsonPath('guides_count', 1)
            ->assertJsonPath('favorites_received', 1)
            ->assertJsonPath('total_views', 1)
            ->assertJsonPath('average_rating', 5);
    }

    public function test_admin_stats_endpoint_returns_kpis_and_blocks_non_admins(): void
    {
        $user = User::factory()->create(['is_admin' => false]);
        $admin = User::factory()->create(['is_admin' => true]);
        $game = Game::factory()->create();
        $published = Guide::factory()->create(['game_id' => $game->id, 'user_id' => $user->id, 'status' => 'published']);
        Guide::factory()->create(['game_id' => $game->id, 'user_id' => $user->id, 'status' => 'draft']);
        ReporteGuia::create([
            'guide_id' => $published->id,
            'usuario_id' => null,
            'razon' => 'guia_falsa',
            'estado' => 'pendiente',
        ]);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/admin/stats')
            ->assertStatus(403);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/stats')
            ->assertOk()
            ->assertJsonPath('total_users', 2)
            ->assertJsonPath('total_games', 1)
            ->assertJsonPath('total_guides', 2)
            ->assertJsonPath('published_guides', 1)
            ->assertJsonPath('draft_guides', 1)
            ->assertJsonPath('pending_reports', 1);
    }

    public function test_draft_guides_are_private_to_author_and_admin_until_published(): void
    {
        $author = User::factory()->create();
        $otherUser = User::factory()->create();
        $admin = User::factory()->create(['is_admin' => true]);
        $game = Game::factory()->create();

        $createRes = $this->actingAs($author, 'sanctum')->postJson('/api/guides', [
            'title' => 'Secret Draft Guide',
            'game_id' => $game->id,
            'status' => 'draft',
            'sections' => [
                ['order' => 0, 'type' => 'text', 'content' => 'Work in progress'],
            ],
        ]);

        $createRes->assertStatus(201)->assertJsonPath('status', 'draft');
        $draftId = $createRes->json('id');

        $this->getJson('/api/guides')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson('/api/guides/popular')->assertOk()->assertJsonCount(0);
        $this->getJson('/api/search?q=Secret')->assertOk()->assertJsonCount(0, 'guides');

        $this->app['auth']->forgetGuards();
        $this->getJson("/api/guides/{$draftId}")->assertStatus(404);

        $this->actingAs($otherUser, 'sanctum')
            ->getJson("/api/guides/{$draftId}")
            ->assertStatus(404);

        $this->actingAs($otherUser, 'sanctum')
            ->getJson("/api/guides/user/{$author->id}")
            ->assertOk()
            ->assertJsonCount(0);

        $this->actingAs($author, 'sanctum')
            ->getJson("/api/guides/{$draftId}")
            ->assertOk()
            ->assertJsonPath('status', 'draft');

        $this->actingAs($author, 'sanctum')
            ->getJson("/api/guides/user/{$author->id}")
            ->assertOk()
            ->assertJsonCount(1);

        $this->actingAs($admin, 'sanctum')
            ->getJson("/api/guides/{$draftId}")
            ->assertOk()
            ->assertJsonPath('status', 'draft');

        $this->actingAs($author, 'sanctum')
            ->putJson("/api/guides/{$draftId}", [
                'title' => 'Secret Draft Guide',
                'game_id' => $game->id,
                'status' => 'published',
                'sections' => [
                    ['order' => 0, 'type' => 'text', 'content' => 'Ready to publish'],
                ],
            ])
            ->assertOk()
            ->assertJsonPath('status', 'published');

        $this->app['auth']->forgetGuards();
        $this->getJson('/api/guides')->assertOk()->assertJsonCount(1, 'data');
    }

    public function test_draft_guides_block_public_interactions_and_do_not_leak_in_saved_lists(): void
    {
        $author = User::factory()->create();
        $otherUser = User::factory()->create();
        $game = Game::factory()->create();

        $draft = Guide::factory()->create([
            'title' => 'Private Draft',
            'slug' => 'private-draft',
            'user_id' => $author->id,
            'game_id' => $game->id,
            'status' => 'draft',
        ]);

        // Anonymous and non-author users cannot report, comment, rate, or bookmark a private draft.
        $this->postJson("/api/guides/{$draft->id}/reports", [
            'razon' => 'guia_falsa',
        ])->assertStatus(404);

        $this->actingAs($otherUser, 'sanctum')
            ->postJson("/api/guides/{$draft->id}/comments", ['body' => 'Probe comment'])
            ->assertStatus(404);

        $this->actingAs($otherUser, 'sanctum')
            ->postJson("/api/guides/{$draft->id}/ratings", ['rating' => 5])
            ->assertStatus(404);

        $this->actingAs($otherUser, 'sanctum')
            ->postJson("/api/guides/{$draft->id}/list-status", [
                'is_favorite' => true,
                'progress_status' => 'todo',
            ])
            ->assertStatus(404);

        // If a published guide is bookmarked and later reverted to draft, it disappears from other users' lists.
        $published = Guide::factory()->create([
            'title' => 'Formerly Published',
            'slug' => 'formerly-published',
            'user_id' => $author->id,
            'game_id' => $game->id,
            'status' => 'published',
        ]);

        $this->actingAs($otherUser, 'sanctum')
            ->postJson("/api/guides/{$published->id}/list-status", [
                'is_favorite' => true,
                'progress_status' => 'todo',
            ])
            ->assertOk();

        $published->update(['status' => 'draft']);

        $this->actingAs($otherUser, 'sanctum')
            ->getJson('/api/user/my-lists')
            ->assertOk()
            ->assertJsonCount(0, 'favorites')
            ->assertJsonCount(0, 'todo');
    }
}
