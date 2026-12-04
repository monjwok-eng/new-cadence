import dns from 'node:dns/promises';
import net from 'node:net';
import {
  ActionHeaderEntry,
  AgentAction,
  AgentWidget,
  InlineWidgetAttachment,
} from '@/lib/types';

const MAX_RESPONSE_BYTES = 256 * 1024;
const REQUEST_TIMEOUT_MS = 8000;
const FORBIDDEN_HEADER_NAMES = new Set([
  'host',
  'content-length',
  'connection',
  'transfer-encoding',
  'cookie',
  'x-forwarded-for',
  'x-real-ip',
]);

function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split('.').map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a >= 224) return true; // Multicast & reserved
  return false;
}

function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.trim().toLowerCase();
  if (net.isIPv4(normalized)) {
    return isPrivateOrReservedIpv4(normalized);
  }
  if (net.isIPv6(normalized)) {
    if (normalized === '::' || normalized === '::1') return true;
    if (normalized.startsWith('::ffff:')) {
      return isPrivateOrReservedIpv4(normalized.slice(7));
    }
    if (
      normalized.startsWith('fe80:') ||
      normalized.startsWith('fc') ||
      normalized.startsWith('fd') ||
      normalized.startsWith('ff')
    ) {
      return true;
    }
    return false;
  }
  return true;
}

export async function validateOutboundApiUrl(rawUrl: string): Promise<URL> {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    throw new Error('Action API URL is empty.');
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Invalid API URL format.');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Only http and https URLs are permitted.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('URLs with embedded credentials are not allowed.');
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname === 'metadata.google.internal' ||
    hostname === '169.254.169.254'
  ) {
    throw new Error('Local or internal hostnames are not permitted.');
  }

  if (net.isIP(hostname)) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new Error('Private or reserved IP addresses are not permitted.');
    }
    return parsed;
  }

  let resolved: Array<{ address: string }>;
  try {
    resolved = await dns.lookup(hostname, { all: true });
  } catch {
    throw new Error(`Unable to resolve hostname "${hostname}".`);
  }

  if (!resolved || resolved.length === 0) {
    throw new Error(`Hostname "${hostname}" did not resolve to any address.`);
  }
  for (const record of resolved) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error('Target hostname resolves to a restricted network address.');
    }
  }

  return parsed;
}

function normalizeResponseRecord(parsed: unknown): Record<string, unknown> {
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    return parsed as Record<string, unknown>;
  }
  if (Array.isArray(parsed)) {
    return { items: parsed };
  }
  return { value: parsed };
}

export async function executeActionApiCall(params: {
  apiUrl: string;
  apiMethod?: 'GET' | 'POST';
  apiHeaders?: ActionHeaderEntry[];
  inputArgs: Record<string, unknown>;
}): Promise<{
  ok: boolean;
  status: number;
  data: Record<string, unknown>;
  error?: string;
}> {
  const { apiUrl, apiMethod = 'GET', apiHeaders = [], inputArgs } = params;
  const targetUrl = await validateOutboundApiUrl(apiUrl);
  const method = apiMethod === 'POST' ? 'POST' : 'GET';

  if (method === 'GET') {
    for (const [k, v] of Object.entries(inputArgs || {})) {
      if (v === undefined || v === null || v === '') continue;
      targetUrl.searchParams.set(
        k,
        typeof v === 'object' ? JSON.stringify(v) : String(v)
      );
    }
  }

  const headers: Record<string, string> = {
    Accept: 'application/json, text/plain;q=0.9',
  };
  if (method === 'POST') {
    headers['Content-Type'] = 'application/json';
  }
  for (const entry of apiHeaders.slice(0, 20)) {
    const key = String(entry.key || '')
      .replace(/[\r\n]/g, '')
      .trim();
    const value = String(entry.value || '')
      .replace(/[\r\n]/g, '')
      .trim();
    if (!key || FORBIDDEN_HEADER_NAMES.has(key.toLowerCase())) continue;
    headers[key] = value;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(targetUrl.toString(), {
      method,
      headers,
      body: method === 'POST' ? JSON.stringify(inputArgs || {}) : undefined,
      redirect: 'error',
      signal: controller.signal,
    });

    const reader = res.body?.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          totalBytes += value.byteLength;
          if (totalBytes > MAX_RESPONSE_BYTES) {
            reader.cancel().catch(() => {});
            throw new Error('API response exceeded 256 KB size limit.');
          }
          chunks.push(value);
        }
      }
    }

    const decoder = new TextDecoder();
    const rawText = chunks.map((c) => decoder.decode(c, { stream: true })).join('') + decoder.decode();

    let parsed: unknown = {};
    if (rawText.trim()) {
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = { text: rawText.slice(0, 2000) };
      }
    }

    const record = normalizeResponseRecord(parsed);
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        data: record,
        error: `Endpoint returned HTTP ${res.status}`,
      };
    }

    return {
      ok: true,
      status: res.status,
      data: record,
    };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.name === 'AbortError'
          ? 'API request timed out after 8 seconds.'
          : err.message
        : 'API request failed.';
    return {
      ok: false,
      status: 500,
      data: {},
      error: message,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function executeAgentAction(params: {
  action: AgentAction;
  widget: AgentWidget;
  inputArgs: Record<string, unknown>;
}): Promise<{
  ok: boolean;
  mergedData: Record<string, unknown>;
  apiResponse?: Record<string, unknown>;
  error?: string;
  widgetAttachment: InlineWidgetAttachment;
}> {
  const { action, widget, inputArgs } = params;
  let apiResponse: Record<string, unknown> | undefined;
  let ok = true;
  let error: string | undefined;

  if (action.actionType === 'call_api_and_show_widget' && action.apiUrl?.trim()) {
    try {
      const apiRes = await executeActionApiCall({
        apiUrl: action.apiUrl,
        apiMethod: action.apiMethod || 'GET',
        apiHeaders: action.apiHeaders || [],
        inputArgs,
      });
      ok = apiRes.ok;
      apiResponse = apiRes.data;
      error = apiRes.error;
    } catch (err) {
      ok = false;
      error = err instanceof Error ? err.message : 'Unable to execute API action.';
    }
  }

  const mergedData: Record<string, unknown> = {
    ...(widget.defaultExample || {}),
    ...(inputArgs || {}),
    ...(apiResponse || {}),
  };

  const widgetAttachment: InlineWidgetAttachment = {
    widgetId: widget.id,
    widgetName: widget.name,
    actionId: action.id,
    actionName: action.name,
    code: widget.code,
    data: mergedData,
  };

  return {
    ok,
    mergedData,
    apiResponse,
    error,
    widgetAttachment,
  };
}
