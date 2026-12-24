# web

Generic Next.js 16 (App Router) web app skeleton for the monorepo. Auth +
dashboard shell only — no business domain. Use it as the starting point for a
new app, then add your pages and restyle the design tokens.

## Stack

- Next.js 16 (App Router) · React 19 · TypeScript (strict)
- Tailwind CSS v4 + `@base-ui/react` (shadcn-style primitives)
- `next-themes` (dark mode) · `sonner` (toasts) · `lucide-react` (icons)
- Sentry + PostHog (both fully opt-in / no-op when unconfigured)
- `@dobby-pet/shared-types` (workspace package — shared enums + error codes)

## Getting started

```bash
pnpm install                 # from the monorepo root
cp apps/web/.env.example apps/web/.env   # then fill NEXT_PUBLIC_API_URL
pnpm --filter web dev
```

## Scripts

- `dev` — start the dev server
- `build` — production build
- `start` — serve the production build
- `lint` — ESLint (flat config, extends `next`)

See `CLAUDE.md` for architecture, conventions, and how to add a page.
