'use client';

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Pencil, Plus, Scale } from 'lucide-react';
import { useAnimal } from '@/contexts/animal-context';
import { dobbyPet } from '@/lib/api';
import { useFetch } from '@/hooks/use-fetch';
import { WeightFormDialog } from '@/components/forms/weight-form-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/empty-state';
import { ProvenanceStamp } from '@/components/provenance-stamp';
import { formatDate, formatKg } from '@/lib/format';
import type { Weight } from '@/lib/types';

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: Weight & { dateLabel: string } }[];
}) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <p className="font-medium">{point.dateLabel}</p>
      <p className="font-mono">{formatKg(point.kg)}</p>
    </div>
  );
}

export default function WeightsPage() {
  const { animal, refetch: refetchAnimal } = useAnimal();
  const {
    data: weights,
    isLoading,
    refetch,
  } = useFetch(() => dobbyPet.animals.weights(animal.id), [animal.id]);

  const canEdit = animal.status === 'ACTIVE';
  // The animal carries the current weight shown in the header.
  const handleSaved = () => {
    refetch();
    refetchAnimal();
  };
  const addWeight = canEdit && (
    <WeightFormDialog
      trigger={
        <Button size="sm">
          <Plus className="size-4" /> Adaugă
        </Button>
      }
      animalId={animal.id}
      onSaved={handleSaved}
    />
  );

  if (isLoading && !weights) return <Skeleton className="h-72 w-full" />;

  if (!weights || weights.length === 0) {
    return (
      <EmptyState
        icon={Scale}
        title="Nicio cântărire înregistrată"
        description={`Nu există încă înregistrări de greutate pentru ${animal.callName}.`}
        action={addWeight}
      />
    );
  }

  const chartData = weights.map((w) => ({ ...w, dateLabel: formatDate(w.on) }));

  return (
    <div className="space-y-4">
      <div className="flex justify-end">{addWeight}</div>
      <Card>
        <CardContent>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="dateLabel"
                  tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                  axisLine={{ stroke: 'var(--border)' }}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                  axisLine={false}
                  tickLine={false}
                  width={40}
                  domain={['dataMin - 1', 'dataMax + 1']}
                />
                <Tooltip content={<ChartTooltip />} />
                <Line
                  type="monotone"
                  dataKey="kg"
                  stroke="var(--chart-1)"
                  strokeWidth={2}
                  dot={{ r: 4, fill: 'var(--chart-1)', stroke: 'var(--card)', strokeWidth: 1.5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="divide-y p-0">
          {[...weights].reverse().map((w) => (
            <div
              key={w.id}
              className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm first:pt-4 last:pb-4"
            >
              <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-mono font-medium">{formatKg(w.kg)}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(w.on)}</p>
                  {w.note && <p className="text-xs text-muted-foreground">{w.note}</p>}
                </div>
                <ProvenanceStamp provenance={w.provenance} detail={w.recordedBy?.name} size="sm" />
              </div>
              {canEdit && w.provenance === 'OWNER' && (
                <WeightFormDialog
                  trigger={
                    <Button variant="ghost" size="icon-sm" aria-label="Editează cântărirea">
                      <Pencil />
                    </Button>
                  }
                  animalId={animal.id}
                  weight={w}
                  onSaved={handleSaved}
                />
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
