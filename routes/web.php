<?php

use App\Http\Controllers\Account\CertificateController;
use App\Http\Controllers\Account\ProfileDocumentsController;
use App\Http\Controllers\CalendarController;
use App\Http\Controllers\CalendarFeedController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FavoriteScholarshipController;
use App\Http\Controllers\Onboarding\OnboardingController;
use App\Http\Controllers\SavedScholarshipController;
use App\Http\Controllers\WelcomeController;
use Illuminate\Support\Facades\Route;

Route::get('/', WelcomeController::class)->name('home');

// Calendar apps fetch this without a session; the token in the link is the key.
Route::get('kalender/langganan/{token}.ics', [CalendarFeedController::class, 'show'])
    ->where('token', '[A-Za-z0-9]{40}')
    ->middleware('throttle:60,1')
    ->name('calendar.feed');

Route::middleware(['auth', 'verified', 'onboarded'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');
    Route::get('tersimpan', SavedScholarshipController::class)->name('scholarships.saved');
    Route::get('kalender', CalendarController::class)->name('calendar');
    Route::post('kalender/sinkron', [CalendarFeedController::class, 'enable'])->name('calendar.sync.enable');
    Route::post('kalender/sinkron/baru', [CalendarFeedController::class, 'reset'])->name('calendar.sync.reset');
    Route::delete('kalender/sinkron', [CalendarFeedController::class, 'disable'])->name('calendar.sync.disable');
    Route::get('onboarding/selesai', [OnboardingController::class, 'done'])->name('onboarding.done');

    Route::post('beasiswa/{scholarship}/simpan', [FavoriteScholarshipController::class, 'store'])->name('scholarships.save');
    Route::delete('beasiswa/{scholarship}/simpan', [FavoriteScholarshipController::class, 'destroy'])->name('scholarships.unsave');

    Route::get('profil', [ProfileDocumentsController::class, 'edit'])->name('account.profile');
    Route::post('profil', [ProfileDocumentsController::class, 'update'])->name('account.profile.update');
});

// Used while onboarding and on "Profil & Dokumen".
Route::middleware(['auth', 'verified'])
    ->get('profil/sertifikat/{certificate}', [CertificateController::class, 'show'])
    ->name('certificates.show');

// Skipped users may come back here to fill their profile in later.
Route::middleware(['auth', 'verified', 'not-onboarded'])
    ->prefix('onboarding')
    ->name('onboarding.')
    ->controller(OnboardingController::class)
    ->group(function () {
        Route::get('/', 'index')->name('index');
        Route::get('ai', 'ai')->name('ai');
        Route::post('ai', 'parseCv')->name('ai.parse');
        Route::get('profil', 'profile')->name('profile');
        Route::post('profil', 'store')->name('store');
        Route::post('lewati', 'skip')->name('skip');
    });

require __DIR__.'/settings.php';
