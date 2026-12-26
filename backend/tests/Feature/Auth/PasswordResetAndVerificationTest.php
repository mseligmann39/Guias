<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class PasswordResetAndVerificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_forgot_password_sends_reset_link_and_prevents_email_enumeration(): void
    {
        Notification::fake();

        $user = User::factory()->create(['email' => 'player@example.com']);

        // Non-existent email returns 200 without leaking existence
        $this->postJson('/api/forgot-password', [
            'email' => 'unknown@example.com',
        ])->assertOk();

        Notification::assertNothingSent();

        $this->postJson('/api/forgot-password', [
            'email' => 'player@example.com',
        ])->assertOk();

        Notification::assertSentTo($user, ResetPassword::class, function (ResetPassword $notification) use ($user) {
            $mail = $notification->toMail($user);

            return str_contains($mail->actionUrl, '/reset-password?token=')
                && str_contains($mail->actionUrl, urlencode($user->email));
        });
    }

    public function test_reset_password_updates_credentials_and_revokes_existing_sanctum_tokens(): void
    {
        Notification::fake();

        $user = User::factory()->create([
            'email' => 'resetme@example.com',
            'password' => Hash::make('old-password-123'),
        ]);

        $oldToken = $user->createToken('old-device')->plainTextToken;
        $this->assertCount(1, $user->tokens);

        $this->postJson('/api/forgot-password', ['email' => $user->email])->assertOk();

        $capturedToken = null;
        Notification::assertSentTo($user, ResetPassword::class, function (ResetPassword $notification) use (&$capturedToken) {
            $capturedToken = $notification->token;

            return true;
        });

        $this->assertNotNull($capturedToken);

        // Invalid token fails with 422
        $this->postJson('/api/reset-password', [
            'token' => 'invalid-token',
            'email' => $user->email,
            'password' => 'new-password-456',
            'password_confirmation' => 'new-password-456',
        ])->assertStatus(422);

        // Valid token resets password and revokes prior Sanctum tokens
        $this->postJson('/api/reset-password', [
            'token' => $capturedToken,
            'email' => $user->email,
            'password' => 'new-password-456',
            'password_confirmation' => 'new-password-456',
        ])->assertOk();

        $this->assertTrue(Hash::check('new-password-456', $user->fresh()->password));
        $this->assertCount(0, $user->fresh()->tokens);

        $this->app['auth']->forgetGuards();
        $this->withToken($oldToken)->getJson('/api/me')->assertStatus(401);
    }

    public function test_email_verification_notification_and_signed_verification_url_work(): void
    {
        Notification::fake();

        $user = User::factory()->unverified()->create([
            'email' => 'verifyme@example.com',
        ]);

        $this->assertNull($user->email_verified_at);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/email/verification-notification')
            ->assertOk();

        Notification::assertSentTo($user, VerifyEmail::class);

        // Tampered / unsigned URL is rejected
        $hash = sha1($user->getEmailForVerification());
        $this->getJson("/api/email/verify/{$user->id}/{$hash}")
            ->assertStatus(403);

        // Valid signed URL marks email as verified
        $signedUrl = URL::temporarySignedRoute(
            'api.verification.verify',
            now()->addMinutes(30),
            ['id' => $user->id, 'hash' => $hash]
        );

        $this->getJson($signedUrl)
            ->assertOk()
            ->assertJsonPath('verified', true);

        $this->assertNotNull($user->fresh()->email_verified_at);
    }
}
