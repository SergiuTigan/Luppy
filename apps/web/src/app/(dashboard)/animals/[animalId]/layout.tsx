'use client';

import { useParams, usePathname } from 'next/navigation';
import Link from 'next/link';
import { AlertTriangle, Pencil } from 'lucide-react';
import { dobbyPet } from '@/lib/api';
import { useFetch } from '@/hooks/use-fetch';
import { AnimalProvider } from '@/contexts/animal-context';
import { AnimalAvatar } from '@/components/animal-avatar';
import { AnimalFormDialog } from '@/components/forms/animal-form-dialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { speciesLabels, sexLabels } from '@/lib/constants';
import { formatAge, formatDob, formatKg } from '@/lib/format';

const tabs = [
  { href: '', label: 'Fișă' },
  { href: '/vaccinations', label: 'Vaccinări' },
  { href: '/lab-reports', label: 'Analize' },
  { href: '/weights', label: 'Greutate' },
  { href: '/medications', label: 'Medicație' },
  { href: '/documents', label: 'Documente' },
  { href: '/sharing', label: 'Partajare' },
];

export default function AnimalLayout({ children }: { children: React.ReactNode }) {
  const params = useParams<{ animalId: string }>();
  const pathname = usePathname();
  const animalId = params.animalId;
  const base = `/animals/${animalId}`;

  const {
    data: animal,
    isLoading,
    error,
    refetch,
  } = useFetch(() => dobbyPet.animals.get(animalId), [animalId]);

  // Keep the page mounted while the same animal is refetched after an edit.
  if (isLoading && animal?.id !== animalId) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (error || !animal) {
    return (
      <Alert variant="destructive">
        <AlertTriangle />
        <AlertTitle>Nu am găsit acest animal</AlertTitle>
        <AlertDescription>
          {error || 'Animalul nu există sau nu face parte din contul tău.'}{' '}
          <Link href="/">Înapoi la lista de animale</Link>.
        </AlertDescription>
      </Alert>
    );
  }

  const isDeceased = animal.status === 'DECEASED';

  return (
    <AnimalProvider animal={animal} refetch={refetch}>
      <div className="space-y-4">
        {isDeceased && (
          <Alert>
            <AlertTriangle />
            <AlertTitle>Animal arhivat</AlertTitle>
            <AlertDescription>
              {animal.callName} a decedat pe {animal.deceasedOn}. Fișa este doar pentru citire.
            </AlertDescription>
          </Alert>
        )}

        <div className="flex flex-wrap items-center gap-4">
          <AnimalAvatar species={animal.species} deceased={isDeceased} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-2xl font-semibold tracking-tight">
                {animal.callName}
              </h1>
              {isDeceased && <Badge variant="muted">Decedat</Badge>}
            </div>
            <p className="text-sm text-muted-foreground">
              {animal.breed} · {speciesLabels[animal.species]} · {sexLabels[animal.sex]}
              {animal.neutered ? ' · sterilizat' : ''} · {formatAge(animal)} (n. {formatDob(animal)}
              ){animal.currentWeightKg != null ? ` · ${formatKg(animal.currentWeightKg)}` : ''}
            </p>
          </div>
          {!isDeceased && (
            <AnimalFormDialog
              trigger={
                <Button variant="outline" size="sm">
                  <Pencil className="size-3.5" /> Editează
                </Button>
              }
              animal={animal}
              onSaved={refetch}
            />
          )}
        </div>

        <nav className="-mx-1 flex gap-1 overflow-x-auto border-b pb-px">
          {tabs.map((tab) => {
            const href = `${base}${tab.href}`;
            const isActive = tab.href === '' ? pathname === base : pathname.startsWith(href);
            return (
              <Link
                key={tab.href}
                href={href}
                className={cn(
                  'shrink-0 rounded-t-md border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors',
                  isActive
                    ? 'border-primary text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>

        <div>{children}</div>
      </div>
    </AnimalProvider>
  );
}
