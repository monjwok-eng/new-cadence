import { NextRequest, NextResponse } from 'next/server';
import {
  isExternalProviderId,
  normalizeReadableText,
  unsealJsonPayload,
} from '@/lib/integrations-oauth';

function extractAccessToken(
  req: NextRequest,
  provider: string
): { token: string | null; error?: string } {
  const authHeader = req.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return { token: null, error: 'Missing authorization token.' };
  }
  const rawToken = authHeader.slice('Bearer '.length).trim();
  if (!rawToken) {
    return { token: null, error: 'Empty authorization token.' };
  }

  if (provider === 'google-drive') {
    return { token: rawToken };
  }

  const unsealed = unsealJsonPayload<{
    provider: string;
    accessToken: string;
    exp: number;
  }>(rawToken);
  if (!unsealed || unsealed.provider !== provider || unsealed.exp < Date.now()) {
    return { token: null, error: 'Session expired. Please reconnect your account.' };
  }
  return { token: unsealed.accessToken };
}

function extractNotionRichText(block: Record<string, unknown>): string {
  const type = String(block.type || '');
  const inner = block[type] as Record<string, unknown> | undefined;
  if (!inner || !Array.isArray(inner.rich_text)) return '';
  return inner.rich_text
    .map((rt: Record<string, unknown>) => String(rt?.plain_text || ''))
    .join('');
}

function ensureSupportedFilename(name: string): string {
  const cleaned = name.replace(/[\\/:*?"<>|]/g, '_').trim() || 'imported-file';
  const lower = cleaned.toLowerCase();
  if (
    lower.endsWith('.pdf') ||
    lower.endsWith('.txt') ||
    lower.endsWith('.md') ||
    lower.endsWith('.docx')
  ) {
    return cleaned.slice(0, 120);
  }
  return `${cleaned.slice(0, 110)}.txt`;
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  if (provider !== 'google-drive' && !isExternalProviderId(provider)) {
    return NextResponse.json({ error: 'Unsupported provider.' }, { status: 400 });
  }

  const { token, error } = extractAccessToken(req, provider);
  if (!token) {
    return NextResponse.json({ error: error || 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const id = typeof body?.id === 'string' ? body.id.trim() : '';
    const name = typeof body?.name === 'string' ? body.name.trim() : 'Imported Document';
    const mimeType = typeof body?.mimeType === 'string' ? body.mimeType.trim() : '';
    const webUrl = typeof body?.webUrl === 'string' ? body.webUrl.trim() : undefined;
    const extra = (body?.extra && typeof body.extra === 'object' ? body.extra : {}) as Record<
      string,
      string
    >;

    if (!id || id.length > 512) {
      return NextResponse.json({ error: 'Invalid file identifier.' }, { status: 400 });
    }

    let rawText = '';

    if (provider === 'google-drive') {
      const safeId = encodeURIComponent(id);
      if (mimeType === 'application/vnd.google-apps.document') {
        const res = await fetch(
          `https://www.googleapis.com/drive/v3/files/${safeId}/export?mimeType=text/plain`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!res.ok) throw new Error('Unable to export Google Doc content.');
        rawText = await res.text();
      } else if (mimeType === 'application/vnd.google-apps.spreadsheet') {
        const res = await fetch(
          `https://www.googleapis.com/drive/v3/files/${safeId}/export?mimeType=text/csv`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!res.ok) throw new Error('Unable to export Google Sheet content.');
        rawText = await res.text();
      } else if (mimeType === 'application/vnd.google-apps.presentation') {
        const res = await fetch(
          `https://www.googleapis.com/drive/v3/files/${safeId}/export?mimeType=text/plain`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!res.ok) throw new Error('Unable to export Google Slides content.');
        rawText = await res.text();
      } else {
        const res = await fetch(
          `https://www.googleapis.com/drive/v3/files/${safeId}?alt=media`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!res.ok) throw new Error('Unable to download Google Drive file.');
        const buf = await res.arrayBuffer();
        const text = new TextDecoder('utf-8', { fatal: false }).decode(buf);
        rawText = text.replace(/[^\x20-\x7E\n\r\t]/g, ' ').replace(/\s+/g, ' ');
      }
    } else if (provider === 'notion') {
      const res = await fetch(
        `https://api.notion.com/v1/blocks/${encodeURIComponent(id)}/children?page_size=100`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Notion-Version': '2022-06-28',
          },
        }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || 'Unable to read Notion page content.');
      }
      const lines = (Array.isArray(data?.results) ? data.results : [])
        .map((b: Record<string, unknown>) => extractNotionRichText(b))
        .filter(Boolean);
      rawText = `${name}\n\n${lines.join('\n')}`;
    } else if (provider === 'dropbox') {
      const targetPath = extra.path || id;
      const dropboxArg = JSON.stringify({ path: targetPath }).replace(
        /[\u007f-\uffff]/g,
        (c) => `\\u${`0000${c.charCodeAt(0).toString(16)}`.slice(-4)}`
      );
      const res = await fetch('https://content.dropboxapi.com/2/files/download', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Dropbox-API-Arg': dropboxArg,
        },
      });
      if (!res.ok) throw new Error('Unable to download Dropbox file.');
      const buf = await res.arrayBuffer();
      rawText = new TextDecoder('utf-8', { fatal: false })
        .decode(buf)
        .replace(/[^\x20-\x7E\n\r\t]/g, ' ');
    } else if (provider === 'onedrive') {
      const res = await fetch(
        `https://graph.microsoft.com/v1.0/me/drive/items/${encodeURIComponent(id)}/content`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) throw new Error('Unable to download OneDrive file.');
      const buf = await res.arrayBuffer();
      rawText = new TextDecoder('utf-8', { fatal: false })
        .decode(buf)
        .replace(/[^\x20-\x7E\n\r\t]/g, ' ');
    } else if (provider === 'box') {
      const res = await fetch(
        `https://api.box.com/2.0/files/${encodeURIComponent(id)}/content`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) throw new Error('Unable to download Box file.');
      const buf = await res.arrayBuffer();
      rawText = new TextDecoder('utf-8', { fatal: false })
        .decode(buf)
        .replace(/[^\x20-\x7E\n\r\t]/g, ' ');
    } else if (provider === 'github') {
      const repo = extra.repo || '';
      const path = extra.path || '';
      if (
        !/^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/.test(repo) ||
        !path ||
        path.startsWith('/') ||
        path.includes('..') ||
        path.includes('\0')
      ) {
        return NextResponse.json({ error: 'Invalid GitHub repository file path.' }, { status: 400 });
      }
      const encodedPath = path
        .split('/')
        .map((seg) => encodeURIComponent(seg))
        .join('/');
      const res = await fetch(`https://api.github.com/repos/${repo}/contents/${encodedPath}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github.raw+json',
          'User-Agent': 'Cadence-KB-Importer',
        },
      });
      if (!res.ok) throw new Error('Unable to read GitHub file content.');
      rawText = await res.text();
    }

    const extractedText = normalizeReadableText(rawText, name);
    const fileName = ensureSupportedFilename(name);

    return NextResponse.json({
      success: true,
      fileName,
      originalName: name,
      extractedText,
      sourceUrl: webUrl,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to import file.' },
      { status: 500 }
    );
  }
}
