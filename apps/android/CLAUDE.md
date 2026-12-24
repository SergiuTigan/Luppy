# apps/android — Kotlin / Jetpack Compose App Template

A **generic, reusable** native Android skeleton: an auth + navigation shell with no business
domain. Use it as the starting point for a new app — rename the package, point the base URLs at your
API, design the theme, then build features on top. Kotlin + Compose + Hilt + Retrofit, talking to a
REST backend (`/api/v1`) with JWT Bearer auth + refresh-token rotation.

## Stack

Kotlin 2.0 · Jetpack Compose (BOM 2024.06) · MVVM + **Hilt** DI · **Retrofit 2.11** + OkHttp 4.12 +
**Moshi** (codegen) · Navigation Compose · `androidx.security.crypto` (EncryptedSharedPreferences,
AES256-GCM) · Coroutines 1.8 · Timber · **Sentry + PostHog** (guarded). minSdk 26, targetSdk 34,
JDK 17. Versions pinned in `gradle/libs.versions.toml`.

## Layout

```
app/src/main/java/com/tigan/dobbypet/         # PLACEHOLDER package — rename for your app
├── AppApplication.kt       @HiltAndroidApp, Timber + Analytics init
├── MainActivity.kt         Single activity, Compose entry → AppNavHost
├── data/
│   ├── local/              TokenManager (EncryptedSharedPreferences token store)
│   ├── remote/
│   │   ├── api/            Retrofit interfaces: AuthApi, UserApi (example resource)
│   │   ├── dto/            Moshi DTOs: AuthDtos, UserDtos, PaginatedResponse<T>
│   │   └── interceptor/    AuthInterceptor — Bearer inject, 401→refresh→retry (thread-safe)
│   └── repository/         Thin repos over APIs: AuthRepository, UserRepository
├── domain/model/           User, Enums.kt (UserRole, AccountStatus), PermissionManager.kt
├── ui/
│   ├── auth/               LoginScreen + LoginViewModel (email/password)
│   ├── home/ profile/ settings/   Placeholder tab screens
│   ├── common/             LoadingOverlay, ErrorDialog
│   ├── theme/              Color, Theme, Type — generic Material 3 neutral (PLACEHOLDER)
│   └── navigation/         AppNavHost (auth gate + bottom-nav shell), BottomNavBar, Screen (routes)
├── observability/          Analytics (Sentry + PostHog wrapper, guarded/no-op when keys empty)
└── di/                     AppModule, NetworkModule (Retrofit/OkHttp/Moshi/Hilt providers)
```

## Architecture / how it talks to the API

- **Layering:** `ViewModel → Repository → Retrofit *Api` interface. Never call Retrofit from a
  ViewModel directly.
- Base URL is `BuildConfig.BASE_URL`, set per **product flavor** (`env` dimension) — see Flavors.
- `AuthInterceptor` injects the Bearer access token and, on `401`, synchronously refreshes via
  `POST /api/v1/auth/refresh` and retries the original request; on failure it clears tokens (forcing
  re-login). It skips `/auth/login` and `/auth/refresh`. The refresh is guarded by a lock so
  concurrent 401s trigger only one refresh. Tokens live in EncryptedSharedPreferences
  (`app_secure_prefs`, AES256-GCM) via `TokenManager`.
- **Auth contract** (matches the reference backend): `POST /auth/login` →
  `{ accessToken, refreshToken, user }`; access token in `Authorization: Bearer`; `GET /auth/me`
  restores the session on launch; `POST /auth/logout` revokes the refresh token.

## Flavors (environments)

`env` dimension → two installable apps (different applicationId + label), defined in
`app/build.gradle.kts`. **PLACEHOLDER values — point them at your real hosts/IDs:**

| Flavor | applicationId          | Label      | `BuildConfig.BASE_URL`         |
| ------ | ---------------------- | ---------- | ------------------------------ |
| `prod` | `com.tigan.dobbypet`      | `Dobby Pet`      | `https://api.example.com`      |
| `staging` | `com.tigan.dobbypet.test` | `Dobby Pet Test` | `https://api-test.example.com` |

`debug` builds additionally suffix `.debug`, so prod-debug + test-debug install side by side. Build a
specific variant: `./gradlew assembleProdDebug` / `assembleStagingDebug`.

## How to add a feature

1. **DTOs** — add Moshi `@JsonClass(generateAdapter = true)` data classes under `data/remote/dto`.
2. **API** — add a `*Api` Retrofit interface under `data/remote/api` (suspend functions).
3. **DI** — add a `provide*Api(retrofit): *Api = retrofit.create(...)` in `di/NetworkModule.kt`.
4. **Repository** — add a `@Singleton @Inject`-constructed repo under `data/repository` that wraps the
   API and maps DTO → domain model where useful.
5. **Domain** — mirror any backend enum into `domain/model/Enums.kt`; add domain models under
   `domain/model`. Keep enum string names matching the backend exactly.
6. **UI** — add a `ui/<feature>/` package with a `@HiltViewModel` ViewModel (StateFlow `UiState`) and
   Compose screens. Reuse `ui/common` and `ui/theme`.
7. **Navigation** — add a route to `ui/navigation/Screen.kt`, wire a `composable(...)` in
   `AppNavHost`, and (if it's a tab) add it to `bottomNavItems(role)` in `BottomNavBar.kt`.

## Hilt DI conventions

- `AppApplication` is `@HiltAndroidApp`; `MainActivity` is `@AndroidEntryPoint`.
- All modules `@InstallIn(SingletonComponent::class)`. `NetworkModule` provides Moshi / OkHttp /
  Retrofit / each `*Api`; `AppModule` provides non-network singletons (e.g. `TokenManager`).
- Repositories and interceptors are `@Singleton` + `@Inject constructor` — no explicit `@Provides`
  needed. ViewModels are `@HiltViewModel` and obtained with `hiltViewModel()`.

## Observability (Sentry + PostHog)

Errors/crash/perf via **Sentry** (manual init — no Gradle plugin, so builds stay offline-safe) and
product analytics via **PostHog**. Both are wrapped by `observability/Analytics.kt` (a plain object)
and initialised once in `AppApplication.onCreate` via `Analytics.init(this)`.

- **Keys are never hardcoded.** They come from gradle properties read from the **git-ignored
  `local.properties`** (real keys), wired into `BuildConfig` by `app/build.gradle.kts`. Copy
  `local.properties.example` → `local.properties` and fill in. **Missing/empty key ⇒ that provider is
  disabled** (its init is a no-op); the app builds and runs fine with no keys.

  | Property       | BuildConfig field          | Default (if blank)         | Empty ⇒          |
  | -------------- | -------------------------- | -------------------------- | ---------------- |
  | `SENTRY_DSN`   | `BuildConfig.SENTRY_DSN`   | `""`                       | Sentry disabled  |
  | `POSTHOG_KEY`  | `BuildConfig.POSTHOG_KEY`  | `""`                       | PostHog disabled |
  | `POSTHOG_HOST` | `BuildConfig.POSTHOG_HOST` | `https://eu.i.posthog.com` | (EU host)        |

- **Identity:** `LoginViewModel` calls `Analytics.identify(user)` on login + session restore, and
  `Analytics.reset()` on logout. **Screen tracking:** `AppNavHost` emits a PostHog `$screen` event on
  route change (`Analytics.screen(route)`). Ad-hoc events: `Analytics.capture(...)`. All no-ops when
  disabled. Sentry perf `tracesSampleRate` 0.1.

## Theme

`ui/theme` is a **PLACEHOLDER** neutral Material 3 palette/type scale, marked "replace via design".
`AppTheme` defaults to `dynamicColor = true` (system palette on Android 12+); set it false once you
ship a brand palette. The launcher icon (`res/drawable/ic_launcher_foreground.xml` + background color)
is also a placeholder.

## Build

```bash
cd apps/android
gradle wrapper                 # ONE-TIME: generate the Gradle wrapper (needs a local Gradle 8.6)
./gradlew assembleProdDebug    # prod debug APK
./gradlew assembleStagingDebug # staging debug APK
./gradlew installProdDebug     # install on device/emulator
./gradlew assembleProdRelease  # minified release
```

Requires **JDK 17** and the Android SDK (set `sdk.dir` in `local.properties` for CLI builds). Not part
of the pnpm/turbo graph — build with Gradle / Android Studio.

## First-run TODO (when starting a real app from this template)

1. `cd apps/android && gradle wrapper` to generate `gradlew` + `gradle/wrapper/gradle-wrapper.jar`
   (not committed by the template).
2. Copy `local.properties.example` → `local.properties`; set `sdk.dir` and (optionally) the Sentry /
   PostHog keys.
3. Rename the package `com.tigan.dobbypet` (namespace + `applicationId` in `app/build.gradle.kts`, the
   `java/com/tigan/dobbypet` source folders, the proguard `-keep` rules, and `rootProject.name` in
   `settings.gradle.kts`).
4. Set real `BASE_URL`s and app labels per flavor; replace the placeholder theme + launcher icon.
