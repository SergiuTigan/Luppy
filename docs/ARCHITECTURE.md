# Architecture

```
                    ┌──────────────────────────────┐
                    │  apps/api  (source of truth)  │
   web ───HTTP────▶ │  NestJS · Prisma · Postgres   │ ◀──Socket.IO── clients
   ios ───HTTP────▶ │  JWT RS256 · argon2 · CASL    │
 android ─HTTP────▶ │  Swagger /api/docs · Pino     │
                    └──────────────┬────────────────┘
                                   │
                    Postgres 16 · Redis 7 · S3 (MinIO dev)
```

## Data flow & contracts

- The **API owns the schema** (`apps/api/src/prisma/schema.prisma`). Clients do
  **not** generate code from OpenAPI; they mirror DTOs by hand:
  - web → `apps/web/src/lib/types.ts`
  - iOS → `apps/ios/App/Features/**/Models` + `Core/Theme/Enums.swift`
  - android → `apps/android/.../data/remote/dto` + `domain/model/Enums.kt`
- **Shared enums + error codes** live in `packages/shared-types` and are re-mapped
  per client. The API returns a standard error envelope:
  `{ statusCode, errorCode, message, correlationId, timestamp }`.
- OpenAPI is exported (`pnpm --filter @dobby-pet/api openapi:export` → `docs/openapi/`)
  for reference, not codegen.

## Identity model (generic core)

`User` (email, passwordHash, status, failedLoginAttempts, lockedAt, roleId) ·
`Role` + `RolePermission` (DB-defined RBAC, seeded) · `RefreshToken` (rotation) ·
`Organization` (singleton, white-label branding). Everything else is your domain.

## Auth

- Login: argon2 verify, account lockout after 5 failed attempts.
- JWT **RS256** (key files via `JWT_*_KEY_PATH`); short access + long refresh.
- Refresh token **rotation**; clients coalesce concurrent refreshes (single-flight).
- Authorization via **CASL** abilities derived from DB roles/permissions.

## Realtime

Generic Socket.IO gateway on `/ws`. Clients auto-join `user:{id}` and `role:{name}`
rooms. Emit domain events from services after state changes (none defined yet).
