package com.tigan.dobbypet

import android.app.Application
import com.tigan.dobbypet.observability.Analytics
import dagger.hilt.android.HiltAndroidApp
import timber.log.Timber

@HiltAndroidApp
class AppApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        if (BuildConfig.DEBUG) {
            Timber.plant(Timber.DebugTree())
        }
        // Errors/crash/perf (Sentry) + product analytics (PostHog).
        // Guarded internally: empty keys => the respective SDK init is skipped (no-op).
        Analytics.init(this)
    }
}
