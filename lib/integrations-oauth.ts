import crypto from 'crypto';

export type ExternalProviderId =
  | 'notion'
  | 'dropbox'
  | 'onedrive'
  | 'box'
  | 'github';

export interface ProviderOAuthMeta {
  id: ExternalProviderId;
  label: string;
  clientIdEnv: string;
  clientSecretEnv: string;
  authUrl: string;
  tokenUrl: string;
  scopes: string[];
  dashboardUrl: string;
}

export const EXTERNAL_PROVIDERS: Record<ExternalProviderId, ProviderOAuthMeta> = {
  notion: {
    id: 'notion',
    label: 'Notion',
    clientIdEnv: 'NOTION_CLIENT_ID',
    clientSecretEnv: 'NOTION_CLIENT_SECRET',
    authUrl: 'https://api.notion.com/v1/oauth/authorize',
    tokenUrl: 'https://api.notion.com/v1/oauth/token',
    scopes: [],
    dashboardUrl: 'https://www.notion.so/profile/integrations',
  },
  dropbox: {
    id: 'dropbox',
    label: 'Dropbox',
    clientIdEnv: 'DROPBOX_CLIENT_ID',
    clientSecretEnv: 'DROPBOX_CLIENT_SECRET',
    authUrl: 'https://www.dropbox.com/oauth2/authorize',
    tokenUrl: 'https://api.dropboxapi.com/oauth2/token',
    scopes: ['files.metadata.read', 'files.content.read', 'account_info.read'],
    dashboardUrl: 'https://www.dropbox.com/developers/apps',
  },
  onedrive: {
    id: 'onedrive',
    label: 'OneDrive',
    clientIdEnv: 'ONEDRIVE_CLIENT_ID',
    clientSecretEnv: 'ONEDRIVE_CLIENT_SECRET',
    authUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
    tokenUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
    scopes: ['Files.Read', 'User.Read'],
    dashboardUrl: 'https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade',
  },
  box: {
    id: 'box',
    label: 'Box',
    clientIdEnv: 'BOX_CLIENT_ID',
    clientSecretEnv: 'BOX_CLIENT_SECRET',
    authUrl: 'https://account.box.com/api/oauth2/authorize',
    tokenUrl: 'https://api.box.com/oauth2/token',
    scopes: ['root_readonly'],
    dashboardUrl: 'https://app.box.com/developers/console',
  },
  github: {
    id: 'github',
    label: 'GitHub',
    clientIdEnv: 'GITHUB_CLIENT_ID',
    clientSecretEnv: 'GITHUB_CLIENT_SECRET',
    authUrl: 'https://github.com/login/oauth/authorize',
    tokenUrl: 'https://github.com/login/oauth/access_token',
    scopes: ['repo', 'read:user'],
    dashboardUrl: 'https://github.com/settings/developers',
  },
};

export function isExternalProviderId(value: string): value is ExternalProviderId {
  return value in EXTERNAL_PROVIDERS;
}

export function getProviderCredentials(provider: ExternalProviderId): {
  configured: boolean;
  clientId: string;
  clientSecret: string;
  meta: ProviderOAuthMeta;
} {
  const meta = EXTERNAL_PROVIDERS[provider];
  const clientId = (process.env[meta.clientIdEnv] || '').trim();
  const clientSecret = (process.env[meta.clientSecretEnv] || '').trim();
  return {
    configured: Boolean(clientId && clientSecret),
    clientId,
    clientSecret,
    meta,
  };
}

export function resolveAppBaseUrl(requestOrigin: string): string {
  const envUrl = (process.env.APP_URL || '').trim();
  if (envUrl) {
    try {
      const parsed = new URL(envUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // Fallback below
    }
  }
  return requestOrigin.replace(/\/$/, '');
}

const globalForKey = globalThis as unknown as {
  __cadenceOAuthAesKey?: Buffer;
};

function getAesKey(): Buffer {
  const rawSecret = (process.env.OAUTH_STATE_SECRET || '').trim();
  if (rawSecret) {
    return crypto.createHash('sha256').update(rawSecret).digest();
  }
  if (!globalForKey.__cadenceOAuthAesKey) {
    globalForKey.__cadenceOAuthAesKey = crypto.randomBytes(32);
  }
  return globalForKey.__cadenceOAuthAesKey;
}

export function sealJsonPayload(payload: Record<string, unknown>): string {
  const key = getAesKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const plaintext = Buffer.from(JSON.stringify(payload), 'utf8');
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString('base64url');
}

export function unsealJsonPayload<T = Record<string, unknown>>(token: string): T | null {
  try {
    const raw = Buffer.from(token, 'base64url');
    if (raw.length < 28) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const encrypted = raw.subarray(28);
    const key = getAesKey();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return JSON.parse(decrypted.toString('utf8')) as T;
  } catch {
    return null;
  }
}

export function normalizeReadableText(raw: string, fallbackName: string): string {
  const cleaned = raw
    .replace(/\r\n/g, '\n')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, ' ')
    .trim();
  if (cleaned.length >= 10) {
    return cleaned.slice(0, 19500);
  }
  return `Imported file: ${fallbackName}`.slice(0, 19500);
}
