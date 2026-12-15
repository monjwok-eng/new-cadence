import { NextRequest, NextResponse } from 'next/server';
import { saveProductImageDataUrl } from '@/lib/product-image-store';

export const runtime = 'nodejs';

function resolvePublicHttpsOrigin(req: NextRequest, clientOrigin?: string): string {
  if (typeof clientOrigin === 'string' && clientOrigin.trim()) {
    try {
      const parsed = new URL(clientOrigin.trim());
      if (parsed.protocol === 'https:' || parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
        return parsed.origin;
      }
    } catch {
      // Fallback to request headers
    }
  }

  const forwardedHost = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const hostHeader = req.headers.get('host')?.split(',')[0]?.trim();
  const resolvedHost = forwardedHost || hostHeader || req.nextUrl.host;

  if (!resolvedHost) {
    return req.nextUrl.origin;
  }

  const isLocal =
    resolvedHost.startsWith('localhost') ||
    resolvedHost.startsWith('127.0.0.1');
  const forwardedProto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
  const proto = isLocal ? forwardedProto || 'http' : 'https';
  return `${proto}://${resolvedHost}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as {
      dataUrl?: unknown;
      clientOrigin?: unknown;
    } | null;

    const dataUrl = typeof body?.dataUrl === 'string' ? body.dataUrl : '';
    const clientOrigin =
      typeof body?.clientOrigin === 'string' ? body.clientOrigin : undefined;

    if (!dataUrl) {
      return NextResponse.json(
        { error: 'Missing image data.' },
        { status: 400 }
      );
    }

    const saved = await saveProductImageDataUrl(dataUrl);
    const origin = resolvePublicHttpsOrigin(req, clientOrigin);
    const url = `${origin}/api/products/image/${saved.imageKey}`;

    return NextResponse.json({
      ok: true,
      imageKey: saved.imageKey,
      url,
      contentType: saved.contentType,
      sizeBytes: saved.sizeBytes,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Unable to host product image.',
      },
      { status: 400 }
    );
  }
}
