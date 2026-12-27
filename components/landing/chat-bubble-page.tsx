'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import {
  Bot,
  Cat,
  ChevronDown,
  LayoutGrid,
  SlidersHorizontal,
} from 'lucide-react';
import { CookieConsentBanner } from '@/components/ui/cookie-consent-banner';
import { LandingNavbar } from '@/components/landing/landing-navbar';
import { LandingFooter } from '@/components/landing/landing-footer';

type DesignCategory = 'Cat' | 'Mascot';
type SortOrder = 'featured' | 'price-low' | 'price-high';

interface BubbleDesign {
  id: string;
  name: string;
  creator: string;
  category: DesignCategory;
  price: number;
  description: string;
  speechText: string;
  panelGradient: string;
  accentDotColor: string;
  badgeBg: string;
  badgeText: string;
  animationUrl: string;
  animationAlt: string;
  badge: string;
}

const DESIGNS: BubbleDesign[] = [
  {
    id: 'cat-companion',
    name: 'Cat Companion',
    creator: 'Abdul Latif',
    category: 'Cat',
    price: 9,
    description: 'A friendly and adorable assistant for your website.',
    speechText: 'Hello! How can I assist you today?',
    panelGradient: 'linear-gradient(135deg, #fcebf3 0%, #f9e2ee 55%, #f3d6e8 100%)',
    accentDotColor: '#f5b8d5',
    badgeBg: '#eef4ff',
    badgeText: '#1d4ed8',
    animationUrl:
      'https://assets-v2.lottiefiles.com/a/e88e947e-117e-11ee-b32b-1f49352a17f5/s1A5Yx3U5y.gif',
    animationAlt: 'Cat playing animation by Abdul Latif on LottieFiles',
    badge: 'Cat Animation',
  },
  {
    id: 'mascot-buddy',
    name: 'Mascot Buddy',
    creator: 'Abdul Latif',
    category: 'Mascot',
    price: 10,
    description: 'A lively modern assistant for your website.',
    speechText: "Need help? I'm here!",
    panelGradient: 'linear-gradient(135deg, #e8efff 0%, #dce7ff 55%, #cfdeff 100%)',
    accentDotColor: '#b9ceff',
    badgeBg: '#eef4ff',
    badgeText: '#1d4ed8',
    animationUrl:
      'https://assets-v2.lottiefiles.com/a/1ae6a4ce-ab48-4d73-bf3c-1822291d84c4/42bTBdDSoc.gif',
    animationAlt: 'Cute mascot jumping animation by Abdul Latif on LottieFiles',
    badge: 'Mascot Animation',
  },
];

const CATEGORIES = ['All designs', 'Cat', 'Mascot'] as const;
type CategoryFilter = (typeof CATEGORIES)[number];

function HeroChatBubbleArtwork() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative hidden h-[210px] w-[260px] shrink-0 items-center justify-center md:flex lg:h-[230px] lg:w-[300px]"
    >
      {/* Soft floating glow blob */}
      <div className="absolute right-2 top-3 h-44 w-52 -rotate-12 rounded-[48%_52%_58%_42%/44%_56%_44%_56%] bg-gradient-to-br from-[#dce8ff]/90 to-[#c9dcff]/70 blur-[2px]" />
      <div className="absolute bottom-4 left-4 h-28 w-36 rounded-full bg-[#e3ecff]/80 blur-sm" />

      {/* Motion accent ticks */}
      <svg
        className="relative z-10 h-44 w-52 drop-shadow-[0_18px_32px_rgba(37,99,235,0.16)]"
        viewBox="0 0 220 180"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M42 40L32 24"
          stroke="#2563eb"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path
          d="M58 30L54 14"
          stroke="#2563eb"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <g transform="rotate(-7 112 92)">
          <rect
            x="40"
            y="42"
            width="144"
            height="92"
            rx="30"
            fill="url(#heroBubbleFill)"
          />
          <path
            d="M84 128L76 154L108 130"
            fill="url(#heroBubbleFill)"
          />
          <circle cx="84" cy="88" r="8.5" fill="#1d62f0" />
          <circle cx="112" cy="88" r="8.5" fill="#1d62f0" />
          <circle cx="140" cy="88" r="8.5" fill="#1d62f0" />
        </g>
        <defs>
          <linearGradient
            id="heroBubbleFill"
            x1="40"
            y1="42"
            x2="184"
            y2="146"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#ffffff" />
            <stop offset="1" stopColor="#ebf2ff" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

function BubblePreviewCard({ design }: { design: BubbleDesign }) {
  return (
    <div
      className="relative flex aspect-square w-[45%] shrink-0 flex-col items-center justify-end overflow-hidden rounded-[14px] sm:aspect-[1/1.02] sm:w-[48%] sm:rounded-[18px]"
      style={{ background: design.panelGradient }}
      role="img"
      aria-label={`Preview of the ${design.name} floating chat bubble`}
    >
      {/* Subtle soft decorative circle */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-6 bottom-6 h-24 w-24 rounded-full opacity-55 sm:h-28 sm:w-28"
        style={{ backgroundColor: design.accentDotColor }}
      />

      {/* Floating speech bubble */}
      <div className="relative z-10 mx-2.5 mt-3 mb-auto rounded-[12px] bg-white px-2.5 py-2 text-center shadow-[0_6px_18px_rgba(15,23,42,0.08)] sm:mx-3.5 sm:mt-4 sm:rounded-[14px] sm:px-3.5 sm:py-2.5">
        <p className="text-[10.5px] font-medium leading-[1.3] text-[#111318] sm:text-[12.5px]">
          {design.speechText}
        </p>
        <span
          aria-hidden="true"
          className="absolute -bottom-[5px] right-5 h-2.5 w-2.5 rotate-45 bg-white"
        />
      </div>

      {/* Animated bubble visual */}
      <div className="relative z-10 flex w-full items-end justify-center px-2 pb-1.5 sm:px-3 sm:pb-2">
        <div className="relative h-20 w-20 overflow-hidden rounded-full border-2 border-white/90 bg-white shadow-[0_8px_20px_rgba(15,23,42,0.12)] sm:h-28 sm:w-28">
          <Image
            src={design.animationUrl}
            alt={design.animationAlt}
            width={640}
            height={640}
            unoptimized
            className="h-full w-full object-cover"
          />
        </div>
      </div>
    </div>
  );
}

export function ChatBubblePage({ embedded = false }: { embedded?: boolean }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [category, setCategory] = useState<CategoryFilter>('All designs');
  const [sortOrder, setSortOrder] = useState<SortOrder>('featured');
  const [selectedDesignId, setSelectedDesignId] = useState<string | null>(null);

  const filteredDesigns =
    category === 'All designs'
      ? DESIGNS
      : DESIGNS.filter((design) => design.category === category);
  const visibleDesigns =
    sortOrder === 'price-low'
      ? [...filteredDesigns].sort((a, b) => a.price - b.price)
      : sortOrder === 'price-high'
        ? [...filteredDesigns].sort((a, b) => b.price - a.price)
        : filteredDesigns;

  const categoryIcons: Record<CategoryFilter, React.ReactNode> = {
    'All designs': <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />,
    Cat: <Cat className="h-3.5 w-3.5" aria-hidden="true" />,
    Mascot: <Bot className="h-3.5 w-3.5" aria-hidden="true" />,
  };

  return (
    <div className={embedded ? 'bg-white text-[#111318]' : 'min-h-screen bg-white text-[#111318]'}>
      {!embedded && (
        <LandingNavbar
          isScrolled={false}
          mobileMenuOpen={mobileMenuOpen}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onCloseMobileMenu={() => setMobileMenuOpen(false)}
        />
      )}

      <main id="chat-bubble-designs" className={embedded ? 'pb-16' : 'min-h-[calc(100vh-64px)] pb-16 sm:pb-24'}>
        {/* Soft Blue Hero Section */}
        <section
          className={`relative overflow-hidden ${
            embedded ? 'rounded-[24px]' : ''
          }`}
          style={{
            background:
              'linear-gradient(135deg, #f5f8ff 0%, #edf2ff 52%, #e4edff 100%)',
          }}
        >
          {/* Decorative right-side arc on mobile */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-14 top-10 h-44 w-44 rounded-full bg-[#dce7ff]/70 md:hidden"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-24 top-0 h-56 w-56 rounded-full bg-white/30 blur-2xl"
          />

          <div
            className={`relative mx-auto flex flex-col justify-between gap-6 px-5 py-10 sm:px-8 sm:py-12 md:flex-row md:items-center md:py-14 ${
              embedded ? 'max-w-[83rem] lg:px-12' : 'max-w-[1240px] lg:px-14'
            }`}
          >
            <div className="max-w-xl">
              <h1 className="font-display text-[2.45rem] font-bold leading-[1.06] tracking-[-0.035em] text-[#111318] sm:text-[3.25rem]">
                Chat bubble
                <br />
                designs
              </h1>
              <p className="mt-4 max-w-[440px] text-[15.5px] leading-[1.55] text-[#4b5563] sm:text-[17px]">
                Choose an animated floating launcher that matches your brand personality and welcomes visitors on every page.
              </p>
            </div>

            <HeroChatBubbleArtwork />
          </div>
        </section>

        {/* Controls & Catalog */}
        <div
          className={`mx-auto px-4 pt-6 sm:px-8 sm:pt-8 ${
            embedded ? 'max-w-[83rem] px-0 sm:px-0' : 'max-w-[1240px] lg:px-14'
          }`}
        >
          {/* Sort + Category Filter Bar */}
          <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
            <label className="relative flex h-11 w-full items-center rounded-full border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:w-auto sm:min-w-[230px]">
              <SlidersHorizontal className="mr-2.5 h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
              <span className="mr-1.5 text-gray-500">Sort:</span>
              <select
                value={sortOrder}
                onChange={(event) => {
                  const value = event.target.value;
                  if (
                    value === 'featured' ||
                    value === 'price-low' ||
                    value === 'price-high'
                  ) {
                    setSortOrder(value);
                  }
                }}
                className="h-full flex-1 cursor-pointer appearance-none bg-transparent pr-7 text-sm font-semibold text-[#111318] outline-none"
                aria-label="Sort designs"
              >
                <option value="featured">Featured</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3.5 h-4 w-4 text-gray-500"
                aria-hidden="true"
              />
            </label>

            <div className="flex flex-wrap items-center gap-2" aria-label="Filter designs by style">
              {CATEGORIES.map((item) => {
                const isActive = category === item;
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setCategory(item)}
                    className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-full px-4 text-[13.5px] font-medium transition-colors ${
                      isActive
                        ? 'bg-[#111318] text-white shadow-xs'
                        : 'bg-white text-gray-700 ring-1 ring-inset ring-gray-200 hover:bg-gray-50 hover:text-[#111318]'
                    }`}
                  >
                    {categoryIcons[item]}
                    <span>{item}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Count + Divider */}
          <div className="mt-6 flex items-center gap-4 border-b border-gray-200/80 pb-3">
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-gray-500">
              {visibleDesigns.length} {visibleDesigns.length === 1 ? 'design' : 'designs'}
            </p>
          </div>

          {/* Horizontal Split Design Cards */}
          <div className="mt-5 grid gap-4 sm:mt-6 sm:gap-6 lg:grid-cols-2">
            {visibleDesigns.map((design) => {
              const isSelected = selectedDesignId === design.id;
              return (
                <article
                  key={design.id}
                  className={`group flex items-stretch gap-3 overflow-hidden rounded-[20px] border bg-white p-2.5 shadow-[0_2px_16px_rgba(15,23,42,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(15,23,42,0.09)] sm:gap-4 sm:rounded-[24px] sm:p-3.5 ${
                    isSelected
                      ? 'border-[#0f52e8] ring-1 ring-[#0f52e8]/20'
                      : 'border-gray-200/90'
                  }`}
                >
                  <BubblePreviewCard design={design} />

                  <div className="flex min-w-0 flex-1 flex-col justify-center py-1 pr-1 sm:py-2 sm:pr-2">
                    <span
                      className="inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                      style={{
                        backgroundColor: design.badgeBg,
                        color: design.badgeText,
                      }}
                    >
                      {design.category === 'Cat' ? (
                        <Cat className="h-3 w-3 shrink-0" aria-hidden="true" />
                      ) : (
                        <Bot className="h-3 w-3 shrink-0" aria-hidden="true" />
                      )}
                      <span>{design.badge}</span>
                    </span>

                    <h2 className="mt-2 text-[16px] font-bold leading-[1.2] tracking-[-0.02em] text-[#111318] sm:mt-3 sm:text-[20px]">
                      {design.name}
                    </h2>

                    <p className="mt-1.5 hidden text-[13.5px] leading-[1.45] text-[#4b5563] sm:block">
                      {design.description}
                    </p>

                    <p className="mt-2 text-[17px] font-bold tracking-tight text-[#111318] tabular-nums sm:mt-3 sm:text-[21px]">
                      ${design.price.toFixed(2)}
                    </p>

                    <div className="mt-2.5 sm:mt-3.5">
                      <button
                        type="button"
                        onClick={() => setSelectedDesignId(design.id)}
                        className="inline-flex h-9 cursor-pointer items-center justify-center rounded-full bg-[#0f52e8] px-6 text-[13px] font-semibold text-white shadow-[0_2px_8px_rgba(15,82,232,0.22)] transition-colors hover:bg-[#0c43c2] active:bg-[#0a37a1] sm:h-10 sm:px-7 sm:text-[14px]"
                      >
                        Buy
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </main>

      {!embedded && <LandingFooter />}
      {!embedded && <CookieConsentBanner />}
    </div>
  );
}
