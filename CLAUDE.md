# Dobby Pet — Root Config (read first)

Generic Turborepo monorepo template. **No business domain, no mock data.** Add
your domain on top. Modeled on a production app's architecture.

## Monorepo

- **pnpm 9.15.4** workspaces (`apps/*` + `packages/*`), **Turborepo** task graph.
- Root scripts: `pnpm dev | build | lint | test | format`.
- Husky: `commit-msg` (commitlint / Conventional Commits), `pre-commit`
  (lint-staged), `pre-push` (lint, test and build).
- **No PRs and no GitHub Actions.** Push straight to the repo and deploy from the
  Mac with `docker/deploy.sh`.

## Apps & packages

| Path                     | What                                                                                                                                                    |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/api`               | NestJS 10 + Prisma 6 + Postgres 16 + Redis. JWT RS256, argon2, CASL RBAC, Socket.IO `/ws`, Swagger `/api/docs`. **Source of truth for the data model.** |
| `apps/web`               | Next.js 16 App Router + React 19 + Tailwind 4. All HTTP via `src/lib/api.ts`.                                                                           |
| `apps/ios`               | SwiftUI iOS 17+, `@Observable`, XcodeGen (`project.yml` is source of truth).                                                                            |
| `apps/android`           | Kotlin 2.0 + Compose + Hilt + Retrofit. Flavors prod/staging.                                                                                           |
| `packages/shared-types`  | `@dobby-pet/shared-types` — enums + error codes, no runtime deps.                                                                                       |
| `packages/tsconfig`      | `@dobby-pet/tsconfig` — strict base + nestjs variant.                                                                                                   |
| `packages/eslint-config` | `@dobby-pet/eslint-config` — TS + Prettier.                                                                                                             |

## Golden rules

- **API is the source of truth.** New field/enum → migrate Prisma → regenerate →
  hand-mirror into web (`lib/types.ts`), iOS (`Models` + `Enums.swift`), android
  (`dto` + `Enums.kt`). Shared enums/error codes live in `@dobby-pet/shared-types`.
- **Auth roles are DB-defined** (Role + RolePermission, seeded), enforced via
  CASL on the backend. Clients keep a hardcoded permission map for UI gating only.
- **Observability is optional everywhere.** Empty Sentry DSN / PostHog key = no-op.
  Builds never need network for observability.
- **Build gate:** every platform you touch must build green before "done".
- **Document changes** in the relevant `CLAUDE.md` (root + per-app).

## Environments

One live stack, on the Netcup server: https://dobbypet.tigan.dev (web, with the API
under `/api`). See `docs/ENVIRONMENTS.md`. Work on `dev`, and keep `main` equal to
what is deployed.

## Renaming for a new app

Find/replace `@app` scope, docker project names (`dobby-pet-prod`/`dobby-pet-test`), bundle
ids (`dev.tigan.dobbypet`, `com.tigan.dobbypet`), and placeholder base URLs.
