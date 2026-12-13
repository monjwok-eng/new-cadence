import crypto from 'node:crypto';

const GOOGLE_CHAT_ISSUER = 'chat@system.gserviceaccount.com';
const GOOGLE_CHAT_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/chat@system.gserviceaccount.com';
const GOOGLE_OAUTH_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const GSUITE_ADDONS_EMAIL_RE =
  /^service-(\d{6,20})@gcp-sa-gsuiteaddons\.iam\.gserviceaccount\.com$/i;

interface JwkEntry {
  kid?: string;
  kty?: string;
  alg?: string;
  use?: string;
  n?: string;
  e?: string;
  [key: string]: unknown;
}

interface JwksCache {
  keysByKid: Map<string, crypto.KeyObject>;
  expiresAt: number;
}

const jwksCaches = new Map<string, JwksCache>();

function parseMaxAgeSeconds(cacheControl: string | null): number {
  if (!cacheControl) return 3600;
  const match = cacheControl.match(/max-age=(\d+)/i);
  if (!match) return 3600;
  const parsed = Number.parseInt(match[1], 10);
  if (!Number.isFinite(parsed)) return 3600;
  return Math.max(300, Math.min(21600, parsed));
}

async function fetchJwksKeys(
  jwksUrl: string,
  forceRefresh = false
): Promise<Map<string, crypto.KeyObject>> {
  const now = Date.now();
  const cached = jwksCaches.get(jwksUrl);
  if (!forceRefresh && cached && now < cached.expiresAt) {
    return cached.keysByKid;
  }

  const res = await fetch(jwksUrl, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch Google JWKS (HTTP ${res.status}).`);
  }

  const body = (await res.json()) as { keys?: JwkEntry[] };
  const keys = Array.isArray(body?.keys) ? body.keys : [];
  const nextMap = new Map<string, crypto.KeyObject>();

  for (const jwk of keys) {
    if (!jwk || typeof jwk.kid !== 'string' || !jwk.kid) continue;
    try {
      const publicKey = crypto.createPublicKey({
        key: jwk as crypto.JsonWebKey,
        format: 'jwk',
      });
      nextMap.set(jwk.kid, publicKey);
    } catch {
      // Skip malformed JWK entries
    }
  }

  if (nextMap.size === 0) {
    throw new Error('Google JWKS returned no usable signing keys.');
  }

  const ttlSeconds = parseMaxAgeSeconds(res.headers.get('cache-control'));
  jwksCaches.set(jwksUrl, {
    keysByKid: nextMap,
    expiresAt: now + ttlSeconds * 1000,
  });
  return nextMap;
}

function decodeJwtSegment<T>(segment: string): T | null {
  try {
    const raw = Buffer.from(segment, 'base64url').toString('utf8');
    const parsed = JSON.parse(raw) as T;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function normalizeHost(hostHeader: string | null | undefined): string {
  if (!hostHeader) return '';
  const first = hostHeader.split(',')[0]?.trim().toLowerCase() || '';
  return first.replace(/:\d+$/, '');
}

function isMatchingWebhookAudienceUrl(
  aud: string,
  expectedHosts: string[],
  expectedAgentId?: string
): boolean {
  let audUrl: URL;
  try {
    audUrl = new URL(aud);
  } catch {
    return false;
  }
  if (audUrl.protocol !== 'https:' && audUrl.protocol !== 'http:') {
    return false;
  }
  const normalizedPath = audUrl.pathname.replace(/\/+$/, '');
  if (normalizedPath !== '/api/webhooks/google-chat') {
    return false;
  }
  const audHost = audUrl.hostname.toLowerCase();
  if (expectedHosts.length > 0 && !expectedHosts.includes(audHost)) {
    return false;
  }
  const audAgentId = audUrl.searchParams.get('agentId')?.trim() || '';
  if (audAgentId && expectedAgentId && audAgentId !== expectedAgentId) {
    return false;
  }
  return true;
}

export interface VerifiedGoogleChatJwt {
  valid: true;
  aud: string;
  iss: string;
  projectNumber?: string;
  email?: string;
}

export interface InvalidGoogleChatJwt {
  valid: false;
  reason: string;
}

export interface VerifyGoogleChatOptions {
  authHeader: string | null;
  systemIdToken?: string | null;
  expectedHosts?: string[];
  expectedAgentId?: string;
}

export async function verifyGoogleChatBearerToken(
  options: VerifyGoogleChatOptions | string | null
): Promise<VerifiedGoogleChatJwt | InvalidGoogleChatJwt> {
  const opts: VerifyGoogleChatOptions =
    typeof options === 'string' || options === null
      ? { authHeader: options }
      : options;

  let token = '';
  if (opts.authHeader && opts.authHeader.startsWith('Bearer ')) {
    token = opts.authHeader.slice(7).trim();
  } else if (typeof opts.systemIdToken === 'string' && opts.systemIdToken.trim()) {
    token = opts.systemIdToken.trim();
  }

  if (!token) {
    return { valid: false, reason: 'Missing Authorization Bearer token.' };
  }

  const segments = token.split('.');
  if (segments.length !== 3 || segments.some((s) => !s)) {
    return { valid: false, reason: 'Malformed JWT token.' };
  }

  const [headerB64, payloadB64, signatureB64] = segments;
  const header = decodeJwtSegment<{ alg?: string; kid?: string }>(headerB64);
  const payload = decodeJwtSegment<{
    iss?: string;
    aud?: string | string[];
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
  }>(payloadB64);

  if (!header || !payload) {
    return { valid: false, reason: 'Unable to parse JWT header or payload.' };
  }
  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    return { valid: false, reason: 'Unsupported JWT algorithm or missing key ID.' };
  }

  const iss = typeof payload.iss === 'string' ? payload.iss.trim() : '';
  const isClassicChatIss = iss === GOOGLE_CHAT_ISSUER;
  const isGoogleOidcIss =
    iss === 'https://accounts.google.com' || iss === 'accounts.google.com';

  if (!isClassicChatIss && !isGoogleOidcIss) {
    return { valid: false, reason: 'Untrusted JWT issuer.' };
  }

  const jwksUrl = isClassicChatIss ? GOOGLE_CHAT_JWKS_URL : GOOGLE_OAUTH_JWKS_URL;

  let keys = await fetchJwksKeys(jwksUrl, false);
  let publicKey = keys.get(header.kid);
  if (!publicKey) {
    // Retry once in case Google rotated signing keys
    keys = await fetchJwksKeys(jwksUrl, true);
    publicKey = keys.get(header.kid);
  }
  if (!publicKey) {
    return { valid: false, reason: 'Unknown Google Chat signing key.' };
  }

  const signedContent = Buffer.from(`${headerB64}.${payloadB64}`, 'utf8');
  const signature = Buffer.from(signatureB64, 'base64url');
  const signatureOk = crypto.verify('RSA-SHA256', signedContent, publicKey, signature);
  if (!signatureOk) {
    return { valid: false, reason: 'Invalid Google Chat JWT signature.' };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || payload.exp < nowSec - 60) {
    return { valid: false, reason: 'Google Chat JWT token has expired.' };
  }
  if (typeof payload.iat === 'number' && payload.iat > nowSec + 300) {
    return { valid: false, reason: 'Google Chat JWT token issued in the future.' };
  }

  let projectNumberFromEmail: string | undefined;
  const email = typeof payload.email === 'string' ? payload.email.trim() : '';

  if (isGoogleOidcIss) {
    if (payload.email_verified !== true || !email) {
      return {
        valid: false,
        reason: 'Missing verified service account email in Google OIDC token.',
      };
    }
    const addonMatch = email.match(GSUITE_ADDONS_EMAIL_RE);
    if (addonMatch) {
      projectNumberFromEmail = addonMatch[1];
    } else if (email.toLowerCase() !== GOOGLE_CHAT_ISSUER) {
      return {
        valid: false,
        reason: 'Untrusted Google OIDC service account email.',
      };
    }
  }

  const rawAud = Array.isArray(payload.aud) ? payload.aud[0] : payload.aud;
  const aud = typeof rawAud === 'string' ? rawAud.trim() : '';
  if (!aud) {
    return { valid: false, reason: 'Missing JWT audience.' };
  }

  const isNumericAud = /^\d{6,20}$/.test(aud);
  if (isNumericAud) {
    if (projectNumberFromEmail && projectNumberFromEmail !== aud) {
      return {
        valid: false,
        reason: 'Google Chat JWT project number mismatch.',
      };
    }
  } else {
    const normalizedHosts = (opts.expectedHosts || [])
      .map((h) => normalizeHost(h))
      .filter(Boolean);
    if (!isMatchingWebhookAudienceUrl(aud, normalizedHosts, opts.expectedAgentId)) {
      return {
        valid: false,
        reason: 'Google Chat JWT audience does not match this webhook endpoint.',
      };
    }
  }

  const projectNumber = projectNumberFromEmail || (isNumericAud ? aud : undefined);

  return {
    valid: true,
    aud,
    iss,
    ...(projectNumber ? { projectNumber } : {}),
    ...(email ? { email } : {}),
  };
}
