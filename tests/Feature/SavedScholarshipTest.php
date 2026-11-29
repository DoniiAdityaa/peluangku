<?php

namespace Tests\Feature;

use App\Models\Interest;
use App\Models\Scholarship;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SavedScholarshipTest extends TestCase
{
    use RefreshDatabase;

    private function matchingUser(): User
    {
        $user = User::factory()->create([
            'jenjang_tujuan' => ['S1'],
            'jenis_pendanaan' => 'Penuh',
            'ipk' => '3.60',
            'domisili' => 'Bandung, Jawa Barat',
        ]);
        $user->interests()->attach(Interest::query()->where('name', 'Teknologi Informasi')->value('id'));

        return $user;
    }

    public function test_guests_are_redirected_to_the_login_page(): void
    {
        $this->get(route('scholarships.saved'))->assertRedirect(route('login'));
    }

    public function test_the_page_lists_only_the_users_saved_scholarships(): void
    {
        $user = $this->matchingUser();
        $mine = Scholarship::factory()->create([
            'scholarship_name' => 'Punyaku',
            'levels' => ['S1'],
            'major' => 'Teknologi Informasi',
            'deadline' => today()->addDays(5),
        ]);
        $other = Scholarship::factory()->create(['scholarship_name' => 'Punya Orang']);

        $user->favoriteScholarships()->attach($mine->id);
        User::factory()->create()->favoriteScholarships()->attach($other->id);

        $this->actingAs($user)
            ->get(route('scholarships.saved'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('scholarships/saved')
                ->where('canMatch', true)
                ->has('scholarships', 1)
                ->where('scholarships.0.id', $mine->id)
                ->where('scholarships.0.name', 'Punyaku')
                ->where('scholarships.0.daysLeft', 5)
                ->where('scholarships.0.saved', true)
                ->where('scholarships.0.score', 100)
                ->where('stats.total', 1)
                ->where('stats.soon', 1)
                ->where('stats.closed', 0));
    }

    public function test_items_are_sorted_by_nearest_deadline_with_closed_ones_last(): void
    {
        $user = User::factory()->create();
        $late = Scholarship::factory()->create(['deadline' => today()->addDays(20)]);
        $closed = Scholarship::factory()->create(['deadline' => today()->subDays(2)]);
        $soon = Scholarship::factory()->create(['deadline' => today()->addDays(3)]);

        $user->favoriteScholarships()->attach([$late->id, $closed->id, $soon->id]);

        $this->actingAs($user)
            ->get(route('scholarships.saved'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('scholarships.0.id', $soon->id)
                ->where('scholarships.1.id', $late->id)
                ->where('scholarships.2.id', $closed->id)
                ->where('scholarships.2.daysLeft', -2)
                ->where('stats.closed', 1));
    }

    public function test_scores_are_omitted_when_the_profile_cannot_be_matched(): void
    {
        $user = User::factory()->create(['jenjang_tujuan' => null, 'ipk' => null]);
        $scholarship = Scholarship::factory()->create();
        $user->favoriteScholarships()->attach($scholarship->id);

        $this->actingAs($user)
            ->get(route('scholarships.saved'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('canMatch', false)
                ->has('scholarships', 1)
                ->where('scholarships.0.score', null));
    }

    public function test_an_empty_list_is_returned_without_errors(): void
    {
        $this->actingAs(User::factory()->create())
            ->get(route('scholarships.saved'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('scholarships/saved')
                ->has('scholarships', 0)
                ->where('stats.total', 0));
    }
}
