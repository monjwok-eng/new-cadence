const CACHE_KEY_PREFIX = 'cadence_hosted_product_imgs_';

function readImageCache(workspaceId: string): Record<string, string> {
  if (typeof window === 'undefined' || !workspaceId) return {};
  try {
    const raw = window.localStorage.getItem(`${CACHE_KEY_PREFIX}${workspaceId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function writeImageCache(workspaceId: string, cache: Record<string, string>) {
  if (typeof window === 'undefined' || !workspaceId) return;
  try {
    // Keep cache compact (at most 24 most recent images)
    const entries = Object.entries(cache).slice(-24);
    window.localStorage.setItem(
      `${CACHE_KEY_PREFIX}${workspaceId}`,
      JSON.stringify(Object.fromEntries(entries))
    );
  } catch {
    // Ignore quota errors
  }
}

export async function publishProductDataUrlToHostedHttps(
  dataUrl: string,
  workspaceId?: string
): Promise<string | null> {
  const clean = dataUrl.trim();
  if (!clean.startsWith('data:image/')) return null;

  try {
    const clientOrigin =
      typeof window !== 'undefined' ? window.location.origin : undefined;
    const res = await fetch('/api/products/image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dataUrl: clean,
        ...(clientOrigin ? { clientOrigin } : {}),
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as { url?: unknown } | null;
    const hostedUrl = typeof data?.url === 'string' ? data.url.trim() : '';
    if (!hostedUrl) return null;

    if (workspaceId) {
      const cache = readImageCache(workspaceId);
      cache[hostedUrl] = clean;
      writeImageCache(workspaceId, cache);
    }

    return hostedUrl;
  } catch {
    return null;
  }
}

export async function ensureHostedProductImageCached(
  workspaceId: string,
  imageUrl: string
): Promise<void> {
  const cleanUrl = imageUrl.trim();
  if (!cleanUrl || !cleanUrl.includes('/api/products/image/pimg_')) return;
  const cache = readImageCache(workspaceId);
  const cachedDataUrl = cache[cleanUrl];
  if (!cachedDataUrl) return;

  try {
    const imagePath = new URL(cleanUrl).pathname;
    const headRes = await fetch(imagePath, { method: 'HEAD' });
    if (headRes.ok) return;

    await fetch('/api/products/image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dataUrl: cachedDataUrl,
        clientOrigin:
          typeof window !== 'undefined' ? window.location.origin : undefined,
      }),
    });
  } catch {
    // Ignore transient network errors
  }
}
