import { NextRequest, NextResponse } from 'next/server';
import { isSafePublicHttpUrl } from '@/lib/widget-domain';
import {
  crawlSitemapWithWebCrawlerApi,
  crawlWebsiteWithWebCrawlerApi,
  scrapePageWithWebCrawlerApi,
} from '@/lib/webcrawler';
import { extractYouTubeKnowledge, isYouTubeUrl } from '@/lib/youtube-server';

function chunkText(text: string, maxChunkLength = 600, overlap = 80): string[] {
  if (!text || !text.trim()) return [];
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let currentChunk = '';

  for (const para of paragraphs) {
    if (para.length > maxChunkLength) {
      const sentences = para
        .split(/(?<=[.!?])\s+(?=[A-Z0-9#*[-])/g)
        .map((s) => s.trim())
        .filter(Boolean);

      for (const sentence of sentences) {
        if ((currentChunk + ' ' + sentence).length > maxChunkLength && currentChunk.length > 0) {
          chunks.push(currentChunk.trim());
          const words = currentChunk.split(' ');
          const overlapWords = words.slice(-Math.max(3, Math.floor(overlap / 12)));
          currentChunk = overlapWords.join(' ') + ' ' + sentence;
        } else {
          currentChunk = currentChunk ? `${currentChunk} ${sentence}` : sentence;
        }
      }
    } else {
      if ((currentChunk + '\n\n' + para).length > maxChunkLength && currentChunk.length > 0) {
        chunks.push(currentChunk.trim());
        const words = currentChunk.split(' ');
        const overlapWords = words.slice(-Math.max(3, Math.floor(overlap / 12)));
        currentChunk = overlapWords.join(' ') + '\n\n' + para;
      } else {
        currentChunk = currentChunk ? `${currentChunk}\n\n${para}` : para;
      }
    }
  }

  if (currentChunk.trim().length > 0) {
    chunks.push(currentChunk.trim());
  }
  return chunks.length > 0 ? chunks : [text.trim()];
}

export async function POST(req: NextRequest) {
  try {
    const {
      action,
      mode,
      textContent,
      sourceUrl,
      maxPages,
      recursionDepth,
      includePaths,
      excludePaths,
      allowedDomains,
      onlyMainContent,
      includeSelectors,
      excludeSelectors,
      customHeaders,
    } = await req.json();

    let rawText = typeof textContent === 'string' ? textContent : '';
    let pageTitle = '';
    let pagesCrawled = 1;
    let discoveredLinks: string[] = [];
    let crawlProvider = 'local';
    let crawledPages: { url: string; title: string; markdown: string }[] = [];

    if (action === 'crawl' && typeof sourceUrl === 'string' && sourceUrl.trim()) {
      const normalizedUrl = sourceUrl.trim().startsWith('http')
        ? sourceUrl.trim()
        : `https://${sourceUrl.trim()}`;

      if (!isSafePublicHttpUrl(normalizedUrl)) {
        return NextResponse.json(
          { error: 'Please provide a valid public http(s) website URL.' },
          { status: 400 }
        );
      }

      const isYouTube = isYouTubeUrl(normalizedUrl);
      if (isYouTube) {
        const ytResult = await extractYouTubeKnowledge(normalizedUrl, {
          maxVideos: typeof maxPages === 'number' ? maxPages : 5,
        });
        if (ytResult.success && ytResult.combinedMarkdown.trim()) {
          rawText = ytResult.combinedMarkdown;
          pageTitle = ytResult.title;
          pagesCrawled = ytResult.pages.length;
          discoveredLinks = ytResult.discoveredLinks;
          crawlProvider = ytResult.provider;
          crawledPages = ytResult.pages;
        } else {
          return NextResponse.json(
            {
              error:
                ytResult.error ||
                'Unable to extract transcript or details from this YouTube URL. Please verify it is public.',
            },
            { status: 422 }
          );
        }
      } else {
        const commonOptions = {
          timeoutMs: 25000,
          onlyMainContent: typeof onlyMainContent === 'boolean' ? onlyMainContent : true,
          includeSelectors: Array.isArray(includeSelectors) ? includeSelectors : undefined,
          excludeSelectors: Array.isArray(excludeSelectors) ? excludeSelectors : undefined,
          customHeaders:
            customHeaders && typeof customHeaders === 'object' ? customHeaders : undefined,
          includePaths: Array.isArray(includePaths) ? includePaths : undefined,
          excludePaths: Array.isArray(excludePaths) ? excludePaths : undefined,
          allowedDomains: Array.isArray(allowedDomains) ? allowedDomains : undefined,
        };

        const effectiveMode =
          mode ||
          (normalizedUrl.toLowerCase().endsWith('.xml') || normalizedUrl.toLowerCase().includes('sitemap')
            ? 'sitemap'
            : typeof maxPages === 'number' && maxPages > 1
              ? 'website'
              : 'single');

        if (effectiveMode === 'sitemap') {
          const sitemapResult = await crawlSitemapWithWebCrawlerApi(normalizedUrl, {
            ...commonOptions,
            maxPages: typeof maxPages === 'number' ? maxPages : 25,
          });

          if (sitemapResult.success && sitemapResult.combinedMarkdown.trim()) {
            rawText = sitemapResult.combinedMarkdown;
            if (!pageTitle) pageTitle = sitemapResult.title;
            pagesCrawled = sitemapResult.pagesScraped;
            discoveredLinks = sitemapResult.discoveredLinks;
            crawlProvider = sitemapResult.provider;
            crawledPages = sitemapResult.pages;
          } else {
            return NextResponse.json(
              {
                error:
                  sitemapResult.error ||
                  'Unable to crawl sitemap URL. Please verify the XML sitemap is publicly reachable.',
              },
              { status: 422 }
            );
          }
        } else if (effectiveMode === 'website') {
          const crawlResult = await crawlWebsiteWithWebCrawlerApi(normalizedUrl, {
            ...commonOptions,
            maxPages: typeof maxPages === 'number' ? maxPages : 5,
            recursionDepth: typeof recursionDepth === 'number' ? recursionDepth : 2,
          });

          if (crawlResult.success && crawlResult.combinedMarkdown.trim()) {
            rawText = crawlResult.combinedMarkdown;
            if (!pageTitle) pageTitle = crawlResult.title;
            pagesCrawled = crawlResult.pagesScraped;
            discoveredLinks = crawlResult.discoveredLinks;
            crawlProvider = crawlResult.provider;
            crawledPages = crawlResult.pages;
          } else {
            return NextResponse.json(
              {
                error:
                  crawlResult.error ||
                  'Unable to crawl website URL. Please verify the URL is publicly reachable.',
              },
              { status: 422 }
            );
          }
        } else {
          // Single page scrape (e.g., bulk-links or resync)
          const scrapeResult = await scrapePageWithWebCrawlerApi(normalizedUrl, commonOptions);

          if (scrapeResult.success && scrapeResult.markdown.trim()) {
            rawText = scrapeResult.markdown;
            if (!pageTitle) pageTitle = scrapeResult.title;
            pagesCrawled = 1;
            discoveredLinks = scrapeResult.links;
            crawlProvider = scrapeResult.provider;
            crawledPages = [
              {
                url: scrapeResult.url,
                title: scrapeResult.title,
                markdown: scrapeResult.markdown,
              },
            ];
          } else {
            return NextResponse.json(
              {
                error:
                  scrapeResult.error ||
                  'Unable to crawl website URL. Please verify the URL is publicly reachable.',
              },
              { status: 422 }
            );
          }
        }
      }
    }

    const boundedText = rawText.slice(0, 19500).trim();
    if (!boundedText || boundedText.length < 10) {
      return NextResponse.json(
        { error: 'No readable text content found on this source.' },
        { status: 400 }
      );
    }

    const chunks = chunkText(boundedText, 600, 100);

    return NextResponse.json({
      success: true,
      extractedText: boundedText,
      pageTitle,
      pagesCrawled,
      discoveredLinks: discoveredLinks.slice(0, 50),
      chunks: chunks.slice(0, 40),
      indexedChunksCount: chunks.length,
      provider: crawlProvider,
      pages: crawledPages,
    });
  } catch (err) {
    console.error('Knowledge processing error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
