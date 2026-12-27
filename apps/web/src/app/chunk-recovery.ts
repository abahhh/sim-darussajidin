const CHUNK_RELOAD_KEY = 'simschool:chunk-reload';

export function isChunkLoadError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : typeof error === 'string'
        ? error
        : '';
  return /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk .* failed|ChunkLoadError/i.test(
    message,
  );
}

export function tryChunkReloadOnce(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const marker = `${window.location.pathname}${window.location.search}`;
    if (window.sessionStorage.getItem(CHUNK_RELOAD_KEY) === marker) {
      return false;
    }
    window.sessionStorage.setItem(CHUNK_RELOAD_KEY, marker);
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}
