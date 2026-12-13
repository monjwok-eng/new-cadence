import crypto from 'node:crypto';

const GOOGLE_CHAT_ISSUER = 'chat@system.gserviceaccount.com';
const GOOGLE_CHAT_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/chat@system.gserviceaccount.com';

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

let jwksCache: JwksCache | null = null;

function parseMaxAgeSeconds(cacheControl: string | null): number {
  if (!cacheControl) return 3600;
  const match = cacheControl.match(/max-age=(\d+)/i);
  if (!match) return 3600;
  const parsed = Number.parseInt(match[1], 10);
  if (!Number.isFinite(parsed)) return 3600;
  return Math.max(300, Math.min(21600, parsed));
}

async function fetchGoogleChatKeys(
  forceRefresh = false
): Promise<Map<string, crypto.KeyObject>> {
  const now = Date.now();
  if (!forceRefresh && jwksCache && now < jwksCache.expiresAt) {
    return jwksCache.keysByKid;
  }

  const res = await fetch(GOOGLE_CHAT_JWKS_URL, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch Google Chat JWKS (HTTP ${res.status}).`);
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
    throw new Error('Google Chat JWKS returned no usable signing keys.');
  }

  const ttlSeconds = parseMaxAgeSeconds(res.headers.get('cache-control'));
  jwksCache = {
    keysByKid: nextMap,
    expiresAt: now + ttlSeconds * 1000,
  };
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

export interface VerifiedGoogleChatJwt {
  valid: true;
  aud: string;
  iss: string;
}

export interface InvalidGoogleChatJwt {
  valid: false;
  reason: string;
}

export async function verifyGoogleChatBearerToken(
  authHeader: string | null
): Promise<VerifiedGoogleChatJwt | InvalidGoogleChatJwt> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { valid: false, reason: 'Missing Authorization Bearer token.' };
  }
  const token = authHeader.slice(7).trim();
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
  }>(payloadB64);

  if (!header || !payload) {
    return { valid: false, reason: 'Unable to parse JWT header or payload.' };
  }
  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    return { valid: false, reason: 'Unsupported JWT algorithm or missing key ID.' };
  }

  let keys = await fetchGoogleChatKeys(false);
  let publicKey = keys.get(header.kid);
  if (!publicKey) {
    // Retry once in case Google rotated signing keys
    keys = await fetchGoogleChatKeys(true);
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

  if (payload.iss !== GOOGLE_CHAT_ISSUER) {
    return { valid: false, reason: 'Untrusted JWT issuer.' };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || payload.exp < nowSec - 60) {
    return { valid: false, reason: 'Google Chat JWT token has expired.' };
  }
  if (typeof payload.iat === 'number' && payload.iat > nowSec + 300) {
    return { valid: false, reason: 'Google Chat JWT token issued in the future.' };
  }

  const rawAud = Array.isArray(payload.aud) ? payload.aud[0] : payload.aud;
  const aud = typeof rawAud === 'string' ? rawAud.trim() : '';
  if (!aud) {
    return { valid: false, reason: 'Missing JWT audience.' };
  }

  return {
    valid: true,
    aud,
    iss: payload.iss,
  };
}
