'use client';

// Generic client-side data-fetching hook.
//
// The template's auth tokens live in localStorage (client-only, see
// apps/web/CLAUDE.md), so every page that reads a protected Dobby Pet resource
// through src/lib/api.ts must run on the client — there is no cookie for a
// Server Component to forward. This hook centralizes the loading/error/data
// dance so pages stay small.
//
// `deps` mirrors the effect's own dependency list (e.g. `[animalId]`) and is
// spread into the underlying `useEffect` deps array below — call sites should
// pass every value the `fn` closure reads, same as any other effect.
import { useEffect, useState, type DependencyList } from 'react';
import { ApiError } from '@/lib/api';

interface UseFetchResult<T> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useFetch<T>(fn: () => Promise<T>, deps: DependencyList): UseFetchResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    fn()
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message =
          err instanceof ApiError ? err.message : 'Nu am putut încărca datele. Încearcă din nou.';
        setError(message);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `deps` stands in for fn's own closed-over values
  }, [...deps, reloadToken]);

  return { data, isLoading, error, refetch: () => setReloadToken((n) => n + 1) };
}
