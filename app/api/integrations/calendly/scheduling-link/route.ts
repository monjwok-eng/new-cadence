import { NextRequest, NextResponse } from 'next/server';
import {
  createCalendlySingleUseLink,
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

    if (!sealedSession || !isValidCalendlyEventTypeUri(eventTypeUri)) {
      return NextResponse.json(
        { error: 'Valid Calendly session and eventTypeUri are required.' },
        { status: 400 }
      );
    }

    const { payload, refreshedSealedSession } =
      await resolveValidCalendlyToken(sealedSession);

    const created = await createCalendlySingleUseLink({
      accessToken: payload.accessToken,
      eventTypeUri,
    });

    return NextResponse.json({
      bookingUrl: created.bookingUrl,
      owner: created.owner,
      ...(refreshedSealedSession ? { refreshedSealedSession } : {}),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Unable to create single-use Calendly link.',
      },
      { status: 400 }
    );
  }
}
