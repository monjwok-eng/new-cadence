import { NextRequest, NextResponse } from 'next/server';
import { isExternalProviderId, unsealJsonPayload } from '@/lib/integrations-oauth';

export interface ExternalProviderItem {
  id: string;
  name: string;
  subtitle: string;
  mimeType?: string;
  sizeBytes?: number;
  webUrl?: string;
  extra?: Record<string, string>;
}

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

export async function GET(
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

  const query = (req.nextUrl.searchParams.get('q') || '').trim();
  const repoParam = (req.nextUrl.searchParams.get('repo') || '').trim();

  try {
    if (provider === 'google-drive') {
      const escapedQuery = query.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      const qParts = [
        'trashed = false',
        "mimeType != 'application/vnd.google-apps.folder'",
      ];
      if (escapedQuery) {
        qParts.push(`name contains '${escapedQuery}'`);
      }
      const params = new URLSearchParams({
        q: qParts.join(' and '),
        pageSize: '40',
        orderBy: 'modifiedTime desc',
        fields: 'files(id,name,mimeType,size,modifiedTime,webViewLink)',
        supportsAllDrives: 'true',
        includeItemsFromAllDrives: 'true',
      });
      const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        return NextResponse.json(
          { error: data?.error?.message || 'Unable to list Google Drive files.' },
          { status: res.status === 401 ? 401 : 502 }
        );
      }
      const items: ExternalProviderItem[] = Array.isArray(data?.files)
        ? data.files.map((f: Record<string, unknown>) => ({
            id: String(f.id || ''),
            name: String(f.name || 'Untitled File'),
            subtitle: String(f.mimeType || 'Google Drive file'),
            mimeType: String(f.mimeType || ''),
            sizeBytes: f.size ? Number(f.size) : undefined,
            webUrl: f.webViewLink ? String(f.webViewLink) : undefined,
          }))
        : [];
      return NextResponse.json({ items });
    }

    if (provider === 'notion') {
      const res = await fetch('https://api.notion.com/v1/search', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Notion-Version': '2022-06-28',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...(query ? { query } : {}),
          page_size: 40,
          filter: { property: 'object', value: 'page' },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        return NextResponse.json(
          { error: data?.message || 'Unable to list Notion pages.' },
          { status: res.status === 401 ? 401 : 502 }
        );
      }
      const items: ExternalProviderItem[] = Array.isArray(data?.results)
        ? data.results.map((page: Record<string, unknown>) => {
            const props = (page.properties || {}) as Record<string, Record<string, unknown>>;
            let title = 'Untitled Notion Page';
            for (const prop of Object.values(props)) {
              if (prop?.type === 'title' && Array.isArray(prop.title)) {
                const joined = prop.title
                  .map((t: Record<string, unknown>) => String(t?.plain_text || ''))
                  .join('')
                  .trim();
                if (joined) {
                  title = joined;
                  break;
                }
              }
            }
            return {
              id: String(page.id || ''),
              name: title,
              subtitle: 'Notion Page',
              webUrl: page.url ? String(page.url) : undefined,
            };
          })
        : [];
      return NextResponse.json({ items });
    }

    if (provider === 'dropbox') {
      const res = await fetch('https://api.dropboxapi.com/2/files/list_folder', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          path: '',
          recursive: true,
          limit: 60,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        return NextResponse.json(
          { error: data?.error_summary || 'Unable to list Dropbox files.' },
          { status: res.status === 401 ? 401 : 502 }
        );
      }
      const entries = Array.isArray(data?.entries) ? data.entries : [];
      const qLower = query.toLowerCase();
      const items: ExternalProviderItem[] = entries
        .filter((e: Record<string, unknown>) => e['.tag'] === 'file')
        .filter((e: Record<string, unknown>) =>
          !qLower || String(e.name || '').toLowerCase().includes(qLower)
        )
        .map((e: Record<string, unknown>) => ({
          id: String(e.path_lower || e.id || ''),
          name: String(e.name || 'Dropbox File'),
          subtitle: String(e.path_display || 'Dropbox'),
          sizeBytes: typeof e.size === 'number' ? e.size : undefined,
          extra: { path: String(e.path_lower || e.path_display || '') },
        }));
      return NextResponse.json({ items });
    }

    if (provider === 'onedrive') {
      const endpoint = query
        ? `https://graph.microsoft.com/v1.0/me/drive/root/search(q='${encodeURIComponent(query)}')?$top=40`
        : 'https://graph.microsoft.com/v1.0/me/drive/root/children?$top=40';
      const res = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        return NextResponse.json(
          { error: data?.error?.message || 'Unable to list OneDrive files.' },
          { status: res.status === 401 ? 401 : 502 }
        );
      }
      const items: ExternalProviderItem[] = (Array.isArray(data?.value) ? data.value : [])
        .filter((item: Record<string, unknown>) => Boolean(item.file))
        .map((item: Record<string, unknown>) => ({
          id: String(item.id || ''),
          name: String(item.name || 'OneDrive File'),
          subtitle: 'OneDrive File',
          sizeBytes: typeof item.size === 'number' ? item.size : undefined,
          webUrl: item.webUrl ? String(item.webUrl) : undefined,
        }));
      return NextResponse.json({ items });
    }

    if (provider === 'box') {
      const endpoint = query
        ? `https://api.box.com/2.0/search?query=${encodeURIComponent(query)}&type=file&limit=40`
        : 'https://api.box.com/2.0/folders/0/items?limit=40&fields=id,name,type,size,modified_at';
      const res = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        return NextResponse.json(
          { error: data?.message || 'Unable to list Box files.' },
          { status: res.status === 401 ? 401 : 502 }
        );
      }
      const items: ExternalProviderItem[] = (Array.isArray(data?.entries) ? data.entries : [])
        .filter((entry: Record<string, unknown>) => entry.type === 'file')
        .map((entry: Record<string, unknown>) => ({
          id: String(entry.id || ''),
          name: String(entry.name || 'Box File'),
          subtitle: 'Box File',
          sizeBytes: typeof entry.size === 'number' ? entry.size : undefined,
        }));
      return NextResponse.json({ items });
    }

    if (provider === 'github') {
      if (repoParam && /^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/.test(repoParam)) {
        const repoRes = await fetch(`https://api.github.com/repos/${repoParam}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/vnd.github+json',
            'User-Agent': 'Cadence-KB-Importer',
          },
        });
        const repoData = await repoRes.json();
        const branch = String(repoData?.default_branch || 'main');
        const treeRes = await fetch(
          `https://api.github.com/repos/${repoParam}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: 'application/vnd.github+json',
              'User-Agent': 'Cadence-KB-Importer',
            },
          }
        );
        const treeData = await treeRes.json();
        const qLower = query.toLowerCase();
        const items: ExternalProviderItem[] = (Array.isArray(treeData?.tree) ? treeData.tree : [])
          .filter(
            (n: Record<string, unknown>) =>
              n.type === 'blob' &&
              /\.(md|mdx|txt|rst|csv|json)$/i.test(String(n.path || ''))
          )
          .filter((n: Record<string, unknown>) =>
            !qLower || String(n.path || '').toLowerCase().includes(qLower)
          )
          .slice(0, 60)
          .map((n: Record<string, unknown>) => ({
            id: `${repoParam}:${String(n.path || '')}`,
            name: String(n.path || ''),
            subtitle: `${repoParam} (${branch})`,
            sizeBytes: typeof n.size === 'number' ? n.size : undefined,
            extra: { repo: repoParam, path: String(n.path || '') },
          }));
        return NextResponse.json({ items, mode: 'files', repo: repoParam });
      }

      const reposRes = await fetch(
        'https://api.github.com/user/repos?per_page=30&sort=updated',
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/vnd.github+json',
            'User-Agent': 'Cadence-KB-Importer',
          },
        }
      );
      const repos = await reposRes.json();
      if (!reposRes.ok) {
        return NextResponse.json(
          { error: repos?.message || 'Unable to list GitHub repositories.' },
          { status: reposRes.status === 401 ? 401 : 502 }
        );
      }
      const qLower = query.toLowerCase();
      const items: ExternalProviderItem[] = (Array.isArray(repos) ? repos : [])
        .filter((r: Record<string, unknown>) =>
          !qLower || String(r.full_name || '').toLowerCase().includes(qLower)
        )
        .map((r: Record<string, unknown>) => ({
          id: String(r.full_name || ''),
          name: String(r.full_name || ''),
          subtitle: r.private ? 'Private Repository' : 'Public Repository',
          webUrl: r.html_url ? String(r.html_url) : undefined,
          extra: { isRepo: 'true', repo: String(r.full_name || '') },
        }));
      return NextResponse.json({ items, mode: 'repos' });
    }

    return NextResponse.json({ items: [] });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to fetch files from provider.' },
      { status: 500 }
    );
  }
}
