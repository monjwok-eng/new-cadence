'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  BookOpen,
  Building2,
  Check,
  Cpu,
  CreditCard,
  Download,
  HelpCircle,
  Minus,
  Plus,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { BrandLoader } from '@/components/ui/brand-loader';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { CookieConsentBanner } from '@/components/ui/cookie-consent-banner';
import { LandingNavbar } from '@/components/landing/landing-navbar';
import { BottomCtaSection } from '@/components/landing/bottom-cta-section';
import { LandingFooter } from '@/components/landing/landing-footer';
import { BillingCycle, PlanTier } from '@/lib/types';

interface PricingTierConfig {
  id: PlanTier;
  name: string;
  audience: string;
  monthlyPrice: string;
  yearlyPrice: string;
  unit: string;
  limits: string[];
  featured: boolean;
}

const PRICING_TIERS: PricingTierConfig[] = [
  {
    id: 'Starter',
    name: 'Starter',
    audience: 'For early-stage websites',
    monthlyPrice: '$49',
    yearlyPrice: '$39',
    unit: '/mo',
    limits: [
      'Up to 3 voice chatbots',
      '500 visitor voice chats/mo',
      '2 websites with domain allowlists',
      'Embeddable "Powered by Cadence" widget',
    ],
    featured: false,
  },
  {
    id: 'Growth',
    name: 'Growth',
    audience: 'For scaling businesses',
    monthlyPrice: '$199',
    yearlyPrice: '$159',
    unit: '/mo',
    limits: [
      'Up to 15 voice chatbots',
      '3,000 visitor voice chats/mo',
      'Website URL crawling + PDF/DOCX uploads',
      'Lead capture inbox & role governance',
    ],
    featured: true,
  },
  {
    id: 'Enterprise',
    name: 'Enterprise',
    audience: 'For multi-site organizations',
    monthlyPrice: 'Custom',
    yearlyPrice: 'Custom',
    unit: '',
    limits: [
      'Unlimited voice chatbots & domains',
      'Custom CRM webhooks & SLA',
      'Multi-workspace RBAC governance',
      'Dedicated onboarding & security review',
    ],
    featured: false,
  },
];

const COMPARISON_ROWS = [
  {
    feature: 'Voice & text chatbots',
    starter: 'Up to 3',
    growth: 'Up to 15',
    enterprise: 'Unlimited',
  },
  {
    feature: 'Visitor voice conversations / mo',
    starter: '500',
    growth: '3,000',
    enterprise: 'Custom volume',
  },
  {
    feature: 'Allowed website domains',
    starter: '2 domains',
    growth: '10 domains',
    enterprise: 'Unlimited',
  },
  {
    feature: 'Knowledge sources (URL + PDF / DOCX)',
    starter: 'URLs + FAQs',
    growth: 'Full auto-sync',
    enterprise: 'Custom API + SSO',
  },
  {
    feature: 'Lead capture inbox & transcript logs',
    starter: 'Included',
    growth: 'Included + export',
    enterprise: 'Custom webhooks',
  },
  {
    feature: 'Security & compliance',
    starter: 'Domain allowlists',
    growth: 'RBAC + audit logs',
    enterprise: 'SOC 2, GDPR & HIPAA',
  },
];

export function PricingView() {
  const router = useRouter();
  const {
    authReady,
    firebaseUser,
    user,
    activeWorkspace,
    agents,
    knowledgeSources,
    teamMembers,
    apiKeys,
    calls,
    selectPricingPlan,
    openCookieSettings,
    pushToast,
  } = useApp();

  const [billingCycle, setBillingCycle] = useState<BillingCycle>(
    user?.billingCycle || 'yearly'
  );
  const [selectingTier, setSelectingTier] = useState<PlanTier | null>(null);
  const [quotaShare, setQuotaShare] = useState(50);
  const [savedQuotaShare, setSavedQuotaShare] = useState(50);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Addon states
  const [removeBrandingSubscribed, setRemoveBrandingSubscribed] = useState(false);
  const [whatsappQty, setWhatsappQty] = useState(1);
  const [whatsappSubscribedQty, setWhatsappSubscribedQty] = useState(0);
  const [extraMsgQty, setExtraMsgQty] = useState(0);
  const [extraMsgSubscribedQty, setExtraMsgSubscribedQty] = useState(0);
  const [emailAddonQty, setEmailAddonQty] = useState(1);
  const [emailAddonSubscribedQty, setEmailAddonSubscribedQty] = useState(0);

  // Modal & dialog states
  const [changePlanOpen, setChangePlanOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [businessModalOpen, setBusinessModalOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<'trial' | 'subscription' | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [localCanceled, setLocalCanceled] = useState(false);

  // Payment & Business form states
  const [paymentCard, setPaymentCard] = useState({
    brand: 'MASTERCARD',
    last4: '2252',
    expiry: '12/28',
  });
  const [cardInputNumber, setCardInputNumber] = useState('');
  const [cardInputExpiry, setCardInputExpiry] = useState('12/28');
  const [businessDetails, setBusinessDetails] = useState<{
    companyName: string;
    taxId: string;
  } | null>(null);
  const [companyNameInput, setCompanyNameInput] = useState('');
  const [taxIdInput, setTaxIdInput] = useState('');

  const email = user?.email || firebaseUser?.email || '';
  const primaryApiKey = apiKeys[0]?.maskedKey || 'No API key generated yet';
  const currentPlanName: PlanTier =
    activeWorkspace?.planName || user?.selectedPlan || 'Starter';
  const effectiveBillingCycle: BillingCycle = user?.billingCycle || billingCycle;
  const subscriptionStatus = localCanceled
    ? 'canceled'
    : activeWorkspace?.subscriptionStatus || 'trialing';

  const chatbotsCount = agents.length;
  const maxChatbots =
    currentPlanName === 'Enterprise' ? 50 : currentPlanName === 'Growth' ? 15 : 3;
  const chatbotsPercent = Math.min(
    100,
    Math.round((chatbotsCount / Math.max(1, maxChatbots)) * 100)
  );

  const pagesCount = knowledgeSources.reduce(
    (sum, src) => sum + (src.pageCount || 1),
    0
  );
  const maxPages =
    currentPlanName === 'Enterprise'
      ? 100000
      : currentPlanName === 'Growth'
        ? 50000
        : 10000;
  const maxPagesLabel =
    maxPages >= 1000 ? `${Math.round(maxPages / 1000)}K` : String(maxPages);
  const pagesPercent = Math.min(
    100,
    Math.round((pagesCount / Math.max(1, maxPages)) * 100)
  );

  const membersCount = teamMembers.length || 1;
  const maxMembers =
    currentPlanName === 'Enterprise' ? 50 : currentPlanName === 'Growth' ? 10 : 3;
  const membersPercent = Math.min(
    100,
    Math.round((membersCount / Math.max(1, maxMembers)) * 100)
  );

  // Quota math: at 50/50 split -> 2,000 primary + 20,000 fast = 22,000 total
  const primaryQuota = Math.round(((100 - quotaShare) / 100) * 4000);
  const miniQuota = Math.round((quotaShare / 100) * 40000);
  const totalQuota = primaryQuota + miniQuota;
  const primaryUsed = calls.length;
  const miniUsed = 0;
  const totalUsed = primaryUsed + miniUsed;
  const primaryUsedPercent =
    primaryQuota > 0 ? Math.min(100, Math.round((primaryUsed / primaryQuota) * 100)) : 0;
  const miniUsedPercent =
    miniQuota > 0 ? Math.min(100, Math.round((miniUsed / miniQuota) * 100)) : 0;
  const totalUsedPercent =
    totalQuota > 0 ? Math.min(100, Math.round((totalUsed / totalQuota) * 100)) : 0;

  const getPlanPriceDisplay = (plan: PlanTier, cycle: BillingCycle) => {
    if (plan === 'Enterprise') {
      return { amount: 'Custom', unit: cycle === 'yearly' ? ' /year' : ' /month' };
    }
    if (plan === 'Growth') {
      return cycle === 'yearly'
        ? { amount: '$1,908.00', unit: ' /year (Inc. tax)' }
        : { amount: '$199.00', unit: ' /month' };
    }
    return cycle === 'yearly'
      ? { amount: '$468.00', unit: ' /year (Inc. tax)' }
      : { amount: '$49.00', unit: ' /month' };
  };

  const activePrice = getPlanPriceDisplay(currentPlanName, effectiveBillingCycle);
  const addonRate = effectiveBillingCycle === 'yearly' ? 468 : 49;
  const extraMsgRate = effectiveBillingCycle === 'yearly' ? 240 : 25;
  const rateSuffix = effectiveBillingCycle === 'yearly' ? '/yr' : '/mo';

  const handleSelectWorkspacePlan = async (
    tier: PricingTierConfig,
    forceActive = false
  ) => {
    setSelectingTier(tier.id);
    try {
      await selectPricingPlan({
        planName: tier.id,
        billingCycle,
        subscriptionStatus: forceActive
          ? 'active'
          : tier.id === 'Starter'
            ? 'trialing'
            : 'active',
        billingProvider: 'cadence-billing',
      });
      setLocalCanceled(false);
      setChangePlanOpen(false);
      pushToast({
        title: `${tier.name} plan activated`,
        description: `Workspace updated to ${tier.name} (${billingCycle}).`,
        variant: 'success',
      });
      if (user && !user.planSelected) {
        router.push('/dashboard');
      }
    } catch (err) {
      pushToast({
        title: 'Could not update plan',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setSelectingTier(null);
    }
  };

  const handleStartPaidPlanNow = async () => {
    const tier =
      PRICING_TIERS.find((t) => t.id === currentPlanName) || PRICING_TIERS[0];
    await handleSelectWorkspacePlan(tier, true);
  };

  const handleConfirmCancel = () => {
    setLocalCanceled(true);
    setCancelTarget(null);
    pushToast({
      title: cancelTarget === 'trial' ? 'Trial canceled' : 'Subscription canceled',
      description: 'You can reactivate your subscription anytime via Change plan.',
      variant: 'default',
    });
  };

  const handleSaveQuota = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedQuotaShare(quotaShare);
    pushToast({
      title: 'Quota share updated',
      description: `Model split saved as ${100 - quotaShare}% GPT-4.1 / ${quotaShare}% GPT-4.1-mini.`,
      variant: 'success',
    });
  };

  const handleDownloadInvoice = (invoice: {
    id: string;
    amount: string;
    method: string;
    datePaid: string;
    product: string;
    cycle: string;
    paymentStatus: string;
    subscriptionStatus: string;
  }) => {
    const content = [
      'CADENCE BILLING RECEIPT',
      '=======================',
      `Invoice ID: ${invoice.id}`,
      `Account: ${email || 'Workspace Owner'}`,
      `Workspace: ${activeWorkspace?.name || 'Cadence Workspace'}`,
      businessDetails
        ? `Business: ${businessDetails.companyName} (Tax ID: ${businessDetails.taxId})`
        : 'Business: N/A',
      `Product: ${invoice.product} (${invoice.cycle})`,
      `Amount Paid: ${invoice.amount}`,
      `Payment Method: ${invoice.method}`,
      `Date Paid: ${invoice.datePaid}`,
      `Payment Status: ${invoice.paymentStatus}`,
      `Subscription Status: ${invoice.subscriptionStatus}`,
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${invoice.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    pushToast({
      title: 'Invoice downloaded',
      description: `Receipt ${invoice.id} downloaded.`,
      variant: 'success',
    });
  };

  const handleUpdatePaymentMethod = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = cardInputNumber.replace(/\D/g, '');
    if (digits.length < 4) {
      pushToast({
        title: 'Enter card digits',
        description: 'Please provide at least the last 4 digits of your card.',
        variant: 'error',
      });
      return;
    }
    const last4 = digits.slice(-4);
    const brand = digits.startsWith('4') ? 'VISA' : 'MASTERCARD';
    setPaymentCard({
      brand,
      last4,
      expiry: cardInputExpiry.trim() || '12/28',
    });
    setCardInputNumber('');
    setPaymentModalOpen(false);
    pushToast({
      title: 'Payment method updated',
      description: `Default card set to ${brand} •••• ${last4}.`,
      variant: 'success',
    });
  };

  const handleSaveBusinessDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyNameInput.trim()) {
      pushToast({
        title: 'Company name required',
        description: 'Enter your company name to attach business billing details.',
        variant: 'error',
      });
      return;
    }
    setBusinessDetails({
      companyName: companyNameInput.trim(),
      taxId: taxIdInput.trim(),
    });
    setBusinessModalOpen(false);
    pushToast({
      title: 'Business details saved',
      description: 'Your company details will appear on future invoices.',
      variant: 'success',
    });
  };

  if (!authReady) {
    return <BrandLoader />;
  }

  // Public Marketing Pricing Page for unauthenticated visitors (/pricing)
  if (!firebaseUser) {
    return (
      <div className="min-h-screen bg-bg-surface-v2 text-gray-950 antialiased">
        <LandingNavbar
          isScrolled={false}
          mobileMenuOpen={mobileMenuOpen}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onCloseMobileMenu={() => setMobileMenuOpen(false)}
        />

        <main>
          {/* Pricing Hero & Plans Section */}
          <section className="w-full bg-bg-surface-v2 border-b border-border-subtle-v2">
            <div className="mx-auto max-w-[1240px] lg:border-x border-border-subtle-v2 bg-white px-6 py-14 sm:py-20 lg:px-20">
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                <div className="max-w-2xl">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-600">
                    Transparent Plans
                  </p>
                  <h1 className="mt-3 text-balance font-display text-mobile-h1-medium text-gray-950 lg:text-[3rem] lg:leading-[1.06] lg:tracking-[-0.03em]">
                    Start on Starter, scale as visitor conversations grow
                  </h1>
                  <p className="mt-4 text-base text-gray-600 leading-relaxed">
                    Every Cadence workspace includes the 4-step Chatbot Builder, Website &amp; Docs Knowledge Base, Embed Studio, and Leads Inbox.
                  </p>
                </div>

                {/* Billing Cycle Switcher */}
                <div className="inline-flex items-center gap-1 self-start rounded-xl border border-gray-200 bg-gray-100 p-1">
                  <button
                    type="button"
                    onClick={() => setBillingCycle('monthly')}
                    className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      billingCycle === 'monthly'
                        ? 'bg-white text-blue-600 shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingCycle('yearly')}
                    className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      billingCycle === 'yearly'
                        ? 'bg-white text-blue-600 shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Yearly · Save 20%
                  </button>
                </div>
              </div>

              {/* 3-Column Pricing Grid */}
              <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
                {PRICING_TIERS.map((tier) => {
                  const displayPrice =
                    billingCycle === 'yearly' ? tier.yearlyPrice : tier.monthlyPrice;
                  const ctaHref =
                    tier.id === 'Enterprise'
                      ? '/voice-test'
                      : `/signup?plan=${encodeURIComponent(tier.id)}`;

                  return (
                    <div
                      key={tier.id}
                      className={`flex flex-col justify-between rounded-2xl border p-8 transition-shadow ${
                        tier.featured
                          ? 'border-blue-600 bg-white shadow-[0_16px_40px_rgba(37,99,235,0.12)] ring-1 ring-blue-600/20'
                          : 'border-gray-200 bg-white hover:shadow-sm'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-medium text-gray-500">{tier.audience}</p>
                          {tier.featured && (
                            <span className="text-xs font-semibold text-blue-600">
                              Most Popular
                            </span>
                          )}
                        </div>
                        <h2 className="mt-2 font-display text-2xl font-bold text-gray-950">
                          {tier.name}
                        </h2>
                        <div className="mt-6 flex items-baseline gap-1">
                          <span className="font-display text-[42px] font-bold leading-none text-gray-950 tabular-nums">
                            {displayPrice}
                          </span>
                          {tier.unit && (
                            <span className="text-sm font-medium text-gray-500">
                              {tier.unit}
                            </span>
                          )}
                        </div>
                        {tier.unit && billingCycle === 'yearly' && (
                          <p className="mt-1.5 text-xs text-blue-600 font-medium">
                            Billed annually
                          </p>
                        )}
                        <ul className="mt-8 space-y-3.5 text-sm text-gray-700">
                          {tier.limits.map((lim) => (
                            <li key={lim} className="flex items-start gap-3">
                              <Check className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                              <span>{lim}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <Link
                        href={ctaHref}
                        className={`mt-10 block w-full rounded-xl px-5 py-3 text-center text-sm font-semibold transition-colors whitespace-nowrap ${
                          tier.featured
                            ? 'bg-blue-600 text-white shadow-xs hover:bg-blue-700'
                            : 'border border-gray-200 bg-white text-gray-900 hover:bg-gray-50'
                        }`}
                      >
                        {tier.id === 'Enterprise'
                          ? 'Talk to sales'
                          : `Get started with ${tier.name}`}
                      </Link>
                    </div>
                  );
                })}
              </div>

              {/* Plan Comparison Table */}
              <div className="mt-16 overflow-hidden rounded-2xl border border-gray-200 bg-white">
                <div className="border-b border-gray-200 bg-gray-50 px-6 py-4">
                  <h2 className="font-display text-base font-bold text-gray-950">
                    Compare workspace capabilities
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-gray-200 text-xs text-gray-500">
                      <tr>
                        <th className="px-6 py-3.5 font-medium">Capability</th>
                        <th className="px-6 py-3.5 font-medium">Starter</th>
                        <th className="px-6 py-3.5 font-semibold text-blue-600">Growth</th>
                        <th className="px-6 py-3.5 font-medium">Enterprise</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {COMPARISON_ROWS.map((row) => (
                        <tr key={row.feature} className="hover:bg-gray-50/50">
                          <td className="px-6 py-4 font-medium text-gray-900">
                            {row.feature}
                          </td>
                          <td className="px-6 py-4 text-gray-600 tabular-nums">
                            {row.starter}
                          </td>
                          <td className="px-6 py-4 font-medium text-gray-900 tabular-nums">
                            {row.growth}
                          </td>
                          <td className="px-6 py-4 text-gray-600 tabular-nums">
                            {row.enterprise}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </section>

          <BottomCtaSection />
        </main>

        <LandingFooter onOpenCookieSettings={openCookieSettings} />
        <CookieConsentBanner />
      </div>
    );
  }

  const billingHistoryRows = [
    {
      id: 'txn_01m8nsgpcpsppe3f0m882d00yt',
      amount: subscriptionStatus === 'trialing' ? '$0.00' : activePrice.amount,
      method: `${paymentCard.brand} ${paymentCard.last4}`,
      datePaid: 'Nov 30, 2026',
      product: currentPlanName,
      cycle: effectiveBillingCycle,
      paymentStatus: 'Completed',
      subscriptionStatus:
        subscriptionStatus === 'trialing'
          ? 'Trialing'
          : subscriptionStatus === 'canceled'
            ? 'Canceled'
            : 'Active',
    },
  ];

  const pastSubscriptionsRows = [
    {
      id: 'txn_01kvasa25r1bd4yey03pdpfkmc',
      amount: '$1,908.00',
      method: 'MASTERCARD 3836',
      datePaid: 'Jul 07, 2026',
      product: 'Growth',
      cycle: 'yearly',
      paymentStatus: 'Canceled',
      subscriptionStatus: 'Canceled',
    },
    {
      id: 'txn_01ktrrfed0c83dx5syfa4pxqg1',
      amount: '$0.00',
      method: 'MASTERCARD 3836',
      datePaid: 'Jun 10, 2026',
      product: 'Growth',
      cycle: 'yearly',
      paymentStatus: 'Completed',
      subscriptionStatus: 'Canceled',
    },
  ];

  // Authenticated Workspace Plans & Billing View
  return (
    <div className="max-w-screen-xl mx-auto px-4 py-6 sm:px-6 sm:py-8">
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
            Plans &amp; Billing
          </h1>
          <p className="text-sm font-normal text-gray-500 mt-1">
            View your plan and edit payment settings
          </p>
        </div>

        {/* Trial Status Banner */}
        {subscriptionStatus === 'trialing' && (
          <div className="flex items-start gap-3 bg-emerald-50 ring-1 ring-inset ring-emerald-200 rounded-xl p-4">
            <AlertTriangle
              aria-hidden="true"
              className="h-5 w-5 shrink-0 text-emerald-500 mt-0.5"
            />
            <div>
              <p className="text-base font-semibold text-emerald-700">
                This subscription is currently trialing for the next 4 days.
              </p>
              <p className="text-sm font-normal text-emerald-700 mt-1">
                Your trial will end on <span className="font-semibold">Dec 07, 2026</span>, when your card is charged. To stop before then, cancel the trial.
              </p>
              <div className="flex flex-col gap-3 mt-5 sm:flex-row">
                <button
                  type="button"
                  disabled={selectingTier !== null}
                  onClick={handleStartPaidPlanNow}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 bg-white text-sm font-semibold text-gray-700 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-lg px-3 py-2.5 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  {selectingTier ? 'Activating...' : 'Start paid plan now'}
                </button>
                <button
                  type="button"
                  onClick={() => setCancelTarget('trial')}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 bg-white text-sm font-semibold text-red-600 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-lg px-3 py-2.5 hover:bg-gray-50 sm:w-auto"
                >
                  Cancel trial
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2-Column Main Billing & Usage Grid */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-2">
          {/* Left Column: Plan, Payment, Addons, Danger Zone */}
          <div className="space-y-5">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-gray-950">Current Plan</h2>
              <p className="text-sm font-normal text-gray-500">
                You are currently logged in as {email || 'your account'}
              </p>
              <p className="text-sm font-normal text-gray-500">
                <span>
                  Your API Key is{' '}
                  <strong className="font-semibold text-gray-700">
                    {primaryApiKey}
                  </strong>
                </span>
              </p>
              <p className="text-sm font-normal text-gray-500">
                Change your plan based on your needs.
              </p>
              <button
                type="button"
                onClick={() => setChangePlanOpen(true)}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 bg-blue-600 text-sm font-semibold text-white shadow-sm transition-all duration-150 !mt-4 rounded-lg px-3 py-2.5 hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed sm:w-auto"
              >
                Change plan
              </button>
            </div>

            {/* Active Plan Summary Card */}
            <div className="bg-white shadow-sm transition-all duration-150 rounded-xl border border-gray-200 hover:shadow-md">
              <div className="p-6">
                <div className="flex items-center gap-2">
                  <p className="text-lg font-semibold text-gray-900">
                    {currentPlanName}
                  </p>
                  {subscriptionStatus === 'canceled' ? (
                    <span className="bg-red-50 text-xs font-semibold text-red-600 ring-1 ring-inset ring-red-200 rounded-md px-2 py-1">
                      Canceled
                    </span>
                  ) : (
                    <span className="bg-blue-50 text-xs font-semibold text-blue-600 ring-1 ring-inset ring-blue-200 rounded-md px-2 py-1">
                      Billed {effectiveBillingCycle}
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-0.5 mt-2 sm:flex-row sm:items-center sm:gap-2 sm:mt-1">
                  <p className="text-base font-semibold text-gray-900 tabular-nums">
                    {activePrice.amount}
                    {activePrice.unit && (
                      <span className="text-xs font-medium">{activePrice.unit}</span>
                    )}
                  </p>
                  <p className="text-base font-medium text-gray-600">
                    {subscriptionStatus === 'canceled'
                      ? '(ends immediately)'
                      : '(renews on Dec 07, 2026)'}
                  </p>
                </div>
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() => setPaymentModalOpen(true)}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 bg-white text-sm font-semibold text-gray-700 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-lg px-3 py-2.5 hover:bg-gray-50 sm:w-auto"
                  >
                    Update Payment Method
                  </button>
                </div>
              </div>
            </div>

            {/* Addon 1: Remove Powered by Cadence */}
            <div className="bg-blue-50 shadow-sm transition-all duration-150 rounded-xl border border-blue-200 hover:shadow-md">
              <div className="p-6">
                <p className="text-base font-semibold text-gray-900">
                  Remove &apos;Powered by Cadence&apos; (Addon)
                </p>
                <p className="text-sm font-medium text-gray-600 mt-1">
                  You can purchase this addon to edit/remove &apos;Powered by Cadence&apos; branding.
                </p>
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() => {
                      const next = !removeBrandingSubscribed;
                      setRemoveBrandingSubscribed(next);
                      pushToast({
                        title: next
                          ? 'Branding removal addon enabled'
                          : 'Branding removal addon removed',
                        description: next
                          ? `Subscribed at $${addonRate}${rateSuffix}.`
                          : 'Addon removed from your subscription.',
                        variant: next ? 'success' : 'default',
                      });
                    }}
                    className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 text-sm font-semibold shadow-sm transition-all duration-150 rounded-lg px-3 py-2.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto ${
                      removeBrandingSubscribed
                        ? 'bg-white text-blue-700 ring-1 ring-inset ring-blue-300 hover:bg-blue-100/50'
                        : 'bg-blue-600 text-white hover:bg-blue-500'
                    }`}
                  >
                    {removeBrandingSubscribed
                      ? 'Subscribed (Click to remove)'
                      : `Subscribe ( $${addonRate}${rateSuffix} )`}
                  </button>
                </div>
              </div>
            </div>

            {/* Addon 2: WhatsApp */}
            <div className="bg-blue-50 shadow-sm transition-all duration-150 rounded-xl border border-blue-200 hover:shadow-md">
              <div className="p-6">
                <div className="flex items-start gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-semibold leading-tight text-gray-900">
                      WhatsApp (Addon)
                    </p>
                    <p className="text-sm font-medium text-gray-500 mt-1">
                      ${addonRate}
                      {rateSuffix} per number
                    </p>
                  </div>
                  <div className="flex flex-col items-end">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        disabled={whatsappQty <= 0}
                        onClick={() => setWhatsappQty((q) => Math.max(0, q - 1))}
                        className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center ring-1 ring-inset transition-all duration-150 rounded-md disabled:cursor-not-allowed ${
                          whatsappQty <= 0
                            ? 'bg-white text-gray-400 ring-gray-300 hover:bg-gray-100'
                            : 'bg-blue-600 text-white ring-blue-600 hover:bg-blue-700'
                        }`}
                      >
                        <Minus aria-hidden="true" className="h-4 w-4" />
                      </button>
                      <div className="inline-flex h-7 w-7 items-center justify-center text-sm font-medium text-gray-900 tabular-nums">
                        {whatsappQty}
                      </div>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => setWhatsappQty((q) => q + 1)}
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center ring-1 ring-inset transition-all duration-150 rounded-md bg-blue-600 text-white ring-blue-600 hover:bg-blue-700"
                      >
                        <Plus aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </div>
                    <span className="text-sm font-medium text-gray-600 mt-2 tabular-nums">
                      {whatsappQty} {whatsappQty === 1 ? 'number' : 'numbers'}
                    </span>
                  </div>
                </div>
                <p className="text-sm font-medium text-gray-600 mt-1">
                  Each number connects one chatbot to WhatsApp.
                </p>
                <div className="mt-5">
                  <button
                    type="button"
                    disabled={whatsappQty === 0 && whatsappSubscribedQty === 0}
                    onClick={() => {
                      setWhatsappSubscribedQty(whatsappQty);
                      pushToast({
                        title:
                          whatsappQty > 0
                            ? 'WhatsApp addon updated'
                            : 'WhatsApp addon removed',
                        description:
                          whatsappQty > 0
                            ? `${whatsappQty} WhatsApp ${whatsappQty === 1 ? 'number' : 'numbers'} active ($${(whatsappQty * addonRate).toLocaleString()}${rateSuffix}).`
                            : 'WhatsApp addon removed from your plan.',
                        variant: whatsappQty > 0 ? 'success' : 'default',
                      });
                    }}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 bg-blue-600 text-sm font-semibold text-white shadow-sm transition-all duration-150 rounded-lg px-3 py-2.5 hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                  >
                    {whatsappSubscribedQty > 0 &&
                    whatsappSubscribedQty === whatsappQty
                      ? `Subscribed (${whatsappQty})`
                      : `Subscribe ( $${(whatsappQty * addonRate).toLocaleString()}${rateSuffix} )`}
                  </button>
                </div>
              </div>
            </div>

            {/* Addon 3: Extra Messages */}
            <div className="bg-blue-50 shadow-sm transition-all duration-150 rounded-xl border border-blue-200 hover:shadow-md">
              <div className="p-6">
                <div className="flex items-start gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-semibold leading-tight text-gray-900">
                      Extra Messages (Addon)
                    </p>
                    <p className="text-sm font-medium text-gray-500 mt-1 tabular-nums">
                      ${(extraMsgQty * extraMsgRate).toLocaleString()}
                      {rateSuffix} to get {(extraMsgQty * 5000).toLocaleString()}{' '}
                      extra messages every month.
                    </p>
                  </div>
                  <div className="flex flex-col items-end">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        disabled={extraMsgQty <= 0}
                        onClick={() => setExtraMsgQty((q) => Math.max(0, q - 1))}
                        className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center ring-1 ring-inset transition-all duration-150 rounded-md disabled:cursor-not-allowed ${
                          extraMsgQty <= 0
                            ? 'bg-white text-gray-400 ring-gray-300 hover:bg-gray-100'
                            : 'bg-blue-600 text-white ring-blue-600 hover:bg-blue-700'
                        }`}
                      >
                        <Minus aria-hidden="true" className="h-4 w-4" />
                      </button>
                      <div className="inline-flex h-7 w-7 items-center justify-center text-sm font-medium text-gray-900 tabular-nums">
                        {extraMsgQty}
                      </div>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => setExtraMsgQty((q) => q + 1)}
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center ring-1 ring-inset transition-all duration-150 rounded-md bg-blue-600 text-white ring-blue-600 hover:bg-blue-700"
                      >
                        <Plus aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </div>
                    <span className="text-sm font-medium text-gray-600 mt-2 tabular-nums">
                      {(extraMsgQty * 5000).toLocaleString()} messages
                    </span>
                  </div>
                </div>
                <p className="text-sm font-medium text-gray-600 mt-1">
                  Each one adds 5,000 messages a month. For one busy month, add it now and remove it before your renewal date.
                </p>
                <div className="mt-5">
                  <button
                    type="button"
                    disabled={extraMsgQty === 0 && extraMsgSubscribedQty === 0}
                    onClick={() => {
                      setExtraMsgSubscribedQty(extraMsgQty);
                      pushToast({
                        title:
                          extraMsgQty > 0
                            ? 'Extra messages addon updated'
                            : 'Extra messages addon removed',
                        description:
                          extraMsgQty > 0
                            ? `+${(extraMsgQty * 5000).toLocaleString()} messages/month added ($${(extraMsgQty * extraMsgRate).toLocaleString()}${rateSuffix}).`
                            : 'Extra messages addon removed.',
                        variant: extraMsgQty > 0 ? 'success' : 'default',
                      });
                    }}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 bg-blue-600 text-sm font-semibold text-white shadow-sm transition-all duration-150 rounded-lg px-3 py-2.5 hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                  >
                    {extraMsgSubscribedQty > 0 &&
                    extraMsgSubscribedQty === extraMsgQty
                      ? `Subscribed (+${(extraMsgQty * 5000).toLocaleString()}/mo)`
                      : `Subscribe ( $${(extraMsgQty * extraMsgRate).toLocaleString()}${rateSuffix} )`}
                  </button>
                </div>
              </div>
            </div>

            {/* Addon 4: AI Email Support */}
            <div className="bg-blue-50 shadow-sm transition-all duration-150 rounded-xl border border-blue-200 hover:shadow-md">
              <div className="p-6">
                <div className="flex items-start gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-semibold leading-tight text-gray-900">
                      AI Email Support (Addon)
                    </p>
                    <p className="text-sm font-medium text-gray-500 mt-1">
                      ${addonRate}
                      {rateSuffix} for 1 email inbox.
                    </p>
                  </div>
                  <div className="flex flex-col items-end">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        disabled={emailAddonQty <= 0}
                        onClick={() => setEmailAddonQty((q) => Math.max(0, q - 1))}
                        className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center ring-1 ring-inset transition-all duration-150 rounded-md disabled:cursor-not-allowed ${
                          emailAddonQty <= 0
                            ? 'bg-white text-gray-400 ring-gray-300 hover:bg-gray-100'
                            : 'bg-blue-600 text-white ring-blue-600 hover:bg-blue-700'
                        }`}
                      >
                        <Minus aria-hidden="true" className="h-4 w-4" />
                      </button>
                      <div className="inline-flex h-7 w-7 items-center justify-center text-sm font-medium text-gray-900 tabular-nums">
                        {emailAddonQty}
                      </div>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => setEmailAddonQty((q) => q + 1)}
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center ring-1 ring-inset transition-all duration-150 rounded-md bg-blue-600 text-white ring-blue-600 hover:bg-blue-700"
                      >
                        <Plus aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </div>
                    <span className="text-sm font-medium text-gray-600 mt-2 tabular-nums">
                      {emailAddonQty} {emailAddonQty === 1 ? 'inbox' : 'inboxes'}
                    </span>
                  </div>
                </div>
                <p className="text-sm font-medium text-gray-600 mt-1">
                  Each email inbox gives a chatbot its own email address. The chatbot answers your customers&apos; emails, or drafts replies for your team to approve.
                </p>
                <div className="mt-5">
                  <button
                    type="button"
                    disabled={emailAddonQty === 0 && emailAddonSubscribedQty === 0}
                    onClick={() => {
                      setEmailAddonSubscribedQty(emailAddonQty);
                      pushToast({
                        title:
                          emailAddonQty > 0
                            ? 'AI Email Support addon updated'
                            : 'AI Email Support addon removed',
                        description:
                          emailAddonQty > 0
                            ? `${emailAddonQty} email ${emailAddonQty === 1 ? 'inbox' : 'inboxes'} active ($${(emailAddonQty * addonRate).toLocaleString()}${rateSuffix}).`
                            : 'AI Email Support addon removed.',
                        variant: emailAddonQty > 0 ? 'success' : 'default',
                      });
                    }}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 bg-blue-600 text-sm font-semibold text-white shadow-sm transition-all duration-150 rounded-lg px-3 py-2.5 hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                  >
                    {emailAddonSubscribedQty > 0 &&
                    emailAddonSubscribedQty === emailAddonQty
                      ? `Subscribed (${emailAddonQty})`
                      : `Subscribe ( $${(emailAddonQty * addonRate).toLocaleString()}${rateSuffix} )`}
                  </button>
                </div>
              </div>
            </div>

            {/* Danger Zone: Cancel Subscription */}
            <div className="bg-white shadow-sm transition-all duration-150 rounded-xl border border-gray-200 hover:shadow-md">
              <div className="p-6">
                <div className="space-y-3">
                  <span className="bg-red-50 text-xs font-semibold text-red-600 ring-1 ring-inset ring-red-200 rounded-md px-2 py-1">
                    Danger Zone
                  </span>
                  <div className="space-y-1">
                    <h2 className="text-lg font-semibold text-gray-950">
                      Cancel Subscription
                    </h2>
                    <p className="text-sm font-normal text-gray-500">
                      If you cancel, your subscription will end immediately and all your chatbots will stop responding.
                    </p>
                  </div>
                </div>
                <div className="mt-5">
                  <button
                    type="button"
                    disabled={subscriptionStatus === 'canceled'}
                    onClick={() => setCancelTarget('subscription')}
                    className="inline-flex cursor-pointer items-center justify-center gap-2 bg-white text-sm font-semibold text-red-600 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-lg px-3 py-2.5 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {subscriptionStatus === 'canceled'
                      ? 'Subscription Canceled'
                      : 'Cancel Subscription'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Account Usage */}
          <div className="space-y-5">
            <div className="space-y-5">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-gray-950">
                  Your Account Usage
                </h2>
                <p className="text-sm font-normal text-gray-500">
                  Resets on Jan 1st, 2027
                </p>
              </div>

              {/* Model Quota Split Form */}
              <form
                onSubmit={handleSaveQuota}
                className="relative shadow-lg rounded-xl border border-gray-200 p-6 sm:p-8 bg-white"
              >
                <div className="bg-white shadow-sm rounded-xl border border-gray-200 p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-gray-900">
                      GPT-4.1
                    </span>
                    <span className="text-sm font-semibold text-gray-900">
                      GPT-4.1-mini
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    aria-label="Percentage of quota spent on GPT-4.1-mini"
                    value={quotaShare}
                    onChange={(e) => setQuotaShare(Number(e.target.value))}
                    className="h-2 w-full cursor-pointer appearance-none bg-gray-200 mt-3 rounded-full disabled:cursor-not-allowed [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:bg-blue-600 [&::-moz-range-thumb]:shadow-md [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:bg-blue-600 [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:rounded-full"
                  />
                  <div className="flex items-center justify-between text-xs font-medium text-gray-500 mt-2 tabular-nums">
                    <span>{100 - quotaShare}% GPT-4.1</span>
                    <span>{quotaShare}% GPT-4.1-mini</span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 mt-6 sm:grid-cols-2">
                    <div className="rounded-lg border px-3 py-3 border-gray-200 bg-gray-50">
                      <div className="font-display text-lg font-bold text-gray-900 tabular-nums">
                        {primaryUsed.toLocaleString()} / {primaryQuota.toLocaleString()}
                      </div>
                      <div className="text-xs font-medium text-gray-600 mt-0.5">
                        GPT-4.1 messages
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <div className="relative h-1.5 w-full overflow-hidden bg-gray-200 rounded-full">
                          <div
                            className="absolute inset-y-0 left-0 rounded-full bg-blue-600"
                            style={{ width: `${primaryUsedPercent}%` }}
                          />
                        </div>
                        <span className="shrink-0 text-xs font-medium text-gray-600 tabular-nums">
                          {primaryUsedPercent}%
                        </span>
                      </div>
                    </div>

                    <div className="rounded-lg border px-3 py-3 border-gray-200 bg-gray-50">
                      <div className="font-display text-lg font-bold text-gray-900 tabular-nums">
                        {miniUsed.toLocaleString()} / {miniQuota.toLocaleString()}
                      </div>
                      <div className="text-xs font-medium text-gray-600 mt-0.5">
                        GPT-4.1-mini messages
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <div className="relative h-1.5 w-full overflow-hidden bg-gray-200 rounded-full">
                          <div
                            className="absolute inset-y-0 left-0 rounded-full bg-blue-600"
                            style={{ width: `${miniUsedPercent}%` }}
                          />
                        </div>
                        <span className="shrink-0 text-xs font-medium text-gray-600 tabular-nums">
                          {miniUsedPercent}%
                        </span>
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <div className="rounded-lg border px-3 py-3 border-blue-200 bg-blue-50">
                        <div className="font-display text-lg font-bold text-blue-700 tabular-nums">
                          {totalUsed.toLocaleString()} / {totalQuota.toLocaleString()}
                        </div>
                        <div className="text-xs font-medium text-gray-600 mt-0.5">
                          Total messages
                        </div>
                        <div className="flex items-center gap-2 mt-2">
                          <div className="relative h-1.5 w-full overflow-hidden bg-gray-200 rounded-full">
                            <div
                              className="absolute inset-y-0 left-0 rounded-full bg-blue-600"
                              style={{ width: `${totalUsedPercent}%` }}
                            />
                          </div>
                          <span className="shrink-0 text-xs font-medium text-gray-600 tabular-nums">
                            {totalUsedPercent}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-center mt-6">
                  <button
                    type="submit"
                    disabled={quotaShare === savedQuotaShare}
                    className="inline-flex cursor-pointer items-center justify-center gap-2 bg-blue-600 text-sm font-semibold text-white shadow-sm transition-all duration-150 rounded-lg px-3 py-2.5 hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Save Changes
                  </button>
                </div>
              </form>

              {/* Stacked Usage Cards */}
              <div className="grid grid-cols-1 gap-5">
                {/* Chatbots Usage */}
                <div className="bg-white shadow-sm transition-all duration-150 rounded-xl border border-gray-200 hover:shadow-md">
                  <div className="p-6">
                    <div className="flex items-start gap-3">
                      <Cpu
                        aria-hidden="true"
                        className="h-8 w-8 shrink-0 text-blue-600"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-medium text-gray-600">
                            Chatbots Usage
                          </p>
                        </div>
                        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 mt-1">
                          <p className="flex-1 text-3xl font-bold text-gray-900 tabular-nums">
                            {chatbotsCount} / {maxChatbots}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 mt-4">
                      <div className="relative h-2 w-full overflow-hidden bg-gray-200 rounded-full">
                        <div
                          className="absolute inset-y-0 left-0 rounded-full bg-blue-600"
                          style={{ width: `${chatbotsPercent}%` }}
                        />
                      </div>
                      <span className="inline-block shrink-0 text-sm font-medium text-gray-950 tabular-nums">
                        {chatbotsPercent}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Pages Usage */}
                <div className="bg-white shadow-sm transition-all duration-150 rounded-xl border border-gray-200 hover:shadow-md">
                  <div className="p-6">
                    <div className="flex items-start gap-3">
                      <BookOpen
                        aria-hidden="true"
                        className="h-8 w-8 shrink-0 text-blue-600"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-medium text-gray-600">
                            Pages Usage
                          </p>
                          <div className="group/info relative shrink-0">
                            <button
                              type="button"
                              aria-label="A page represents 2,500 cleaned characters of content from your sources. Each webpage, document, or content unit is divided into pages based on this measurement."
                              className="cursor-pointer p-1"
                            >
                              <HelpCircle
                                aria-hidden="true"
                                className="h-4 w-4 text-gray-400 group-hover/info:text-gray-600"
                              />
                            </button>
                            <div className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 w-64 -translate-x-1/2 scale-95 rounded-lg bg-gray-900 px-3 py-2 text-xs font-medium text-white opacity-0 shadow-lg transition-all duration-150 group-hover/info:scale-100 group-hover/info:opacity-100 group-focus-within/info:scale-100 group-focus-within/info:opacity-100">
                              A page represents 2,500 cleaned characters of content from your sources. Each webpage, document, or content unit is divided into pages based on this measurement.
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 mt-1">
                          <p className="flex-1 text-3xl font-bold text-gray-900 tabular-nums">
                            {pagesCount.toLocaleString()} / {maxPagesLabel}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 mt-4">
                      <div className="relative h-2 w-full overflow-hidden bg-gray-200 rounded-full">
                        <div
                          className="absolute inset-y-0 left-0 rounded-full bg-blue-600"
                          style={{ width: `${pagesPercent}%` }}
                        />
                      </div>
                      <span className="inline-block shrink-0 text-sm font-medium text-gray-950 tabular-nums">
                        {pagesPercent}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Members Usage */}
                <div className="bg-white shadow-sm transition-all duration-150 rounded-xl border border-gray-200 hover:shadow-md">
                  <div className="p-6">
                    <div className="flex items-start gap-3">
                      <Users
                        aria-hidden="true"
                        className="h-8 w-8 shrink-0 text-blue-600"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-medium text-gray-600">
                            Members Usage
                          </p>
                        </div>
                        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 mt-1">
                          <p className="flex-1 text-3xl font-bold text-gray-900 tabular-nums">
                            {membersCount} / {maxMembers}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 mt-4">
                      <div className="relative h-2 w-full overflow-hidden bg-gray-200 rounded-full">
                        <div
                          className="absolute inset-y-0 left-0 rounded-full bg-blue-600"
                          style={{ width: `${membersPercent}%` }}
                        />
                      </div>
                      <span className="inline-block shrink-0 text-sm font-medium text-gray-950 tabular-nums">
                        {membersPercent}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <hr className="border-gray-200" />

        {/* Billing History */}
        <div className="space-y-5">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-gray-950">Billing History</h2>
            <p className="text-sm font-normal text-gray-500">
              You can find the receipts of all of your transactions here.
            </p>
          </div>
          <div className="flow-root">
            <div className="overflow-x-auto -mx-px sm:-mx-6 lg:-mx-8">
              <div className="inline-block min-w-full align-middle py-2 sm:px-6 lg:px-8">
                <div className="overflow-hidden shadow ring-1 ring-gray-200 rounded-lg bg-white">
                  <table className="min-w-full divide-gray-200 divide-y">
                    <thead>
                      <tr>
                        <th
                          scope="col"
                          className="whitespace-nowrap text-xs font-medium uppercase tracking-wide text-gray-500 px-4 py-3 text-left"
                        >
                          Invoice
                        </th>
                        <th scope="col" className="relative w-24 px-4 py-3">
                          <span className="sr-only">Actions</span>
                        </th>
                        <th
                          scope="col"
                          className="hidden whitespace-nowrap text-xs font-medium uppercase tracking-wide text-gray-500 px-4 py-3 text-left sm:table-cell"
                        >
                          Amount
                        </th>
                        <th
                          scope="col"
                          className="hidden whitespace-nowrap text-xs font-medium uppercase tracking-wide text-gray-500 px-4 py-3 text-left sm:table-cell"
                        >
                          Payment Method
                        </th>
                        <th
                          scope="col"
                          className="hidden whitespace-nowrap text-xs font-medium uppercase tracking-wide text-gray-500 px-4 py-3 text-left sm:table-cell"
                        >
                          Date Paid
                        </th>
                        <th
                          scope="col"
                          className="hidden whitespace-nowrap text-xs font-medium uppercase tracking-wide text-gray-500 px-4 py-3 text-left sm:table-cell"
                        >
                          Product(s)
                        </th>
                        <th
                          scope="col"
                          className="hidden whitespace-nowrap text-xs font-medium uppercase tracking-wide text-gray-500 px-4 py-3 text-left sm:table-cell"
                        >
                          Payment Status
                        </th>
                        <th
                          scope="col"
                          className="hidden whitespace-nowrap text-xs font-medium uppercase tracking-wide text-gray-500 px-4 py-3 text-left sm:table-cell"
                        >
                          Subscription Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-gray-200 bg-white divide-y">
                      {billingHistoryRows.map((row) => (
                        <tr key={row.id}>
                          <td className="whitespace-nowrap text-sm font-semibold text-gray-900 p-4 tabular-nums">
                            {row.id}
                            <div className="flex flex-col items-start font-normal mt-2 space-y-3 sm:hidden">
                              <div className="flex items-center gap-2">
                                <span>{row.datePaid}</span>
                                <span>•</span>
                                <span>{row.amount}</span>
                              </div>
                              <div className="flex flex-col space-y-3">
                                <p>
                                  {row.product}
                                  <span className="block text-xs font-medium text-gray-500">
                                    {row.cycle}
                                  </span>
                                </p>
                              </div>
                              <span className="inline-flex items-center text-xs font-medium ring-1 ring-inset rounded-lg px-2 py-1 bg-green-50 text-green-600 ring-green-600/20">
                                {row.paymentStatus}
                              </span>
                            </div>
                          </td>
                          <td className="relative whitespace-nowrap p-4">
                            <div className="flex items-center justify-start gap-6">
                              <div className="group relative z-10 flex items-center">
                                <button
                                  type="button"
                                  onClick={() => handleDownloadInvoice(row)}
                                  className="inline-flex cursor-pointer items-center justify-center text-gray-500 transition-all duration-150 -m-1.5 rounded-lg p-1.5 hover:bg-gray-100 hover:text-blue-600 focus:bg-gray-100 focus:text-blue-600"
                                >
                                  <span className="sr-only">Download Invoice</span>
                                  <Download aria-hidden="true" className="h-5 w-5" />
                                </button>
                                <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -top-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                                  Download
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="hidden whitespace-nowrap text-sm text-gray-900 p-4 sm:table-cell tabular-nums">
                            {row.amount}
                          </td>
                          <td className="hidden whitespace-nowrap text-sm text-gray-900 p-4 sm:table-cell">
                            {row.method}
                          </td>
                          <td className="hidden whitespace-nowrap text-sm text-gray-900 p-4 sm:table-cell tabular-nums">
                            {row.datePaid}
                          </td>
                          <td className="hidden whitespace-nowrap text-sm text-gray-900 p-4 sm:table-cell">
                            <div className="flex flex-col space-y-3">
                              <p>
                                {row.product}
                                <span className="block text-xs font-medium text-gray-500">
                                  {row.cycle}
                                </span>
                              </p>
                            </div>
                          </td>
                          <td className="hidden whitespace-nowrap text-sm text-gray-900 p-4 sm:table-cell">
                            <span className="inline-flex items-center text-xs font-medium ring-1 ring-inset rounded-lg px-2 py-1 bg-green-50 text-green-600 ring-green-600/20">
                              {row.paymentStatus}
                            </span>
                          </td>
                          <td className="hidden whitespace-nowrap text-sm text-gray-900 p-4 sm:table-cell">
                            <span
                              className={`inline-flex items-center text-xs font-medium ring-1 ring-inset rounded-lg px-2 py-1 ${
                                row.subscriptionStatus === 'Active'
                                  ? 'bg-green-50 text-green-600 ring-green-600/20'
                                  : 'bg-orange-50 text-orange-600 ring-orange-600/20'
                              }`}
                            >
                              {row.subscriptionStatus}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Past Subscriptions */}
        <div className="space-y-5">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-gray-950">
              Past Subscriptions
            </h2>
            <p className="text-sm font-normal text-gray-500">
              You can find the receipts of all of your past transactions here.
            </p>
          </div>
          <div className="flow-root">
            <div className="overflow-x-auto -mx-px sm:-mx-6 lg:-mx-8">
              <div className="inline-block min-w-full align-middle py-2 sm:px-6 lg:px-8">
                <div className="overflow-hidden shadow ring-1 ring-gray-200 rounded-lg bg-white">
                  <table className="min-w-full divide-gray-200 divide-y">
                    <thead>
                      <tr>
                        <th
                          scope="col"
                          className="whitespace-nowrap text-xs font-medium uppercase tracking-wide text-gray-500 px-4 py-3 text-left"
                        >
                          Invoice
                        </th>
                        <th scope="col" className="relative w-24 px-4 py-3">
                          <span className="sr-only">Actions</span>
                        </th>
                        <th
                          scope="col"
                          className="hidden whitespace-nowrap text-xs font-medium uppercase tracking-wide text-gray-500 px-4 py-3 text-left sm:table-cell"
                        >
                          Amount
                        </th>
                        <th
                          scope="col"
                          className="hidden whitespace-nowrap text-xs font-medium uppercase tracking-wide text-gray-500 px-4 py-3 text-left sm:table-cell"
                        >
                          Payment Method
                        </th>
                        <th
                          scope="col"
                          className="hidden whitespace-nowrap text-xs font-medium uppercase tracking-wide text-gray-500 px-4 py-3 text-left sm:table-cell"
                        >
                          Date Paid
                        </th>
                        <th
                          scope="col"
                          className="hidden whitespace-nowrap text-xs font-medium uppercase tracking-wide text-gray-500 px-4 py-3 text-left sm:table-cell"
                        >
                          Product(s)
                        </th>
                        <th
                          scope="col"
                          className="hidden whitespace-nowrap text-xs font-medium uppercase tracking-wide text-gray-500 px-4 py-3 text-left sm:table-cell"
                        >
                          Payment Status
                        </th>
                        <th
                          scope="col"
                          className="hidden whitespace-nowrap text-xs font-medium uppercase tracking-wide text-gray-500 px-4 py-3 text-left sm:table-cell"
                        >
                          Subscription Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-gray-200 bg-white divide-y">
                      {pastSubscriptionsRows.map((row) => (
                        <tr key={row.id}>
                          <td className="whitespace-nowrap text-sm font-semibold text-gray-900 p-4 tabular-nums">
                            {row.id}
                            <div className="flex flex-col items-start font-normal mt-2 space-y-3 sm:hidden">
                              <div className="flex items-center gap-2">
                                <span>{row.datePaid}</span>
                                <span>•</span>
                                <span>{row.amount}</span>
                              </div>
                              <div className="flex flex-col space-y-3">
                                <p>
                                  {row.product}
                                  <span className="block text-xs font-medium text-gray-500">
                                    {row.cycle}
                                  </span>
                                </p>
                              </div>
                              <span
                                className={`inline-flex items-center text-xs font-medium ring-1 ring-inset rounded-lg px-2 py-1 ${
                                  row.paymentStatus === 'Completed'
                                    ? 'bg-green-50 text-green-600 ring-green-600/20'
                                    : 'bg-orange-50 text-orange-600 ring-orange-600/20'
                                }`}
                              >
                                {row.paymentStatus}
                              </span>
                            </div>
                          </td>
                          <td className="relative whitespace-nowrap p-4">
                            <div className="flex items-center justify-start gap-6">
                              <div className="group relative z-10 flex items-center">
                                <button
                                  type="button"
                                  onClick={() => handleDownloadInvoice(row)}
                                  className="inline-flex cursor-pointer items-center justify-center text-gray-500 transition-all duration-150 -m-1.5 rounded-lg p-1.5 hover:bg-gray-100 hover:text-blue-600 focus:bg-gray-100 focus:text-blue-600"
                                >
                                  <span className="sr-only">Download Invoice</span>
                                  <Download aria-hidden="true" className="h-5 w-5" />
                                </button>
                                <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -top-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                                  Download
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="hidden whitespace-nowrap text-sm text-gray-900 p-4 sm:table-cell tabular-nums">
                            {row.amount}
                          </td>
                          <td className="hidden whitespace-nowrap text-sm text-gray-900 p-4 sm:table-cell">
                            {row.method}
                          </td>
                          <td className="hidden whitespace-nowrap text-sm text-gray-900 p-4 sm:table-cell tabular-nums">
                            {row.datePaid}
                          </td>
                          <td className="hidden whitespace-nowrap text-sm text-gray-900 p-4 sm:table-cell">
                            <div className="flex flex-col space-y-3">
                              <p>
                                {row.product}
                                <span className="block text-xs font-medium text-gray-500">
                                  {row.cycle}
                                </span>
                              </p>
                            </div>
                          </td>
                          <td className="hidden whitespace-nowrap text-sm text-gray-900 p-4 sm:table-cell">
                            <span
                              className={`inline-flex items-center text-xs font-medium ring-1 ring-inset rounded-lg px-2 py-1 ${
                                row.paymentStatus === 'Completed'
                                  ? 'bg-green-50 text-green-600 ring-green-600/20'
                                  : 'bg-orange-50 text-orange-600 ring-orange-600/20'
                              }`}
                            >
                              {row.paymentStatus}
                            </span>
                          </td>
                          <td className="hidden whitespace-nowrap text-sm text-gray-900 p-4 sm:table-cell">
                            <span className="inline-flex items-center text-xs font-medium ring-1 ring-inset rounded-lg px-2 py-1 bg-orange-50 text-orange-600 ring-orange-600/20">
                              {row.subscriptionStatus}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Business Details Card */}
        <div className="bg-white shadow-xs rounded-lg border border-gray-200 p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-950">
                Business details
              </h2>
              <p className="text-sm font-normal text-gray-500 mt-1">
                Shown on your invoices. Add your company name and tax ID if this subscription belongs to a business.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setCompanyNameInput(businessDetails?.companyName || '');
                setTaxIdInput(businessDetails?.taxId || '');
                setBusinessModalOpen(true);
              }}
              className="shrink-0 cursor-pointer bg-white text-sm font-semibold text-gray-700 shadow-xs transition-all duration-150 rounded-lg border border-gray-300 px-3 py-2 hover:bg-gray-50"
            >
              {businessDetails ? 'Edit business' : 'Add business'}
            </button>
          </div>
          {businessDetails ? (
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-700">
              <span className="font-semibold text-gray-900">
                {businessDetails.companyName}
              </span>
              {businessDetails.taxId && (
                <span className="text-gray-500">
                  Tax ID: {businessDetails.taxId}
                </span>
              )}
            </div>
          ) : (
            <p className="text-sm font-normal text-gray-500 mt-4">
              No business attached to this subscription.
            </p>
          )}
        </div>

        {/* Delete Account Card */}
        <div className="bg-white shadow-xs mt-10 rounded-lg border border-red-300 p-5">
          <h2 className="text-lg font-semibold text-red-700">Delete account</h2>
          <p className="text-sm font-normal text-gray-500 mt-1">
            Permanently deletes your account: every chatbot, its trained content and files, conversations, leads, your profile, and your contact on our email providers. Billing records are retained as required by tax law. This cannot be undone. If you have an active subscription, cancel it first.
          </p>
          <button
            type="button"
            onClick={() => setDeleteModalOpen(true)}
            className="bg-white cursor-pointer text-sm font-semibold text-red-700 shadow-xs transition-all duration-150 mt-4 rounded-lg border border-red-300 px-3 py-2.5 hover:bg-red-50"
          >
            Delete account…
          </button>
        </div>
      </div>

      {/* Change Plan Modal */}
      {changePlanOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="change-plan-title"
        >
          <div className="relative w-full max-w-4xl overflow-hidden rounded-2xl bg-white p-6 shadow-xl sm:p-8">
            <button
              type="button"
              onClick={() => setChangePlanOpen(false)}
              aria-label="Close plan modal"
              className="absolute right-5 top-5 cursor-pointer rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex flex-col justify-between gap-4 pr-8 sm:flex-row sm:items-end">
              <div>
                <h2
                  id="change-plan-title"
                  className="text-xl font-bold text-gray-900"
                >
                  Change your plan
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Choose a Cadence tier and billing cadence for{' '}
                  {activeWorkspace?.name || 'your workspace'}.
                </p>
              </div>
              <div className="inline-flex items-center gap-1 self-start rounded-xl border border-gray-200 bg-gray-100 p-1">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    billingCycle === 'monthly'
                      ? 'bg-white text-blue-600 shadow-xs'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('yearly')}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    billingCycle === 'yearly'
                      ? 'bg-white text-blue-600 shadow-xs'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Yearly (Save 20%)
                </button>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
              {PRICING_TIERS.map((tier) => {
                const isCurrent =
                  currentPlanName === tier.id &&
                  user?.planSelected &&
                  subscriptionStatus !== 'canceled' &&
                  effectiveBillingCycle === billingCycle;
                const displayPrice =
                  billingCycle === 'yearly' ? tier.yearlyPrice : tier.monthlyPrice;

                return (
                  <div
                    key={tier.id}
                    className={`flex flex-col justify-between rounded-xl border p-5 ${
                      tier.featured
                        ? 'border-blue-600 bg-blue-50/30 ring-1 ring-blue-600/15'
                        : 'border-gray-200 bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-medium text-gray-500">
                          {tier.audience}
                        </p>
                        {isCurrent && (
                          <span className="text-xs font-semibold text-emerald-700">
                            Current
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 text-lg font-bold text-gray-950">
                        {tier.name}
                      </h3>
                      <div className="mt-3 flex items-baseline gap-1">
                        <span className="text-2xl font-bold text-gray-950 tabular-nums">
                          {displayPrice}
                        </span>
                        {tier.unit && (
                          <span className="text-xs font-medium text-gray-500">
                            {tier.unit}
                          </span>
                        )}
                      </div>
                      <ul className="mt-4 space-y-2 text-xs text-gray-700">
                        {tier.limits.map((lim) => (
                          <li key={lim} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                            <span>{lim}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      disabled={selectingTier !== null || isCurrent}
                      onClick={() => handleSelectWorkspacePlan(tier)}
                      className={`mt-5 w-full cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold transition-colors disabled:cursor-default disabled:opacity-60 ${
                        isCurrent
                          ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                          : tier.featured
                            ? 'bg-blue-600 text-white hover:bg-blue-700'
                            : 'border border-gray-300 bg-white text-gray-900 hover:bg-gray-50'
                      }`}
                    >
                      {selectingTier === tier.id
                        ? 'Updating...'
                        : isCurrent
                          ? 'Active Plan'
                          : `Select ${tier.name}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Update Payment Method Modal */}
      {paymentModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="payment-modal-title"
        >
          <form
            onSubmit={handleUpdatePaymentMethod}
            className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <button
              type="button"
              onClick={() => setPaymentModalOpen(false)}
              aria-label="Close payment modal"
              className="absolute right-4 top-4 cursor-pointer rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <CreditCard className="h-5 w-5" />
              </div>
              <div>
                <h2
                  id="payment-modal-title"
                  className="text-lg font-bold text-gray-900"
                >
                  Update Payment Method
                </h2>
                <p className="text-xs text-gray-500">
                  Current card: {paymentCard.brand} •••• {paymentCard.last4} ({paymentCard.expiry})
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="card-number"
                  className="block text-sm font-medium text-gray-900"
                >
                  Card number
                </label>
                <input
                  id="card-number"
                  type="text"
                  inputMode="numeric"
                  placeholder="•••• •••• •••• 4242"
                  value={cardInputNumber}
                  onChange={(e) => setCardInputNumber(e.target.value)}
                  className="mt-1.5 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-xs focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
              <div>
                <label
                  htmlFor="card-expiry"
                  className="block text-sm font-medium text-gray-900"
                >
                  Expiry (MM/YY)
                </label>
                <input
                  id="card-expiry"
                  type="text"
                  placeholder="12/28"
                  value={cardInputExpiry}
                  onChange={(e) => setCardInputExpiry(e.target.value)}
                  className="mt-1.5 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-xs focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPaymentModalOpen(false)}
                className="cursor-pointer rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
              >
                Save Card
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Business Details Modal */}
      {businessModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="business-modal-title"
        >
          <form
            onSubmit={handleSaveBusinessDetails}
            className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <button
              type="button"
              onClick={() => setBusinessModalOpen(false)}
              aria-label="Close business details modal"
              className="absolute right-4 top-4 cursor-pointer rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h2
                  id="business-modal-title"
                  className="text-lg font-bold text-gray-900"
                >
                  Business details
                </h2>
                <p className="text-xs text-gray-500">
                  Shown on your downloadable Cadence invoices.
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="business-company"
                  className="block text-sm font-medium text-gray-900"
                >
                  Company name
                </label>
                <input
                  id="business-company"
                  type="text"
                  placeholder="Acme Inc."
                  value={companyNameInput}
                  onChange={(e) => setCompanyNameInput(e.target.value)}
                  className="mt-1.5 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-xs focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
              <div>
                <label
                  htmlFor="business-tax-id"
                  className="block text-sm font-medium text-gray-900"
                >
                  Tax / VAT ID (optional)
                </label>
                <input
                  id="business-tax-id"
                  type="text"
                  placeholder="US-123456789"
                  value={taxIdInput}
                  onChange={(e) => setTaxIdInput(e.target.value)}
                  className="mt-1.5 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-xs focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setBusinessModalOpen(false)}
                className="cursor-pointer rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
              >
                Save Business
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Cancel Trial / Subscription Dialog */}
      <ConfirmDialog
        open={cancelTarget !== null}
        title={
          cancelTarget === 'trial'
            ? 'Cancel your free trial?'
            : 'Cancel your subscription?'
        }
        description="Your subscription will end immediately and your chatbots will stop responding until you reactivate a plan."
        confirmLabel={
          cancelTarget === 'trial' ? 'Cancel Trial' : 'Cancel Subscription'
        }
        destructive
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />

      {/* Delete Account Dialog */}
      <ConfirmDialog
        open={deleteModalOpen}
        title="Permanently delete account?"
        description="This will delete your account, chatbots, trained content, conversations, and leads. Billing records are retained as required by tax law."
        confirmLabel="Delete Account"
        destructive
        onConfirm={() => {
          setDeleteModalOpen(false);
          pushToast({
            title: 'Account deletion requested',
            description:
              'Please cancel any active subscription before permanent removal.',
            variant: 'error',
          });
        }}
        onCancel={() => setDeleteModalOpen(false)}
      />
    </div>
  );
}
