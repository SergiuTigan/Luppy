'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { TrendingUp, AlertTriangle } from 'lucide-react';
import { useAnimal } from '@/contexts/animal-context';
import { dobbyPet } from '@/lib/api';
import { useFetch } from '@/hooks/use-fetch';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { ProvenanceStamp } from '@/components/provenance-stamp';
import { formatDateTime } from '@/lib/format';

export default function LabReportDetailPage() {
  const { animal } = useAnimal();
  const params = useParams<{ reportId: string }>();
  const { data: report, isLoading } = useFetch(
    () => dobbyPet.animals.labReport(animal.id, params.reportId),
    [animal.id, params.reportId],
  );

  if (isLoading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!report) return null;

  const hasAnyRange = report.analytes.some((a) => a.hasRange);

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-heading text-base font-medium">{report.title}</p>
            <p className="text-sm text-muted-foreground">
              {report.labName} · {formatDateTime(report.sampledOn)}
              {report.requestedBy ? ` · solicitat de ${report.requestedBy.name}` : ''}
            </p>
          </div>
          <ProvenanceStamp provenance={report.provenance} />
        </CardContent>
      </Card>

      {!hasAnyRange && (
        <p className="text-xs text-muted-foreground">
          Acest raport nu are intervale de referință furnizate de laborator — valorile sunt
          păstrate, dar nu sunt niciodată comparate cu un interval sau marcate ca fiind în afara
          normalului.
        </p>
      )}

      <Card>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="px-4 py-2 font-medium">Analit</th>
                <th className="px-4 py-2 font-medium">Valoare</th>
                <th className="px-4 py-2 font-medium">Interval de referință</th>
                <th className="px-4 py-2 font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {report.analytes.map((a) => {
                const row = (
                  <tr key={a.id} className="hover:bg-accent/30">
                    <td className="px-4 py-2">{a.name}</td>
                    <td className="px-4 py-2 font-mono">
                      {a.valueText}
                      {a.unit ? ` ${a.unit}` : ''}
                    </td>
                    <td className="px-4 py-2 font-mono text-muted-foreground">
                      {a.refText ?? '—'}
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex items-center justify-end gap-2">
                        {a.flag === 'above' || a.flag === 'below' ? (
                          <Badge variant="destructive">
                            <AlertTriangle className="size-3" />
                            {a.flag === 'above' ? 'peste interval' : 'sub interval'}
                          </Badge>
                        ) : null}
                        {a.hasRange && (
                          <Link
                            href={`/animals/${animal.id}/lab-reports/${report.id}/analytes/${encodeURIComponent(a.name)}`}
                            className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                          >
                            <TrendingUp className="size-3.5" /> tendință
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                );
                return row;
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {report.note && <p className="text-xs text-muted-foreground">{report.note}</p>}
    </div>
  );
}
