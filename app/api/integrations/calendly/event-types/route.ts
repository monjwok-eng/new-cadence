import { NextRequest, NextResponse } from 'next/server';
import {
  fetchCalendlyEventTypes,
  fetchCalendlyUser,
  resolveValidCalendlyToken,
} from '@/lib/calendly-oauth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const sealedSession =
      typeof body?.sealedSession === 'string' ? body.sealedSession.trim() : '';

    if (!sealedSession) {
      return NextResponse.json(
        { error: 'Missing Calendly connection session.' },
        { status: 400 }
      );
    }

    const { payload, refreshedSealedSession } =
      await resolveValidCalendlyToken(sealedSession);

    const userUri = payload.userUri || (await fetchCalendlyUser(payload.accessToken)).uri;
    const eventTypes = await fetchCalendlyEventTypes(payload.accessToken, userUri);

    return NextResponse.json({
      eventTypes,
      accountName: payload.accountName,
      accountEmail: payload.accountEmail,
      userUri,
      organizationUri: payload.organizationUri,
      schedulingUrl: payload.schedulingUrl,
      ...(refreshedSealedSession ? { refreshedSealedSession } : {}),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Unable to load Calendly event types.',
      },
      { status: 400 }
    );
  }
}
