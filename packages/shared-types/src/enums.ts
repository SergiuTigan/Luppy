// Shared enums — single source of truth, mirrored by hand into each client
// (web lib/types.ts, iOS Enums.swift, android Enums.kt).
//
// NOTE: authorization roles are DB-defined (Role + RolePermission in the API's
// Prisma schema, seeded in seed.ts) and enforced via CASL on the backend. Do NOT
// key authorization off a hardcoded enum here. This is only a convenience type
// for client-side UI gating, which may lag the backend.

export enum AccountStatus {
  ACTIVE = 'ACTIVE',
  INVITED = 'INVITED',
  LOCKED = 'LOCKED',
  DISABLED = 'DISABLED',
}
