<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Support\CalendarFeed;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Str;
use Inertia\Inertia;

/**
 * The user's private calendar subscription link: turn it on, replace it, turn
 * it off, and serve the .ics feed that calendar apps fetch.
 */
class CalendarFeedController extends Controller
{
    /**
     * Public .ics feed. The token in the link is the only key, so calendar
     * apps can fetch it without logging in.
     */
    public function show(string $token): Response
    {
        $user = User::query()->where('calendar_token', $token)->firstOrFail();

        $scholarships = $user->favoriteScholarships()
            ->whereNotNull('deadline')
            ->orderBy('deadline')
            ->get();

        return response(CalendarFeed::build($scholarships, request()->getHost()), 200, [
            'Content-Type' => 'text/calendar; charset=utf-8',
            'Content-Disposition' => 'inline; filename="peluangku.ics"',
            'Cache-Control' => 'private, max-age=0, must-revalidate',
        ]);
    }

    public function enable(Request $request): RedirectResponse
    {
        $user = $request->user();

        if (! $user->calendar_token) {
            $user->forceFill(['calendar_token' => self::newToken()])->save();
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Sinkron kalender aktif.']);

        return back();
    }

    public function reset(Request $request): RedirectResponse
    {
        $request->user()->forceFill(['calendar_token' => self::newToken()])->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Link baru dibuat. Link lama sudah tidak berlaku.']);

        return back();
    }

    public function disable(Request $request): RedirectResponse
    {
        $request->user()->forceFill(['calendar_token' => null])->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Sinkron kalender dimatikan.']);

        return back();
    }

    private static function newToken(): string
    {
        return Str::random(40);
    }
}
