<?php

namespace Tests\Feature;

use App\Models\Scholarship;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class CalendarFeedTest extends TestCase
{
    use RefreshDatabase;

    public function test_sync_can_be_enabled_reset_and_disabled(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->post(route('calendar.sync.enable'))->assertRedirect();
        $first = $user->fresh()->calendar_token;
        $this->assertSame(40, strlen($first));

        // Enabling again keeps the same link.
        $this->actingAs($user)->post(route('calendar.sync.enable'));
        $this->assertSame($first, $user->fresh()->calendar_token);

        $this->actingAs($user)->post(route('calendar.sync.reset'));
        $this->assertNotSame($first, $user->fresh()->calendar_token);

        $this->actingAs($user)->delete(route('calendar.sync.disable'));
        $this->assertNull($user->fresh()->calendar_token);
    }

    public function test_calendar_page_shares_the_subscription_links(): void
    {
        $user = User::factory()->create(['calendar_token' => str_repeat('a', 40)]);

        $this->actingAs($user)
            ->get(route('calendar'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('sync.enabled', true)
                ->where('sync.feedUrl', route('calendar.feed', ['token' => str_repeat('a', 40)]))
                ->where('sync.googleUrl', fn (string $url) => str_starts_with($url, 'https://calendar.google.com/calendar/r?cid=webcal%3A%2F%2F')));
    }

    public function test_feed_lists_only_the_owners_saved_deadlines(): void
    {
        $user = User::factory()->create(['calendar_token' => str_repeat('b', 40)]);
        $saved = Scholarship::factory()->create([
            'scholarship_name' => 'Beasiswa Prestasi, Riset; dan Inovasi',
            'deadline' => '2026-12-14',
        ]);
        Scholarship::factory()->create(['scholarship_name' => 'Tidak disimpan', 'deadline' => '2026-12-20']);
        $user->favoriteScholarships()->attach($saved->id);

        $response = $this->get(route('calendar.feed', ['token' => str_repeat('b', 40)]));

        $response->assertOk()->assertHeader('Content-Type', 'text/calendar; charset=utf-8');

        $body = $response->getContent();
        $this->assertStringStartsWith("BEGIN:VCALENDAR\r\n", $body);
        $this->assertStringContainsString('X-WR-CALNAME:Peluangku', $body);
        $this->assertStringContainsString('DTSTART;VALUE=DATE:20261214', $body);
        $this->assertStringContainsString('DTEND;VALUE=DATE:20261215', $body);
        $this->assertStringContainsString('SUMMARY:Deadline: Beasiswa Prestasi\\, Riset\; dan Inovasi', $body);
        $this->assertStringNotContainsString('Tidak disimpan', $body);

        foreach (explode("\r\n", $body) as $line) {
            $this->assertLessThanOrEqual(75, strlen($line));
        }
    }

    public function test_unknown_or_disabled_links_are_not_found(): void
    {
        $this->get('/kalender/langganan/'.str_repeat('c', 40).'.ics')->assertNotFound();
    }
}
