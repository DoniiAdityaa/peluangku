import { Head, Link, usePage } from '@inertiajs/react';
import {
    Bookmark,
    CircleCheck,
    Hourglass,
    Search,
    Sparkles,
    UserRoundPen,
} from 'lucide-react';
import { useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import ScholarshipCard from '@/components/dashboard/scholarship-card';
import type { Scholarship } from '@/components/dashboard/scholarship-card';
import ChoiceChips from '@/components/form/choice-chips';
import IconBadge from '@/components/kit/icon-badge';
import type { Tone } from '@/components/kit/icon-badge';
import Mascot from '@/components/mascot';
import type { MascotPose } from '@/components/mascot';
import { cardClass, primaryButtonClass } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import { profile } from '@/routes/account';
import { index as onboardingIndex } from '@/routes/onboarding';

type SavedScholarship = Omit<Scholarship, 'deadline' | 'daysLeft'> & {
    deadline: string | null;
    daysLeft: number | null;
};

type Stats = {
    total: number;
    soon: number;
    closed: number;
};

type Props = {
    canMatch: boolean;
    scholarships: SavedScholarship[];
    stats: Stats;
};

/** Staggered entrance; skipped when the user prefers reduced motion. */
const rise =
    'motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500 motion-safe:fill-mode-both';
const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

const FILTERS = ['Semua', 'Segera tutup', 'Sudah tutup'];

export default function SavedScholarships({
    canMatch,
    scholarships,
    stats,
}: Props) {
    const [filter, setFilter] = useState('Semua');
    const [query, setQuery] = useState('');
    // Skipped users pick AI or manual first; others go straight to the form.
    const { profileCompletion } = usePage().props;
    const completeHref = profileCompletion?.skipped
        ? onboardingIndex()
        : profile();

    const needle = query.trim().toLowerCase();
    const filtered = scholarships
        .filter((item) => {
            if (filter === 'Segera tutup') {
                return (
                    item.daysLeft !== null &&
                    item.daysLeft >= 0 &&
                    item.daysLeft < 7
                );
            }

            if (filter === 'Sudah tutup') {
                return item.daysLeft !== null && item.daysLeft < 0;
            }

            return true;
        })
        .filter(
            (item) =>
                needle === '' ||
                item.name.toLowerCase().includes(needle) ||
                (item.provider ?? '').toLowerCase().includes(needle),
        );

    const heading = (item: SavedScholarship): Scholarship => ({
        ...item,
        deadline: item.deadline ?? '',
        daysLeft: item.daysLeft ?? 0,
    });

    return (
        <>
            <Head title="Tersimpan" />

            <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-7 px-4 py-6 sm:px-6 md:px-10 md:py-9">
                <header className={cn('flex flex-col gap-2', rise)}>
                    <h1 className="text-2xl font-extrabold tracking-tight sm:text-[28px]">
                        Tersimpan
                    </h1>
                    <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
                        Semua beasiswa yang kamu tandai, lengkap dengan sisa
                        waktu pendaftarannya.
                    </p>
                </header>

                <section
                    aria-label="Ringkasan tersimpan"
                    className="grid grid-cols-3 gap-2.5 sm:gap-4"
                >
                    <Stat
                        icon={Bookmark}
                        tone="blue"
                        label="Disimpan"
                        value={stats.total}
                        note="Semua beasiswa tersimpan"
                        style={delay(80)}
                    />
                    <Stat
                        icon={Hourglass}
                        tone="amber"
                        label="Tutup < 7 hari"
                        value={stats.soon}
                        note={
                            stats.soon > 0
                                ? 'Siapkan berkasnya'
                                : 'Aman minggu ini'
                        }
                        style={delay(140)}
                    />
                    <Stat
                        icon={CircleCheck}
                        tone="green"
                        label="Sudah tutup"
                        value={stats.closed}
                        note={
                            stats.closed > 0
                                ? 'Bisa dihapus dari daftar'
                                : 'Tidak ada yang terlewat'
                        }
                        style={delay(200)}
                    />
                </section>

                <section
                    aria-labelledby="daftar-title"
                    className={cn('@container flex flex-col gap-4', rise)}
                    style={delay(260)}
                >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2
                            id="daftar-title"
                            className="flex items-center gap-2 text-lg font-bold"
                        >
                            Daftar incaranmu
                            {filtered.length > 0 && (
                                <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground tabular-nums">
                                    {filtered.length}
                                </span>
                            )}
                        </h2>

                        {scholarships.length > 0 && (
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                <label className="relative block">
                                    <span className="sr-only">
                                        Cari di tersimpan
                                    </span>
                                    <Search
                                        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                                        aria-hidden="true"
                                    />
                                    <input
                                        type="search"
                                        value={query}
                                        onChange={(event) =>
                                            setQuery(event.target.value)
                                        }
                                        placeholder="Cari beasiswa"
                                        className="h-10 w-full rounded-control border border-border/70 bg-background/60 pr-4 pl-10 text-sm transition-colors outline-none placeholder:text-muted-foreground hover:border-border focus:border-primary focus:ring-4 focus:ring-primary/15 sm:w-56"
                                    />
                                </label>
                                <ChoiceChips
                                    label="Filter tersimpan"
                                    options={FILTERS}
                                    selected={[filter]}
                                    onToggle={setFilter}
                                />
                            </div>
                        )}
                    </div>

                    {scholarships.length === 0 ? (
                        <EmptyState
                            mascot="kosong"
                            title="Belum ada beasiswa tersimpan"
                            text="Tandai beasiswa dengan ikon bookmark di Beranda, nanti muncul di sini supaya deadline-nya gampang dipantau."
                            action={
                                <Link
                                    href={dashboard()}
                                    className={cn(
                                        primaryButtonClass,
                                        'inline-flex items-center gap-2 bg-primary text-sm text-primary-foreground',
                                    )}
                                >
                                    <Sparkles
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Jelajahi beasiswa
                                </Link>
                            }
                        />
                    ) : filtered.length === 0 ? (
                        <EmptyState
                            mascot={
                                needle !== ''
                                    ? 'tidak-ditemukan'
                                    : 'tidak-ditemukan'
                            }
                            title="Tidak ada yang cocok"
                            text={
                                needle !== ''
                                    ? `Tidak ada beasiswa tersimpan untuk "${query.trim()}".`
                                    : 'Belum ada yang masuk filter ini. Coba filter lain.'
                            }
                            action={
                                needle !== '' || filter !== 'Semua' ? (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setQuery('');
                                            setFilter('Semua');
                                        }}
                                        className="cursor-pointer text-sm font-semibold text-primary hover:text-primary/80"
                                    >
                                        Tampilkan semua
                                    </button>
                                ) : null
                            }
                        />
                    ) : (
                        <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2 @3xl:grid-cols-3">
                            {filtered.map((item, index) => (
                                <ScholarshipCard
                                    key={item.id}
                                    scholarship={heading(item)}
                                    className={cn(
                                        rise,
                                        item.daysLeft !== null &&
                                            item.daysLeft < 0 &&
                                            'opacity-70',
                                    )}
                                    style={delay(320 + index * 50)}
                                />
                            ))}
                        </div>
                    )}
                </section>

                {!canMatch && scholarships.length > 0 && (
                    <p
                        className={cn(
                            cardClass,
                            'flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between',
                            rise,
                        )}
                        style={delay(400)}
                    >
                        <span className="flex items-start gap-3 text-sm text-muted-foreground">
                            <IconBadge icon={UserRoundPen} tone="teal" />
                            <span>
                                Lengkapi profil supaya kami bisa menunjukkan
                                persentase kecocokan tiap beasiswa.
                            </span>
                        </span>
                        <Link
                            href={completeHref}
                            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary hover:text-primary/80"
                        >
                            Lengkapi profil
                        </Link>
                    </p>
                )}
            </div>
        </>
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
    icon: typeof Bookmark;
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

function EmptyState({
    mascot,
    title,
    text,
    action,
}: {
    mascot: MascotPose;
    title: string;
    text: string;
    action: ReactNode;
}) {
    return (
        <div
            className={cn(
                cardClass,
                'flex flex-col items-center gap-3 border-dashed px-6 py-12 text-center',
            )}
        >
            <Mascot pose={mascot} className="-mt-4 -mb-2 size-36" />
            <h3 className="mt-1 text-base font-bold">{title}</h3>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                {text}
            </p>
            {action && <div className="mt-2">{action}</div>}
        </div>
    );
}
