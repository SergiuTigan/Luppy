'use client';

import Link from 'next/link';
import { PawPrint, Archive, AlertCircle } from 'lucide-react';
import { dobbyPet } from '@/lib/api';
import { useFetch } from '@/hooks/use-fetch';
import { PageHeader } from '@/components/page-header';
import { AnimalAvatar } from '@/components/animal-avatar';
import { EmptyState } from '@/components/empty-state';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { speciesLabels, reminderStateLabels, reminderStateClasses } from '@/lib/constants';
import { formatDate, formatKg } from '@/lib/format';
import type { AnimalSummary } from '@/lib/types';

// `Account.animals`/`archivedAnimals` (from `GET /account/me`) are a lean
// summary — no dob field is included there (confirmed live), so no age is
// shown here. The full birthdate lives on `GET /animals/:id`, shown once you
// open the animal.
function AnimalCard({ animal, archived }: { animal: AnimalSummary; archived?: boolean }) {
  return (
    <Link href={`/animals/${animal.id}`} className="block">
      <Card className="h-full transition-colors hover:bg-accent/40">
        <CardContent className="flex items-center gap-3">
          <AnimalAvatar species={animal.species} deceased={archived} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="truncate font-heading text-sm font-medium">{animal.callName}</p>
              {archived && (
                <Badge variant="muted">
                  <Archive className="size-3" /> Decedat
                </Badge>
              )}
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {animal.breed} · {speciesLabels[animal.species]}
            </p>
          </div>
          {animal.currentWeightKg != null && (
            <span className="shrink-0 font-mono text-sm text-muted-foreground">
              {formatKg(animal.currentWeightKg)}
            </span>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}

export default function HouseholdPage() {
  const { data: account, isLoading, error } = useFetch(() => dobbyPet.account.me(), []);
  const { data: reminders } = useFetch(() => dobbyPet.reminders.list(), []);
  const holderName = account?.members.find((m) => m.personId === account.holderId)?.name;

  return (
    <div>
      <PageHeader
        title="Animalele mele"
        description={holderName ? `Contul lui ${holderName}` : 'Se încarcă...'}
      />

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {isLoading && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      )}

      {reminders && reminders.length > 0 && account && (
        <Card className="mb-6">
          <CardContent className="space-y-2">
            <p className="font-heading text-sm font-medium">Mementouri</p>
            <ul className="divide-y">
              {reminders.map((r) => {
                const animalName = account.animals.find((a) => a.id === r.animalId)?.callName;
                return (
                  <li key={r.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <div className="min-w-0">
                      <p className="truncate">
                        {r.what}
                        {animalName && (
                          <>
                            {' '}
                            ·{' '}
                            <Link href={`/animals/${r.animalId}`} className="hover:underline">
                              {animalName}
                            </Link>
                          </>
                        )}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        Scadent {formatDate(r.dueOn)}
                      </p>
                    </div>
                    <Badge className={reminderStateClasses[r.state]}>
                      {reminderStateLabels[r.state]} · {r.days} zile
                    </Badge>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      )}

      {account && account.animals.length === 0 && account.archivedAnimals.length === 0 && (
        <EmptyState
          icon={PawPrint}
          title="Niciun animal încă"
          description="Contul tău nu are niciun animal înregistrat. Adăugarea unui animal nu este încă disponibilă în această versiune."
        />
      )}

      {account && account.animals.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {account.animals.map((animal) => (
            <AnimalCard key={animal.id} animal={animal} />
          ))}
        </div>
      )}

      {account && account.archivedAnimals.length > 0 && (
        <div className="mt-6">
          <p className="mb-2 text-sm font-medium text-muted-foreground">Animale arhivate</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {account.archivedAnimals.map((animal) => (
              <AnimalCard key={animal.id} animal={animal} archived />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
