# Dobby Pet

A generic, production-shaped **Turborepo monorepo** template for full-stack apps:
NestJS + Prisma + PostgreSQL API, a Next.js web app, and SwiftUI (iOS) + Jetpack
Compose (Android) clients — with own JWT auth (no Firebase), Docker deploy, and
isolated prod/test environments.

This is a **skeleton/stack template** — no business domain, no mock data, no
finished design. Clone it, rename the scope, add your domain models, and design
the UI separately.

## Stack

| Layer    | Tech                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------- |
| Monorepo | pnpm 9.15.4 + Turborepo                                                                                 |
| API      | NestJS 10 · Prisma 6 · PostgreSQL 16 · Redis 7 · JWT RS256 · argon2 · CASL · Socket.IO · Swagger · Pino |
| Web      | Next.js 16 (App Router) · React 19 · TypeScript · Tailwind 4                                            |
| iOS      | SwiftUI (iOS 17+) · @Observable · async/await · XcodeGen                                                |
| Android  | Kotlin 2.0 · Jetpack Compose · Hilt · Retrofit/Moshi                                                    |
| Shared   | `@dobby-pet/shared-types` (enums + error codes) · `@dobby-pet/tsconfig` · `@dobby-pet/eslint-config`    |
| Observ.  | Sentry + PostHog everywhere (optional, no-op when keys empty)                                           |
| Deploy   | Docker multi-stage · Compose, from the Mac to one server                                                |

## Layout

```
apps/
  api/        NestJS + Prisma + Postgres (source of truth)
  web/        Next.js admin/web app
  ios/        SwiftUI native app (XcodeGen)
  android/    Kotlin + Compose native app
packages/
  shared-types/   enums + error codes (mirrored by hand into each client)
  tsconfig/       strict TS base + nestjs variant
  eslint-config/  TS + Prettier rules
docker/       Dockerfile + prod/test compose + deploy scripts
docs/         ARCHITECTURE, ENVIRONMENTS, IMPLEMENTATION_GUIDE
```

## Quick start

```bash
pnpm install
cp .env.example apps/api/.env
# generate RS256 keys for the API
mkdir -p apps/api/keys
openssl genrsa -out apps/api/keys/jwt-private.pem 2048
openssl rsa -in apps/api/keys/jwt-private.pem -pubout -out apps/api/keys/jwt-public.pem
# bring up postgres/redis (docker) then:
pnpm --filter @dobby-pet/api prisma:migrate
pnpm dev
```

## Using as a template for a new app

1. Find/replace the scope `@app` → `@<yourapp>` and rename the docker project
   names (`dobby-pet-prod`/`dobby-pet-test`), bundle ids, and base URLs.
2. Add your domain models to `apps/api/src/prisma/schema.prisma` and create
   feature modules (vertical slices) — see `docs/IMPLEMENTATION_GUIDE.md`.
3. Mirror new enums/error codes into `packages/shared-types` and each client.
4. Design the web/iOS/android UI (tokens are neutral placeholders).

See per-app `CLAUDE.md` files and `docs/` for details.
