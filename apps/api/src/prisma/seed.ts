import { PrismaClient, AccountStatus } from '@prisma/client';
import * as argon2 from 'argon2';
import { seedDobbyPet } from './seed-dobby-pet';

/**
 * Production bootstrap seed — idempotent, non-destructive.
 *
 * Seeds only what the app cannot run without:
 *   1. System roles + permissions (dynamic RBAC): admin + member
 *   2. Initial admin user — ONLY if no administrator exists, from env:
 *        SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD
 *   3. Demo accounts and pets — never when NODE_ENV is production
 *   4. Default organization row — ONLY if missing (SEED_ORG_NAME, default "App")
 *
 * It never deletes data and never overwrites existing users or organizations.
 */

const prisma = new PrismaClient();

// ============================================================================
// Roles & Permissions (Dynamic RBAC)
// ============================================================================

interface SeedRole {
  name: string;
  slug: string;
  isSystem: boolean;
  description?: string;
  permissions: { action: string; subject: string }[];
}

const ROLE_DEFINITIONS: SeedRole[] = [
  {
    name: 'Administrator',
    slug: 'admin',
    isSystem: true,
    description: 'Full access — system role',
    permissions: [{ action: 'manage', subject: 'all' }],
  },
  {
    name: 'Member',
    slug: 'member',
    isSystem: true,
    description: 'Default role — minimal access',
    permissions: [
      { action: 'read', subject: 'User' },
      { action: 'read', subject: 'Organization' },
      // Dobby Pet domain — member role gets read access to all domain subjects,
      // plus create/update on what owners enter themselves and on ShareLink
      // (create a link, revoke a link).
      // Row-level scoping (which accounts/animals a member can reach) is
      // enforced in the service layer, not here — see AccountAccessService.
      { action: 'read', subject: 'Account' },
      { action: 'read', subject: 'Animal' },
      { action: 'create', subject: 'Animal' },
      { action: 'update', subject: 'Animal' },
      { action: 'read', subject: 'Vaccination' },
      { action: 'create', subject: 'Vaccination' },
      { action: 'update', subject: 'Vaccination' },
      { action: 'read', subject: 'LabReport' },
      { action: 'read', subject: 'Weight' },
      { action: 'create', subject: 'Weight' },
      { action: 'update', subject: 'Weight' },
      { action: 'read', subject: 'Medication' },
      { action: 'create', subject: 'Medication' },
      { action: 'update', subject: 'Medication' },
      { action: 'read', subject: 'Condition' },
      { action: 'read', subject: 'Allergy' },
      { action: 'create', subject: 'Allergy' },
      { action: 'update', subject: 'Allergy' },
      { action: 'read', subject: 'Document' },
      { action: 'read', subject: 'ShareLink' },
      { action: 'create', subject: 'ShareLink' },
      { action: 'update', subject: 'ShareLink' },
      { action: 'read', subject: 'Litter' },
      { action: 'read', subject: 'BreedingRecord' },
      { action: 'read', subject: 'HealthTest' },
      { action: 'read', subject: 'Reminder' },
    ],
  },
];

async function seedRoles(): Promise<Record<string, string>> {
  console.log('--- Roles ---');
  const roleIds: Record<string, string> = {}; // slug → id

  for (const r of ROLE_DEFINITIONS) {
    // Re-create permissions on every run so they stay in sync with the definitions.
    const existing = await prisma.role.findUnique({ where: { slug: r.slug } });
    if (existing) {
      await prisma.rolePermission.deleteMany({ where: { roleId: existing.id } });
    }

    const role = await prisma.role.upsert({
      where: { slug: r.slug },
      update: {
        name: r.name,
        isSystem: r.isSystem,
        description: r.description,
        permissions: { create: r.permissions },
      },
      create: {
        name: r.name,
        slug: r.slug,
        isSystem: r.isSystem,
        description: r.description,
        permissions: { create: r.permissions },
      },
    });
    roleIds[r.slug] = role.id;
    console.log(`  Upserted role: ${r.name} (${r.slug}) — ${r.permissions.length} permissions`);
  }

  return roleIds;
}

/** Creates the initial admin from env vars — only when no administrator exists. */
async function seedAdminUser(roleIds: Record<string, string>) {
  console.log('\n--- Admin user ---');

  const adminRoleId = roleIds['admin'];
  const adminExists = await prisma.user.findFirst({ where: { roleId: adminRoleId } });
  if (adminExists) {
    console.log('  Administrator already exists. Skipping.');
    return;
  }

  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) {
    console.warn(
      '  WARNING: no administrator in database and SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD not set.\n' +
        '  Set both env vars and re-run the seed to create the initial admin.',
    );
    return;
  }

  const passwordHash = await argon2.hash(password);
  const admin = await prisma.user.create({
    data: {
      email: email.trim().toLowerCase(),
      passwordHash,
      status: AccountStatus.ACTIVE,
      roleId: adminRoleId,
    },
  });
  console.log(`  Created initial admin: ${admin.email}`);
}

/** Creates the default organization row if missing. */
async function seedOrganization() {
  console.log('\n--- Organization ---');
  const existing = await prisma.organization.findFirst();
  if (existing) {
    console.log('  Organization already exists. Skipping.');
    return;
  }
  const org = await prisma.organization.create({
    data: { name: process.env.SEED_ORG_NAME ?? 'App' },
  });
  console.log(`  Created organization: ${org.name}`);
}

async function main() {
  console.log('Bootstrap seed (idempotent, non-destructive)...\n');

  const roleIds = await seedRoles();
  await seedAdminUser(roleIds);
  await seedOrganization();
  // Demo accounts have a password that is public in this repo.
  if (process.env.NODE_ENV !== 'production') await seedDobbyPet(prisma);

  console.log('\nSeeding complete!');
}

main()
  .catch((error) => {
    console.error('Seeding failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
