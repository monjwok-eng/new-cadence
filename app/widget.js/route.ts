import { NextRequest, NextResponse } from 'next/server';
import { APP_ORIGIN } from '@/lib/widget-origins';
import { buildUniversalWidgetScript } from '@/lib/widget-script-builder';

export async function GET(_req: NextRequest) {
  const script = buildUniversalWidgetScript({
    defaultOrigin: APP_ORIGIN,
  });

  return new NextResponse(script, {
    status: 200,
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'public, max-age=60, s-maxage=60',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
