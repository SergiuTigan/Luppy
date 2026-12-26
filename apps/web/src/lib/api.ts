// ============================================================================
// HTTP client — the single integration point with the backend API.
//
// Every network call in the app goes through `request()` (or a thin wrapper),
// so cross-cutting concerns live in exactly one place:
//   - Base URL from NEXT_PUBLIC_API_URL
//   - Bearer-token auth from localStorage
//   - Single-flight refresh-on-401 (see `tryRefresh` below)
//   - Typed `ApiError { status, code, message }`
//   - A public-page guard so reset/invite/login don't bounce to /login
//
// To add a new resource: define its types in `src/lib/types.ts`, then add a
// small module (like `users` below) that calls `request<T>(...)`.
// ============================================================================

import type {
  AcceptInviteRequest,
  RegisterRequest,
  ResetStatus,
  InviteUserRequest,
  LoginResponse,
  Paginated,
  User,
  UserInvitation,
  UserQuery,
  Account,
  Animal,
  TimelineItem,
  Vaccination,
  LabReportSummary,
  LabReport,
  AnalyteTrendPoint,
  Weight,
  Medication,
  Condition,
  Allergy,
  DobbyPetDocument,
  ShareLink,
  CreateAllergyRequest,
  CreateAnimalRequest,
  CreateMedicationRequest,
  CreateShareLinkRequest,
  CreateVaccinationRequest,
  CreateWeightRequest,
  ShareLinkPublicPayload,
  BreedingRecord,
  HealthTest,
  Litter,
  Reminder,
} from './types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

class ApiError extends Error {
  constructor(
    public status: number,
    public code?: string,
    message?: string,
  ) {
    super(message || `API Error ${status}`);
    this.name = 'ApiError';
  }
}

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('accessToken');
}

// Public/auth pages must not be bounced to /login when a stale token's session
// can't be refreshed (e.g. a locked account opening a reset link).
const PUBLIC_PATHS = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/accept-invite',
];
function onPublicPage(): boolean {
  return (
    typeof window !== 'undefined' &&
    PUBLIC_PATHS.some((p) => window.location.pathname.startsWith(p))
  );
}

async function request<T>(path: string, options: RequestInit = {}, expectStatus = 200): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401) {
    // Try refresh, then replay the original request once.
    const refreshed = await tryRefresh();
    if (refreshed) {
      headers['Authorization'] = `Bearer ${getToken()}`;
      const retry = await fetch(`${API_BASE}${path}`, { ...options, headers });
      if (!retry.ok) {
        const err = await retry.json().catch(() => ({}));
        throw new ApiError(retry.status, err.errorCode ?? err.code, err.message);
      }
      if (retry.status === 204) return {} as T;
      return retry.json();
    }
    // Refresh failed → clear tokens. Don't redirect away from public pages
    // (reset/invite/login) — the user is there to set a password or sign in,
    // not to use an old session.
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    if (!onPublicPage()) window.location.href = '/login';
    throw new ApiError(401, 'AUTH_002', 'Session expired');
  }

  if (res.status !== expectStatus && !res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new ApiError(res.status, err.errorCode ?? err.code, err.message);
  }

  if (res.status === 204) return {} as T;
  return res.json();
}

// Single-flight refresh: the server ROTATES the refresh token (revokes the old
// one) on every refresh. If several requests 401 at once after the access token
// expires, each must NOT refresh independently — the first rotates the token and
// the rest would send a now-revoked token and force a logout. Concurrent callers
// share one in-flight refresh promise instead.
let refreshPromise: Promise<boolean> | null = null;

function tryRefresh(): Promise<boolean> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = doRefresh().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

async function doRefresh(): Promise<boolean> {
  const refreshToken = localStorage.getItem('refreshToken');
  if (!refreshToken) return false;
  try {
    const res = await fetch(`${API_BASE}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
    return true;
  } catch {
    return false;
  }
}

/** Builds a `?a=1&b=2` query string, skipping undefined/null/empty values. */
function buildQuery(params: object): string {
  const parts: string[] = [];
  for (const [key, val] of Object.entries(params as Record<string, unknown>)) {
    if (val !== undefined && val !== null && val !== '') {
      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(val))}`);
    }
  }
  return parts.length ? `?${parts.join('&')}` : '';
}

// ========== Auth ==========
export const auth = {
  login: (email: string, password: string) =>
    request<LoginResponse>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (data: RegisterRequest) =>
    request<LoginResponse>(
      '/api/v1/auth/register',
      { method: 'POST', body: JSON.stringify(data) },
      201,
    ),

  me: () => request<User>('/api/v1/auth/me'),

  logout: () =>
    request('/api/v1/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: localStorage.getItem('refreshToken') }),
    }),

  forgotPassword: async (email: string): Promise<void> => {
    // Succeeds whether or not the account exists (no enumeration). Throws only
    // for failures that say nothing about the account, such as rate limiting.
    const res = await fetch(`${API_BASE}/api/v1/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new ApiError(res.status, err.errorCode ?? err.code, err.message);
    }
  },

  // POST keeps the token out of URLs, and so out of server logs.
  resetStatus: async (token: string): Promise<ResetStatus> => {
    const res = await fetch(`${API_BASE}/api/v1/auth/reset-status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new ApiError(res.status, err.errorCode ?? err.code, err.message);
    }
    return res.json();
  },

  resetPassword: async (token: string, newPassword: string): Promise<void> => {
    const res = await fetch(`${API_BASE}/api/v1/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new ApiError(res.status, err.errorCode ?? err.code, err.message);
    }
  },

  checkInvite: async (
    token: string,
  ): Promise<{ valid: boolean; reason?: string; email?: string }> => {
    const res = await fetch(`${API_BASE}/api/v1/auth/invite-status/${token}`);
    if (!res.ok) return { valid: false, reason: 'invalid' };
    return res.json();
  },

  acceptInvite: async (data: AcceptInviteRequest): Promise<LoginResponse> => {
    const res = await fetch(`${API_BASE}/api/v1/auth/accept-invite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new ApiError(res.status, err.errorCode ?? err.code, err.message);
    }
    return res.json();
  },
};

// ========== Users ==========
// Generic CRUD over a paginated `users` resource. Mirror this module shape for
// every new resource you add.
export const users = {
  list: (query: UserQuery = {}) => request<Paginated<User>>(`/api/v1/users${buildQuery(query)}`),

  get: (id: string) => request<User>(`/api/v1/users/${id}`),

  invite: (data: InviteUserRequest) =>
    request<UserInvitation>(
      '/api/v1/users/invite',
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
      201,
    ),

  invitations: () => request<UserInvitation[]>('/api/v1/users/invitations'),

  update: (id: string, data: Partial<Pick<User, 'firstName' | 'lastName' | 'email'>>) =>
    request<User>(`/api/v1/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  changeRole: (id: string, roleId: string) =>
    request<User>(`/api/v1/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ roleId }),
    }),

  deactivate: (id: string) => request<void>(`/api/v1/users/${id}`, { method: 'DELETE' }),

  reactivate: (id: string) => request<User>(`/api/v1/users/${id}/reactivate`, { method: 'PATCH' }),
};

// ========== Dobby Pet domain ==========
// Everything under /api/v1/dobby-pet/*. Every route is scoped to the caller's
// Account by JwtAuthGuard except `share.get`, which is public — see
// docs/API_CONTRACT.md.
const DOBBY_PET = '/api/v1/dobby-pet';

export const dobbyPet = {
  account: {
    me: () => request<Account>(`${DOBBY_PET}/account/me`),
  },

  animals: {
    list: (includeArchived = false) =>
      request<Animal[]>(`${DOBBY_PET}/animals${buildQuery({ includeArchived })}`),
    get: (id: string) => request<Animal>(`${DOBBY_PET}/animals/${id}`),
    create: (data: CreateAnimalRequest) =>
      request<Animal>(`${DOBBY_PET}/animals`, { method: 'POST', body: JSON.stringify(data) }, 201),
    update: (id: string, data: Partial<CreateAnimalRequest>) =>
      request<Animal>(`${DOBBY_PET}/animals/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    timeline: (id: string) => request<TimelineItem[]>(`${DOBBY_PET}/animals/${id}/timeline`),
    vaccinations: (id: string) => request<Vaccination[]>(`${DOBBY_PET}/animals/${id}/vaccinations`),
    labReports: (id: string) =>
      request<LabReportSummary[]>(`${DOBBY_PET}/animals/${id}/lab-reports`),
    labReport: (id: string, reportId: string) =>
      request<LabReport>(`${DOBBY_PET}/animals/${id}/lab-reports/${reportId}`),
    analyteTrend: (id: string, analyteName: string) =>
      request<AnalyteTrendPoint[]>(
        `${DOBBY_PET}/animals/${id}/lab-reports/analytes/${encodeURIComponent(analyteName)}/trend`,
      ),
    weights: (id: string) => request<Weight[]>(`${DOBBY_PET}/animals/${id}/weights`),
    medications: (id: string) => request<Medication[]>(`${DOBBY_PET}/animals/${id}/medications`),
    conditions: (id: string) => request<Condition[]>(`${DOBBY_PET}/animals/${id}/conditions`),
    allergies: (id: string) => request<Allergy[]>(`${DOBBY_PET}/animals/${id}/allergies`),
    documents: (id: string) => request<DobbyPetDocument[]>(`${DOBBY_PET}/animals/${id}/documents`),
    breedingRecords: (id: string) =>
      request<BreedingRecord[]>(`${DOBBY_PET}/animals/${id}/breeding-records`),
    healthTests: (id: string) => request<HealthTest[]>(`${DOBBY_PET}/animals/${id}/health-tests`),
    createWeight: (id: string, data: CreateWeightRequest) =>
      request<Weight>(
        `${DOBBY_PET}/animals/${id}/weights`,
        { method: 'POST', body: JSON.stringify(data) },
        201,
      ),
    updateWeight: (id: string, recordId: string, data: Partial<CreateWeightRequest>) =>
      request<Weight>(`${DOBBY_PET}/animals/${id}/weights/${recordId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    createVaccination: (id: string, data: CreateVaccinationRequest) =>
      request<Vaccination>(
        `${DOBBY_PET}/animals/${id}/vaccinations`,
        { method: 'POST', body: JSON.stringify(data) },
        201,
      ),
    updateVaccination: (id: string, recordId: string, data: Partial<CreateVaccinationRequest>) =>
      request<Vaccination>(`${DOBBY_PET}/animals/${id}/vaccinations/${recordId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    createMedication: (id: string, data: CreateMedicationRequest) =>
      request<Medication>(
        `${DOBBY_PET}/animals/${id}/medications`,
        { method: 'POST', body: JSON.stringify(data) },
        201,
      ),
    updateMedication: (id: string, recordId: string, data: Partial<CreateMedicationRequest>) =>
      request<Medication>(`${DOBBY_PET}/animals/${id}/medications/${recordId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    createAllergy: (id: string, data: CreateAllergyRequest) =>
      request<Allergy>(
        `${DOBBY_PET}/animals/${id}/allergies`,
        { method: 'POST', body: JSON.stringify(data) },
        201,
      ),
    updateAllergy: (id: string, recordId: string, data: Partial<CreateAllergyRequest>) =>
      request<Allergy>(`${DOBBY_PET}/animals/${id}/allergies/${recordId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    shareLinks: {
      list: (id: string) => request<ShareLink[]>(`${DOBBY_PET}/animals/${id}/share-links`),
      create: (id: string, data: CreateShareLinkRequest) =>
        request<ShareLink>(
          `${DOBBY_PET}/animals/${id}/share-links`,
          { method: 'POST', body: JSON.stringify(data) },
          201,
        ),
    },
  },

  shareLinks: {
    revoke: (linkId: string) =>
      request<ShareLink>(`${DOBBY_PET}/share-links/${linkId}/revoke`, { method: 'POST' }),
  },

  litters: {
    list: () => request<Litter[]>(`${DOBBY_PET}/litters`),
    get: (id: string) => request<Litter>(`${DOBBY_PET}/litters/${id}`),
  },

  reminders: {
    list: () => request<Reminder[]>(`${DOBBY_PET}/reminders`),
  },

  /**
   * Public vet share-link landing — `GET /share/:token`. No guard, so this
   * bypasses `request()` entirely (no auth header requirement, no 401 refresh
   * dance, and a 404 here means "not_found" state, not a thrown error).
   */
  share: {
    get: async (token: string): Promise<ShareLinkPublicPayload> => {
      const accessToken =
        typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (accessToken) headers['Authorization'] = `Bearer ${accessToken}`;
      const res = await fetch(`${API_BASE}${DOBBY_PET}/share/${token}`, { headers });
      if (res.status === 404) return { state: 'not_found' };
      if (!res.ok) throw new ApiError(res.status);
      return res.json();
    },
  },
};

export { ApiError, API_BASE, request, buildQuery };
