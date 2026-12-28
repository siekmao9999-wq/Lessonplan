'use client';

function isChunkLoadError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = 'name' in err ? String((err as { name?: unknown }).name || '') : '';
  const msg = 'message' in err ? String((err as { message?: unknown }).message || '') : '';
  return (
    name === 'ChunkLoadError' ||
    msg.includes('ChunkLoadError') ||
    msg.includes('Loading chunk') ||
    msg.includes('Failed to fetch dynamically imported module')
  );
}

/**
 * Retries transient Next.js / Webpack dynamic chunk failures (e.g. cold dev compilation
 * or server restart mid-session) before surfacing an error, and performs at most one
 * clean page reload if a stale manifest mismatch persists.
 */
export async function retryChunkLoad<T>(
  loader: () => Promise<T>,
  retries = 3,
  delayMs = 600
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await loader();
    } catch (err) {
      lastError = err;
      if (!isChunkLoadError(err) || attempt === retries) {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs * (attempt + 1)));
    }
  }

  if (typeof window !== 'undefined' && isChunkLoadError(lastError)) {
    const reloadKey = 'krouplan_chunk_reload_once';
    const lastReloadAt = Number(window.sessionStorage.getItem(reloadKey) || '0');
    if (!lastReloadAt || Date.now() - lastReloadAt > 15000) {
      window.sessionStorage.setItem(reloadKey, String(Date.now()));
      window.location.reload();
      // Keep promise pending while browser navigates
      return new Promise<T>(() => {});
    }
    window.sessionStorage.removeItem(reloadKey);
  }

  throw lastError;
}
