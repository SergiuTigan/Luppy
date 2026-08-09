'use client';

import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ThemeToggle } from '@/components/theme-toggle';

// Placeholder Settings page. 'use client' because it renders the interactive
// ThemeToggle. Add your real settings sections (profile, security, etc.) here.
export default function SettingsPage() {
  return (
    <div>
      <PageHeader title="Settings" description="Manage your preferences." />
      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Choose how the app looks on this device.</CardDescription>
        </CardHeader>
        <CardContent>
          <ThemeToggle />
        </CardContent>
      </Card>
    </div>
  );
}
