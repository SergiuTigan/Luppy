'use client';

import Link from 'next/link';
import {
  Syringe,
  FlaskConical,
  Scale,
  Pill,
  Stethoscope,
  FileText,
  AlertTriangle,
  History,
} from 'lucide-react';
import { useAnimal } from '@/contexts/animal-context';
import { dobbyPet } from '@/lib/api';
import { useFetch } from '@/hooks/use-fetch';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/empty-state';
import { ProvenanceStamp } from '@/components/provenance-stamp';
import { Badge } from '@/components/ui/badge';
import { diseaseLabel } from '@/lib/constants';
import { formatDate, formatDob } from '@/lib/format';
import type { TimelineItem, TimelineKind } from '@/lib/types';

const kindMeta: Record<TimelineKind, { label: string; icon: typeof Syringe }> = {
  vaccination: { label: 'Vaccinare', icon: Syringe },
  labReport: { label: 'Analiză de laborator', icon: FlaskConical },
  weight: { label: 'Cântărire', icon: Scale },
  medication: { label: 'Medicație', icon: Pill },
  condition: { label: 'Afecțiune', icon: Stethoscope },
  allergy: { label: 'Alergie', icon: AlertTriangle },
  document: { label: 'Document', icon: FileText },
};

function timelineSummary(item: TimelineItem): string {
  switch (item.kind) {
    case 'vaccination':
      return [
        item.product,
        Array.isArray(item.disease) ? item.disease.map(diseaseLabel).join(', ') : null,
      ]
        .filter(Boolean)
        .join(' — ');
    case 'labReport':
      return (item.title as string) ?? 'Raport de laborator';
    case 'weight':
      return `${item.kg} kg`;
    case 'medication':
      return item.name as string;
    case 'condition':
      return item.name as string;
    case 'allergy':
      return `${item.substance} — ${item.reaction}`;
    case 'document':
      return item.filename as string;
    default:
      return '';
  }
}

function timelineHref(animalId: string, item: TimelineItem): string {
  switch (item.kind) {
    case 'vaccination':
      return `/animals/${animalId}/vaccinations`;
    case 'labReport':
      return `/animals/${animalId}/lab-reports/${item.id}`;
    case 'weight':
      return `/animals/${animalId}/weights`;
    case 'medication':
    case 'condition':
    case 'allergy':
      return `/animals/${animalId}/medications`;
    case 'document':
      return `/animals/${animalId}/documents`;
    default:
      return `/animals/${animalId}`;
  }
}

export default function AnimalOverviewPage() {
  const { animal } = useAnimal();
  const { data: timeline, isLoading } = useFetch(
    () => dobbyPet.animals.timeline(animal.id),
    [animal.id],
  );
  const { data: allergies } = useFetch(() => dobbyPet.animals.allergies(animal.id), [animal.id]);

  const emergencyAllergies = (allergies ?? []).filter((a) => a.showOnEmergencyCard);

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-1">
        <Card>
          <CardContent className="space-y-2 text-sm">
            <p className="font-heading text-sm font-medium">Detalii</p>
            <dl className="space-y-1.5">
              {animal.registeredName && (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Nume înregistrat</dt>
                  <dd className="text-right">{animal.registeredName}</dd>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Data nașterii</dt>
                <dd>{formatDob(animal)}</dd>
              </div>
              {animal.microchip && (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Microcip</dt>
                  <dd className="font-mono">{animal.microchip}</dd>
                </div>
              )}
              {animal.chipImplanted && (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Implantat</dt>
                  <dd>{formatDate(animal.chipImplanted)}</dd>
                </div>
              )}
              {animal.adopted && (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Adoptat</dt>
                  <dd>{formatDate(animal.adopted)}</dd>
                </div>
              )}
              {animal.caesareanCount != null && (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Cezariene</dt>
                  <dd>
                    {animal.caesareanCount} din {animal.caesareanLimit}
                  </dd>
                </div>
              )}
            </dl>
            {animal.note && (
              <p className="border-t pt-2 text-xs text-muted-foreground">{animal.note}</p>
            )}
            {animal.historyBefore === 'unknown' && (
              <p className="border-t pt-2 text-xs text-muted-foreground">
                Fără istoric medical înainte de adopție.
              </p>
            )}
          </CardContent>
        </Card>

        {emergencyAllergies.length > 0 && (
          <Card className="border-destructive/40">
            <CardContent className="space-y-2">
              <div className="flex items-center gap-1.5 font-heading text-sm font-medium text-destructive">
                <AlertTriangle className="size-4" /> Card de urgență
              </div>
              <ul className="space-y-2 text-sm">
                {emergencyAllergies.map((a) => (
                  <li key={a.id}>
                    <p className="font-medium">{a.substance}</p>
                    <p className="text-xs text-muted-foreground">{a.reaction}</p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>

      <div className="space-y-3 lg:col-span-2">
        <div className="flex items-center gap-1.5">
          <History className="size-4 text-muted-foreground" />
          <p className="font-heading text-sm font-medium">Cronologie</p>
        </div>

        {isLoading && (
          <div className="space-y-2">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        )}

        {timeline && timeline.length === 0 && (
          <EmptyState
            icon={History}
            title="Nicio înregistrare încă"
            description={`Nu există încă evenimente în fișa lui ${animal.callName}.`}
          />
        )}

        {timeline && timeline.length > 0 && (
          <Card>
            <CardContent className="divide-y p-0">
              {timeline.map((item) => {
                const meta = kindMeta[item.kind];
                const Icon = meta.icon;
                return (
                  <Link
                    key={`${item.kind}-${item.id}`}
                    href={timelineHref(animal.id, item)}
                    className="flex items-start gap-3 px-4 py-3 transition-colors first:pt-4 last:pb-4 hover:bg-accent/40"
                  >
                    <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-muted">
                      <Icon className="size-3.5 text-muted-foreground" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <Badge variant="outline">{meta.label}</Badge>
                        <span className="text-xs text-muted-foreground">
                          {formatDate((item.on as string)?.slice(0, 10))}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-sm">{timelineSummary(item)}</p>
                    </div>
                    {item.provenance && (
                      <ProvenanceStamp
                        provenance={item.provenance}
                        size="sm"
                        className="shrink-0"
                      />
                    )}
                  </Link>
                );
              })}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
