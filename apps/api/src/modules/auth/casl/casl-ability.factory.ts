import { Injectable } from '@nestjs/common';
import { AbilityBuilder, createMongoAbility, MongoAbility } from '@casl/ability';

import { PrismaService } from '@/prisma/prisma.service';

// Subject types as string literals to avoid coupling to Prisma model classes.
// Guards and decorators reference these same literals. Add your domain subjects
// here as you create modules.
type Subjects =
  | 'User'
  | 'Organization'
  | 'Role'
  | 'Account'
  | 'Animal'
  | 'Vaccination'
  | 'LabReport'
  | 'Weight'
  | 'Medication'
  | 'Condition'
  | 'Allergy'
  | 'Document'
  | 'ShareLink'
  | 'Litter'
  | 'BreedingRecord'
  | 'HealthTest'
  | 'Reminder'
  | 'all';

type Actions = 'manage' | 'create' | 'read' | 'update' | 'delete';

export type AppAbility = MongoAbility<[Actions, Subjects]>;

export interface CaslUser {
  id: string;
  role: string; // role slug
}

/** Cache entry for a role's CASL ability. */
interface CacheEntry {
  ability: AppAbility;
  expiresAt: number;
}

/** Cache TTL in milliseconds (60 seconds). */
const CACHE_TTL_MS = 60_000;

/** The slug of the all-powerful administrator role (see seed.ts). */
const ADMIN_SLUG = 'admin';

@Injectable()
export class CaslAbilityFactory {
  private readonly cache = new Map<string, CacheEntry>();

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Build a CASL Ability instance for the given user.
   *
   * Fetches permissions from the database with a 60-second in-memory cache.
   * The administrator role short-circuits to `can('manage', 'all')`.
   */
  async createForUser(user: CaslUser): Promise<AppAbility> {
    const slug = user.role;

    // Admin short-circuit — no DB query needed.
    if (slug === ADMIN_SLUG) {
      const { can, build } = new AbilityBuilder<AppAbility>(createMongoAbility);
      can('manage', 'all');
      return build();
    }

    // Check cache.
    const cached = this.cache.get(slug);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.ability;
    }

    // Fetch from DB.
    const role = await this.prisma.role.findUnique({
      where: { slug },
      include: { permissions: { select: { action: true, subject: true } } },
    });

    const { can, build } = new AbilityBuilder<AppAbility>(createMongoAbility);

    if (role) {
      for (const perm of role.permissions) {
        can(perm.action as Actions, perm.subject as Subjects);
      }
    }
    // Unknown role → no permissions.

    const ability = build();
    this.cache.set(slug, { ability, expiresAt: Date.now() + CACHE_TTL_MS });

    return ability;
  }

  /**
   * Clear cached ability for a specific role slug, or all if none specified.
   * Call this when a role's permissions change.
   */
  clearCache(slug?: string): void {
    if (slug) {
      this.cache.delete(slug);
    } else {
      this.cache.clear();
    }
  }
}
