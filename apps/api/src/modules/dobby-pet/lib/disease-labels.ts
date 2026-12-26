/** Romanian names for the disease keys stored on `Vaccination.disease` (mirrors web `lib/constants.ts`). */
const DISEASE_LABELS: Record<string, string> = {
  rabies: 'rabie',
  distemper: 'jigodie',
  parvovirus: 'parvoviroză',
  hepatitis: 'hepatită',
  leptospirosis: 'leptospiroză',
  parainfluenza: 'parainfluenza',
  bordetella: 'bordetella',
  coronavirus: 'coronaviroză',
  borreliosis: 'boala Lyme',
  leishmaniasis: 'leishmanioză',
  panleukopenia: 'panleucopenie',
  calicivirus: 'caliciviroză',
  rhinotracheitis: 'rinotraheită',
  leukemia: 'leucemie felină',
  chlamydia: 'chlamydia',
};

/** Unknown values are returned as stored. */
export function diseaseLabel(disease: string): string {
  return DISEASE_LABELS[disease.trim().toLowerCase()] ?? disease;
}
