'use client';

import { useParams } from 'next/navigation';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceArea,
} from 'recharts';
import { useAnimal } from '@/contexts/animal-context';
import { dobbyPet } from '@/lib/api';
import { useFetch } from '@/hooks/use-fetch';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/empty-state';
import { TrendingUp } from 'lucide-react';
import { formatDate } from '@/lib/format';
import type { AnalyteTrendPoint } from '@/lib/types';

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: AnalyteTrendPoint & { dateLabel: string } }[];
}) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <p className="font-medium">{point.dateLabel}</p>
      <p className="font-mono">
        {point.valueText}
        {point.unit ? ` ${point.unit}` : ''}
      </p>
      {point.flag === 'above' && <p className="text-destructive">peste interval</p>}
      {point.flag === 'below' && <p className="text-destructive">sub interval</p>}
    </div>
  );
}

export default function AnalyteTrendPage() {
  const { animal } = useAnimal();
  const params = useParams<{ analyte: string }>();
  const analyteName = decodeURIComponent(params.analyte);

  const { data: points, isLoading } = useFetch(
    () => dobbyPet.animals.analyteTrend(animal.id, analyteName),
    [animal.id, analyteName],
  );

  if (isLoading) return <Skeleton className="h-80 w-full" />;

  if (!points || points.length === 0) {
    return (
      <EmptyState
        icon={TrendingUp}
        title="Nu există date suficiente"
        description={`Nu există suficiente valori pentru ${analyteName} pentru a afișa o tendință.`}
      />
    );
  }

  const chartData = points.map((p) => ({ ...p, dateLabel: formatDate(p.on.slice(0, 10)) }));
  const refLow = points.find((p) => p.refLow != null)?.refLow;
  const refHigh = points.find((p) => p.refHigh != null)?.refHigh;

  return (
    <div className="space-y-4">
      <Card>
        <CardContent>
          <p className="mb-1 font-heading text-base font-medium">{analyteName}</p>
          <p className="mb-4 text-sm text-muted-foreground">
            {points.length} {points.length === 1 ? 'valoare' : 'valori'}
            {points[0].unit ? ` · ${points[0].unit}` : ''}
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                {refLow != null && refHigh != null && (
                  <ReferenceArea
                    y1={refLow}
                    y2={refHigh}
                    fill="var(--muted-foreground)"
                    fillOpacity={0.08}
                    ifOverflow="extendDomain"
                  />
                )}
                <XAxis
                  dataKey="dateLabel"
                  tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                  axisLine={{ stroke: 'var(--border)' }}
                  tickLine={false}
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
                  dataKey="value"
                  stroke="var(--chart-1)"
                  strokeWidth={2}
                  dot={(props: {
                    cx?: number;
                    cy?: number;
                    payload?: AnalyteTrendPoint;
                    key?: React.Key | null;
                  }) => {
                    const outOfRange =
                      props.payload?.flag === 'above' || props.payload?.flag === 'below';
                    return (
                      <circle
                        key={props.key ?? undefined}
                        cx={props.cx}
                        cy={props.cy}
                        r={4}
                        fill={outOfRange ? 'var(--destructive)' : 'var(--chart-1)'}
                        stroke="var(--card)"
                        strokeWidth={1.5}
                      />
                    );
                  }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          {refLow != null && refHigh != null && (
            <p className="mt-2 text-xs text-muted-foreground">
              Zona umbrită arată intervalul de referință. Poziția și direcția sunt raportate — nu
              interpretate.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
