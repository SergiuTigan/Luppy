'use client';

import { useState } from 'react';
import { Syringe, AlertTriangle, Pencil, Plus } from 'lucide-react';
import { useAnimal } from '@/contexts/animal-context';
import { dobbyPet } from '@/lib/api';
import { useFetch } from '@/hooks/use-fetch';
import { VaccinationFormDialog } from '@/components/forms/vaccination-form-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/empty-state';
import { ProvenanceStamp } from '@/components/provenance-stamp';
import { Badge } from '@/components/ui/badge';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { diseaseLabel } from '@/lib/constants';
import { formatDate } from '@/lib/format';
import type { Vaccination } from '@/lib/types';

export default function VaccinationsPage() {
  const { animal } = useAnimal();
  const {
    data: vaccinations,
    isLoading,
    refetch,
  } = useFetch(() => dobbyPet.animals.vaccinations(animal.id), [animal.id]);
  const [selected, setSelected] = useState<Vaccination | null>(null);

  const canEdit = animal.status === 'ACTIVE';

  return (
    <div className="space-y-3">
      {canEdit && (
        <div className="flex justify-end">
          <VaccinationFormDialog
            trigger={
              <Button size="sm">
                <Plus className="size-4" /> Adaugă
              </Button>
            }
            animal={animal}
            onSaved={refetch}
          />
        </div>
      )}

      {isLoading && !vaccinations && (
        <div className="space-y-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      )}

      {vaccinations && vaccinations.length === 0 && (
        <EmptyState icon={Syringe} title="Niciun vaccin înregistrat" />
      )}

      {vaccinations && vaccinations.length > 0 && (
        <Card>
          <CardContent className="divide-y p-0">
            {vaccinations.map((v) => (
              <button
                key={v.id}
                onClick={() => setSelected(v)}
                className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-left transition-colors first:pt-4 last:pb-4 hover:bg-accent/40"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{v.product}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {v.disease.map(diseaseLabel).join(', ')} · {formatDate(v.givenOn)}
                    {v.courseRole ? ` · ${v.courseRole}` : ''}
                  </p>
                </div>
                {v.flag && (
                  <Badge variant="destructive" className="shrink-0">
                    <AlertTriangle className="size-3" /> {v.flag}
                  </Badge>
                )}
                <ProvenanceStamp provenance={v.provenance} size="sm" className="shrink-0" />
              </button>
            ))}
          </CardContent>
        </Card>
      )}

      <Sheet open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <SheetContent>
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle>{selected.product}</SheetTitle>
                <SheetDescription>{selected.disease.map(diseaseLabel).join(', ')}</SheetDescription>
              </SheetHeader>
              <div className="space-y-3 px-4 pb-4 text-sm">
                {selected.flag && (
                  <Badge variant="destructive">
                    <AlertTriangle className="size-3" /> {selected.flag}
                  </Badge>
                )}
                <dl className="space-y-1.5">
                  {selected.manufacturer && (
                    <Row label="Producător" value={selected.manufacturer} />
                  )}
                  {selected.batch && <Row label="Lot" value={selected.batch} mono />}
                  {selected.expiry && <Row label="Expiră" value={selected.expiry} />}
                  <Row label="Administrat" value={formatDate(selected.givenOn)} />
                  {selected.site && <Row label="Loc administrare" value={selected.site} />}
                  {selected.courseRole && <Row label="Rol în schemă" value={selected.courseRole} />}
                  {selected.validUntil && (
                    <Row label="Valabil până la" value={formatDate(selected.validUntil)} />
                  )}
                  {/* clinicId is a raw FK — the API doesn't resolve it to a clinic name. */}
                </dl>
                <div className="border-t pt-3">
                  <ProvenanceStamp
                    provenance={selected.provenance}
                    detail={selected.recordedBy?.name}
                  />
                </div>
                {selected.note && (
                  <p className="border-t pt-3 text-xs text-muted-foreground">{selected.note}</p>
                )}
                {canEdit && selected.provenance === 'OWNER' && (
                  <VaccinationFormDialog
                    trigger={
                      <Button variant="outline" size="sm">
                        <Pencil className="size-3.5" /> Editează
                      </Button>
                    }
                    animal={animal}
                    vaccination={selected}
                    onSaved={(saved) => {
                      setSelected(saved);
                      refetch();
                    }}
                  />
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={mono ? 'font-mono' : ''}>{value}</dd>
    </div>
  );
}
