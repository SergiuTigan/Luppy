// ============================================
// Generic DTO mirrors for the web client.
//
// These intentionally mirror the backend's response shapes by hand. Add your
// own domain types below as the app grows. The shared enums + error codes live
// in the workspace package `@luppy/shared-types` (single source of truth across
// web / iOS / android / api) and are re-exported here for convenience.
// ============================================

export { AccountStatus, ErrorCode } from '@luppy/shared-types';
import type { AccountStatus } from '@luppy/shared-types';

// ---------- Pagination ----------
/** A standard paginated list envelope returned by list endpoints. */
export interface Paginated<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
  search?: string;
  sort?: string;
  order?: 'asc' | 'desc';
}

// ---------- Auth ----------
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export type LoginResponse = AuthTokens;

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AcceptInviteRequest {
  token: string;
  firstName: string;
  lastName: string;
  password: string;
}

// ---------- Errors ----------
/**
 * The typed shape of a thrown `ApiError` (see `src/lib/api.ts`). `code` mirrors
 * `ErrorCode` from `@luppy/shared-types` when the backend supplies one.
 */
export interface ApiErrorShape {
  status: number;
  code?: string;
  message: string;
}

// ---------- Role ----------
/**
 * Authorization roles are DB-defined on the backend (not a hardcoded enum).
 * The client only needs the slug for UI gating — see `usePermissions` in
 * `src/contexts/auth-context.tsx`.
 */
export interface Role {
  id: string;
  slug: string;
  name: string;
  description?: string;
  isSystem?: boolean;
  userCount?: number;
}

// ---------- User ----------
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role | null;
  status?: AccountStatus;
  isActive: boolean;
  createdAt: string;
}

export interface InviteUserRequest {
  email: string;
  roleId: string;
}

export interface UserInvitation {
  id: string;
  email: string;
  roleId: string;
  roleName?: string;
  token: string;
  expiresAt: string;
  acceptedAt?: string;
  createdAt: string;
}

export interface UserQuery extends PaginationQuery {
  isActive?: boolean;
  role?: string;
}
