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
        {/* Hero Layout */}
        <div className="relative overflow-hidden bg-white pt-10 sm:pt-12 lg:pt-16">
          {/* Centered Hero Copy Column */}
          <div className="relative mx-auto flex flex-col items-center px-5 text-center sm:px-8 lg:px-20">
            {/* Hero Headline */}
            <h1 className="max-w-[360px] font-display text-[2.25rem] font-bold leading-[1.09] tracking-[-0.03em] text-[#1b1b1b] sm:max-w-[560px] sm:text-[3rem] lg:max-w-[780px] lg:text-[3.85rem] lg:leading-[1.06]">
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
              </span>{' '}
              <span className="kF4GgG_word" style={{ animationDelay: '0.18s' }}>
                your
              </span>{' '}
              <span className="kF4GgG_word" style={{ animationDelay: '0.21s' }}>
                customers
              </span>{' '}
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
            </h1>

            {/* Hero Subheading */}
            <p
              className="kF4GgG_rowBlur mt-5 max-w-[355px] text-[1.125rem] font-normal leading-[1.45] tracking-[-0.012em] text-[#27272a] sm:mt-6 sm:max-w-[540px] sm:text-[1.25rem] lg:max-w-[650px] lg:text-[1.3125rem]"
              style={{ animationDelay: '0.16s' }}
            >
              Train it on your website. Deploy it in minutes. AI Agent answers
              questions, recommends products, and closes sales 24/7.
            </p>

            {/* Primary CTA */}
            <div
              className="kF4GgG_rowBlur mt-7 flex w-full flex-col items-center sm:mt-8"
              style={{ animationDelay: '0.22s' }}
            >
              <Link
                href="/signup"
                className="inline-flex h-[56px] w-full max-w-[390px] cursor-pointer items-center justify-center whitespace-nowrap rounded-[10px] bg-[#0035FB] px-8 text-[17px] font-semibold text-white shadow-[0_2px_6px_rgba(0,53,251,0.22)] transition-colors duration-150 ease-out hover:bg-[#0029cc] focus-visible:outline-2 focus-visible:outline-[#0035FB] focus-visible:outline-offset-2 active:bg-[#0022aa] sm:w-auto sm:min-w-[260px]"
              >
                Start free trial
              </Link>

              {/* Trial Assurances */}
              <ul className="mt-5 flex flex-col items-center gap-2.5 text-[15.5px] font-normal text-[#27272a] sm:mt-5 sm:flex-row sm:gap-7">
                <li className="inline-flex items-center gap-2.5">
                  <Check className="h-[18px] w-[18px] shrink-0 text-[#1b1b1b]" strokeWidth={2.5} aria-hidden="true" />
                  <span>Free 14-day trial</span>
                </li>
                <li className="inline-flex items-center gap-2.5">
                  <Check className="h-[18px] w-[18px] shrink-0 text-[#1b1b1b]" strokeWidth={2.5} aria-hidden="true" />
                  <span>No credit card required</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Hero Portrait & Live JWOKTA Chat Showcase */}
          <div
            className="kF4GgG_rowBlur relative mx-auto mt-8 w-full max-w-[410px] px-2 sm:mt-10 sm:max-w-[580px] sm:px-4 lg:mt-12 lg:max-w-[700px]"
            style={{ animationDelay: '0.28s' }}
          >
            {/* Woman Portrait flush to bottom border */}
            <div className="relative mx-auto w-[62%] sm:w-[58%] lg:w-[56%]">
              <Image
                src="/images/hero/jwokta-hero-portrait.webp"
                alt="Happy customer chatting with a JWOKTA AI agent on her phone"
                width={644}
                height={993}
                priority
                className="block h-auto w-full select-none object-contain object-bottom"
              />
            </div>

            {/* Right Top Customer Question Bubble */}
            <div className="absolute right-1 top-[49%] z-10 flex max-w-[60%] items-center gap-1.5 sm:right-0 sm:top-[50%] sm:max-w-[270px] sm:gap-2.5 lg:max-w-[300px]">
              <div className="rounded-2xl border border-gray-300/90 bg-white px-3 py-2 text-left text-[11px] leading-[1.32] font-normal text-[#1b1b1b] shadow-[0_6px_20px_rgba(15,23,42,0.08)] sm:px-4 sm:py-2.5 sm:text-[13.5px] lg:text-[15px]">
                How much time do I have for my order return?
              </div>
              <Image
                src="/images/hero/jwokta-hero-avatar.webp"
                alt="Debra"
                width={44}
                height={44}
                className="h-8 w-8 shrink-0 rounded-full border border-white bg-white object-cover object-top shadow-sm sm:h-11 sm:w-11"
              />
            </div>

            {/* Left JWOKTA Brand Badge + Blue Reply Bubble */}
            <div className="absolute left-1 top-[65%] z-20 flex max-w-[58%] flex-col items-start sm:left-0 sm:top-[66%] sm:max-w-[285px] lg:max-w-[325px]">
              {/* JWOKTA Bubble Icon with Radiating Lines + Wordmark */}
              <div className="mb-1 flex items-end gap-1.5 pl-0.5 sm:mb-1.5 sm:gap-2">
                <div className="relative h-9 w-9 shrink-0 sm:h-12 sm:w-12">
                  {/* Three blue spark rays above top-right of speech bubble */}
                  <svg
                    viewBox="0 0 28 24"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-2.5 -right-2.5 h-5 w-6 text-[#0035FB] sm:-top-3.5 sm:-right-3 sm:h-7 sm:w-8"
                  >
                    <path
                      d="M5 10L7 2"
                      stroke="currentColor"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                    <path
                      d="M12 13L18 6"
                      stroke="currentColor"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                    <path
                      d="M16 19L24 17"
                      stroke="currentColor"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                  </svg>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/logos/jwokta-icon.png"
                    alt=""
                    aria-hidden="true"
                    width={407}
                    height={399}
                    className="h-full w-full object-contain drop-shadow-sm"
                  />
                </div>
                <span className="pb-1 font-display text-[11px] font-bold tracking-[0.01em] text-[#111827] sm:text-[13.5px]">
                  JWOKTA
                </span>
              </div>

              <div className="rounded-2xl bg-[#0035FB] px-3.5 py-2.5 text-left text-[11px] leading-[1.35] font-normal text-white shadow-[0_10px_28px_rgba(0,53,251,0.28)] sm:px-5 sm:py-3.5 sm:text-[13.5px] lg:text-[15px]">
                Hi Debra! You can return your purchase within 7 days.
              </div>
            </div>

            {/* Right Bottom Customer Reply Bubble */}
            <div className="absolute right-1 bottom-[4%] z-10 flex max-w-[58%] items-center gap-1.5 sm:right-0 sm:bottom-[5%] sm:max-w-[260px] sm:gap-2.5 lg:max-w-[290px]">
              <div className="rounded-2xl border border-gray-300/90 bg-white px-3 py-2 text-left text-[11px] leading-[1.32] font-normal text-[#1b1b1b] shadow-[0_6px_20px_rgba(15,23,42,0.08)] sm:px-4 sm:py-2.5 sm:text-[13.5px] lg:text-[15px]">
                That&apos;s what I needed! Thx
              </div>
              <Image
                src="/images/hero/jwokta-hero-avatar.webp"
                alt="Debra"
                width={44}
                height={44}
                className="h-8 w-8 shrink-0 rounded-full border border-white bg-white object-cover object-top shadow-sm sm:h-11 sm:w-11"
              />
            </div>
          </div>
        </div>

        {/* Enterprise Logo Grid */}
        <section
          aria-label="Enterprise customers"
          className="-mt-px relative z-[1] w-full border-border-subtle-v2 border-t bg-bg-surface-v2"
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
