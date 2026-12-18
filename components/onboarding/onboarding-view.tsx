'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ChevronDown,
  FileText,
  Info,
  MessageSquare,
  X,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { BrandMark } from '@/components/ui/brand-loader';
import { VOICE_OPTIONS } from '@/lib/demo-data';
import { clearOnboardingDraft, saveOnboardingDraft } from '@/lib/onboarding-draft';
import {
  ACTION_STACK_OPTIONS,
  COMPANY_SIZE_OPTIONS,
  ChipOption,
  DEPLOY_CHANNEL_OPTIONS,
  HELPDESK_STACK_OPTIONS,
  REFERRAL_OPTIONS,
  ROLE_PRESETS,
} from './onboarding-data';
import {
  ConfirmedOnboardingCrawl,
  OnboardingCrawlProgress,
  OnboardingCrawlState,
} from './onboarding-crawl-progress';

function SelectableChip({
  option,
  selected,
  onToggle,
}: {
  option: ChipOption;
  selected: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onToggle}
      data-testid="onboarding-chip"
      data-chip-id={option.id}
      className={`inline-flex h-10 max-w-full cursor-pointer items-center gap-2 rounded-xl border px-3.5 text-[13.5px] font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-1 ${
        selected
          ? 'border-neutral-900 bg-neutral-900/5 text-neutral-950 shadow-2xs'
          : 'border-neutral-200 bg-white text-neutral-800 hover:border-neutral-300 hover:bg-neutral-50'
      }`}
    >
      {option.renderIcon && (
        <span className="flex size-5 shrink-0 items-center justify-center">
          {option.renderIcon()}
        </span>
      )}
      <span className="truncate">{option.label}</span>
    </button>
  );
}

export function OnboardingView() {
  const router = useRouter();
  const {
    user,
    activeWorkspace,
    addAgent,
    addWebsiteOrTextKnowledge,
    updateKnowledgeSource,
    syncPublicWidgets,
    saveOnboardingProgress,
    pushToast,
  } = useApp();

  const initialData = user?.onboardingData;

  const [step, setStep] = useState<number>(1);
  const [crawlingActive, setCrawlingActive] = useState(false);
  const [crawlState, setCrawlState] = useState<OnboardingCrawlState>({
    status: 'idle',
    pages: [],
    discoveredLinks: [],
    extractedText: '',
  });

  const [referralSource, setReferralSource] = useState<string>(
    initialData?.referralSource || ''
  );
  const [companySize, setCompanySize] = useState<string>(
    initialData?.companySize || ''
  );
  const [websiteDomain, setWebsiteDomain] = useState<string>(() => {
    const raw = initialData?.websiteUrl || '';
    return raw.replace(/^https?:\/\//i, '');
  });
  const [otherSourceSummary, setOtherSourceSummary] = useState<string>(
    initialData?.otherSourceSummary || ''
  );
  const [otherSourcesOpen, setOtherSourcesOpen] = useState(false);
  const [draftOtherSource, setDraftOtherSource] = useState('');

  const [agentRole, setAgentRole] = useState<string>(
    initialData?.agentRole || ROLE_PRESETS[0].id
  );
  const [instructions, setInstructions] = useState<string>(
    initialData?.instructions || ROLE_PRESETS[0].instructions
  );
  const [techStack, setTechStack] = useState<string[]>(
    initialData?.techStack || []
  );
  const [deployChannels, setDeployChannels] = useState<string[]>(
    initialData?.deployChannels || []
  );

  const [saving, setSaving] = useState(false);
  const [websiteError, setWebsiteError] = useState('');
  const [legalDialog, setLegalDialog] = useState<'terms' | 'privacy' | null>(null);
  const activeWorkspaceRef = React.useRef(activeWorkspace);
  React.useEffect(() => {
    activeWorkspaceRef.current = activeWorkspace;
  }, [activeWorkspace]);

  const normalizedWebsiteUrl = useMemo(() => {
    const trimmed = websiteDomain.trim().replace(/^https?:\/\//i, '');
    if (!trimmed) return '';
    return `https://${trimmed}`;
  }, [websiteDomain]);

  const toggleMultiItem = (
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    label: string
  ) => {
    setter(
      list.includes(label)
        ? list.filter((item) => item !== label)
        : [...list, label]
    );
  };

  const handleRoleChange = (nextRole: string) => {
    const prevPreset = ROLE_PRESETS.find((r) => r.id === agentRole);
    const nextPreset = ROLE_PRESETS.find((r) => r.id === nextRole);
    setAgentRole(nextRole);
    if (
      nextPreset &&
      (!instructions.trim() || instructions === prevPreset?.instructions)
    ) {
      setInstructions(nextPreset.instructions);
    }
  };

  const canProceed = useMemo(() => {
    if (step === 1) return Boolean(referralSource);
    if (step === 2) return Boolean(companySize);
    if (step === 4) return instructions.trim().length >= 5;
    return true;
  }, [step, referralSource, companySize, instructions]);

  const buildOnboardingPayload = () => ({
    referralSource,
    companySize,
    websiteUrl: normalizedWebsiteUrl,
    otherSourceSummary: otherSourceSummary.trim(),
    agentRole,
    instructions: instructions.trim(),
    techStack,
    deployChannels,
  });

  const startCrawlAndSetup = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const payload = buildOnboardingPayload();
      // Persist onboarding answers without setting onboardingCompleted=true yet
      // so AppShell keeps the user on /onboarding through crawl & setup loaders.
      await saveOnboardingProgress(payload, false);

      setCrawlingActive(true);

      if (normalizedWebsiteUrl) {
        setCrawlState({
          status: 'crawling',
          pages: [],
          discoveredLinks: [],
          extractedText: '',
        });

        // Kick off real website crawl so "Here are the links we found" renders live discovered URLs
        fetch('/api/kb/process', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'crawl',
            mode: 'website',
            sourceUrl: normalizedWebsiteUrl,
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
    const payload = buildOnboardingPayload();
    let domainHost = '';
    if (normalizedWebsiteUrl) {
      try {
        domainHost = new URL(normalizedWebsiteUrl).hostname.replace(/^www\./i, '');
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
      // Wait briefly for activeWorkspace if it is still syncing right after signup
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
        const extraContext = [
          payload.companySize ? `Company size: ${payload.companySize}` : '',
          payload.agentRole ? `Primary role: ${payload.agentRole}` : '',
          payload.techStack.length ? `Tech stack: ${payload.techStack.join(', ')}` : '',
          payload.deployChannels.length
            ? `Target channels: ${payload.deployChannels.join(', ')}`
            : '',
        ]
          .filter(Boolean)
          .join(' · ');
        const fullInstructions = (
          extraContext
            ? `${payload.instructions}\n\n${extraContext}`
            : payload.instructions
        ).slice(0, 5000);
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
          description: `${payload.agentRole} voice and chat agent configured during onboarding.`,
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

        if (payload.otherSourceSummary.trim()) {
          kbTasks.push(
            addWebsiteOrTextKnowledge({
              agentId,
              sourceType: 'text',
              sourceName: 'Onboarding Notes & FAQs',
              content: payload.otherSourceSummary.trim().slice(0, 19500),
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

  const handleNext = async () => {
    setWebsiteError('');
    if (step === 3 && websiteDomain.trim()) {
      try {
        const parsed = new URL(normalizedWebsiteUrl);
        if (!parsed.hostname.includes('.')) {
          setWebsiteError('Enter a valid domain such as www.example.com.');
          return;
        }
      } catch {
        setWebsiteError('Enter a valid domain such as www.example.com.');
        return;
      }

      // Website entered on Step 3 -> Crawl pasted website & launch link selector + setup loaders
      await startCrawlAndSetup();
      return;
    }

    if (step < 6) {
      setStep((s) => s + 1);
      return;
    }

    // Final onboarding step (Step 6)
    await startCrawlAndSetup();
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

  return (
    <main className="flex min-h-screen bg-white text-neutral-900 lg:h-screen lg:overflow-hidden">
      {/* Left Form Column */}
      <div className="flex flex-1 flex-col lg:h-full">
        <section className="relative flex min-h-screen flex-1 flex-col items-center gap-8 bg-white pt-8 pb-8 lg:h-full lg:min-h-0 lg:gap-12 lg:border-r lg:border-neutral-200 lg:pt-12">
          {/* Header */}
          <header className="sticky top-0 z-10 flex w-full max-w-[452px] items-center justify-between bg-white px-5 py-4 lg:static lg:h-8 lg:px-0 lg:py-0">
            <Link
              href="/"
              aria-label="Cadence home"
              className="flex items-center gap-2 text-neutral-950 whitespace-nowrap"
            >
              <BrandMark className="h-6 w-7 text-neutral-950" />
              <span className="font-display text-[19px] font-bold tracking-tight">
                Cadence
              </span>
            </Link>

            <nav
              role="progressbar"
              aria-label="Onboarding progress"
              aria-valuemin={1}
              aria-valuemax={6}
              aria-valuenow={step}
              className="flex items-center gap-2"
            >
              {[1, 2, 3, 4, 5, 6].map((idx) => {
                const isPast = idx < step;
                const isCurrent = idx === step;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={!isPast}
                    onClick={() => {
                      if (isPast) setStep(idx);
                    }}
                    aria-label={`Step ${idx}`}
                    className={`h-1.5 rounded-full transition-all ${
                      isCurrent
                        ? 'w-5 bg-neutral-900'
                        : isPast
                          ? 'w-1.5 cursor-pointer bg-neutral-900 hover:bg-neutral-700'
                          : 'w-1.5 cursor-default bg-neutral-300'
                    }`}
                  />
                );
              })}
            </nav>
          </header>

          {/* Scrollable Step Body */}
          <div className="flex w-full flex-1 flex-col items-center lg:min-h-0 lg:overflow-y-auto">
            <div className="flex w-full max-w-[452px] flex-1 flex-col px-5 lg:px-0">
              <div className="flex flex-1 flex-col gap-6">
                <div className="flex flex-col gap-2">
                  <h1 className="text-[28px] leading-[1.3] font-semibold tracking-[-0.02em] text-neutral-950">
                    Welcome to Cadence
                  </h1>
                  <p className="text-[14px] leading-[1.4] text-neutral-500">
                    I&apos;ll read your website and shape your AI agent from it while you answer a few quick questions.
                  </p>
                </div>

                <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col gap-6"
            >
              {/* STEP 1 */}
              {step === 1 && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <h1 className="text-[24px] leading-snug font-medium tracking-tight text-neutral-950">
                      How did you hear about us?
                    </h1>
                    <p className="text-sm text-neutral-500">
                      Just a quick question before we begin.
                    </p>
                  </div>

                  <fieldset className="flex flex-wrap gap-2">
                    <legend className="sr-only">How did you hear about us?</legend>
                    {REFERRAL_OPTIONS.map((opt) => (
                      <SelectableChip
                        key={opt.id}
                        option={opt}
                        selected={referralSource === opt.label}
                        onToggle={() =>
                          setReferralSource((prev) =>
                            prev === opt.label ? '' : opt.label
                          )
                        }
                      />
                    ))}
                  </fieldset>
                </>
              )}

              {/* STEP 2 */}
              {step === 2 && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <h1 className="text-[24px] leading-snug font-medium tracking-tight text-neutral-950">
                      What&apos;s your company size?
                    </h1>
                    <p className="text-sm text-neutral-500">
                      Select the option that best describes your team.
                    </p>
                  </div>

                  <fieldset className="flex flex-wrap gap-2">
                    <legend className="sr-only">Company size</legend>
                    {COMPANY_SIZE_OPTIONS.map((opt) => (
                      <SelectableChip
                        key={opt.id}
                        option={opt}
                        selected={companySize === opt.label}
                        onToggle={() =>
                          setCompanySize((prev) =>
                            prev === opt.label ? '' : opt.label
                          )
                        }
                      />
                    ))}
                  </fieldset>
                </>
              )}

              {/* STEP 3 */}
              {step === 3 && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <h1 className="text-[24px] leading-snug font-medium tracking-tight text-neutral-950">
                      How would you like to train your AI Agent?
                    </h1>
                    <p className="text-sm text-neutral-500">
                      Choose your primary knowledge source to get started.
                    </p>
                  </div>

                  <div className="flex flex-col gap-3">
                    <div className="flex flex-col gap-2">
                      <label
                        htmlFor="website-url"
                        className="text-sm font-medium text-neutral-900"
                      >
                        Your website (recommended)
                      </label>
                      <div className="flex h-10 w-full overflow-hidden rounded-lg border border-neutral-200 bg-white focus-within:border-neutral-900 focus-within:ring-2 focus-within:ring-neutral-900/10">
                        <span className="flex items-center border-r border-neutral-200 bg-neutral-50 px-3 text-sm text-neutral-500 select-none">
                          https://
                        </span>
                        <input
                          id="website-url"
                          type="text"
                          value={websiteDomain}
                          onChange={(e) => {
                            setWebsiteDomain(e.target.value);
                            if (websiteError) setWebsiteError('');
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              void handleNext();
                            }
                          }}
                          placeholder="www.example.com"
                          className="w-full bg-white px-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
                        />
                      </div>
                      {websiteError && (
                        <p className="text-xs text-rose-600">{websiteError}</p>
                      )}
                      <div className="flex items-start gap-2 text-xs text-neutral-500">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-400" />
                        <span>
                          This URL will be crawled to train your AI Agent. You can add more sources later.
                        </span>
                      </div>
                    </div>

                    <div className="mt-1 flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-neutral-900">
                          Other sources
                        </span>
                        {otherSourceSummary.trim() && (
                          <span className="inline-flex items-center gap-1 rounded-[4px] bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700">
                            <Check className="h-3 w-3" />
                            Notes added
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        data-testid="onboarding-add-source"
                        onClick={() => {
                          setDraftOtherSource(otherSourceSummary);
                          setOtherSourcesOpen(true);
                        }}
                        className="relative flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl border border-dashed border-neutral-300 bg-white px-4 py-2.5 text-left transition-colors hover:bg-neutral-50"
                      >
                        <div className="relative flex items-center -space-x-1">
                          <span className="flex size-5 items-center justify-center rounded-full border border-neutral-300 bg-white ring-2 ring-white">
                            <FileText className="size-3 text-neutral-500" />
                          </span>
                          <span className="flex size-5 items-center justify-center rounded-full border border-neutral-300 bg-white ring-2 ring-white">
                            <MessageSquare className="size-3 text-neutral-500" />
                          </span>
                          <span className="flex size-5 items-center justify-center rounded-full border border-neutral-300 bg-white text-[9px] font-bold text-neutral-600 ring-2 ring-white">
                            N
                          </span>
                        </div>
                        <span className="text-sm font-medium text-neutral-800">
                          {otherSourceSummary.trim()
                            ? 'Edit Notion, Files, or Text notes'
                            : 'Add Notion, Files, Text and more'}
                        </span>
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* STEP 4 */}
              {step === 4 && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <h1 className="text-[24px] leading-snug font-medium tracking-tight text-neutral-950">
                      Customize your agent&apos;s personality
                    </h1>
                    <p className="text-sm text-neutral-500">
                      Define how your AI Agent communicates with your customers.
                    </p>
                  </div>

                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="agent-role"
                        className="text-sm font-medium text-neutral-900"
                      >
                        Role
                      </label>
                      <div className="relative">
                        <select
                          id="agent-role"
                          value={agentRole}
                          onChange={(e) => handleRoleChange(e.target.value)}
                          className="h-10 w-full appearance-none rounded-lg border border-neutral-200 bg-white pr-9 pl-3.5 text-sm font-medium text-neutral-900 focus:border-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
                        >
                          {ROLE_PRESETS.map((preset) => (
                            <option key={preset.id} value={preset.id}>
                              {preset.label}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-neutral-500" />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="instructions"
                          className="text-sm font-medium text-neutral-900"
                        >
                          Instructions
                        </label>
                        <span className="font-mono text-[11px] text-neutral-400 tabular-nums">
                          {instructions.length} / 2000
                        </span>
                      </div>
                      <textarea
                        id="instructions"
                        maxLength={2000}
                        rows={6}
                        value={instructions}
                        onChange={(e) => setInstructions(e.target.value)}
                        placeholder="Describe how your agent should respond to visitors..."
                        className="w-full resize-none rounded-lg border border-neutral-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* STEP 5 */}
              {step === 5 && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <h1 className="text-[24px] leading-snug font-medium tracking-tight text-neutral-950">
                      Select the tools in your tech stack
                    </h1>
                    <p className="text-sm text-neutral-500">
                      We&apos;ll highlight the relevant integrations for your workflow.
                    </p>
                  </div>

                  <div className="flex flex-col gap-5">
                    <fieldset className="flex flex-wrap gap-2">
                      <legend className="mb-2 text-xs font-medium text-neutral-500">
                        Actions
                      </legend>
                      {ACTION_STACK_OPTIONS.map((opt) => (
                        <SelectableChip
                          key={opt.id}
                          option={opt}
                          selected={techStack.includes(opt.label)}
                          onToggle={() =>
                            toggleMultiItem(techStack, setTechStack, opt.label)
                          }
                        />
                      ))}
                    </fieldset>

                    <fieldset className="flex flex-wrap gap-2">
                      <legend className="mb-2 text-xs font-medium text-neutral-500">
                        Helpdesk tools
                      </legend>
                      {HELPDESK_STACK_OPTIONS.map((opt) => (
                        <SelectableChip
                          key={opt.id}
                          option={opt}
                          selected={techStack.includes(opt.label)}
                          onToggle={() =>
                            toggleMultiItem(techStack, setTechStack, opt.label)
                          }
                        />
                      ))}
                    </fieldset>
                  </div>
                </>
              )}

              {/* STEP 6 */}
              {step === 6 && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <h1 className="text-[24px] leading-snug font-medium tracking-tight text-neutral-950">
                      Where will you be deploying your AI agents?
                    </h1>
                    <p className="text-sm text-neutral-500">
                      Choose all the channels where you want your AI Agent to interact.
                    </p>
                  </div>

                  <fieldset className="flex flex-wrap gap-2">
                    <legend className="sr-only">Deployment channels</legend>
                    {DEPLOY_CHANNEL_OPTIONS.map((opt) => (
                      <SelectableChip
                        key={opt.id}
                        option={opt}
                        selected={deployChannels.includes(opt.label)}
                        onToggle={() =>
                          toggleMultiItem(
                            deployChannels,
                            setDeployChannels,
                            opt.label
                          )
                        }
                      />
                    ))}
                  </fieldset>
                </>
              )}
            </motion.div>
                </AnimatePresence>

                {/* Bottom Card Action Bar */}
                <div className="mt-auto flex items-center gap-3 pt-4">
                  {step > 1 && (
                    <button
                      type="button"
                      onClick={() => setStep((s) => Math.max(1, s - 1))}
                      data-testid="onboarding-back"
                      className="inline-flex h-10 cursor-pointer items-center justify-center rounded-md border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-50"
                    >
                      Back
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!canProceed || saving}
                    onClick={handleNext}
                    data-testid="onboarding-continue"
                    className="ml-auto inline-flex h-10 w-1/2 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md bg-[#171717] px-4 py-2 text-sm font-medium whitespace-nowrap text-white shadow-xs transition duration-200 hover:bg-neutral-800 disabled:pointer-events-none disabled:opacity-50"
                  >
                    {saving
                      ? 'Building your agent...'
                      : step === 3 || step === 6
                        ? 'Build my agent'
                        : 'Continue'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <footer className="hidden w-[452px] items-center justify-between text-sm text-neutral-500 lg:flex">
            <span>© 2026 Cadence Inc.</span>
            <nav className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setLegalDialog('terms')}
                className="transition-colors hover:text-neutral-900"
              >
                Terms
              </button>
              <span aria-hidden="true" className="block h-3 w-px rounded-full bg-neutral-200" />
              <button
                type="button"
                onClick={() => setLegalDialog('privacy')}
                className="transition-colors hover:text-neutral-900"
              >
                Privacy
              </button>
            </nav>
          </footer>
        </section>
      </div>

      {/* Right Brand Panel (Desktop) */}
      <div className="transition-opacity duration-500 ease-out lg:w-1/2 lg:shrink-0">
        <aside className="relative hidden h-screen shrink-0 flex-col overflow-hidden bg-gradient-to-br from-[#2563eb] via-[#1d4ed8] to-[#1e40af] lg:flex lg:w-full">
          {/* Subtle grid overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.2) 1px, transparent 1px)',
              backgroundSize: '44px 44px',
            }}
          />

          {/* Centered Testimonial Card */}
          <div className="relative z-10 flex flex-1 items-center justify-center px-6">
            <div
              className="flex max-h-[620px] w-[367px] flex-col justify-between gap-6 overflow-hidden rounded-lg border border-neutral-200/80 bg-white p-8"
              style={{
                boxShadow:
                  'rgba(0, 0, 0, 0.1) 0px 3px 7px, rgba(0, 0, 0, 0.09) 0px 13px 13px, rgba(0, 0, 0, 0.05) 0px 28px 17px, rgba(0, 0, 0, 0.01) 0px 51px 20px',
              }}
            >
              <span className="text-lg font-bold tracking-tight text-neutral-950">
                OpenAI
              </span>
              <div className="flex min-h-0 flex-col gap-6 overflow-hidden">
                <p className="text-[18px] leading-[1.2] font-semibold tracking-[-0.02em] text-neutral-950">
                  “Cadence is a strong signal of how customer support will evolve. It is an early adopter of the agentic approach, which will become increasingly effective, trusted, and prominent.”
                </p>
                <p className="shrink-0 text-[16px] leading-[1.4] text-neutral-500">
                  <strong className="font-semibold text-neutral-950">Marc Manara</strong>, Head of Startups
                </p>
              </div>
            </div>
          </div>

          {/* Bottom 2x5 Customer Logo Grid */}
          <div className="relative z-10 flex shrink-0 justify-center pb-8 xl:pb-16 2xl:pb-20">
            <div className="w-full max-w-[612px] divide-y divide-white/20 border border-white/20">
              <div className="flex divide-x divide-white/20">
                {['BRIDGESTONE', 'Miele', 'Opal', 'Dolby', 'JUMIA'].map((brand) => (
                  <div
                    key={brand}
                    className="flex h-15 flex-1 items-center justify-center px-2 text-xs font-semibold tracking-wider text-white/90 uppercase"
                  >
                    {brand}
                  </div>
                ))}
              </div>
              <div className="flex divide-x divide-white/20">
                {['nationalgrid', 'Sage', 'IHG', 'F45', 'noon'].map((brand) => (
                  <div
                    key={brand}
                    className="flex h-15 flex-1 items-center justify-center px-2 text-xs font-semibold tracking-wider text-white/90"
                  >
                    {brand}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Other Sources Modal */}
      {otherSourcesOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="other-sources-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/40 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="other-sources-title"
                  className="text-base font-semibold text-neutral-950"
                >
                  Add Notion, FAQ, or Text Knowledge
                </h2>
                <p className="mt-1 text-xs text-neutral-500">
                  Paste product notes, pricing details, or support guidelines to train your agent immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOtherSourcesOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <textarea
              rows={6}
              maxLength={2000}
              value={draftOtherSource}
              onChange={(e) => setDraftOtherSource(e.target.value)}
              placeholder="e.g., Support hours: Mon–Fri 9am–6pm EST. Refund policy: 30-day money-back guarantee on annual plans..."
              className="mt-4 w-full rounded-lg border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
            />

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setOtherSourcesOpen(false)}
                className="rounded-lg border border-neutral-200 bg-white px-4 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setOtherSourceSummary(draftOtherSource.trim());
                  setOtherSourcesOpen(false);
                }}
                className="rounded-lg bg-[#171717] px-4 py-2 text-xs font-medium text-white hover:bg-neutral-800"
              >
                Save notes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Terms / Privacy Info Modal */}
      {legalDialog && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/40 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-neutral-950">
                {legalDialog === 'terms' ? 'Cadence Terms of Service' : 'Cadence Privacy Notice'}
              </h2>
              <button
                type="button"
                onClick={() => setLegalDialog(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-neutral-600">
              {legalDialog === 'terms'
                ? 'Your Cadence workspace, voice chatbots, and indexed knowledge sources belong exclusively to your organization. You control allowed domains and agent activation at all times.'
                : 'Cadence stores workspace profiles and knowledge snippets inside isolated tenant databases. Visitor transcripts and leads are readable only by verified workspace members.'}
            </p>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setLegalDialog(null)}
                className="rounded-lg bg-[#171717] px-4 py-2 text-xs font-medium text-white hover:bg-neutral-800"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
