# Implementation Guide

How to add a feature across the stack. The API leads; clients follow.

## 1. Model the data (API)

Edit `apps/api/src/prisma/schema.prisma`, then:

```bash
pnpm --filter @dobby-pet/api prisma:migrate   # dev migration
```

## 2. Vertical slice (API)

Add a module under `apps/api/src/modules/<domain>/`:

```
<domain>/
  <domain>.module.ts
  <domain>.controller.ts   # thin: validate DTO → @CheckPolicies → delegate
  <domain>.service.ts      # business logic, prisma.$transaction for multi-write
  dto/                     # request (class-validator) + response (@ApiProperty)
```

- Base path `@Controller('api/v1')`, Swagger decorators on responses.
- Guard with CASL: `@CheckPolicies((a) => a.can('read', 'Thing'))`.
- Get user via `@CurrentUser() user: JwtPayload`.
- Emit realtime events from the service after state changes (Socket.IO `/ws`).
- Register the module in `app.module.ts`.

## 3. Shared contracts

New enum or error code → add to `packages/shared-types` (`enums.ts` /
`error-codes.ts`). Rebuild: `pnpm --filter @dobby-pet/shared-types build`.

## 4. Mirror into clients (by hand)

- **web** — add endpoints to `apps/web/src/lib/api.ts`, types to `lib/types.ts`,
  labels to `lib/constants.ts`; build the page under `src/app/...` (Server
  Components by default, `"use client"` only where needed).
- **iOS** — `Models` (Codable DTOs) + actor `Service` (one method/endpoint) +
  `@Observable` `ViewModel` + `Views`; mirror enums into `Core/Theme/Enums.swift`;
  run `xcodegen generate` after adding files.
- **android** — Retrofit `api` interface + Moshi `dto` + `repository` +
  `ViewModel` + Compose screen; mirror enums into `domain/model/Enums.kt`.

## 5. Build gate

Every platform you touched must build green:

```bash
pnpm --filter @dobby-pet/api build
pnpm --filter web build
# iOS:    xcodebuild -project apps/ios/App.xcodeproj -scheme App build
# Android: (cd apps/android && ./gradlew assembleProdDebug)
```

## 6. Document

Update the relevant `CLAUDE.md` (root + per-app) with what changed and why.
