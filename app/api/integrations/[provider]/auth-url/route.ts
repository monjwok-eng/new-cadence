import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  getProviderCredentials,
  isExternalProviderId,
  resolveAppBaseUrl,
  sealJsonPayload,
} from '@/lib/integrations-oauth';
import {
  buildCalendlyAuthUrl,
  CALENDLY_DASHBOARD_URL,
  createCalendlyPkcePair,
  getCalendlyCredentials,
} from '@/lib/calendly-oauth';

function resolveCallbackBaseUrl(req: NextRequest): string {
  const envUrl = (process.env.APP_URL || '').trim();
  if (envUrl) {
    return resolveAppBaseUrl(req.nextUrl.origin);
  }

  const originParam = (req.nextUrl.searchParams.get('origin') || '').trim();
  if (originParam) {
    try {
      const parsed = new URL(originParam);
      if (
        parsed.protocol === 'https:' ||
        (parsed.protocol === 'http:' &&
          (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'))
      ) {
        return parsed.origin;
      }
    } catch {
      // Ignore malformed origin param
    }
  }

  return resolveAppBaseUrl(req.nextUrl.origin);
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;

  if (provider === 'calendly') {
    const { configured, clientId } = getCalendlyCredentials();
    const baseUrl = resolveCallbackBaseUrl(req);
    const callbackUrl = `${baseUrl}/api/integrations/calendly/callback`;

    if (!configured) {
      return NextResponse.json({
        configured: false,
        provider: 'calendly',
        label: 'Calendly',
        requiredEnvVars: ['CALENDLY_CLIENT_ID', 'CALENDLY_CLIENT_SECRET'],
        callbackUrl,
        dashboardUrl: CALENDLY_DASHBOARD_URL,
      });
    }

    const { codeVerifier, codeChallenge } = createCalendlyPkcePair();
    const state = sealJsonPayload({
      provider: 'calendly',
      nonce: crypto.randomBytes(16).toString('hex'),
      baseUrl,
      codeVerifier,
      exp: Date.now() + 10 * 60 * 1000,
    });

    const url = buildCalendlyAuthUrl({
      clientId,
      redirectUri: callbackUrl,
      state,
      codeChallenge,
    });

    return NextResponse.json({
      configured: true,
      provider: 'calendly',
      label: 'Calendly',
      url,
      callbackUrl,
    });
  }

  if (!isExternalProviderId(provider)) {
    return NextResponse.json({ error: 'Unsupported provider.' }, { status: 400 });
  }

  const { configured, clientId, meta } = getProviderCredentials(provider);
  const baseUrl = resolveCallbackBaseUrl(req);
  const callbackUrl = `${baseUrl}/api/integrations/${provider}/callback`;

  if (!configured) {
    return NextResponse.json({
      configured: false,
      provider: meta.id,
      label: meta.label,
      requiredEnvVars: [meta.clientIdEnv, meta.clientSecretEnv],
      callbackUrl,
      dashboardUrl: meta.dashboardUrl,
    });
  }

  const state = sealJsonPayload({
    provider,
    nonce: crypto.randomBytes(16).toString('hex'),
    baseUrl,
    exp: Date.now() + 10 * 60 * 1000,
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callbackUrl,
    response_type: 'code',
    state,
  });

  if (provider === 'notion') {
    params.set('owner', 'user');
  } else if (provider === 'dropbox') {
    params.set('token_access_type', 'online');
    if (meta.scopes.length > 0) {
      params.set('scope', meta.scopes.join(' '));
    }
  } else if (meta.scopes.length > 0) {
    params.set('scope', meta.scopes.join(' '));
  }

  return NextResponse.json({
    configured: true,
    provider: meta.id,
    label: meta.label,
    url: `${meta.authUrl}?${params.toString()}`,
    callbackUrl,
  });
}
