'use client';

import { Pill, Stethoscope, AlertCircle, Pencil, Plus } from 'lucide-react';
import { useAnimal } from '@/contexts/animal-context';
import { dobbyPet } from '@/lib/api';
import { useFetch } from '@/hooks/use-fetch';
import { AllergyFormDialog } from '@/components/forms/allergy-form-dialog';
import { MedicationFormDialog } from '@/components/forms/medication-form-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/empty-state';
import { ProvenanceStamp } from '@/components/provenance-stamp';
import { Badge } from '@/components/ui/badge';
import { conditionStatusLabels, medicationStatusLabels } from '@/lib/constants';
import { formatDate } from '@/lib/format';

export default function MedicationsPage() {
  const { animal } = useAnimal();
  const {
    data: medications,
    isLoading: loadingMeds,
    refetch: refetchMeds,
  } = useFetch(() => dobbyPet.animals.medications(animal.id), [animal.id]);
  const { data: conditions, isLoading: loadingConditions } = useFetch(
    () => dobbyPet.animals.conditions(animal.id),
    [animal.id],
  );
  const {
    data: allergies,
    isLoading: loadingAllergies,
    refetch: refetchAllergies,
  } = useFetch(() => dobbyPet.animals.allergies(animal.id), [animal.id]);

  const canEdit = animal.status === 'ACTIVE';

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="font-heading text-sm font-medium">Medicație</p>
          {canEdit && (
            <MedicationFormDialog
              trigger={
                <Button size="sm">
                  <Plus className="size-4" /> Adaugă
                </Button>
              }
              animalId={animal.id}
              onSaved={refetchMeds}
            />
          )}
        </div>
        {loadingMeds && !medications && <Skeleton className="h-16 w-full" />}
        {medications && medications.length === 0 && (
          <EmptyState icon={Pill} title="Nicio medicație înregistrată" />
        )}
        {medications && medications.length > 0 && (
          <Card>
            <CardContent className="divide-y p-0">
              {medications.map((m) => (
                <div key={m.id} className="flex items-center gap-3 px-4 py-3 first:pt-4 last:pb-4">
                  <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{m.name}</p>
                        <Badge variant={m.status === 'ACTIVE' ? 'success' : 'muted'}>
                          {medicationStatusLabels[m.status]}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{m.dose}</p>
                      <p className="text-xs text-muted-foreground">
                        Început {formatDate(m.startedOn)}
                        {m.reviewOn ? ` · Revizuire ${formatDate(m.reviewOn)}` : ''}
                        {m.nextDue ? ` · Următoarea doză ${formatDate(m.nextDue)}` : ''}
                      </p>
                    </div>
                    <ProvenanceStamp
                      provenance={m.provenance}
                      detail={m.recordedBy?.name}
                      size="sm"
                    />
                  </div>
                  {canEdit && m.provenance === 'OWNER' && (
                    <MedicationFormDialog
                      trigger={
                        <Button variant="ghost" size="icon-sm" aria-label="Editează medicația">
                          <Pencil />
                        </Button>
                      }
                      animalId={animal.id}
                      medication={m}
                      onSaved={refetchMeds}
                    />
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </section>

      <section className="space-y-3">
        <p className="font-heading text-sm font-medium">Afecțiuni</p>
        {loadingConditions && <Skeleton className="h-16 w-full" />}
        {conditions && conditions.length === 0 && (
          <EmptyState icon={Stethoscope} title="Nicio afecțiune înregistrată" />
        )}
        {conditions && conditions.length > 0 && (
          <Card>
            <CardContent className="divide-y p-0">
              {conditions.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 first:pt-4 last:pb-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">{c.name}</p>
                      <Badge variant="outline">{conditionStatusLabels[c.status]}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Diagnosticat {formatDate(c.diagnosedOn)}
                    </p>
                    {c.note && <p className="mt-1 text-xs text-muted-foreground">{c.note}</p>}
                  </div>
                  <ProvenanceStamp
                    provenance={c.provenance}
                    detail={c.recordedBy?.name}
                    size="sm"
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="font-heading text-sm font-medium">Alergii</p>
          {canEdit && (
            <AllergyFormDialog
              trigger={
                <Button size="sm">
                  <Plus className="size-4" /> Adaugă
                </Button>
              }
              animalId={animal.id}
              onSaved={refetchAllergies}
            />
          )}
        </div>
        {loadingAllergies && !allergies && <Skeleton className="h-16 w-full" />}
        {allergies && allergies.length === 0 && (
          <EmptyState icon={AlertCircle} title="Nicio alergie înregistrată" />
        )}
        {allergies && allergies.length > 0 && (
          <Card>
            <CardContent className="divide-y p-0">
              {allergies.map((a) => (
                <div key={a.id} className="flex items-center gap-3 px-4 py-3 first:pt-4 last:pb-4">
                  <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{a.substance}</p>
                        {a.showOnEmergencyCard && (
                          <Badge variant="destructive">card de urgență</Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">{a.reaction}</p>
                      <p className="text-xs text-muted-foreground">
                        {a.severity} · {formatDate(a.recordedOn)}
                      </p>
                    </div>
                    <ProvenanceStamp
                      provenance={a.provenance}
                      detail={a.recordedBy?.name}
                      size="sm"
                    />
                  </div>
                  {canEdit && a.provenance === 'OWNER' && (
                    <AllergyFormDialog
                      trigger={
                        <Button variant="ghost" size="icon-sm" aria-label="Editează alergia">
                          <Pencil />
                        </Button>
                      }
                      animalId={animal.id}
                      allergy={a}
                      onSaved={refetchAllergies}
                    />
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
}
