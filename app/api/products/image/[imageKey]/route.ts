import { NextRequest, NextResponse } from 'next/server';
import {
  productImageExists,
  readProductImageByKey,
} from '@/lib/product-image-store';

export const runtime = 'nodejs';

function buildImageHeaders(contentType: string, sizeBytes: number): HeadersInit {
  return {
    'Content-Type': contentType,
    'Content-Length': String(sizeBytes),
    'Cache-Control': 'public, max-age=604800, immutable',
    'Access-Control-Allow-Origin': '*',
    'X-Content-Type-Options': 'nosniff',
  };
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ imageKey: string }> }
) {
  const { imageKey } = await context.params;
  const result = await readProductImageByKey(imageKey);
  if (!result) {
    return new NextResponse('Image not found', { status: 404 });
  }

  return new NextResponse(new Uint8Array(result.buffer), {
    status: 200,
    headers: buildImageHeaders(result.contentType, result.buffer.length),
  });
}

export async function HEAD(
  _req: NextRequest,
  context: { params: Promise<{ imageKey: string }> }
) {
  const { imageKey } = await context.params;
  const info = await productImageExists(imageKey);
  if (!info.exists || !info.contentType || typeof info.sizeBytes !== 'number') {
    return new NextResponse(null, { status: 404 });
  }

  return new NextResponse(null, {
    status: 200,
    headers: buildImageHeaders(info.contentType, info.sizeBytes),
  });
}
