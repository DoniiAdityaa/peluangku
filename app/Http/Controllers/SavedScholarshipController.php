<?php

namespace App\Http\Controllers;

use App\Models\Scholarship;
use App\Services\Scholarships\ScholarshipMatcher;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * "Tersimpan": every scholarship the user bookmarked, newest deadline first.
 *
 * Scores are only attached when the profile has enough to match on; a saved
 * scholarship from before the profile was filled in still shows up, just
 * without a percentage.
 */
class SavedScholarshipController extends Controller
{
    public function __invoke(Request $request, ScholarshipMatcher $matcher): Response
    {
        $user = $request->user()->loadMissing('interests');
        $canMatch = $matcher->canMatch($user);

        $saved = $user->favoriteScholarships()
            // Open ones first (nearest deadline on top), then closed, then no deadline.
            ->orderByRaw(
                'case when deadline is null then 2 when deadline < ? then 1 else 0 end',
                [today()->toDateString()],
            )
            ->orderBy('deadline')
            ->get();

        $items = $saved->map(function (Scholarship $scholarship) use ($user, $matcher, $canMatch): array {
            $daysLeft = $scholarship->deadline ? $scholarship->daysLeft() : null;
            $match = $canMatch ? $matcher->match($user, $scholarship) : null;

            return [
                'id' => $scholarship->id,
                'name' => $scholarship->scholarship_name ?? 'Beasiswa',
                'provider' => $scholarship->provider,
                'levels' => $scholarship->levels ?? [],
                'location' => $scholarship->location,
                'funding' => $scholarship->funding,
                'deadline' => $scholarship->deadline?->toDateString(),
                'daysLeft' => $daysLeft,
                'link' => $scholarship->link,
                'description' => $scholarship->description,
                'image' => $scholarship->image,
                'score' => $match['score'] ?? null,
                'reasons' => $match['reasons'] ?? [],
                'saved' => true,
            ];
        })->values();

        return Inertia::render('scholarships/saved', [
            'canMatch' => $canMatch,
            'scholarships' => $items,
            'stats' => [
                'total' => $items->count(),
                'soon' => $items->filter(fn (array $item) => $item['daysLeft'] !== null
                    && $item['daysLeft'] >= 0
                    && $item['daysLeft'] < 7)->count(),
                'closed' => $items->filter(fn (array $item) => $item['daysLeft'] !== null
                    && $item['daysLeft'] < 0)->count(),
            ],
        ]);
    }
}
