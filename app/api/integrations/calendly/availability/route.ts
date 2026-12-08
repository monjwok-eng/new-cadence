import { NextRequest, NextResponse } from 'next/server';
import {
  fetchCalendlyAvailableTimes,
  resolveValidCalendlyToken,
} from '@/lib/calendly-oauth';

function isValidCalendlyEventTypeUri(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'api.calendly.com' &&
      parsed.pathname.startsWith('/event_types/')
    );
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const sealedSession =
      typeof body?.sealedSession === 'string' ? body.sealedSession.trim() : '';
    const eventTypeUri =
      typeof body?.eventTypeUri === 'string' ? body.eventTypeUri.trim() : '';
    const daysRaw = typeof body?.days === 'number' ? body.days : 5;
    const days = Math.min(7, Math.max(1, Math.round(daysRaw)));

    if (!sealedSession || !isValidCalendlyEventTypeUri(eventTypeUri)) {
      return NextResponse.json(
        { error: 'Valid Calendly session and eventTypeUri are required.' },
        { status: 400 }
      );
    }

    const { payload, refreshedSealedSession } =
      await resolveValidCalendlyToken(sealedSession);

    const start = new Date(Date.now() + 5 * 60 * 1000);
    const end = new Date(start.getTime() + days * 24 * 60 * 60 * 1000);

    const slots = await fetchCalendlyAvailableTimes({
      accessToken: payload.accessToken,
      eventTypeUri,
      startTimeIso: start.toISOString(),
      endTimeIso: end.toISOString(),
    });

    return NextResponse.json({
      slots: slots.slice(0, 24),
      ...(refreshedSealedSession ? { refreshedSealedSession } : {}),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Unable to fetch Calendly availability.',
      },
      { status: 400 }
    );
  }
}
