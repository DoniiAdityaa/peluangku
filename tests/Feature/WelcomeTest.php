<?php

namespace Tests\Feature;

use App\Models\Scholarship;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class WelcomeTest extends TestCase
{
    use RefreshDatabase;

    public function test_landing_page_shows_real_scholarship_numbers(): void
    {
        Scholarship::factory()->count(3)->create();
        Scholarship::factory()->closed()->create();

        $open = Scholarship::query()->open()->count();

        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('welcome')
                ->where('stats.open', $open)
                ->missing('providers'));
    }

    public function test_landing_page_still_renders_with_an_empty_catalogue(): void
    {
        // A fresh install has no scholarships until scholarships:sync runs, so
        // the landing page must not divide by zero or read a missing row.
        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('welcome')
                ->where('stats.open', 0)
                ->where('stats.closingSoon', 0)
                ->where('stats.nearestDays', null));
    }
}
