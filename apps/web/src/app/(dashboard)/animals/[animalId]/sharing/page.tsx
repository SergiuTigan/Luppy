'use client';

import { useState } from 'react';
import { Share2, Plus, Loader2, Copy, Check } from 'lucide-react';
import { toast } from 'sonner';
import { useAnimal } from '@/contexts/animal-context';
import { dobbyPet, ApiError } from '@/lib/api';
import { useFetch } from '@/hooks/use-fetch';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/empty-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ConfirmDialog } from '@/components/confirm-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { shareLinkStatusLabels, shareScopeLabels } from '@/lib/constants';
import { formatDateTime } from '@/lib/format';

const ALL_SCOPES = [
  'allergies',
  'vaccinations',
  'labs',
  'medications',
  'conditions',
  'weights',
].map((value) => ({ value, label: shareScopeLabels[value] }));

const EXPIRY_OPTIONS = [
  { value: 24, label: '24 de ore' },
  { value: 72, label: '3 zile' },
  { value: 168, label: '7 zile' },
];

const statusVariant = { ACTIVE: 'success', EXPIRED: 'muted', REVOKED: 'destructive' } as const;

export default function SharingPage() {
  const { animal } = useAnimal();
  const {
    data: links,
    isLoading,
    refetch,
  } = useFetch(() => dobbyPet.animals.shareLinks.list(animal.id), [animal.id]);
  const [createOpen, setCreateOpen] = useState(false);
  const [scopes, setScopes] = useState<string[]>(ALL_SCOPES.map((s) => s.value));
  const [expiresInHours, setExpiresInHours] = useState(72);
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const toggleScope = (value: string) => {
    setScopes((prev) =>
      prev.includes(value) ? prev.filter((s) => s !== value) : [...prev, value],
    );
  };

  const handleCreate = async () => {
    if (scopes.length === 0) {
      toast.error('Alege cel puțin o categorie de date pentru partajare.');
      return;
    }
    setCreating(true);
    try {
      await dobbyPet.animals.shareLinks.create(animal.id, { expiresInHours, scopes });
      toast.success('Linkul de partajare a fost creat.');
      setCreateOpen(false);
      setScopes(ALL_SCOPES.map((s) => s.value));
      refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Nu am putut crea linkul.');
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (linkId: string) => {
    try {
      await dobbyPet.shareLinks.revoke(linkId);
      toast.success('Linkul a fost revocat.');
      refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Nu am putut revoca linkul.');
    }
  };

  const copyLink = (id: string) => {
    const url = `${window.location.origin}/share/${id}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger render={<Button size="sm" />}>
            <Plus className="size-4" /> Link nou
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Creează un link de partajare</DialogTitle>
              <DialogDescription>
                Oricine deține linkul poate vedea datele alese, fără cont, până la expirare.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 px-4 pb-2">
              <div className="space-y-2">
                <Label>Valabil</Label>
                <div className="flex gap-1.5">
                  {EXPIRY_OPTIONS.map((opt) => (
                    <Button
                      key={opt.value}
                      type="button"
                      size="sm"
                      variant={expiresInHours === opt.value ? 'secondary' : 'outline'}
                      onClick={() => setExpiresInHours(opt.value)}
                    >
                      {opt.label}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Date incluse</Label>
                <div className="space-y-1.5">
                  {ALL_SCOPES.map((scope) => (
                    <label key={scope.value} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={scopes.includes(scope.value)}
                        onChange={() => toggleScope(scope.value)}
                        className="size-4 accent-primary"
                      />
                      {scope.label}
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateOpen(false)} disabled={creating}>
                Anulează
              </Button>
              <Button onClick={handleCreate} disabled={creating}>
                {creating && <Loader2 className="size-4 animate-spin" />}
                Creează link
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading && <Skeleton className="h-16 w-full" />}

      {links && links.length === 0 && (
        <EmptyState
          icon={Share2}
          title="Niciun link de partajare creat"
          description="Creează un link pentru a permite unui veterinar să vadă fișa fără cont."
        />
      )}

      {links && links.length > 0 && (
        <Card>
          <CardContent className="divide-y p-0">
            {links.map((link) => (
              <div
                key={link.id}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 first:pt-4 last:pb-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={statusVariant[link.status]}>
                      {shareLinkStatusLabels[link.status]}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      creat {formatDateTime(link.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {link.scopes.map((s) => shareScopeLabels[s] ?? s).join(', ')}
                    {link.expiresAt ? ` · expiră ${formatDateTime(link.expiresAt)}` : ''}
                  </p>
                  {link.openedAt && (
                    <p className="text-xs text-muted-foreground">
                      Deschis {formatDateTime(link.openedAt)}
                      {link.openedBy ? ` de ${link.openedBy.name}` : ''}
                    </p>
                  )}
                </div>
                {link.status === 'ACTIVE' && (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button variant="outline" size="sm" onClick={() => copyLink(link.id)}>
                      {copiedId === link.id ? (
                        <Check className="size-3.5" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                      Copiază
                    </Button>
                    <ConfirmDialog
                      trigger={
                        <Button variant="destructive" size="sm">
                          Revocă
                        </Button>
                      }
                      title="Revocă acest link?"
                      description="Persoana care deține linkul nu va mai putea vedea datele partajate. Acțiunea nu poate fi anulată."
                      confirmLabel="Revocă linkul"
                      onConfirm={() => handleRevoke(link.id)}
                    />
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
