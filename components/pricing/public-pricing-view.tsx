'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  Building2,
  CreditCard,
  KeyRound,
  Layers,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { BillingCycle } from '@/lib/types';
import { TrustedCaseStudiesSection } from '@/components/landing/trusted-case-studies-section';
import {
  COMPARISON_CATEGORIES,
  MatrixCellValue,
  PLAN_ADDONS,
  PRICING_FAQS,
  PUBLIC_PLAN_CARDS,
} from './pricing-data';
import {
  AddOnIcon,
  CreditsStackIcon,
  MatrixIncludedCheck,
  PricingFeatureIcon,
  SecurityBadgeArt,
} from './pricing-icons';

interface LogoItem {
  name: string;
  href?: string;
  ariaLabel?: string;
  monoSrc: string;
  colorSrc: string;
  width: number;
  height: number;
  imgClassName: string;
}

const LOGO_ROW_1: LogoItem[] = [
  {
    name: 'Citizen',
    href: '/customers/citizen-watch',
    ariaLabel: 'Read the Citizen customer story',
    monoSrc: '/images/logos/citizen-mono.3opf-81mj9syr.svg',
    colorSrc: '/images/logos/citizen.2tjvfitlx6btn.svg',
    width: 108,
    height: 20,
    imgClassName: 'h-5 w-auto max-w-[120px] object-contain',
  },
  {
    name: 'Dolby',
    monoSrc: '/images/logos/dolby-mono.0oghom3_1ap9l.svg',
    colorSrc: '/images/logos/dolby.07u0y3thqr9ha.svg',
    width: 107,
    height: 27,
    imgClassName: 'h-[27px] w-auto max-w-[120px] object-contain',
  },
  {
    name: 'Opal',
    href: '/customers/opal',
    ariaLabel: 'Read the Opal customer story',
    monoSrc: '/images/logos/opal-mono.0bjcu4a63qfwd.svg',
    colorSrc: '/images/logos/opal.0gla976v21ueh.svg',
    width: 60,
    height: 27,
    imgClassName: 'h-[26px] w-auto max-w-[120px] object-contain',
  },
  {
    name: 'Brevo',
    monoSrc: '/images/logos/brevo-mono.0y5r73kw9bi3d.svg',
    colorSrc: '/images/logos/brevo.06eaqjs2vtzv2.svg',
    width: 81,
    height: 24,
    imgClassName: 'h-6 w-auto max-w-[120px] object-contain',
  },
  {
    name: 'Firecrawl',
    href: '/customers/firecrawl',
    ariaLabel: 'Read the Firecrawl customer story',
    monoSrc: '/images/logos/firecrawl-mono.3vypa3p812f5r.svg',
    colorSrc: '/images/logos/firecrawl.1tgh2848qt_cc.svg',
    width: 110,
    height: 26,
    imgClassName: 'h-8 w-auto max-w-[120px] object-contain',
  },
];

const LOGO_ROW_2: LogoItem[] = [
  {
    name: 'Sage',
    monoSrc: '/images/logos/sage-mono.1gw5yo4kmvvik.svg',
    colorSrc: '/images/logos/sage.127tkp_uokj61.svg',
    width: 74,
    height: 41,
    imgClassName: 'h-[41px] w-auto max-w-[120px] object-contain',
  },
  {
    name: 'Thotis',
    href: '/customers/thotis-media',
    ariaLabel: 'Read the Thotis customer story',
    monoSrc: '/images/logos/thotis-mono.2y6jb62ig22qa.svg',
    colorSrc: '/images/logos/thotis.3ilejram4-ywj.svg',
    width: 93,
    height: 19,
    imgClassName: 'h-[42px] w-auto max-w-[120px] object-contain',
  },
  {
    name: 'Bridgestone',
    monoSrc: '/images/logos/bridgestone-mono.1d--hqw981bu9.svg',
    colorSrc: '/images/logos/bridgestone.2xfl9t2ekfci2.svg',
    width: 121,
    height: 15,
    imgClassName: 'h-[15px] w-auto max-w-[121px] object-contain',
  },
  {
    name: 'Republic of Slovenia',
    href: '/customers/furs',
    ariaLabel: 'Read the FURS customer story',
    monoSrc: '/images/logos/republic-of-slovenia-mono.25s0tyug7rex6.svg',
    colorSrc: '/images/logos/republic-of-slovenia.3zjj0a1gafe39.svg',
    width: 122,
    height: 34,
    imgClassName: 'h-[34px] w-auto max-w-[120px] object-contain',
  },
  {
    name: 'Siae',
    monoSrc: '/images/logos/siae-mono.15_g86ayadqr7.svg',
    colorSrc: '/images/logos/siae.3u1ofaub6ifyb.svg',
    width: 72,
    height: 39,
    imgClassName: 'h-[38px] w-auto max-w-[120px] object-contain',
  },
];

const LOGO_ROW_3: LogoItem[] = [
  {
    name: 'Department of Statistics Malaysia',
    href: '/customers/dosm',
    ariaLabel: 'Read the Department of Statistics Malaysia customer story',
    monoSrc: '/images/logos/department-of-statistics-malaysia-mono.36j-n_m-gofvt.svg',
    colorSrc: '/images/logos/department-of-statistics-malaysia.1f34rai0yvc3q.svg',
    width: 110,
    height: 40,
    imgClassName: 'h-12 w-auto max-w-[132px] object-contain',
  },
  {
    name: 'Chuck E. Cheese',
    monoSrc: '/images/logos/chuck-e-cheese-mono.2-zep4fpkw79n.svg',
    colorSrc: '/images/logos/chuck-e-cheese.2y0weoipyn18m.svg',
    width: 85,
    height: 32,
    imgClassName: 'h-8 w-auto max-w-[120px] object-contain',
  },
  {
    name: 'Jumia',
    href: '/customers/jumia',
    ariaLabel: 'Read the Jumia customer story',
    monoSrc: '/images/logos/jumia-mono.3rsdiyd45qp3o.svg',
    colorSrc: '/images/logos/jumia.14vdyr43u4s1h.svg',
    width: 121,
    height: 22,
    imgClassName: 'h-[21px] w-auto max-w-[121px] object-contain',
  },
  {
    name: 'DMK Group',
    monoSrc: '/images/logos/dmk-group-mono.3mthdoy82bh8d.svg',
    colorSrc: '/images/logos/dmk-group.35wqwrdiyrm-5.svg',
    width: 496,
    height: 244,
    imgClassName: 'h-9 w-auto max-w-[120px] object-contain',
  },
  {
    name: 'Aplazo',
    href: '/customers/aplazo',
    ariaLabel: 'Read the Aplazo customer story',
    monoSrc: '/images/logos/aplazo-mono.0e5lfsmuvnfms.svg',
    colorSrc: '/images/logos/aplazo.0v5hbwqiyxe9o.svg',
    width: 122,
    height: 28,
    imgClassName: 'h-7 w-auto max-w-[122px] object-contain',
  },
];

const TABLET_LOGOS = [...LOGO_ROW_1, ...LOGO_ROW_2.slice(0, 4)];
const MOBILE_LOGOS = [...LOGO_ROW_1, LOGO_ROW_2[0]];

function CrosshairDivider({
  hideTopHairline = false,
  withBorderTop = false,
  className = '',
}: {
  hideTopHairline?: boolean;
  withBorderTop?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`mx-auto max-w-[1240px] lg:border-x border-border-subtle-v2 ${
        withBorderTop ? 'border-t' : ''
      } ${className}`}
      aria-hidden="true"
    >
      <div className="relative h-16 lg:h-20">
        {!hideTopHairline && (
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 border-t border-border-subtle-v2" />
        )}
        <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 border-l border-border-subtle-v2" />
        <div className="absolute top-1/2 left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-border-subtle-v2 bg-white" />
      </div>
    </div>
  );
}

function YearlyBillingSwitch({
  id,
  isYearly,
  onToggle,
  compact = false,
}: {
  id: string;
  isYearly: boolean;
  onToggle: () => void;
  compact?: boolean;
}) {
  return (
    <div className="inline-flex items-center gap-2.5">
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={isYearly}
        aria-label="Switch between monthly and yearly billing"
        onClick={onToggle}
        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-transparent p-0.5 shadow-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
          isYearly ? 'bg-blue-600' : 'bg-zinc-300'
        }`}
      >
        <span
          className={`pointer-events-none block size-4 rounded-full bg-white shadow-xs transition-transform ${
            isYearly ? 'translate-x-4' : 'translate-x-0'
          }`}
        />
      </button>
      <label
        htmlFor={id}
        className={`cursor-pointer select-none transition-colors ${
          compact ? 'text-[13px] font-medium' : 'text-desktop-body-m-medium'
        } ${isYearly ? 'text-text-heading-v2' : 'text-text-paragraph-4-v2'}`}
      >
        Yearly
      </label>
      <span className="inline-flex items-center whitespace-nowrap rounded-sm border border-orange-400 px-1.5 py-0.5 text-[12px] font-medium leading-none text-orange-500">
        20% off
      </span>
    </div>
  );
}

function DottedTooltipButton({
  label,
  tooltip,
  id,
  openKey,
  onToggle,
}: {
  label: string;
  tooltip: string;
  id: string;
  openKey: string | null;
  onToggle: (key: string) => void;
}) {
  const isOpen = openKey === id;
  return (
    <span className="relative inline-block">
      <button
        type="button"
        onClick={() => onToggle(id)}
        aria-expanded={isOpen}
        className="cursor-help rounded-sm text-left text-desktop-body-s-medium text-text-paragraph-4-v2 underline decoration-zinc-400 decoration-dotted underline-offset-4 transition-colors hover:text-text-heading-v2 focus-visible:outline-2 focus-visible:outline-text-heading-v2 focus-visible:outline-offset-4"
      >
        {label}
      </button>
      {isOpen && (
        <span
          role="tooltip"
          className="absolute bottom-full left-0 z-40 mb-2 w-60 rounded-lg border border-zinc-200 bg-zinc-950 p-3 text-xs leading-relaxed text-zinc-100 shadow-lg"
        >
          {tooltip}
        </span>
      )}
    </span>
  );
}

function PlusCornerMarker() {
  return (
    <svg
      className="absolute top-1 right-1 text-blue-500/60"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M7.9974 2.66669V13.3334M13.3307 8.00002H2.66406"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CustomerLogoCell({
  item,
  borderClasses,
  enableHoverColor = false,
}: {
  item: LogoItem;
  borderClasses: string;
  enableHoverColor?: boolean;
}) {
  const content = (
    <>
      {item.href && <PlusCornerMarker />}
      <span className="relative flex items-center justify-center">
        <Image
          alt={item.name}
          width={item.width}
          height={item.height}
          src={item.monoSrc}
          referrerPolicy="no-referrer"
          className={`${item.imgClassName} ${
            enableHoverColor ? 'transition-opacity duration-200 ease-out group-hover/cell:opacity-0' : ''
          }`}
        />
        {enableHoverColor && (
          <Image
            alt=""
            aria-hidden="true"
            width={item.width}
            height={item.height}
            src={item.colorSrc}
            referrerPolicy="no-referrer"
            className={`${item.imgClassName} absolute inset-0 m-auto opacity-0 transition-opacity duration-200 ease-out group-hover/cell:opacity-100`}
          />
        )}
      </span>
    </>
  );

  const cellClasses = `group/cell relative flex h-20 flex-1 items-center justify-center border-border-subtle-v2 transition-colors duration-200 ease-out hover:bg-zinc-100/70 ${borderClasses}`;

  if (item.href) {
    return (
      <Link
        href={item.href}
        aria-label={item.ariaLabel || item.name}
        className={`${cellClasses} focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-blue-600`}
      >
        {content}
      </Link>
    );
  }

  return <div className={cellClasses}>{content}</div>;
}

function renderMatrixCell(val: MatrixCellValue) {
  if (val === true) return <MatrixIncludedCheck />;
  if (val === false) {
    return (
      <span className="text-desktop-body-s-medium text-zinc-400" aria-label="Not included">
        -
      </span>
    );
  }
  return <span className="text-desktop-body-s-medium text-text-heading-v2">{val}</span>;
}

interface PublicPricingViewProps {
  billingCycle: BillingCycle;
  onChangeBillingCycle: (cycle: BillingCycle) => void;
}

export function PublicPricingView({
  billingCycle,
  onChangeBillingCycle,
}: PublicPricingViewProps) {
  const [openTooltipKey, setOpenTooltipKey] = useState<string | null>(null);
  const [mobileMatrixPlan, setMobileMatrixPlan] = useState<
    'Hobby' | 'Basic' | 'Business' | 'Enterprise'
  >('Hobby');
  const [openFaqIndices, setOpenFaqIndices] = useState<number[]>([]);

  const isYearly = billingCycle === 'yearly';

  const toggleBillingCycle = () => {
    onChangeBillingCycle(isYearly ? 'monthly' : 'yearly');
  };

  const toggleTooltip = (key: string) => {
    setOpenTooltipKey((prev) => (prev === key ? null : key));
  };

  const toggleFaq = (idx: number) => {
    setOpenFaqIndices((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx],
    );
  };

  const mobileSelectedPlan =
    PUBLIC_PLAN_CARDS.find((p) => p.id === mobileMatrixPlan) || PUBLIC_PLAN_CARDS[0];

  return (
    <div onClick={() => openTooltipKey && setOpenTooltipKey(null)}>
      {/* 1. Pricing Header Section */}
      <section className="w-full overflow-visible bg-white">
        <div className="mx-auto max-w-[1240px] border-b border-border-subtle-v2 lg:border-x">
          <div className="flex flex-col gap-6 px-6 py-11 lg:flex-row lg:items-end lg:justify-between lg:gap-8 lg:px-20 lg:py-20">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-blue-600">
                <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                Simple, transparent pricing
              </div>
              <h1 className="mt-3 text-mobile-h1-medium text-text-heading-v2 max-sm:text-[42px] lg:max-w-[631px] lg:text-desktop-h1-medium">
                Pricing
              </h1>
              <p className="mt-3 max-w-xl text-[16px] leading-[1.55] text-gray-600">
                Start free for 14 days with no credit card required. Scale seamlessly as your customer conversations grow.
              </p>
            </div>
            <div className="shrink-0">
              <YearlyBillingSwitch
                id="hero-yearly-switch"
                isYearly={isYearly}
                onToggle={toggleBillingCycle}
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. 4-Column Connected Pricing Grid */}
      <section className="w-full overflow-visible bg-white">
        <div className="mx-auto max-w-[1240px]">
          <div className="flex flex-col lg:grid lg:grid-cols-4 lg:grid-rows-[auto_auto_auto_1fr]">
            {PUBLIC_PLAN_CARDS.map((plan) => {
              const displayPrice = isYearly ? plan.yearlyPrice : plan.monthlyPrice;
              const trialHref = `/signup?plan=${encodeURIComponent(
                plan.signupTier,
              )}&billing=${encodeURIComponent(billingCycle)}`;
              const PlanIcon =
                plan.id === 'Hobby'
                  ? Sparkles
                  : plan.id === 'Basic'
                    ? Zap
                    : plan.id === 'Business'
                      ? Layers
                      : Building2;

              return (
                <div
                  key={plan.id}
                  onClick={(e) => e.stopPropagation()}
                  className="-mt-px flex min-w-0 flex-1 basis-0 flex-col border border-border-subtle-v2 bg-bg-surface-raised-v2 lg:row-span-4 lg:-ml-px lg:grid lg:grid-rows-subgrid lg:first:ml-0"
                >
                  {/* Top Accent Color Bar */}
                  <div className={`mx-3 mt-3 h-1.5 shrink-0 ${plan.barColorClass}`} />

                  <div className="flex flex-1 flex-col md:flex-row lg:contents">
                    {/* Plan Header, Pricing, & CTA */}
                    <div className="flex shrink-0 flex-col p-3 md:w-1/2 lg:w-auto">
                      <div className="flex flex-col gap-6 p-5 lg:flex-1">
                        <div className="flex flex-col gap-3">
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-2 text-desktop-h7-medium text-text-heading-v2">
                              <PlanIcon className="h-4 w-4 text-blue-600" aria-hidden="true" />
                              {plan.name}
                            </span>
                            {plan.popular && (
                              <span className="inline-flex items-center whitespace-nowrap rounded-full bg-blue-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                                Popular
                              </span>
                            )}
                          </div>

                          <div className="flex flex-col gap-1">
                            <div className="flex items-end gap-2">
                              <span className="text-mobile-h2-medium text-text-heading-v2 tabular-nums">
                                {displayPrice}
                              </span>
                              <div className="flex h-[47px] flex-col justify-center">
                                {plan.isCustom ? (
                                  <span className="text-desktop-body-xs-medium text-text-heading-description-v2">
                                    Custom pricing
                                  </span>
                                ) : (
                                  <>
                                    <span className="text-desktop-body-xs-medium text-text-heading-description-v2">
                                      /month
                                    </span>
                                    <span
                                      className={`text-[12px] leading-[1.3] text-text-paragraph-4-v2 transition-opacity duration-200 ${
                                        isYearly ? 'opacity-100' : 'pointer-events-none opacity-0 select-none'
                                      }`}
                                    >
                                      billed yearly
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>

                            {!plan.isCustom && plan.yearlySavingsLabel && (
                              <span
                                className={`inline-flex w-fit items-center whitespace-nowrap rounded-sm border border-orange-400 px-1.5 py-0.5 text-[12px] font-medium leading-none text-orange-500 transition-opacity duration-200 ${
                                  isYearly ? 'opacity-100' : 'pointer-events-none opacity-0 select-none'
                                }`}
                              >
                                {plan.yearlySavingsLabel}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col gap-4 lg:flex-1 lg:justify-between">
                          <p className="text-desktop-body-s-medium text-text-paragraph-4-v2">
                            {plan.description}
                          </p>
                          <div className="flex items-center gap-2">
                            <CreditsStackIcon className="shrink-0 text-text-paragraph-2-v2" />
                            <span className="text-desktop-body-s-medium text-text-heading-description-v2">
                              {plan.creditsLabel}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col gap-2">
                          {plan.isCustom ? (
                            <Link
                              href="/enterprise#contact"
                              className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[calc(var(--cornerL)*1px)] border border-border-subtle-v2 bg-bg-surface-raised-v2 bg-[image:linear-gradient(0deg,rgba(228,228,231,0)_50%,rgba(228,228,231,0.2)_100%)] px-5 py-3 text-desktop-body-m-medium text-text-heading-v2 shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-colors duration-150 hover:bg-bg-brand-subtler-v2 focus-visible:outline-2 focus-visible:outline-text-heading-v2 focus-visible:outline-offset-2"
                            >
                              {plan.ctaLabel}
                            </Link>
                          ) : (
                            <Link
                              href={trialHref}
                              className={`inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[calc(var(--cornerL)*1px)] px-5 py-3 text-desktop-body-m-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-text-heading-v2 focus-visible:outline-offset-2 ${
                                plan.ctaVariant === 'primary'
                                  ? 'border border-white/20 bg-zinc-900 text-white shadow-[0_1px_2px_rgba(0,0,0,0.12),0_1px_3px_rgba(0,0,0,0.1)] hover:bg-zinc-800'
                                  : 'border border-border-subtle-v2 bg-bg-surface-raised-v2 bg-[image:linear-gradient(0deg,rgba(228,228,231,0)_50%,rgba(228,228,231,0.2)_100%)] text-text-heading-v2 shadow-[0_1px_2px_rgba(0,0,0,0.05)] hover:bg-bg-brand-subtler-v2'
                              }`}
                            >
                              {plan.ctaLabel}
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Hairline Divider */}
                    <div className="border-t border-border-subtle-v2 md:border-t-0 md:border-l lg:border-t lg:border-l-0" />

                    {/* Feature Bullet List */}
                    <div className="flex flex-1 flex-col gap-3 p-8">
                      {plan.featuresHeading && (
                        <p className="text-desktop-body-xs-medium text-zinc-400">
                          {plan.featuresHeading}
                        </p>
                      )}
                      <div className="flex flex-1 flex-col gap-3">
                        {plan.features.map((feat) => {
                          const tipId = `card-${plan.id}-${feat.label}`;
                          return (
                            <div key={feat.label} className="flex items-center gap-2">
                              <PricingFeatureIcon name={feat.icon} />
                              {feat.tooltip ? (
                                <DottedTooltipButton
                                  id={tipId}
                                  label={feat.label}
                                  tooltip={feat.tooltip}
                                  openKey={openTooltipKey}
                                  onToggle={toggleTooltip}
                                />
                              ) : (
                                <span className="text-desktop-body-s-medium text-text-paragraph-4-v2">
                                  {feat.label}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Add-Ons Section */}
      <section className="w-full overflow-visible border-y border-border-subtle-v2 bg-white lg:border-y-0">
        <CrosshairDivider hideTopHairline />
        <div className="mx-auto max-w-[1240px] border-t border-border-subtle-v2 lg:border">
          <div className="flex flex-col gap-10 px-6 py-11 lg:gap-12 lg:px-20 lg:py-20">
            <h2 className="text-balance text-mobile-h2-medium text-text-heading-v2 lg:text-desktop-h3-medium">
              Get more out of your plans
            </h2>

            <div className="-mx-6 md:mx-0 md:border md:border-border-subtle-v2">
              <div className="grid grid-cols-1 md:grid-cols-2">
                {PLAN_ADDONS.map((addon, idx) => {
                  const isTopLeft = idx === 0;
                  const isTopRight = idx === 1;
                  const isBottomLeft = idx === 2;
                  const isBottomRight = idx === 3;

                  const cellBorders = [
                    isTopLeft ? 'border-b border-border-subtle-v2 md:border-r' : '',
                    isTopRight ? 'border-b border-border-subtle-v2' : '',
                    isBottomLeft ? 'border-b border-border-subtle-v2 md:border-b-0 md:border-r' : '',
                    isBottomRight ? '' : '',
                  ].join(' ');

                  return (
                    <div
                      key={addon.id}
                      className={`flex flex-col justify-between gap-8 bg-bg-surface-raised-v2 p-8 ${cellBorders}`}
                    >
                      <div className="flex flex-col gap-3">
                        <AddOnIcon icon={addon.icon} />
                        <h3 className="text-desktop-h6-medium text-text-heading-v2">
                          {addon.title}
                        </h3>
                        <p className="text-desktop-body-s-medium text-text-paragraph-4-v2">
                          {addon.description}
                        </p>
                      </div>

                      <div className="flex items-end justify-between gap-4">
                        <div className="flex items-end gap-2">
                          <span className="text-mobile-h2-medium text-text-heading-v2 tabular-nums">
                            {addon.price}
                          </span>
                          <span className="pb-1 text-desktop-body-xs-medium text-text-heading-description-v2">
                            {addon.unit}
                          </span>
                        </div>
                        <Link
                          href={`/signup?addon=${encodeURIComponent(addon.id)}`}
                          className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[calc(var(--cornerL)*1px)] border border-border-subtle-v2 bg-bg-surface-raised-v2 bg-[image:linear-gradient(0deg,rgba(228,228,231,0)_50%,rgba(228,228,231,0.2)_100%)] px-4 py-2 text-desktop-body-m-medium text-text-heading-v2 shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-colors duration-150 hover:bg-bg-brand-subtler-v2 focus-visible:outline-2 focus-visible:outline-text-heading-v2 focus-visible:outline-offset-2"
                        >
                          Get add-on
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Enterprise Logo Wall */}
      <section className="w-full overflow-visible border-y border-border-subtle-v2 bg-white lg:border-y-0">
        <div className="mx-auto max-w-[1240px] lg:border-x border-border-subtle-v2">
          <div className="w-full">
            {/* Desktop 5x3 */}
            <div className="relative hidden overflow-hidden lg:block">
              <div className="flex w-full">
                {LOGO_ROW_1.map((item, idx) => (
                  <CustomerLogoCell
                    key={item.name}
                    item={item}
                    enableHoverColor
                    borderClasses={idx < LOGO_ROW_1.length - 1 ? 'border-r border-b' : 'border-b'}
                  />
                ))}
              </div>
              <div className="flex w-full">
                {LOGO_ROW_2.map((item, idx) => (
                  <CustomerLogoCell
                    key={item.name}
                    item={item}
                    enableHoverColor
                    borderClasses={idx < LOGO_ROW_2.length - 1 ? 'border-r border-b' : 'border-b'}
                  />
                ))}
              </div>
              <div className="flex w-full">
                {LOGO_ROW_3.map((item, idx) => (
                  <CustomerLogoCell
                    key={item.name}
                    item={item}
                    enableHoverColor
                    borderClasses={idx < LOGO_ROW_3.length - 1 ? 'border-r' : ''}
                  />
                ))}
              </div>
            </div>

            {/* Mobile 2x3 */}
            <div className="md:hidden">
              {[0, 2, 4].map((startIdx) => (
                <div key={startIdx} className="flex w-full">
                  {MOBILE_LOGOS.slice(startIdx, startIdx + 2).map((item, idx) => (
                    <CustomerLogoCell
                      key={item.name}
                      item={item}
                      borderClasses={idx === 0 ? 'border-r border-b' : 'border-b'}
                    />
                  ))}
                </div>
              ))}
            </div>

            {/* Tablet 3x3 */}
            <div className="hidden md:block lg:hidden">
              {[0, 3, 6].map((startIdx) => (
                <div key={startIdx} className="flex w-full">
                  {TABLET_LOGOS.slice(startIdx, startIdx + 3).map((item, idx) => (
                    <CustomerLogoCell
                      key={item.name}
                      item={item}
                      borderClasses={idx < 2 ? 'border-r border-b' : 'border-b'}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Compare Plans Header + Sticky Comparison Matrix */}
      <section className="w-full overflow-visible bg-white">
        <CrosshairDivider withBorderTop />
        <div className="mx-auto max-w-[1240px] border-t border-border-subtle-v2 lg:border-x">
          <div className="px-6 py-11 lg:px-20 lg:py-20">
            <h2 className="text-balance text-mobile-h2-medium text-text-heading-v2 lg:text-desktop-h3-medium">
              Compare plans
            </h2>
          </div>
        </div>
      </section>

      {/* Mobile Comparison Matrix */}
      <section className="w-full overflow-visible bg-white lg:hidden">
        <div className="mx-auto max-w-[1240px]">
          <div className="flex flex-col border-t border-border-subtle-v2">
            {/* Sticky Mobile Plan Switcher Header */}
            <div className="sticky top-[71px] z-20 border-b border-border-subtle-v2 bg-bg-surface-raised-v2 px-4 py-4">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {PUBLIC_PLAN_CARDS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setMobileMatrixPlan(p.id)}
                        className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                          mobileMatrixPlan === p.id
                            ? 'border-zinc-900 bg-zinc-900 text-white'
                            : 'border-border-subtle-v2 bg-white text-text-paragraph-4-v2 hover:text-text-heading-v2'
                        }`}
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-border-subtle-v2 pt-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-desktop-h7-medium text-text-heading-v2">
                        {mobileSelectedPlan.name}
                      </span>
                      {mobileSelectedPlan.popular && (
                        <span className="rounded-sm bg-zinc-900 px-1.5 py-0.5 text-[11px] font-medium text-white">
                          Popular
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-baseline gap-1.5">
                      <span className="text-2xl font-medium text-text-heading-v2 tabular-nums">
                        {isYearly ? mobileSelectedPlan.yearlyPrice : mobileSelectedPlan.monthlyPrice}
                      </span>
                      <span className="text-xs text-text-paragraph-4-v2">
                        {mobileSelectedPlan.isCustom
                          ? 'Custom pricing'
                          : isYearly
                            ? '/month billed yearly'
                            : '/month'}
                      </span>
                    </div>
                  </div>
                  <YearlyBillingSwitch
                    id="mobile-matrix-yearly-switch"
                    isYearly={isYearly}
                    onToggle={toggleBillingCycle}
                    compact
                  />
                </div>
              </div>
            </div>

            {/* Mobile Categories */}
            <div className="divide-y divide-border-subtle-v2">
              {COMPARISON_CATEGORIES.map((category) => (
                <div key={category.id} className="bg-white">
                  <div className="border-b border-border-subtle-v2 bg-zinc-100/60 px-4 py-3 text-desktop-body-m-medium font-medium text-text-heading-v2">
                    {category.title}
                  </div>
                  <div className="divide-y divide-border-subtle-v2 bg-bg-surface-raised-v2">
                    {category.rows.map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between gap-4 px-4 py-3"
                      >
                        <div className="flex items-center gap-2 text-desktop-body-s-medium text-text-paragraph-4-v2">
                          <span>{row.label}</span>
                          {row.isBeta && (
                            <span className="rounded-sm border border-pink-400 px-1.5 py-0.5 text-[11px] font-medium text-pink-500">
                              Beta
                            </span>
                          )}
                        </div>
                        <div className="shrink-0 text-right">
                          {renderMatrixCell(row.values[mobileMatrixPlan])}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Desktop Sticky Comparison Matrix */}
      <section className="hidden w-full overflow-visible bg-white lg:block">
        <div className="mx-auto max-w-[1240px]">
          <table className="w-full table-fixed border-collapse border border-border-subtle-v2 bg-bg-surface-raised-v2">
            <thead className="sticky top-[71px] z-20 bg-bg-surface-raised-v2 shadow-[0_1px_0_0_#e4e4e7]">
              <tr>
                <th className="w-[26%] border-r border-b border-border-subtle-v2 bg-bg-surface-raised-v2 p-6 text-left align-middle font-normal">
                  <YearlyBillingSwitch
                    id="desktop-matrix-yearly-switch"
                    isYearly={isYearly}
                    onToggle={toggleBillingCycle}
                  />
                </th>

                {PUBLIC_PLAN_CARDS.map((plan) => {
                  const displayPrice = isYearly ? plan.yearlyPrice : plan.monthlyPrice;
                  return (
                    <th
                      key={plan.id}
                      className="w-[18.5%] border-r border-b border-border-subtle-v2 bg-bg-surface-raised-v2 p-3 text-left align-top font-normal last:border-r-0"
                    >
                      <div className={`mb-4 h-1.5 w-full ${plan.barColorClass}`} />
                      <div className="flex flex-col gap-2 px-3 pb-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-desktop-h7-medium text-text-heading-v2">
                            {plan.name}
                          </span>
                          {plan.popular && (
                            <span className="inline-flex items-center rounded-sm bg-zinc-900 px-1.5 py-0.5 text-[11px] font-medium text-white">
                              Popular
                            </span>
                          )}
                        </div>

                        <div className="flex items-end gap-2">
                          <span className="text-[28px] font-medium leading-[1.15] tracking-[-0.03em] text-text-heading-v2 tabular-nums">
                            {displayPrice}
                          </span>
                          <div className="flex flex-col pb-0.5">
                            {plan.isCustom ? (
                              <span className="text-[12px] font-medium text-text-heading-description-v2">
                                Custom pricing
                              </span>
                            ) : (
                              <>
                                <span className="text-[12px] font-medium leading-tight text-text-heading-description-v2">
                                  /month
                                </span>
                                <span
                                  className={`text-[11px] leading-tight text-text-paragraph-4-v2 transition-opacity duration-200 ${
                                    isYearly ? 'opacity-100' : 'opacity-0 select-none'
                                  }`}
                                >
                                  billed yearly
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody>
              {COMPARISON_CATEGORIES.map((category) => (
                <React.Fragment key={category.id}>
                  <tr className="bg-white">
                    <td
                      colSpan={5}
                      className="border-y border-border-subtle-v2 px-6 py-4 text-desktop-body-m-medium font-medium text-text-heading-v2"
                    >
                      {category.title}
                    </td>
                  </tr>
                  {category.rows.map((row) => {
                    const tipId = `matrix-${category.id}-${row.label}`;
                    return (
                      <tr
                        key={row.label}
                        className="border-b border-border-subtle-v2 transition-colors hover:bg-zinc-50/70"
                      >
                        <td className="border-r border-border-subtle-v2 px-6 py-3.5 text-left align-middle">
                          <div
                            className="flex items-center gap-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {row.tooltip ? (
                              <DottedTooltipButton
                                id={tipId}
                                label={row.label}
                                tooltip={row.tooltip}
                                openKey={openTooltipKey}
                                onToggle={toggleTooltip}
                              />
                            ) : (
                              <span className="text-desktop-body-s-medium text-text-paragraph-4-v2">
                                {row.label}
                              </span>
                            )}
                            {row.isBeta && (
                              <span className="inline-flex items-center rounded-sm border border-pink-400 px-1.5 py-0.5 text-[11px] font-medium leading-none text-pink-500">
                                Beta
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="border-r border-border-subtle-v2 px-4 py-3.5 text-center align-middle">
                          {renderMatrixCell(row.values.Hobby)}
                        </td>
                        <td className="border-r border-border-subtle-v2 px-4 py-3.5 text-center align-middle">
                          {renderMatrixCell(row.values.Basic)}
                        </td>
                        <td className="border-r border-border-subtle-v2 px-4 py-3.5 text-center align-middle">
                          {renderMatrixCell(row.values.Business)}
                        </td>
                        <td className="px-4 py-3.5 text-center align-middle">
                          {renderMatrixCell(row.values.Enterprise)}
                        </td>
                      </tr>
                    );
                  })}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 6. Enterprise-Grade Security Section (Dark Surface) */}
      <CrosshairDivider hideTopHairline />
      <section className="w-full overflow-visible border-y border-zinc-800 bg-[#09090b] lg:border-y-0">
        <div className="mx-auto max-w-[1240px] lg:border lg:border-zinc-800">
          <div className="flex flex-col gap-10 px-6 py-11 lg:gap-12 lg:px-20 lg:py-20">
            {/* Heading Row */}
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end lg:gap-6">
              <div className="flex min-w-0 flex-col gap-3 text-left">
                <h2 className="text-balance text-mobile-h2-medium text-white lg:text-desktop-h3-medium">
                  Enterprise-grade security
                </h2>
                <p className="text-[15px] leading-relaxed text-zinc-400 md:text-desktop-body-l-medium lg:max-w-[615px]">
                  We follow industry-leading compliance standards and best-in-class encryption
                  protocols to keep your customer data safe.
                </p>
              </div>
              <Link
                href="/privacy-policy"
                className="inline-flex shrink-0 items-center gap-1.5 self-start text-desktop-body-m-medium text-white transition-colors duration-150 hover:text-zinc-300 focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 lg:self-end"
              >
                <span>Learn more</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            {/* 3 Compliance Cards */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              {[
                {
                  type: 'gdpr' as const,
                  title: 'GDPR',
                  description: 'Full compliance with EU data protection standards.',
                },
                {
                  type: 'soc2' as const,
                  title: 'SOC 2 Type II',
                  description: 'Independently audited for security and reliability.',
                },
                {
                  type: 'hipaa' as const,
                  title: 'HIPAA',
                  description: 'Built to handle protected health information safely.',
                },
              ].map((badge) => (
                <div
                  key={badge.title}
                  className="flex flex-col overflow-hidden border border-zinc-800 bg-[#0d0d10]"
                >
                  <div className="border-b border-zinc-800/80">
                    <SecurityBadgeArt type={badge.type} />
                  </div>
                  <div className="flex flex-col gap-2 p-6">
                    <h3 className="text-desktop-h6-medium text-white">{badge.title}</h3>
                    <p className="text-desktop-body-s-medium text-zinc-400">
                      {badge.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* 3 Bottom Security Pillars */}
            <div className="grid grid-cols-1 gap-8 border-t border-zinc-800 pt-10 md:grid-cols-3 lg:gap-10">
              <div className="flex flex-col gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-200">
                  <Lock className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="text-desktop-h7-medium text-white">Your data stays yours</h3>
                <p className="text-desktop-body-s-medium text-zinc-400">
                  Your data is only accessible to your AI agent and not used to train models.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-200">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="text-desktop-h7-medium text-white">Data encryption</h3>
                <p className="text-desktop-body-s-medium text-zinc-400">
                  Data is encrypted at rest and in transit using standard algorithms.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-200">
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="text-desktop-h7-medium text-white">Secure integrations</h3>
                <p className="text-desktop-body-s-medium text-zinc-400">
                  We use verified variables to ensure users access their own data.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Frequently Asked Questions Accordion */}
      <CrosshairDivider hideTopHairline />
      <section className="w-full overflow-visible border-y border-border-subtle-v2 bg-white lg:border-y-0">
        <div className="mx-auto max-w-[1240px] border-t border-border-subtle-v2 lg:border">
          <div className="flex flex-col gap-10 px-6 py-11 lg:flex-row lg:gap-16 lg:px-20 lg:py-20">
            <div className="lg:w-[320px] lg:shrink-0">
              <h2 className="text-balance text-mobile-h2-medium text-text-heading-v2 lg:text-desktop-h3-medium">
                Frequently asked questions
              </h2>
            </div>

            <div className="min-w-0 flex-1 divide-y divide-border-subtle-v2 border-y border-border-subtle-v2 bg-bg-surface-raised-v2">
              {PRICING_FAQS.map((faq, idx) => {
                const isOpen = openFaqIndices.includes(idx);
                return (
                  <div key={faq.question} className="px-6 py-5">
                    <button
                      type="button"
                      onClick={() => toggleFaq(idx)}
                      aria-expanded={isOpen}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 text-left focus-visible:outline-2 focus-visible:outline-text-heading-v2 focus-visible:outline-offset-2"
                    >
                      <span className="text-desktop-body-m-medium font-medium text-text-heading-v2">
                        {faq.question}
                      </span>
                      <Plus
                        className={`h-5 w-5 shrink-0 text-text-paragraph-4-v2 transition-transform duration-200 ${
                          isOpen ? 'rotate-45 text-text-heading-v2' : 'rotate-0'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div role="region" className="mt-3 space-y-2.5 pr-8">
                        {faq.paragraphs.map((p, pIdx) => (
                          <p
                            key={pIdx}
                            className="text-desktop-body-s-medium leading-relaxed text-text-paragraph-4-v2"
                          >
                            {p}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 8. Trusted Brands Case Study Carousel & G2 Proof */}
      <CrosshairDivider hideTopHairline />
      <TrustedCaseStudiesSection />

      {/* 9. Bottom Conversion CTA */}
      <CrosshairDivider hideTopHairline />
      <section className="w-full overflow-visible bg-white">
        <div className="mx-auto max-w-[1240px] border-t border-border-subtle-v2 bg-bg-surface-raised-v2 lg:border">
          <div className="flex flex-col items-start px-6 py-14 sm:px-8 md:items-center md:py-20 lg:px-20 lg:py-24">
            <h2 className="max-w-[780px] text-balance text-mobile-h2-medium text-text-heading-v2 md:text-center lg:text-desktop-h1-medium">
              The world’s best customer experiences run on JWOKTA
            </h2>
            <p className="mt-4 max-w-[680px] text-[17px] leading-[1.5] text-text-paragraph-4-v2 md:mt-6 md:text-center md:text-desktop-h7-regular">
              Join thousands of teams using JWOKTA to build AI agents that deliver exceptional
              support at scale — across chat, email, and voice.
            </p>
            <div className="mt-8 flex w-full flex-col gap-3 md:w-auto md:flex-row">
              <Link
                href="/enterprise#contact"
                className="inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-[calc(var(--cornerL)*1px)] border border-border-subtle-v2 bg-bg-surface-raised-v2 px-6 py-3 text-desktop-body-m-medium text-text-heading-v2 shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-colors hover:bg-bg-brand-subtler-v2 md:w-auto"
              >
                Get a demo
              </Link>
              <Link
                href="/signup"
                className="inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-[calc(var(--cornerL)*1px)] border border-white/20 bg-zinc-900 px-6 py-3 text-desktop-body-m-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.12)] transition-colors hover:bg-zinc-800 md:w-auto"
              >
                Create agent
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
