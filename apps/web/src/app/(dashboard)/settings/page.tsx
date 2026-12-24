'use client';

import { toast } from 'sonner';
import { Users } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ThemeToggle } from '@/components/theme-toggle';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Button } from '@/components/ui/button';
import { dobbyPet } from '@/lib/api';
import { useFetch } from '@/hooks/use-fetch';

export default function SettingsPage() {
  const { data: account } = useFetch(() => dobbyPet.account.me(), []);

  return (
    <div className="space-y-6">
      <PageHeader title="Setări" description="Contul și preferințele tale." />

      <Card>
        <CardHeader>
          <CardTitle>Aspect</CardTitle>
          <CardDescription>Alege cum arată aplicația pe acest dispozitiv.</CardDescription>
        </CardHeader>
        <CardContent>
          <ThemeToggle />
        </CardContent>
      </Card>

      {account && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="size-4" /> Membrii gospodăriei
            </CardTitle>
            <CardDescription>
              {account.kennelName ? `${account.kennelName} · ` : ''}
              Cont deținut de{' '}
              {account.members.find((m) => m.personId === account.holderId)?.name ?? '—'}.
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y p-0">
            {/* `GET /account/me` embeds members flat (personId/name/role/email/phone),
                not wrapped in a nested `person` object. */}
            {account.members.map((member) => {
              const isHolder = member.personId === account.holderId;
              return (
                <div
                  key={member.personId}
                  className="flex items-center justify-between gap-3 px-4 py-3 first:pt-4 last:pb-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">{member.name}</p>
                      {isHolder && <Badge variant="outline">titular</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {member.email ?? 'Fără adresă de email înregistrată'}
                    </p>
                  </div>
                  {!isHolder && (
                    <ConfirmDialog
                      trigger={
                        <Button variant="outline" size="sm">
                          Elimină
                        </Button>
                      }
                      title={`Elimini ${member.name} din gospodărie?`}
                      description={`${member.name} nu va mai avea acces la fișele animalelor din acest cont. Acțiunea nu poate fi anulată.`}
                      confirmLabel="Elimină membrul"
                      onConfirm={() => {
                        // No DELETE /account/members endpoint in the current API
                        // contract — this confirms the interaction per the Dobby Pet
                        // Final Sweep spec without faking a success it can't back.
                        toast.info('Eliminarea membrilor nu este încă disponibilă.');
                      }}
                    />
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
