'use client';

import { LayoutDashboard, Users, Activity, TrendingUp } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

// Placeholder dashboard. Intentionally renders NO real data — wire each stat
// card to `lib/api.ts` (e.g. a `dashboard.stats()` module) when you build the
// real screen. Kept as a Client Component only to greet the signed-in user;
// a data-driven version can stay a Server Component and fetch on the server.
const stats = [
  { label: 'Total users', value: '—', icon: Users, hint: 'Connect to your API' },
  { label: 'Active sessions', value: '—', icon: Activity, hint: 'Connect to your API' },
  { label: 'Events today', value: '—', icon: LayoutDashboard, hint: 'Connect to your API' },
  { label: 'Growth', value: '—', icon: TrendingUp, hint: 'Connect to your API' },
];

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Welcome{user?.firstName ? `, ${user.firstName}` : ''}
        </h1>
        <p className="text-muted-foreground">
          This is a placeholder dashboard. Replace these cards with real data from your API.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, hint }) => (
          <Card key={label}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardDescription>{label}</CardDescription>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </div>
              <CardTitle className="text-3xl">{value}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">{hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
