<?php

namespace Database\Factories;

use App\Models\Game;
use App\Models\Guide;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

class GuideFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $title = 'Guía de '.$this->faker->unique()->words(4, true);

        return [
            'title' => $title,
            'slug' => fn (array $attributes) => Str::slug((string) $attributes['title']),
            'user_id' => User::factory(),
            'game_id' => Game::factory(),
        ];
    }

    /**
     * Configure default sample sections after creating a guide.
     *
     * @return $this
     */
    public function configure()
    {
        return $this->afterCreating(function (Guide $guide) {
            $guide->sections()->create([
                'order' => 0,
                'type' => 'text',
                'content' => $this->faker->paragraphs(3, true),
                'image_path' => null,
            ]);

            $guide->sections()->create([
                'order' => 1,
                'type' => 'image',
                'content' => null,
                'image_path' => 'guides_images/placeholder.jpg',
            ]);

            $guide->sections()->create([
                'order' => 2,
                'type' => 'text',
                'content' => $this->faker->paragraphs(2, true),
                'image_path' => null,
            ]);
        });
    }
}
