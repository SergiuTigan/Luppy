import type { Metadata } from 'next';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Users',
};

// Placeholder Users page. Build the real table by fetching `users.list()` from
// `lib/api.ts`. If you fetch on the client, make this a Client Component and
// load data in an effect (or adopt a data-fetching library); if your API uses
// cookie auth you can fetch in this Server Component directly.
export default function UsersPage() {
  return (
    <div>
      <PageHeader title="Users" description="Manage the people in your workspace." />
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          No users to show yet. Wire this page up to <code>users.list()</code> in{' '}
          <code>src/lib/api.ts</code>.
        </CardContent>
      </Card>
    </div>
  );
}
