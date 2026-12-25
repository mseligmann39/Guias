<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Game;
use App\Models\Guide;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminAndReportsTest extends TestCase
{
    use RefreshDatabase;

    public function test_non_admin_is_forbidden_from_admin_endpoints(): void
    {
        $user = User::factory()->create(['is_admin' => false]);

        $this->actingAs($user, 'sanctum')->getJson('/api/admin/users')->assertStatus(403);
        $this->actingAs($user, 'sanctum')->getJson('/api/admin/guides')->assertStatus(403);
        $this->actingAs($user, 'sanctum')->getJson('/api/admin/reports')->assertStatus(403);
        $this->actingAs($user, 'sanctum')->postJson('/api/admin/games', [
            'title' => 'Blocked Game',
            'description' => 'Should fail',
        ])->assertStatus(403);
    }

    public function test_admin_cannot_delete_own_account_but_can_delete_other_users(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $target = User::factory()->create(['is_admin' => false]);

        $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/admin/users/{$admin->id}")
            ->assertStatus(403);

        $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/admin/users/{$target->id}")
            ->assertStatus(204);

        $this->assertDatabaseMissing('users', ['id' => $target->id]);
    }

    public function test_english_report_endpoints_and_validation_work_correctly(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $guide = Guide::factory()->create(['title' => 'Reportable Guide', 'slug' => 'reportable-guide']);

        $this->postJson("/api/guides/{$guide->id}/reports", [
            'razon' => 'otro',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['detalle_opcional']);

        $createRes = $this->postJson("/api/guides/{$guide->id}/reports", [
            'razon' => 'otro',
            'detalle_opcional' => 'Enlace caído en sección 2',
        ]);

        $createRes->assertStatus(201);
        $reportId = $createRes->json('id');

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/reports?estado=pendiente')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->actingAs($admin, 'sanctum')
            ->getJson("/api/admin/reports/{$reportId}")
            ->assertOk()
            ->assertJsonPath('id', $reportId)
            ->assertJsonMissingPath('guia.user.email');

        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/admin/reports/{$reportId}", ['estado' => 'revisado'])
            ->assertOk()
            ->assertJsonPath('estado', 'revisado');
    }

    public function test_games_index_filters_by_category_id(): void
    {
        $rpg = Category::factory()->create(['name' => 'RPG', 'slug' => 'rpg']);
        $action = Category::factory()->create(['name' => 'Action', 'slug' => 'action']);

        $rpgGame = Game::factory()->create(['title' => 'Baldur Gate 3', 'slug' => 'bg3']);
        $actionGame = Game::factory()->create(['title' => 'Doom Eternal', 'slug' => 'doom-eternal']);

        $rpgGame->categories()->attach($rpg->id);
        $actionGame->categories()->attach($action->id);

        $this->getJson("/api/games?category_id={$rpg->id}")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $rpgGame->id);
    }
}
