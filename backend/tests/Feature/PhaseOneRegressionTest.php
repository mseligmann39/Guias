<?php

namespace Tests\Feature;

use App\Models\Game;
use App\Models\Guide;
use App\Models\Rating;
use App\Models\ReporteGuia;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class PhaseOneRegressionTest extends TestCase
{
    use RefreshDatabase;

    public function test_profile_update_allows_name_and_icon_without_current_password(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user, 'sanctum')->putJson('/api/user/profile', [
            'name' => 'Updated Name',
            'email' => $user->email,
            'profileIcon' => '🧔',
        ]);

        $response->assertOk()
            ->assertJsonPath('user.name', 'Updated Name');
    }

    public function test_profile_update_requires_current_password_for_email_or_password_change(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/user/profile', [
                'name' => $user->name,
                'email' => 'new-email@example.com',
                'profileIcon' => '👤',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['current_password']);

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/user/profile', [
                'name' => $user->name,
                'email' => $user->email,
                'profileIcon' => '👤',
                'password' => 'newpassword123',
                'password_confirmation' => 'newpassword123',
                'current_password' => 'wrong-password',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['current_password']);

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/user/profile', [
                'name' => $user->name,
                'email' => $user->email,
                'profileIcon' => '👤',
                'password' => 'newpassword123',
                'password_confirmation' => 'newpassword123',
                'current_password' => 'password',
            ])
            ->assertOk();

        $this->assertTrue(Hash::check('newpassword123', $user->fresh()->password));
    }

    public function test_games_per_page_and_popular_guides_limit_are_capped(): void
    {
        Game::factory()->count(55)->create();

        $gamesResponse = $this->getJson('/api/games?per_page=999');
        $gamesResponse->assertOk();
        $this->assertLessThanOrEqual(50, count($gamesResponse->json('data')));

        $game = Game::first();
        $user = User::factory()->create();
        for ($i = 1; $i <= 25; $i++) {
            Guide::factory()->create([
                'title' => "Popular Guide {$i}",
                'slug' => "popular-guide-{$i}",
                'game_id' => $game->id,
                'user_id' => $user->id,
            ]);
        }

        $popularResponse = $this->getJson('/api/guides/popular?limit=999');
        $popularResponse->assertOk();
        $this->assertLessThanOrEqual(20, count($popularResponse->json()));
    }

    public function test_guides_index_includes_rating_average_and_count(): void
    {
        $game = Game::factory()->create();
        $author = User::factory()->create();
        $voter1 = User::factory()->create();
        $voter2 = User::factory()->create();

        $guide = Guide::factory()->create([
            'title' => 'Rated Guide',
            'slug' => 'rated-guide',
            'game_id' => $game->id,
            'user_id' => $author->id,
        ]);

        Rating::create(['user_id' => $voter1->id, 'guide_id' => $guide->id, 'rating' => 5]);
        Rating::create(['user_id' => $voter2->id, 'guide_id' => $guide->id, 'rating' => 3]);

        $response = $this->getJson("/api/guides?game_id={$game->id}&sort=newest");

        $response->assertOk()
            ->assertJsonPath('data.0.ratings_count', 2);

        $this->assertEquals(4.0, (float) $response->json('data.0.ratings_avg_rating'));
    }

    public function test_guide_report_associates_sanctum_user_when_authenticated_and_allows_anonymous(): void
    {
        $guide = Guide::factory()->create([
            'title' => 'Reported Guide',
            'slug' => 'reported-guide',
        ]);
        $reporter = User::factory()->create();
        $token = $reporter->createToken('test-device')->plainTextToken;

        $this->postJson("/api/guias/{$guide->id}/reporte", [
            'razon' => 'guia_falsa',
        ])->assertStatus(201)
            ->assertJsonPath('usuario_id', null);

        $this->withToken($token)
            ->postJson("/api/guias/{$guide->id}/reporte", [
                'razon' => 'juego_equivocado',
            ])
            ->assertStatus(201)
            ->assertJsonPath('usuario_id', $reporter->id);
    }

    public function test_admin_can_create_game_without_optional_nullable_fields(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);

        $response = $this->actingAs($admin, 'sanctum')->postJson('/api/admin/games', [
            'title' => 'Minimal Game Without Optional Fields',
            'description' => 'A valid description.',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('title', 'Minimal Game Without Optional Fields')
            ->assertJsonPath('cover_image_url', null)
            ->assertJsonPath('release_date', null);
    }

    public function test_admin_deleting_reported_guide_cascades_reports(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $guide = Guide::factory()->create([
            'title' => 'Guide To Cascade Delete',
            'slug' => 'guide-to-cascade-delete',
        ]);

        $report = ReporteGuia::create([
            'guide_id' => $guide->id,
            'usuario_id' => null,
            'razon' => 'contenido_inapropiado',
            'estado' => 'pendiente',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/admin/guides/{$guide->id}")
            ->assertStatus(204);

        $this->assertDatabaseMissing('guides', ['id' => $guide->id]);
        $this->assertDatabaseMissing('reportes_guias', ['id' => $report->id]);
    }
}
