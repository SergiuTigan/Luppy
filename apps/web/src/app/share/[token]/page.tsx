'use client';

import { useParams } from 'next/navigation';
import {
  ShieldOff,
  Clock,
  FileQuestion,
  Syringe,
  FlaskConical,
  Pill,
  Stethoscope,
  Scale,
} from 'lucide-react';
import { dobbyPet } from '@/lib/api';
import { useFetch } from '@/hooks/use-fetch';
import { AnimalAvatar } from '@/components/animal-avatar';
import { ProvenanceStamp } from '@/components/provenance-stamp';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { APP_NAME, APP_LOGO_LETTER } from '@/lib/config';
import { speciesLabels, sexLabels } from '@/lib/constants';
import { formatAge, formatDate, formatDateTime, formatDob, formatKg } from '@/lib/format';

const scopeLabels: Record<string, string> = {
  vaccinations: 'Vaccinări',
  labs: 'Analize de laborator',
  medications: 'Medicație',
  conditions: 'Afecțiuni',
  weights: 'Greutate',
  documents: 'Documente',
  'owner notes': 'notele proprietarului',
  'contact details': 'datele de contact',
};

function scopeLabel(scope: string) {
  return scopeLabels[scope] ?? scope;
}

export default function SharedAnimalPage() {
  const params = useParams<{ token: string }>();
  const { data, isLoading } = useFetch(() => dobbyPet.share.get(params.token), [params.token]);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b px-4 py-3">
        <div className="mx-auto flex max-w-3xl items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground">
            {APP_LOGO_LETTER}
          </div>
          <span className="font-heading text-sm font-semibold">{APP_NAME}</span>
          <span className="text-xs text-muted-foreground">· fișă partajată</span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
        {isLoading && (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        )}

        {data?.state === 'not_found' && (
          <StateMessage
            icon={FileQuestion}
            title="Linkul nu a fost găsit"
            description="Verifică adresa — este posibil să fi fost copiată greșit."
          />
        )}

        {data?.state === 'revoked' && (
          <StateMessage
            icon={ShieldOff}
            title="Acest link a fost revocat"
            description="Proprietarul a revocat accesul la această fișă. Cere un link nou."
          />
        )}

        {data?.state === 'expired' && (
          <StateMessage
            icon={Clock}
            title="Acest link a expirat"
            description={
              data.expiresAt
                ? `A expirat pe ${formatDateTime(data.expiresAt)}. Cere proprietarului un link nou.`
                : 'Cere proprietarului un link nou.'
            }
          />
        )}

        {data?.state === 'valid' && data.animal && (
          <div className="space-y-6">
            <Card>
              <CardContent className="flex flex-wrap items-center gap-4">
                <AnimalAvatar species={data.animal.species} size="lg" />
                <div className="min-w-0 flex-1">
                  <h1 className="font-heading text-xl font-semibold">{data.animal.callName}</h1>
                  <p className="text-sm text-muted-foreground">
                    {data.animal.breed} · {speciesLabels[data.animal.species]} ·{' '}
                    {sexLabels[data.animal.sex]} · {formatAge(data.animal)} (n.{' '}
                    {formatDob(data.animal)})
                    {data.animal.currentWeightKg != null
                      ? ` · ${formatKg(data.animal.currentWeightKg)}`
                      : ''}
                  </p>
                  {data.animal.microchip && (
                    <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                      Microcip {data.animal.microchip}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            {data.excluded && data.excluded.length > 0 && (
              <p className="text-xs text-muted-foreground">
                Acest link nu include: {data.excluded.map(scopeLabel).join(', ')}.
              </p>
            )}

            {/* The `valid` payload nests every scoped list UNDER `animal`
                (animal.vaccinations, animal.labReports, ...), not at the top
                level — confirmed against a live GET /share/:token response. */}
            {data.animal.vaccinations && (
              <Section icon={Syringe} title="Vaccinări">
                {data.animal.vaccinations.length === 0 && <EmptyRow />}
                {data.animal.vaccinations.map((v) => (
                  <Row key={v.id}>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{v.product}</p>
                      <p className="text-xs text-muted-foreground">
                        {v.disease.join(', ')} · {formatDate(v.givenOn)}
                      </p>
                    </div>
                    <ProvenanceStamp provenance={v.provenance} size="sm" />
                  </Row>
                ))}
              </Section>
            )}

            {data.animal.labReports && (
              <Section icon={FlaskConical} title="Analize de laborator">
                {data.animal.labReports.length === 0 && <EmptyRow />}
                {data.animal.labReports.map((r) => (
                  <Row key={r.id}>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{r.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {r.labName} · {formatDateTime(r.sampledOn)}
                      </p>
                    </div>
                    <ProvenanceStamp provenance={r.provenance} size="sm" />
                  </Row>
                ))}
              </Section>
            )}

            {data.animal.medications && (
              <Section icon={Pill} title="Medicație">
                {data.animal.medications.length === 0 && <EmptyRow />}
                {data.animal.medications.map((m) => (
                  <Row key={m.id}>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{m.name}</p>
                      <p className="text-xs text-muted-foreground">{m.dose}</p>
                    </div>
                    <ProvenanceStamp provenance={m.provenance} size="sm" />
                  </Row>
                ))}
              </Section>
            )}

            {data.animal.conditions && (
              <Section icon={Stethoscope} title="Afecțiuni">
                {data.animal.conditions.length === 0 && <EmptyRow />}
                {data.animal.conditions.map((c) => (
                  <Row key={c.id}>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{c.name}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(c.diagnosedOn)}</p>
                    </div>
                    <ProvenanceStamp provenance={c.provenance} size="sm" />
                  </Row>
                ))}
              </Section>
            )}

            {data.animal.weights && (
              <Section icon={Scale} title="Greutate">
                {data.animal.weights.length === 0 && <EmptyRow />}
                {data.animal.weights.map((w, i) => (
                  <Row key={`${w.on}-${i}`}>
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-sm font-medium">{formatKg(w.kg)}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(w.on)}</p>
                    </div>
                    <ProvenanceStamp provenance={w.provenance} size="sm" />
                  </Row>
                ))}
              </Section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function StateMessage({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof ShieldOff;
  title: string;
  description: string;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 px-6 py-16 text-center">
        <div className="flex size-11 items-center justify-center rounded-full bg-muted">
          <Icon className="size-5 text-muted-foreground" />
        </div>
        <div className="space-y-1">
          <p className="font-heading text-base font-medium">{title}</p>
          <p className="mx-auto max-w-sm text-sm text-muted-foreground">{description}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function Section({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof Syringe;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2">
      <div className="flex items-center gap-1.5">
        <Icon className="size-4 text-muted-foreground" />
        <p className="font-heading text-sm font-medium">{title}</p>
      </div>
      <Card>
        <CardContent className="divide-y p-0">{children}</CardContent>
      </Card>
    </section>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="flex items-center gap-3 px-4 py-3 first:pt-4 last:pb-4">{children}</div>;
}

function EmptyRow() {
  return <p className="px-4 py-4 text-sm text-muted-foreground">Nimic de afișat.</p>;
}
