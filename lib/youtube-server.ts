export interface YouTubeExtractedPage {
  url: string;
  title: string;
  markdown: string;
}

export interface YouTubeExtractionResult {
  success: boolean;
  title: string;
  combinedMarkdown: string;
  pages: YouTubeExtractedPage[];
  discoveredLinks: string[];
  provider: string;
  error?: string;
}

const YT_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
  Cookie: 'CONSENT=YES+cb.20210328-17-p0.en+FX+678;',
};

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const cp = parseInt(hex, 16);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const cp = parseInt(dec, 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : '';
    });
}

function extractBalancedJsonObject(source: string, marker: string): string | null {
  const idx = source.indexOf(marker);
  if (idx === -1) return null;
  const start = source.indexOf('{', idx + marker.length);
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < source.length; i++) {
    const ch = source[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) {
        return source.slice(start, i + 1);
      }
    }
  }

  return null;
}

export function isYouTubeUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'youtube.com' ||
      host.endsWith('.youtube.com') ||
      host === 'youtu.be' ||
      host === 'youtube-nocookie.com' ||
      host.endsWith('.youtube-nocookie.com')
    );
  } catch {
    return false;
  }
}

export function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.toLowerCase();

    if (host === 'youtu.be') {
      const seg = url.pathname.split('/').filter(Boolean)[0];
      return seg && /^[a-zA-Z0-9_-]{6,20}$/.test(seg) ? seg : null;
    }

    const vParam = url.searchParams.get('v');
    if (vParam && /^[a-zA-Z0-9_-]{6,20}$/.test(vParam)) {
      return vParam;
    }

    const parts = url.pathname.split('/').filter(Boolean);
    if (parts.length >= 2 && ['shorts', 'embed', 'live', 'v'].includes(parts[0])) {
      const id = parts[1];
      return /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
    }
  } catch {
    // ignore
  }
  return null;
}

function parseTranscriptXml(xml: string): string {
  const segments: string[] = [];

  // Standard timedtext format: <text start="..." dur="...">...</text>
  const textMatches = xml.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/gi);
  for (const m of textMatches) {
    const cleaned = decodeHtmlEntities(m[1].replace(/<[^>]+>/g, ' '))
      .replace(/\s+/g, ' ')
      .trim();
    if (cleaned) segments.push(cleaned);
  }

  // Fallback srv3 format: <p ...><s>...</s></p>
  if (segments.length === 0) {
    const pMatches = xml.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi);
    for (const m of pMatches) {
      const cleaned = decodeHtmlEntities(m[1].replace(/<[^>]+>/g, ' '))
        .replace(/\s+/g, ' ')
        .trim();
      if (cleaned) segments.push(cleaned);
    }
  }

  if (segments.length === 0) return '';

  // Group into readable paragraphs (~12 segments each)
  const paragraphs: string[] = [];
  for (let i = 0; i < segments.length; i += 12) {
    paragraphs.push(segments.slice(i, i + 12).join(' '));
  }
  return paragraphs.join('\n\n').trim();
}

async function fetchOEmbedMetadata(
  videoUrl: string
): Promise<{ title?: string; author?: string }> {
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(videoUrl)}&format=json`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (!res.ok) return {};
    const data = (await res.json()) as { title?: string; author_name?: string };
    return {
      title: typeof data.title === 'string' ? data.title.trim() : undefined,
      author: typeof data.author_name === 'string' ? data.author_name.trim() : undefined,
    };
  } catch {
    return {};
  }
}

async function extractSingleYouTubeVideo(
  videoId: string,
  originalUrl?: string
): Promise<YouTubeExtractedPage | null> {
  const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
  let title = '';
  let author = '';
  let description = '';
  let transcript = '';
  let durationSec = 0;

  try {
    const res = await fetch(`${canonicalUrl}&hl=en`, {
      headers: YT_HEADERS,
      signal: AbortSignal.timeout(15000),
    });

    if (res.ok) {
      const html = await res.text();
      const playerJsonStr =
        extractBalancedJsonObject(html, 'var ytInitialPlayerResponse =') ||
        extractBalancedJsonObject(html, 'ytInitialPlayerResponse =');

      if (playerJsonStr) {
        try {
          const playerData = JSON.parse(playerJsonStr) as {
            videoDetails?: {
              title?: string;
              author?: string;
              shortDescription?: string;
              lengthSeconds?: string;
            };
            captions?: {
              playerCaptionsTracklistRenderer?: {
                captionTracks?: Array<{
                  baseUrl?: string;
                  languageCode?: string;
                  kind?: string;
                }>;
              };
            };
          };

          title = playerData.videoDetails?.title?.trim() || '';
          author = playerData.videoDetails?.author?.trim() || '';
          description = playerData.videoDetails?.shortDescription?.trim() || '';
          durationSec = parseInt(playerData.videoDetails?.lengthSeconds || '0', 10) || 0;

          const tracks =
            playerData.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
          if (tracks.length > 0) {
            const preferredTrack =
              tracks.find(
                (t) =>
                  t.languageCode?.toLowerCase().startsWith('en') && t.kind !== 'asr'
              ) ||
              tracks.find((t) => t.languageCode?.toLowerCase().startsWith('en')) ||
              tracks[0];

            if (preferredTrack?.baseUrl) {
              const capRes = await fetch(preferredTrack.baseUrl, {
                headers: YT_HEADERS,
                signal: AbortSignal.timeout(10000),
              });
              if (capRes.ok) {
                const capXml = await capRes.text();
                transcript = parseTranscriptXml(capXml);
              }
            }
          }
        } catch {
          // Ignore malformed player JSON
        }
      }
    }
  } catch {
    // Fall back to oEmbed below
  }

  if (!title || !author) {
    const oembed = await fetchOEmbedMetadata(originalUrl || canonicalUrl);
    if (!title && oembed.title) title = oembed.title;
    if (!author && oembed.author) author = oembed.author;
  }

  if (!title && !description && !transcript) {
    return null;
  }

  const lines: string[] = [
    `YouTube Video: ${title || videoId}`,
    ...(author ? [`Channel: ${author}`] : []),
    `URL: ${canonicalUrl}`,
    ...(durationSec > 0
      ? [`Duration: ${Math.floor(durationSec / 60)}m ${durationSec % 60}s`]
      : []),
  ];

  if (description) {
    lines.push('', 'Description:', description.slice(0, 4000));
  }

  if (transcript) {
    lines.push('', 'Transcript:', transcript);
  }

  return {
    url: canonicalUrl,
    title: title || `YouTube Video (${videoId})`,
    markdown: lines.join('\n').trim(),
  };
}

function parseAtomFeedVideos(
  xml: string
): Array<{ videoId: string; title: string; description: string }> {
  const entries = xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/gi);
  const videos: Array<{ videoId: string; title: string; description: string }> = [];

  for (const m of entries) {
    const entry = m[1];
    const vidMatch = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/i);
    const titleMatch = entry.match(/<title>([\s\S]*?)<\/title>/i);
    const descMatch = entry.match(/<media:description>([\s\S]*?)<\/media:description>/i);

    const videoId = vidMatch?.[1]?.trim();
    if (!videoId) continue;

    videos.push({
      videoId,
      title: decodeHtmlEntities(titleMatch?.[1]?.trim() || videoId),
      description: decodeHtmlEntities(descMatch?.[1]?.trim() || ''),
    });
  }

  return videos;
}

async function resolveChannelIdFromUrl(channelUrl: string): Promise<string | null> {
  try {
    const parsed = new URL(channelUrl);
    const directMatch = parsed.pathname.match(/\/channel\/(UC[a-zA-Z0-9_-]+)/);
    if (directMatch?.[1]) return directMatch[1];

    const res = await fetch(channelUrl, {
      headers: YT_HEADERS,
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const html = await res.text();
    const metaMatch = html.match(/<meta\s+itemprop="identifier"\s+content="(UC[a-zA-Z0-9_-]+)"/i);
    if (metaMatch?.[1]) return metaMatch[1];
    const extMatch = html.match(/"externalId"\s*:\s*"(UC[a-zA-Z0-9_-]+)"/);
    if (extMatch?.[1]) return extMatch[1];
  } catch {
    // ignore
  }
  return null;
}

export async function extractYouTubeKnowledge(
  rawUrl: string,
  options?: { maxVideos?: number }
): Promise<YouTubeExtractionResult> {
  const maxVideos = Math.max(1, Math.min(10, options?.maxVideos ?? 5));

  try {
    const parsed = new URL(rawUrl);
    const videoId = extractYouTubeVideoId(rawUrl);
    const listId = parsed.searchParams.get('list');

    // Single video URL (watch, youtu.be, shorts, embed, live)
    if (videoId && !parsed.pathname.startsWith('/playlist')) {
      const page = await extractSingleYouTubeVideo(videoId, rawUrl);
      if (!page) {
        return {
          success: false,
          title: '',
          combinedMarkdown: '',
          pages: [],
          discoveredLinks: [],
          provider: 'youtube-transcript',
          error:
            'Could not extract transcript or metadata from this YouTube video. Please verify the video is public.',
        };
      }

      return {
        success: true,
        title: page.title,
        combinedMarkdown: page.markdown,
        pages: [page],
        discoveredLinks: [page.url],
        provider: 'youtube-transcript',
      };
    }

    // Playlist or Channel URL -> Atom RSS feed -> extract top videos + transcripts
    let feedUrl = '';
    if (listId && /^[a-zA-Z0-9_-]+$/.test(listId)) {
      feedUrl = `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(listId)}`;
    } else {
      const channelId = await resolveChannelIdFromUrl(rawUrl);
      if (channelId) {
        feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
      }
    }

    if (!feedUrl) {
      return {
        success: false,
        title: '',
        combinedMarkdown: '',
        pages: [],
        discoveredLinks: [],
        provider: 'youtube-transcript',
        error:
          'Unable to resolve this YouTube channel or playlist. Please check that the URL is public.',
      };
    }

    const feedRes = await fetch(feedUrl, {
      headers: YT_HEADERS,
      signal: AbortSignal.timeout(12000),
    });
    if (!feedRes.ok) {
      return {
        success: false,
        title: '',
        combinedMarkdown: '',
        pages: [],
        discoveredLinks: [],
        provider: 'youtube-transcript',
        error: 'Unable to fetch videos from this YouTube playlist or channel.',
      };
    }

    const feedXml = await feedRes.text();
    const feedTitleMatch = feedXml.match(/<feed\b[^>]*>[\s\S]*?<title>([\s\S]*?)<\/title>/i);
    const feedTitle = decodeHtmlEntities(feedTitleMatch?.[1]?.trim() || 'YouTube Channel');
    const feedVideos = parseAtomFeedVideos(feedXml).slice(0, maxVideos);

    if (feedVideos.length === 0) {
      return {
        success: false,
        title: feedTitle,
        combinedMarkdown: '',
        pages: [],
        discoveredLinks: [],
        provider: 'youtube-transcript',
        error: 'No public videos found in this YouTube playlist or channel.',
      };
    }

    const extractedPages = await Promise.all(
      feedVideos.map(async (v) => {
        const full = await extractSingleYouTubeVideo(v.videoId);
        if (full) return full;
        const fallbackLines = [
          `YouTube Video: ${v.title}`,
          `URL: https://www.youtube.com/watch?v=${v.videoId}`,
          ...(v.description ? ['', 'Description:', v.description.slice(0, 3000)] : []),
        ];
        return {
          url: `https://www.youtube.com/watch?v=${v.videoId}`,
          title: v.title,
          markdown: fallbackLines.join('\n'),
        };
      })
    );

    const combinedMarkdown = extractedPages
      .map((p) => p.markdown)
      .join('\n\n---\n\n')
      .trim();

    return {
      success: true,
      title: feedTitle,
      combinedMarkdown,
      pages: extractedPages,
      discoveredLinks: extractedPages.map((p) => p.url),
      provider: 'youtube-transcript',
    };
  } catch (err) {
    return {
      success: false,
      title: '',
      combinedMarkdown: '',
      pages: [],
      discoveredLinks: [],
      provider: 'youtube-transcript',
      error: err instanceof Error ? err.message : 'Failed to extract YouTube content.',
    };
  }
}
