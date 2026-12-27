'use client';

import React, { useMemo, useRef, useState, useEffect } from 'react';
import Image from 'next/image';
import {
  Bot,
  Cat,
  ChevronDown,
  Search,
  X,
} from 'lucide-react';
import { CookieConsentBanner } from '@/components/ui/cookie-consent-banner';
import { LandingNavbar } from '@/components/landing/landing-navbar';
import { LandingFooter } from '@/components/landing/landing-footer';

type DesignCategory = 'Cat' | 'Mascot';
type SortOrder = 'popular' | 'price-low' | 'price-high';
type PriceTier = 'all' | 'free' | 'premium';
type ColorFilter = 'all' | 'pink' | 'blue';

interface BubbleDesign {
  id: string;
  name: string;
  creator: string;
  category: DesignCategory;
  price: number;
  description: string;
  speechText: string;
  colorGroup: Exclude<ColorFilter, 'all'>;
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
    colorGroup: 'pink',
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
    colorGroup: 'blue',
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

const COLOR_OPTIONS: {
  id: ColorFilter;
  label: string;
  swatches: string[];
}[] = [
  {
    id: 'all',
    label: 'All colors',
    swatches: ['#fcebf3', '#f5b8d5', '#60a5fa', '#2563eb'],
  },
  {
    id: 'pink',
    label: 'Pink',
    swatches: ['#fdf2f8', '#fbcfe8', '#f472b6', '#db2777'],
  },
  {
    id: 'blue',
    label: 'Blue',
    swatches: ['#eff6ff', '#bfdbfe', '#60a5fa', '#2563eb'],
  },
];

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
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('popular');
  const [priceTier, setPriceTier] = useState<PriceTier>('all');
  const [colorFilter, setColorFilter] = useState<ColorFilter>('all');
  const [colorMenuOpen, setColorMenuOpen] = useState(false);
  const [selectedDesignId, setSelectedDesignId] = useState<string | null>(null);
  const colorMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        colorMenuRef.current &&
        !colorMenuRef.current.contains(event.target as Node)
      ) {
        setColorMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const visibleDesigns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = DESIGNS.filter((design) => {
      if (priceTier === 'free' && design.price > 0) return false;
      if (priceTier === 'premium' && design.price <= 0) return false;
      if (colorFilter !== 'all' && design.colorGroup !== colorFilter) return false;
      if (q) {
        const haystack = `${design.name} ${design.category} ${design.badge} ${design.description}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (sortOrder === 'price-low') {
      return [...filtered].sort((a, b) => a.price - b.price);
    }
    if (sortOrder === 'price-high') {
      return [...filtered].sort((a, b) => b.price - a.price);
    }
    return filtered;
  }, [searchQuery, sortOrder, priceTier, colorFilter]);

  const activeColorOption =
    COLOR_OPTIONS.find((opt) => opt.id === colorFilter) ?? COLOR_OPTIONS[0];

  const resetFilters = () => {
    setSearchQuery('');
    setPriceTier('all');
    setColorFilter('all');
    setSortOrder('popular');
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

      <main
        id="chat-bubble-designs"
        className={embedded ? 'pb-16' : 'min-h-[calc(100vh-64px)] pb-16 sm:pb-24'}
      >
        <div
          className={
            embedded
              ? 'mx-auto max-w-[1240px] pt-2 sm:pt-4 lg:px-8'
              : 'mx-auto max-w-[1240px] px-4 pt-8 sm:px-8 sm:pt-12 lg:px-14'
          }
        >
          {/* Minimal LottieFiles-inspired header */}
          <div className="max-w-2xl">
            <h1 className="font-display text-[2.05rem] font-semibold leading-[1.12] tracking-[-0.03em] text-[#111318] sm:text-[2.6rem]">
              Chat Bubble Animations
            </h1>
            <p className="mt-2.5 text-[15.5px] leading-[1.5] text-[#6b7280] sm:text-[17px]">
              Explore animated launchers for your website.
            </p>
          </div>

          {/* Search Bar */}
          <div className="relative mt-6 max-w-2xl">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search chat bubbles..."
              aria-label="Search chat bubbles"
              className="h-12 w-full rounded-xl border border-gray-200 bg-white pl-11 pr-11 text-[15px] text-[#111318] placeholder:text-gray-400 transition-colors focus:border-gray-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Count Label */}
          <p className="mt-8 text-[15px] font-medium text-[#6b7280]">
            {visibleDesigns.length} Chat Bubble{' '}
            {visibleDesigns.length === 1 ? 'Animation' : 'Animations'}
          </p>

          {/* Sort, Price Tier & Color Swatch Controls */}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5">
              <span className="text-[14.5px] font-medium text-[#111318]">
                Sort by
              </span>
              <div className="relative">
                <select
                  value={sortOrder}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (
                      value === 'popular' ||
                      value === 'price-low' ||
                      value === 'price-high'
                    ) {
                      setSortOrder(value);
                    }
                  }}
                  aria-label="Sort animations"
                  className="h-10 cursor-pointer appearance-none rounded-xl border border-gray-200 bg-white pl-3.5 pr-9 text-[14px] font-medium text-[#111318] shadow-[0_1px_2px_rgba(15,23,42,0.03)] outline-none transition-colors hover:border-gray-300"
                >
                  <option value="popular">Popular</option>
                  <option value="price-low">Price: low to high</option>
                  <option value="price-high">Price: high to low</option>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="relative">
              <select
                value={priceTier}
                onChange={(event) => {
                  const value = event.target.value;
                  if (
                    value === 'all' ||
                    value === 'free' ||
                    value === 'premium'
                  ) {
                    setPriceTier(value);
                  }
                }}
                aria-label="Filter by price tier"
                className="h-10 cursor-pointer appearance-none rounded-xl border border-gray-200 bg-white pl-3.5 pr-9 text-[14px] font-medium text-[#111318] shadow-[0_1px_2px_rgba(15,23,42,0.03)] outline-none transition-colors hover:border-gray-300"
              >
                <option value="all">Free &amp; Premium</option>
                <option value="free">Free</option>
                <option value="premium">Premium</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500"
                aria-hidden="true"
              />
            </div>

            {/* Color Palette Swatch Filter */}
            <div ref={colorMenuRef} className="relative">
              <button
                type="button"
                aria-expanded={colorMenuOpen}
                aria-label={`Filter by color palette: ${activeColorOption.label}`}
                onClick={() => setColorMenuOpen((prev) => !prev)}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-gray-200 bg-white px-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-gray-300"
              >
                <span className="flex h-6 overflow-hidden rounded-md border border-black/5">
                  {activeColorOption.swatches.map((color) => (
                    <span
                      key={color}
                      className="h-full w-4"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-gray-500 transition-transform duration-150 ${
                    colorMenuOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {colorMenuOpen && (
                <div className="absolute left-0 top-[calc(100%+6px)] z-30 w-44 rounded-xl border border-gray-200 bg-white p-1.5 shadow-[0_10px_28px_rgba(15,23,42,0.10)]">
                  {COLOR_OPTIONS.map((option) => {
                    const isActive = option.id === colorFilter;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => {
                          setColorFilter(option.id);
                          setColorMenuOpen(false);
                        }}
                        className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition-colors ${
                          isActive
                            ? 'bg-gray-100 text-[#111318]'
                            : 'text-gray-600 hover:bg-gray-50 hover:text-[#111318]'
                        }`}
                      >
                        <span className="flex h-4 overflow-hidden rounded-sm border border-black/5">
                          {option.swatches.map((color) => (
                            <span
                              key={color}
                              className="h-full w-2.5"
                              style={{ backgroundColor: color }}
                            />
                          ))}
                        </span>
                        <span>{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Horizontal Split Design Cards */}
          {visibleDesigns.length > 0 ? (
            <div className="mt-7 grid gap-4 sm:mt-8 sm:gap-6 lg:grid-cols-2">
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
          ) : (
            <div className="mt-10 rounded-2xl border border-gray-200 bg-gray-50/60 px-6 py-12 text-center">
              <p className="text-[15px] font-medium text-[#111318]">
                No chat bubbles match your filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 inline-flex h-9 cursor-pointer items-center justify-center rounded-full bg-[#111318] px-4 text-[13px] font-medium text-white transition-colors hover:bg-black/85"
              >
                Reset filters
              </button>
            </div>
          )}
        </div>
      </main>

      {!embedded && <LandingFooter />}
      {!embedded && <CookieConsentBanner />}
    </div>
  );
}
