import { useEffect } from 'react';
import { isRouteErrorResponse, useRouteError } from 'react-router';

import { ErrorView } from '@/components/error-view';

import { isChunkLoadError, tryChunkReloadOnce } from './chunk-recovery';

export function AppHydrateFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-svh items-center justify-center bg-background px-4 text-muted-foreground"
    >
      <div className="flex flex-col items-center gap-3">
        <div
          aria-hidden="true"
          className="size-8 animate-spin rounded-full border-2 border-primary/25 border-t-primary"
        />
        <span className="text-xs font-medium tracking-wide">Memuat halaman...</span>
      </div>
    </div>
  );
}

export function RouteErrorBoundary() {
  const error = useRouteError();
  const isChunkError = isChunkLoadError(error);

  useEffect(() => {
    if (isChunkError) {
      tryChunkReloadOnce();
    }
  }, [isChunkError]);

  if (isChunkError) {
    return <AppHydrateFallback />;
  }

  const code = isRouteErrorResponse(error) ? String(error.status) : '500';
  return <ErrorView code={code} fullScreen />;
}
