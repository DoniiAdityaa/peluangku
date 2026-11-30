<?php

namespace App\Http\Controllers;

use App\Models\Scholarship;
use App\Services\Scholarships\ScholarshipMatcher;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * "Kalender": scholarship deadlines on a month grid.
 *
 * Shows every open scholarship plus the user's saved ones (even closed, so
 * they can look back). Each one says whether it is saved and, when the
 * profile allows matching, how well it fits.
 */
class CalendarController extends Controller
{
    public function __invoke(Request $request, ScholarshipMatcher $matcher): Response
    {
        $user = $request->user()->loadMissing('interests');
        $canMatch = $matcher->canMatch($user);
        $savedIds = $user->favoriteScholarships()->pluck('scholarships.id')->all();

        $scholarships = Scholarship::query()
            ->whereNotNull('deadline')
            ->where(fn ($query) => $query
                ->whereDate('deadline', '>=', today())
                ->orWhereIn('id', $savedIds))
            ->orderBy('deadline')
            ->get();

        $events = $scholarships->map(function (Scholarship $scholarship) use ($user, $matcher, $canMatch, $savedIds): array {
            $score = $canMatch ? $matcher->match($user, $scholarship)['score'] : null;

            return [
                'id' => $scholarship->id,
                'name' => $scholarship->scholarship_name ?? 'Beasiswa',
                'provider' => $scholarship->provider,
                'image' => $scholarship->image,
                'levels' => $scholarship->levels ?? [],
                'funding' => $scholarship->funding,
                'deadline' => $scholarship->deadline->toDateString(),
                'daysLeft' => $scholarship->daysLeft(),
                'link' => $scholarship->link,
                'score' => $score,
                'recommended' => $score !== null && $score >= ScholarshipMatcher::RECOMMEND_MIN,
                'saved' => in_array($scholarship->id, $savedIds, true),
            ];
        })->values();

        return Inertia::render('calendar', [
            'canMatch' => $canMatch,
            'today' => today()->toDateString(),
            'events' => $events,
            'sync' => $this->sync($request),
        ]);
    }

    /**
     * Subscription link state. Google needs the webcal:// form in its "cid"
     * parameter; a local address can't be fetched by Google, so we flag it.
     *
     * @return array{enabled: bool, feedUrl: string|null, googleUrl: string|null, isLocal: bool}
     */
    private function sync(Request $request): array
    {
        $token = $request->user()->calendar_token;
        $host = $request->getHost();
        $isLocal = in_array($host, ['localhost', '127.0.0.1', '::1'], true)
            || str_ends_with($host, '.test')
            || str_ends_with($host, '.local');

        if (! $token) {
            return ['enabled' => false, 'feedUrl' => null, 'googleUrl' => null, 'isLocal' => $isLocal];
        }

        $feedUrl = route('calendar.feed', ['token' => $token]);
        $webcal = preg_replace('#^https?://#', 'webcal://', $feedUrl);

        return [
            'enabled' => true,
            'feedUrl' => $feedUrl,
            'googleUrl' => 'https://calendar.google.com/calendar/r?cid='.rawurlencode($webcal),
            'isLocal' => $isLocal,
        ];
    }
}
