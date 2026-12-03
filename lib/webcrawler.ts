/**
 * Firecrawl Integration Service
 * Documentation & Access: https://firecrawl.dev
 *
 * Provides LLM-ready website scraping and crawling with markdown extraction,
 * sitemap parsing, and multi-page link crawling for AI agent knowledge bases.
 */

import { isSafePublicHttpUrl } from '@/lib/widget-domain';

export const FIRECRAWL_API_KEY = process.env.FIRECRAWL_API_KEY || '';

const FIRECRAWL_SCRAPE_ENDPOINT = 'https://api.firecrawl.dev/v1/scrape';

export interface ScrapeOptions {
  timeoutMs?: number;
  onlyMainContent?: boolean;
  includeSelectors?: string[];
  excludeSelectors?: string[];
  customHeaders?: Record<string, string>;
}

export interface CrawlOptions extends ScrapeOptions {
  maxPages?: number;
  recursionDepth?: number;
  includePaths?: string[];
  excludePaths?: string[];
  allowedDomains?: string[];
}

export interface WebCrawlerScrapeResult {
  success: boolean;
  url: string;
  markdown: string;
  title: string;
  statusCode: number;
  links: string[];
  provider: 'firecrawl' | 'fallback';
  error?: string;
}

export interface WebCrawlerCrawlResult {
  success: boolean;
  seedUrl: string;
  title: string;
  combinedMarkdown: string;
  pagesScraped: number;
  pages: {
    url: string;
    title: string;
    markdown: string;
  }[];
  discoveredLinks: string[];
  provider: 'firecrawl' | 'fallback';
  error?: string;
}

const BLOCKED_CUSTOM_HEADERS = new Set([
  'host',
  'content-length',
  'connection',
  'transfer-encoding',
  'upgrade',
  'keep-alive',
]);

function sanitizeCustomHeaders(headers?: Record<string, string>): Record<string, string> {
  if (!headers || typeof headers !== 'object') return {};
  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(headers)) {
    const key = k.trim();
    const val = typeof v === 'string' ? v.trim() : '';
    if (!key || !val || BLOCKED_CUSTOM_HEADERS.has(key.toLowerCase())) continue;
    clean[key] = val;
  }
  return clean;
}

function matchesPathFilters(
  urlStr: string,
  includePaths?: string[],
  excludePaths?: string[]
): boolean {
  try {
    const u = new URL(urlStr);
    const fullPath = `${u.pathname}${u.search}`.toLowerCase();

    if (excludePaths && excludePaths.length > 0) {
      for (const pattern of excludePaths) {
        const clean = pattern.trim().toLowerCase();
        if (clean && fullPath.includes(clean)) {
          return false;
        }
      }
    }

    if (includePaths && includePaths.length > 0) {
      const normalized = includePaths.map((p) => p.trim().toLowerCase()).filter(Boolean);
      if (normalized.length > 0) {
        return normalized.some((pattern) => fullPath.includes(pattern));
      }
    }

    return true;
  } catch {
    return false;
  }
}

/**
 * Strips HTML tags and boilerplate when fallback fetch is required
 */
export function extractReadableTextFromHtml(html: string): string {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
    .replace(/<noscript\b[^<]*(?:(?!<\/noscript>)<[^<]*)*<\/noscript>/gi, ' ')
    .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function extractLinksFromHtml(html: string, baseUrl: string): string[] {
  const links: string[] = [];
  const hrefRegex = /<a\s+[^>]*href=["']([^"'#]+)["']/gi;
  let match: RegExpExecArray | null;
  while ((match = hrefRegex.exec(html)) !== null) {
    const rawHref = match[1]?.trim();
    if (
      !rawHref ||
      rawHref.startsWith('mailto:') ||
      rawHref.startsWith('tel:') ||
      rawHref.startsWith('javascript:')
    ) {
      continue;
    }
    try {
      const resolved = new URL(rawHref, baseUrl);
      if (resolved.protocol === 'http:' || resolved.protocol === 'https:') {
        resolved.hash = '';
        links.push(resolved.toString());
      }
    } catch {
      // Ignore malformed hrefs
    }
    if (links.length >= 200) break;
  }
  return Array.from(new Set(links));
}

function isAbortError(err: unknown): boolean {
  return (
    err instanceof Error &&
    (err.name === 'AbortError' || err.message.toLowerCase().includes('aborted'))
  );
}

/**
 * Scrapes a single webpage using Firecrawl v1 with automatic direct-fetch fallback
 */
export async function scrapePageWithWebCrawlerApi(
  targetUrl: string,
  options?: ScrapeOptions
): Promise<WebCrawlerScrapeResult> {
  const timeoutMs = options?.timeoutMs ?? 25000;
  const cleanUrl = targetUrl.trim();
  const safeHeaders = sanitizeCustomHeaders(options?.customHeaders);

  if (!isSafePublicHttpUrl(cleanUrl)) {
    return {
      success: false,
      url: cleanUrl,
      markdown: '',
      title: '',
      statusCode: 400,
      links: [],
      provider: 'fallback',
      error: 'Invalid or restricted URL.',
    };
  }

  // Try Firecrawl API if API key is present
  if (FIRECRAWL_API_KEY) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      const payload: Record<string, unknown> = {
        url: cleanUrl,
        formats: ['markdown', 'links'],
        onlyMainContent: options?.onlyMainContent ?? true,
      };
      if (options?.includeSelectors && options.includeSelectors.length > 0) {
        payload.includeTags = options.includeSelectors;
      }
      if (options?.excludeSelectors && options.excludeSelectors.length > 0) {
        payload.excludeTags = options.excludeSelectors;
      }
      if (Object.keys(safeHeaders).length > 0) {
        payload.headers = safeHeaders;
      }

      const res = await fetch(FIRECRAWL_SCRAPE_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${FIRECRAWL_API_KEY}`,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timer);

      const data = await res.json();
      if (res.ok && data?.success && data?.data) {
        const pageData = data.data;
        const markdown = typeof pageData.markdown === 'string' ? pageData.markdown : '';
        const title =
          typeof pageData.metadata?.title === 'string'
            ? pageData.metadata.title
            : cleanUrl;
        const links = Array.isArray(pageData.links)
          ? pageData.links.filter((l: unknown): l is string => typeof l === 'string')
          : [];

        if (markdown.trim()) {
          return {
            success: true,
            url: cleanUrl,
            markdown,
            title,
            statusCode: 200,
            links,
            provider: 'firecrawl',
          };
        }
      }
    } catch (err) {
      if (!isAbortError(err)) {
        console.warn('Firecrawl API error, falling back to direct fetch:', err);
      }
    }
  }

  // Fallback Direct Public Fetch
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.min(timeoutMs, 15000));

    const res = await fetch(cleanUrl, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; CadenceFirecrawlBot/2.0; +https://firecrawl.dev)',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        ...safeHeaders,
      },
      signal: controller.signal,
    });

    clearTimeout(timer);

    const html = await res.text();
    const statusCode = res.status;
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const title = titleMatch ? titleMatch[1].trim() : cleanUrl;
    const readableText = extractReadableTextFromHtml(html);
    const links = extractLinksFromHtml(html, cleanUrl);

    const markdown = `# ${title}\n\n${readableText}`;

    return {
      success: res.ok && Boolean(readableText.trim()),
      url: cleanUrl,
      markdown,
      title,
      statusCode,
      links,
      provider: 'fallback',
      error: res.ok ? undefined : `HTTP Status ${statusCode}`,
    };
  } catch (err) {
    return {
      success: false,
      url: cleanUrl,
      markdown: '',
      title: '',
      statusCode: 500,
      links: [],
      provider: 'fallback',
      error: err instanceof Error ? err.message : 'Website request failed.',
    };
  }
}

function extractLocsFromXml(xml: string): string[] {
  const locs: string[] = [];
  const regex = /<loc>\s*(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?\s*<\/loc>/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(xml)) !== null) {
    const url = match[1]?.trim();
    if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
      locs.push(url);
    }
  }
  return Array.from(new Set(locs));
}

/**
 * Parses a public XML sitemap (including 1-level nested sitemapindex) and scrapes matching URLs
 */
export async function crawlSitemapWithWebCrawlerApi(
  sitemapUrl: string,
  options?: CrawlOptions
): Promise<WebCrawlerCrawlResult> {
  const maxPages = Math.max(1, Math.min(50, options?.maxPages ?? 25));
  const safeHeaders = sanitizeCustomHeaders(options?.customHeaders);

  if (!isSafePublicHttpUrl(sitemapUrl)) {
    return {
      success: false,
      seedUrl: sitemapUrl,
      title: sitemapUrl,
      combinedMarkdown: '',
      pagesScraped: 0,
      pages: [],
      discoveredLinks: [],
      provider: 'fallback',
      error: 'Invalid or restricted sitemap URL.',
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(sitemapUrl, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; CadenceFirecrawlBot/2.0; +https://firecrawl.dev)',
        'Accept': 'application/xml,text/xml,text/plain,*/*',
        ...safeHeaders,
      },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) {
      return {
        success: false,
        seedUrl: sitemapUrl,
        title: sitemapUrl,
        combinedMarkdown: '',
        pagesScraped: 0,
        pages: [],
        discoveredLinks: [],
        provider: 'fallback',
        error: `Failed to fetch sitemap (HTTP ${res.status}).`,
      };
    }

    const xml = await res.text();
    let discoveredUrls: string[] = [];

    if (xml.toLowerCase().includes('<sitemapindex')) {
      const childSitemaps = extractLocsFromXml(xml).slice(0, 5);
      for (const childUrl of childSitemaps) {
        if (!isSafePublicHttpUrl(childUrl)) continue;
        try {
          const childRes = await fetch(childUrl, {
            method: 'GET',
            headers: {
              'User-Agent': 'Mozilla/5.0 (compatible; CadenceFirecrawlBot/2.0; +https://firecrawl.dev)',
              ...safeHeaders,
            },
          });
          if (childRes.ok) {
            const childXml = await childRes.text();
            discoveredUrls.push(...extractLocsFromXml(childXml));
          }
        } catch {
          // Ignore failing child sitemap
        }
        if (discoveredUrls.length >= maxPages * 2) break;
      }
      discoveredUrls = Array.from(new Set(discoveredUrls));
    } else {
      discoveredUrls = extractLocsFromXml(xml);
    }

    const filteredUrls = discoveredUrls
      .filter((u) => isSafePublicHttpUrl(u))
      .filter((u) => matchesPathFilters(u, options?.includePaths, options?.excludePaths))
      .slice(0, maxPages);

    if (filteredUrls.length === 0) {
      return {
        success: false,
        seedUrl: sitemapUrl,
        title: sitemapUrl,
        combinedMarkdown: '',
        pagesScraped: 0,
        pages: [],
        discoveredLinks: [],
        provider: 'fallback',
        error: 'No matching URLs found in this sitemap.',
      };
    }

    const scrapedPages: { url: string; title: string; markdown: string }[] = [];
    let activeProvider: 'firecrawl' | 'fallback' = 'fallback';

    for (const pageUrl of filteredUrls) {
      const pageRes = await scrapePageWithWebCrawlerApi(pageUrl, options);
      if (pageRes.success && pageRes.markdown.trim()) {
        activeProvider = pageRes.provider;
        scrapedPages.push({
          url: pageRes.url,
          title: pageRes.title,
          markdown: pageRes.markdown,
        });
      }
    }

    if (scrapedPages.length === 0) {
      return {
        success: false,
        seedUrl: sitemapUrl,
        title: sitemapUrl,
        combinedMarkdown: '',
        pagesScraped: 0,
        pages: [],
        discoveredLinks: discoveredUrls,
        provider: activeProvider,
        error: 'Unable to extract readable content from sitemap URLs.',
      };
    }

    const combinedMarkdown = scrapedPages
      .map((p) => `## Source: ${p.title} (${p.url})\n\n${p.markdown}`)
      .join('\n\n---\n\n');

    return {
      success: true,
      seedUrl: sitemapUrl,
      title: scrapedPages[0].title,
      combinedMarkdown,
      pagesScraped: scrapedPages.length,
      pages: scrapedPages,
      discoveredLinks: discoveredUrls,
      provider: activeProvider,
    };
  } catch (err) {
    return {
      success: false,
      seedUrl: sitemapUrl,
      title: sitemapUrl,
      combinedMarkdown: '',
      pagesScraped: 0,
      pages: [],
      discoveredLinks: [],
      provider: 'fallback',
      error: err instanceof Error ? err.message : 'Failed to parse sitemap.',
    };
  }
}

/**
 * Deep website crawler using Firecrawl with BFS recursion depth, path filters, and allowed domains
 */
export async function crawlWebsiteWithWebCrawlerApi(
  seedUrl: string,
  options?: CrawlOptions
): Promise<WebCrawlerCrawlResult> {
  const maxPages = Math.max(1, Math.min(50, options?.maxPages ?? 5));
  const maxDepth = Math.max(1, Math.min(5, options?.recursionDepth ?? 2));
  const allowedDomainsSet = new Set(
    (options?.allowedDomains || []).map((d) => d.trim().toLowerCase()).filter(Boolean)
  );

  let seedHost = '';
  try {
    seedHost = new URL(seedUrl).hostname.toLowerCase();
  } catch {
    return {
      success: false,
      seedUrl,
      title: seedUrl,
      combinedMarkdown: '',
      pagesScraped: 0,
      pages: [],
      discoveredLinks: [],
      provider: 'fallback',
      error: 'Invalid website URL.',
    };
  }

  const visitedUrls = new Set<string>();
  const queuedUrls = new Set<string>([seedUrl]);
  const queue: { url: string; depth: number; isExternalAllowed: boolean }[] = [
    { url: seedUrl, depth: 1, isExternalAllowed: false },
  ];

  const scrapedPages: { url: string; title: string; markdown: string }[] = [];
  const allDiscoveredLinks: string[] = [];
  let primaryTitle = seedUrl;
  let activeProvider: 'firecrawl' | 'fallback' = 'fallback';
  let firstError: string | undefined;

  while (queue.length > 0 && scrapedPages.length < maxPages) {
    const current = queue.shift()!;
    if (visitedUrls.has(current.url)) continue;
    visitedUrls.add(current.url);

    // Check path filters for non-seed URLs (or seed URL if includePaths matches)
    if (
      current.depth > 1 &&
      !matchesPathFilters(current.url, options?.includePaths, options?.excludePaths)
    ) {
      continue;
    }

    const res = await scrapePageWithWebCrawlerApi(current.url, options);
    if (!res.success || !res.markdown.trim()) {
      if (!firstError && current.depth === 1) {
        firstError = res.error;
      }
      continue;
    }

    if (scrapedPages.length === 0) {
      primaryTitle = res.title || seedUrl;
    }
    activeProvider = res.provider;
    scrapedPages.push({
      url: res.url,
      title: res.title,
      markdown: res.markdown,
    });
    allDiscoveredLinks.push(...res.links);

    // Only follow outgoing links from main domain pages if within recursionDepth
    if (!current.isExternalAllowed && current.depth < maxDepth && scrapedPages.length < maxPages) {
      for (const link of res.links) {
        if (visitedUrls.has(link) || queuedUrls.has(link)) continue;
        if (!isSafePublicHttpUrl(link)) continue;
        if (!matchesPathFilters(link, options?.includePaths, options?.excludePaths)) continue;
        try {
          const linkHost = new URL(link).hostname.toLowerCase();
          const isMainHost = linkHost === seedHost;
          const isAllowedExternal = !isMainHost && allowedDomainsSet.has(linkHost);
          if (isMainHost || isAllowedExternal) {
            queuedUrls.add(link);
            queue.push({
              url: link,
              depth: current.depth + 1,
              isExternalAllowed: isAllowedExternal,
            });
          }
        } catch {
          // Ignore malformed link
        }
      }
    }
  }

  if (scrapedPages.length === 0) {
    return {
      success: false,
      seedUrl,
      title: primaryTitle,
      combinedMarkdown: '',
      pagesScraped: 0,
      pages: [],
      discoveredLinks: Array.from(new Set(allDiscoveredLinks)),
      provider: activeProvider,
      error: firstError || 'Failed to scrape seed URL.',
    };
  }

  const combinedMarkdown = scrapedPages
    .map((p) => `## Source: ${p.title} (${p.url})\n\n${p.markdown}`)
    .join('\n\n---\n\n');

  return {
    success: true,
    seedUrl,
    title: primaryTitle,
    combinedMarkdown,
    pagesScraped: scrapedPages.length,
    pages: scrapedPages,
    discoveredLinks: Array.from(new Set(allDiscoveredLinks)),
    provider: activeProvider,
  };
}
