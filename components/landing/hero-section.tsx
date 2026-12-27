'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Check } from 'lucide-react';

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

const ROW_1_LOGOS: LogoItem[] = [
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

const ROW_2_LOGOS: LogoItem[] = [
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

const ROW_3_LOGOS: LogoItem[] = [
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

const ALL_LOGOS_9 = [...ROW_1_LOGOS, ...ROW_2_LOGOS.slice(0, 4)];
const ALL_LOGOS_6 = [...ROW_1_LOGOS, ROW_2_LOGOS[0]];

function PlusCornerIcon() {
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

function DesktopLogoCell({
  item,
  borderClasses,
}: {
  item: LogoItem;
  borderClasses: string;
}) {
  const inner = (
    <>
      {item.href && <PlusCornerIcon />}
      <span className="relative flex items-center justify-center">
        <Image
          alt={item.name}
          width={item.width}
          height={item.height}
          src={item.monoSrc}
          referrerPolicy="no-referrer"
          className={`${item.imgClassName} transition-opacity duration-200 ease-out group-hover/cell:opacity-0`}
        />
        <Image
          alt=""
          aria-hidden="true"
          width={item.width}
          height={item.height}
          src={item.colorSrc}
          referrerPolicy="no-referrer"
          className={`${item.imgClassName} absolute inset-0 m-auto opacity-0 transition-opacity duration-200 ease-out group-hover/cell:opacity-100`}
        />
      </span>
    </>
  );

  const cellClasses = `group/cell relative flex h-20 flex-1 items-center justify-center border-border-subtle-v2 transition-colors duration-200 ease-out hover:bg-blue-50/40 ${borderClasses}`;

  if (item.href) {
    return (
      <Link
        href={item.href}
        aria-label={item.ariaLabel || item.name}
        className={`${cellClasses} focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-blue-600`}
      >
        {inner}
      </Link>
    );
  }

  return <div className={cellClasses}>{inner}</div>;
}

function SimpleLogoCell({
  item,
  borderClasses,
}: {
  item: LogoItem;
  borderClasses: string;
}) {
  const inner = (
    <>
      {item.href && <PlusCornerIcon />}
      <span className="flex items-center justify-center">
        <Image
          alt={item.name}
          width={item.width}
          height={item.height}
          src={item.monoSrc}
          referrerPolicy="no-referrer"
          className={item.imgClassName}
        />
      </span>
    </>
  );

  const cellClasses = `relative flex h-20 flex-1 items-center justify-center overflow-hidden border-border-subtle-v2 ${borderClasses}`;

  if (item.href) {
    return (
      <Link
        href={item.href}
        aria-label={item.ariaLabel || item.name}
        className={`${cellClasses} focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-blue-600`}
      >
        {inner}
      </Link>
    );
  }

  return <div className={cellClasses}>{inner}</div>;
}

export function HeroSection() {
  return (
    <section id="platform" className="w-full bg-white overflow-visible">
      <div className="mx-auto max-w-[1240px] lg:border-x border-border-subtle-v2 lg:border-b bg-white">
        {/* Hero Layout: stacked on mobile/tablet, side-by-side on desktop */}
        <div className="relative overflow-hidden bg-white pt-10 sm:pt-14 lg:grid lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-end lg:gap-8 lg:px-14 lg:pt-8 xl:gap-12 xl:px-16">
          {/* Hero Copy Column */}
          <div className="relative z-10 mx-auto flex flex-col items-center px-5 text-center sm:px-8 lg:mx-0 lg:items-start lg:self-center lg:px-0 lg:py-12 lg:text-left xl:py-16">
            {/* Hero Headline */}
            <h1 className="font-sans text-[clamp(1.95rem,9.2vw,2.55rem)] font-bold leading-[1.06] tracking-[-0.04em] text-[#18181b] sm:max-w-[540px] sm:text-[2.95rem] sm:leading-[1.06] sm:tracking-[-0.038em] lg:max-w-[520px] lg:text-[3.1rem] lg:leading-[1.05] xl:text-[3.45rem] xl:leading-[1.04]">
              <span className="max-sm:whitespace-nowrap">
                <span className="kF4GgG_word" style={{ animationDelay: '0.06s' }}>
                  AI
                </span>{' '}
                <span className="kF4GgG_word" style={{ animationDelay: '0.09s' }}>
                  chatbot
                </span>{' '}
                <span className="kF4GgG_word" style={{ animationDelay: '0.12s' }}>
                  that
                </span>{' '}
                <span className="kF4GgG_word" style={{ animationDelay: '0.15s' }}>
                  helps
                </span>
              </span>
              <br className="sm:hidden" />{' '}
              <span className="max-sm:whitespace-nowrap">
                <span className="kF4GgG_word" style={{ animationDelay: '0.18s' }}>
                  your
                </span>{' '}
                <span className="kF4GgG_word" style={{ animationDelay: '0.21s' }}>
                  customers
                </span>
              </span>
              <br className="sm:hidden" />{' '}
              <span className="max-sm:whitespace-nowrap">
                <span className="kF4GgG_word" style={{ animationDelay: '0.24s' }}>
                  and
                </span>{' '}
                <span className="kF4GgG_word" style={{ animationDelay: '0.27s' }}>
                  grows
                </span>{' '}
                <span className="kF4GgG_word" style={{ animationDelay: '0.3s' }}>
                  your
                </span>{' '}
                <span className="kF4GgG_word" style={{ animationDelay: '0.33s' }}>
                  sales
                </span>
              </span>
            </h1>

            {/* Hero Subheading */}
            <p
              className="kF4GgG_rowBlur mt-5 max-w-[390px] font-sans text-[1.1875rem] font-normal leading-[1.38] tracking-[-0.015em] text-[#27272a] min-[380px]:text-[1.25rem] min-[400px]:text-[1.3125rem] sm:mt-6 sm:max-w-[500px] sm:text-[1.1875rem] sm:leading-[1.45] lg:max-w-[490px] lg:text-[1.125rem] xl:text-[1.1875rem]"
              style={{ animationDelay: '0.16s' }}
            >
              Train it on your website. Deploy
              <br className="sm:hidden" /> it in minutes. AI Agent answers
              <br className="sm:hidden" /> questions, recommends
              <br className="sm:hidden" /> products, and closes sales 24/7.
            </p>

            {/* Primary CTA */}
            <div
              className="kF4GgG_rowBlur mt-8 flex w-full flex-col items-center sm:mt-9 lg:items-start"
              style={{ animationDelay: '0.22s' }}
            >
              <Link
                href="/signup"
                className="inline-flex h-[54px] w-full max-w-[390px] cursor-pointer items-center justify-center whitespace-nowrap rounded-[10px] bg-[#ef0006] px-8 text-[17px] font-semibold tracking-[-0.01em] text-white shadow-[0_4px_14px_rgba(239,0,6,0.22)] transition-colors duration-150 ease-out hover:bg-[#d40005] focus-visible:outline-2 focus-visible:outline-[#ef0006] focus-visible:outline-offset-2 active:bg-[#b80004] sm:w-auto sm:min-w-[260px]"
              >
                Start free trial
              </Link>

              {/* Trial Assurances */}
              <ul className="mt-6 flex flex-col items-center gap-2.5 text-[16px] font-normal text-[#27272a] sm:flex-row sm:gap-7 lg:justify-start">
                <li className="inline-flex items-center gap-2.5">
                  <Check
                    className="h-[18px] w-[18px] shrink-0 text-[#1b1b1b]"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                  <span>Free 14-day trial</span>
                </li>
                <li className="inline-flex items-center gap-2.5">
                  <Check
                    className="h-[18px] w-[18px] shrink-0 text-[#1b1b1b]"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                  <span>No credit card required</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Hero Portrait, Concentric Yellow Striped Arch & Positioned Chat Showcase */}
          <div
            className="kF4GgG_rowBlur @container relative mx-auto mt-10 w-full max-w-[460px] aspect-[1080/1015] select-none sm:mt-12 sm:max-w-[540px] lg:mx-0 lg:mt-4 lg:max-w-none lg:self-end"
            style={{ animationDelay: '0.28s' }}
          >
            {/* Soft warm yellow backlight glow + concentric yellow-and-white striped arch */}
            <svg
              viewBox="0 0 1080 1015"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <defs>
                <radialGradient id="jwokta-hero-yellow-glow" cx="50%" cy="62%" r="54%">
                  <stop offset="0%" stopColor="#FFE680" stopOpacity="0.52" />
                  <stop offset="58%" stopColor="#FFEBA0" stopOpacity="0.34" />
                  <stop offset="86%" stopColor="#FFF5CC" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="jwokta-hero-stripe-fill" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FCD866" />
                  <stop offset="100%" stopColor="#FDE182" />
                </linearGradient>
              </defs>

              {/* Soft ambient yellow halo */}
              <rect x="0" y="0" width="1080" height="1015" fill="url(#jwokta-hero-yellow-glow)" />

              {/* Concentric vertical-sided arch bands */}
              {[408, 360, 312, 264, 216, 168, 120, 72].map((radius) => (
                <path
                  key={radius}
                  d={`M ${540 - radius},1015 L ${540 - radius},580 A ${radius},${radius} 0 0 1 ${540 + radius},580 L ${540 + radius},1015`}
                  fill="none"
                  stroke="url(#jwokta-hero-stripe-fill)"
                  strokeWidth="26"
                />
              ))}

              {/* Subtle white crisp rings separating yellow arches */}
              {[383, 335, 287, 239, 191, 143, 95].map((radius) => (
                <path
                  key={`gap-${radius}`}
                  d={`M ${540 - radius},1015 L ${540 - radius},580 A ${radius},${radius} 0 0 1 ${540 + radius},580 L ${540 + radius},1015`}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="22"
                />
              ))}
            </svg>

            {/* Transparent-background woman portrait anchored flush at bottom */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center">
              <Image
                src="/images/hero/jwokta-hero-portrait-cutout.webp"
                alt="Happy customer chatting with a JWOKTA AI agent on her phone"
                width={644}
                height={993}
                priority
                className="block h-[96%] w-auto max-w-[61%] object-contain object-bottom"
              />
            </div>

            {/* Right Top Customer Bubble — Debra */}
            <div
              className="absolute z-10 flex items-center gap-[1.8cqw]"
              style={{ top: '45.5%', right: '3%', left: '47%' }}
            >
              <div className="flex min-w-0 flex-1 flex-col items-end gap-[0.6cqw]">
                <span className="pr-[0.4cqw] text-[2.35cqw] leading-none font-normal text-[#1f2937]">
                  Debra
                </span>
                <div className="w-full rounded-[2.1cqw] bg-white px-[3.1cqw] py-[2.4cqw] text-left text-[2.45cqw] leading-[1.35] font-normal text-[#18181b] shadow-[0_10px_28px_rgba(15,23,42,0.08)]">
                  How much time do I have
                  <br />
                  for my order return?
                </div>
              </div>
              <Image
                src="/images/hero/jwokta-hero-avatar.webp"
                alt="Debra"
                width={96}
                height={96}
                className="mt-[2.4cqw] h-[7.6cqw] w-[7.6cqw] shrink-0 rounded-full bg-white object-cover object-top shadow-[0_4px_14px_rgba(15,23,42,0.08)]"
              />
            </div>

            {/* Middle Left Brand Reply Bubble — JWOKTA */}
            <div
              className="absolute z-20 flex items-center gap-[1.8cqw]"
              style={{ top: '63.5%', left: '4.2%', right: '42.5%' }}
            >
              <div className="mt-[2.4cqw] flex h-[7.6cqw] w-[7.6cqw] shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#0035FA] shadow-[0_6px_18px_rgba(0,53,250,0.26)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/logos/jwokta-j-mark-white.png"
                  alt="JWOKTA"
                  width={192}
                  height={192}
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="flex min-w-0 flex-1 flex-col items-start gap-[0.6cqw]">
                <span className="pl-[0.4cqw] text-[2.35cqw] leading-none font-normal text-[#1f2937]">
                  JWOKTA
                </span>
                <div className="w-full rounded-[2.1cqw] bg-[#0035FA] px-[3.1cqw] py-[2.4cqw] text-left text-[2.45cqw] leading-[1.35] font-normal text-white shadow-[0_12px_28px_rgba(0,53,250,0.22)]">
                  Hi Debra! You can return
                  <br />
                  your purchase within 7 days.
                </div>
              </div>
            </div>

            {/* Right Bottom Customer Bubble — Debra */}
            <div
              className="absolute z-10 flex items-center gap-[1.8cqw]"
              style={{ top: '81.6%', right: '3%', left: '46.2%' }}
            >
              <div className="flex min-w-0 flex-1 flex-col items-end gap-[0.6cqw]">
                <span className="pr-[0.4cqw] text-[2.35cqw] leading-none font-normal text-[#1f2937]">
                  Debra
                </span>
                <div className="w-full rounded-[2.1cqw] bg-white px-[3.1cqw] py-[2.3cqw] text-left text-[2.45cqw] leading-[1.32] font-normal whitespace-nowrap text-[#18181b] shadow-[0_10px_28px_rgba(15,23,42,0.08)]">
                  That&apos;s what I needed! Thx
                </div>
              </div>
              <Image
                src="/images/hero/jwokta-hero-avatar.webp"
                alt="Debra"
                width={96}
                height={96}
                className="mt-[2.4cqw] h-[7.6cqw] w-[7.6cqw] shrink-0 rounded-full bg-white object-cover object-top shadow-[0_4px_14px_rgba(15,23,42,0.08)]"
              />
            </div>
          </div>
        </div>

        {/* Enterprise Logo Grid */}
        <section
          aria-label="Enterprise customers"
          className="-mt-px relative z-[1] w-full border-border-subtle-v2 border-t bg-white"
        >
          <div className="w-full">
            {/* Desktop 5x3 Grid */}
            <div className="relative hidden overflow-hidden lg:block">
              <div className="flex w-full">
                {ROW_1_LOGOS.map((item, idx) => (
                  <DesktopLogoCell
                    key={item.name}
                    item={item}
                    borderClasses={idx < ROW_1_LOGOS.length - 1 ? 'border-r border-b' : 'border-b'}
                  />
                ))}
              </div>
              <div className="flex w-full">
                {ROW_2_LOGOS.map((item, idx) => (
                  <DesktopLogoCell
                    key={item.name}
                    item={item}
                    borderClasses={idx < ROW_2_LOGOS.length - 1 ? 'border-r border-b' : 'border-b'}
                  />
                ))}
              </div>
              <div className="flex w-full">
                {ROW_3_LOGOS.map((item, idx) => (
                  <DesktopLogoCell
                    key={item.name}
                    item={item}
                    borderClasses={idx < ROW_3_LOGOS.length - 1 ? 'border-r' : ''}
                  />
                ))}
              </div>
            </div>

            {/* Mobile 2x3 Grid */}
            <div className="lg:hidden md:hidden">
              {[0, 2, 4].map((startIdx) => (
                <div key={startIdx} className="flex w-full">
                  {ALL_LOGOS_6.slice(startIdx, startIdx + 2).map((item, idx) => (
                    <SimpleLogoCell
                      key={item.name}
                      item={item}
                      borderClasses={idx === 0 ? 'border-r border-b' : 'border-b'}
                    />
                  ))}
                </div>
              ))}
            </div>

            {/* Tablet 3x3 Grid */}
            <div className="lg:hidden hidden md:block">
              {[0, 3, 6].map((startIdx) => (
                <div key={startIdx} className="flex w-full">
                  {ALL_LOGOS_9.slice(startIdx, startIdx + 3).map((item, idx) => (
                    <SimpleLogoCell
                      key={item.name}
                      item={item}
                      borderClasses={idx < 2 ? 'border-r border-b' : 'border-b'}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}
