import { BillingCycle, PlanTier } from '@/lib/types';

export interface OnboardingCrawledPage {
  url: string;
  title: string;
  markdown: string;
}

export interface OnboardingPendingDraft {
  uid: string;
  workspaceId: string;
  createdAtMs: number;
  referralSource: string;
  companySize: string;
  websiteUrl: string;
  otherSourceSummary: string;
  agentRole: string;
  instructions: string;
  techStack: string[];
  deployChannels: string[];
  businessName: string;
  pageTitle?: string;
  crawlSuccess: boolean;
  crawlError?: string;
  discoveredLinks: string[];
  selectedUrls: string[];
  excludedPaths: string[];
  crawledPages: OnboardingCrawledPage[];
  combinedExtractedText: string;
  agentCreatedId?: string;
}

function getDraftStorageKey(uid: string): string {
  return `cadence_onboarding_draft_v1_${uid}`;
}

export function saveOnboardingDraft(uid: string, draft: OnboardingPendingDraft): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    // Cap stored markdown per page so localStorage never overflows quota
    const boundedDraft: OnboardingPendingDraft = {
      ...draft,
      discoveredLinks: draft.discoveredLinks.slice(0, 60),
      selectedUrls: draft.selectedUrls.slice(0, 60),
      excludedPaths: draft.excludedPaths.slice(0, 40),
      crawledPages: draft.crawledPages.slice(0, 15).map((p) => ({
        url: p.url,
        title: p.title.slice(0, 200),
        markdown: p.markdown.slice(0, 18000),
      })),
      combinedExtractedText: draft.combinedExtractedText.slice(0, 20000),
    };
    window.localStorage.setItem(getDraftStorageKey(uid), JSON.stringify(boundedDraft));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadOnboardingDraft(uid: string): OnboardingPendingDraft | null {
  if (typeof window === 'undefined' || !uid) return null;
  try {
    const raw = window.localStorage.getItem(getDraftStorageKey(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OnboardingPendingDraft;
    if (!parsed || typeof parsed !== 'object' || parsed.uid !== uid) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearOnboardingDraft(uid: string): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    window.localStorage.removeItem(getDraftStorageKey(uid));
  } catch {
    // Ignore
  }
}

export function getDisplayPlanName(plan: PlanTier | undefined): string {
  if (plan === 'Starter') return 'Hobby';
  return plan || 'Hobby';
}

export function formatBillingCycleLabel(cycle: BillingCycle): string {
  return cycle === 'yearly' ? 'yearly' : 'monthly';
}
