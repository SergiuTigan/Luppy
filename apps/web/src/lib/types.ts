// ============================================
// Generic DTO mirrors for the web client.
//
// These intentionally mirror the backend's response shapes by hand. Add your
// own domain types below as the app grows. The shared enums + error codes live
// in the workspace package `@dobby-pet/shared-types` (single source of truth across
// web / iOS / android / api) and are re-exported here for convenience.
// ============================================

export { AccountStatus, ErrorCode } from '@dobby-pet/shared-types';
import type { AccountStatus } from '@dobby-pet/shared-types';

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

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface ResetStatus {
  valid: boolean;
  reason?: 'invalid' | 'expired' | 'used';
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
 * `ErrorCode` from `@dobby-pet/shared-types` when the backend supplies one.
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

// ============================================================================
// Dobby Pet domain — pet health records.
//
// Mirrors `apps/api/src/prisma/schema.prisma` (source of truth) and
// `docs/API_CONTRACT.md`. Enums are string unions rather than TS `enum`s
// because the API returns Prisma enum values verbatim (e.g. "VET", "ACTIVE").
// ============================================================================

export type PersonRole = 'OWNER' | 'CO_OWNER' | 'VET' | 'BREEDER';
export type AccountKind = 'OWNER' | 'VET_LINK' | 'BREEDER';
export type Species = 'DOG' | 'CAT';
export type Sex = 'MALE' | 'FEMALE';
export type DatePrecision = 'DAY' | 'MONTH' | 'YEAR';
export type AnimalStatus = 'ACTIVE' | 'DECEASED';
/** Drives the provenance stamp (stroke style + hue) on every record card. */
export type Provenance = 'VET' | 'IMPORTED' | 'OCR' | 'DEVICE' | 'OWNER';
export type ConditionStatus = 'MANAGED' | 'MONITORED';
export type MedicationStatus = 'ACTIVE' | 'STOPPED';
export type DocumentExtraction = 'COMPLETE' | 'PARTIAL' | 'FAILED';
export type ShareLinkStatus = 'ACTIVE' | 'EXPIRED' | 'REVOKED';
export type ReminderState = 'OVERDUE' | 'DUE' | 'UPCOMING';
export type AnalyteFlag = 'above' | 'below' | 'no-range';

export interface DobbyPetPerson {
  id: string;
  name: string;
  role: PersonRole;
  email?: string | null;
  phone?: string | null;
  city?: string | null;
  regNo?: string | null;
}

export interface Clinic {
  id: string;
  name: string;
  city: string;
  phone?: string | null;
}

export interface Lab {
  id: string;
  name: string;
  city: string;
  kind: string;
}

/**
 * DOB fields as the API actually returns them: flat on the animal row (mirrors
 * `Animal.dobValue/dobPrecision/dobEstimated` in schema.prisma), NOT a nested
 * `dob: {...}` object — confirmed against a live `GET /animals` response.
 * `format.ts`'s DOB helpers accept any object shaped like this, so callers can
 * just pass the whole `Animal`.
 */
export interface AnimalDobFields {
  dobValue: string;
  dobPrecision: DatePrecision;
  dobEstimated: boolean;
}

export interface Animal extends AnimalDobFields {
  id: string;
  accountId: string;
  callName: string;
  registeredName?: string | null;
  species: Species;
  breed: string;
  sex: Sex;
  neutered: boolean;
  adopted?: string | null;
  historyBefore?: string | null;
  microchip?: string | null;
  chipImplanted?: string | null;
  currentWeightKg?: number | null;
  currentWeightOn?: string | null;
  status: AnimalStatus;
  deceasedOn?: string | null;
  caesareanCount?: number | null;
  caesareanLimit?: number | null;
  note?: string | null;
}

/**
 * The lean shape embedded in `Account.animals`/`archivedAnimals` (from
 * `GET /account/me`) — confirmed to carry only these fields, notably NOT dob,
 * microchip, or registeredName. Use `dobbyPet.animals.list()` / `.get()` (full
 * `Animal`) when those are needed.
 */
export interface AnimalSummary {
  id: string;
  callName: string;
  species: Species;
  breed: string;
  sex: Sex;
  status: AnimalStatus;
  currentWeightKg?: number | null;
}

/** Flat — `GET /account/me` embeds members without a nested `person` wrapper. */
export interface AccountMember {
  personId: string;
  name: string;
  role: PersonRole;
  email?: string | null;
  phone?: string | null;
}

export interface Account {
  id: string;
  kind: AccountKind;
  /** The holder is identified by id only; resolve a display name via `members`. */
  holderId: string;
  members: AccountMember[];
  animals: AnimalSummary[];
  archivedAnimals: AnimalSummary[];
  kennelName?: string | null;
  kennelPrefix?: string | null;
  createdAt?: string | null;
  note?: string | null;
}

export interface Vaccination {
  id: string;
  animalId: string;
  disease: string[];
  product: string;
  manufacturer: string;
  batch: string;
  expiry: string;
  givenOn: string;
  datePrecision: DatePrecision;
  site?: string | null;
  courseRole?: string | null;
  validUntil?: string | null;
  provenance: Provenance;
  recordedBy?: DobbyPetPerson | null;
  /** Raw FK — the API does not resolve this to a nested Clinic object. */
  clinicId?: string | null;
  flag?: string | null;
  note?: string | null;
}

export interface LabAnalyte {
  id: string;
  name: string;
  value: number | null;
  valueText: string;
  unit?: string | null;
  refLow: number | null;
  refHigh: number | null;
  refText: string | null;
  hasRange: boolean;
  flag?: AnalyteFlag | null;
}

export interface LabReportSummary {
  id: string;
  animalId: string;
  /** Raw FK — resolved server-side only as far as `labName`, not a nested Lab object. */
  labId: string;
  labName: string;
  sampledOn: string;
  title: string;
  requestedBy?: DobbyPetPerson | null;
  provenance: Provenance;
  documentId?: string | null;
  analyteCount?: number;
  note?: string | null;
}

export interface LabReport extends LabReportSummary {
  analytes: LabAnalyte[];
}

/** `GET /animals/:id/lab-reports/analytes/:name/trend` — the date field is `on`, not `sampledOn`. */
export interface AnalyteTrendPoint {
  reportId: string;
  on: string;
  value: number | null;
  valueText: string;
  unit?: string | null;
  refLow: number | null;
  refHigh: number | null;
  refText?: string | null;
  flag?: AnalyteFlag | null;
}

export interface Weight {
  id: string;
  animalId: string;
  on: string;
  kg: number;
  provenance: Provenance;
  recordedBy?: DobbyPetPerson | { name: string } | null;
  note?: string | null;
}

export interface Condition {
  id: string;
  animalId: string;
  name: string;
  diagnosedOn: string;
  status: ConditionStatus;
  provenance: Provenance;
  recordedBy?: DobbyPetPerson | null;
  note?: string | null;
}

export interface Allergy {
  id: string;
  animalId: string;
  substance: string;
  reaction: string;
  severity: string;
  recordedOn: string;
  provenance: Provenance;
  recordedBy?: DobbyPetPerson | null;
  showOnEmergencyCard: boolean;
}

export interface Medication {
  id: string;
  animalId: string;
  name: string;
  activeIngredient?: string | null;
  dose: string;
  startedOn: string;
  reviewOn?: string | null;
  nextDue?: string | null;
  status: MedicationStatus;
  provenance: Provenance;
  recordedBy?: DobbyPetPerson | null;
  conditionId?: string | null;
}

// Request bodies for owner-entered data. Updates send any subset; `null` clears
// an optional field. The API sets provenance (OWNER) and recordedBy itself, and
// derives date precision from the length of the date string.

export interface CreateAnimalRequest {
  callName: string;
  registeredName?: string | null;
  species: Species;
  breed: string;
  sex: Sex;
  neutered?: boolean;
  dobValue: string;
  dobEstimated?: boolean;
  adopted?: string | null;
  microchip?: string | null;
  chipImplanted?: string | null;
  note?: string | null;
}

export interface CreateWeightRequest {
  on: string;
  kg: number;
  note?: string | null;
}

export interface CreateVaccinationRequest {
  disease: string[];
  product: string;
  manufacturer?: string | null;
  batch?: string | null;
  expiry?: string | null;
  givenOn: string;
  site?: string | null;
  courseRole?: string | null;
  validUntil?: string | null;
  note?: string | null;
}

export interface CreateMedicationRequest {
  name: string;
  activeIngredient?: string | null;
  dose: string;
  startedOn: string;
  reviewOn?: string | null;
  nextDue?: string | null;
  status?: MedicationStatus;
}

export interface CreateAllergyRequest {
  substance: string;
  reaction: string;
  severity: string;
  recordedOn: string;
  showOnEmergencyCard?: boolean;
}

export interface DobbyPetDocument {
  id: string;
  animalId: string;
  filename: string;
  kind: string;
  pages: number;
  sizeKb: number;
  addedOn: string;
  extraction: DocumentExtraction;
  recordsCreated: number;
  confidence?: string | null;
  failureReason?: string | null;
  note?: string | null;
}

export interface ShareLink {
  id: string;
  animalId?: string | null;
  createdBy: DobbyPetPerson;
  createdAt: string;
  expiresAt?: string | null;
  status: ShareLinkStatus;
  openedBy?: DobbyPetPerson | null;
  openedAt?: string | null;
  scopes: string[];
  excluded: string[];
  /** Raw FK — not resolved to a nested Clinic object. */
  grantedToClinicId?: string | null;
  kind?: string | null;
  note?: string | null;
}

export interface CreateShareLinkRequest {
  expiresInHours: number;
  scopes: string[];
}

/** State discriminator for `GET /share/:token` — see API_CONTRACT.md. */
export type ShareLinkPublicState = 'valid' | 'expired' | 'revoked' | 'not_found';

/** Lab report as sent on a share link: analytes inline, without row ids. */
export interface SharedLabReport {
  id: string;
  labId: string;
  labName: string;
  sampledOn: string;
  title: string;
  provenance: Provenance;
  analytes: Omit<LabAnalyte, 'id'>[];
}

/**
 * The `valid` payload nests every scoped clinical list UNDER `animal` (e.g.
 * `animal.vaccinations`), not at the top level — confirmed against a live
 * `GET /share/:token` response. `scopes`/`excluded` are the only fields that
 * sit at the top alongside `state`/`id`/`animal`.
 */
export interface SharedAnimal extends Animal {
  allergies?: Allergy[];
  vaccinations?: Vaccination[];
  labReports?: SharedLabReport[];
  medications?: Medication[];
  conditions?: Condition[];
  weights?: Weight[];
}

export interface ShareLinkPublicPayload {
  state: ShareLinkPublicState;
  id?: string;
  animal?: SharedAnimal;
  scopes?: string[];
  excluded?: string[];
  expiresAt?: string | null;
}

export interface PuppyWeightPoint {
  day: number;
  on: string;
  g: number;
}

/**
 * `GET /litters/:id` gives only raw weigh-ins per puppy (id/day/on/g) — it does
 * NOT precompute `currentG`/`change24hG`/`change48hG`/`ratePerDayG` the way the
 * design fixtures do; the litter detail page derives those client-side from
 * `weights`.
 */
export interface Puppy {
  id: string;
  letter: string;
  collar: string;
  collarEn: string;
  collarHex: string;
  sex: Sex;
  birthG: number;
  flagged: boolean;
  status: string;
  microchip?: string | null;
  chipNote?: string | null;
  weights: PuppyWeightPoint[];
}

export interface LitterCorridor {
  lowerAtBirth: number;
  lowerPerDay: number;
  upperAtBirth: number;
  upperPerDay: number;
}

/**
 * Neither `GET /litters` nor `GET /litters/:id` resolves `damId`/`sireId` to a
 * nested Animal, and neither carries a `dayToday` field — confirmed live. The
 * litter list page resolves dam/sire names via `dobbyPet.animals.list()`; the
 * detail page derives "day today" from the puppies' own weight entries.
 */
export interface Litter {
  id: string;
  accountId: string;
  damId: string;
  sireId: string;
  whelpedOn: string;
  delivery: string;
  liveBorn: number;
  stillborn: number;
  /** Present on the list endpoint; the detail endpoint returns `puppies` instead. */
  puppyCount?: number;
  weighingSchedule: string;
  corridor: LitterCorridor;
  puppies?: Puppy[];
  note?: string | null;
}

export interface BreedingRecord {
  id: string;
  animalId: string;
  on: string;
  event: string;
  detail: string;
  provenance: Provenance;
  recordedBy?: DobbyPetPerson | null;
  caesarean: boolean;
  note?: string | null;
}

export interface HealthTest {
  id: string;
  animalId: string;
  test: string;
  result: string;
  on: string;
  body: string;
  note?: string | null;
}

export interface Reminder {
  id: string;
  animalId: string;
  what: string;
  state: ReminderState;
  days: number;
  dueOn: string;
  fromRef?: string | null;
}

/** A merged timeline entry — `GET /animals/:id/timeline`. */
export type TimelineKind =
  'vaccination' | 'labReport' | 'weight' | 'medication' | 'condition' | 'allergy' | 'document';

export interface TimelineItem {
  kind: TimelineKind;
  on: string;
  id: string;
  provenance?: Provenance;
  [key: string]: unknown;
}
