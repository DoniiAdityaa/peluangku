<?php

namespace App\Support;

use App\Models\Scholarship;
use Illuminate\Support\Collection;

/**
 * Builds an iCalendar (.ics) feed of scholarship deadlines.
 *
 * Google Calendar, Apple Calendar and Outlook can subscribe to it, so a user's
 * saved scholarships show up as all-day events on the deadline date.
 */
final class CalendarFeed
{
    /**
     * @param  Collection<int, Scholarship>  $scholarships  scholarships with a deadline
     */
    public static function build(Collection $scholarships, string $host): string
    {
        $stamp = now('UTC')->format('Ymd\THis\Z');

        $lines = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//Peluangku//Kalender Beasiswa//ID',
            'CALSCALE:GREGORIAN',
            'METHOD:PUBLISH',
            'X-WR-CALNAME:Peluangku',
            'X-WR-CALDESC:'.self::escape('Deadline beasiswa yang kamu simpan di Peluangku'),
            'X-WR-TIMEZONE:Asia/Jakarta',
            'REFRESH-INTERVAL;VALUE=DURATION:PT6H',
            'X-PUBLISHED-TTL:PT6H',
        ];

        foreach ($scholarships as $scholarship) {
            $name = $scholarship->scholarship_name ?? 'Beasiswa';
            $details = array_filter([
                $scholarship->provider ? "Penyelenggara: {$scholarship->provider}" : null,
                $scholarship->link ? "Daftar di situs resmi: {$scholarship->link}" : null,
                'Disimpan dari Peluangku.',
            ]);

            $event = [
                'BEGIN:VEVENT',
                "UID:scholarship-{$scholarship->id}@{$host}",
                "DTSTAMP:{$stamp}",
                'DTSTART;VALUE=DATE:'.$scholarship->deadline->format('Ymd'),
                'DTEND;VALUE=DATE:'.$scholarship->deadline->copy()->addDay()->format('Ymd'),
                'SUMMARY:'.self::escape("Deadline: {$name}"),
                'DESCRIPTION:'.self::escape(implode("\n", $details)),
            ];

            if ($scholarship->link) {
                $event[] = 'URL:'.$scholarship->link;
            }

            $lines = [
                ...$lines,
                ...$event,
                'TRANSP:TRANSPARENT',
                'BEGIN:VALARM',
                'ACTION:DISPLAY',
                'DESCRIPTION:'.self::escape("Deadline {$name} 3 hari lagi"),
                'TRIGGER:-P3D',
                'END:VALARM',
                'END:VEVENT',
            ];
        }

        $lines[] = 'END:VCALENDAR';

        return implode("\r\n", array_map(self::fold(...), $lines))."\r\n";
    }

    /** Escape text values: backslash, comma, semicolon and newlines. */
    private static function escape(string $text): string
    {
        return str_replace(['\\', ';', ',', "\r\n", "\n"], ['\\\\', '\;', '\,', '\n', '\n'], $text);
    }

    /** Fold lines longer than 75 bytes without splitting a UTF-8 character. */
    private static function fold(string $line): string
    {
        if (strlen($line) <= 75) {
            return $line;
        }

        $parts = [];
        $current = '';

        foreach (mb_str_split($line) as $char) {
            $limit = $parts === [] ? 75 : 74;

            if (strlen($current) + strlen($char) > $limit) {
                $parts[] = $current;
                $current = '';
            }

            $current .= $char;
        }

        $parts[] = $current;

        return implode("\r\n ", $parts);
    }
}
