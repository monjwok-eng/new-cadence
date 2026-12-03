import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  getProviderCredentials,
  isExternalProviderId,
  resolveAppBaseUrl,
  sealJsonPayload,
} from '@/lib/integrations-oauth';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  if (!isExternalProviderId(provider)) {
    return NextResponse.json({ error: 'Unsupported provider.' }, { status: 400 });
  }

  const { configured, clientId, meta } = getProviderCredentials(provider);
  const baseUrl = resolveAppBaseUrl(req.nextUrl.origin);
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
