'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ExternalLink,
  FileCode2,
  GitBranch,
  Globe,
  Link2,
  Play,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  AutoSyncFrequency,
  AutoSyncJob,
  AutoSyncSourceType,
  KnowledgeSource,
  VoiceAgent,
} from '@/lib/types';

interface ChatbotAutoSyncViewProps {
  agent: VoiceAgent;
}

type FilterTab = 'all' | 'urls' | 'sitemap' | 'website' | 'youtube' | 'github';

const FILTER_TABS: { id: FilterTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'urls', label: 'URLs' },
  { id: 'sitemap', label: 'Sitemap' },
  { id: 'website', label: 'Website' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'github', label: 'GitHub' },
];

const SCHEDULE_GROUPS: {
  frequency: AutoSyncFrequency;
  title: string;
  subtitle: string;
}[] = [
  {
    frequency: 'daily',
    title: 'Daily',
    subtitle: 'Synced automatically every day, so answers stay current.',
  },
  {
    frequency: 'weekly',
    title: 'Weekly',
    subtitle: 'Synced automatically every week, so answers stay current.',
  },
  {
    frequency: 'monthly',
    title: 'Monthly',
    subtitle: 'Synced automatically every month, so answers stay current.',
  },
  {
    frequency: 'never',
    title: 'Not on a schedule',
    subtitle:
      'Choose how often to resync each one. Each resync reads every page of the source again.',
  },
];

function normalizeUrlKey(url: string): string {
  return url.trim().replace(/\/+$/, '').toLowerCase();
}

function getOriginSafe(url: string): string | null {
  try {
    return new URL(url).origin.toLowerCase();
  } catch {
    return null;
  }
}

function normalizeFrequency(raw?: string): AutoSyncFrequency {
  const val = (raw || '').trim().toLowerCase();
  if (val === 'daily') return 'daily';
  if (val === 'weekly') return 'weekly';
  if (val === 'monthly') return 'monthly';
  return 'never';
}

function toUpperSyncFrequency(freq: AutoSyncFrequency): string {
  if (freq === 'daily') return 'DAILY';
  if (freq === 'weekly') return 'WEEKLY';
  if (freq === 'monthly') return 'MONTHLY';
  return 'NEVER';
}

function computeNextSyncIso(
  frequency: AutoSyncFrequency,
  fromIso: string
): string | undefined {
  if (frequency === 'never') return undefined;
  const base = new Date(fromIso).getTime();
  if (Number.isNaN(base)) return undefined;
  const offset =
    frequency === 'daily'
      ? 86400000
      : frequency === 'weekly'
        ? 604800000
        : 2592000000;
  return new Date(base + offset).toISOString();
}

function normalizeSourceCategory(
  sourceType?: AutoSyncSourceType,
  url?: string,
  name?: string
): Exclude<FilterTab, 'all'> {
  const lowerUrl = (url || '').toLowerCase();
  const lowerName = (name || '').toLowerCase();
  if (
    sourceType === 'github' ||
    lowerName.startsWith('github:') ||
    lowerUrl.includes('github.com') ||
    lowerUrl.includes('raw.githubusercontent.com')
  ) {
    return 'github';
  }
  if (
    sourceType === 'youtube' ||
    lowerUrl.includes('youtube.com') ||
    lowerUrl.includes('youtu.be') ||
    lowerName.startsWith('youtube')
  ) {
    return 'youtube';
  }
  if (
    sourceType === 'sitemap' ||
    lowerUrl.endsWith('.xml') ||
    lowerUrl.includes('sitemap')
  ) {
    return 'sitemap';
  }
  if (sourceType === 'urls') {
    return 'urls';
  }
  return 'website';
}

function categoryDisplayLabel(category: Exclude<FilterTab, 'all'>): string {
  switch (category) {
    case 'urls':
      return 'URLs';
    case 'sitemap':
      return 'Sitemap';
    case 'youtube':
      return 'YouTube';
    case 'github':
      return 'GitHub';
    case 'website':
    default:
      return 'Website';
  }
}

function frequencyDisplayLabel(freq?: AutoSyncFrequency): string {
  if (!freq || freq === 'never') return 'Manual';
  return freq.charAt(0).toUpperCase() + freq.slice(1);
}

function formatRelativeTime(iso: string | undefined, nowMs: number): string {
  if (!iso) return 'Never';
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return 'Recently';
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} minute${diffMin === 1 ? '' : 's'} ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hour${diffHr === 1 ? '' : 's'} ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay} day${diffDay === 1 ? '' : 's'} ago`;
  const diffMo = Math.floor(diffDay / 30);
  if (diffMo < 12) return `${diffMo} month${diffMo === 1 ? '' : 's'} ago`;
  const diffYr = Math.floor(diffDay / 365);
  return `${diffYr} year${diffYr === 1 ? '' : 's'} ago`;
}

function formatAbsoluteDateTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatFullTitleDate(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  });
}

function getEmptyStateMeta(filter: FilterTab, agentId: string) {
  switch (filter) {
    case 'urls':
      return {
        label: 'Add URLs',
        href: `/agents/${agentId}?tab=links`,
      };
    case 'sitemap':
      return {
        label: 'Add Sitemap',
        href: `/agents/${agentId}?tab=links`,
      };
    case 'website':
      return {
        label: 'Add Website',
        href: `/agents/${agentId}?tab=links`,
      };
    case 'youtube':
      return {
        label: 'Add YouTube Videos',
        href: `/agents/${agentId}?tab=links`,
      };
    case 'github':
      return {
        label: 'Add GitHub Files',
        href: `/agents/${agentId}?tab=files`,
      };
    case 'all':
    default:
      return {
        label: 'Add a website',
        href: `/agents/${agentId}?tab=links`,
      };
  }
}

function SourceTypeIcon({ category }: { category: Exclude<FilterTab, 'all'> }) {
  const iconClass =
    'w-5 h-5 text-gray-500 transition-all duration-150 group-hover:-rotate-6 group-hover:text-gray-900';

  if (category === 'website') {
    return (
      <svg
        aria-hidden="true"
        className={iconClass}
        xmlns="http://www.w3.org/2000/svg"
        fill="currentColor"
        viewBox="0 0 256 256"
      >
        <path
          d="M224,56V168a8,8,0,0,1-8,8H192V88a8,8,0,0,0-8-8H64V56a8,8,0,0,1,8-8H216A8,8,0,0,1,224,56Z"
          opacity="0.2"
        />
        <path d="M216,40H72A16,16,0,0,0,56,56V72H40A16,16,0,0,0,24,88V200a16,16,0,0,0,16,16H184a16,16,0,0,0,16-16V184h16a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40ZM40,88H184v16H40ZM184,200H40V120H184v80Zm32-32H200V88a16,16,0,0,0-16-16H72V56H216Z" />
      </svg>
    );
  }
  if (category === 'urls') {
    return <Link2 aria-hidden="true" className={iconClass} />;
  }
  if (category === 'sitemap') {
    return <FileCode2 aria-hidden="true" className={iconClass} />;
  }
  if (category === 'github') {
    return <GitBranch aria-hidden="true" className={iconClass} />;
  }
  if (category === 'youtube') {
    return (
      <svg
        aria-hidden="true"
        className={iconClass}
        xmlns="http://www.w3.org/2000/svg"
        fill="currentColor"
        viewBox="0 0 256 256"
      >
        <path
          d="M224,128s0,38.4-4.9,56.6a24,24,0,0,1-16.9,16.9C184,206.4,128,206.4,128,206.4s-56,0-74.2-4.9a24,24,0,0,1-16.9-16.9C32,166.4,32,128,32,128s0-38.4,4.9-56.6A24,24,0,0,1,53.8,54.5C72,49.6,128,49.6,128,49.6s56,0,74.2,4.9a24,24,0,0,1,16.9,16.9C224,89.6,224,128,224,128Z"
          opacity="0.2"
        />
        <path d="M164.44,121.34l-48-32A8,8,0,0,0,104,96v64a8,8,0,0,0,12.44,6.66l48-32a8,8,0,0,0,0-13.32ZM120,145.05V111l25.58,17ZM234.33,69.52a24,24,0,0,0-14.49-16.4C185.56,39.88,131,40,128,40s-57.56-.12-91.84,13.12a24,24,0,0,0-14.49,16.4C19.08,79.5,16,97.74,16,128s3.08,48.5,5.67,58.48a24,24,0,0,0,14.49,16.41C69,215.56,120.4,216,127.34,216h1.32c6.94,0,58.37-.44,91.18-13.11a24,24,0,0,0,14.49-16.41c2.59-10,5.67-28.22,5.67-58.48S236.92,79.5,234.33,69.52Zm-15.49,113a8,8,0,0,1-4.77,5.49c-31.65,12.22-85.48,12-86.1,12s-54.45.22-86.1-12a8,8,0,0,1-4.77-5.49C34.8,173.39,32,156.57,32,128s2.8-45.39,5.16-54.47A8,8,0,0,1,41.93,68c30.52-11.79,81.66-12,85.85-12h.27c.54,0,54.51.18,86,12a8,8,0,0,1,4.77,5.49C221.2,82.61,224,99.43,224,128S221.2,173.39,218.84,182.47Z" />
      </svg>
    );
  }
  return <Globe aria-hidden="true" className={iconClass} />;
}

type HydratedAutoSyncJob = AutoSyncJob & {
  category: Exclude<FilterTab, 'all'>;
  isDerived?: boolean;
};

export function ChatbotAutoSyncView({ agent }: ChatbotAutoSyncViewProps) {
  const {
    activeWorkspace,
    knowledgeSources,
    updateAgent,
    updateKnowledgeSource,
    pushToast,
  } = useApp();

  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [deleteTargetJob, setDeleteTargetJob] = useState<HydratedAutoSyncJob | null>(null);
  const [localRunningIds, setLocalRunningIds] = useState<string[]>([]);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const abortControllersRef = useRef<Map<string, AbortController>>(new Map());
  const persistedJobsRef = useRef<AutoSyncJob[]>(agent.widgetConfig?.autoSyncJobs || []);
  const dismissedUrlsRef = useRef<string[]>(agent.widgetConfig?.dismissedAutoSyncUrls || []);

  useEffect(() => {
    persistedJobsRef.current = agent.widgetConfig?.autoSyncJobs || [];
  }, [agent.widgetConfig?.autoSyncJobs]);

  useEffect(() => {
    dismissedUrlsRef.current = agent.widgetConfig?.dismissedAutoSyncUrls || [];
  }, [agent.widgetConfig?.dismissedAutoSyncUrls]);

  // Refresh relative timestamps ("6 minutes ago") every 30s
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const agentSources = useMemo(
    () => knowledgeSources.filter((src) => src.agentId === agent.id),
    [knowledgeSources, agent.id]
  );

  const jobs: HydratedAutoSyncJob[] = useMemo(() => {
    const persisted = agent.widgetConfig?.autoSyncJobs || [];
    const dismissedSet = new Set(
      (agent.widgetConfig?.dismissedAutoSyncUrls || []).map(normalizeUrlKey)
    );
    const sourceById = new Map<string, KnowledgeSource>();
    const sourceByUrl = new Map<string, KnowledgeSource>();
    for (const src of agentSources) {
      sourceById.set(src.id, src);
      if (src.sourceUrl) {
        sourceByUrl.set(normalizeUrlKey(src.sourceUrl), src);
      }
    }

    const result: HydratedAutoSyncJob[] = [];
    const coveredUrlKeys = new Set<string>();
    const coveredWebsiteOrigins = new Set<string>();

    // 1. Persisted AutoSyncJob entries
    for (const job of persisted) {
      const urlKey = normalizeUrlKey(job.sourceUrl);
      const linkedSource =
        (job.sourceId ? sourceById.get(job.sourceId) : undefined) ||
        sourceByUrl.get(urlKey);
      const category = normalizeSourceCategory(
        job.sourceType,
        job.sourceUrl,
        job.sourceName || linkedSource?.sourceName
      );
      const isActivelyCrawling =
        localRunningIds.includes(job.id) ||
        job.status === 'syncing' ||
        linkedSource?.processingStatus === 'crawling' ||
        linkedSource?.processingStatus === 'processing' ||
        linkedSource?.processingStatus === 'queued';

      const effectiveStatus: AutoSyncJob['status'] = isActivelyCrawling
        ? 'syncing'
        : job.status === 'failed' || linkedSource?.processingStatus === 'failed'
          ? 'failed'
          : job.status === 'completed' || linkedSource?.processingStatus === 'ready'
            ? 'completed'
            : 'idle';

      coveredUrlKeys.add(urlKey);
      if (category === 'website' || category === 'sitemap') {
        const origin = getOriginSafe(job.sourceUrl);
        if (origin) coveredWebsiteOrigins.add(origin);
      }

      result.push({
        ...job,
        sourceId: job.sourceId || linkedSource?.id,
        sourceName: job.sourceName || linkedSource?.sourceName,
        status: effectiveStatus,
        createdAt: job.createdAt || linkedSource?.addedAt || agent.updatedAt,
        totalRuns: job.totalRuns ?? 1,
        pagesSynced: job.pagesSynced ?? linkedSource?.pageCount,
        category,
        isDerived: false,
      });
    }

    // 2. Auto-derive jobs from existing website/YouTube/sitemap/GitHub sources not yet tracked
    const candidateSources = agentSources.filter((src) => {
      const isWebsite = src.sourceType === 'website';
      const isGitHub =
        src.sourceName.toLowerCase().startsWith('github:') ||
        (src.sourceUrl || '').toLowerCase().includes('github.com');
      return isWebsite || isGitHub;
    });

    // Group un-tracked website sources without explicit syncFrequency by origin so
    // previously crawled multi-page websites don't flood the page with duplicate cards.
    const derivedOriginsSeen = new Set<string>();

    for (const src of candidateSources) {
      const rawUrl = src.sourceUrl || src.sourceName;
      if (!rawUrl) continue;
      const urlKey = normalizeUrlKey(rawUrl);
      if (coveredUrlKeys.has(urlKey) || dismissedSet.has(urlKey)) continue;

      const category = normalizeSourceCategory(undefined, src.sourceUrl, src.sourceName);
      const origin = src.sourceUrl ? getOriginSafe(src.sourceUrl) : null;
      const hasExplicitFreq =
        Boolean(src.syncFrequency) && src.syncFrequency?.toUpperCase() !== 'NEVER';

      if ((category === 'website' || category === 'sitemap') && origin && !hasExplicitFreq) {
        if (coveredWebsiteOrigins.has(origin) || derivedOriginsSeen.has(origin)) {
          continue;
        }
        derivedOriginsSeen.add(origin);
      }

      const freq = normalizeFrequency(src.syncFrequency);
      const isActivelyCrawling =
        localRunningIds.includes(src.id) ||
        src.processingStatus === 'crawling' ||
        src.processingStatus === 'processing' ||
        src.processingStatus === 'queued';
      const status: AutoSyncJob['status'] = isActivelyCrawling
        ? 'syncing'
        : src.processingStatus === 'failed'
          ? 'failed'
          : src.processingStatus === 'ready'
            ? 'completed'
            : 'idle';

      coveredUrlKeys.add(urlKey);

      result.push({
        id: src.id,
        sourceId: src.id,
        sourceName: src.sourceName,
        sourceUrl: rawUrl,
        sourceType: category,
        frequency: freq,
        createdAt: src.addedAt,
        startedAt: isActivelyCrawling ? src.updatedAt || src.addedAt : undefined,
        totalRuns: 1,
        lastSyncedAt: src.updatedAt || src.addedAt,
        nextSyncAt: computeNextSyncIso(freq, src.updatedAt || src.addedAt),
        status,
        pagesSynced: src.pageCount,
        enabled: freq !== 'never',
        category,
        isDerived: true,
      });
    }

    return result;
  }, [agent.id, agent.updatedAt, agent.widgetConfig?.autoSyncJobs, agent.widgetConfig?.dismissedAutoSyncUrls, agentSources, localRunningIds]);

  const filteredJobs = useMemo(() => {
    if (activeFilter === 'all') return jobs;
    return jobs.filter((job) => job.category === activeFilter);
  }, [jobs, activeFilter]);

  const stats = useMemo(() => {
    const total = filteredJobs.length;
    const active = filteredJobs.filter((j) => j.enabled && j.frequency !== 'never').length;
    const successful = filteredJobs.filter((j) => j.status === 'completed').length;
    const running = filteredJobs.filter((j) => j.status === 'syncing').length;
    return { total, active, successful, running };
  }, [filteredJobs]);

  const groupedJobs = useMemo(() => {
    const map: Record<AutoSyncFrequency, HydratedAutoSyncJob[]> = {
      daily: [],
      weekly: [],
      monthly: [],
      never: [],
    };
    for (const job of filteredJobs) {
      const bucket = job.enabled && job.frequency !== 'never' ? job.frequency : 'never';
      map[bucket].push(job);
    }
    return map;
  }, [filteredJobs]);

  const selectedJob = useMemo(
    () => (selectedJobId ? jobs.find((j) => j.id === selectedJobId) || null : null),
    [jobs, selectedJobId]
  );

  const persistJobs = async (
    nextJobs: AutoSyncJob[],
    dismissedUrls?: string[],
    successMsg?: string
  ) => {
    persistedJobsRef.current = nextJobs;
    if (dismissedUrls !== undefined) {
      dismissedUrlsRef.current = dismissedUrls;
    }
    try {
      await updateAgent(agent.id, {
        widgetConfig: {
          ...agent.widgetConfig,
          autoSyncJobs: nextJobs,
          ...(dismissedUrls !== undefined
            ? { dismissedAutoSyncUrls: dismissedUrls }
            : {}),
        },
      });
      if (successMsg) {
        pushToast({
          title: 'Auto Sync Updated',
          description: successMsg,
          variant: 'success',
        });
      }
    } catch {
      pushToast({
        title: 'Error',
        description: 'Failed to update auto sync settings',
        variant: 'error',
      });
    }
  };

  const toPersistedShape = (job: HydratedAutoSyncJob, overrides?: Partial<AutoSyncJob>): AutoSyncJob => ({
    id: job.id,
    sourceId: job.sourceId,
    sourceName: job.sourceName,
    sourceUrl: job.sourceUrl,
    sourceType: job.category,
    frequency: job.frequency,
    scanFrequency: job.scanFrequency,
    createdAt: job.createdAt,
    startedAt: job.startedAt,
    totalRuns: job.totalRuns ?? 1,
    lastSyncedAt: job.lastSyncedAt,
    nextSyncAt: job.nextSyncAt,
    status: job.status,
    pagesSynced: job.pagesSynced,
    enabled: job.enabled,
    ...overrides,
  });

  const upsertSingleJob = async (
    job: HydratedAutoSyncJob,
    overrides: Partial<AutoSyncJob>,
    successMsg?: string
  ) => {
    const next = [...persistedJobsRef.current];
    const urlKey = normalizeUrlKey(job.sourceUrl);
    const idx = next.findIndex(
      (item) => item.id === job.id || normalizeUrlKey(item.sourceUrl) === urlKey
    );
    const merged = toPersistedShape(job, overrides);
    if (idx >= 0) {
      next[idx] = merged;
    } else {
      next.unshift(merged);
    }
    await persistJobs(next, undefined, successMsg);
  };

  const handleChangeFrequency = async (
    job: HydratedAutoSyncJob,
    nextFreq: AutoSyncFrequency
  ) => {
    const nextEnabled = nextFreq !== 'never';
    const nextSyncAt = computeNextSyncIso(nextFreq, new Date().toISOString());
    await upsertSingleJob(
      job,
      {
        frequency: nextFreq,
        enabled: nextEnabled,
        nextSyncAt,
      },
      nextFreq === 'never'
        ? 'Removed from schedule (Manual only)'
        : `Sync schedule set to ${frequencyDisplayLabel(nextFreq)}`
    );
    if (job.sourceId && job.category !== 'github') {
      await updateKnowledgeSource(job.sourceId, {
        syncFrequency: toUpperSyncFrequency(nextFreq),
      }).catch(() => {});
    }
  };

  const handleChangeScanFrequency = async (
    job: HydratedAutoSyncJob,
    nextScanFreq: AutoSyncFrequency
  ) => {
    await upsertSingleJob(
      job,
      { scanFrequency: nextScanFreq },
      nextScanFreq === 'never'
        ? 'Sitemap auto-scan disabled'
        : `Scan schedule set to ${frequencyDisplayLabel(nextScanFreq)}`
    );
  };

  const handleStopSync = async (job: HydratedAutoSyncJob) => {
    const controller = abortControllersRef.current.get(job.id);
    if (controller) {
      controller.abort();
      abortControllersRef.current.delete(job.id);
    }
    setLocalRunningIds((prev) => prev.filter((id) => id !== job.id));

    await upsertSingleJob(
      job,
      {
        status: 'idle',
        startedAt: undefined,
      },
      'Sync stopped'
    );

    if (job.sourceId) {
      const linked = agentSources.find((s) => s.id === job.sourceId);
      if (
        linked &&
        (linked.processingStatus === 'crawling' ||
          linked.processingStatus === 'processing' ||
          linked.processingStatus === 'queued')
      ) {
        await updateKnowledgeSource(job.sourceId, {
          processingStatus: linked.content ? 'ready' : 'failed',
        }).catch(() => {});
      }
    }
  };

  const handleSyncNow = async (job: HydratedAutoSyncJob) => {
    if (job.status === 'syncing' || localRunningIds.includes(job.id)) return;
    if (!activeWorkspace || job.category === 'github') {
      pushToast({
        title: 'Sync not supported inline',
        description: 'Re-import GitHub files from the Files tab to refresh them.',
      });
      return;
    }

    const controller = new AbortController();
    abortControllersRef.current.set(job.id, controller);
    setLocalRunningIds((prev) => (prev.includes(job.id) ? prev : [...prev, job.id]));
    const startedAtIso = new Date().toISOString();

    await upsertSingleJob(job, {
      status: 'syncing',
      startedAt: startedAtIso,
      totalRuns: (job.totalRuns || 0) + 1,
    });

    if (job.sourceId) {
      await updateKnowledgeSource(job.sourceId, {
        processingStatus: 'crawling',
      }).catch(() => {});
    }

    pushToast({
      title: 'Sync Started',
      description: `Crawling ${job.sourceUrl}...`,
    });

    try {
      const mode =
        job.category === 'sitemap'
          ? 'sitemap'
          : job.category === 'website'
            ? 'website'
            : 'single';
      const res = await fetch('/api/kb/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          workspaceId: activeWorkspace.id,
          sourceId: job.sourceId || job.id,
          action: 'crawl',
          sourceUrl: job.sourceUrl,
          mode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to sync source.');
      }

      const completedAtIso = new Date().toISOString();
      const pagesIndexed = Array.isArray(data.pages)
        ? data.pages.length
        : typeof data.pagesCrawled === 'number' && data.pagesCrawled > 0
          ? data.pagesCrawled
          : job.pagesSynced || 1;

      if (job.sourceId) {
        const firstPage =
          Array.isArray(data.pages) && data.pages.length > 0 ? data.pages[0] : null;
        const extracted = firstPage?.markdown || data.extractedText || '';
        await updateKnowledgeSource(job.sourceId, {
          sourceName: firstPage?.title || data.pageTitle || job.sourceName || job.sourceUrl,
          ...(extracted
            ? {
                content: extracted,
                fileSizeBytes: new Blob([extracted]).size,
              }
            : {}),
          processingStatus: 'ready',
        }).catch(() => {});
      }

      await upsertSingleJob(job, {
        status: 'completed',
        startedAt: undefined,
        lastSyncedAt: completedAtIso,
        nextSyncAt: computeNextSyncIso(job.frequency, completedAtIso),
        pagesSynced: pagesIndexed,
        totalRuns: (job.totalRuns || 0) + 1,
      });

      pushToast({
        title: 'Sync Completed',
        description: `Successfully synced ${job.sourceUrl}.`,
        variant: 'success',
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      if (job.sourceId) {
        await updateKnowledgeSource(job.sourceId, {
          processingStatus: 'failed',
        }).catch(() => {});
      }
      await upsertSingleJob(job, {
        status: 'failed',
        startedAt: undefined,
        lastSyncedAt: new Date().toISOString(),
        totalRuns: (job.totalRuns || 0) + 1,
      });
      pushToast({
        title: 'Sync Failed',
        description:
          err instanceof Error ? err.message : `Unable to sync ${job.sourceUrl}.`,
        variant: 'error',
      });
    } finally {
      abortControllersRef.current.delete(job.id);
      setLocalRunningIds((prev) => prev.filter((id) => id !== job.id));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetJob) return;
    const target = deleteTargetJob;
    const urlKey = normalizeUrlKey(target.sourceUrl);
    const nextJobs = persistedJobsRef.current.filter(
      (j) => j.id !== target.id && normalizeUrlKey(j.sourceUrl) !== urlKey
    );
    const nextDismissed = Array.from(
      new Set([...dismissedUrlsRef.current.map(normalizeUrlKey), urlKey])
    );
    await persistJobs(nextJobs, nextDismissed, 'Auto sync job removed');
    setDeleteTargetJob(null);
    if (selectedJobId === target.id) {
      setSelectedJobId(null);
    }
  };

  const emptyMeta = getEmptyStateMeta(activeFilter, agent.id);
  const hasAnyJobsAtAll = jobs.length > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-3">
            <h1 className="text-3xl font-bold text-gray-900">Auto Sync</h1>
          </div>
          <p className="text-base font-normal text-gray-600 mt-1">
            Resync your websites, sitemaps and GitHub files on a schedule, so answers stay current.
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between">
        <div className="inline-flex max-w-full overflow-x-auto bg-gray-100 rounded-lg border border-gray-200 p-1">
          {FILTER_TABS.map((tab) => {
            const isActive = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`text-sm font-medium transition-all duration-200 rounded-md px-4 py-2 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {filteredJobs.length === 0 ? (
        /* Empty / No Matching Sources State */
        <div className="border-dashed bg-white rounded-xl border-2 border-gray-300 py-16">
          <div className="max-w-sm mx-auto text-center px-4">
            <div className="flex h-16 w-16 items-center justify-center bg-gray-100 mx-auto rounded-full">
              <svg
                className="h-8 w-8 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mt-4">
              {hasAnyJobsAtAll ? 'No matching sources' : 'Nothing to resync yet'}
            </h3>
            <p className="text-sm text-gray-600 mt-2">
              {hasAnyJobsAtAll
                ? 'Try another filter to see more sources.'
                : 'Add a website, sitemap, links, YouTube videos, or GitHub files and they will appear here automatically.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
              <Link
                href={emptyMeta.href}
                className="inline-flex items-center gap-2 bg-blue-600 text-sm font-semibold text-white transition-colors rounded-lg px-4 py-2.5 hover:bg-blue-700"
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                {emptyMeta.label}
              </Link>
              {activeFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setActiveFilter('all')}
                  className="inline-flex cursor-pointer items-center gap-2 bg-white text-sm font-medium text-gray-700 transition-colors rounded-lg border border-gray-300 px-4 py-2.5 hover:bg-gray-50"
                >
                  View All Jobs
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Stat Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center bg-gray-100 rounded-lg">
                  <svg
                    className="h-6 w-6 text-gray-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                    />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Jobs</p>
                  <p className="text-2xl font-semibold text-gray-900 mt-1">{stats.total}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center bg-blue-100 rounded-lg">
                  <svg
                    className="h-6 w-6 text-blue-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M13 10V3L4 14h7v7l9-11h-7z"
                    />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Active</p>
                  <p className="text-2xl font-semibold text-gray-900 mt-1">{stats.active}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center bg-green-100 rounded-lg">
                  <svg
                    className="h-6 w-6 text-green-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Successful</p>
                  <p className="text-2xl font-semibold text-gray-900 mt-1">{stats.successful}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center bg-amber-100 rounded-lg">
                  <svg
                    className={`h-6 w-6 text-amber-600 ${stats.running > 0 ? 'animate-spin' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Running</p>
                  <p className="text-2xl font-semibold text-gray-900 mt-1">{stats.running}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Grouped Job Sections */}
          <div className="space-y-10 pt-2">
            {SCHEDULE_GROUPS.map((group) => {
              const items = groupedJobs[group.frequency];
              if (items.length === 0) return null;
              const isUnscheduled = group.frequency === 'never';

              return (
                <div key={group.frequency}>
                  <div className="flex items-center gap-3 mb-5">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                        isUnscheduled ? 'bg-gray-100' : 'bg-blue-100'
                      }`}
                    >
                      {isUnscheduled ? (
                        <svg
                          className="h-4 w-4 text-gray-600"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                      ) : (
                        <svg
                          className="h-4 w-4 text-blue-600"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                      )}
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-gray-900">
                        {group.title} ({items.length})
                      </h2>
                      <p className="text-sm text-gray-600">{group.subtitle}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map((job) => {
                      const isRunning = job.status === 'syncing';
                      const dotColor =
                        job.status === 'syncing'
                          ? 'bg-blue-500'
                          : job.status === 'completed'
                            ? 'bg-green-500'
                            : job.status === 'failed'
                              ? 'bg-red-500'
                              : 'bg-gray-400';

                      const createdLabel = formatRelativeTime(job.createdAt, nowMs);
                      const lastRunIso = isRunning ? job.startedAt || job.createdAt : job.lastSyncedAt;
                      const lastRunTooltipTitle = isRunning ? 'Started at' : 'Last synced at';
                      const showScanSchedule = job.category === 'sitemap';

                      return (
                        <div
                          key={job.id}
                          className="group relative bg-white transition-all duration-200 rounded-xl border border-gray-200 p-6 hover:-translate-y-0.5 hover:shadow-xl hover:border-gray-300"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedJobId(job.id)}
                            aria-label={`View job details for ${job.sourceUrl}`}
                            className="absolute inset-0 rounded-xl cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                          >
                            <span className="sr-only">View job details</span>
                          </button>

                          {/* Card Header */}
                          <div className="flex items-start gap-3 mb-6">
                            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg">
                              <SourceTypeIcon category={job.category} />
                              <span
                                className={`absolute h-3 w-3 ring-2 ring-white -right-0.5 -top-0.5 rounded-full ${dotColor}`}
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <h3 className="truncate text-base font-semibold text-gray-900">
                                {categoryDisplayLabel(job.category)}
                              </h3>
                              <p
                                className="truncate text-sm text-gray-600 mt-0.5"
                                title={job.sourceUrl}
                              >
                                {job.sourceUrl}
                              </p>
                            </div>
                          </div>

                          {/* Card Stats Grid */}
                          <div className="grid grid-cols-2 gap-3 mb-6">
                            <div className="bg-gray-50 rounded-lg p-4">
                              <p className="text-xs font-medium text-gray-600">Sync Frequency</p>
                              <p className="text-sm font-semibold capitalize text-gray-900 mt-1">
                                {frequencyDisplayLabel(job.enabled ? job.frequency : 'never')}
                              </p>
                            </div>

                            <div className="bg-gray-50 rounded-lg p-4">
                              <p className="text-xs font-medium text-gray-600">Scan Frequency</p>
                              <p className="text-sm font-semibold capitalize text-gray-900 mt-1">
                                {job.category === 'sitemap' &&
                                job.scanFrequency &&
                                job.scanFrequency !== 'never'
                                  ? frequencyDisplayLabel(job.scanFrequency)
                                  : '-'}
                              </p>
                            </div>

                            <div className="bg-gray-50 rounded-lg p-4">
                              <p className="text-xs font-medium text-gray-600">Created</p>
                              <div className="mt-1">
                                <div className="group/created relative z-10 inline-block">
                                  <p className="cursor-help border-dotted text-sm font-semibold text-gray-900 border-b border-gray-400">
                                    <time
                                      dateTime={job.createdAt}
                                      title={formatFullTitleDate(job.createdAt)}
                                    >
                                      {createdLabel}
                                    </time>
                                  </p>
                                  <div className="invisible pointer-events-none absolute z-20 w-max max-w-xs bottom-full left-0 mb-2 group-hover/created:visible">
                                    <div className="bg-gray-900 text-xs text-white shadow-lg rounded-lg px-3 py-2">
                                      <p className="text-gray-300 mb-1">Created at</p>
                                      <p className="font-medium">
                                        {formatAbsoluteDateTime(job.createdAt)}
                                      </p>
                                      <div className="absolute left-4 top-full -mt-1">
                                        <div className="border-4 border-transparent border-t-gray-900" />
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="bg-gray-50 rounded-lg p-4">
                              <p className="text-xs font-medium text-gray-600">Total Runs</p>
                              <p className="text-lg font-semibold text-gray-900 mt-1">
                                {job.totalRuns ?? 1}
                              </p>
                            </div>

                            <div className="bg-gray-50 rounded-lg p-4">
                              <p className="text-xs font-medium text-gray-600">Last Run</p>
                              <div className="mt-1">
                                <div className="flex flex-wrap items-center gap-3">
                                  <div className="group/lastrun relative z-10 inline-block">
                                    <p className="cursor-help border-dotted text-sm font-semibold text-gray-900 border-b border-gray-400">
                                      {isRunning
                                        ? 'Currently Running'
                                        : job.status === 'failed'
                                          ? 'Failed'
                                          : lastRunIso
                                            ? formatRelativeTime(lastRunIso, nowMs)
                                            : 'Never'}
                                    </p>
                                    <div className="invisible pointer-events-none absolute z-20 w-max max-w-xs bottom-full left-0 mb-2 group-hover/lastrun:visible">
                                      <div className="bg-gray-900 text-xs text-white shadow-lg rounded-lg px-3 py-2">
                                        <p className="text-gray-300 mb-1">{lastRunTooltipTitle}</p>
                                        <p className="font-medium">
                                          {formatAbsoluteDateTime(lastRunIso)}
                                        </p>
                                        <div className="absolute left-4 top-full -mt-1">
                                          <div className="border-4 border-transparent border-t-gray-900" />
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  {isRunning && (
                                    <button
                                      type="button"
                                      onClick={() => void handleStopSync(job)}
                                      className="relative z-10 inline-flex cursor-pointer items-center bg-white text-xs font-medium text-red-700 rounded-md border border-red-200 px-2.5 py-1 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                      Stop sync
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Schedule Select Controls */}
                          <div
                            className={`relative z-10 grid gap-4 ${
                              showScanSchedule ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
                            }`}
                          >
                            <div>
                              <span className="block text-xs font-medium text-gray-700 mb-1.5">
                                Sync Schedule
                              </span>
                              <div className="relative">
                                <select
                                  disabled={isRunning}
                                  value={job.enabled ? job.frequency.toUpperCase() : 'NEVER'}
                                  onChange={(e) =>
                                    void handleChangeFrequency(
                                      job,
                                      normalizeFrequency(e.target.value)
                                    )
                                  }
                                  aria-label={`Sync schedule for ${job.sourceUrl}`}
                                  style={{ appearance: 'none', backgroundImage: 'none' }}
                                  className="w-full cursor-pointer bg-white text-sm font-medium text-gray-900 shadow-sm transition-all duration-200 rounded-lg border border-gray-300 py-2 pl-3 pr-9 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500 disabled:border-gray-200"
                                >
                                  <option value="NEVER">Not on a schedule</option>
                                  <option value="DAILY">Daily</option>
                                  <option value="WEEKLY">Weekly</option>
                                  <option value="MONTHLY">Monthly</option>
                                </select>
                                <div className="pointer-events-none absolute flex items-center inset-y-0 right-0 pr-3">
                                  <svg
                                    className="h-4 w-4 text-gray-400"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                    aria-hidden="true"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M8 9l4 4 4-4"
                                    />
                                  </svg>
                                </div>
                              </div>
                            </div>

                            {showScanSchedule && (
                              <div>
                                <span className="block text-xs font-medium text-gray-700 mb-1.5">
                                  Scan Schedule
                                </span>
                                <div className="relative">
                                  <select
                                    disabled={isRunning}
                                    value={
                                      job.scanFrequency
                                        ? job.scanFrequency.toUpperCase()
                                        : 'NEVER'
                                    }
                                    onChange={(e) =>
                                      void handleChangeScanFrequency(
                                        job,
                                        normalizeFrequency(e.target.value)
                                      )
                                    }
                                    aria-label={`Scan schedule for ${job.sourceUrl}`}
                                    style={{ appearance: 'none', backgroundImage: 'none' }}
                                    className="w-full cursor-pointer bg-white text-sm font-medium text-gray-900 shadow-sm transition-all duration-200 rounded-lg border border-gray-300 py-2 pl-3 pr-9 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500 disabled:border-gray-200"
                                  >
                                    <option value="NEVER">Not on a schedule</option>
                                    <option value="DAILY">Daily</option>
                                    <option value="WEEKLY">Weekly</option>
                                    <option value="MONTHLY">Monthly</option>
                                  </select>
                                  <div className="pointer-events-none absolute flex items-center inset-y-0 right-0 pr-3">
                                    <svg
                                      className="h-4 w-4 text-gray-400"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                      aria-hidden="true"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M8 9l4 4 4-4"
                                      />
                                    </svg>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Job Details Modal */}
      {selectedJob && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="autosync-detail-title"
          onClick={() => setSelectedJobId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white shadow-xl overflow-hidden"
          >
            <div className="flex items-start justify-between gap-4 border-b border-gray-200 px-6 py-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-50 to-blue-100">
                  <SourceTypeIcon category={selectedJob.category} />
                </div>
                <div className="min-w-0">
                  <h2
                    id="autosync-detail-title"
                    className="text-lg font-semibold text-gray-900"
                  >
                    {categoryDisplayLabel(selectedJob.category)} Sync Job
                  </h2>
                  {/^https?:\/\//i.test(selectedJob.sourceUrl) ? (
                    <a
                      href={selectedJob.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-0.5 inline-flex max-w-full items-center gap-1 text-xs text-blue-600 hover:underline"
                    >
                      <span className="truncate">{selectedJob.sourceUrl}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  ) : (
                    <p className="mt-0.5 truncate text-xs text-gray-600">
                      {selectedJob.sourceUrl}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedJobId(null)}
                aria-label="Close job details"
                className="cursor-pointer rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-gray-50 p-3.5">
                  <p className="text-xs font-medium text-gray-600">Status</p>
                  <p className="mt-1 text-sm font-semibold capitalize text-gray-900">
                    {selectedJob.status === 'syncing' ? 'Currently Running' : selectedJob.status}
                  </p>
                </div>
                <div className="rounded-lg bg-gray-50 p-3.5">
                  <p className="text-xs font-medium text-gray-600">Total Runs</p>
                  <p className="mt-1 text-sm font-semibold text-gray-900">
                    {selectedJob.totalRuns ?? 1}
                  </p>
                </div>
                <div className="rounded-lg bg-gray-50 p-3.5">
                  <p className="text-xs font-medium text-gray-600">Created</p>
                  <p className="mt-1 text-sm font-semibold text-gray-900">
                    {formatAbsoluteDateTime(selectedJob.createdAt)}
                  </p>
                </div>
                <div className="rounded-lg bg-gray-50 p-3.5">
                  <p className="text-xs font-medium text-gray-600">Last Synced</p>
                  <p className="mt-1 text-sm font-semibold text-gray-900">
                    {formatAbsoluteDateTime(selectedJob.lastSyncedAt)}
                  </p>
                </div>
                {selectedJob.pagesSynced ? (
                  <div className="rounded-lg bg-gray-50 p-3.5">
                    <p className="text-xs font-medium text-gray-600">Pages Indexed</p>
                    <p className="mt-1 text-sm font-semibold text-gray-900">
                      {selectedJob.pagesSynced}
                    </p>
                  </div>
                ) : null}
                {selectedJob.enabled && selectedJob.nextSyncAt && (
                  <div className="rounded-lg bg-gray-50 p-3.5">
                    <p className="text-xs font-medium text-gray-600">Next Scheduled Sync</p>
                    <p className="mt-1 text-sm font-semibold text-gray-900">
                      {formatAbsoluteDateTime(selectedJob.nextSyncAt)}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 pt-4">
                <button
                  type="button"
                  onClick={() => setDeleteTargetJob(selectedJob)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove Job
                </button>

                <div className="flex items-center gap-2">
                  {selectedJob.status === 'syncing' ? (
                    <button
                      type="button"
                      onClick={() => void handleStopSync(selectedJob)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      Stop sync
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleSyncNow(selectedJob)}
                      disabled={selectedJob.category === 'github'}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {selectedJob.status === 'idle' ? (
                        <Play className="h-3.5 w-3.5" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" />
                      )}
                      Sync now
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTargetJob)}
        title="Remove Auto Sync Job?"
        description={
          deleteTargetJob
            ? `Are you sure you want to stop auto syncing "${deleteTargetJob.sourceUrl}"? Existing knowledge documents will remain in your chatbot until deleted.`
            : ''
        }
        confirmLabel="Remove Job"
        destructive
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTargetJob(null)}
      />
    </div>
  );
}
