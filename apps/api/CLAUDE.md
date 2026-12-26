# apps/api — NestJS Backend (Template)

Generic, reusable backend skeleton: **auth + users identity core only — no business domain**.
NestJS 10 + Prisma 6 + PostgreSQL. Serves clients over `/api/v1/*` (REST) and `/ws` (Socket.IO).
Fork this and grow your domain as vertical slices (see "How to extend" below).

## Stack

NestJS 10 · TypeScript 5.7 · Prisma 6 (PostgreSQL) · Passport JWT (RS256) + argon2 ·
@casl/ability + @casl/prisma (authz) · socket.io (`/ws`) · class-validator/-transformer ·
@nestjs/swagger (`/api/docs`) · nestjs-pino (logging) · helmet · joi (env validation) ·
@sentry/nestjs + posthog-node (observability, no-op when unconfigured).

Package scope is `@dobby-pet/*` (`@dobby-pet/api`, `@dobby-pet/shared-types`, `@dobby-pet/tsconfig`, `@dobby-pet/eslint-config`).

## Layout

```
src/
├── main.ts            Bootstrap: imports ./instrument first; global ValidationPipe, Helmet, CORS, Pino, Swagger at /api/docs
├── instrument.ts      Sentry init — complete no-op when SENTRY_DSN is unset
├── app.module.ts      Root module: ConfigModule (Joi), Pino, Prisma, Auth, Users, Health, Websocket + global interceptor/filter
├── common/            Cross-cutting building blocks
│   ├── filters/       HttpExceptionFilter — standard error envelope + correlationId, reports 5xx to Sentry
│   ├── interceptors/  CorrelationIdInterceptor (X-Correlation-ID in/out)
│   ├── pipes/         ParseUUIDPipe (v4)
│   ├── decorators/    CheckPolicies re-export (CASL)
│   └── dto/           PaginatedDto<T>, ApiErrorDto
├── prisma/
│   ├── schema.prisma  Identity models only: Role, RolePermission, User, RefreshToken, PasswordResetToken, Organization
│   ├── prisma.service.ts   Global PrismaClient (OnModuleInit, shutdown hooks)
│   └── seed.ts        Idempotent seed: roles (admin + member) + permissions, admin user, organization
├── websocket/         Socket.IO gateway (/ws) + WebsocketService.emit(event, payload, room?)
└── modules/
    ├── auth/          JWT RS256 login, refresh-token rotation, logout, /me; argon2; lockout after 5 fails; CASL ability factory + PoliciesGuard
    │                  self-service register, forgot/reset password (rate limited per IP)
    ├── mail/          MailService over SMTP (nodemailer); no SMTP ⇒ link logged in development only
    ├── users/         Generic CRUD: create / find / list (paginated) / update / disable; CASL-guarded
    └── health/        GET /health (liveness) + GET /health/ready (DB readiness)
```

## Identity model (prisma/schema.prisma)

- **Role** / **RolePermission** — dynamic RBAC. Permissions are `(action, subject)` rows; authorization
  is enforced via CASL from these, **not** a hardcoded enum. `admin` slug ⇒ `manage all`.
- **User** — `id` (uuid), `email` (unique), `passwordHash` (argon2), `status` (`AccountStatus`:
  ACTIVE/INVITED/LOCKED/DISABLED), `failedLoginAttempts`, `lockedAt`, `roleId` FK, timestamps.
- **RefreshToken** — hashed, rotated on every refresh; revoked on logout/lockout/disable.
- **PasswordResetToken** — SHA-256 of a one-hour, single-use token. The link carries it in the URL
  fragment and `reset-status` is a POST, so it never reaches request logs. Keep it that way.
- **Organization** — single white-label row (`name`, `branding` JSON).

## Conventions

- **Controllers** are thin: validate (DTO), `@CheckPolicies`, delegate to a service. Base path on the
  controller (`@Controller('api/v1/...')`), `@ApiTags`/`@ApiBearerAuth` for Swagger.
- **Guards:** `JwtAuthGuard` (authn) + `PoliciesGuard` (authz). Authorize with
  `@CheckPolicies((ability) => ability.can('<action>', '<Subject>'))`. No decorator ⇒ allowed.
  Get the user with `@CurrentUser()`. Subjects are string literals declared in `casl-ability.factory.ts`.
- **DTOs:** request DTOs use class-validator + `@ApiProperty`; response DTOs are classes with
  `@ApiProperty` and a constructor (`new XResponseDto({...})`). Lists return `PaginatedDto<T>`.
- **Validation** is global: `whitelist + forbidNonWhitelisted + transform + implicit conversion`.
- **Errors:** throw Nest `*Exception` with `{ message, errorCode }`; the global filter shapes the
  response `{ statusCode, errorCode, message, correlationId, timestamp }`. Codes live in
  `@dobby-pet/shared-types` (`ErrorCode`). Messages are Romanian-friendly but generic.
- **Realtime:** inject `WebsocketService` and call `emit(event, payload, room?)` /
  `emitToUser` / `emitToRole` — never touch the gateway from a service.
- **Owner-entered data** (`modules/dobby-pet`): every write goes through `AccountAccessService`
  (`assertAnimalWritable`, `assertRecordEditable`) and sets `provenance: OWNER` + `recordedById`
  server-side. Weight writes also sync `Animal.currentWeightKg/On`. Rules: `docs/API_CONTRACT.md`.
  Date/null-handling DTO decorators are in `lib/input-validators.ts`.
- **Registration** (`auth/registration.service.ts`) creates User (`member`) + Person + Account + the
  holder's AccountMember in one transaction. Without a Person every domain route answers 403. Emails are
  not verified, so never link an existing Person by email. A taken email answers 409 (decided).
- **Password reset** answers 204 whether or not the email exists and works detached from the request.
  A reset unlocks LOCKED accounts and revokes all sessions; DISABLED accounts stay disabled.
- **Rate limits** use `ThrottlerGuard` + `@Throttle` per route, counted in memory per client IP. `main.ts`
  trusts `X-Forwarded-For` only from private addresses (the reverse proxy must set it).
- **Reminders** are computed on read in `reminders/reminder-rules.ts` (latest vaccine/medication dose +
  stored rows, Europe/Bucharest day, `DUE_WINDOW_DAYS`). Never trust `Reminder.state`/`days`.
- **Multi-table writes** run inside `prisma.$transaction`.

## How to extend — add a module as a vertical slice

1. **Model** — add the Prisma model(s) to `schema.prisma`, then `prisma:migrate` + `prisma:generate`.
2. **CASL** — add the new subject string to the `Subjects` union in
   `modules/auth/casl/casl-ability.factory.ts`, and grant permissions in `seed.ts`.
3. **DTOs** — `dto/create-*.dto.ts`, `update-*.dto.ts`, `*-query.dto.ts`, `*-response.dto.ts` + `dto/index.ts`.
4. **Service** — inject `PrismaService`; throw Nest exceptions; return response DTOs / `PaginatedDto`.
5. **Controller** — `@Controller('api/v1/<thing>')`, `JwtAuthGuard` + `PoliciesGuard`, `@CheckPolicies`.
6. **Module** — import `PrismaModule` + `CaslModule`; wire controller + service; barrel `index.ts`.
7. **Register** — add the module to `app.module.ts`. Run `openapi:export` to refresh the spec.

## Build gate

`pnpm --filter @dobby-pet/api build` runs `prisma generate --schema=src/prisma/schema.prisma && nest build`.
Prisma client generation is part of the build — schema changes must compile. Also run `lint` and `test`.

## Commands

```bash
pnpm --filter @dobby-pet/api dev               # watch mode
pnpm --filter @dobby-pet/api build             # prisma generate + nest build → dist/
pnpm --filter @dobby-pet/api lint
pnpm --filter @dobby-pet/api test              # jest (passWithNoTests)
pnpm --filter @dobby-pet/api prisma:generate
pnpm --filter @dobby-pet/api prisma:migrate
pnpm --filter @dobby-pet/api prisma:seed
pnpm --filter @dobby-pet/api openapi:export    # → <repo>/docs/openapi/{api.json,api.yaml}
```

## Env

Required: `DATABASE_URL`, `REDIS_URL`, `JWT_PRIVATE_KEY_PATH`/`JWT_PUBLIC_KEY_PATH`.
Defaults: `JWT_ACCESS_EXPIRY` (15m), `JWT_REFRESH_EXPIRY` (7d), `PORT` (3000), `CORS_ORIGINS` (*).
Optional (blank = no-op): `S3_*`, `SMTP_*` (email needs `SMTP_HOST` + `SMTP_FROM`; reset links use
`FRONTEND_URL`), `SENTRY_DSN`/`SENTRY_ENVIRONMENT`,
`POSTHOG_API_KEY`/`POSTHOG_HOST`, `SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD`/`SEED_ORG_NAME`.
See `.env.example`.

## First-run checklist (human steps)

1. Generate RS256 keys (not committed — gitignored under `apps/api/keys/*.pem`):
   ```bash
   mkdir -p apps/api/keys
   openssl genrsa -out apps/api/keys/jwt-private.pem 2048
   openssl rsa -in apps/api/keys/jwt-private.pem -pubout -out apps/api/keys/jwt-public.pem
   ```
2. Copy `.env.example` → `.env` and fill `DATABASE_URL` + `REDIS_URL`.
3. `pnpm install` at the repo root (workspace deps).
4. `pnpm --filter @dobby-pet/api prisma:migrate` then `prisma:seed`
   (set `SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD` to bootstrap the first admin).

## When you change things here

- New/changed **shared enum or error code** → update `packages/shared-types` too.
- New **endpoint** → appears in `/api/docs`; run `openapi:export`.
- Roles/permissions live in `seed.ts` — that's the authoritative role set.

```

```
