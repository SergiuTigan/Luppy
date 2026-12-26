# CLAUDE.md — `apps/web`

Generic Next.js 16 App Router skeleton: an auth flow + an authenticated
dashboard shell, with NO business domain. Treat it as a template — copy it,
rename, then build your pages on top of the patterns documented here.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS v4 ·
`@base-ui/react` primitives · `next-themes` · `sonner` · `lucide-react` ·
`recharts` · Sentry + PostHog (opt-in) · `@dobby-pet/shared-types` (workspace).

## Directory map

```
apps/web/
├── instrumentation.ts            # Sentry server/edge init (no-op without DSN)
├── instrumentation-client.ts     # Sentry browser init (no-op without DSN)
├── next.config.ts                # Sentry wrapper + transpilePackages
├── eslint.config.mjs             # flat config, extends `next`
├── src/
│   ├── app/
│   │   ├── layout.tsx            # root: Theme + PostHog + Auth + Tooltip providers
│   │   ├── globals.css           # Tailwind v4 + PLACEHOLDER neutral design tokens
│   │   ├── not-found.tsx         # 404
│   │   ├── global-error.tsx      # root error boundary (reports to Sentry)
│   │   ├── login/                # public: email/password sign-in
│   │   ├── register/             # public: create an account, lands in an empty household
│   │   ├── forgot-password/      # public: request reset link
│   │   ├── reset-password/       # public: set new password (token from #token=, then removed from the URL)
│   │   ├── accept-invite/        # public: create account from invite (?token=)
│   │   └── (dashboard)/          # PROTECTED route group (auth gate in layout)
│   │       ├── layout.tsx        # redirects unauthenticated → /login; sidebar shell
│   │       ├── loading.tsx       # route-level streaming skeleton
│   │       ├── error.tsx         # group error boundary
│   │       ├── page.tsx          # placeholder dashboard (NO real data)
│   │       ├── users/page.tsx    # placeholder list page
│   │       └── settings/page.tsx # placeholder settings (theme toggle)
│   ├── components/
│   │   ├── ui/                   # base-ui/shadcn primitives (button, card, input…)
│   │   ├── forms/                # owner add/edit dialogs (RecordFormDialog + form-fields)
│   │   ├── app-sidebar.tsx       # generic nav: Dashboard / Users / Settings
│   │   ├── page-header.tsx       # title + description + actions (Server Component)
│   │   ├── theme-provider.tsx    # wraps next-themes
│   │   ├── theme-toggle.tsx      # light/dark/system switch
│   │   └── posthog-provider.tsx  # captures $pageview on navigation
│   ├── contexts/
│   │   └── auth-context.tsx      # AuthProvider + useAuth() + usePermissions()
│   ├── hooks/use-mobile.ts
│   └── lib/
│       ├── api.ts                # THE http client — see below
│       ├── types.ts              # generic DTO mirrors (User, Role, Paginated<T>…)
│       ├── constants.ts          # enum → label/color maps
│       ├── config.ts             # APP_NAME and other brand placeholders
│       ├── utils.ts              # cn() (clsx + tailwind-merge)
│       ├── sentry.shared.ts
│       └── posthog.ts
```

## The integration point: `src/lib/api.ts`

Every network call goes through one module so auth, refresh, and error handling
live in exactly one place.

- Base URL from `NEXT_PUBLIC_API_URL` (defaults to `http://localhost:3000`).
- Bearer token read from `localStorage` and attached to each request.
- **Single-flight refresh on 401**: the first failing request refreshes the
  token; concurrent 401s share that one in-flight promise (the server rotates
  refresh tokens, so parallel refreshes would revoke each other and force a
  logout). After a successful refresh the original request is replayed once.
- **Typed errors**: failures throw `ApiError { status, code, message }`.
- **Public-page guard**: when refresh fails, the client clears tokens but does
  NOT redirect away from `/login`, `/register`, `/forgot-password`, `/reset-password`, or
  `/accept-invite` (a locked user opening a reset link shouldn't be bounced).

### Adding a new resource

1. Add its types to `src/lib/types.ts`.
2. Add a module to `src/lib/api.ts` shaped like `users`:

```ts
export const widgets = {
  list: (q: WidgetQuery = {}) => request<Paginated<Widget>>(`/api/v1/widgets${buildQuery(q)}`),
  get: (id: string) => request<Widget>(`/api/v1/widgets/${id}`),
  create: (data: CreateWidget) =>
    request<Widget>('/api/v1/widgets', { method: 'POST', body: JSON.stringify(data) }, 201),
};
```

Never call `fetch` directly from a component — go through `api.ts`.

## Auth & permissions (`src/contexts/auth-context.tsx`)

- `AuthProvider` loads the session on mount (if an `accessToken` exists),
  stores tokens in `localStorage`, and identifies/resets the PostHog user.
- `useAuth()` → `{ user, isLoading, isAuthenticated, login, register, logout, refresh }`.
- `usePermissions()` → `can(action, subject)` — a **placeholder** CASL-style map
  for UI gating only. Real authorization is enforced by the backend. Replace
  `roleRules` (example slugs `admin` / `member`) with your roles, or fetch rules
  from the server. The sidebar uses `can('read', subject)` to show/hide nav.

The `(dashboard)` group is auth-gated in its `layout.tsx`: while `isLoading` it
shows a skeleton; once resolved, unauthenticated users are pushed to `/login`.
Because tokens live in `localStorage` (client-only), the gate runs on the
client. If you switch to cookie-based sessions, move the gate to `middleware.ts`
and you can then fetch protected data in Server Components.

## How to add a page

1. Create `src/app/(dashboard)/<route>/page.tsx`.
2. Default to a **Server Component**. Add `'use client'` ONLY if the file uses
   hooks, event handlers, browser APIs, or context.
3. Export `metadata` (or `generateMetadata`) for SEO. The root layout sets the
   title template `"%s · App Name"`, so a page just needs its own `title`.
4. Add a `loading.tsx` / `<Suspense>` fallback for async data and rely on the
   group's `error.tsx` (or add a closer one).
5. Add a nav entry in `src/components/app-sidebar.tsx` (`navItems`), choosing a
   `subject` for permission gating (`'all'` = always visible).
6. Fetch data through `src/lib/api.ts` — never `fetch` directly.

## Conventions

- **Server Components by default.** Push `'use client'` to the leaf that needs
  interactivity. Layouts/pages stay server unless they truly need client APIs
  (the dashboard layout is a client component only because the auth gate reads
  `localStorage`).
- **No `any`.** Strict TypeScript throughout.
- **Styling:** Tailwind utilities + the `cn()` helper. Use semantic tokens
  (`bg-primary`, `text-muted-foreground`, …), never hardcoded hex. Always include
  `dark:` variants and responsive prefixes.
- **Design tokens are PLACEHOLDERS.** `globals.css` ships a neutral grayscale
  palette. Restyle by changing the CSS variable VALUES in `:root` / `.dark`
  (keep the names) — do not edit the `@theme inline` mapping block.
- **UI primitives** live in `components/ui` (base-ui + shadcn style). Add more
  with the shadcn CLI (`components.json` is configured) or by hand.
- **Data-entry dialogs** live in `components/forms`: wrap `RecordFormDialog`, use the
  fields from `form-fields.tsx`, and validate with `lib/form-values.ts` (mirrors the
  API DTOs). Offer editing only for `provenance === 'OWNER'` on ACTIVE animals.
- **Observability is opt-in.** Sentry and PostHog are complete no-ops when their
  env vars are empty, so the app builds/runs identically offline.

## Build gate

Before committing, the app must pass:

```bash
pnpm --filter web lint
pnpm --filter web build
```

(Both run via `turbo` from the repo root: `pnpm lint`, `pnpm build`.)

## Notes / intentional omissions

- No `middleware.ts` — auth is client-side (localStorage). Add one if you move
  to cookie sessions or need edge redirects/i18n.
- No `sitemap.ts` — content is auth-gated; add one if you build public pages.
- `users/` and `settings/` are placeholder pages so the sidebar nav resolves;
  replace their bodies with real, API-backed UI.
