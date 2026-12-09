'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';

interface CaseStudySlide {
  id: string;
  customerName: string;
  title: string;
  stats: {
    value: string;
    label: string;
  }[];
  href: string;
  bgColorClass: string;
  coverImage: string;
  logoSvg: string;
  logoAlt: string;
  logoWidth: number;
  logoHeight: number;
  grainClass: string;
}

const CASE_STUDIES: CaseStudySlide[] = [
  {
    id: 'arcadis',
    customerName: 'Arcadis',
    title: 'How Arcadis built a repeatable AI communication model for public infrastructure projects',
    stats: [
      { value: '100%', label: 'Officially sourced answers' },
      { value: '24/7', label: 'Citizen access to project info' },
    ],
    href: '/customers/arcadis',
    bgColorClass: 'bg-bg-inverse-v2',
    coverImage: '/images/features/cover.3knzl34yc7vsh.webp',
    logoSvg: '/images/features/arcadis-white.3p9n_48s6x_sh.svg',
    logoAlt: 'Arcadis logo',
    logoWidth: 200,
    logoHeight: 31,
    grainClass: 'opacity-30 mix-blend-screen',
  },
  {
    id: 'sandbox-vr',
    customerName: 'Sandbox VR',
    title: 'How Sandbox VR gives 1,000+ employees instant operational answers across 90 locations',
    stats: [
      { value: '93%', label: 'Resolution accuracy' },
      { value: '1000+', label: 'Questions resolved per week' },
    ],
    href: '/customers/sandbox-vr',
    bgColorClass: 'bg-orange-darker-v2',
    coverImage: '/images/features/cover.2gv-792-veblj.webp',
    logoSvg: '/images/features/sandbox-vr-white.2xbrorl-gjydq.svg',
    logoAlt: 'Sandbox VR logo',
    logoWidth: 213,
    logoHeight: 32,
    grainClass: 'mix-blend-color-dodge',
  },
  {
    id: 'thotis-media',
    customerName: 'Thotis Media',
    title: 'How Thotis Media guides 7 million French students with a constellation of 18 AI agents',
    stats: [
      { value: '7M', label: 'Students guided per year' },
      { value: '18', label: 'AI agents deployed' },
    ],
    href: '/customers/thotis-media',
    bgColorClass: 'bg-pink-lighter-v2',
    coverImage: '/images/features/cover.3_eczdemn4gn9.webp',
    logoSvg: '/images/features/thotis-white.3cjv2e5nmxism.svg',
    logoAlt: 'Thotis Media logo',
    logoWidth: 93,
    logoHeight: 19,
    grainClass: 'mix-blend-color-dodge',
  },
];

export function TrustedCaseStudiesSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [slideWidth, setSlideWidth] = useState(1080);
  const [containerOffset, setContainerOffset] = useState(0);
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    const updateDimensions = () => {
      const width = Math.min(1080, window.innerWidth - 48);
      setSlideWidth(width);
      const centerOffset = Math.max(16, (window.innerWidth - width) / 2);
      setContainerOffset(centerOffset);
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  const handlePrev = () => {
    setActiveIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => Math.min(CASE_STUDIES.length - 1, prev + 1));
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartXRef.current - touchEndX;

    if (diff > 50) {
      handleNext();
    } else if (diff < -50) {
      handlePrev();
    }
    touchStartXRef.current = null;
  };

  const translateX = containerOffset - activeIndex * (slideWidth + 20);

  return (
    <section id="trusted" className="w-full bg-bg-surface-v2 overflow-clip border-y lg:border-y-0 border-border-subtle-v2">
      <div className="mx-auto max-w-[1240px] lg:border border-border-subtle-v2">
        <div className="flex flex-col gap-10 py-12 lg:gap-16 lg:py-20">
          {/* Header Row */}
          <div className="flex items-center justify-between gap-6 px-5 sm:px-6 lg:px-20">
            <h2 className="text-mobile-h2-medium text-text-heading-v2 lg:text-desktop-h3-medium text-balance">
              Trusted by 10,000+ brands,<br className="hidden lg:inline" />
              <span className="lg:hidden"> </span>
              <span className="text-text-paragraph-4-v2">resolving millions of conversations</span>
            </h2>

            <div className="hidden shrink-0 gap-3 lg:flex">
              <button
                type="button"
                onClick={handlePrev}
                disabled={activeIndex === 0}
                aria-label="Previous case study"
                className="flex size-11 cursor-pointer items-center justify-center border border-border-subtle-v2 bg-bg-surface-raised-v2 text-text-heading-v2 transition-colors duration-150 ease-out hover:[@media(hover:hover)]:bg-bg-brand-subtler-v2 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-bg-surface-raised-v2 lg:size-9"
              >
                <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleNext}
                disabled={activeIndex === CASE_STUDIES.length - 1}
                aria-label="Next case study"
                className="flex size-11 cursor-pointer items-center justify-center border border-border-subtle-v2 bg-bg-surface-raised-v2 text-text-heading-v2 transition-colors duration-150 ease-out hover:[@media(hover:hover)]:bg-bg-brand-subtler-v2 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-bg-surface-raised-v2 lg:size-9"
              >
                <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Carousel Region */}
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <div
              className="-translate-x-1/2 relative left-1/2 w-screen"
              role="region"
              aria-roledescription="carousel"
              data-slot="carousel"
            >
              <div className="overflow-hidden" data-slot="carousel-content">
                <div
                  className="flex -ml-5 transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)]"
                  style={{
                    transform: `translate3d(${translateX}px, 0px, 0px)`,
                  }}
                >
                  {CASE_STUDIES.map((slide, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <div
                        key={slide.id}
                        role="group"
                        aria-roledescription="slide"
                        data-slot="carousel-item"
                        className="min-w-0 shrink-0 grow-0 basis-[calc(min(1080px,100vw-48px)+20px)] pl-5"
                      >
                        <article
                          onClick={() => {
                            if (!isActive) setActiveIndex(idx);
                          }}
                          aria-hidden={!isActive}
                          className={`grid h-full grid-rows-[1fr_240px] shadow-[0_10px_20px_rgba(0,0,0,0.08),0_25px_50px_rgba(0,0,0,0.06)] md:h-[450px] md:grid-cols-[minmax(0,1fr)_39.35%] md:grid-rows-1 lg:h-[480px] ${
                            isActive ? 'cursor-default' : 'cursor-pointer'
                          }`}
                        >
                          {/* Left Panel: Content & Stats */}
                          <div
                            className={`relative isolate flex min-w-0 flex-col justify-start gap-8 overflow-hidden p-6 text-text-inverse-v2 md:justify-between md:gap-4 md:p-8 lg:gap-8 lg:p-12 ${slide.bgColorClass}`}
                          >
                            <div className="relative z-10 flex flex-col gap-8 md:gap-4 lg:gap-9">
                              <h3 className="max-w-[555px] text-mobile-h3-medium md:text-desktop-h6-medium lg:text-desktop-h5-medium">
                                {slide.title}
                              </h3>

                              <div className="grid grid-cols-2 gap-5 md:grid-cols-1 lg:grid-cols-2">
                                {slide.stats.map((stat, sIdx) => (
                                  <div key={sIdx} className="min-w-0">
                                    <p className="text-desktop-h5-medium lg:text-desktop-h4-medium">
                                      {stat.value}
                                    </p>
                                    <p className="mt-1 text-mobile-body-s-medium text-white/70 lg:text-desktop-body-m-medium">
                                      {stat.label}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            </div>

                            <Link
                              tabIndex={isActive ? 0 : -1}
                              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-[calc(var(--cornerL)*1px)] transition-[background-color,color,border-color,box-shadow] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-text-heading-v2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50 active:!bg-bg-surface-raised-v2 border border-border-subtle-v2 bg-[image:linear-gradient(0deg,rgba(228,228,231,0)_50%,rgba(228,228,231,0.2)_100%)] bg-bg-surface-raised-v2 text-text-heading-v2 shadow-[0_1px_2px_rgba(0,0,0,0.05)] hover:[@media(hover:hover)]:bg-bg-brand-subtler-v2 h-12 px-5 py-3 text-desktop-body-m-medium relative z-10 mt-auto w-full md:mt-0 md:w-fit"
                              href={slide.href}
                            >
                              Read case study
                            </Link>

                            {/* Grain Texture Overlay */}
                            <div
                              aria-hidden="true"
                              className={`-translate-y-1/2 pointer-events-none absolute top-1/2 left-0 h-[691px] w-[902px] ${slide.grainClass}`}
                            >
                              <Image
                                alt=""
                                fill
                                src="/images/features/grain.2yo71lp6k8fnp.webp"
                                referrerPolicy="no-referrer"
                                className="object-cover"
                              />
                            </div>
                          </div>

                          {/* Right Panel: Cover Photo with Logo */}
                          <div className="md:-ml-px relative flex items-center justify-center overflow-hidden md:w-[calc(100%+1px)] min-h-[240px] md:min-h-0 bg-neutral-900">
                            <Image
                              alt=""
                              fill
                              src={slide.coverImage}
                              referrerPolicy="no-referrer"
                              className="object-cover"
                            />
                            <div className="absolute inset-0 bg-black/50" aria-hidden="true" />
                            <Image
                              alt={slide.logoAlt}
                              width={slide.logoWidth}
                              height={slide.logoHeight}
                              src={slide.logoSvg}
                              referrerPolicy="no-referrer"
                              className="relative z-10 h-10 w-auto max-w-[70%]"
                            />
                          </div>
                        </article>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="border-border-subtle-v2 border-t" />

          {/* Bottom G2 Rating & Awards Row */}
          <div className="flex flex-col items-center justify-between gap-10 px-5 py-12 sm:px-6 md:flex-row md:items-center md:gap-16 lg:px-20 lg:py-20">
            <div className="flex flex-col gap-6">
              <div>
                <div className="flex flex-row items-center gap-1.5 justify-center md:justify-start">
                  {/* G2 Logo Icon SVG */}
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M24 12C24 18.6274 18.6274 24 12 24C5.37264 24 0 18.6274 0 12C0 5.37264 5.37264 0 12 0C18.6274 0 24 5.37264 24 12Z"
                      fill="#FF492C"
                    />
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M17.2007 9.18926H15.1499C15.2056 8.86785 15.4038 8.68857 15.8067 8.48457L16.1846 8.29291C16.86 7.94688 17.2193 7.55741 17.2193 6.92064C17.2193 6.51883 17.0645 6.20347 16.7546 5.97489C16.4511 5.74613 16.0793 5.63477 15.6517 5.63477C15.311 5.63477 15.0011 5.72136 14.7162 5.90059C14.4374 6.07377 14.2267 6.2963 14.0966 6.57441L14.6915 7.16793C14.9206 6.7043 15.2552 6.47553 15.6951 6.47553C16.0669 6.47553 16.2962 6.66725 16.2962 6.93293C16.2962 7.1556 16.1846 7.34093 15.7571 7.55741L15.5154 7.67481C14.9888 7.94064 14.6233 8.24352 14.4126 8.58969C14.202 8.92968 14.0966 9.36849 14.0966 9.89409V10.0363H17.2007V9.18926Z"
                      fill="white"
                    />
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M16.922 11.0195H13.5315L11.8364 13.9563H15.2269L16.922 16.8931L18.6171 13.9563L16.922 11.0195Z"
                      fill="white"
                    />
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M12.1236 15.9167C9.9622 15.9167 8.20377 14.1596 8.20377 11.9996C8.20377 9.83975 9.9622 8.08252 12.1236 8.08252L13.4656 5.276C13.0317 5.18994 12.583 5.14453 12.1236 5.14453C8.33515 5.14453 5.26392 8.2137 5.26392 11.9996C5.26392 15.7856 8.33515 18.8546 12.1236 18.8546C13.6341 18.8546 15.0303 18.3664 16.1636 17.5398L14.6774 14.9676C13.9909 15.5583 13.0986 15.9167 12.1236 15.9167Z"
                      fill="white"
                    />
                  </svg>

                  {/* Rating Stars SVG */}
                  <div className="flex flex-row">
                    {[1, 2, 3, 4].map((star) => (
                      <svg key={star} width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                        <path
                          d="M9.99998 3.16602C10.2074 3.16602 10.3932 3.29402 10.4671 3.48777L12.0391 7.60758L16.3577 7.81877C16.5612 7.82872 16.7383 7.9611 16.8054 8.15342C16.8725 8.34575 16.8162 8.55956 16.6632 8.69394L13.3765 11.579L14.5845 16.2064C14.6372 16.4084 14.5589 16.6219 14.3881 16.7418C14.2172 16.8618 13.9898 16.8631 13.8177 16.7449L9.99998 14.1243L6.18223 16.7449C6.01012 16.8631 5.78273 16.8618 5.6119 16.7418C5.44107 16.6219 5.36276 16.4084 5.41548 16.2064L6.62345 11.579L3.3368 8.69394C3.18371 8.55956 3.12745 8.34575 3.19457 8.15342C3.26169 7.9611 3.43877 7.82872 3.64222 7.81877L7.96085 7.60758L9.53283 3.48777C9.60676 3.29402 9.79261 3.16602 9.99998 3.16602Z"
                          fill="#52525C"
                        />
                      </svg>
                    ))}
                    {/* Half star */}
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <path
                        d="M10.131 2.84735C10.434 2.90955 10.6516 3.17623 10.6516 3.48556V14.3007L5.42028 17.0907C5.18501 17.2161 4.89704 17.1856 4.69332 17.0136C4.48961 16.8415 4.41129 16.5627 4.49561 16.3098L6.00374 11.7854L3.00282 8.4844C2.82935 8.29358 2.78476 8.01841 2.88908 7.78257C2.99341 7.54674 3.22702 7.39463 3.4849 7.39463H7.61589L9.4012 3.22892C9.52305 2.9446 9.82803 2.78516 10.131 2.84735Z"
                        fill="#52525C"
                      />
                      <path
                        d="M12.2742 7.13799L12.3842 7.39463H16.5152C16.7731 7.39463 17.0067 7.54674 17.111 7.78257C17.2153 8.01841 17.1707 8.29358 16.9973 8.4844L13.9963 11.7854L15.5045 16.3098C15.5888 16.5627 15.5105 16.8415 15.3068 17.0136C15.103 17.1856 14.8151 17.2161 14.5798 17.0907L11.6667 15.537V14.2284H11.982L13.7518 15.1723L12.5189 11.4735L15.0424 8.69766H11.6667V7.13799H12.2742Z"
                        fill="#52525C"
                      />
                    </svg>
                  </div>
                  <span className="text-desktop-body-m-medium text-text-heading-v2">4.8</span>
                </div>
              </div>
              <p className="text-center text-desktop-h6-medium text-text-heading-v2 md:max-w-[540px] md:text-left">
                Cadence is committed to delivering the top customer support platform for those who demand excellence.
              </p>
            </div>

            <div className="w-full max-w-[400px]">
              <Image
                alt="G2 awards: Momentum Leader, Easiest Setup, and High Performer — Spring 2026"
                width={762}
                height={352}
                src="/images/features/award-badges.40gik5y42txo6.webp"
                referrerPolicy="no-referrer"
                className="h-auto w-full"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
