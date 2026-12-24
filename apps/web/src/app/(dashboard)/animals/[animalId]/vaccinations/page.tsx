'use client';

import { useState } from 'react';
import { Syringe, AlertTriangle } from 'lucide-react';
import { useAnimal } from '@/contexts/animal-context';
import { dobbyPet } from '@/lib/api';
import { useFetch } from '@/hooks/use-fetch';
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
import { formatDate } from '@/lib/format';
import type { Vaccination } from '@/lib/types';

export default function VaccinationsPage() {
  const { animal } = useAnimal();
  const { data: vaccinations, isLoading } = useFetch(
    () => dobbyPet.animals.vaccinations(animal.id),
    [animal.id],
  );
  const [selected, setSelected] = useState<Vaccination | null>(null);

  return (
    <div className="space-y-3">
      {isLoading && (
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
                    {v.disease.join(', ')} · {formatDate(v.givenOn)}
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
                <SheetDescription>{selected.disease.join(', ')}</SheetDescription>
              </SheetHeader>
              <div className="space-y-3 px-4 pb-4 text-sm">
                {selected.flag && (
                  <Badge variant="destructive">
                    <AlertTriangle className="size-3" /> {selected.flag}
                  </Badge>
                )}
                <dl className="space-y-1.5">
                  <Row label="Producător" value={selected.manufacturer} />
                  <Row label="Lot" value={selected.batch} mono />
                  <Row label="Expiră" value={selected.expiry} />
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
