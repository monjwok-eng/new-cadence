'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { CadenceLogo } from '@/components/ui/brand-loader';
import { VOICE_OPTIONS } from '@/lib/demo-data';
import { clearOnboardingDraft, saveOnboardingDraft } from '@/lib/onboarding-draft';
import { ROLE_PRESETS } from './onboarding-data';
import {
  ConfirmedOnboardingCrawl,
  OnboardingCrawlProgress,
  OnboardingCrawlState,
} from './onboarding-crawl-progress';

const ONBOARDING_HIGHLIGHTS = [
  ['Create AI Agent'],
  ['Simplify installation process'],
  ['Use website as knowledge', 'Set language'],
  ['Style widget'],
];

export function OnboardingView() {
  const router = useRouter();
  const {
    user,
    activeWorkspace,
    addAgent,
    addWebsiteOrTextKnowledge,
    syncPublicWidgets,
    saveOnboardingProgress,
    pushToast,
  } = useApp();

  const initialData = user?.onboardingData;

  const [crawlingActive, setCrawlingActive] = useState(false);
  const [crawlState, setCrawlState] = useState<OnboardingCrawlState>({
    status: 'idle',
    pages: [],
    discoveredLinks: [],
    extractedText: '',
  });

  const [websiteDomain, setWebsiteDomain] = useState<string>(() => {
    const raw = initialData?.websiteUrl || '';
    return raw.replace(/^https?:\/\//i, '');
  });

  const [saving, setSaving] = useState(false);
  const [websiteError, setWebsiteError] = useState('');
  const activeWorkspaceRef = React.useRef(activeWorkspace);
  React.useEffect(() => {
    activeWorkspaceRef.current = activeWorkspace;
  }, [activeWorkspace]);

  const defaultRolePreset = ROLE_PRESETS[0];
  const referralSource = initialData?.referralSource || '';
  const companySize = initialData?.companySize || '';
  const otherSourceSummary = initialData?.otherSourceSummary || '';
  const agentRole = initialData?.agentRole || defaultRolePreset.id;
  const instructions = initialData?.instructions || defaultRolePreset.instructions;
  const techStack = initialData?.techStack || [];
  const deployChannels = initialData?.deployChannels || [];

  const normalizedWebsiteUrl = useMemo(() => {
    const trimmed = websiteDomain.trim().replace(/^https?:\/\//i, '');
    if (!trimmed) return '';
    return `https://${trimmed}`;
  }, [websiteDomain]);

  const buildOnboardingPayload = (overrideWebsiteUrl?: string) => ({
    referralSource,
    companySize,
    websiteUrl: overrideWebsiteUrl !== undefined ? overrideWebsiteUrl : normalizedWebsiteUrl,
    otherSourceSummary: otherSourceSummary.trim(),
    agentRole,
    instructions: instructions.trim(),
    techStack,
    deployChannels,
  });

  const startCrawlAndSetup = async (skipWebsite = false) => {
    if (saving) return;
    setSaving(true);
    const targetWebsiteUrl = skipWebsite ? '' : normalizedWebsiteUrl;

    try {
      const payload = buildOnboardingPayload(targetWebsiteUrl);
      await saveOnboardingProgress(payload, false);

      setCrawlingActive(true);

      if (targetWebsiteUrl) {
        setCrawlState({
          status: 'crawling',
          pages: [],
          discoveredLinks: [],
          extractedText: '',
        });

        fetch('/api/kb/process', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'crawl',
            mode: 'website',
            sourceUrl: targetWebsiteUrl,
            maxPages: 15,
            recursionDepth: 2,
          }),
        })
          .then(async (res) => {
            const data = await res.json().catch(() => ({}));
            if (res.ok && data?.success) {
              setCrawlState({
                status: 'ready',
                pages: Array.isArray(data.pages) ? data.pages : [],
                discoveredLinks: Array.isArray(data.discoveredLinks)
                  ? data.discoveredLinks
                  : [],
                extractedText:
                  typeof data.extractedText === 'string' ? data.extractedText : '',
                pageTitle: typeof data.pageTitle === 'string' ? data.pageTitle : '',
              });
            } else {
              setCrawlState({
                status: 'error',
                pages: [],
                discoveredLinks: [],
                extractedText: '',
                error:
                  typeof data?.error === 'string'
                    ? data.error
                    : 'Unable to crawl website subpages.',
              });
            }
          })
          .catch((err) => {
            setCrawlState({
              status: 'error',
              pages: [],
              discoveredLinks: [],
              extractedText: '',
              error:
                err instanceof Error
                  ? err.message
                  : 'Network error while crawling website.',
            });
          });
      }
    } catch (err) {
      pushToast({
        title: 'Unable to save setup',
        description:
          err instanceof Error ? err.message : 'Please check your connection and try again.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCrawlAndLoaderComplete = async (confirmed: ConfirmedOnboardingCrawl) => {
    const activeWebsiteUrl = confirmed.selectedUrls.length > 0 || crawlState.status !== 'idle'
      ? normalizedWebsiteUrl
      : '';
    const payload = buildOnboardingPayload(activeWebsiteUrl);
    let domainHost = '';
    if (payload.websiteUrl) {
      try {
        domainHost = new URL(payload.websiteUrl).hostname.replace(/^www\./i, '');
      } catch {
        domainHost = '';
      }
    }
    const workspaceLabel = activeWorkspace?.name
      ?.replace(/'s Workspace$/i, '')
      .trim();
    const businessLabel = domainHost || workspaceLabel || 'My Business';

    if (user?.id) {
      saveOnboardingDraft(user.id, {
        uid: user.id,
        workspaceId: activeWorkspace?.id || '',
        createdAtMs: Date.now(),
        referralSource: payload.referralSource,
        companySize: payload.companySize,
        websiteUrl: payload.websiteUrl,
        otherSourceSummary: payload.otherSourceSummary,
        agentRole: payload.agentRole,
        instructions: payload.instructions,
        techStack: payload.techStack,
        deployChannels: payload.deployChannels,
        businessName: businessLabel,
        pageTitle: confirmed.pageTitle || crawlState.pageTitle,
        crawlSuccess: crawlState.status === 'ready',
        crawlError: crawlState.error,
        discoveredLinks: crawlState.discoveredLinks,
        selectedUrls: confirmed.selectedUrls,
        excludedPaths: confirmed.excludedPaths,
        crawledPages: confirmed.pages,
        combinedExtractedText: confirmed.combinedExtractedText,
      });
    }

    try {
      let workspaceForProvision = activeWorkspaceRef.current;
      if (!workspaceForProvision) {
        for (let i = 0; i < 20; i += 1) {
          await new Promise((r) => setTimeout(r, 250));
          if (activeWorkspaceRef.current) {
            workspaceForProvision = activeWorkspaceRef.current;
            break;
          }
        }
      }

      if (user?.id && workspaceForProvision) {
        const agentName = (
          domainHost ? `${domainHost} AI Agent` : `${businessLabel} AI Agent`
        ).slice(0, 120);
        const fullInstructions = payload.instructions.slice(0, 5000);
        const allowedDomains = domainHost
          ? Array.from(
              new Set([
                domainHost,
                domainHost.startsWith('www.') ? domainHost.slice(4) : `www.${domainHost}`,
              ])
            )
          : [];
        const defaultVoice = VOICE_OPTIONS[0];
        const personality =
          payload.agentRole === 'Customer support' ? 'Friendly' : 'Professional';

        const agentId = await addAgent({
          name: agentName,
          businessName: businessLabel.slice(0, 120),
          description: `${payload.agentRole} AI agent configured during onboarding.`,
          personality,
          customInstructions: fullInstructions,
          voiceId: defaultVoice.id,
          voiceLabel: `${defaultVoice.name} · ${defaultVoice.gender} · ${defaultVoice.language}`,
          language: defaultVoice.language,
          status: 'Active',
          websiteUrl: payload.websiteUrl,
          welcomeMessage: `Hi! Ask me anything about ${businessLabel}.`,
          accentColor: '#2563eb',
          widgetPosition: 'bottom-right',
          widgetTheme: 'light',
          launcherLabel: 'Talk with us',
          leadCaptureEnabled: true,
          allowedDomains,
          ...(confirmed.excludedPaths.length > 0
            ? { widgetConfig: { excludedPaths: confirmed.excludedPaths.slice(0, 12) } }
            : {}),
        });

        const kbTasks: Promise<unknown>[] = [];
        let createdWebsiteSources = 0;
        for (const page of confirmed.pages.slice(0, 15)) {
          if (!page.markdown?.trim()) continue;
          createdWebsiteSources += 1;
          kbTasks.push(
            addWebsiteOrTextKnowledge({
              agentId,
              sourceType: 'website',
              sourceName: (page.title || domainHost || page.url).slice(0, 180),
              sourceUrl: page.url,
              content: page.markdown.slice(0, 19500),
              processingStatus: 'ready',
            })
          );
        }

        if (
          createdWebsiteSources === 0 &&
          payload.websiteUrl &&
          confirmed.combinedExtractedText?.trim()
        ) {
          kbTasks.push(
            addWebsiteOrTextKnowledge({
              agentId,
              sourceType: 'website',
              sourceName: (
                confirmed.pageTitle ||
                crawlState.pageTitle ||
                domainHost ||
                payload.websiteUrl
              ).slice(0, 180),
              sourceUrl: payload.websiteUrl,
              content: confirmed.combinedExtractedText.slice(0, 19500),
              processingStatus: 'ready',
            })
          );
        }

        await Promise.all(kbTasks);
        await syncPublicWidgets().catch(() => {});
        clearOnboardingDraft(user.id);
      }

      router.prefetch('/pricing');
      router.prefetch('/dashboard');
      await saveOnboardingProgress(payload, true);
    } catch {
      // Continue to pricing even if background save retries
    }
    router.replace('/pricing');
  };

  const handleFinish = async () => {
    setWebsiteError('');
    if (!websiteDomain.trim()) {
      setWebsiteError('Enter a valid domain such as www.example-website.com.');
      return;
    }

    try {
      const parsed = new URL(normalizedWebsiteUrl);
      if (!parsed.hostname.includes('.')) {
        setWebsiteError('Enter a valid domain such as www.example-website.com.');
        return;
      }
    } catch {
      setWebsiteError('Enter a valid domain such as www.example-website.com.');
      return;
    }

    await startCrawlAndSetup(false);
  };

  const handleSkip = async () => {
    setWebsiteError('');
    setWebsiteDomain('');
    await startCrawlAndSetup(true);
  };

  if (crawlingActive) {
    return (
      <OnboardingCrawlProgress
        websiteUrl={normalizedWebsiteUrl}
        agentRole={agentRole}
        crawlState={crawlState}
        onComplete={handleCrawlAndLoaderComplete}
      />
    );
  }

  const hasWebsiteInput = websiteDomain.trim().length > 0;

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-[#111113] text-white sm:p-6">
      <section className="flex min-h-screen w-full flex-col justify-between bg-[#1c1c1f] px-6 py-7 sm:min-h-[680px] sm:max-w-[460px] sm:rounded-3xl sm:border sm:border-white/[0.08] sm:px-8 sm:py-9 sm:shadow-2xl">
        {/* Top Content */}
        <div className="flex flex-col">
          {/* Brand Logo */}
          <header className="mb-10 flex items-center">
            <Link
              href="/"
              aria-label="JWOKTA home"
              className="inline-flex items-center whitespace-nowrap focus:outline-none"
            >
              <CadenceLogo className="h-7 w-auto brightness-0 invert" />
            </Link>
          </header>

          {/* Heading & Subtitle */}
          <div className="flex flex-col gap-3.5">
            <h1 className="text-[28px] leading-[1.18] font-bold tracking-[-0.025em] text-white sm:text-[31px]">
              Confirm your website
              <br />
              for a quick start
            </h1>
            <p className="text-[15px] leading-[1.55] text-[#a1a1aa]">
              AI Agent will learn your products, policies, and tone in seconds. It stays private until you launch it.
            </p>
          </div>

          {/* Website URL Input */}
          <div className="mt-8 flex flex-col gap-2">
            <label
              htmlFor="website-url"
              className="text-[13.5px] font-medium text-[#e4e4e7]"
            >
              Your website URL
            </label>
            <input
              id="website-url"
              type="text"
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={websiteDomain}
              onChange={(e) => {
                setWebsiteDomain(e.target.value);
                if (websiteError) setWebsiteError('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && hasWebsiteInput && !saving) {
                  e.preventDefault();
                  void handleFinish();
                }
              }}
              placeholder="www.example-website.com"
              className={`h-13 w-full rounded-xl border-[1.5px] bg-[#18181b] px-4 text-[15px] text-white placeholder:text-[#71717a] transition-colors focus:outline-none ${
                websiteError
                  ? 'border-rose-500 focus:border-rose-500'
                  : 'border-white/25 focus:border-white'
              }`}
            />
            {websiteError && (
              <p className="text-xs text-rose-400">{websiteError}</p>
            )}
          </div>

          {/* Checklist Highlights */}
          <ul className="mt-5 flex flex-col gap-2.5" aria-label="Included setup steps">
            {ONBOARDING_HIGHLIGHTS.map((row, rowIndex) => (
              <li
                key={rowIndex}
                className="flex flex-wrap items-center gap-x-5 gap-y-2"
              >
                {row.map((label) => (
                  <span
                    key={label}
                    className="inline-flex items-center gap-2.5 text-[13.5px] text-[#8e8e93]"
                  >
                    <span
                      aria-hidden="true"
                      className="flex size-4 shrink-0 items-center justify-center rounded-full bg-[#6e6e73] text-[#1c1c1f]"
                    >
                      <Check className="size-2.5 stroke-[3]" />
                    </span>
                    <span>{label}</span>
                  </span>
                ))}
              </li>
            ))}
          </ul>
        </div>

        {/* Bottom Actions */}
        <div className="mt-10 flex flex-col gap-4 pt-4">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSkip()}
            data-testid="onboarding-skip"
            className="w-full cursor-pointer py-2 text-center text-[15px] font-semibold text-white transition-opacity hover:opacity-80 disabled:pointer-events-none disabled:opacity-50"
          >
            Skip
          </button>
          <button
            type="button"
            disabled={!hasWebsiteInput || saving}
            onClick={() => void handleFinish()}
            data-testid="onboarding-continue"
            className={`inline-flex h-12 w-full items-center justify-center rounded-xl px-5 text-[15px] font-semibold transition-all ${
              hasWebsiteInput && !saving
                ? 'cursor-pointer bg-white text-[#111113] hover:bg-neutral-200 active:scale-[0.99]'
                : 'cursor-not-allowed bg-[#4a4a4e] text-[#18181b]'
            }`}
          >
            {saving ? 'Starting...' : 'Finish'}
          </button>
        </div>
      </section>
    </main>
  );
}
