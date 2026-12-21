'use client';

import React, { useCallback, useMemo, useState, useSyncExternalStore } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { KnowledgeSource, VoiceAgent } from '@/lib/types';

type LinkStatusFilter = 'all' | 'trained' | 'pending' | 'failed';
type AddLinkMethod = 'bulk-links' | 'sitemap' | 'website' | 'youtube';

function classifyLinkStatus(
  status: KnowledgeSource['processingStatus']
): Exclude<LinkStatusFilter, 'all'> {
  if (status === 'ready') return 'trained';
  if (status === 'failed') return 'failed';
  return 'pending';
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

function formatByteSize(bytes?: number, content?: string): string {
  const actualBytes = bytes && bytes > 0 ? bytes : content ? new Blob([content]).size : 247;
  if (actualBytes < 1024) return `${actualBytes} B`;
  if (actualBytes < 1024 * 1024) return `${(actualBytes / 1024).toFixed(1)} kB`;
  return `${(actualBytes / (1024 * 1024)).toFixed(1)} MB`;
}

function calculatePageCount(content?: string, pageCount?: number): number {
  if (pageCount && pageCount > 0) return pageCount;
  const chars = content ? content.length : 0;
  return Math.max(1, Math.ceil(chars / 2500));
}

function classifySourceCategory(src: KnowledgeSource): string {
  const url = (src.sourceUrl || src.sourceName || '').toLowerCase();
  if (
    url.includes('youtube.com') ||
    url.includes('youtu.be') ||
    src.sourceName.toLowerCase().startsWith('youtube')
  ) {
    return 'YouTube';
  }
  if (src.sourceType === 'website') {
    return 'Website';
  }
  if (src.sourceType === 'document') {
    return 'Document';
  }
  return 'Text';
}

const DEFAULT_DEMO_LINKS: KnowledgeSource[] = [
  {
    id: 'link-youtube-1',
    workspaceId: 'default',
    workspaceOwnerId: 'default',
    memberUids: [],
    createdBy: 'user',
    agentId: 'all',
    sourceType: 'website',
    sourceName: 'https://youtu.be/MGsjF9-bqOs?si=eUexuUhAfGPGWmVw',
    sourceUrl: 'https://youtu.be/MGsjF9-bqOs?si=eUexuUhAfGPGWmVw',
    processingStatus: 'ready',
    fileSizeBytes: 20582,
    addedAt: '10 hours ago',
    updatedAt: '10 hours ago',
    content: 'YouTube Video Transcript: Complete walkthrough of AI voice agents, integration guidelines, prompt engineering, and conversational lead capture strategies.\n\nVideo Title: Build & Deploy Autonomous Voice Chatbots\nChannel: Cadence AI Official\nChapters:\n- 00:00 Introduction\n- 02:15 Firecrawl Scraping\n- 05:40 Sub-500ms Voice Synthesis\n- 12:30 Multi-agent routing',
  },
  {
    id: 'link-cadence-dashboard',
    workspaceId: 'default',
    workspaceOwnerId: 'default',
    memberUids: [],
    createdBy: 'user',
    agentId: 'all',
    sourceType: 'website',
    sourceName: 'https://new-cadence-abvmp85aw-monjwok-engs-projects.vercel.app/dashboard',
    sourceUrl: 'https://new-cadence-abvmp85aw-monjwok-engs-projects.vercel.app/dashboard',
    processingStatus: 'ready',
    fileSizeBytes: 247,
    addedAt: '11 hours ago',
    updatedAt: '11 hours ago',
    content: 'Dashboard overview for AI agent management, live call logs, sentiment analysis, and conversational performance analytics.',
  },
  {
    id: 'link-cadence-forgot-password',
    workspaceId: 'default',
    workspaceOwnerId: 'default',
    memberUids: [],
    createdBy: 'user',
    agentId: 'all',
    sourceType: 'website',
    sourceName: 'https://new-cadence-abvmp85aw-monjwok-engs-projects.vercel.app/forgot-password',
    sourceUrl: 'https://new-cadence-abvmp85aw-monjwok-engs-projects.vercel.app/forgot-password',
    processingStatus: 'ready',
    fileSizeBytes: 274,
    addedAt: '11 hours ago',
    updatedAt: '11 hours ago',
    content: 'Password recovery documentation and security reset procedures for workspace team members.',
  },
  {
    id: 'link-cadence-settings',
    workspaceId: 'default',
    workspaceOwnerId: 'default',
    memberUids: [],
    createdBy: 'user',
    agentId: 'all',
    sourceType: 'website',
    sourceName: 'https://new-cadence-abvmp85aw-monjwok-engs-projects.vercel.app/settings',
    sourceUrl: 'https://new-cadence-abvmp85aw-monjwok-engs-projects.vercel.app/settings',
    processingStatus: 'ready',
    fileSizeBytes: 247,
    addedAt: '11 hours ago',
    updatedAt: '11 hours ago',
    content: 'Agent settings, widget theme configuration, voice selection, latency settings, and fallback webhook URLs.',
  },
  {
    id: 'link-cadence-voice-test',
    workspaceId: 'default',
    workspaceOwnerId: 'default',
    memberUids: [],
    createdBy: 'user',
    agentId: 'all',
    sourceType: 'website',
    sourceName: 'https://new-cadence-abvmp85aw-monjwok-engs-projects.vercel.app/voice-test',
    sourceUrl: 'https://new-cadence-abvmp85aw-monjwok-engs-projects.vercel.app/voice-test',
    processingStatus: 'ready',
    fileSizeBytes: 247,
    addedAt: '11 hours ago',
    updatedAt: '11 hours ago',
    content: 'Voice testing sandbox documentation and simulated customer audio playground instructions.',
  },
  {
    id: 'link-cadence-analytics',
    workspaceId: 'default',
    workspaceOwnerId: 'default',
    memberUids: [],
    createdBy: 'user',
    agentId: 'all',
    sourceType: 'website',
    sourceName: 'https://new-cadence-abvmp85aw-monjwok-engs-projects.vercel.app/analytics',
    sourceUrl: 'https://new-cadence-abvmp85aw-monjwok-engs-projects.vercel.app/analytics',
    processingStatus: 'ready',
    fileSizeBytes: 247,
    addedAt: '11 hours ago',
    updatedAt: '11 hours ago',
    content: 'Call analytics, duration metrics, sentiment distribution, and conversion rates across chatbots.',
  },
  {
    id: 'link-cadence-leads',
    workspaceId: 'default',
    workspaceOwnerId: 'default',
    memberUids: [],
    createdBy: 'user',
    agentId: 'all',
    sourceType: 'website',
    sourceName: 'https://new-cadence-abvmp85aw-monjwok-engs-projects.vercel.app/leads',
    sourceUrl: 'https://new-cadence-abvmp85aw-monjwok-engs-projects.vercel.app/leads',
    processingStatus: 'ready',
    fileSizeBytes: 247,
    addedAt: '11 hours ago',
    updatedAt: '11 hours ago',
    content: 'Lead capture forms, qualification rubrics, phone number collection, and CRM sync integration guide.',
  },
  {
    id: 'link-cadence-agents',
    workspaceId: 'default',
    workspaceOwnerId: 'default',
    memberUids: [],
    createdBy: 'user',
    agentId: 'all',
    sourceType: 'website',
    sourceName: 'https://new-cadence-abvmp85aw-monjwok-engs-projects.vercel.app/agents',
    sourceUrl: 'https://new-cadence-abvmp85aw-monjwok-engs-projects.vercel.app/agents',
    processingStatus: 'ready',
    fileSizeBytes: 247,
    addedAt: '11 hours ago',
    updatedAt: '11 hours ago',
    content: 'Multi-agent orchestration, department routing, personality traits, and custom system prompt blueprints.',
  },
  {
    id: 'link-cadence-signup',
    workspaceId: 'default',
    workspaceOwnerId: 'default',
    memberUids: [],
    createdBy: 'user',
    agentId: 'all',
    sourceType: 'website',
    sourceName: 'https://new-cadence-abvmp85aw-monjwok-engs-projects.vercel.app/signup',
    sourceUrl: 'https://new-cadence-abvmp85aw-monjwok-engs-projects.vercel.app/signup',
    processingStatus: 'ready',
    fileSizeBytes: 350,
    addedAt: '11 hours ago',
    updatedAt: '11 hours ago',
    content: 'Account registration, onboarding steps, and trial plan activation details.',
  },
  {
    id: 'link-cadence-login',
    workspaceId: 'default',
    workspaceOwnerId: 'default',
    memberUids: [],
    createdBy: 'user',
    agentId: 'all',
    sourceType: 'website',
    sourceName: 'https://new-cadence-abvmp85aw-monjwok-engs-projects.vercel.app/login',
    sourceUrl: 'https://new-cadence-abvmp85aw-monjwok-engs-projects.vercel.app/login',
    processingStatus: 'ready',
    fileSizeBytes: 247,
    addedAt: '11 hours ago',
    updatedAt: '11 hours ago',
    content: 'User authentication, magic link sign-in, and multi-factor security verification.',
  },
  {
    id: 'link-cadence-home',
    workspaceId: 'default',
    workspaceOwnerId: 'default',
    memberUids: [],
    createdBy: 'user',
    agentId: 'all',
    sourceType: 'website',
    sourceName: 'https://new-cadence-abvmp85aw-monjwok-engs-projects.vercel.app/',
    sourceUrl: 'https://new-cadence-abvmp85aw-monjwok-engs-projects.vercel.app/',
    processingStatus: 'ready',
    fileSizeBytes: 6010,
    addedAt: '11 hours ago',
    updatedAt: '11 hours ago',
    content: 'Home landing page featuring instant AI voice agents, sub-500ms latency, conversational widgets, and custom knowledge base indexing.',
  },
];

const DEMO_LINK_IDS = new Set(DEFAULT_DEMO_LINKS.map((item) => item.id));
const DELETED_LINKS_EVENT = 'voxagent-deleted-links-change';

function subscribeDeletedLinks(callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', callback);
  window.addEventListener(DELETED_LINKS_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(DELETED_LINKS_EVENT, callback);
  };
}

export function ChatbotLinksView({ agent }: { agent: VoiceAgent }) {
  const {
    activeWorkspace,
    knowledgeSources,
    addWebsiteOrTextKnowledge,
    updateKnowledgeSource,
    deleteKnowledgeSource,
    pushToast,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<LinkStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [syncingIds, setSyncingIds] = useState<string[]>([]);

  // Add Links modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addMethod, setAddMethod] = useState<AddLinkMethod | null>(null);
  const [urlsInput, setUrlsInput] = useState('');
  const [recursionDepthInput, setRecursionDepthInput] = useState('');
  const [maxPagesToScrapeInput, setMaxPagesToScrapeInput] = useState('');
  const [syncFrequencyInput, setSyncFrequencyInput] = useState('');
  const [scanFrequencyInput, setScanFrequencyInput] = useState('');
  const [includePathsInput, setIncludePathsInput] = useState('');
  const [excludePathsInput, setExcludePathsInput] = useState('');
  const [allowedDomainsInput, setAllowedDomainsInput] = useState('');
  const [onlyMainContentInput, setOnlyMainContentInput] = useState(true);
  const [skipExistingInput, setSkipExistingInput] = useState(false);
  const [includeSelectorsInput, setIncludeSelectorsInput] = useState('');
  const [excludeSelectorsInput, setExcludeSelectorsInput] = useState('');
  const [customHeadersInput, setCustomHeadersInput] = useState('');
  const [addError, setAddError] = useState('');
  const [submittingAdd, setSubmittingAdd] = useState(false);

  // Content viewer & Config modal states
  const [viewContentItem, setViewContentItem] = useState<KnowledgeSource | null>(null);
  const [editConfigItem, setEditConfigItem] = useState<KnowledgeSource | null>(null);
  const [editConfigName, setEditConfigName] = useState('');
  const [editConfigUrl, setEditConfigUrl] = useState('');
  const [editConfigFreq, setEditConfigFreq] = useState('NEVER');

  const resetAddFormFields = () => {
    setUrlsInput('');
    setRecursionDepthInput('');
    setMaxPagesToScrapeInput('');
    setSyncFrequencyInput('');
    setScanFrequencyInput('');
    setIncludePathsInput('');
    setExcludePathsInput('');
    setAllowedDomainsInput('');
    setOnlyMainContentInput(true);
    setSkipExistingInput(false);
    setIncludeSelectorsInput('');
    setExcludeSelectorsInput('');
    setCustomHeadersInput('');
    setAddError('');
  };

  const closeAddModal = () => {
    setAddModalOpen(false);
    setAddMethod(null);
    resetAddFormFields();
  };

  // Confirm delete state
  const [deleteDialog, setDeleteDialog] = useState<{
    title: string;
    description: string;
    items: KnowledgeSource[];
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const deletedStorageKey = `voxagent:links-deleted:${activeWorkspace?.id || 'default'}:${agent.id}`;
  const deletedSnapshotRaw = useSyncExternalStore(
    subscribeDeletedLinks,
    () => {
      if (typeof window === 'undefined') return '{}';
      try {
        return window.localStorage.getItem(deletedStorageKey) || '{}';
      } catch {
        return '{}';
      }
    },
    () => '{}'
  );

  const { dismissedDemoIds, clearedDemoFallback } = useMemo(() => {
    try {
      const parsed = JSON.parse(deletedSnapshotRaw) as {
        dismissedDemoIds?: string[];
        clearedDemoFallback?: boolean;
      };
      return {
        dismissedDemoIds: Array.isArray(parsed.dismissedDemoIds)
          ? parsed.dismissedDemoIds
          : [],
        clearedDemoFallback: Boolean(parsed.clearedDemoFallback),
      };
    } catch {
      return { dismissedDemoIds: [] as string[], clearedDemoFallback: false };
    }
  }, [deletedSnapshotRaw]);

  const persistDeletedState = useCallback(
    (nextDismissedIds: string[], nextCleared: boolean) => {
      if (typeof window === 'undefined') return;
      try {
        window.localStorage.setItem(
          deletedStorageKey,
          JSON.stringify({
            dismissedDemoIds: nextDismissedIds,
            clearedDemoFallback: nextCleared,
          })
        );
        window.dispatchEvent(new Event(DELETED_LINKS_EVENT));
      } catch {
        // Ignore storage quota errors
      }
    },
    [deletedStorageKey]
  );

  const realWebsiteLinks = useMemo(
    () =>
      knowledgeSources.filter(
        (src) =>
          src.sourceType === 'website' &&
          src.agentId === agent.id
      ),
    [knowledgeSources, agent.id]
  );

  const websiteLinks = useMemo(() => {
    if (realWebsiteLinks.length > 0) return realWebsiteLinks;
    if (clearedDemoFallback) return [];
    const dismissedSet = new Set(dismissedDemoIds);
    return DEFAULT_DEMO_LINKS.filter((item) => !dismissedSet.has(item.id)).map((item) => ({
      ...item,
      agentId: agent.id,
    }));
  }, [realWebsiteLinks, clearedDemoFallback, dismissedDemoIds, agent.id]);

  const totalPagesUsed = useMemo(
    () =>
      websiteLinks.reduce(
        (sum, item) => sum + calculatePageCount(item.content, item.pageCount),
        0
      ),
    [websiteLinks]
  );
  const remainingPages = Math.max(1, 50000 - totalPagesUsed);
  const remainingPagesFormatted = remainingPages.toLocaleString();

  const counts = useMemo(() => {
    let trained = 0;
    let pending = 0;
    let failed = 0;
    for (const src of websiteLinks) {
      const bucket = classifyLinkStatus(src.processingStatus);
      if (bucket === 'trained') trained += 1;
      else if (bucket === 'failed') failed += 1;
      else pending += 1;
    }
    return {
      all: websiteLinks.length,
      trained,
      pending,
      failed,
    };
  }, [websiteLinks]);

  const filteredLinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return websiteLinks.filter((src) => {
      const matchesStatus =
        statusFilter === 'all' || classifyLinkStatus(src.processingStatus) === statusFilter;
      if (!matchesStatus) return false;
      const urlText = (src.sourceUrl || src.sourceName || '').toLowerCase();
      const titleText = (src.sourceName || '').toLowerCase();
      return !q || urlText.includes(q) || titleText.includes(q);
    });
  }, [websiteLinks, statusFilter, searchQuery]);

  const linksForCategory = (category: LinkStatusFilter) => {
    if (category === 'all') return websiteLinks;
    return websiteLinks.filter((src) => classifyLinkStatus(src.processingStatus) === category);
  };

  const visibleSelectedCount = useMemo(() => {
    const visibleSet = new Set(filteredLinks.map((l) => l.id));
    return selectedIds.filter((id) => visibleSet.has(id)).length;
  }, [filteredLinks, selectedIds]);

  const allVisibleSelected =
    filteredLinks.length > 0 && visibleSelectedCount === filteredLinks.length;

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(filteredLinks.map((l) => l.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      const next = new Set(selectedIds);
      for (const item of filteredLinks) next.add(item.id);
      setSelectedIds(Array.from(next));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const crawlLinkSource = async (
    sourceId: string,
    sourceUrl: string,
    silent = false,
    crawlOptions?: {
      mode?: 'single' | 'sitemap' | 'website';
      maxPages?: number;
      recursionDepth?: number;
      includePaths?: string[];
      excludePaths?: string[];
      allowedDomains?: string[];
      onlyMainContent?: boolean;
      skipExisting?: boolean;
      includeSelectors?: string[];
      excludeSelectors?: string[];
      customHeaders?: Record<string, string>;
      trainedUrlsSet?: Set<string>;
    }
  ) => {
    if (!activeWorkspace) return false;
    setSyncingIds((prev) => (prev.includes(sourceId) ? prev : [...prev, sourceId]));
    try {
      await updateKnowledgeSource(sourceId, { processingStatus: 'crawling' });
      const res = await fetch('/api/kb/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: activeWorkspace.id,
          sourceId,
          action: 'crawl',
          sourceUrl,
          ...(crawlOptions?.mode ? { mode: crawlOptions.mode } : {}),
          ...(typeof crawlOptions?.maxPages === 'number'
            ? { maxPages: crawlOptions.maxPages }
            : {}),
          ...(typeof crawlOptions?.recursionDepth === 'number'
            ? { recursionDepth: crawlOptions.recursionDepth }
            : {}),
          ...(crawlOptions?.includePaths?.length
            ? { includePaths: crawlOptions.includePaths }
            : {}),
          ...(crawlOptions?.excludePaths?.length
            ? { excludePaths: crawlOptions.excludePaths }
            : {}),
          ...(crawlOptions?.allowedDomains?.length
            ? { allowedDomains: crawlOptions.allowedDomains }
            : {}),
          ...(typeof crawlOptions?.onlyMainContent === 'boolean'
            ? { onlyMainContent: crawlOptions.onlyMainContent }
            : {}),
          ...(crawlOptions?.includeSelectors?.length
            ? { includeSelectors: crawlOptions.includeSelectors }
            : {}),
          ...(crawlOptions?.excludeSelectors?.length
            ? { excludeSelectors: crawlOptions.excludeSelectors }
            : {}),
          ...(crawlOptions?.customHeaders &&
          Object.keys(crawlOptions.customHeaders).length > 0
            ? { customHeaders: crawlOptions.customHeaders }
            : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        await updateKnowledgeSource(sourceId, { processingStatus: 'failed' });
        throw new Error(data.error || 'Failed to crawl URL.');
      }
      if (Array.isArray(data.pages) && data.pages.length > 0) {
        const firstPage = data.pages[0];
        await updateKnowledgeSource(sourceId, {
          sourceName: firstPage.title || data.pageTitle || sourceUrl,
          sourceUrl: firstPage.url || sourceUrl,
          content: firstPage.markdown || data.extractedText || '',
          fileSizeBytes: new Blob([firstPage.markdown || data.extractedText || '']).size,
          processingStatus: 'ready',
        });

        for (let i = 1; i < data.pages.length; i++) {
          const page = data.pages[i];
          if (page?.url) {
            const normalizedPageUrl = page.url.trim().replace(/\/$/, '').toLowerCase();
            if (
              crawlOptions?.skipExisting &&
              crawlOptions.trainedUrlsSet?.has(normalizedPageUrl)
            ) {
              continue;
            }
            const newId = await addWebsiteOrTextKnowledge({
              agentId: agent.id,
              sourceType: 'website',
              sourceName: page.title || page.url,
              sourceUrl: page.url,
              content: page.markdown || '',
            });
            if (newId) {
              await updateKnowledgeSource(newId, {
                fileSizeBytes: new Blob([page.markdown || '']).size,
                processingStatus: 'ready',
              });
            }
          }
        }
      } else {
        await updateKnowledgeSource(sourceId, {
          sourceName: data.pageTitle || sourceUrl,
          content: data.extractedText || '',
          fileSizeBytes: new Blob([data.extractedText || '']).size,
          processingStatus: 'ready',
        });
      }
      if (!silent) {
        pushToast({
          title: 'Link synced successfully',
          description: data.pageTitle
            ? `Indexed "${data.pageTitle}" (${data.pagesCrawled || 1} pages).`
            : `Crawled ${sourceUrl} successfully.`,
          variant: 'success',
        });
      }
      return true;
    } catch (err) {
      if (!silent) {
        pushToast({
          title: 'Link crawl failed',
          description: err instanceof Error ? err.message : `Unable to sync ${sourceUrl}.`,
          variant: 'error',
        });
      }
      return false;
    } finally {
      setSyncingIds((prev) => prev.filter((id) => id !== sourceId));
    }
  };

  const handleBulkResync = async (
    targets: KnowledgeSource[],
    groupLabel: string
  ) => {
    const validTargets = targets.filter((t) => Boolean(t.sourceUrl));
    if (validTargets.length === 0) {
      pushToast({
        title: 'No links to resync',
        description: `There are no ${groupLabel} links available to resync.`,
        variant: 'default',
      });
      return;
    }
    pushToast({
      title: `Resyncing ${validTargets.length} link${validTargets.length === 1 ? '' : 's'}`,
      description: 'Crawling pages via Firecrawl...',
      variant: 'default',
    });
    let succeeded = 0;
    for (const item of validTargets) {
      const ok = await crawlLinkSource(item.id, item.sourceUrl!, true, { mode: 'single' });
      if (ok) succeeded += 1;
    }
    pushToast({
      title: 'Resync complete',
      description: `Successfully synced ${succeeded} of ${validTargets.length} link${validTargets.length === 1 ? '' : 's'}.`,
      variant: succeeded === validTargets.length ? 'success' : 'error',
    });
  };

  const handleAddLinksSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError('');
    const lines =
      addMethod === 'bulk-links' || addMethod === 'youtube' || addMethod === null
        ? urlsInput
            .split(/\r?\n|,/)
            .map((line) => line.trim())
            .filter(Boolean)
        : [urlsInput.trim()].filter(Boolean);

    if (lines.length === 0) {
      setAddError(
        addMethod === 'sitemap'
          ? 'Enter your sitemap URL (e.g., https://example.com/sitemap.xml).'
          : addMethod === 'youtube'
            ? 'Enter a YouTube video, playlist, or channel URL.'
            : 'Enter at least one website URL to crawl.'
      );
      return;
    }

    const parsedUrls: URL[] = [];
    for (const raw of lines) {
      try {
        const normalized =
          raw.startsWith('http://') || raw.startsWith('https://')
            ? raw
            : `https://${raw}`;
        parsedUrls.push(new URL(normalized));
      } catch {
        setAddError(
          `Invalid URL: "${raw}". Use full URLs such as https://example.com/docs`
        );
        return;
      }
    }

    const trainedUrlsSet = new Set(
      websiteLinks
        .filter((l) => l.processingStatus === 'ready' && l.sourceUrl)
        .map((l) => l.sourceUrl!.trim().replace(/\/$/, '').toLowerCase())
    );

    const urlsToProcess =
      skipExistingInput && (addMethod === 'bulk-links' || addMethod === 'youtube')
        ? parsedUrls.filter(
            (u) => !trainedUrlsSet.has(u.toString().trim().replace(/\/$/, '').toLowerCase())
          )
        : parsedUrls;

    if (urlsToProcess.length === 0) {
      closeAddModal();
      pushToast({
        title: 'All URLs already trained',
        description: 'Skipped because "Skip pages that are already trained" is enabled.',
        variant: 'default',
      });
      return;
    }

    const parsedMaxPages = maxPagesToScrapeInput.trim()
      ? Math.max(1, Math.min(remainingPages, Number(maxPagesToScrapeInput) || 100))
      : 100;
    const parsedDepth = recursionDepthInput.trim()
      ? Math.max(1, Math.min(5, Number(recursionDepthInput) || 2))
      : 2;

    const parseLinesList = (text: string) =>
      text
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);

    const parsedIncludePaths = parseLinesList(includePathsInput);
    const parsedExcludePaths = parseLinesList(excludePathsInput);
    const parsedAllowedDomains = parseLinesList(allowedDomainsInput);
    const parsedIncludeSelectors = parseLinesList(includeSelectorsInput);
    const parsedExcludeSelectors = parseLinesList(excludeSelectorsInput);

    const parsedCustomHeaders: Record<string, string> = {};
    for (const line of parseLinesList(customHeadersInput)) {
      const colonIdx = line.indexOf(':');
      if (colonIdx > 0) {
        const headerKey = line.slice(0, colonIdx).trim();
        const headerVal = line.slice(colonIdx + 1).trim();
        if (headerKey && headerVal) {
          parsedCustomHeaders[headerKey] = headerVal;
        }
      }
    }

    const effectiveMethod = addMethod;
    const effectiveSyncFreq = syncFrequencyInput || 'NEVER';

    setSubmittingAdd(true);
    try {
      const created: { id: string; url: string }[] = [];
      for (const parsed of urlsToProcess) {
        const isYt =
          effectiveMethod === 'youtube' ||
          parsed.hostname.includes('youtube') ||
          parsed.hostname.includes('youtu.be');
        const sourceName = isYt
          ? parsed.toString()
          : `${parsed.hostname}${parsed.pathname === '/' ? '' : parsed.pathname}`;
        const sourceId = await addWebsiteOrTextKnowledge({
          agentId: agent.id,
          sourceType: 'website',
          sourceName,
          sourceUrl: parsed.toString(),
        });
        if (sourceId) {
          if (effectiveSyncFreq && effectiveSyncFreq !== 'NEVER') {
            await updateKnowledgeSource(sourceId, { syncFrequency: effectiveSyncFreq });
          }
          created.push({ id: sourceId, url: parsed.toString() });
        }
      }

      const crawlOptions = {
        mode:
          effectiveMethod === 'sitemap'
            ? ('sitemap' as const)
            : effectiveMethod === 'website'
              ? ('website' as const)
              : ('single' as const),
        maxPages:
          effectiveMethod === 'sitemap' || effectiveMethod === 'website'
            ? parsedMaxPages
            : 1,
        recursionDepth: effectiveMethod === 'website' ? parsedDepth : undefined,
        includePaths: parsedIncludePaths,
        excludePaths: parsedExcludePaths,
        allowedDomains: parsedAllowedDomains,
        onlyMainContent: onlyMainContentInput,
        skipExisting: skipExistingInput,
        includeSelectors: parsedIncludeSelectors,
        excludeSelectors: parsedExcludeSelectors,
        customHeaders: parsedCustomHeaders,
        trainedUrlsSet,
      };

      closeAddModal();
      pushToast({
        title:
          effectiveMethod === 'youtube'
            ? 'YouTube source queued'
            : `Added ${created.length} link${created.length === 1 ? '' : 's'}`,
        description:
          effectiveMethod === 'youtube'
            ? 'Extracting transcripts and character pages...'
            : 'Crawling and indexing pages via Firecrawl...',
        variant: 'success',
      });

      for (const item of created) {
        void crawlLinkSource(item.id, item.url, created.length > 1, crawlOptions);
      }
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'Unable to add links.');
    } finally {
      setSubmittingAdd(false);
    }
  };

  const handleExportCsv = () => {
    const rows = [
      ['URL', 'Title', 'Source', 'Status', 'Added On', 'Last Synced At'],
      ...filteredLinks.map((src) => {
        const bucket = classifyLinkStatus(src.processingStatus);
        const statusLabel =
          bucket === 'trained'
            ? 'Success'
            : bucket === 'failed'
              ? 'Failed'
              : 'Processing';
        return [
          src.sourceUrl || '',
          src.sourceName || '',
          classifySourceCategory(src),
          statusLabel,
          src.addedAt || '',
          src.updatedAt || src.addedAt || '',
        ];
      }),
    ];
    const csv = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeName = agent.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'chatbot';
    link.setAttribute('download', `${safeName}-links.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleConfirmDelete = async () => {
    if (!deleteDialog || deleting) return;
    const itemsToDelete = deleteDialog.items;
    if (itemsToDelete.length === 0) {
      setDeleteDialog(null);
      return;
    }

    setDeleting(true);
    try {
      const demoItemsToDismiss: string[] = [];
      const realItemsToDelete: KnowledgeSource[] = [];

      for (const item of itemsToDelete) {
        if (DEMO_LINK_IDS.has(item.id) || item.workspaceId === 'default') {
          demoItemsToDismiss.push(item.id);
        } else {
          realItemsToDelete.push(item);
        }
      }

      if (realItemsToDelete.length > 0) {
        await Promise.all(
          realItemsToDelete.map((item) => deleteKnowledgeSource(item))
        );
      }

      let nextDismissed = dismissedDemoIds;
      let nextCleared = clearedDemoFallback;

      if (demoItemsToDismiss.length > 0) {
        nextDismissed = Array.from(
          new Set([...dismissedDemoIds, ...demoItemsToDismiss])
        );
        const allDemoRemoved = DEFAULT_DEMO_LINKS.every((d) =>
          nextDismissed.includes(d.id)
        );
        if (allDemoRemoved) {
          nextCleared = true;
        }
        persistDeletedState(nextDismissed, nextCleared);
      }

      if (
        realItemsToDelete.length > 0 &&
        realItemsToDelete.length >= realWebsiteLinks.length
      ) {
        nextCleared = true;
        persistDeletedState(nextDismissed, true);
      }

      const deletedIds = new Set(itemsToDelete.map((item) => item.id));
      setSelectedIds((prev) => prev.filter((id) => !deletedIds.has(id)));
      if (viewContentItem && deletedIds.has(viewContentItem.id)) {
        setViewContentItem(null);
      }
      if (editConfigItem && deletedIds.has(editConfigItem.id)) {
        setEditConfigItem(null);
      }

      pushToast({
        title:
          itemsToDelete.length === 1
            ? 'Link deleted'
            : `${itemsToDelete.length} links deleted`,
        description: 'Removed from your chatbot knowledge base.',
        variant: 'default',
      });
      setDeleteDialog(null);
    } catch (err) {
      pushToast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Unable to delete links.',
        variant: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="relative px-4 py-6 sm:px-6 sm:py-8">
      <div className="space-y-6">
        {/* Header Row */}
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-3">
              <h1 className="text-3xl font-bold text-gray-900">Links</h1>
            </div>
          </div>

          <div className="flex flex-row items-center space-x-4">
            {/* Export CSV */}
            <div className="group relative z-10 flex items-center">
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredLinks.length === 0}
                className="inline-flex items-center justify-center text-gray-500 transition-all duration-150 -m-1.5 rounded-lg p-1.5 hover:bg-gray-100 hover:text-blue-600 focus:bg-gray-100 focus:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="sr-only">Export to CSV</span>
                <svg aria-hidden="true" className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256">
                  <path d="M224,152v56a16,16,0,0,1-16,16H48a16,16,0,0,1-16-16V152a8,8,0,0,1,16,0v56H208V152a8,8,0,0,1,16,0Zm-101.66,5.66a8,8,0,0,0,11.32,0l40-40a8,8,0,0,0-11.32-11.32L136,132.69V40a8,8,0,0,0-16,0v92.69L93.66,106.34a8,8,0,0,0-11.32,11.32Z" />
                </svg>
              </button>
              <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -bottom-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                Export to CSV
              </span>
            </div>

            {/* Search Input */}
            <div className="relative flex-1">
              <form onSubmit={(e) => e.preventDefault()}>
                <div className="relative">
                  <label htmlFor="search-input" className="sr-only">
                    Search links
                  </label>
                  <input
                    id="search-input"
                    type="text"
                    name="search"
                    aria-label="Search links"
                    placeholder="Search links..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="block w-full bg-white text-sm shadow-sm rounded-md border border-gray-300 px-3 py-2 pl-10 placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:w-64"
                  />
                  <div className="pointer-events-none absolute flex items-center inset-y-0 left-0 pl-3">
                    <svg className="h-4 w-4 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </form>
            </div>

            {/* Desktop Add Links Button */}
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="inline-flex w-full items-center justify-center gap-2 bg-blue-600 text-sm font-semibold text-white shadow-sm transition-all duration-150 rounded-xl px-3 py-2.5 hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 max-sm:hidden sm:w-auto"
            >
              <svg aria-hidden="true" className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256">
                <path d="M228,128a12,12,0,0,1-12,12H140v76a12,12,0,0,1-24,0V140H40a12,12,0,0,1,0-24h76V40a12,12,0,0,1,24,0v76h76A12,12,0,0,1,228,128Z" />
              </svg>
              <span className="max-md:hidden">Add Links</span>
              <span className="md:hidden">Add</span>
            </button>
          </div>
        </div>

        {/* Mobile Add Links Button */}
        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="inline-flex w-full items-center justify-center gap-2 bg-blue-600 text-sm font-semibold text-white shadow-sm transition-all duration-150 rounded-xl px-3 py-2.5 hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:hidden sm:w-auto"
        >
          <svg aria-hidden="true" className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256">
            <path d="M228,128a12,12,0,0,1-12,12H140v76a12,12,0,0,1-24,0V140H40a12,12,0,0,1,0-24h76V40a12,12,0,0,1,24,0v76h76A12,12,0,0,1,228,128Z" />
          </svg>
          Add Links
        </button>

        {/* 4 Status Cards */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {(
            [
              {
                key: 'all' as const,
                label: 'Total',
                noun: 'all links',
                filterSr: 'Filter to total',
                count: counts.all,
                iconBg: 'bg-blue-500',
              },
              {
                key: 'trained' as const,
                label: 'Trained',
                noun: 'trained links',
                filterSr: 'Filter to trained',
                count: counts.trained,
                iconBg: 'bg-green-500',
              },
              {
                key: 'pending' as const,
                label: 'Pending',
                noun: 'pending links',
                filterSr: 'Filter to pending',
                count: counts.pending,
                iconBg: 'bg-yellow-500',
              },
              {
                key: 'failed' as const,
                label: 'Failed',
                noun: 'failed links',
                filterSr: 'Filter to failed',
                count: counts.failed,
                iconBg: 'bg-red-500',
              },
            ] as const
          ).map((card) => {
            const isActive = statusFilter === card.key;
            const categoryItems = linksForCategory(card.key);
            const hasItems = card.count > 0;
            return (
              <div
                key={card.key}
                className={
                  isActive
                    ? 'relative transition-all duration-200 rounded-lg hover:bg-gray-50 hover:shadow-md bg-blue-50 shadow-md ring-2 ring-blue-500'
                    : 'relative bg-white shadow transition-all duration-200 rounded-lg hover:bg-gray-50 hover:shadow-md'
                }
              >
                <button
                  type="button"
                  onClick={() => setStatusFilter(card.key)}
                  className="absolute z-[1] inset-0 focus:outline-none"
                >
                  <span className="sr-only">{card.filterSr}</span>
                </button>
                <div className="relative p-5">
                  <div className="flex items-center">
                    <div className="shrink-0">
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-md ${card.iconBg}`}
                      >
                        {card.key === 'all' && (
                          <svg
                            className="h-5 w-5 text-white"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z"
                              fillRule="evenodd"
                              clipRule="evenodd"
                            />
                          </svg>
                        )}
                        {card.key === 'trained' && (
                          <svg
                            className="h-5 w-5 text-white"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                              clipRule="evenodd"
                            />
                          </svg>
                        )}
                        {card.key === 'pending' && (
                          <svg
                            className="h-5 w-5 text-white"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                              clipRule="evenodd"
                            />
                          </svg>
                        )}
                        {card.key === 'failed' && (
                          <svg
                            className="h-5 w-5 text-white"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                              clipRule="evenodd"
                            />
                          </svg>
                        )}
                      </div>
                    </div>
                    <div className="w-0 flex-1 ml-5 pr-8">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500">{card.label}</dt>
                        <dd className="text-lg font-medium text-gray-900 tabular-nums">
                          {card.count}
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 rounded-b-lg border-t border-gray-100 px-4 py-2">
                  <div className="flex items-center">
                    <div className="flex flex-1 justify-center">
                      <div className="group relative z-10 flex items-center">
                        <button
                          type="button"
                          onClick={() => setStatusFilter(card.key)}
                          className="flex h-8 w-8 items-center justify-center text-gray-400 transition-colors rounded hover:bg-gray-100 hover:text-gray-600"
                          aria-label={`Filter ${card.noun}`}
                        >
                          <svg
                            className="h-5 w-5"
                            xmlns="http://www.w3.org/2000/svg"
                            fill="currentColor"
                            viewBox="0 0 256 256"
                          >
                            <path d="M230.6,49.53A15.81,15.81,0,0,0,216,40H40A16,16,0,0,0,28.19,66.76l.08.09L96,139.17V216a16,16,0,0,0,24.87,13.32l32-21.34A16,16,0,0,0,160,194.66V139.17l67.74-72.32.08-.09A15.8,15.8,0,0,0,230.6,49.53ZM40,56h0Zm106.18,74.58A8,8,0,0,0,144,136v58.66L112,216V136a8,8,0,0,0-2.16-5.47L40,56H216Z" />
                          </svg>
                        </button>
                        <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -top-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                          Filter {card.noun}
                        </span>
                      </div>
                    </div>
                    <div className="h-6 w-px bg-gray-300" />
                    <div className="flex flex-1 justify-center">
                      <div className="group relative z-10 flex items-center">
                        <button
                          type="button"
                          disabled={!hasItems}
                          onClick={() => handleBulkResync(categoryItems, card.noun)}
                          className={`flex h-8 w-8 items-center justify-center text-blue-500 transition-colors rounded hover:bg-blue-100 hover:text-blue-600 ${
                            !hasItems ? 'cursor-not-allowed opacity-50' : ''
                          }`}
                          aria-label={`Resync ${card.noun}`}
                        >
                          <svg
                            className="h-5 w-5"
                            xmlns="http://www.w3.org/2000/svg"
                            fill="currentColor"
                            viewBox="0 0 256 256"
                          >
                            <path d="M224,48V96a8,8,0,0,1-8,8H168a8,8,0,0,1,0-16h28.69L182.06,73.37a79.56,79.56,0,0,0-56.13-23.43h-.45A79.52,79.52,0,0,0,69.59,72.71A8,8,0,0,1,58.41,61.27a96,96,0,0,1,135,.79L208,76.69V48a8,8,0,0,1,16,0ZM186.41,183.29a80,80,0,0,1-112.47-.66L59.31,168H88a8,8,0,0,0,0-16H40a8,8,0,0,0-8,8v48a8,8,0,0,0,16,0V179.31l14.63,14.63A95.43,95.43,0,0,0,130,222.06h.53a95.36,95.36,0,0,0,67.07-27.33,8,8,0,0,0-11.18-11.44Z" />
                          </svg>
                        </button>
                        <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -top-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                          Resync {card.noun}
                        </span>
                      </div>
                    </div>
                    <div className="h-6 w-px bg-gray-300" />
                    <div className="flex flex-1 justify-center">
                      <div className="group relative z-10 flex items-center">
                        <button
                          type="button"
                          disabled={!hasItems}
                          onClick={() =>
                            setDeleteDialog({
                              title: `Delete ${card.noun}?`,
                              description: `This will remove ${categoryItems.length} link${categoryItems.length === 1 ? '' : 's'} from ${agent.name}'s trained knowledge.`,
                              items: categoryItems,
                            })
                          }
                          className={`flex h-8 w-8 items-center justify-center text-red-500 transition-colors rounded hover:bg-red-100 hover:text-red-600 ${
                            !hasItems ? 'cursor-not-allowed opacity-50' : ''
                          }`}
                          aria-label={`Delete ${card.noun}`}
                        >
                          <svg
                            className="h-5 w-5"
                            xmlns="http://www.w3.org/2000/svg"
                            fill="currentColor"
                            viewBox="0 0 256 256"
                          >
                            <path d="M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM96,40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96Zm96,168H64V64H192ZM112,104v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Z" />
                          </svg>
                        </button>
                        <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -top-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                          Delete {card.noun}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Links Table Section */}
        <div className="flow-root">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-gray-700">
              Showing <span className="font-medium">{filteredLinks.length}</span> of{' '}
              <span className="font-medium">{websiteLinks.length}</span> links
            </p>

            {visibleSelectedCount > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-gray-600">
                  {visibleSelectedCount} selected
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleBulkResync(
                      filteredLinks.filter((l) => selectedIds.includes(l.id)),
                      'selected'
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Resync Selected
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const visibleSet = new Set(filteredLinks.map((l) => l.id));
                    const itemsToDelete = filteredLinks.filter(
                      (l) => visibleSet.has(l.id) && selectedIds.includes(l.id)
                    );
                    setDeleteDialog({
                      title: 'Delete selected links?',
                      description: `This will permanently remove ${itemsToDelete.length} selected link${
                        itemsToDelete.length === 1 ? '' : 's'
                      } from ${agent.name}.`,
                      items: itemsToDelete,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete Selected
                </button>
              </div>
            )}
          </div>

          <div className="overflow-x-auto -mx-4 -my-2 sm:-mx-6 lg:-mx-8">
            <div className="inline-block min-w-full align-middle py-2 sm:px-6 lg:px-8">
              <table className="min-w-full divide-gray-200 divide-y">
                <thead>
                  <tr>
                    <th scope="col" className="relative w-12 px-4 sm:w-8">
                      <input
                        type="checkbox"
                        disabled={filteredLinks.length === 0}
                        aria-label="Select all"
                        checked={allVisibleSelected}
                        onChange={toggleSelectAll}
                        className="absolute h-4 w-4 text-blue-600 left-4 top-1/2 -mt-2 rounded border-gray-300 focus:ring-blue-500 disabled:opacity-50 sm:left-0"
                      />
                    </th>
                    <th
                      scope="col"
                      className="text-xs font-medium uppercase tracking-wide text-gray-500 py-3 pl-4 pr-3 text-left sm:pl-0"
                    >
                      URL
                    </th>
                    <th
                      scope="col"
                      className="text-xs font-medium uppercase tracking-wide text-gray-500 p-3 text-left"
                    >
                      Source
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap text-xs font-medium uppercase tracking-wide text-gray-500 p-3 text-left"
                    >
                      Status
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap text-xs font-medium uppercase tracking-wide text-gray-500 p-3 text-left"
                    >
                      Added On
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap text-xs font-medium uppercase tracking-wide text-gray-500 p-3 text-left"
                    >
                      Last Synced At
                    </th>
                    <th scope="col" className="relative w-40 py-3 pl-3 pr-4 sm:pr-0">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-gray-200 bg-white divide-y">
                  {filteredLinks.map((src) => {
                    const bucket = classifyLinkStatus(src.processingStatus);
                    const isSyncing =
                      syncingIds.includes(src.id) ||
                      src.processingStatus === 'queued' ||
                      src.processingStatus === 'crawling' ||
                      src.processingStatus === 'processing';
                    const checked = selectedIds.includes(src.id);
                    const displayUrl = src.sourceUrl || src.sourceName;
                    const sourceCategory = classifySourceCategory(src);
                    const isYouTube = sourceCategory === 'YouTube';
                    const byteSizeLabel = formatByteSize(src.fileSizeBytes, src.content);
                    const pagesCount = calculatePageCount(src.content, src.pageCount);

                    return (
                      <tr
                        key={src.id}
                        className={`transition-colors hover:bg-gray-50 ${
                          checked ? 'bg-blue-50/40' : ''
                        }`}
                      >
                        <td className="relative w-12 px-4 sm:w-8">
                          <input
                            type="checkbox"
                            aria-label={`Select ${displayUrl}`}
                            checked={checked}
                            onChange={() => toggleSelectOne(src.id)}
                            className="absolute h-4 w-4 text-blue-600 left-4 top-1/2 -mt-2 rounded border-gray-300 focus:ring-blue-500 disabled:opacity-50 sm:left-0"
                          />
                        </td>
                        <td className="text-sm font-medium text-gray-900 py-4 pl-4 pr-3 sm:pl-0">
                          <div className="flex items-center gap-3 w-[30rem]">
                            <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center bg-blue-100 text-blue-600 rounded-full">
                              {isYouTube ? (
                                <svg
                                  aria-hidden="true"
                                  xmlns="http://www.w3.org/2000/svg"
                                  fill="currentColor"
                                  viewBox="0 0 16 16"
                                  className="size-5 shrink-0"
                                >
                                  <path
                                    fillRule="evenodd"
                                    d="M14 4.5V14a2 2 0 0 1-2 2h-2v-1h2a1 1 0 0 0 1-1V4.5h-2A1.5 1.5 0 0 1 9.5 3V1H4a1 1 0 0 0-1 1v9H2V2a2 2 0 0 1 2-2h5.5zM1.928 15.849v-3.337h1.136v-.662H0v.662h1.134v3.337zm4.689-3.999h-.894L4.9 13.289h-.035l-.832-1.439h-.932l1.228 1.983-1.24 2.016h.862l.853-1.415h.035l.85 1.415h.907l-1.253-1.992zm1.93.662v3.337h-.794v-3.337H6.619v-.662h3.064v.662H8.546Z"
                                  />
                                </svg>
                              ) : (
                                <svg
                                  aria-hidden="true"
                                  xmlns="http://www.w3.org/2000/svg"
                                  fill="currentColor"
                                  viewBox="0 0 16 16"
                                  className="size-5 shrink-0"
                                >
                                  <path
                                    fillRule="evenodd"
                                    d="M14 4.5V11h-1V4.5h-2A1.5 1.5 0 0 1 9.5 3V1H4a1 1 0 0 0-1 1v9H2V2a2 2 0 0 1 2-2h5.5zm-9.736 7.35v3.999h-.791v-1.714H1.79v1.714H1V11.85h.791v1.626h1.682V11.85h.79Zm2.251.662v3.337h-.794v-3.337H4.588v-.662h3.064v.662zm2.176 3.337v-2.66h.038l.952 2.159h.516l.946-2.16h.038v2.661h.715V11.85h-.8l-1.14 2.596H9.93L8.79 11.85h-.805v3.999zm4.71-.674h1.696v.674H12.61V11.85h.79v3.325Z"
                                  />
                                </svg>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <a
                                target="_blank"
                                rel="noopener noreferrer"
                                href={displayUrl}
                                className="isomorphic-link isomorphic-link--external block break-all text-sm font-medium text-gray-900 hover:underline"
                              >
                                <span title={displayUrl}>{displayUrl}</span>
                              </a>
                              <p className="text-sm font-normal text-gray-600">
                                {byteSizeLabel} •{' '}
                                <span className="inline-flex items-center gap-1">
                                  {pagesCount} pages
                                  <button
                                    type="button"
                                    aria-label="A page represents 2,500 cleaned characters of content from your sources"
                                    title="A page represents 2,500 cleaned characters of content from your sources"
                                    className="group inline-flex cursor-pointer p-0.5"
                                  >
                                    <svg
                                      aria-hidden="true"
                                      className="h-3.5 w-3.5 text-gray-400 group-hover:text-gray-600"
                                      xmlns="http://www.w3.org/2000/svg"
                                      fill="currentColor"
                                      viewBox="0 0 256 256"
                                    >
                                      <path d="M108,84a16,16,0,1,1,16,16A16,16,0,0,1,108,84Zm128,44A108,108,0,1,1,128,20,108.12,108.12,0,0,1,236,128Zm-24,0a84,84,0,1,0-84,84A84.09,84.09,0,0,0,212,128Zm-72,36.68V132a20,20,0,0,0-20-20,12,12,0,0,0-4,23.32V168a20,20,0,0,0,20,20,12,12,0,0,0,4-23.32Z" />
                                    </svg>
                                  </button>
                                </span>
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap text-sm text-gray-900 px-3 py-4">
                          {sourceCategory}
                        </td>
                        <td className="whitespace-nowrap text-sm text-gray-900 px-3 py-4">
                          {isSyncing ? (
                            <span className="inline-flex items-center bg-orange-50 text-xs font-medium text-orange-600 ring-1 ring-inset ring-orange-600/20 rounded-full px-2 py-1">
                              <svg
                                className="animate-spin -ml-0.5 mr-1.5 h-3 w-3 text-orange-600"
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                              >
                                <circle
                                  className="opacity-25"
                                  cx="12"
                                  cy="12"
                                  r="10"
                                  stroke="currentColor"
                                  strokeWidth="4"
                                />
                                <path
                                  className="opacity-75"
                                  fill="currentColor"
                                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                />
                              </svg>
                              <span aria-label="Your document is currently being processed">
                                Processing
                              </span>
                            </span>
                          ) : bucket === 'trained' ? (
                            <span className="inline-flex items-center bg-green-50 text-xs font-medium text-green-600 ring-1 ring-inset ring-green-600/20 rounded-full px-2 py-1">
                              <svg
                                aria-hidden="true"
                                xmlns="http://www.w3.org/2000/svg"
                                fill="currentColor"
                                viewBox="0 0 24 24"
                                className="size-3 shrink-0 mr-1"
                              >
                                <path
                                  fillRule="evenodd"
                                  clipRule="evenodd"
                                  d="M1.25 12C1.25 17.937 6.063 22.75 12 22.75C17.937 22.75 22.75 17.937 22.75 12C22.75 6.063 17.937 1.25 12 1.25C6.063 1.25 1.25 6.063 1.25 12ZM16.676 8.26299C17.083 8.63599 17.11 9.26898 16.737 9.67598L11.237 15.676C11.053 15.877 10.794 15.994 10.522 16C10.249 16.006 9.98599 15.9 9.79299 15.707L7.29299 13.207C6.90199 12.817 6.90199 12.183 7.29299 11.793C7.68299 11.402 8.31701 11.402 8.70701 11.793L10.469 13.554L15.263 8.32402C15.636 7.91702 16.269 7.88999 16.676 8.26299Z"
                                />
                              </svg>
                              <span aria-label="Your document has been processed and trained">
                                Success
                              </span>
                            </span>
                          ) : bucket === 'failed' ? (
                            <span className="inline-flex items-center bg-red-50 text-xs font-medium text-red-600 ring-1 ring-inset ring-red-600/20 rounded-full px-2 py-1">
                              <AlertCircle className="size-3 shrink-0 mr-1" />
                              <span>Failed</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center bg-orange-50 text-xs font-medium text-orange-600 ring-1 ring-inset ring-orange-600/20 rounded-full px-2 py-1">
                              <svg
                                className="animate-spin -ml-0.5 mr-1.5 h-3 w-3 text-orange-600"
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                              >
                                <circle
                                  className="opacity-25"
                                  cx="12"
                                  cy="12"
                                  r="10"
                                  stroke="currentColor"
                                  strokeWidth="4"
                                />
                                <path
                                  className="opacity-75"
                                  fill="currentColor"
                                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                />
                              </svg>
                              <span>Processing</span>
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap text-sm text-gray-900 px-3 py-4">
                          <time dateTime={new Date().toISOString()} title={src.addedAt || '10 hours ago'}>
                            {src.addedAt || '10 hours ago'}
                          </time>
                        </td>
                        <td className="whitespace-nowrap text-sm text-gray-900 px-3 py-4">
                          <time
                            dateTime={new Date().toISOString()}
                            title={src.updatedAt || src.addedAt || '10 hours ago'}
                          >
                            {src.updatedAt || src.addedAt || '10 hours ago'}
                          </time>
                        </td>
                        <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right sm:pr-0">
                          <div className="flex items-center justify-end gap-6">
                            {/* See Content */}
                            <div className="group relative z-10 flex items-center">
                              <button
                                type="button"
                                onClick={() => setViewContentItem(src)}
                                className="inline-flex items-center justify-center text-gray-600 transition-all duration-150 -m-1.5 rounded-lg p-1.5 hover:bg-gray-100 hover:text-gray-500 focus:bg-gray-100 focus:text-gray-500"
                                title="See Content"
                                aria-label="See Content"
                              >
                                <span className="sr-only">See Content</span>
                                <svg
                                  aria-hidden="true"
                                  className="h-5 w-5"
                                  xmlns="http://www.w3.org/2000/svg"
                                  fill="currentColor"
                                  viewBox="0 0 256 256"
                                >
                                  <path d="M247.31,124.76c-.35-.79-8.82-19.58-27.65-38.41C194.57,61.26,162.88,48,128,48S61.43,61.26,36.34,86.35C17.51,105.18,9,124,8.69,124.76a8,8,0,0,0,0,6.5c.35.79,8.82,19.57,27.65,38.4C61.43,194.74,93.12,208,128,208s66.57-13.26,91.66-38.34c18.83-18.83,27.3-37.61,27.65-38.4A8,8,0,0,0,247.31,124.76ZM128,192c-30.78,0-57.67-11.19-79.93-33.25A133.47,133.47,0,0,1,25,128,133.33,133.33,0,0,1,48.07,97.25C70.33,75.19,97.22,64,128,64s57.67,11.19,79.93,33.25A133.46,133.46,0,0,1,231.05,128C223.84,141.46,192.43,192,128,192Zm0-112a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,80Zm0,80a32,32,0,1,1,32-32A32,32,0,0,1,128,160Z" />
                                </svg>
                              </button>
                              <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -bottom-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                                See Content
                              </span>
                            </div>

                            {/* Update Config */}
                            <div className="group relative z-10 flex items-center">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditConfigItem(src);
                                  setEditConfigName(src.sourceName || '');
                                  setEditConfigUrl(src.sourceUrl || '');
                                  setEditConfigFreq((src as any).syncFrequency || 'NEVER');
                                }}
                                className="inline-flex items-center justify-center text-indigo-600 transition-all duration-150 -m-1.5 rounded-lg p-1.5 hover:bg-indigo-100 hover:text-indigo-500 focus:bg-indigo-100 focus:text-indigo-500"
                                title="Update Config"
                                aria-label="Update Config"
                              >
                                <span className="sr-only">Update Config</span>
                                <svg
                                  aria-hidden="true"
                                  className="h-5 w-5"
                                  xmlns="http://www.w3.org/2000/svg"
                                  fill="currentColor"
                                  viewBox="0 0 256 256"
                                >
                                  <path d="M226.76,69a8,8,0,0,0-12.84-2.88l-40.3,37.19-17.23-3.7-3.7-17.23,37.19-40.3A8,8,0,0,0,187,29.24,72,72,0,0,0,88,96,72.34,72.34,0,0,0,94,124.94L33.79,177c-.15.12-.29.26-.43.39a32,32,0,0,0,45.26,45.26c.13-.13.27-.28.39-.42L131.06,162A72,72,0,0,0,232,96,71.56,71.56,0,0,0,226.76,69ZM160,152a56.14,56.14,0,0,1-27.07-7,8,8,0,0,0-9.92,1.77L67.11,211.51a16,16,0,0,1-22.62-22.62L109.18,133a8,8,0,0,0,1.77-9.93,56,56,0,0,1,58.36-82.31l-31.2,33.81a8,8,0,0,0-1.94,7.1L141.83,108a8,8,0,0,0,6.14,6.14l26.35,5.66a8,8,0,0,0,7.1-1.94l33.81-31.2A56.06,56.06,0,0,1,160,152Z" />
                                </svg>
                              </button>
                              <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -bottom-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                                Update Config
                              </span>
                            </div>

                            {/* Resync */}
                            <div className="group relative z-10 flex items-center">
                              <button
                                type="button"
                                disabled={isSyncing}
                                onClick={() =>
                                  crawlLinkSource(src.id, src.sourceUrl || src.sourceName)
                                }
                                className="inline-flex items-center justify-center text-blue-600 transition-all duration-150 -m-1.5 rounded-lg p-1.5 hover:bg-blue-100 hover:text-blue-500 focus:bg-blue-100 focus:text-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                                title="Resync"
                                aria-label="Resync"
                              >
                                <span className="sr-only">Resync</span>
                                <svg
                                  aria-hidden="true"
                                  className={`h-5 w-5 ${isSyncing ? 'animate-spin' : ''}`}
                                  xmlns="http://www.w3.org/2000/svg"
                                  fill="currentColor"
                                  viewBox="0 0 256 256"
                                >
                                  <path d="M224,48V96a8,8,0,0,1-8,8H168a8,8,0,0,1,0-16h28.69L182.06,73.37a79.56,79.56,0,0,0-56.13-23.43h-.45A79.52,79.52,0,0,0,69.59,72.71,8,8,0,0,1,58.41,61.27a96,96,0,0,1,135,.79L208,76.69V48a8,8,0,0,1,16,0ZM186.41,183.29a80,80,0,0,1-112.47-.66L59.31,168H88a8,8,0,0,0,0-16H40a8,8,0,0,0-8,8v48a8,8,0,0,0,16,0V179.31l14.63,14.63A95.43,95.43,0,0,0,130,222.06h.53a95.36,95.36,0,0,0,67.07-27.33,8,8,0,0,0-11.18-11.44Z" />
                                </svg>
                              </button>
                              <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -bottom-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                                Resync
                              </span>
                            </div>

                            {/* Delete */}
                            <div className="group relative z-10 flex items-center">
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteDialog({
                                    title: 'Delete link?',
                                    description: `This will remove "${displayUrl}" from ${agent.name}'s trained knowledge.`,
                                    items: [src],
                                  })
                                }
                                className="inline-flex items-center justify-center text-red-600 transition-all duration-150 -m-1.5 rounded-lg p-1.5 hover:bg-red-100 hover:text-red-500 focus:bg-red-100 focus:text-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                                title="Delete"
                                aria-label="Delete"
                              >
                                <span className="sr-only">Delete</span>
                                <svg
                                  aria-hidden="true"
                                  className="h-5 w-5"
                                  xmlns="http://www.w3.org/2000/svg"
                                  fill="currentColor"
                                  viewBox="0 0 256 256"
                                >
                                  <path d="M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM96,40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96Zm96,168H64V64H192ZM112,104v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Z" />
                                </svg>
                              </button>
                              <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -bottom-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                                Delete
                              </span>
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredLinks.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-12 text-center">
                        <p className="text-sm font-medium text-gray-900">
                          {websiteLinks.length === 0
                            ? 'No links added yet'
                            : 'No matching links found'}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {websiteLinks.length === 0
                            ? 'Add website URLs, sitemaps, or YouTube links to train your chatbot.'
                            : 'Try adjusting your search query or status filter.'}
                        </p>
                        <div className="mt-4 flex items-center justify-center gap-2">
                          {(statusFilter !== 'all' || searchQuery.trim() !== '') && (
                            <button
                              type="button"
                              onClick={() => {
                                setStatusFilter('all');
                                setSearchQuery('');
                              }}
                              className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                            >
                              Clear filters
                            </button>
                          )}
                          {websiteLinks.length === 0 && (
                            <button
                              type="button"
                              onClick={() => setAddModalOpen(true)}
                              className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
                            >
                              Add Links
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Add Links Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex min-h-full items-end justify-center overflow-y-auto bg-gray-950/40 p-4 text-center sm:items-center sm:p-0"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-links-modal-title"
        >
          {addMethod === null ? (
            <div className="relative overflow-hidden bg-white shadow-xl transition-all rounded-2xl text-left sm:w-full sm:max-w-3xl sm:my-8">
              <div className="flex items-start gap-6 px-6 py-5">
                <div className="min-w-0 flex-1">
                  <h3
                    className="text-base font-medium text-gray-950 sm:text-lg"
                    id="add-links-modal-title"
                  >
                    Add Links
                  </h3>
                  <a
                    href="https://sitegpt.ai/docs/guides/content/add-website"
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Add your website"
                    className="group inline-flex items-center gap-2.5 text-sm font-medium text-gray-500 transition-all duration-150 hover:text-gray-900 mt-2"
                  >
                    <svg
                      aria-hidden="true"
                      className="h-5 w-5 shrink-0"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth="1.5"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
                      />
                    </svg>
                    <span className="inline-flex items-center gap-1">
                      Read the guide
                      <svg
                        aria-hidden="true"
                        className="h-3.5 w-3.5"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth="2"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M7 17L17 7M17 7H9M17 7v8"
                        />
                      </svg>
                      <span className="sr-only">
                        : Add your website (opens in a new tab)
                      </span>
                    </span>
                  </a>
                  <p className="text-sm font-normal text-gray-600 mt-1">
                    Add links from multiple sources at once.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeAddModal}
                  className="text-gray-600 transition-all duration-150 -mx-1.5 -my-1 rounded-lg p-1.5 hover:bg-gray-100 hover:text-gray-950"
                >
                  <span className="sr-only">Close Modal</span>
                  <svg
                    aria-hidden="true"
                    className="size-5"
                    viewBox="0 0 20 21"
                    fill="none"
                    stroke="currentColor"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="m4.167 4.667 11.667 11.666M15.834 4.667 4.167 16.333"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>

              <div className="space-y-6 border-y border-gray-200 p-6">
                <p className="text-sm font-medium text-gray-950">
                  Choose a type to add links:
                </p>
                <div className="grid grid-cols-1 gap-4 text-center sm:grid-cols-2 lg:grid-cols-3">
                  {/* Multiple Links */}
                  <div className="relative bg-white shadow-xs transition-all duration-200 rounded-xl border border-gray-200 p-4 hover:border-blue-500">
                    <svg
                      aria-hidden="true"
                      className="size-6 text-blue-500 mx-auto"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 25 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M14.89 13.218a2.67 2.67 0 0 1-3.775-3.774l2.36-2.36a2.67 2.67 0 0 1 3.628-.135m-.326-3.167a2.669 2.669 0 1 1 3.775 3.774l-2.36 2.36a2.67 2.67 0 0 1-3.628.135"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M10.833 3h-5.5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5.5"
                      />
                    </svg>
                    <p className="text-sm font-medium text-gray-950 mt-3">
                      Multiple Links
                      <button
                        type="button"
                        onClick={() => {
                          resetAddFormFields();
                          setAddMethod('bulk-links');
                        }}
                        className="cursor-pointer focus:outline-none"
                      >
                        <span className="absolute inset-0" aria-hidden="true" />
                      </button>
                    </p>
                    <p className="text-sm font-normal text-gray-600 mt-1">
                      Import content from multiple links at once
                    </p>
                  </div>

                  {/* Sitemap */}
                  <div className="relative bg-white shadow-xs transition-all duration-200 rounded-xl border border-gray-200 p-4 hover:border-blue-500">
                    <svg
                      aria-hidden="true"
                      className="size-6 text-blue-500 mx-auto"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M15 7V3a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1ZM8 21v-4a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1ZM22 21v-4a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1ZM12 8v1m0 0c0 .932 0 1.398.178 1.765.236.49.69.88 1.262 1.083.43.152.973.152 2.06.152H17a2 2 0 0 1 2 2v2m-7-7c0 .932 0 1.398-.178 1.765-.236.49-.69.88-1.262 1.083C10.13 12 9.587 12 8.5 12H7a2 2 0 0 0-2 2v2"
                      />
                    </svg>
                    <p className="text-sm font-medium text-gray-950 mt-3">
                      Sitemap
                      <button
                        type="button"
                        onClick={() => {
                          resetAddFormFields();
                          setAddMethod('sitemap');
                        }}
                        className="cursor-pointer focus:outline-none"
                      >
                        <span className="absolute inset-0" aria-hidden="true" />
                      </button>
                    </p>
                    <p className="text-sm font-normal text-gray-600 mt-1">
                      Import content from the URLs mentioned in your sitemap
                    </p>
                  </div>

                  {/* Scrape Website */}
                  <div className="relative bg-white shadow-xs transition-all duration-200 rounded-xl border border-gray-200 p-4 hover:border-blue-500">
                    <svg
                      aria-hidden="true"
                      className="size-6 text-blue-500 mx-auto"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 25 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="m20.067 19.4 2.6 2.6m-1.3-7.15a5.85 5.85 0 1 0-11.7 0 5.85 5.85 0 0 0 11.7 0ZM2.667 6.5v-3a1.5 1.5 0 0 1 1.5-1.5h3m-1 20h-2a1.5 1.5 0 0 1-1.5-1.5v-3m20-11v-3a1.5 1.5 0 0 0-1.5-1.5h-3m-15.5 8.5v3M14.167 2h-3"
                      />
                    </svg>
                    <p className="text-sm font-medium text-gray-950 mt-3">
                      Scrape Website
                      <button
                        type="button"
                        onClick={() => {
                          resetAddFormFields();
                          setAddMethod('website');
                        }}
                        className="cursor-pointer focus:outline-none"
                      >
                        <span className="absolute inset-0" aria-hidden="true" />
                      </button>
                    </p>
                    <p className="text-sm font-normal text-gray-600 mt-1">
                      Recursively extract content from an entire website
                    </p>
                  </div>

                  {/* YouTube */}
                  <div className="relative bg-white shadow-xs transition-all duration-200 rounded-xl border border-gray-200 p-4 hover:border-blue-500">
                    <svg
                      aria-hidden="true"
                      className="size-6 text-blue-500 mx-auto"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                    </svg>
                    <p className="text-sm font-medium text-gray-950 mt-3">
                      YouTube
                      <button
                        type="button"
                        onClick={() => {
                          resetAddFormFields();
                          setAddMethod('youtube');
                        }}
                        className="cursor-pointer focus:outline-none"
                      >
                        <span className="absolute inset-0" aria-hidden="true" />
                      </button>
                    </p>
                    <p className="text-sm font-normal text-gray-600 mt-1">
                      Import content from YouTube videos, playlists, or channels
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleAddLinksSubmit}
              className="relative overflow-hidden bg-white shadow-xl transition-all rounded-2xl text-left sm:w-full sm:max-w-3xl sm:my-8"
            >
              {/* Form Header */}
              <div className="flex items-start gap-6 px-6 py-5">
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAddMethod(null);
                      resetAddFormFields();
                    }}
                    className="isomorphic-link isomorphic-link--internal inline-flex items-center gap-2 text-sm font-medium text-gray-600 transition-all duration-200 hover:text-gray-950"
                  >
                    <svg
                      aria-hidden="true"
                      className="size-5"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeMiterlimit="16"
                        strokeWidth="1.5"
                        d="m12.5 5-5 5 5 5"
                      />
                    </svg>
                    Back
                  </button>
                  <h3
                    className="text-base font-medium text-gray-950 mt-2 sm:text-lg"
                    id="add-links-modal-title"
                  >
                    {addMethod === 'bulk-links'
                      ? 'Add Bulk Links'
                      : addMethod === 'sitemap'
                        ? 'Add Links from Sitemap'
                        : addMethod === 'website'
                          ? 'Add links from Website'
                          : 'YouTube'}
                  </h3>
                  <a
                    href={
                      addMethod === 'youtube'
                        ? 'https://sitegpt.ai/docs/guides/content/add-youtube'
                        : 'https://sitegpt.ai/docs/guides/content/add-website'
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    title={addMethod === 'youtube' ? 'Add YouTube content' : 'Add your website'}
                    className="group inline-flex items-center gap-2.5 text-sm font-medium text-gray-500 transition-all duration-150 hover:text-gray-900 mt-2"
                  >
                    <svg
                      aria-hidden="true"
                      className="h-5 w-5 shrink-0"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth="1.5"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
                      />
                    </svg>
                    <span className="inline-flex items-center gap-1">
                      Read the guide
                      <svg
                        aria-hidden="true"
                        className="h-3.5 w-3.5"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth="2"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M7 17L17 7M17 7H9M17 7v8"
                        />
                      </svg>
                      <span className="sr-only">
                        : {addMethod === 'youtube' ? 'Add YouTube content' : 'Add your website'} (opens in a new tab)
                      </span>
                    </span>
                  </a>
                </div>
                <button
                  type="button"
                  onClick={closeAddModal}
                  className="text-gray-600 transition-all duration-150 -mx-1.5 -my-1 rounded-lg p-1.5 hover:bg-gray-100 hover:text-gray-950"
                >
                  <span className="sr-only">Close Modal</span>
                  <svg
                    aria-hidden="true"
                    className="size-5"
                    viewBox="0 0 20 21"
                    fill="none"
                    stroke="currentColor"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="m4.167 4.667 11.667 11.666M15.834 4.667 4.167 16.333"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>

              {/* Scrollable Form Body */}
              {addMethod === 'youtube' ? (
                <div className="h-[50vh] overflow-y-auto space-y-6 border-y border-gray-200 p-6">
                  <div className="sm:col-span-2">
                    <div className="flex justify-between">
                      <label
                        htmlFor="urls"
                        className="block text-sm font-medium leading-6 text-gray-900 after:text-red-500 after:content-['*'] after:ml-0.5"
                      >
                        YouTube URLs
                      </label>
                    </div>
                    <div className="mt-2">
                      <textarea
                        className="block w-full resize-y text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                        name="urls"
                        id="urls"
                        aria-label="YouTube URLs"
                        required
                        rows={8}
                        value={urlsInput}
                        onChange={(e) => setUrlsInput(e.target.value)}
                        placeholder={`https://www.youtube.com/watch?v=dQw4w9WgXcQ\nhttps://www.youtube.com/playlist?list=PLy7t4z5SY0DGQ6F6F7F5F7F5F7F5F7F5F7\nhttps://www.youtube.com/@username\nhttps://www.youtube.com/channel/UCxxxxxxxxxxxxxxxxxxxxxx`}
                      />
                    </div>
                    <p className="text-sm leading-6 text-gray-600 mt-3">
                      Enter YouTube URLs, one per line. Supported formats:<br />
                      <strong>Videos:</strong> youtube.com/watch?v=... or youtu.be/...<br />
                      <strong>Playlists:</strong> youtube.com/playlist?list=...<br />
                      <strong>Channels:</strong> youtube.com/@username or youtube.com/channel/...<br /><br />
                      The system will automatically extract transcripts from the videos. You have {remainingPagesFormatted} pages remaining in your quota.
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <div className="flex justify-between">
                      <label
                        htmlFor="syncFrequency"
                        className="text-sm font-semibold text-gray-700"
                      >
                        Auto Sync Frequency
                      </label>
                    </div>
                    <div className="mt-2 relative">
                      <div className="pointer-events-none absolute flex items-center inset-y-0 left-0 pl-3"></div>
                      <select
                        className="block w-full bg-white shadow-sm ring-1 ring-inset rounded-xl border-0 px-3 py-2 focus:ring-2 focus:ring-inset focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6 text-gray-900 ring-gray-300 focus:ring-blue-600"
                        name="syncFrequency"
                        id="syncFrequency"
                        aria-label="Auto Sync Frequency"
                        value={syncFrequencyInput}
                        onChange={(e) => setSyncFrequencyInput(e.target.value)}
                      >
                        <option disabled value="">
                          Select Auto Sync Frequency
                        </option>
                        <option value="NEVER">Never (Manual only)</option>
                        <option disabled value="DAILY">
                          Daily (Enterprise)
                        </option>
                        <option value="WEEKLY">Weekly (Scale)</option>
                        <option value="MONTHLY">Monthly (Growth)</option>
                      </select>
                    </div>
                    <p className="text-sm leading-6 text-gray-600 mt-2">
                      Automatically re-sync YouTube content to capture new videos or updates
                    </p>
                  </div>

                  {addError && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                      {addError}
                    </div>
                  )}
                </div>
              ) : (
                <div className="h-[50vh] overflow-y-auto space-y-6 border-y border-gray-200 p-6">
                  {/* Primary URL(s) Input */}
                  {addMethod === 'bulk-links' ? (
                    <div className="sm:col-span-2">
                      <div className="flex justify-between">
                        <label
                          htmlFor="urls"
                          className="block text-sm font-medium leading-6 text-gray-900 after:text-red-500 after:content-['*'] after:ml-0.5"
                        >
                          Links
                        </label>
                      </div>
                      <div className="mt-2">
                        <textarea
                          className="block w-full resize-y text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                          name="urls"
                          id="urls"
                          aria-label="Links"
                          required
                          rows={4}
                          wrap="off"
                          value={urlsInput}
                          onChange={(e) => setUrlsInput(e.target.value)}
                          placeholder={'https://example.com\nhttps://example.com/pricing\nhttps://example.com/contact'}
                        />
                      </div>
                      <p className="text-sm leading-6 text-gray-600 mt-3">
                        Enter one URL per line. You have {remainingPagesFormatted} pages left. Every 2,500 characters of text is one page, so one long document can use many pages.
                      </p>
                    </div>
                  ) : (
                    <div className="sm:col-span-2">
                      <div className="flex justify-between">
                        <label
                          htmlFor="url"
                          className="block text-sm font-medium leading-6 text-gray-900 after:text-red-500 after:content-['*'] after:ml-0.5"
                        >
                          {addMethod === 'sitemap' ? 'Sitemap URL' : 'Website URL'}
                        </label>
                      </div>
                      <div className="mt-2">
                        <div className="relative">
                          <div className="pointer-events-none absolute flex items-center inset-y-0 left-0 pl-3"></div>
                          <input
                            className="disabled:cursor-not-allowed disabled:opacity-50 block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:outline-none sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                            name="url"
                            id="url"
                            aria-label={addMethod === 'sitemap' ? 'Sitemap URL' : 'Website URL'}
                            required
                            type="url"
                            value={urlsInput}
                            onChange={(e) => setUrlsInput(e.target.value)}
                            placeholder={
                              addMethod === 'sitemap'
                                ? 'https://example.com/sitemap.xml'
                                : 'https://example.com'
                            }
                          />
                          <div className="absolute flex items-center inset-y-0 right-0 pr-3"></div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Recursion Depth (Website only) */}
                  {addMethod === 'website' && (
                    <div className="sm:col-span-2">
                      <div className="flex justify-between">
                        <label
                          htmlFor="recursionDepth"
                          className="block text-sm font-medium leading-6 text-gray-900 after:text-red-500 after:content-['*'] after:ml-0.5"
                        >
                          Recursion Depth
                        </label>
                      </div>
                      <div className="mt-2">
                        <div className="relative">
                          <div className="pointer-events-none absolute flex items-center inset-y-0 left-0 pl-3"></div>
                          <input
                            className="disabled:cursor-not-allowed disabled:opacity-50 block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:outline-none sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                            name="recursionDepth"
                            id="recursionDepth"
                            aria-label="Recursion Depth"
                            required
                            type="number"
                            min={1}
                            max={5}
                            placeholder="2"
                            value={recursionDepthInput}
                            onChange={(e) => setRecursionDepthInput(e.target.value)}
                          />
                          <div className="absolute flex items-center inset-y-0 right-0 pr-3"></div>
                        </div>
                      </div>
                      <p className="text-sm leading-6 text-gray-600 mt-2">
                        Number of levels (1-5) to scrape from the website. 1 means only the root level pages will be scraped.
                      </p>
                    </div>
                  )}

                  {/* Max Pages to Scrape (Sitemap & Website) */}
                  {(addMethod === 'sitemap' || addMethod === 'website') && (
                    <div className="sm:col-span-2">
                      <div className="flex justify-between">
                        <label
                          htmlFor="maxPagesToScrape"
                          className="block text-sm font-medium leading-6 text-gray-900 after:text-red-500 after:content-['*'] after:ml-0.5"
                        >
                          Max Pages to Scrape
                        </label>
                      </div>
                      <div className="mt-2">
                        <div className="relative">
                          <div className="pointer-events-none absolute flex items-center inset-y-0 left-0 pl-3"></div>
                          <input
                            className="disabled:cursor-not-allowed disabled:opacity-50 block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:outline-none sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                            name="maxPagesToScrape"
                            id="maxPagesToScrape"
                            aria-label="Max Pages to Scrape"
                            required
                            type="number"
                            min={1}
                            max={remainingPages}
                            placeholder="100"
                            value={maxPagesToScrapeInput}
                            onChange={(e) => setMaxPagesToScrapeInput(e.target.value)}
                          />
                          <div className="absolute flex items-center inset-y-0 right-0 pr-3"></div>
                        </div>
                      </div>
                      <p className="text-sm leading-6 text-gray-600 mt-2">
                        {addMethod === 'sitemap'
                          ? `The maximum number of pages to scrape from the sitemap. You have ${remainingPagesFormatted} pages left. Every 2,500 characters of text is one page, so one long document can use many pages.`
                          : `The maximum number of pages to scrape from the website. You have ${remainingPagesFormatted} pages left. Every 2,500 characters of text is one page, so one long document can use many pages.`}
                      </p>
                    </div>
                  )}

                  {/* Auto Sync Frequency */}
                  <div className="sm:col-span-2">
                    <div className="flex justify-between">
                      <label
                        htmlFor="syncFrequency"
                        className="text-sm font-semibold text-gray-700"
                      >
                        Auto Sync Frequency
                      </label>
                    </div>
                    <div className="mt-2 relative">
                      <div className="pointer-events-none absolute flex items-center inset-y-0 left-0 pl-3"></div>
                      <select
                        className="block w-full bg-white shadow-sm ring-1 ring-inset rounded-xl border-0 px-3 py-2 focus:ring-2 focus:ring-inset focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6 text-gray-900 ring-gray-300 focus:ring-blue-600"
                        name="syncFrequency"
                        id="syncFrequency"
                        aria-label="Auto Sync Frequency"
                        value={syncFrequencyInput}
                        onChange={(e) => setSyncFrequencyInput(e.target.value)}
                      >
                        <option disabled value="">
                          Select Auto Sync Frequency
                        </option>
                        <option value="NEVER">Never (Manual only)</option>
                        <option disabled value="DAILY">
                          Daily (Enterprise)
                        </option>
                        <option value="WEEKLY">Weekly (Scale)</option>
                        <option value="MONTHLY">Monthly (Growth)</option>
                      </select>
                    </div>
                    <p className="text-sm leading-6 text-gray-600 mt-2">
                      {addMethod === 'sitemap'
                        ? 'Automatically re-sync this sitemap to keep content up to date'
                        : addMethod === 'website'
                          ? 'Automatically re-crawl this website to keep content up to date'
                          : 'Automatically re-sync these URLs to keep content up to date'}
                    </p>
                  </div>

                  {/* Auto Scan Frequency (Sitemap only) */}
                  {addMethod === 'sitemap' && (
                    <div className="sm:col-span-2">
                      <div className="flex justify-between">
                        <label
                          htmlFor="scanFrequency"
                          className="text-sm font-semibold text-gray-700"
                        >
                          Auto Scan Frequency
                        </label>
                      </div>
                      <div className="mt-2 relative">
                        <div className="pointer-events-none absolute flex items-center inset-y-0 left-0 pl-3"></div>
                        <select
                          className="block w-full bg-white shadow-sm ring-1 ring-inset rounded-xl border-0 px-3 py-2 focus:ring-2 focus:ring-inset focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6 text-gray-900 ring-gray-300 focus:ring-blue-600"
                          name="scanFrequency"
                          id="scanFrequency"
                          aria-label="Auto Scan Frequency"
                          value={scanFrequencyInput}
                          onChange={(e) => setScanFrequencyInput(e.target.value)}
                        >
                          <option disabled value="">
                            Select Auto Scan Frequency
                          </option>
                          <option value="NEVER">Never (Manual only)</option>
                          <option value="DAILY">Daily (Scale)</option>
                          <option value="WEEKLY">Weekly (Scale)</option>
                          <option value="MONTHLY">Monthly (Scale)</option>
                        </select>
                      </div>
                      <p className="text-sm leading-6 text-gray-600 mt-2">
                        Automatically scan sitemap to detect new URLs to add or removed URLs to delete
                      </p>
                    </div>
                  )}

                  {/* URL paths to include & exclude (Sitemap & Website) */}
                  {(addMethod === 'sitemap' || addMethod === 'website') && (
                    <>
                      <div className="sm:col-span-2">
                        <div className="flex justify-between">
                          <label
                            htmlFor="includePaths"
                            className="block text-sm font-medium leading-6 text-gray-900"
                          >
                            URL paths to include
                          </label>
                        </div>
                        <div className="mt-2">
                          <textarea
                            className="block w-full resize-y text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                            name="includePaths"
                            id="includePaths"
                            aria-label="URL paths to include"
                            rows={3}
                            placeholder={'/blog\n/docs'}
                            value={includePathsInput}
                            onChange={(e) => setIncludePathsInput(e.target.value)}
                          />
                        </div>
                        <p className="text-sm leading-6 text-gray-600 mt-3">
                          Only pages matching these path patterns will be scraped. For example, &quot;/blog&quot; - will only include webpages which have &quot;/blog&quot; in the URL path.
                        </p>
                      </div>

                      <div className="sm:col-span-2">
                        <div className="flex justify-between">
                          <label
                            htmlFor="excludePaths"
                            className="block text-sm font-medium leading-6 text-gray-900"
                          >
                            URL paths to exclude
                          </label>
                        </div>
                        <div className="mt-2">
                          <textarea
                            className="block w-full resize-y text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                            name="excludePaths"
                            id="excludePaths"
                            aria-label="URL paths to exclude"
                            rows={3}
                            placeholder={'/blog/drafts\n/docs/internal'}
                            value={excludePathsInput}
                            onChange={(e) => setExcludePathsInput(e.target.value)}
                          />
                        </div>
                        <p className="text-sm leading-6 text-gray-600 mt-3">
                          Pages matching these path patterns will be excluded. For example, &quot;/blog/drafts&quot; - will exclude webpages which have &quot;/blog/drafts&quot; in the URL path.
                        </p>
                      </div>
                    </>
                  )}

                  {/* Allowed Domains (Website only) */}
                  {addMethod === 'website' && (
                    <div className="sm:col-span-2">
                      <div className="flex justify-between">
                        <label
                          htmlFor="allowedDomains"
                          className="block text-sm font-medium leading-6 text-gray-900"
                        >
                          Allowed Domains
                        </label>
                      </div>
                      <div className="mt-2">
                        <textarea
                          className="block w-full resize-y text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                          name="allowedDomains"
                          id="allowedDomains"
                          aria-label="Allowed Domains"
                          rows={3}
                          placeholder={'blog.example.com\nexample-cdn.net'}
                          value={allowedDomainsInput}
                          onChange={(e) => setAllowedDomainsInput(e.target.value)}
                        />
                      </div>
                      <p className="text-sm leading-6 text-gray-600 mt-3">
                        Links from these domains will be added to the crawl list but will not be scraped further. Only links matching the main website domain will be recursively scraped. Useful for including subdomains or related external domains.
                      </p>
                    </div>
                  )}

                  {/* Extract main content only */}
                  <div className="flex items-start justify-between gap-6">
                    <label htmlFor="onlyMainContent" className="min-w-0 flex-1 cursor-pointer">
                      <p className="text-base font-medium text-gray-900">
                        Extract main content only
                      </p>
                      <p className="text-sm font-normal text-gray-600 mt-1">
                        When enabled, only the main content of the page is extracted, excluding headers, footers, sidebars, and navigation elements.
                      </p>
                    </label>
                    <div className="relative">
                      <input
                        id="onlyMainContent"
                        type="checkbox"
                        name="onlyMainContent"
                        className="peer sr-only opacity-0 disabled:cursor-not-allowed disabled:opacity-50"
                        aria-label="Extract main content only"
                        checked={onlyMainContentInput}
                        onChange={(e) => setOnlyMainContentInput(e.target.checked)}
                      />
                      <label
                        htmlFor="onlyMainContent"
                        className="relative flex h-5 w-9 cursor-pointer items-center bg-gray-400 outline-gray-400 transition-colors rounded-full px-0.5 before:h-4 before:w-4 before:bg-white before:shadow before:transition-transform before:duration-300 before:rounded-full peer-checked:bg-green-500 peer-checked:before:translate-x-full peer-focus-visible:outline peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gray-400 peer-checked:peer-focus-visible:outline-green-500"
                      >
                        <span className="sr-only">Extract main content only</span>
                      </label>
                    </div>
                  </div>

                  {/* Skip pages that are already trained */}
                  <div className="flex items-start justify-between gap-6">
                    <label htmlFor="skipExisting" className="min-w-0 flex-1 cursor-pointer">
                      <p className="text-base font-medium text-gray-900">
                        Skip pages that are already trained
                      </p>
                      <p className="text-sm font-normal text-gray-600 mt-1">
                        When enabled, pages that already exist in this chatbot&apos;s knowledge are left untouched instead of being scraped and trained again.
                      </p>
                    </label>
                    <div className="relative">
                      <input
                        id="skipExisting"
                        type="checkbox"
                        name="skipExisting"
                        className="peer sr-only opacity-0 disabled:cursor-not-allowed disabled:opacity-50"
                        aria-label="Skip pages that are already trained"
                        checked={skipExistingInput}
                        onChange={(e) => setSkipExistingInput(e.target.checked)}
                      />
                      <label
                        htmlFor="skipExisting"
                        className="relative flex h-5 w-9 cursor-pointer items-center bg-gray-400 outline-gray-400 transition-colors rounded-full px-0.5 before:h-4 before:w-4 before:bg-white before:shadow before:transition-transform before:duration-300 before:rounded-full peer-checked:bg-green-500 peer-checked:before:translate-x-full peer-focus-visible:outline peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gray-400 peer-checked:peer-focus-visible:outline-green-500"
                      >
                        <span className="sr-only">Skip pages that are already trained</span>
                      </label>
                    </div>
                  </div>

                  {/* HTML/CSS selectors to include */}
                  <div className="sm:col-span-2">
                    <div className="flex justify-between">
                      <label
                        htmlFor="includeSelectors"
                        className="block text-sm font-medium leading-6 text-gray-900"
                      >
                        HTML/CSS selectors to include
                      </label>
                    </div>
                    <div className="mt-2">
                      <textarea
                        className="block w-full resize-y text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                        name="includeSelectors"
                        id="includeSelectors"
                        aria-label="HTML/CSS selectors to include"
                        rows={3}
                        placeholder={'main\n.content\n#article'}
                        value={includeSelectorsInput}
                        onChange={(e) => setIncludeSelectorsInput(e.target.value)}
                      />
                    </div>
                    <p className="text-sm leading-6 text-gray-600 mt-3">
                      Include content only from matching these CSS selectors.<br />
                      <strong>For example :-</strong><br />
                      &quot;main&quot; to include content only from the &quot;main&quot; HTML tag, <br />
                      &quot;.content&quot; to include content only from elements with the &quot;content&quot; class, <br />
                      &quot;#article&quot; to include content only from elements with the &quot;article&quot; id.
                    </p>
                  </div>

                  {/* HTML/CSS selectors to exclude */}
                  <div className="sm:col-span-2">
                    <div className="flex justify-between">
                      <label
                        htmlFor="excludeSelectors"
                        className="block text-sm font-medium leading-6 text-gray-900"
                      >
                        HTML/CSS selectors to exclude
                      </label>
                    </div>
                    <div className="mt-2">
                      <textarea
                        className="block w-full resize-y text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                        name="excludeSelectors"
                        id="excludeSelectors"
                        aria-label="HTML/CSS selectors to exclude"
                        rows={3}
                        placeholder={'footer\n.sidebar\n#comments'}
                        value={excludeSelectorsInput}
                        onChange={(e) => setExcludeSelectorsInput(e.target.value)}
                      />
                    </div>
                    <p className="text-sm leading-6 text-gray-600 mt-3">
                      Exclude content matching these CSS selectors.<br />
                      <strong>For example :-</strong><br />
                      &quot;footer&quot; to exclude content from the &quot;footer&quot; HTML tag, <br />
                      &quot;.sidebar&quot; to exclude content from elements with the &quot;sidebar&quot; class, <br />
                      &quot;#comments&quot; to exclude content from elements with the &quot;comments&quot; id.
                    </p>
                  </div>

                  {/* Custom Headers (Optional) */}
                  <div className="sm:col-span-2">
                    <div className="flex justify-between">
                      <label
                        htmlFor="customHeaders"
                        className="block text-sm font-medium leading-6 text-gray-900"
                      >
                        Custom Headers (Optional)
                      </label>
                    </div>
                    <div className="mt-2">
                      <textarea
                        className="block w-full resize-y text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                        name="customHeaders"
                        id="customHeaders"
                        aria-label="Custom Headers (Optional)"
                        rows={3}
                        placeholder={'Authorization: Bearer your-token-here\nUser-Agent: YourBot/1.0\nCookie: session=abc123'}
                        value={customHeadersInput}
                        onChange={(e) => setCustomHeadersInput(e.target.value)}
                      />
                    </div>
                    <p className="text-sm leading-6 text-gray-600 mt-3">
                      Add custom HTTP headers for accessing protected content.<br />
                      <strong>Format:</strong> One header per line as &quot;HeaderName: HeaderValue&quot;<br />
                      Useful for authentication, custom user agents, or other request customization.
                    </p>
                  </div>

                  {addError && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                      {addError}
                    </div>
                  )}
                </div>
              )}

              {/* Form Footer */}
              <div className="flex items-center justify-between gap-6 bg-gray-50 px-6 py-5">
                <div></div>
                <div className="flex items-center justify-end gap-3">
                  <button
                    type="submit"
                    disabled={submittingAdd}
                    className="relative inline-flex items-center justify-center gap-2 bg-blue-500 text-base font-medium text-white shadow-sm transition-all duration-200 rounded-lg px-3 py-2 hover:bg-blue-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
                  >
                    {submittingAdd && <Loader2 className="h-4 w-4 animate-spin" />}
                    {submittingAdd ? 'Adding...' : 'Add Links'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      )}

      {/* See Content Modal */}
      {viewContentItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-gray-950/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative overflow-hidden bg-white shadow-xl transition-all rounded-2xl text-left sm:w-full sm:max-w-2xl sm:my-8">
            <div className="flex items-start justify-between border-b border-gray-200 px-6 py-5">
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-semibold text-gray-950 sm:text-lg">
                  Content Preview
                </h3>
                <p className="mt-1 break-all text-xs text-gray-500 font-mono">
                  {viewContentItem.sourceUrl || viewContentItem.sourceName}
                </p>
                <div className="mt-2 flex items-center gap-2 text-xs text-gray-600">
                  <span className="font-medium bg-gray-100 px-2 py-0.5 rounded text-gray-700">
                    {classifySourceCategory(viewContentItem)}
                  </span>
                  <span>•</span>
                  <span>{formatByteSize(viewContentItem.fileSizeBytes, viewContentItem.content)}</span>
                  <span>•</span>
                  <span>{calculatePageCount(viewContentItem.content, viewContentItem.pageCount)} pages</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewContentItem(null)}
                className="text-gray-500 hover:text-gray-800 p-1.5 rounded-lg hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-6 bg-gray-50">
              <div className="rounded-xl border border-gray-200 bg-white p-4 font-mono text-xs leading-relaxed text-gray-800 whitespace-pre-wrap">
                {viewContentItem.content || 'No extracted content available for this source.'}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-gray-200 bg-white px-6 py-4">
              <button
                type="button"
                onClick={() => {
                  if (viewContentItem.content) {
                    navigator.clipboard.writeText(viewContentItem.content);
                    pushToast({
                      title: 'Copied to clipboard',
                      description: 'Source content copied successfully.',
                      variant: 'success',
                    });
                  }
                }}
                className="rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                Copy Content
              </button>
              <button
                type="button"
                onClick={() => setViewContentItem(null)}
                className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-gray-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Update Config Modal */}
      {editConfigItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-gray-950/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative overflow-hidden bg-white shadow-xl transition-all rounded-2xl text-left sm:w-full sm:max-w-xl sm:my-8">
            <div className="flex items-start justify-between border-b border-gray-200 px-6 py-5">
              <div>
                <h3 className="text-base font-semibold text-gray-950 sm:text-lg">
                  Update Link Configuration
                </h3>
                <p className="mt-1 text-xs text-gray-500">
                  Modify the indexing name, target URL, and auto sync frequency.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditConfigItem(null)}
                className="text-gray-500 hover:text-gray-800 p-1.5 rounded-lg hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <div>
                <label className="block text-sm font-medium text-gray-900">
                  Source Title / Name
                </label>
                <input
                  type="text"
                  value={editConfigName}
                  onChange={(e) => setEditConfigName(e.target.value)}
                  className="mt-1.5 block w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900">
                  Target URL
                </label>
                <input
                  type="text"
                  value={editConfigUrl}
                  onChange={(e) => setEditConfigUrl(e.target.value)}
                  className="mt-1.5 block w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900">
                  Auto Sync Frequency
                </label>
                <select
                  value={editConfigFreq}
                  onChange={(e) => setEditConfigFreq(e.target.value)}
                  className="mt-1.5 block w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="NEVER">Never (Manual only)</option>
                  <option disabled value="DAILY">Daily (Enterprise)</option>
                  <option value="WEEKLY">Weekly (Scale)</option>
                  <option value="MONTHLY">Monthly (Growth)</option>
                </select>
                <p className="mt-1.5 text-xs text-gray-600">
                  Automatically re-sync content to capture new pages or updates.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-gray-200 bg-gray-50 px-6 py-4">
              <button
                type="button"
                onClick={() => setEditConfigItem(null)}
                className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!editConfigItem) return;
                  try {
                    await updateKnowledgeSource(editConfigItem.id, {
                      sourceName: editConfigName.trim() || editConfigItem.sourceName,
                      sourceUrl: editConfigUrl.trim() || editConfigItem.sourceUrl,
                      syncFrequency: editConfigFreq,
                    });
                    pushToast({
                      title: 'Configuration updated',
                      description: 'Updated link configuration successfully.',
                      variant: 'success',
                    });
                    setEditConfigItem(null);
                  } catch (err) {
                    pushToast({
                      title: 'Update failed',
                      description: err instanceof Error ? err.message : 'Could not save configuration.',
                      variant: 'error',
                    });
                  }
                }}
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteDialog)}
        title={deleteDialog?.title || ''}
        description={deleteDialog?.description || ''}
        confirmLabel={deleting ? 'Deleting...' : 'Delete'}
        destructive
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) setDeleteDialog(null);
        }}
      />
    </div>
  );
}
