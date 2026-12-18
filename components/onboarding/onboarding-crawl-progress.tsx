'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronRight,
  Loader2,
  Search,
} from 'lucide-react';
import { OnboardingCrawledPage } from '@/lib/onboarding-draft';

export interface OnboardingCrawlState {
  status: 'idle' | 'crawling' | 'ready' | 'error';
  pages: OnboardingCrawledPage[];
  discoveredLinks: string[];
  extractedText: string;
  pageTitle?: string;
  error?: string;
}

export interface ConfirmedOnboardingCrawl {
  selectedUrls: string[];
  excludedPaths: string[];
  pages: OnboardingCrawledPage[];
  combinedExtractedText: string;
  pageTitle?: string;
}

interface LeafLinkItem {
  id: string;
  url: string;
  path: string;
}

interface TreeNode {
  id: string;
  path: string;
  url?: string;
  count?: number;
  isFolder: boolean;
  children?: LeafLinkItem[];
}

interface OnboardingCrawlProgressProps {
  websiteUrl?: string;
  agentRole?: string;
  crawlState: OnboardingCrawlState;
  onComplete: (confirmed: ConfirmedOnboardingCrawl) => void | Promise<void>;
}

function normalizeUrlForCompare(raw: string): string {
  try {
    const parsed = new URL(raw);
    parsed.hash = '';
    const pathname = parsed.pathname.replace(/\/+$/, '') || '/';
    return `${parsed.origin}${pathname}${parsed.search}`.toLowerCase();
  } catch {
    return raw.trim().toLowerCase();
  }
}

function AnimatedSetupTitle({ text }: { text: string }) {
  const shouldReduceMotion = useReducedMotion();
  const words = text.split(' ');

  if (shouldReduceMotion) {
    return (
      <motion.h1
        key={text}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="max-w-xl text-balance text-2xl font-medium tracking-tight text-neutral-900 sm:text-3xl"
      >
        {text}
      </motion.h1>
    );
  }

  return (
    <motion.h1
      key={text}
      initial="initial"
      animate="animate"
      exit="exit"
      className="flex max-w-xl flex-wrap items-center justify-center gap-x-[0.28em] gap-y-1 text-balance text-2xl font-medium tracking-tight text-neutral-900 sm:text-3xl"
    >
      {words.map((word, index) => (
        <motion.span
          key={`${text}-${index}-${word}`}
          className="inline-block will-change-[transform,opacity,filter]"
          variants={{
            initial: {
              opacity: 0,
              y: 14,
              filter: 'blur(6px)',
            },
            animate: {
              opacity: 1,
              y: 0,
              filter: 'blur(0px)',
              transition: {
                duration: 0.42,
                delay: index * 0.048,
                ease: [0.16, 1, 0.3, 1],
              },
            },
            exit: {
              opacity: 0,
              y: -12,
              filter: 'blur(5px)',
              transition: {
                duration: 0.24,
                delay: index * 0.022,
                ease: [0.4, 0, 1, 1],
              },
            },
          }}
        >
          {word}
        </motion.span>
      ))}
    </motion.h1>
  );
}

export function OnboardingCrawlProgress({
  websiteUrl,
  crawlState,
  onComplete,
}: OnboardingCrawlProgressProps) {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();
  const hasWebsite = Boolean(websiteUrl?.trim());

  const [setupPayload, setSetupPayload] = useState<ConfirmedOnboardingCrawl | null>(() =>
    hasWebsite
      ? null
      : {
          selectedUrls: [],
          excludedPaths: [],
          pages: [],
          combinedExtractedText: '',
        }
  );
  const [setupStepIndex, setSetupStepIndex] = useState(0);
  const [crawlStepIndex, setCrawlStepIndex] = useState(0);
  const [minLoaderElapsed, setMinLoaderElapsed] = useState(!hasWebsite);
  const [confirming, setConfirming] = useState(false);

  const effectiveStage: 'loader' | 'links' | 'setup' = setupPayload
    ? 'setup'
    : hasWebsite &&
        minLoaderElapsed &&
        (crawlState.status === 'ready' || crawlState.status === 'error')
      ? 'links'
      : 'loader';

  const [searchQuery, setSearchQuery] = useState('');
  const [sortAsc, setSortAsc] = useState(true);
  const [folderExpandOverrides, setFolderExpandOverrides] = useState<Record<string, boolean>>({});
  const [selectedOverrides, setSelectedOverrides] = useState<Record<string, boolean>>({});
  const onCompleteRef = useRef(onComplete);
  const completedPayloadSentRef = useRef(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    router.prefetch('/pricing');
  }, [router]);

  const cleanDomain = useMemo(() => {
    if (!websiteUrl?.trim()) return '';
    try {
      const parsed = new URL(
        websiteUrl.trim().startsWith('http')
          ? websiteUrl.trim()
          : `https://${websiteUrl.trim()}`
      );
      return parsed.hostname + (parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/+$/, ''));
    } catch {
      return websiteUrl
        .trim()
        .replace(/^https?:\/\//i, '')
        .replace(/\/+$/, '');
    }
  }, [websiteUrl]);

  // Ensure the post-onboarding crawl loader is visible briefly even if the crawl returns immediately
  useEffect(() => {
    if (!hasWebsite) return;
    const timer = window.setTimeout(() => {
      setMinLoaderElapsed(true);
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [hasWebsite]);

  // Run animated setup sequence in parallel with chatbot creation so the transition to /pricing is smooth
  useEffect(() => {
    if (!setupPayload || completedPayloadSentRef.current) return;
    completedPayloadSentRef.current = true;

    const t1 = window.setTimeout(() => {
      setSetupStepIndex(1);
    }, 850);

    const t2 = window.setTimeout(() => {
      setSetupStepIndex(2);
    }, 1700);

    const minLoaderDone = new Promise<void>((resolve) => {
      window.setTimeout(resolve, 2200);
    });

    void Promise.all([
      minLoaderDone,
      Promise.resolve(onCompleteRef.current(setupPayload)),
    ]);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [setupPayload]);

  useEffect(() => {
    if (!hasWebsite || effectiveStage !== 'loader') return;

    const intervalId = window.setInterval(() => {
      setCrawlStepIndex((current) => (current + 1) % 3);
    }, 1800);

    return () => window.clearInterval(intervalId);
  }, [hasWebsite, effectiveStage]);

  const crawlSteps = [
    {
      key: 'crawling-site',
      title: 'Crawling your website',
      status: cleanDomain
        ? `Scanning https://${cleanDomain} and discovering pages...`
        : 'Connecting to your site and discovering pages...',
    },
    {
      key: 'finding-pages',
      title: 'Finding pages for your knowledge base',
      status: 'Following links on your site...',
    },
    {
      key: 'preparing-pages',
      title: 'Preparing your pages',
      status: 'Reading page content so you can choose what to include...',
    },
  ];

  const setupSteps = [
    {
      key: 'setting-chatbot',
      title: 'Setting up your chatbot',
      status: 'Getting your setup ready...',
    },
    {
      key: 'preparing-kb',
      title: 'Preparing your knowledge base',
      status: 'Configuring your agent instructions and settings...',
    },
    {
      key: 'ready-for-plan',
      title: 'Your workspace is ready',
      status: 'Choose a plan next and we’ll launch your chatbot.',
    },
  ];

  const activeLoaderStep =
    effectiveStage === 'setup'
      ? setupSteps[Math.min(setupStepIndex, setupSteps.length - 1)]
      : crawlSteps[Math.min(crawlStepIndex, crawlSteps.length - 1)];

  // Build deduplicated list of real discovered + scraped same-host URLs
  const allFoundLinks = useMemo<LeafLinkItem[]>(() => {
    if (!hasWebsite || !websiteUrl) return [];

    let seedParsed: URL;
    try {
      seedParsed = new URL(
        websiteUrl.startsWith('http') ? websiteUrl : `https://${websiteUrl}`
      );
    } catch {
      return [];
    }

    const seedHost = seedParsed.hostname.replace(/^www\./i, '').toLowerCase();
    const seen = new Map<string, LeafLinkItem>();

    const addCandidate = (candidateRaw: string) => {
      try {
        const parsed = new URL(candidateRaw, seedParsed.origin);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return;
        const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
        if (host !== seedHost) return;
        parsed.hash = '';
        const cleanPath = parsed.pathname.replace(/\/+$/, '') || '/';
        if (
          /\.(png|jpe?g|gif|svg|webp|ico|css|js|woff2?|ttf|eot|mp4|mp3|zip)$/i.test(
            cleanPath
          )
        ) {
          return;
        }
        const canonical = `${parsed.origin}${cleanPath}${parsed.search}`;
        const key = normalizeUrlForCompare(canonical);
        if (!seen.has(key)) {
          seen.set(key, {
            id: `url_${seen.size}_${key}`,
            url: canonical,
            path: `${cleanPath}${parsed.search}`,
          });
        }
      } catch {
        // Ignore malformed links
      }
    };

    addCandidate(seedParsed.toString());
    crawlState.pages.forEach((p) => addCandidate(p.url));
    crawlState.discoveredLinks.forEach((link) => addCandidate(link));

    return Array.from(seen.values());
  }, [hasWebsite, websiteUrl, crawlState.pages, crawlState.discoveredLinks]);

  const firstDefaultExpandedFolder = useMemo(() => {
    const firstPrefixCount = new Map<string, number>();
    allFoundLinks.forEach((item) => {
      const segs = item.path.split('/').filter(Boolean);
      if (segs.length >= 2) {
        firstPrefixCount.set(segs[0], (firstPrefixCount.get(segs[0]) || 0) + 1);
      }
    });
    return Array.from(firstPrefixCount.entries()).find(([, c]) => c >= 2)?.[0] ?? null;
  }, [allFoundLinks]);

  const treeNodes = useMemo<TreeNode[]>(() => {
    const groups = new Map<string, LeafLinkItem[]>();
    const topLevel: LeafLinkItem[] = [];

    allFoundLinks.forEach((item) => {
      const segs = item.path.split('/').filter(Boolean);
      if (segs.length >= 2) {
        const prefix = segs[0];
        const bucket = groups.get(prefix) || [];
        bucket.push(item);
        groups.set(prefix, bucket);
      } else {
        topLevel.push(item);
      }
    });

    const nodes: TreeNode[] = [];
    groups.forEach((items, prefix) => {
      if (items.length >= 2) {
        nodes.push({
          id: `folder-${prefix}`,
          path: `/${prefix}`,
          count: items.length,
          isFolder: true,
          children: items,
        });
      } else {
        topLevel.push(...items);
      }
    });

    topLevel.forEach((leaf) => {
      nodes.push({
        id: leaf.id,
        path: leaf.path,
        url: leaf.url,
        isFolder: false,
      });
    });

    return nodes;
  }, [allFoundLinks]);

  const filteredTreeNodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = treeNodes
      .map((node) => {
        if (!q) return node;
        if (node.isFolder && node.children) {
          const matchingChildren = node.children.filter((c) =>
            c.path.toLowerCase().includes(q)
          );
          if (node.path.toLowerCase().includes(q)) return node;
          if (matchingChildren.length > 0) {
            return {
              ...node,
              children: matchingChildren,
              count: matchingChildren.length,
            };
          }
          return null;
        }
        return node.path.toLowerCase().includes(q) ? node : null;
      })
      .filter((n): n is TreeNode => n !== null);

    list = [...list].sort((a, b) => {
      if (a.isFolder !== b.isFolder) {
        return sortAsc ? (a.isFolder ? -1 : 1) : a.isFolder ? 1 : -1;
      }
      return sortAsc ? a.path.localeCompare(b.path) : b.path.localeCompare(a.path);
    });

    return list;
  }, [treeNodes, searchQuery, sortAsc]);

  const selectedUrls = useMemo(
    () => allFoundLinks.filter((l) => selectedOverrides[l.url] !== false).map((l) => l.url),
    [allFoundLinks, selectedOverrides]
  );

  const totalIncluded = selectedUrls.length;
  const allRootChecked = allFoundLinks.length > 0 && totalIncluded === allFoundLinks.length;

  const toggleSelectAll = () => {
    const nextVal = !allRootChecked;
    const updated: Record<string, boolean> = {};
    allFoundLinks.forEach((item) => {
      updated[item.url] = nextVal;
    });
    setSelectedOverrides(updated);
  };

  const toggleLeaf = (url: string) => {
    setSelectedOverrides((prev) => ({
      ...prev,
      [url]: prev[url] === false,
    }));
  };

  const toggleFolder = (children: LeafLinkItem[]) => {
    const allChecked = children.every((c) => selectedOverrides[c.url] !== false);
    const nextVal = !allChecked;
    setSelectedOverrides((prev) => {
      const updated = { ...prev };
      children.forEach((c) => {
        updated[c.url] = nextVal;
      });
      return updated;
    });
  };

  const toggleExpand = (folderKey: string) => {
    setFolderExpandOverrides((prev) => {
      const current = prev[folderKey] ?? folderKey === firstDefaultExpandedFolder;
      return {
        ...prev,
        [folderKey]: !current,
      };
    });
  };

  const handleConfirmAndCreate = () => {
    if (confirming || completedPayloadSentRef.current) return;
    setConfirming(true);

    const selectedSet = new Set(selectedUrls.map(normalizeUrlForCompare));
    const excludedPaths = allFoundLinks
      .filter((item) => !selectedSet.has(normalizeUrlForCompare(item.url)))
      .map((item) => item.path)
      .slice(0, 20);

    const filteredPages = crawlState.pages.filter((page) =>
      selectedSet.has(normalizeUrlForCompare(page.url))
    );

    const combinedExtractedText =
      filteredPages.length > 0
        ? filteredPages
            .map((p) => `## Source: ${p.title} (${p.url})\n\n${p.markdown}`)
            .join('\n\n---\n\n')
            .slice(0, 19500)
        : crawlState.extractedText.slice(0, 19500);

    setSetupStepIndex(0);
    setSetupPayload({
      selectedUrls,
      excludedPaths,
      pages: filteredPages,
      combinedExtractedText,
      pageTitle: crawlState.pageTitle,
    });
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-center overflow-y-auto bg-[#fafafa] font-sans text-neutral-900 antialiased ${
        effectiveStage === 'links'
          ? 'items-center p-4 sm:p-6'
          : 'items-stretch p-6 sm:p-12'
      }`}
    >
      <AnimatePresence mode="wait">
        {/* STAGE 0 / STAGE 2: Post-onboarding Animated Loader (Crawling website / Creating chatbot) */}
        {(effectiveStage === 'loader' || effectiveStage === 'setup') && (
          <motion.div
            key="stage-loader"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            role="status"
            aria-live="polite"
            className="relative flex h-full w-full flex-col items-center justify-between text-center"
          >
            <div className="w-full flex-1" />

            <div className="flex min-h-[5rem] items-center justify-center px-4">
              <AnimatePresence mode="wait">
                <AnimatedSetupTitle
                  key={activeLoaderStep.key}
                  text={activeLoaderStep.title}
                />
              </AnimatePresence>
            </div>

            <div className="flex w-full flex-1 items-end justify-center pb-6 sm:pb-8">
              <div className="flex items-center gap-2 text-xs font-normal text-neutral-500 sm:text-[13px]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-neutral-400" />
                <AnimatePresence mode="wait">
                  <motion.span
                    key={activeLoaderStep.key}
                    initial={
                      shouldReduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 6, filter: 'blur(3px)' }
                    }
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    exit={
                      shouldReduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: -6, filter: 'blur(3px)' }
                    }
                    transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    className="inline-block will-change-[transform,opacity,filter]"
                  >
                    {activeLoaderStep.status}
                  </motion.span>
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        )}

        {/* STAGE 1: "Here are the links we found" */}
        {effectiveStage === 'links' && (
          <motion.div
            key="stage-links"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="relative flex w-full max-w-[760px] flex-col items-center"
          >
            <h1 className="mb-6 text-center text-2xl font-medium tracking-tight text-neutral-900 sm:text-3xl">
              Here are the links we found
            </h1>

            <div className="w-full rounded-2xl border border-neutral-200/90 bg-white p-6 shadow-[0_4px_24px_rgba(0,0,0,0.03)] sm:p-8">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-neutral-900 tabular-nums">
                    {totalIncluded} {totalIncluded === 1 ? 'link' : 'links'} included
                  </h2>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    Uncheck the links you want to exclude
                  </p>
                </div>
                {crawlState.pages.length > 0 && (
                  <span className="text-xs font-medium text-neutral-500 tabular-nums">
                    {crawlState.pages.length}{' '}
                    {crawlState.pages.length === 1 ? 'page' : 'pages'} crawled
                  </span>
                )}
              </div>

              {crawlState.status === 'error' && crawlState.error && (
                <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-800">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span>
                    Partial crawl ({crawlState.error}). Your root URL is included below and you can add more pages or sitemaps after setup.
                  </span>
                </div>
              )}

              <div className="mb-4 flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search"
                    className="h-9 w-full rounded-lg border border-neutral-200 bg-white pr-3 pl-9 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setSortAsc((prev) => !prev)}
                  title="Sort links"
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 transition-colors hover:bg-neutral-50"
                >
                  <ArrowUpDown className="h-4 w-4" />
                </button>
              </div>

              <div className="max-h-[380px] space-y-1.5 overflow-y-auto border-t border-neutral-100 pt-3 pr-1">
                {/* Root Domain Row */}
                <div className="flex items-center justify-between rounded-lg px-2 py-1.5 transition-colors hover:bg-neutral-50">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <ChevronDown className="h-4 w-4 shrink-0 text-neutral-500" />
                    <button
                      type="button"
                      onClick={toggleSelectAll}
                      aria-label="Toggle all links"
                      className={`flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border transition-colors ${
                        allRootChecked
                          ? 'border-neutral-900 bg-neutral-900 text-white'
                          : 'border-neutral-300 bg-white'
                      }`}
                    >
                      {allRootChecked && <Check className="h-3 w-3 stroke-[3]" />}
                    </button>
                    <span className="truncate text-xs font-medium text-neutral-900 sm:text-sm">
                      https://{cleanDomain}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs font-normal text-neutral-500 tabular-nums">
                    {totalIncluded} {totalIncluded === 1 ? 'link' : 'links'}
                  </span>
                </div>

                {/* Nested folders & leaf links */}
                <div className="space-y-1 pl-6">
                  {filteredTreeNodes.map((node) => {
                    const folderKey = node.id.replace('folder-', '');
                    const isExpanded =
                      folderExpandOverrides[folderKey] ?? folderKey === firstDefaultExpandedFolder;
                    const isChecked =
                      node.isFolder && node.children
                        ? node.children.every((c) => selectedOverrides[c.url] !== false)
                        : node.url
                          ? selectedOverrides[node.url] !== false
                          : true;

                    return (
                      <div key={node.id} className="space-y-1">
                        <div className="flex items-center justify-between rounded-lg px-2 py-1 transition-colors hover:bg-neutral-50">
                          <div className="flex min-w-0 items-center gap-2.5">
                            {node.isFolder ? (
                              <button
                                type="button"
                                onClick={() => toggleExpand(folderKey)}
                                className="cursor-pointer p-0.5 text-neutral-400 hover:text-neutral-700"
                              >
                                {isExpanded ? (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronRight className="h-3.5 w-3.5" />
                                )}
                              </button>
                            ) : (
                              <span className="w-4 shrink-0" />
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                if (node.isFolder && node.children) {
                                  toggleFolder(node.children);
                                } else if (node.url) {
                                  toggleLeaf(node.url);
                                }
                              }}
                              className={`flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border transition-colors ${
                                isChecked
                                  ? 'border-neutral-900 bg-neutral-900 text-white'
                                  : 'border-neutral-300 bg-white'
                              }`}
                            >
                              {isChecked && <Check className="h-3 w-3 stroke-[3]" />}
                            </button>

                            <span className="truncate text-xs font-normal text-neutral-800 sm:text-[13px]">
                              {node.path}
                            </span>
                          </div>

                          {node.count !== undefined && (
                            <span className="shrink-0 text-xs font-normal text-neutral-500 tabular-nums">
                              {node.count} {node.count === 1 ? 'link' : 'links'}
                            </span>
                          )}
                        </div>

                        {node.isFolder && isExpanded && node.children && (
                          <div className="space-y-1 pl-8">
                            {node.children.map((child) => {
                              const childChecked = selectedOverrides[child.url] !== false;
                              return (
                                <div
                                  key={child.id}
                                  className="flex items-center justify-between rounded-lg px-2 py-1 text-xs text-neutral-600 hover:bg-neutral-50"
                                >
                                  <div className="flex items-center gap-2.5 truncate">
                                    <span className="w-3.5 shrink-0" />
                                    <button
                                      type="button"
                                      onClick={() => toggleLeaf(child.url)}
                                      className={`flex h-3.5 w-3.5 shrink-0 cursor-pointer items-center justify-center rounded-[3px] border transition-colors ${
                                        childChecked
                                          ? 'border-neutral-900 bg-neutral-900 text-white'
                                          : 'border-neutral-300 bg-white'
                                      }`}
                                    >
                                      {childChecked && (
                                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                                      )}
                                    </button>
                                    <span className="truncate text-[12px] text-neutral-600">
                                      {child.path}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-center">
              <button
                type="button"
                disabled={totalIncluded === 0 || confirming}
                onClick={() => void handleConfirmAndCreate()}
                className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#141416] px-8 text-sm font-medium text-white shadow-sm transition-all hover:bg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {confirming ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving selection...</span>
                  </>
                ) : (
                  'Continue to choose a plan'
                )}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
