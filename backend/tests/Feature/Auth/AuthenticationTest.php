<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_users_can_authenticate_with_bearer_token(): void
    {
        $user = User::factory()->create();

        $response = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $response->assertOk()
            ->assertJsonStructure(['user' => ['id', 'name', 'email'], 'token']);

        $token = $response->json('token');

        $this->withToken($token)
            ->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('id', $user->id);
    }

    public function test_users_can_not_authenticate_with_invalid_password(): void
    {
        $user = User::factory()->create();

        $response = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'wrong-password',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['email']);

        $this->assertCount(0, $user->fresh()->tokens);
    }

    public function test_logout_revokes_only_current_device_token(): void
    {
        $user = User::factory()->create();

        $firstToken = $user->createToken('device-1')->plainTextToken;
        $secondToken = $user->createToken('device-2')->plainTextToken;

        $this->assertCount(2, $user->tokens);

        $this->withToken($firstToken)
            ->postJson('/api/logout')
            ->assertOk();

        $this->assertCount(1, $user->fresh()->tokens);

        $this->app['auth']->forgetGuards();
        $this->withToken($firstToken)
            ->getJson('/api/me')
            ->assertStatus(401);

        $this->app['auth']->forgetGuards();
        $this->withToken($secondToken)
            ->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('id', $user->id);
    }

    public function test_unauthenticated_non_json_api_request_returns_401_instead_of_login_redirect_500(): void
    {
        $this->get('/api/me')->assertStatus(401);
    }
}
