import {
  PrismaClient,
  Provenance,
  DatePrecision,
  Sex,
  Species,
  PersonRole,
  AccountKind,
  ConditionStatus,
  MedicationStatus,
  DocumentExtraction,
  ShareLinkStatus,
  ReminderState,
  AccountStatus,
} from '@prisma/client';
import * as argon2 from 'argon2';
import * as fx from './dobby-pet-fixtures';

/**
 * Dobby Pet domain seed — transcribes docs/design/fixtures.js (the canonical
 * prototype data) into the database. Idempotent: skips if any Dobby Pet Account
 * already exists, so re-running `pnpm prisma:seed` after the bootstrap seed
 * never duplicates rows.
 *
 * Some fixture fields point at things that aren't Person rows — an OCR
 * vaccination's `recordedBy` is a document filename ("carnet-p2.jpg"), a
 * device weight's `by` is a scale ("clinic scale"). Those are folded into
 * `note` rather than forced into a person relation that doesn't apply.
 */

const DEMO_PASSWORD = 'dobbypet1234';

const provenanceMap: Record<string, Provenance> = {
  vet: 'VET',
  imported: 'IMPORTED',
  ocr: 'OCR',
  device: 'DEVICE',
  owner: 'OWNER',
};

const precisionMap: Record<string, DatePrecision> = { day: 'DAY', month: 'MONTH', year: 'YEAR' };

/** person id, or null + folds the raw label into `extraNote` for the caller to append. */
function resolvePersonOrNote(
  raw: string | null | undefined,
  personByFixtureId: Map<string, string>,
): { personId: string | null; extraNote: string | null } {
  if (!raw) return { personId: null, extraNote: null };
  if (personByFixtureId.has(raw)) return { personId: personByFixtureId.get(raw)!, extraNote: null };
  return { personId: null, extraNote: `Source: ${raw}` };
}

function withExtraNote(note: string | null | undefined, extra: string | null): string | null {
  if (!extra) return note ?? null;
  return note ? `${note} — ${extra}` : extra;
}

export async function seedDobbyPet(prisma: PrismaClient) {
  console.log('\n--- Dobby Pet domain ---');

  const already = await prisma.account.findFirst();
  if (already) {
    console.log('  Dobby Pet accounts already exist. Skipping domain seed.');
    return;
  }

  const memberRole = await prisma.role.findUnique({ where: { slug: 'member' } });
  if (!memberRole) throw new Error('Expected "member" role to exist — run seedRoles() first.');

  // ── Clinics & labs ──────────────────────────────────────────────
  const clinicIdByFixture = new Map<string, string>();
  for (const c of fx.clinics) {
    const row = await prisma.clinic.create({
      data: { name: c.name, city: c.city, phone: c.phone ?? null },
    });
    clinicIdByFixture.set(c.id, row.id);
  }

  const labIdByFixture = new Map<string, string>();
  for (const l of fx.labs) {
    const row = await prisma.lab.create({
      data: {
        name: l.name,
        city: l.city,
        kind: l.kind,
        clinicId: l.clinicId ? (clinicIdByFixture.get(l.clinicId) ?? null) : null,
      },
    });
    labIdByFixture.set(l.id, row.id);
  }

  // ── Reference ranges ────────────────────────────────────────────
  for (const [species, byLab] of Object.entries(fx.referenceRanges) as [string, any][]) {
    for (const [labFixtureId, tests] of Object.entries(byLab) as [string, any][]) {
      const labId = labIdByFixture.get(labFixtureId);
      if (!labId) continue;
      for (const [analyte, [low, high, unit]] of Object.entries(tests) as [
        string,
        [number | null, number | null, string],
      ][]) {
        await prisma.referenceRange.create({
          data: {
            labId,
            species: species.toUpperCase() as Species,
            analyte,
            low: low ?? null,
            high: high ?? null,
            unit: unit || null,
          },
        });
      }
    }
  }

  // ── People (+ Users for the three that log in) ──────────────────
  const roleForFixture: Record<string, PersonRole> = {
    owner: 'OWNER',
    'co-owner': 'CO_OWNER',
    vet: 'VET',
    breeder: 'BREEDER',
  };
  const loginEmailByFixture: Record<string, string> = {
    p_ana: 'ana@dobby-pet.local',
    p_marius: 'marius@dobby-pet.local',
    p_delamano: 'cristina@dobby-pet.local',
  };

  const personIdByFixture = new Map<string, string>();
  for (const p of fx.people) {
    let userId: string | null = null;
    const loginEmail = loginEmailByFixture[p.id];
    if (loginEmail) {
      const passwordHash = await argon2.hash(DEMO_PASSWORD);
      const user = await prisma.user.create({
        data: {
          email: loginEmail,
          passwordHash,
          status: 'ACTIVE' as AccountStatus,
          roleId: memberRole.id,
        },
      });
      userId = user.id;
    }
    const row = await prisma.person.create({
      data: {
        userId,
        name: p.name,
        role: roleForFixture[p.role]!,
        email: p.email ?? null,
        phone: (p as any).phone ?? null,
        city: (p as any).city ?? null,
        regNo: (p as any).regNo ?? null,
        clinicId: (p as any).clinicId ? (clinicIdByFixture.get((p as any).clinicId) ?? null) : null,
      },
    });
    personIdByFixture.set(p.id, row.id);
  }

  // ── Accounts (skip a_ionescu — "no account", vet arrives via share link only) ──
  const accountIdByFixture = new Map<string, string>();
  for (const a of fx.accounts) {
    if (a.kind === 'vet-link') continue;
    const row = await prisma.account.create({
      data: {
        kind: a.kind.toUpperCase().replace('-', '_') as AccountKind,
        holderId: personIdByFixture.get(a.holder)!,
        kennelName: (a as any).kennelName ?? null,
        kennelPrefix: (a as any).kennelPrefix ?? null,
        createdAt: a.createdAt ? new Date(a.createdAt) : null,
        note: a.note ?? null,
      },
    });
    accountIdByFixture.set(a.id, row.id);
    for (const memberFixtureId of a.members) {
      await prisma.accountMember.create({
        data: { accountId: row.id, personId: personIdByFixture.get(memberFixtureId)! },
      });
    }
  }

  // ── Animals ──────────────────────────────────────────────────────
  const animalIdByFixture = new Map<string, string>();
  for (const an of fx.animals) {
    const accountId = accountIdByFixture.get(an.accountId);
    if (!accountId) continue; // e.g. would-be orphans; none in this fixture set
    const row = await prisma.animal.create({
      data: {
        accountId,
        callName: an.callName,
        registeredName: (an as any).registeredName ?? null,
        species: an.species.toUpperCase() as Species,
        breed: an.breed,
        sex: an.sex.toUpperCase() as Sex,
        neutered: !!an.neutered,
        dobValue: an.dob.value,
        dobPrecision: precisionMap[an.dob.precision]!,
        dobEstimated: !!an.dob.estimated,
        adopted: (an as any).adopted ?? null,
        historyBefore: (an as any).historyBefore ?? null,
        microchip: an.microchip ?? null,
        chipImplanted: an.chipImplanted ?? null,
        currentWeightKg: an.currentWeightKg ?? null,
        currentWeightOn: an.currentWeightOn ?? null,
        status: an.status === 'deceased' ? 'DECEASED' : 'ACTIVE',
        deceasedOn: (an as any).deceasedOn ?? null,
        caesareanCount: (an as any).caesareanCount ?? null,
        caesareanLimit: (an as any).caesareanLimit ?? null,
        note: an.note ?? null,
      },
    });
    animalIdByFixture.set(an.id, row.id);
  }

  // ── Vaccinations ─────────────────────────────────────────────────
  for (const v of fx.vaccinations) {
    const { personId, extraNote } = resolvePersonOrNote(v.recordedBy, personIdByFixture);
    await prisma.vaccination.create({
      data: {
        animalId: animalIdByFixture.get(v.animalId)!,
        disease: v.disease,
        product: v.product,
        manufacturer: v.manufacturer,
        batch: v.batch,
        expiry: v.expiry,
        givenOn: v.givenOn,
        datePrecision: precisionMap[v.datePrecision] ?? 'DAY',
        site: (v as any).site ?? null,
        courseRole: (v as any).courseRole ?? null,
        validUntil: (v as any).validUntil ?? null,
        provenance: provenanceMap[v.provenance]!,
        recordedById: personId,
        clinicId: (v as any).clinicId ? (clinicIdByFixture.get((v as any).clinicId) ?? null) : null,
        flag: (v as any).flag ?? null,
        note: withExtraNote((v as any).note, extraNote),
      },
    });
  }

  // ── Lab reports + analytes ──────────────────────────────────────
  for (const lr of fx.labReports) {
    const { personId, extraNote } = resolvePersonOrNote(lr.requestedBy, personIdByFixture);
    const report = await prisma.labReport.create({
      data: {
        animalId: animalIdByFixture.get(lr.animalId)!,
        labId: labIdByFixture.get(lr.labId)!,
        sampledOn: lr.sampledOn,
        title: lr.title,
        requestedById: personId,
        provenance: provenanceMap[lr.provenance]!,
        documentId: null, // linked after documents are created, see below
        note: withExtraNote((lr as any).note, extraNote),
      },
    });
    for (const a of lr.analytes) {
      const noRange = a.flag === 'no-range';
      await prisma.labAnalyte.create({
        data: {
          labReportId: report.id,
          name: a.name,
          value: a.value ?? null,
          unit: a.unit ?? null,
          refLow: a.ref?.[0] ?? null,
          refHigh: a.ref?.[1] ?? null,
          hasRange: !noRange && (a.ref?.[0] != null || a.ref?.[1] != null),
          flag: noRange ? null : (a.flag ?? null),
        },
      });
    }
  }

  // ── Weights ──────────────────────────────────────────────────────
  for (const w of fx.weights) {
    const { personId, extraNote } = resolvePersonOrNote(w.by, personIdByFixture);
    await prisma.weight.create({
      data: {
        animalId: animalIdByFixture.get(w.animalId)!,
        on: w.on,
        kg: w.kg,
        provenance: provenanceMap[w.provenance]!,
        recordedById: personId,
        note: withExtraNote((w as any).note, extraNote),
      },
    });
  }

  // ── Conditions, allergies, medications ──────────────────────────
  const conditionIdByFixture = new Map<string, string>();
  for (const c of fx.conditions) {
    const { personId, extraNote } = resolvePersonOrNote(c.by, personIdByFixture);
    const row = await prisma.condition.create({
      data: {
        animalId: animalIdByFixture.get(c.animalId)!,
        name: c.name,
        diagnosedOn: c.diagnosedOn,
        status: c.status.toUpperCase() as ConditionStatus,
        provenance: provenanceMap[c.provenance]!,
        recordedById: personId,
        note: withExtraNote(c.note, extraNote),
      },
    });
    conditionIdByFixture.set(c.id, row.id);
  }

  for (const al of fx.allergies) {
    const { personId, extraNote } = resolvePersonOrNote(al.by, personIdByFixture);
    await prisma.allergy.create({
      data: {
        animalId: animalIdByFixture.get(al.animalId)!,
        substance: al.substance,
        reaction: al.reaction,
        severity: al.severity,
        recordedOn: al.recordedOn,
        provenance: provenanceMap[al.provenance]!,
        recordedById: personId,
        showOnEmergencyCard: !!al.showOnEmergencyCard,
      },
    });
    if (extraNote) console.log(`  (allergy ${al.id}: ${extraNote})`);
  }

  for (const m of fx.medications) {
    const { personId, extraNote } = resolvePersonOrNote(m.by, personIdByFixture);
    await prisma.medication.create({
      data: {
        animalId: animalIdByFixture.get(m.animalId)!,
        name: m.name,
        activeIngredient: m.activeIngredient ?? null,
        dose: m.dose,
        startedOn: m.startedOn,
        reviewOn: (m as any).reviewOn ?? null,
        nextDue: (m as any).nextDue ?? null,
        status: m.status.toUpperCase() as MedicationStatus,
        provenance: provenanceMap[m.provenance]!,
        recordedById: personId,
        conditionId: (m as any).conditionId
          ? (conditionIdByFixture.get((m as any).conditionId) ?? null)
          : null,
      },
    });
    if (extraNote) console.log(`  (medication ${m.id}: ${extraNote})`);
  }

  // ── Documents (create first so lab reports can link back) ───────
  const documentIdByFixture = new Map<string, string>();
  for (const d of fx.documents) {
    const row = await prisma.document.create({
      data: {
        animalId: animalIdByFixture.get(d.animalId)!,
        filename: d.filename,
        kind: d.kind,
        pages: d.pages,
        sizeKb: d.sizeKb,
        addedOn: d.addedOn,
        extraction: d.extraction.toUpperCase() as DocumentExtraction,
        recordsCreated: d.recordsCreated,
        confidence: d.confidence ?? null,
        failureReason: (d as any).failureReason ?? null,
        note: d.note ?? null,
      },
    });
    documentIdByFixture.set(d.id, row.id);
  }
  for (const lr of fx.labReports) {
    if (!lr.documentId) continue;
    const documentId = documentIdByFixture.get(lr.documentId);
    if (!documentId) continue;
    await prisma.labReport.updateMany({
      where: { animalId: animalIdByFixture.get(lr.animalId), sampledOn: lr.sampledOn },
      data: { documentId },
    });
  }

  // ── Share links (sl_household skipped: AccountMember already grants
  //     Radu full access, which is exactly what that fixture row documents) ──
  const clinicByFixtureForShare = clinicIdByFixture;
  for (const sl of fx.shareLinks) {
    if (sl.animalId === 'all') continue;
    await prisma.shareLink.create({
      data: {
        animalId: animalIdByFixture.get(sl.animalId)!,
        createdById: personIdByFixture.get(sl.createdBy)!,
        createdAt: sl.createdAt,
        expiresAt: (sl as any).expiresAt ?? null,
        status: sl.status.toUpperCase() as ShareLinkStatus,
        openedById: (sl as any).openedBy
          ? (personIdByFixture.get((sl as any).openedBy) ?? null)
          : null,
        openedAt: (sl as any).openedAt ?? null,
        scopes: (sl as any).scopes ?? [],
        excluded: (sl as any).excluded ?? [],
        grantedToClinicId:
          (sl as any).grantedTo && clinicByFixtureForShare.has((sl as any).grantedTo)
            ? clinicByFixtureForShare.get((sl as any).grantedTo)!
            : null,
        kind: (sl as any).kind ?? null,
        note: sl.note ?? null,
      },
    });
  }

  // ── Litter + puppies (weights are pre-computed by fixtures.ts at import) ──
  const litterAccountId = accountIdByFixture.get(fx.litter.accountId)!;
  const litterRow = await prisma.litter.create({
    data: {
      accountId: litterAccountId,
      damId: animalIdByFixture.get(fx.litter.damId)!,
      sireId: animalIdByFixture.get(fx.litter.sireId)!,
      whelpedOn: fx.litter.whelpedOn,
      delivery: fx.litter.delivery,
      liveBorn: fx.litter.liveBorn,
      stillborn: fx.litter.stillborn,
      weighingSchedule: fx.litter.weighingSchedule,
      corridorLowerAtBirth: fx.litter.corridor.lowerAtBirth,
      corridorLowerPerDay: fx.litter.corridor.lowerPerDay,
      corridorUpperAtBirth: fx.litter.corridor.upperAtBirth,
      corridorUpperPerDay: fx.litter.corridor.upperPerDay,
      note: fx.litter.note ?? null,
    },
  });
  for (const p of fx.litter.puppies) {
    const puppyRow = await prisma.puppy.create({
      data: {
        litterId: litterRow.id,
        letter: p.letter,
        collar: p.collar,
        collarEn: p.collarEn,
        collarHex: p.collarHex,
        sex: p.sex === 'M' ? 'MALE' : 'FEMALE',
        birthG: p.birthG,
        microchip: p.microchip ?? null,
        chipNote: p.chipNote ?? null,
        flagged: !!p.flagged,
        status: p.status,
      },
    });
    for (const w of p.weights) {
      await prisma.puppyWeight.create({
        data: { puppyId: puppyRow.id, day: w.day, on: w.on, g: w.g },
      });
    }
  }

  // ── Breeding records ─────────────────────────────────────────────
  for (const br of fx.breedingRecords) {
    const { personId, extraNote } = resolvePersonOrNote(br.by, personIdByFixture);
    await prisma.breedingRecord.create({
      data: {
        animalId: animalIdByFixture.get(br.animalId)!,
        on: br.on,
        event: br.event,
        detail: br.detail,
        provenance: provenanceMap[br.provenance]!,
        recordedById: personId,
        caesarean: !!br.caesarean,
        note: withExtraNote((br as any).note, extraNote),
      },
    });
  }

  // ── Health tests ─────────────────────────────────────────────────
  for (const ht of fx.healthTests) {
    await prisma.healthTest.create({
      data: {
        animalId: animalIdByFixture.get(ht.animalId)!,
        test: ht.test,
        result: ht.result,
        on: ht.on,
        body: ht.body,
        note: (ht as any).note ?? null,
      },
    });
  }

  // ── Reminders ─────────────────────────────────────────────────────
  for (const rem of fx.reminders) {
    await prisma.reminder.create({
      data: {
        animalId: animalIdByFixture.get(rem.animalId)!,
        what: rem.what,
        state: rem.state.toUpperCase() as ReminderState,
        days: rem.days,
        dueOn: rem.dueOn,
        fromRef: rem.from ?? null,
      },
    });
  }

  console.log(
    `  Seeded ${fx.animals.length} animals, ${fx.vaccinations.length} vaccinations, ${fx.labReports.length} lab reports,`,
  );
  console.log(
    `  ${fx.weights.length} weights, ${fx.litter.puppies.length} puppies, ${fx.reminders.length} reminders.`,
  );
  console.log(
    `  Demo logins (password "${DEMO_PASSWORD}"): ${Object.values(loginEmailByFixture).join(', ')}`,
  );
}
