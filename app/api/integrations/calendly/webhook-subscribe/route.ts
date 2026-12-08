import { NextRequest, NextResponse } from 'next/server';
import { resolveAppBaseUrl } from '@/lib/integrations-oauth';
import {
  createCalendlyWebhookSubscription,
  fetchCalendlyUser,
  getCalendlyCredentials,
  resolveValidCalendlyToken,
} from '@/lib/calendly-oauth';

function resolveWebhookBaseUrl(req: NextRequest): string {
  const envUrl = (process.env.APP_URL || '').trim();
  if (envUrl) {
    return resolveAppBaseUrl(req.nextUrl.origin);
  }
  const forwardedHost = req.headers.get('x-forwarded-host') || req.headers.get('host') || '';
  const forwardedProto = req.headers.get('x-forwarded-proto') || 'https';
  if (forwardedHost && !forwardedHost.startsWith('localhost')) {
    return `${forwardedProto.split(',')[0].trim()}://${forwardedHost.split(',')[0].trim()}`;
  }
  return resolveAppBaseUrl(req.nextUrl.origin);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const sealedSession =
      typeof body?.sealedSession === 'string' ? body.sealedSession.trim() : '';
    const agentId =
      typeof body?.agentId === 'string' ? body.agentId.trim() : '';

    if (!sealedSession || !agentId || !/^[a-zA-Z0-9_-]{1,128}$/.test(agentId)) {
      return NextResponse.json(
        { error: 'Valid Calendly session and agentId are required.' },
        { status: 400 }
      );
    }

    const { payload, refreshedSealedSession } =
      await resolveValidCalendlyToken(sealedSession);
    const { webhookSigningKey } = getCalendlyCredentials();

    let userUri = payload.userUri;
    let organizationUri = payload.organizationUri;
    if (!userUri || !organizationUri) {
      const user = await fetchCalendlyUser(payload.accessToken);
      userUri = userUri || user.uri;
      organizationUri = organizationUri || user.current_organization;
    }

    if (!userUri || !organizationUri) {
      return NextResponse.json(
        { error: 'Unable to determine Calendly user or organization URI.' },
        { status: 400 }
      );
    }

    const baseUrl = resolveWebhookBaseUrl(req);
    const callbackUrl = `${baseUrl}/api/webhooks/calendly?agentId=${encodeURIComponent(agentId)}`;

    const subscription = await createCalendlyWebhookSubscription({
      accessToken: payload.accessToken,
      callbackUrl,
      organizationUri,
      userUri,
      signingKey: webhookSigningKey || undefined,
    });

    return NextResponse.json({
      webhookUri: subscription.uri,
      callbackUrl: subscription.callbackUrl,
      state: subscription.state,
      ...(refreshedSealedSession ? { refreshedSealedSession } : {}),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Unable to register Calendly webhook subscription.',
      },
      { status: 400 }
    );
  }
}
