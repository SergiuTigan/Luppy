'use client';

import Link from 'next/link';
import { Baby, ChevronRight } from 'lucide-react';
import { dobbyPet } from '@/lib/api';
import { useFetch } from '@/hooks/use-fetch';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/empty-state';
import { formatDate } from '@/lib/format';

export default function LittersPage() {
  const { data: litters, isLoading } = useFetch(() => dobbyPet.litters.list(), []);
  // Neither /litters nor /litters/:id resolves damId/sireId to a nested
  // Animal (confirmed live) — resolve display names from the account's own
  // animal list instead.
  const { data: animals } = useFetch(() => dobbyPet.animals.list(), []);
  const nameOf = (id: string) => animals?.find((a) => a.id === id)?.callName ?? '—';

  return (
    <div>
      <PageHeader title="Litere" description="Cuiburile din crescătoria ta." />

      {isLoading && <Skeleton className="h-20 w-full" />}

      {litters && litters.length === 0 && (
        <EmptyState
          icon={Baby}
          title="Nicio litate înregistrată"
          description="Litrele active vor apărea aici, cu greutățile puilor actualizate zilnic."
        />
      )}

      {litters && litters.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {litters.map((litter) => (
            <Link key={litter.id} href={`/litters/${litter.id}`}>
              <Card className="h-full transition-colors hover:bg-accent/40">
                <CardContent className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-heading text-sm font-medium">
                      {nameOf(litter.damId)} × {nameOf(litter.sireId)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Fătați {formatDate(litter.whelpedOn)} · {litter.liveBorn} pui vii
                      {litter.puppyCount != null ? ` · ${litter.puppyCount} pui` : ''}
                    </p>
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
