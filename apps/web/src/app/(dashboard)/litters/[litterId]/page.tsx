'use client';

import { useParams } from 'next/navigation';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { AlertTriangle, TrendingUp } from 'lucide-react';
import { dobbyPet } from '@/lib/api';
import { useFetch } from '@/hooks/use-fetch';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/empty-state';
import { Badge } from '@/components/ui/badge';
import { sexLabels } from '@/lib/constants';
import { formatDate, formatGrams } from '@/lib/format';
import type { Litter, Puppy } from '@/lib/types';

// `GET /litters/:id` only gives raw per-day weigh-ins (id/day/on/g) — it does
// NOT precompute current weight / 24h / 48h change / daily rate the way the
// design fixtures do (confirmed against a live response). Derive them here
// from the puppy's own `weights`, by day number rather than array position so
// a missed weigh-in doesn't silently misalign the 24h/48h comparison.
function puppyStats(puppy: Puppy, dayToday: number) {
  const byDay = new Map(puppy.weights.map((w) => [w.day, w.g]));
  const currentG = byDay.get(dayToday) ?? null;
  const g24 = byDay.get(dayToday - 1);
  const g48 = byDay.get(dayToday - 2);
  return {
    currentG,
    change24hG: currentG != null && g24 != null ? currentG - g24 : null,
    change48hG: currentG != null && g48 != null ? currentG - g48 : null,
    ratePerDayG:
      currentG != null && dayToday > 0
        ? Math.round(((currentG - puppy.birthG) / dayToday) * 10) / 10
        : null,
  };
}

function buildChartData(litter: Litter, puppies: Puppy[], dayToday: number) {
  const days = Array.from({ length: dayToday + 1 }, (_, d) => d);
  return days.map((day) => {
    const low = litter.corridor.lowerAtBirth + litter.corridor.lowerPerDay * day;
    const high = litter.corridor.upperAtBirth + litter.corridor.upperPerDay * day;
    const row: Record<string, number | string | [number, number]> = {
      day,
      corridor: [low, high],
    };
    for (const puppy of puppies) {
      const point = puppy.weights.find((w) => w.day === day);
      if (point) row[puppy.id] = point.g;
    }
    return row;
  });
}

export default function LitterDetailPage() {
  const params = useParams<{ litterId: string }>();
  const { data: litter, isLoading } = useFetch(
    () => dobbyPet.litters.get(params.litterId),
    [params.litterId],
  );

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!litter) return null;

  return <LitterDetailContent litter={litter} />;
}

// Split out so the dam/sire lookups only fire once the litter (and its
// damId/sireId) is known — /litters/:id doesn't resolve them to nested
// Animal objects (confirmed live), just raw FKs.
function LitterDetailContent({ litter }: { litter: Litter }) {
  const { data: dam } = useFetch(() => dobbyPet.animals.get(litter.damId), [litter.damId]);
  const { data: sire } = useFetch(() => dobbyPet.animals.get(litter.sireId), [litter.sireId]);

  const puppies = litter.puppies ?? [];
  const hasWeights = puppies.some((p) => p.weights.length > 0);
  const dayToday = hasWeights
    ? Math.max(0, ...puppies.flatMap((p) => p.weights.map((w) => w.day)))
    : 0;
  const chartData = hasWeights ? buildChartData(litter, puppies, dayToday) : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${dam?.callName ?? '…'} × ${sire?.callName ?? '…'}`}
        description={`Fătați ${formatDate(litter.whelpedOn)} · ${litter.delivery === 'natural' ? 'naștere naturală' : litter.delivery} · ${litter.liveBorn} pui vii${litter.stillborn ? `, ${litter.stillborn} pierduți` : ''}${hasWeights ? ` · ziua ${dayToday}` : ''} · cântărire ${litter.weighingSchedule}`}
      />

      <section className="space-y-3">
        <div className="flex items-center gap-1.5">
          <TrendingUp className="size-4 text-muted-foreground" />
          <p className="font-heading text-sm font-medium">Curba de creștere</p>
        </div>

        {!hasWeights ? (
          <EmptyState
            icon={TrendingUp}
            title="Fără date de creștere încă"
            description="Cântăririle vor apărea aici pe măsură ce sunt înregistrate."
          />
        ) : (
          <Card>
            <CardContent>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={chartData}
                    margin={{ top: 8, right: 12, bottom: 0, left: -12 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="day"
                      tickFormatter={(d) => `z${d}`}
                      tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                      axisLine={{ stroke: 'var(--border)' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                      axisLine={false}
                      tickLine={false}
                      width={44}
                      unit="g"
                    />
                    <Tooltip
                      labelFormatter={(d) => `Ziua ${d}`}
                      formatter={(value: unknown, name: unknown) => {
                        if (name === 'corridor') return ['', ''];
                        const puppy = puppies.find((p) => p.id === name);
                        const label = puppy ? `${puppy.letter} · ${puppy.collar}` : String(name);
                        return [`${value} g`, label];
                      }}
                      contentStyle={{
                        background: 'var(--popover)',
                        border: '1px solid var(--border)',
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Area
                      dataKey="corridor"
                      stroke="none"
                      fill="var(--muted-foreground)"
                      fillOpacity={0.1}
                      isAnimationActive={false}
                    />
                    {puppies.map((puppy) => (
                      <Line
                        key={puppy.id}
                        type="monotone"
                        dataKey={puppy.id}
                        name={puppy.id}
                        stroke={puppy.collarHex}
                        strokeWidth={puppy.flagged ? 2.5 : 1.5}
                        dot={false}
                        connectNulls
                      />
                    ))}
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Zona umbrită arată intervalul de creștere așteptat. Fiecare linie este colorată după
                zgarda purtată de pui.
              </p>
            </CardContent>
          </Card>
        )}
      </section>

      <section className="space-y-3">
        <p className="font-heading text-sm font-medium">Cântărire pui</p>
        <Card>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="px-4 py-2 font-medium">Pui</th>
                  <th className="px-4 py-2 font-medium">Sex</th>
                  <th className="px-4 py-2 font-medium">Naștere</th>
                  <th className="px-4 py-2 font-medium">Acum</th>
                  <th className="px-4 py-2 font-medium">24h</th>
                  <th className="px-4 py-2 font-medium">48h</th>
                  <th className="px-4 py-2 font-medium">Ritm/zi</th>
                  <th className="px-4 py-2 font-medium">Stare</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {puppies.map((puppy) => {
                  const stats = puppyStats(puppy, dayToday);
                  return (
                    <tr key={puppy.id} className={puppy.flagged ? 'bg-destructive/5' : ''}>
                      <td className="px-4 py-2">
                        <span className="flex items-center gap-1.5 font-medium">
                          <span
                            className="inline-block size-2.5 shrink-0 rounded-full ring-1 ring-black/10"
                            style={{ backgroundColor: puppy.collarHex }}
                          />
                          {puppy.letter} · {puppy.collar}
                        </span>
                      </td>
                      <td className="px-4 py-2">{sexLabels[puppy.sex]}</td>
                      <td className="px-4 py-2 font-mono">{formatGrams(puppy.birthG)}</td>
                      <td className="px-4 py-2 font-mono">
                        {stats.currentG != null ? formatGrams(stats.currentG) : '—'}
                      </td>
                      <td className="px-4 py-2 font-mono">
                        {stats.change24hG != null
                          ? `${stats.change24hG >= 0 ? '+' : ''}${stats.change24hG} g`
                          : '—'}
                      </td>
                      <td className="px-4 py-2 font-mono">
                        {stats.change48hG != null
                          ? `${stats.change48hG >= 0 ? '+' : ''}${stats.change48hG} g`
                          : '—'}
                      </td>
                      <td className="px-4 py-2 font-mono">
                        {stats.ratePerDayG != null ? `${stats.ratePerDayG} g` : '—'}
                      </td>
                      <td className="px-4 py-2">
                        {puppy.flagged ? (
                          <Badge variant="destructive">
                            <AlertTriangle className="size-3" /> {puppy.status}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">{puppy.status}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
