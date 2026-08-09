'use client';

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';

// Catches errors thrown in the root layout. Must render its own <html>/<body>
// because it replaces the entire document. No-op Sentry capture when disabled.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center gap-4 p-4 text-center">
        <h1 className="text-2xl font-bold tracking-tight">Something went wrong</h1>
        <p className="max-w-sm text-gray-500">An unexpected error occurred. Please try again.</p>
        <button
          onClick={reset}
          className="inline-flex h-9 items-center rounded-lg bg-black px-4 text-sm font-medium text-white"
        >
          Try again
        </button>
      </body>
    </html>
  );
}
