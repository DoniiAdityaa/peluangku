import { Head, Link, router } from '@inertiajs/react';
import {
    CalendarClock,
    CalendarDays,
    CalendarPlus,
    Check,
    ChevronLeft,
    ChevronRight,
    ExternalLink,
    Hourglass,
    Link2,
    RefreshCw,
    Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import {
    deadlineLabel,
    ProviderLogo,
    SaveButton,
} from '@/components/dashboard/scholarship-card';
import ChoiceChips from '@/components/form/choice-chips';
import IconBadge from '@/components/kit/icon-badge';
import type { Tone } from '@/components/kit/icon-badge';
import Mascot from '@/components/mascot';
import { cardClass, primaryButtonClass } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import { disable, enable, reset } from '@/routes/calendar/sync';

type CalendarEvent = {
    id: number;
    name: string;
    provider: string | null;
    image: string | null;
    levels: string[];
    funding: string | null;
    deadline: string;
    daysLeft: number;
    link: string;
    score: number | null;
    recommended: boolean;
    saved: boolean;
};

type Props = {
    canMatch: boolean;
    today: string;
    events: CalendarEvent[];
    sync: {
        enabled: boolean;
        feedUrl: string | null;
        googleUrl: string | null;
        isLocal: boolean;
    };
};

type Kind = 'saved' | 'recommended' | 'other';

const FILTERS = ['Semua', 'Tersimpan', 'Cocok untukmu'];
const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

/** Same entrance as the other pages; off for reduced motion. */
const rise =
    'motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500 motion-safe:fill-mode-both';
const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

const KIND_STYLE: Record<Kind, { dot: string; bar: string; label: string }> = {
    saved: {
        dot: 'bg-teal-400',
        bar: 'bg-teal-400/15 text-teal-ink border-teal-400/30',
        label: 'Tersimpan',
    },
    recommended: {
        dot: 'bg-primary',
        bar: 'bg-primary/15 text-primary border-primary/30',
        label: 'Cocok untukmu',
    },
    other: {
        dot: 'bg-muted-foreground/50',
        bar: 'bg-muted text-muted-foreground border-border/60',
        label: 'Beasiswa lain',
    },
};

const kindOf = (event: CalendarEvent): Kind =>
    event.saved ? 'saved' : event.recommended ? 'recommended' : 'other';

const pad = (value: number) => String(value).padStart(2, '0');
const keyOf = (date: Date) =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** "2026-12-04" → a local Date at midnight (no timezone shift). */
function parseDay(value: string): Date {
    const [year, month, day] = value.split('-').map(Number);

    return new Date(year, month - 1, day);
}

/** 6 weeks × 7 days, Monday first, covering the given month. */
function monthGrid(year: number, month: number): Date[] {
    const first = new Date(year, month, 1);
    const offset = (first.getDay() + 6) % 7;

    return Array.from(
        { length: 42 },
        (_, index) => new Date(year, month, 1 - offset + index),
    );
}

const monthLabel = (date: Date) =>
    date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });

const dayLabel = (value: string) =>
    parseDay(value).toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
    });

export default function Calendar({ canMatch, today, events, sync }: Props) {
    const todayDate = parseDay(today);
    const [cursor, setCursor] = useState(
        () => new Date(todayDate.getFullYear(), todayDate.getMonth(), 1),
    );
    const [selected, setSelected] = useState(today);
    const [filter, setFilter] = useState('Semua');
    const [direction, setDirection] = useState<'next' | 'prev'>('next');

    const visible = events.filter((event) =>
        filter === 'Tersimpan'
            ? event.saved
            : filter === 'Cocok untukmu'
              ? event.recommended
              : true,
    );

    const byDay = useMemo(() => {
        const map = new Map<string, CalendarEvent[]>();

        visible.forEach((event) => {
            map.set(event.deadline, [
                ...(map.get(event.deadline) ?? []),
                event,
            ]);
        });

        return map;
    }, [visible]);

    const days = monthGrid(cursor.getFullYear(), cursor.getMonth());
    const selectedEvents = byDay.get(selected) ?? [];
    const upcoming = visible
        .filter((event) => event.daysLeft >= 0 && event.deadline !== selected)
        .slice(0, 5);

    const inMonth = visible.filter((event) => {
        const date = parseDay(event.deadline);

        return (
            date.getFullYear() === cursor.getFullYear() &&
            date.getMonth() === cursor.getMonth()
        );
    });

    const stats = {
        month: inMonth.length,
        week: visible.filter(
            (event) => event.daysLeft >= 0 && event.daysLeft < 7,
        ).length,
        saved: events.filter((event) => event.saved && event.daysLeft >= 0)
            .length,
    };

    const moveMonth = (step: number) => {
        setDirection(step > 0 ? 'next' : 'prev');
        setCursor(
            (current) =>
                new Date(current.getFullYear(), current.getMonth() + step, 1),
        );
    };

    const goToday = () => {
        setDirection(
            cursor < new Date(todayDate.getFullYear(), todayDate.getMonth(), 1)
                ? 'next'
                : 'prev',
        );
        setCursor(new Date(todayDate.getFullYear(), todayDate.getMonth(), 1));
        setSelected(today);
    };

    const pick = (date: Date) => {
        const key = keyOf(date);

        if (date.getMonth() !== cursor.getMonth()) {
            moveMonth(date < cursor ? -1 : 1);
        }

        setSelected(key);
    };

    return (
        <>
            <Head title="Kalender" />

            <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-7 px-4 py-6 sm:px-6 md:px-10 md:py-9">
                <header className={cn('flex flex-col gap-2', rise)}>
                    <h1 className="text-2xl font-extrabold tracking-tight sm:text-[28px]">
                        Kalender
                    </h1>
                    <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
                        Semua deadline beasiswa dalam satu tampilan bulanan.
                        Klik tanggal untuk melihat beasiswa yang tutup hari itu.
                    </p>
                </header>

                <section
                    aria-label="Ringkasan kalender"
                    className="grid grid-cols-3 gap-2.5 sm:gap-4"
                >
                    <Stat
                        icon={CalendarDays}
                        tone="blue"
                        label={`Deadline ${cursor.toLocaleDateString('id-ID', { month: 'long' })}`}
                        value={stats.month}
                        note="Di bulan yang sedang dilihat"
                        style={delay(80)}
                    />
                    <Stat
                        icon={Hourglass}
                        tone="amber"
                        label="Tutup < 7 hari"
                        value={stats.week}
                        note={
                            stats.week > 0
                                ? 'Siapkan berkasnya'
                                : 'Aman minggu ini'
                        }
                        style={delay(140)}
                    />
                    <Stat
                        icon={CalendarClock}
                        tone="teal"
                        label="Tersimpan, masih buka"
                        value={stats.saved}
                        note="Dari daftar incaranmu"
                        style={delay(200)}
                    />
                </section>

                {events.length === 0 ? (
                    <div
                        className={cn(
                            cardClass,
                            'flex flex-col items-center gap-3 border-dashed px-6 py-12 text-center',
                            rise,
                        )}
                    >
                        <Mascot pose="kosong" className="-mt-4 -mb-2 size-36" />
                        <h2 className="mt-1 text-base font-bold">
                            Belum ada deadline untuk ditampilkan
                        </h2>
                        <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                            Begitu ada beasiswa yang dibuka, deadline-nya
                            langsung muncul di kalender ini.
                        </p>
                        <Link
                            href={dashboard()}
                            className={cn(
                                primaryButtonClass,
                                'mt-2 inline-flex items-center gap-2 bg-primary text-sm text-primary-foreground',
                            )}
                        >
                            <Sparkles className="size-4" aria-hidden="true" />
                            Ke Beranda
                        </Link>
                    </div>
                ) : (
                    <div
                        className={cn(
                            'grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]',
                            rise,
                        )}
                        style={delay(260)}
                    >
                        <section
                            aria-label="Kalender bulanan"
                            className={cn(cardClass, 'overflow-hidden')}
                        >
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-4 py-3.5 sm:px-5">
                                <div className="flex items-center gap-1">
                                    <IconButton
                                        label="Bulan sebelumnya"
                                        onClick={() => moveMonth(-1)}
                                    >
                                        <ChevronLeft className="size-4" />
                                    </IconButton>
                                    <h2
                                        className="min-w-36 text-center text-base font-bold capitalize sm:text-lg"
                                        aria-live="polite"
                                    >
                                        {monthLabel(cursor)}
                                    </h2>
                                    <IconButton
                                        label="Bulan berikutnya"
                                        onClick={() => moveMonth(1)}
                                    >
                                        <ChevronRight className="size-4" />
                                    </IconButton>
                                    <button
                                        type="button"
                                        onClick={goToday}
                                        className="ml-1 cursor-pointer rounded-full border border-border/70 px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-muted"
                                    >
                                        Hari ini
                                    </button>
                                </div>
                                <ChoiceChips
                                    label="Filter kalender"
                                    options={FILTERS}
                                    selected={[filter]}
                                    onToggle={setFilter}
                                />
                            </div>

                            <div className="px-2 pt-2 pb-3 sm:px-4">
                                <div className="grid grid-cols-7 pb-1 text-center text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                                    {WEEKDAYS.map((day) => (
                                        <span key={day} className="py-2">
                                            {day}
                                        </span>
                                    ))}
                                </div>

                                <div
                                    key={keyOf(cursor)}
                                    role="grid"
                                    aria-label={monthLabel(cursor)}
                                    className={cn(
                                        'grid grid-cols-7 gap-1 duration-300 motion-safe:animate-in motion-safe:fade-in',
                                        direction === 'next'
                                            ? 'motion-safe:slide-in-from-right-4'
                                            : 'motion-safe:slide-in-from-left-4',
                                    )}
                                >
                                    {days.map((date) => {
                                        const key = keyOf(date);
                                        const dayEvents = byDay.get(key) ?? [];
                                        const outside =
                                            date.getMonth() !==
                                            cursor.getMonth();
                                        const isToday = key === today;
                                        const isSelected = key === selected;
                                        const past = date < todayDate;

                                        return (
                                            <button
                                                key={key}
                                                type="button"
                                                role="gridcell"
                                                aria-selected={isSelected}
                                                aria-label={`${dayLabel(key)}, ${dayEvents.length > 0 ? `${dayEvents.length} deadline` : 'tidak ada deadline'}`}
                                                onClick={() => pick(date)}
                                                className={cn(
                                                    'group flex min-h-14 cursor-pointer flex-col items-stretch gap-1 rounded-xl border p-1.5 text-left transition-all sm:min-h-24 sm:p-2',
                                                    isSelected
                                                        ? 'border-primary bg-primary/10 shadow-sm'
                                                        : 'border-transparent hover:border-border hover:bg-muted/50',
                                                    outside && 'opacity-35',
                                                )}
                                            >
                                                <span
                                                    className={cn(
                                                        'flex size-6 items-center justify-center self-center rounded-full text-xs font-semibold tabular-nums sm:size-7 sm:self-start sm:text-[13px]',
                                                        isToday
                                                            ? 'bg-primary text-primary-foreground'
                                                            : past
                                                              ? 'text-muted-foreground'
                                                              : 'text-foreground',
                                                    )}
                                                >
                                                    {date.getDate()}
                                                </span>

                                                {dayEvents.length > 0 && (
                                                    <>
                                                        {/* Phones: dots */}
                                                        <span className="flex justify-center gap-0.5 sm:hidden">
                                                            {dayEvents
                                                                .slice(0, 3)
                                                                .map(
                                                                    (event) => (
                                                                        <span
                                                                            key={
                                                                                event.id
                                                                            }
                                                                            className={cn(
                                                                                'size-1.5 rounded-full',
                                                                                KIND_STYLE[
                                                                                    kindOf(
                                                                                        event,
                                                                                    )
                                                                                ]
                                                                                    .dot,
                                                                            )}
                                                                        />
                                                                    ),
                                                                )}
                                                        </span>
                                                        {/* Wider: name bars */}
                                                        <span className="hidden flex-col gap-1 sm:flex">
                                                            {dayEvents
                                                                .slice(0, 2)
                                                                .map(
                                                                    (event) => (
                                                                        <span
                                                                            key={
                                                                                event.id
                                                                            }
                                                                            className={cn(
                                                                                'truncate rounded-md border px-1.5 py-0.5 text-[10px] leading-tight font-semibold',
                                                                                KIND_STYLE[
                                                                                    kindOf(
                                                                                        event,
                                                                                    )
                                                                                ]
                                                                                    .bar,
                                                                                event.daysLeft <
                                                                                    0 &&
                                                                                    'line-through opacity-70',
                                                                            )}
                                                                        >
                                                                            {
                                                                                event.name
                                                                            }
                                                                        </span>
                                                                    ),
                                                                )}
                                                            {dayEvents.length >
                                                                2 && (
                                                                <span className="px-1 text-[10px] font-semibold text-muted-foreground">
                                                                    +
                                                                    {dayEvents.length -
                                                                        2}{' '}
                                                                    lagi
                                                                </span>
                                                            )}
                                                        </span>
                                                    </>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>

                                <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 px-1 text-xs text-muted-foreground">
                                    {(
                                        [
                                            'saved',
                                            'recommended',
                                            'other',
                                        ] as Kind[]
                                    )
                                        .filter(
                                            (kind) =>
                                                canMatch ||
                                                kind !== 'recommended',
                                        )
                                        .map((kind) => (
                                            <li
                                                key={kind}
                                                className="flex items-center gap-1.5"
                                            >
                                                <span
                                                    className={cn(
                                                        'size-2 rounded-full',
                                                        KIND_STYLE[kind].dot,
                                                    )}
                                                />
                                                {KIND_STYLE[kind].label}
                                            </li>
                                        ))}
                                </ul>
                            </div>
                        </section>

                        <aside className="flex flex-col gap-5 lg:sticky lg:top-6">
                            <SyncCard sync={sync} />
                            <section
                                aria-labelledby="hari-terpilih"
                                className={cn(
                                    cardClass,
                                    'flex flex-col gap-3 p-4 sm:p-5',
                                )}
                            >
                                <div>
                                    <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                        {selected === today
                                            ? 'Hari ini'
                                            : 'Tanggal dipilih'}
                                    </p>
                                    <h2
                                        id="hari-terpilih"
                                        className="mt-0.5 text-lg font-bold first-letter:uppercase"
                                    >
                                        {dayLabel(selected)}
                                    </h2>
                                </div>

                                <div
                                    key={`${selected}-${filter}`}
                                    className="flex flex-col gap-2.5 duration-300 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1"
                                >
                                    {selectedEvents.length === 0 ? (
                                        <div className="flex items-center gap-3 rounded-control bg-muted/40 p-3">
                                            <Mascot
                                                pose="kosong"
                                                className="-my-2 size-16 shrink-0"
                                            />
                                            <p className="text-sm text-muted-foreground">
                                                Tidak ada deadline di tanggal
                                                ini.
                                            </p>
                                        </div>
                                    ) : (
                                        selectedEvents.map((event) => (
                                            <EventCard
                                                key={event.id}
                                                event={event}
                                            />
                                        ))
                                    )}
                                </div>
                            </section>

                            <section
                                aria-labelledby="akan-datang"
                                className={cn(
                                    cardClass,
                                    'flex flex-col gap-3 p-4 sm:p-5',
                                )}
                            >
                                <h2
                                    id="akan-datang"
                                    className="text-base font-bold"
                                >
                                    Akan datang
                                </h2>
                                {upcoming.length === 0 ? (
                                    <p className="text-sm text-muted-foreground">
                                        Tidak ada deadline lain yang akan
                                        datang.
                                    </p>
                                ) : (
                                    <ol className="flex flex-col">
                                        {upcoming.map((event) => {
                                            const date = parseDay(
                                                event.deadline,
                                            );
                                            const label = deadlineLabel(
                                                event.daysLeft,
                                            );

                                            return (
                                                <li key={event.id}>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setCursor(
                                                                new Date(
                                                                    date.getFullYear(),
                                                                    date.getMonth(),
                                                                    1,
                                                                ),
                                                            );
                                                            setSelected(
                                                                event.deadline,
                                                            );
                                                        }}
                                                        className="flex w-full cursor-pointer items-center gap-3 rounded-control px-2 py-2.5 text-left transition-colors hover:bg-muted/50"
                                                    >
                                                        <span className="flex w-11 shrink-0 flex-col items-center rounded-lg border border-border/60 py-1">
                                                            <span className="text-[10px] font-semibold text-muted-foreground uppercase">
                                                                {date.toLocaleDateString(
                                                                    'id-ID',
                                                                    {
                                                                        month: 'short',
                                                                    },
                                                                )}
                                                            </span>
                                                            <span className="text-base leading-none font-extrabold tabular-nums">
                                                                {date.getDate()}
                                                            </span>
                                                        </span>
                                                        <span className="min-w-0 flex-1">
                                                            <span className="block truncate text-sm font-semibold">
                                                                {event.name}
                                                            </span>
                                                            <span
                                                                className={cn(
                                                                    'text-xs font-medium',
                                                                    label.className,
                                                                )}
                                                            >
                                                                {label.text}
                                                            </span>
                                                        </span>
                                                        <span
                                                            className={cn(
                                                                'size-2 shrink-0 rounded-full',
                                                                KIND_STYLE[
                                                                    kindOf(
                                                                        event,
                                                                    )
                                                                ].dot,
                                                            )}
                                                            aria-label={
                                                                KIND_STYLE[
                                                                    kindOf(
                                                                        event,
                                                                    )
                                                                ].label
                                                            }
                                                        />
                                                    </button>
                                                </li>
                                            );
                                        })}
                                    </ol>
                                )}
                            </section>
                        </aside>
                    </div>
                )}
            </div>
        </>
    );
}

function EventCard({ event }: { event: CalendarEvent }) {
    const label = deadlineLabel(event.daysLeft);
    const kind = kindOf(event);

    return (
        <article className="flex flex-col gap-3 rounded-control border border-border/60 bg-background/40 p-3">
            <div className="flex items-start gap-3">
                <ProviderLogo
                    provider={event.provider}
                    image={event.image}
                    size="sm"
                />
                <div className="min-w-0 flex-1">
                    <h3 className="line-clamp-2 text-sm leading-snug font-bold">
                        {event.name}
                    </h3>
                    {event.provider && (
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {event.provider}
                        </p>
                    )}
                </div>
                <SaveButton scholarship={event} variant="icon" />
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                <span
                    className={cn(
                        'rounded-full border px-2 py-0.5',
                        KIND_STYLE[kind].bar,
                    )}
                >
                    {KIND_STYLE[kind].label}
                </span>
                {event.score !== null && (
                    <span className="rounded-full bg-success/12 px-2 py-0.5 text-success">
                        {event.score}% cocok
                    </span>
                )}
                <span className={cn('ml-auto', label.className)}>
                    {label.text}
                </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
                <a
                    href={event.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control bg-primary text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                >
                    Situs resmi
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
                <a
                    href={googleEventUrl(event)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-control border border-border/70 text-xs font-semibold transition-colors hover:bg-muted"
                    aria-label={`Tambah deadline ${event.name} ke Google Calendar`}
                >
                    <CalendarPlus className="size-3.5" aria-hidden="true" />
                    Google Calendar
                </a>
            </div>
        </article>
    );
}

function IconButton({
    label,
    onClick,
    children,
}: {
    label: string;
    onClick: () => void;
    children: ReactNode;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={label}
            className="flex size-9 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
            {children}
        </button>
    );
}

function Stat({
    icon,
    tone,
    label,
    value,
    note,
    style,
}: {
    icon: typeof CalendarDays;
    tone: Tone;
    label: string;
    value: number;
    note: string;
    style?: CSSProperties;
}) {
    return (
        <div
            style={style}
            className={cn(
                cardClass,
                'relative flex flex-col gap-3 overflow-hidden p-3.5 sm:p-5',
                rise,
            )}
        >
            <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3">
                <IconBadge
                    icon={icon}
                    tone={tone}
                    className="size-9 sm:size-10"
                />
                <p className="text-xs leading-snug text-muted-foreground sm:text-[13px]">
                    {label}
                </p>
            </div>
            <div>
                <p className="text-2xl font-extrabold tabular-nums sm:text-[32px] sm:leading-none">
                    {value}
                </p>
                <p className="mt-1.5 hidden text-xs text-muted-foreground sm:block">
                    {note}
                </p>
            </div>
        </div>
    );
}

/**
 * Google Calendar "create event" link, prefilled as an all-day event on the
 * deadline. No login or API key needed; the user just presses Save.
 */
function googleEventUrl(event: CalendarEvent): string {
    const start = parseDay(event.deadline);
    const end = new Date(
        start.getFullYear(),
        start.getMonth(),
        start.getDate() + 1,
    );
    const compact = (date: Date) => keyOf(date).replaceAll('-', '');
    const details = [
        event.provider ? `Penyelenggara: ${event.provider}` : null,
        `Daftar di situs resmi: ${event.link}`,
        'Disimpan dari Peluangku.',
    ]
        .filter(Boolean)
        .join('\n');

    const params = new URLSearchParams({
        action: 'TEMPLATE',
        text: `Deadline: ${event.name}`,
        dates: `${compact(start)}/${compact(end)}`,
        details,
    });

    return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Subscribe every saved scholarship to Google Calendar (or any calendar app). */
function SyncCard({ sync }: { sync: Props['sync'] }) {
    const [copied, setCopied] = useState(false);
    const [busy, setBusy] = useState(false);

    const send = (action: 'enable' | 'reset' | 'disable') => {
        if (
            action === 'reset' &&
            !window.confirm(
                'Buat link baru? Link lama langsung berhenti berlaku, kalender yang memakainya perlu ditambahkan ulang.',
            )
        ) {
            return;
        }

        if (
            action === 'disable' &&
            !window.confirm(
                'Matikan sinkron? Kalender Peluangku di Google tidak akan ter-update lagi.',
            )
        ) {
            return;
        }

        const options = {
            preserveScroll: true,
            onStart: () => setBusy(true),
            onFinish: () => setBusy(false),
        };

        if (action === 'enable') router.post(enable().url, {}, options);
        if (action === 'reset') router.post(reset().url, {}, options);
        if (action === 'disable') router.delete(disable().url, options);
    };

    const copy = async () => {
        if (!sync.feedUrl) return;

        try {
            await navigator.clipboard.writeText(sync.feedUrl);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            window.prompt('Salin link kalender ini:', sync.feedUrl);
        }
    };

    return (
        <section
            aria-labelledby="sinkron-title"
            className={cn(
                cardClass,
                'relative flex flex-col gap-3 overflow-hidden p-4 sm:p-5',
            )}
        >
            <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm">
                    <GoogleCalendarIcon />
                </span>
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <h2 id="sinkron-title" className="text-base font-bold">
                            Google Calendar
                        </h2>
                        {sync.enabled && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-success/12 px-2 py-0.5 text-[11px] font-bold text-success">
                                <span className="size-1.5 rounded-full bg-success motion-safe:animate-pulse" />
                                Aktif
                            </span>
                        )}
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        {sync.enabled
                            ? 'Beasiswa tersimpan otomatis muncul di kalender "Peluangku" dan ikut ter-update.'
                            : 'Sinkronkan semua beasiswa tersimpan supaya deadline-nya muncul di Google Calendar-mu.'}
                    </p>
                </div>
            </div>

            {sync.enabled && sync.googleUrl ? (
                <div className="flex flex-col gap-2">
                    <a
                        href={sync.googleUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-control bg-primary text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                    >
                        Buka di Google Calendar
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                    <button
                        type="button"
                        onClick={copy}
                        className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-control border border-border/70 text-sm font-semibold transition-colors hover:bg-muted"
                    >
                        {copied ? (
                            <>
                                <Check
                                    className="size-4 text-success"
                                    aria-hidden="true"
                                />
                                Link tersalin
                            </>
                        ) : (
                            <>
                                <Link2 className="size-4" aria-hidden="true" />
                                Salin link (Apple / Outlook)
                            </>
                        )}
                    </button>
                    <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => send('reset')}
                            className="inline-flex cursor-pointer items-center gap-1 font-semibold text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
                        >
                            <RefreshCw
                                className="size-3.5"
                                aria-hidden="true"
                            />
                            Buat link baru
                        </button>
                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => send('disable')}
                            className="cursor-pointer font-semibold text-danger-ink transition-colors hover:opacity-80 disabled:opacity-50"
                        >
                            Matikan sinkron
                        </button>
                    </div>
                </div>
            ) : (
                <button
                    type="button"
                    disabled={busy}
                    onClick={() => send('enable')}
                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-control bg-primary text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
                >
                    <RefreshCw
                        className={cn('size-4', busy && 'animate-spin')}
                        aria-hidden="true"
                    />
                    Aktifkan sinkron
                </button>
            )}

            {sync.isLocal && (
                <p className="rounded-control bg-warning/10 px-3 py-2 text-[11px] leading-relaxed text-warning">
                    Sinkron otomatis baru jalan setelah Peluangku online. Google
                    tidak bisa membaca link dari localhost. Tombol Google
                    Calendar di tiap beasiswa tetap bisa dipakai.
                </p>
            )}
        </section>
    );
}

/** Small calendar mark in Google's colours (drawn here, not their logo file). */
function GoogleCalendarIcon() {
    return (
        <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
            <rect
                x="3"
                y="4"
                width="18"
                height="17"
                rx="3"
                fill="#ffffff"
                stroke="#dadce0"
            />
            <path d="M3 7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v2H3z" fill="#4285f4" />
            <rect x="7" y="2" width="2" height="4" rx="1" fill="#1a73e8" />
            <rect x="15" y="2" width="2" height="4" rx="1" fill="#1a73e8" />
            <rect x="6.5" y="12" width="3" height="3" rx="0.6" fill="#ea4335" />
            <rect
                x="10.5"
                y="12"
                width="3"
                height="3"
                rx="0.6"
                fill="#fbbc04"
            />
            <rect
                x="14.5"
                y="12"
                width="3"
                height="3"
                rx="0.6"
                fill="#34a853"
            />
            <rect x="6.5" y="16" width="3" height="3" rx="0.6" fill="#4285f4" />
        </svg>
    );
}
