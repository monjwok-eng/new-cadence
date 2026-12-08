import { NextRequest, NextResponse } from 'next/server';
import {
  ExternalProviderId,
  getProviderCredentials,
  isExternalProviderId,
  resolveAppBaseUrl,
  sealJsonPayload,
  unsealJsonPayload,
} from '@/lib/integrations-oauth';
import {
  exchangeCalendlyCode,
  fetchCalendlyEventTypes,
  fetchCalendlyUser,
  getCalendlyCredentials,
  sealCalendlyTokenPayload,
} from '@/lib/calendly-oauth';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderCallbackHtml(payload: Record<string, unknown>, message: string) {
  const safePayload = JSON.stringify(payload).replace(/</g, '\\u003c');
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Connection Status — Cadence</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #f8fafc; color: #0f172a; }
      .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px 28px; max-width: 420px; text-align: center; box-shadow: 0 10px 25px rgba(15, 23, 42, 0.08); }
      p { margin: 0; font-size: 14px; line-height: 1.5; color: #475569; }
    </style>
  </head>
  <body>
    <div class="card">
      <p>${escapeHtml(message)}</p>
    </div>
    <script>
      (function () {
        var msg = ${safePayload};
        try {
          if (window.opener && typeof window.opener.postMessage === 'function') {
            window.opener.postMessage(msg, '*');
            window.close();
            return;
          }
        } catch (e) {}
      })();
    </script>
  </body>
</html>`;
  return new NextResponse(html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

async function exchangeToken(
  provider: ExternalProviderId,
  code: string,
  redirectUri: string,
  clientId: string,
  clientSecret: string,
  tokenUrl: string
): Promise<{ accessToken: string; accountLabel: string }> {
  let accessToken = '';
  let accountLabel = '';

  if (provider === 'notion') {
    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    const res = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basic}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data?.access_token) {
      throw new Error(data?.error_description || data?.error || 'Notion token exchange failed.');
    }
    accessToken = String(data.access_token);
    accountLabel = String(data.workspace_name || data.owner?.user?.name || 'Notion Workspace');
  } else if (provider === 'github') {
    const res = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: redirectUri,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data?.access_token) {
      throw new Error(data?.error_description || data?.error || 'GitHub token exchange failed.');
    }
    accessToken = String(data.access_token);
    const userRes = await fetch('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'Cadence-KB-Importer',
      },
    });
    if (userRes.ok) {
      const user = await userRes.json();
      accountLabel = String(user?.login || user?.name || 'GitHub Account');
    } else {
      accountLabel = 'GitHub Account';
    }
  } else {
    const form = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
    });
    const res = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: form.toString(),
    });
    const data = await res.json();
    if (!res.ok || !data?.access_token) {
      throw new Error(data?.error_description || data?.error || `${provider} token exchange failed.`);
    }
    accessToken = String(data.access_token);

    if (provider === 'dropbox') {
      const accRes = await fetch('https://api.dropboxapi.com/2/users/get_current_account', {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (accRes.ok) {
        const acc = await accRes.json();
        accountLabel = String(acc?.email || acc?.name?.display_name || 'Dropbox Account');
      } else {
        accountLabel = 'Dropbox Account';
      }
    } else if (provider === 'onedrive') {
      const meRes = await fetch('https://graph.microsoft.com/v1.0/me', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (meRes.ok) {
        const me = await meRes.json();
        accountLabel = String(me?.userPrincipalName || me?.mail || me?.displayName || 'OneDrive Account');
      } else {
        accountLabel = 'OneDrive Account';
      }
    } else if (provider === 'box') {
      const meRes = await fetch('https://api.box.com/2.0/users/me', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (meRes.ok) {
        const me = await meRes.json();
        accountLabel = String(me?.login || me?.name || 'Box Account');
      } else {
        accountLabel = 'Box Account';
      }
    }
  }

  return { accessToken, accountLabel };
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;

  const errorParam = req.nextUrl.searchParams.get('error');
  const errorDesc = req.nextUrl.searchParams.get('error_description');
  if (errorParam) {
    const msg = errorDesc || errorParam;
    return renderCallbackHtml(
      { type: 'CADENCE_OAUTH_ERROR', provider, error: msg },
      `Authorization cancelled: ${msg}`
    );
  }

  const code = req.nextUrl.searchParams.get('code') || '';
  const stateToken = req.nextUrl.searchParams.get('state') || '';
  if (!code || !stateToken) {
    return renderCallbackHtml(
      { type: 'CADENCE_OAUTH_ERROR', provider, error: 'Missing authorization code or state.' },
      'Missing authorization code or state.'
    );
  }

  const statePayload = unsealJsonPayload<{
    provider: string;
    baseUrl?: string;
    codeVerifier?: string;
    exp: number;
  }>(stateToken);
  if (
    !statePayload ||
    statePayload.provider !== provider ||
    !statePayload.exp ||
    statePayload.exp < Date.now()
  ) {
    return renderCallbackHtml(
      { type: 'CADENCE_OAUTH_ERROR', provider, error: 'Invalid or expired authorization session.' },
      'Invalid or expired authorization session. Please try connecting again.'
    );
  }

  if (provider === 'calendly') {
    const { configured, clientId, clientSecret } = getCalendlyCredentials();
    if (!configured) {
      return renderCallbackHtml(
        { type: 'CADENCE_OAUTH_ERROR', provider: 'calendly', error: 'Calendly credentials are not configured.' },
        'Calendly credentials are not configured on the server.'
      );
    }
    if (!statePayload.codeVerifier) {
      return renderCallbackHtml(
        { type: 'CADENCE_OAUTH_ERROR', provider: 'calendly', error: 'Missing PKCE code verifier.' },
        'Missing PKCE verification state. Please try connecting again.'
      );
    }

    const baseUrl = statePayload.baseUrl || resolveAppBaseUrl(req.nextUrl.origin);
    const redirectUri = `${baseUrl}/api/integrations/calendly/callback`;

    try {
      const tokens = await exchangeCalendlyCode({
        code,
        redirectUri,
        codeVerifier: statePayload.codeVerifier,
        clientId,
        clientSecret,
      });

      const user = await fetchCalendlyUser(tokens.accessToken);
      const userUri = user.uri || tokens.owner;
      const organizationUri = user.current_organization || tokens.organization;
      const eventTypes = userUri
        ? await fetchCalendlyEventTypes(tokens.accessToken, userUri).catch(() => [])
        : [];

      const sealedSession = sealCalendlyTokenPayload({
        provider: 'calendly',
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresAt: Date.now() + tokens.expiresIn * 1000,
        userUri,
        organizationUri,
        accountName: user.name,
        accountEmail: user.email,
        schedulingUrl: user.scheduling_url,
      });

      return renderCallbackHtml(
        {
          type: 'CADENCE_OAUTH_SUCCESS',
          provider: 'calendly',
          accountLabel: user.name || user.email || 'Calendly Account',
          accountName: user.name,
          accountEmail: user.email,
          userUri,
          organizationUri,
          schedulingUrl: user.scheduling_url,
          eventTypes,
          sealedSession,
        },
        'Calendly connected successfully. You can close this window.'
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Calendly OAuth connection failed.';
      return renderCallbackHtml(
        { type: 'CADENCE_OAUTH_ERROR', provider: 'calendly', error: message },
        message
      );
    }
  }

  if (!isExternalProviderId(provider)) {
    return renderCallbackHtml(
      { type: 'CADENCE_OAUTH_ERROR', provider, error: 'Unsupported provider.' },
      'Unsupported provider.'
    );
  }

  const { configured, clientId, clientSecret, meta } = getProviderCredentials(provider);
  if (!configured) {
    return renderCallbackHtml(
      { type: 'CADENCE_OAUTH_ERROR', provider, error: `${meta.label} credentials are not configured.` },
      `${meta.label} credentials are not configured on the server.`
    );
  }

  const baseUrl = statePayload.baseUrl || resolveAppBaseUrl(req.nextUrl.origin);
  const redirectUri = `${baseUrl}/api/integrations/${provider}/callback`;

  try {
    const { accessToken, accountLabel } = await exchangeToken(
      provider,
      code,
      redirectUri,
      clientId,
      clientSecret,
      meta.tokenUrl
    );

    const sealedSession = sealJsonPayload({
      provider,
      accessToken,
      accountLabel,
      exp: Date.now() + 6 * 60 * 60 * 1000,
    });

    return renderCallbackHtml(
      {
        type: 'CADENCE_OAUTH_SUCCESS',
        provider,
        accountLabel,
        sealedSession,
      },
      `${meta.label} connected successfully. You can close this window.`
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'OAuth connection failed.';
    return renderCallbackHtml(
      { type: 'CADENCE_OAUTH_ERROR', provider, error: message },
      message
    );
  }
}
