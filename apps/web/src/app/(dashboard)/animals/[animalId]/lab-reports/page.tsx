'use client';

import Link from 'next/link';
import { FlaskConical, ChevronRight } from 'lucide-react';
import { useAnimal } from '@/contexts/animal-context';
import { dobbyPet } from '@/lib/api';
import { useFetch } from '@/hooks/use-fetch';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/empty-state';
import { ProvenanceStamp } from '@/components/provenance-stamp';
import { formatDateTime } from '@/lib/format';

export default function LabReportsPage() {
  const { animal } = useAnimal();
  const { data: reports, isLoading } = useFetch(
    () => dobbyPet.animals.labReports(animal.id),
    [animal.id],
  );

  return (
    <div className="space-y-3">
      {isLoading && (
        <div className="space-y-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      )}

      {reports && reports.length === 0 && (
        <EmptyState icon={FlaskConical} title="Nicio analiză de laborator înregistrată" />
      )}

      {reports && reports.length > 0 && (
        <Card>
          <CardContent className="divide-y p-0">
            {reports.map((r) => (
              <Link
                key={r.id}
                href={`/animals/${animal.id}/lab-reports/${r.id}`}
                className="flex items-center gap-3 px-4 py-3 transition-colors first:pt-4 last:pb-4 hover:bg-accent/40"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{r.title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {r.labName} · {formatDateTime(r.sampledOn)}
                    {r.analyteCount ? ` · ${r.analyteCount} analize` : ''}
                  </p>
                </div>
                <ProvenanceStamp provenance={r.provenance} size="sm" className="shrink-0" />
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
