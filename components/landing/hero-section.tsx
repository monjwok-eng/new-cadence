'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';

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
    <section id="platform" className="w-full bg-bg-surface-v2 overflow-visible">
      <div className="mx-auto max-w-[1240px] lg:border-x border-border-subtle-v2 lg:border-b bg-bg-surface-v2">
        {/* Hero Layout */}
        <div className="relative overflow-hidden">
          {/* Hero Copy Column */}
          <div className="relative flex flex-col items-start justify-center px-6 py-12 text-left lg:px-20 lg:py-24">
            {/* Hero Headline */}
            <div className="xl:w-[680px]">
              <h1 className="max-w-[345px] text-mobile-h1-medium text-text-heading-v2 sm:max-w-[400px] md:max-w-[440px] lg:max-w-none lg:text-desktop-h1-medium">
                <span className="kF4GgG_word" style={{ animationDelay: '0.08s' }}>
                  Conversational
                </span>
                <span className="lg:hidden"> </span>
                <br className="hidden lg:block" />
                <span className="kF4GgG_word" style={{ animationDelay: '0.12s' }}>
                  agents
                </span>{' '}
                <span className="kF4GgG_word" style={{ animationDelay: '0.16s' }}>
                  for
                </span>{' '}
                <span className="kF4GgG_word" style={{ animationDelay: '0.2s' }}>
                  customer
                </span>
                <span className="lg:hidden"> </span>
                <br className="hidden lg:block" />
                <span className="kF4GgG_word" style={{ animationDelay: '0.24s' }}>
                  experience
                </span>
              </h1>
            </div>

            {/* Hero Subheading */}
            <p
              className="kF4GgG_rowBlur mt-6 max-w-[530px] text-[17.5px] leading-[1.5] tracking-[-0.012em] text-text-paragraph-4-v2 md:max-w-none lg:max-w-[560px] lg:text-desktop-h7-medium"
              style={{ animationDelay: '0.16s' }}
            >
              Build, deploy, and optimize conversational agents across{' '}
              <span className="text-text-paragraph-1-v2 font-medium">chat, email, and voice</span>{' '}
              that solve your customers&apos; issues and grow your revenue.
            </p>

            {/* Primary & Secondary CTAs */}
            <div
              className="kF4GgG_rowBlur mt-8 flex w-full flex-col gap-3 md:w-auto md:flex-row md:items-center"
              style={{ animationDelay: '0.24s' }}
            >
              <Link
                href="/signup"
                className="inline-flex h-[50px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[calc(var(--cornerL)*1px)] border border-white/[0.24] bg-bg-inverse-v2 bg-[image:linear-gradient(180deg,rgba(255,255,255,0)_0%,rgba(255,255,255,0.048)_100%)] px-5 py-3 text-[15.5px] font-medium text-text-inverse-v2 shadow-[0_1px_2px_rgba(0,0,0,0.1),0_1px_3px_rgba(0,0,0,0.1)] transition-[background-color,color,border-color,box-shadow] duration-150 ease-out hover:[@media(hover:hover)]:bg-bg-brand-hover-v2 focus-visible:outline-2 focus-visible:outline-text-heading-v2 focus-visible:outline-offset-2 active:!bg-bg-inverse-v2 disabled:pointer-events-none disabled:opacity-50 md:h-12 md:w-auto lg:text-desktop-body-m-medium"
              >
                Start free trial
              </Link>
              <Link
                href="/enterprise"
                className="inline-flex h-[50px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[calc(var(--cornerL)*1px)] border border-border-subtle-v2 bg-bg-surface-raised-v2 bg-[image:linear-gradient(0deg,rgba(228,228,231,0)_50%,rgba(228,228,231,0.2)_100%)] px-5 py-3 text-[15.5px] font-medium text-black shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-[background-color,color,border-color,box-shadow] duration-150 ease-out hover:[@media(hover:hover)]:bg-bg-brand-subtler-v2 focus-visible:outline-2 focus-visible:outline-text-heading-v2 focus-visible:outline-offset-2 active:!bg-bg-surface-raised-v2 disabled:pointer-events-none disabled:opacity-50 md:h-12 md:w-auto lg:text-desktop-body-m-medium"
              >
                Get a demo
              </Link>
            </div>
            <div className="kF4GgG_rowBlur" style={{ animationDelay: '0.24s' }} />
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
