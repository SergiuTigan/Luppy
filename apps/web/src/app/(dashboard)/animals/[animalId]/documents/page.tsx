'use client';

import { FileText, FileWarning, ImageIcon } from 'lucide-react';
import { useAnimal } from '@/contexts/animal-context';
import { dobbyPet } from '@/lib/api';
import { useFetch } from '@/hooks/use-fetch';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/empty-state';
import { Badge } from '@/components/ui/badge';
import { documentExtractionLabels } from '@/lib/constants';
import { formatDate } from '@/lib/format';

const extractionVariant = {
  COMPLETE: 'success',
  PARTIAL: 'warning',
  FAILED: 'destructive',
} as const;

export default function DocumentsPage() {
  const { animal } = useAnimal();
  const { data: documents, isLoading } = useFetch(
    () => dobbyPet.animals.documents(animal.id),
    [animal.id],
  );

  return (
    <div className="space-y-3">
      {isLoading && (
        <div className="space-y-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      )}

      {documents && documents.length === 0 && (
        <EmptyState
          icon={FileText}
          title="Niciun document încă"
          description={`Documentele scanate sau importate pentru ${animal.callName} vor apărea aici.`}
        />
      )}

      {documents && documents.length > 0 && (
        <Card>
          <CardContent className="divide-y p-0">
            {documents.map((d) => {
              const Icon = d.kind === 'photograph' ? ImageIcon : FileText;
              return (
                <div key={d.id} className="flex items-start gap-3 px-4 py-3 first:pt-4 last:pb-4">
                  <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-muted">
                    <Icon className="size-4 text-muted-foreground" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-medium">{d.filename}</p>
                      <Badge variant={extractionVariant[d.extraction]}>
                        {documentExtractionLabels[d.extraction]}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {d.pages} {d.pages === 1 ? 'pagină' : 'pagini'} ·{' '}
                      {(d.sizeKb / 1024).toFixed(1)} MB · adăugat {formatDate(d.addedOn)}
                    </p>
                    {d.extraction === 'FAILED' ? (
                      <p className="mt-1 flex items-center gap-1 text-xs text-destructive">
                        <FileWarning className="size-3.5 shrink-0" />
                        {d.failureReason ?? 'Extragerea a eșuat.'} Fișierul este păstrat și poate fi
                        citit — nu s-a creat nicio înregistrare.
                      </p>
                    ) : (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {d.recordsCreated}{' '}
                        {d.recordsCreated === 1 ? 'înregistrare creată' : 'înregistrări create'}
                        {d.confidence ? ` · ${d.confidence}` : ''}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
