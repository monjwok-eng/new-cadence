import crypto from 'crypto';
import {
  resolveAppBaseUrl,
  sealJsonPayload,
  unsealJsonPayload,
} from '@/lib/integrations-oauth';

export const CALENDLY_AUTH_URL = 'https://auth.calendly.com/oauth/authorize';
export const CALENDLY_TOKEN_URL = 'https://auth.calendly.com/oauth/token';
export const CALENDLY_API_BASE = 'https://api.calendly.com';
export const CALENDLY_DASHBOARD_URL = 'https://developer.calendly.com/console/apps';

export interface CalendlyCredentials {
  configured: boolean;
  clientId: string;
  clientSecret: string;
  webhookSigningKey: string;
}

export interface CalendlyTokenPayload {
  provider: 'calendly';
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  userUri: string;
  organizationUri: string;
  accountName: string;
  accountEmail: string;
  schedulingUrl: string;
}

export interface CalendlyUserResource {
  uri: string;
  name: string;
  email: string;
  scheduling_url: string;
  timezone: string;
  current_organization: string;
}

export interface CalendlyEventTypeItem {
  uri: string;
  name: string;
  slug: string;
  duration: number;
  scheduling_url: string;
  active: boolean;
  kind?: string;
  color?: string;
  description_plain?: string;
}

export interface CalendlyAvailableSlot {
  status: string;
  start_time: string;
  invitees_remaining: number;
  scheduling_url: string;
}

export function getCalendlyCredentials(): CalendlyCredentials {
  const clientId = (process.env.CALENDLY_CLIENT_ID || '').trim();
  const clientSecret = (process.env.CALENDLY_CLIENT_SECRET || '').trim();
  const webhookSigningKey = (process.env.CALENDLY_WEBHOOK_SIGNING_KEY || '').trim();
  return {
    configured: Boolean(clientId && clientSecret),
    clientId,
    clientSecret,
    webhookSigningKey,
  };
}

export function resolveCalendlyRedirectUri(requestOrigin: string): string {
  const baseUrl = resolveAppBaseUrl(requestOrigin);
  return `${baseUrl}/api/integrations/calendly/callback`;
}

export function createCalendlyPkcePair(): {
  codeVerifier: string;
  codeChallenge: string;
} {
  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = crypto
    .createHash('sha256')
    .update(codeVerifier)
    .digest('base64url');
  return { codeVerifier, codeChallenge };
}

export function buildCalendlyAuthUrl(params: {
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
}): string {
  const qs = new URLSearchParams({
    client_id: params.clientId,
    response_type: 'code',
    redirect_uri: params.redirectUri,
    state: params.state,
    code_challenge_method: 'S256',
    code_challenge: params.codeChallenge,
  });
  return `${CALENDLY_AUTH_URL}?${qs.toString()}`;
}

export async function exchangeCalendlyCode(params: {
  code: string;
  redirectUri: string;
  codeVerifier: string;
  clientId: string;
  clientSecret: string;
}): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  owner: string;
  organization: string;
}> {
  const basic = Buffer.from(`${params.clientId}:${params.clientSecret}`).toString('base64');
  const form = new URLSearchParams({
    grant_type: 'authorization_code',
    code: params.code,
    redirect_uri: params.redirectUri,
    client_id: params.clientId,
    code_verifier: params.codeVerifier,
  });

  const res = await fetch(CALENDLY_TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: form.toString(),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.access_token) {
    throw new Error(
      String(
        data?.error_description ||
          data?.message ||
          data?.error ||
          'Calendly token exchange failed.'
      )
    );
  }

  return {
    accessToken: String(data.access_token),
    refreshToken: String(data.refresh_token || ''),
    expiresIn: typeof data.expires_in === 'number' ? data.expires_in : 7200,
    owner: String(data.owner || ''),
    organization: String(data.organization || ''),
  };
}

export async function refreshCalendlyAccessToken(params: {
  refreshToken: string;
  clientId: string;
  clientSecret: string;
}): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}> {
  const basic = Buffer.from(`${params.clientId}:${params.clientSecret}`).toString('base64');
  const form = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: params.refreshToken,
    client_id: params.clientId,
  });

  const res = await fetch(CALENDLY_TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: form.toString(),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.access_token) {
    throw new Error(
      String(
        data?.error_description ||
          data?.message ||
          data?.error ||
          'Calendly token refresh failed.'
      )
    );
  }

  return {
    accessToken: String(data.access_token),
    refreshToken: String(data.refresh_token || params.refreshToken),
    expiresIn: typeof data.expires_in === 'number' ? data.expires_in : 7200,
  };
}

export function sealCalendlyTokenPayload(payload: CalendlyTokenPayload): string {
  return sealJsonPayload(payload as unknown as Record<string, unknown>);
}

export async function resolveValidCalendlyToken(sealedSession: string): Promise<{
  payload: CalendlyTokenPayload;
  refreshedSealedSession?: string;
}> {
  const parsed = unsealJsonPayload<CalendlyTokenPayload>(sealedSession);
  if (!parsed || parsed.provider !== 'calendly' || !parsed.accessToken) {
    throw new Error('Calendly session is invalid or expired. Please reconnect Calendly.');
  }

  // Refresh proactively if within 2 minutes of expiry
  if (parsed.expiresAt && Date.now() >= parsed.expiresAt - 120_000 && parsed.refreshToken) {
    const { configured, clientId, clientSecret } = getCalendlyCredentials();
    if (configured) {
      const refreshed = await refreshCalendlyAccessToken({
        refreshToken: parsed.refreshToken,
        clientId,
        clientSecret,
      });
      const updatedPayload: CalendlyTokenPayload = {
        ...parsed,
        accessToken: refreshed.accessToken,
        refreshToken: refreshed.refreshToken,
        expiresAt: Date.now() + refreshed.expiresIn * 1000,
      };
      return {
        payload: updatedPayload,
        refreshedSealedSession: sealCalendlyTokenPayload(updatedPayload),
      };
    }
  }

  return { payload: parsed };
}

export async function fetchCalendlyUser(
  accessToken: string
): Promise<CalendlyUserResource> {
  const res = await fetch(`${CALENDLY_API_BASE}/users/me`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.resource) {
    throw new Error(
      String(data?.message || data?.title || 'Unable to fetch Calendly user profile.')
    );
  }
  const r = data.resource;
  return {
    uri: String(r.uri || ''),
    name: String(r.name || 'Calendly User'),
    email: String(r.email || ''),
    scheduling_url: String(r.scheduling_url || ''),
    timezone: String(r.timezone || 'UTC'),
    current_organization: String(r.current_organization || ''),
  };
}

export async function fetchCalendlyEventTypes(
  accessToken: string,
  userUri: string
): Promise<CalendlyEventTypeItem[]> {
  const qs = new URLSearchParams({
    user: userUri,
    active: 'true',
    count: '50',
  });
  const res = await fetch(`${CALENDLY_API_BASE}/event_types?${qs.toString()}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      String(data?.message || data?.title || 'Unable to fetch Calendly event types.')
    );
  }
  const collection = Array.isArray(data?.collection) ? data.collection : [];
  return collection.map((item: Record<string, unknown>) => ({
    uri: String(item.uri || ''),
    name: String(item.name || 'Meeting'),
    slug: String(item.slug || ''),
    duration: typeof item.duration === 'number' ? item.duration : 30,
    scheduling_url: String(item.scheduling_url || ''),
    active: Boolean(item.active),
    kind: item.kind ? String(item.kind) : undefined,
    color: item.color ? String(item.color) : undefined,
    description_plain: item.description_plain
      ? String(item.description_plain)
      : undefined,
  }));
}

export async function fetchCalendlyAvailableTimes(params: {
  accessToken: string;
  eventTypeUri: string;
  startTimeIso: string;
  endTimeIso: string;
}): Promise<CalendlyAvailableSlot[]> {
  const qs = new URLSearchParams({
    event_type: params.eventTypeUri,
    start_time: params.startTimeIso,
    end_time: params.endTimeIso,
  });
  const res = await fetch(
    `${CALENDLY_API_BASE}/event_type_available_times?${qs.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        Accept: 'application/json',
      },
    }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      String(data?.message || data?.title || 'Unable to fetch Calendly availability.')
    );
  }
  const collection = Array.isArray(data?.collection) ? data.collection : [];
  return collection.map((slot: Record<string, unknown>) => ({
    status: String(slot.status || 'available'),
    start_time: String(slot.start_time || ''),
    invitees_remaining:
      typeof slot.invitees_remaining === 'number' ? slot.invitees_remaining : 1,
    scheduling_url: String(slot.scheduling_url || ''),
  }));
}

export async function createCalendlySingleUseLink(params: {
  accessToken: string;
  eventTypeUri: string;
}): Promise<{ bookingUrl: string; owner: string }> {
  const res = await fetch(`${CALENDLY_API_BASE}/scheduling_links`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      max_event_count: 1,
      owner: params.eventTypeUri,
      owner_type: 'EventType',
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.resource?.booking_url) {
    throw new Error(
      String(data?.message || data?.title || 'Unable to create Calendly scheduling link.')
    );
  }
  return {
    bookingUrl: String(data.resource.booking_url),
    owner: String(data.resource.owner || params.eventTypeUri),
  };
}

export async function createCalendlyWebhookSubscription(params: {
  accessToken: string;
  callbackUrl: string;
  organizationUri: string;
  userUri: string;
  signingKey?: string;
}): Promise<{ uri: string; callbackUrl: string; state: string }> {
  const body: Record<string, unknown> = {
    url: params.callbackUrl,
    events: ['invitee.created', 'invitee.canceled'],
    organization: params.organizationUri,
    user: params.userUri,
    scope: 'user',
  };
  if (params.signingKey) {
    body.signing_key = params.signingKey;
  }

  const res = await fetch(`${CALENDLY_API_BASE}/webhook_subscriptions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.resource?.uri) {
    throw new Error(
      String(
        data?.message ||
          data?.title ||
          'Unable to create Calendly webhook subscription.'
      )
    );
  }
  return {
    uri: String(data.resource.uri),
    callbackUrl: String(data.resource.callback_url || params.callbackUrl),
    state: String(data.resource.state || 'active'),
  };
}

export function verifyCalendlyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  signingKey: string
): boolean {
  if (!signatureHeader || !signingKey) return false;
  const parts = signatureHeader.split(',').reduce<Record<string, string>>((acc, part) => {
    const [k, v] = part.split('=');
    if (k && v) acc[k.trim()] = v.trim();
    return acc;
  }, {});

  const timestamp = parts.t;
  const signature = parts.v1;
  if (!timestamp || !signature) return false;

  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum)) return false;
  // Reject stale webhook replays older than 10 minutes
  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - tsNum) > 600) return false;

  const expected = crypto
    .createHmac('sha256', signingKey)
    .update(`${timestamp}.${rawBody}`, 'utf8')
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'hex');
  const receivedBuf = Buffer.from(signature, 'hex');
  if (expectedBuf.length === 0 || expectedBuf.length !== receivedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

export interface CalendlyEventTypeLocation {
  kind: string;
  location?: string;
  additional_info?: string;
}

export async function fetchCalendlyEventTypeDetail(params: {
  accessToken: string;
  eventTypeUri: string;
}): Promise<{
  locations: CalendlyEventTypeLocation[];
  hasRequiredCustomQuestions: boolean;
}> {
  try {
    const parsed = new URL(params.eventTypeUri);
    if (
      parsed.protocol !== 'https:' ||
      parsed.hostname !== 'api.calendly.com' ||
      !parsed.pathname.startsWith('/event_types/')
    ) {
      return { locations: [], hasRequiredCustomQuestions: false };
    }
    const res = await fetch(parsed.toString(), {
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        Accept: 'application/json',
      },
    });
    if (!res.ok) {
      return { locations: [], hasRequiredCustomQuestions: false };
    }
    const data = await res.json().catch(() => ({}));
    const resource = data?.resource as Record<string, unknown> | undefined;
    const rawLocations = Array.isArray(resource?.locations)
      ? (resource.locations as Record<string, unknown>[])
      : [];
    const locations: CalendlyEventTypeLocation[] = rawLocations
      .filter((loc) => loc && typeof loc.kind === 'string')
      .map((loc) => ({
        kind: String(loc.kind),
        ...(typeof loc.location === 'string' && loc.location
          ? { location: loc.location }
          : {}),
        ...(typeof loc.additional_info === 'string' && loc.additional_info
          ? { additional_info: loc.additional_info }
          : {}),
      }));

    const customQuestions = Array.isArray(resource?.custom_questions)
      ? (resource.custom_questions as Record<string, unknown>[])
      : [];
    const hasRequiredCustomQuestions = customQuestions.some(
      (q) => q && q.enabled !== false && q.required === true
    );

    return { locations, hasRequiredCustomQuestions };
  } catch {
    return { locations: [], hasRequiredCustomQuestions: false };
  }
}

export interface CreateCalendlyInviteeResult {
  booked: boolean;
  inviteeUri?: string;
  eventUri?: string;
  cancelUrl?: string;
  rescheduleUrl?: string;
  startTime?: string;
  fallbackReason?: 'plan_required' | 'additional_input_required' | 'api_error';
  errorMessage?: string;
}

export async function createCalendlyInvitee(params: {
  accessToken: string;
  eventTypeUri: string;
  startTimeIso: string;
  email: string;
  name: string;
  timezone?: string;
}): Promise<CreateCalendlyInviteeResult> {
  const detail = await fetchCalendlyEventTypeDetail({
    accessToken: params.accessToken,
    eventTypeUri: params.eventTypeUri,
  });

  if (detail.hasRequiredCustomQuestions) {
    return {
      booked: false,
      fallbackReason: 'additional_input_required',
      errorMessage: 'This event type requires additional booking questions.',
    };
  }

  const trimmedName = params.name.trim();
  const parts = trimmedName.split(/\s+/).filter(Boolean);
  const firstName = parts[0] || trimmedName || 'Guest';
  const lastName = parts.length > 1 ? parts.slice(1).join(' ') : undefined;

  const inviteeObj: Record<string, string> = {
    email: params.email.trim(),
    name: trimmedName || firstName,
    first_name: firstName,
    timezone: params.timezone?.trim() || 'UTC',
  };
  if (lastName) {
    inviteeObj.last_name = lastName;
  }

  const body: Record<string, unknown> = {
    event_type: params.eventTypeUri,
    start_time: params.startTimeIso,
    invitee: inviteeObj,
  };

  if (detail.locations.length > 0) {
    const primaryLoc = detail.locations[0];
    if (primaryLoc.kind === 'ask_invitee') {
      return {
        booked: false,
        fallbackReason: 'additional_input_required',
        errorMessage: 'Invitee location input is required.',
      };
    }
    body.location = {
      kind: primaryLoc.kind,
      ...(primaryLoc.location ? { location: primaryLoc.location } : {}),
    };
  }

  const res = await fetch(`${CALENDLY_API_BASE}/invitees`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  if (res.ok && data?.resource) {
    const r = data.resource as Record<string, unknown>;
    return {
      booked: true,
      inviteeUri: typeof r.uri === 'string' ? r.uri : undefined,
      eventUri: typeof r.event === 'string' ? r.event : undefined,
      cancelUrl: typeof r.cancel_url === 'string' ? r.cancel_url : undefined,
      rescheduleUrl:
        typeof r.reschedule_url === 'string' ? r.reschedule_url : undefined,
      startTime: params.startTimeIso,
    };
  }

  const message = String(
    data?.message || data?.title || 'Unable to confirm Calendly booking directly.'
  );
  const lower = message.toLowerCase();
  const isPlanRestriction =
    res.status === 402 ||
    res.status === 403 ||
    lower.includes('upgrade') ||
    lower.includes('paid') ||
    lower.includes('permission') ||
    lower.includes('not authorized');

  const needsExtraInput =
    res.status === 400 &&
    (lower.includes('location') ||
      lower.includes('question') ||
      lower.includes('required'));

  return {
    booked: false,
    fallbackReason: isPlanRestriction
      ? 'plan_required'
      : needsExtraInput
        ? 'additional_input_required'
        : 'api_error',
    errorMessage: message,
  };
}

export function buildSafeBookingEmbedUrl(params: {
  rawUrl: string;
  embedDomain?: string;
  name?: string;
  email?: string;
}): string {
  const trimmed = params.rawUrl.trim();
  if (!trimmed) return '';
  try {
    const candidate = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:') return '';
    const host = parsed.hostname.toLowerCase();
    const isCalendly = host === 'calendly.com' || host.endsWith('.calendly.com');

    if (isCalendly) {
      if (params.embedDomain) {
        parsed.searchParams.set('embed_domain', params.embedDomain.slice(0, 120));
      }
      parsed.searchParams.set('embed_type', 'Inline');
      parsed.searchParams.set('hide_gdpr_banner', '1');
      if (params.name?.trim()) {
        parsed.searchParams.set('name', params.name.trim().slice(0, 120));
      }
      if (params.email?.trim()) {
        parsed.searchParams.set('email', params.email.trim().slice(0, 200));
      }
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

