<?php

namespace Tests\Feature;

use App\Models\Scholarship;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class CalendarTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_the_login_page(): void
    {
        $this->get(route('calendar'))->assertRedirect(route('login'));
    }

    public function test_users_who_have_not_onboarded_are_sent_to_onboarding(): void
    {
        $user = User::factory()->notOnboarded()->create();

        $this->actingAs($user)->get(route('calendar'))->assertRedirect(route('onboarding.index'));
    }

    public function test_calendar_shows_open_deadlines_and_saved_closed_ones(): void
    {
        $user = User::factory()->create();
        $open = Scholarship::factory()->create(['scholarship_name' => 'Masih buka', 'deadline' => today()->addDays(5)]);
        $savedClosed = Scholarship::factory()->create(['scholarship_name' => 'Sudah tutup, disimpan', 'deadline' => today()->subDays(3)]);
        Scholarship::factory()->create(['scholarship_name' => 'Sudah tutup, tidak disimpan', 'deadline' => today()->subDays(3)]);
        $user->favoriteScholarships()->attach($savedClosed->id);

        $this->actingAs($user)
            ->get(route('calendar'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('calendar')
                ->where('today', today()->toDateString())
                ->has('events', 2)
                ->where('events.0.name', 'Sudah tutup, disimpan')
                ->where('events.0.saved', true)
                ->where('events.0.daysLeft', -3)
                ->where('events.1.id', $open->id)
                ->where('events.1.saved', false)
                ->where('events.1.deadline', today()->addDays(5)->toDateString()));
    }
}
