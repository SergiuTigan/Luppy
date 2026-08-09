// Centralized error codes — source of truth. Re-mapped to user-facing messages
// per client. The API returns these in the standard error envelope:
//   { statusCode, errorCode, message, correlationId, timestamp }

export const ErrorCode = {
  // Auth
  AUTH_INVALID_CREDENTIALS: 'AUTH_001',
  AUTH_TOKEN_EXPIRED: 'AUTH_002',
  AUTH_TOKEN_INVALID: 'AUTH_003',
  AUTH_FORBIDDEN: 'AUTH_004',
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
  PASSWORD_REUSED: 'PASSWORD_REUSED',

  // Generic
  VALIDATION_FAILED: 'VALIDATION_001',
  NOT_FOUND: 'RESOURCE_001',
  CONFLICT: 'RESOURCE_002',
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];
