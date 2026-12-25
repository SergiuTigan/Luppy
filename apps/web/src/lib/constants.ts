import { AccountStatus } from '@dobby-pet/shared-types';

// Human-facing label + color maps for shared enums. These are the generic
// equivalent of "enum → UI string" tables. Add new label maps here as you add
// domain enums to `@dobby-pet/shared-types`.

export const accountStatusLabels: Record<AccountStatus, string> = {
  [AccountStatus.ACTIVE]: 'Active',
  [AccountStatus.INVITED]: 'Invited',
  [AccountStatus.LOCKED]: 'Locked',
  [AccountStatus.DISABLED]: 'Disabled',
};

// Tailwind utility classes used by <StatusBadge /> and similar UI. Colors are
// generic neutral/semantic placeholders — restyle them in your design step.
export const accountStatusColors: Record<AccountStatus, string> = {
  [AccountStatus.ACTIVE]: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  [AccountStatus.INVITED]: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  [AccountStatus.LOCKED]:
    'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
  [AccountStatus.DISABLED]: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
};

// ============================================================================
// Dobby Pet domain label / metadata maps.
// ============================================================================
import type {
  Provenance,
  Species,
  Sex,
  ConditionStatus,
  MedicationStatus,
  DocumentExtraction,
  ShareLinkStatus,
  ReminderState,
} from './types';

/**
 * The provenance stamp system — five states describing how a clinical record
 * entered Dobby Pet. Each carries a hue + a CSS border-style ("stroke") so a stamp
 * is recognizable at a glance without reading the label. Source: Dobby Pet
 * Foundations / fixtures.js `provenanceStates`.
 */
export const provenanceMeta: Record<
  Provenance,
  { label: string; meaning: string; stroke: 'solid' | 'double' | 'dotted' | 'groove' | 'dashed' }
> = {
  VET: {
    label: 'Confirmat de veterinar',
    meaning: 'Un veterinar numit a înregistrat personal această informație.',
    stroke: 'solid',
  },
  IMPORTED: {
    label: 'Importat',
    meaning: 'A ajuns dintr-un sistem al clinicii. Nicio persoană nu este numită.',
    stroke: 'double',
  },
  OCR: {
    label: 'Citit dintr-un document',
    meaning: 'Extras dintr-un scan. Pagina sursă este atașată.',
    stroke: 'dotted',
  },
  DEVICE: {
    label: 'Înregistrat de dispozitiv',
    meaning: 'Scris de un cântar sau termometru conectat.',
    stroke: 'groove',
  },
  OWNER: {
    label: 'Raportat de proprietar',
    meaning: 'Introdus manual de proprietar. Un veterinar îl poate confirma ulterior.',
    stroke: 'dashed',
  },
};

/** Tailwind classes for the stamp's hue — indigo (clinical) / plum (document) / neutral. */
export const provenanceHueClasses: Record<Provenance, string> = {
  VET: 'text-indigo-700 border-indigo-400/70 dark:text-indigo-300 dark:border-indigo-400/50',
  IMPORTED: 'text-indigo-700 border-indigo-400/70 dark:text-indigo-300 dark:border-indigo-400/50',
  OCR: 'text-fuchsia-800 border-fuchsia-400/70 dark:text-fuchsia-300 dark:border-fuchsia-400/50',
  DEVICE: 'text-stone-600 border-stone-400/70 dark:text-stone-300 dark:border-stone-400/50',
  OWNER: 'text-stone-600 border-stone-400/70 dark:text-stone-300 dark:border-stone-400/50',
};

export const speciesLabels: Record<Species, string> = {
  DOG: 'Câine',
  CAT: 'Pisică',
};

export const sexLabels: Record<Sex, string> = {
  MALE: 'Mascul',
  FEMALE: 'Femelă',
};

export const conditionStatusLabels: Record<ConditionStatus, string> = {
  MANAGED: 'Gestionat',
  MONITORED: 'Monitorizat',
};

export const medicationStatusLabels: Record<MedicationStatus, string> = {
  ACTIVE: 'Activ',
  STOPPED: 'Oprit',
};

export const documentExtractionLabels: Record<DocumentExtraction, string> = {
  COMPLETE: 'Extragere completă',
  PARTIAL: 'Extragere parțială',
  FAILED: 'Extragere eșuată',
};

export const shareScopeLabels: Record<string, string> = {
  allergies: 'Alergii',
  vaccinations: 'Vaccinări',
  labs: 'Analize de laborator',
  medications: 'Medicație',
  conditions: 'Afecțiuni',
  weights: 'Greutate',
  documents: 'Documente',
  'owner notes': 'notele proprietarului',
  'contact details': 'datele de contact',
};

export const shareLinkStatusLabels: Record<ShareLinkStatus, string> = {
  ACTIVE: 'Activ',
  EXPIRED: 'Expirat',
  REVOKED: 'Revocat',
};

export const reminderStateLabels: Record<ReminderState, string> = {
  OVERDUE: 'Restant',
  DUE: 'Scadent',
  UPCOMING: 'Viitor',
};

export const reminderStateClasses: Record<ReminderState, string> = {
  OVERDUE: 'bg-destructive/10 text-destructive',
  DUE: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  UPCOMING: 'bg-muted text-muted-foreground',
};

/** Diseases an owner can tick for a vaccine; values match the keys already in the database. */
export const vaccineDiseases: Record<Species, string[]> = {
  DOG: [
    'rabies',
    'distemper',
    'parvovirus',
    'hepatitis',
    'leptospirosis',
    'parainfluenza',
    'bordetella',
    'coronavirus',
    'borreliosis',
    'leishmaniasis',
  ],
  CAT: ['rabies', 'panleukopenia', 'calicivirus', 'rhinotracheitis', 'leukemia', 'chlamydia'],
};

const diseaseLabels: Record<string, string> = {
  rabies: 'Rabie',
  distemper: 'Jigodie',
  parvovirus: 'Parvoviroză',
  hepatitis: 'Hepatită',
  leptospirosis: 'Leptospiroză',
  parainfluenza: 'Parainfluenza',
  bordetella: 'Bordetella',
  coronavirus: 'Coronaviroză',
  borreliosis: 'Boala Lyme',
  leishmaniasis: 'Leishmanioză',
  panleukopenia: 'Panleucopenie',
  calicivirus: 'Caliciviroză',
  rhinotracheitis: 'Rinotraheită',
  leukemia: 'Leucemie felină',
  chlamydia: 'Chlamydia',
};

/** Unknown values are shown as stored. */
export function diseaseLabel(disease: string): string {
  return diseaseLabels[disease] ?? disease;
}
