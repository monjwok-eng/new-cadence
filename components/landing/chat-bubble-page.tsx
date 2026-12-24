'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { ArrowUpRight, Check, ChevronDown, Heart, Sparkles } from 'lucide-react';
import { CookieConsentBanner } from '@/components/ui/cookie-consent-banner';
import { LandingNavbar } from '@/components/landing/landing-navbar';

type DesignCategory = 'Cat' | 'Mascot';
type SortOrder = 'featured' | 'price-low' | 'price-high';

interface BubbleDesign {
  id: string;
  name: string;
  creator: string;
  category: DesignCategory;
  price: number;
  description: string;
  accent: string;
  light: string;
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
    description: 'A playful little helper that gives your website a warmer welcome.',
    accent: '#e989bd',
    light: '#fae8f3',
    animationUrl:
      'https://assets-v2.lottiefiles.com/a/e88e947e-117e-11ee-b32b-1f49352a17f5/s1A5Yx3U5y.gif',
    animationAlt: 'Cat playing animation by Abdul Latif on LottieFiles',
    badge: 'Cat animation',
  },
  {
    id: 'mascot-buddy',
    name: 'Mascot Buddy',
    creator: 'Abdul Latif',
    category: 'Mascot',
    price: 10,
    description: 'A lively mascot launcher that makes support feel more personal.',
    accent: '#f18b72',
    light: '#fff0e8',
    animationUrl:
      'https://assets-v2.lottiefiles.com/a/1ae6a4ce-ab48-4d73-bf3c-1822291d84c4/42bTBdDSoc.gif',
    animationAlt: 'Cute mascot jumping animation by Abdul Latif on LottieFiles',
    badge: 'Mascot animation',
  },
];

const CATEGORIES = ['All designs', 'Cat', 'Mascot'] as const;
type CategoryFilter = (typeof CATEGORIES)[number];

function BubbleArtwork({
  design,
}: {
  design: BubbleDesign;
}) {
  return (
    <div
      className="relative h-12 w-12 overflow-hidden rounded-full shadow-lg"
      style={{ backgroundColor: design.accent }}
    >
      <Image
        src={design.animationUrl}
        alt={design.animationAlt}
        width={640}
        height={640}
        unoptimized
        className="h-full w-full rounded-full object-cover"
      />
    </div>
  );
}

function WebsitePreview({ design }: { design: BubbleDesign }) {
  return (
    <div
      className="relative h-[260px] overflow-hidden rounded-[24px] p-3 sm:h-[292px] sm:p-4"
      style={{
        background: `radial-gradient(ellipse at 82% 92%, ${design.light} 0%, transparent 53%), linear-gradient(135deg, #f8f7f5 0%, #eeedf0 100%)`,
      }}
      role="img"
      aria-label={`Preview of the ${design.name} floating launcher on a website`}
    >
      <div className="h-full overflow-hidden rounded-[17px] border border-white/80 bg-white/90 shadow-[0_8px_24px_rgba(24,24,40,0.06)]">
        <div className="flex h-9 items-center gap-1.5 border-b border-gray-100 px-3">
          <span className="h-2 w-2 rounded-full bg-[#f2b1a7]" />
          <span className="h-2 w-2 rounded-full bg-[#f4d18c]" />
          <span className="h-2 w-2 rounded-full bg-[#9dc9aa]" />
          <span className="ml-auto rounded-full bg-gray-50 px-2.5 py-1 text-[9px] font-medium tracking-wide text-gray-400">
            YOUR WEBSITE
          </span>
        </div>

        <div className="px-5 pt-5 sm:px-7 sm:pt-7">
          <div className="flex items-center justify-between">
            <span className="h-2 w-14 rounded-full" style={{ backgroundColor: design.accent }} />
            <div className="flex gap-2">
              <span className="h-1.5 w-7 rounded-full bg-gray-200" />
              <span className="h-1.5 w-7 rounded-full bg-gray-200" />
              <span className="h-1.5 w-7 rounded-full bg-gray-200" />
            </div>
          </div>
          <div className="mt-7 max-w-[62%]">
            <span className="block h-3 w-full rounded-full bg-gray-800/[0.09]" />
            <span className="mt-2 block h-3 w-4/5 rounded-full bg-gray-800/[0.09]" />
            <span className="mt-3 block h-1.5 w-full rounded-full bg-gray-200/80" />
            <span className="mt-1.5 block h-1.5 w-3/4 rounded-full bg-gray-200/80" />
            <span
              className="mt-4 inline-block h-7 w-20 rounded-full"
              style={{ backgroundColor: design.light }}
            />
          </div>
          <div className="mt-6 grid max-w-[72%] grid-cols-3 gap-2">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-10 rounded-lg border border-gray-100"
                style={{
                  background:
                    item === 0
                      ? `linear-gradient(145deg, ${design.light}, white)`
                      : 'linear-gradient(145deg, #f7f7f8, white)',
                }}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="absolute bottom-5 right-5 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
        <div className="relative rounded-[10px] border border-[#e6e9ee] bg-white px-3 py-2 text-[11px] leading-[1.4] text-gray-800 shadow-[0_4px_14px_rgba(0,0,0,0.07)]">
          Need a hand? Chat with us
          <span
            className="absolute -bottom-[4px] right-5 h-2 w-2 rotate-45 border-b border-r border-[#e6e9ee] bg-white"
            aria-hidden="true"
          />
        </div>
        <BubbleArtwork design={design} />
      </div>
    </div>
  );
}

export function ChatBubblePage({ embedded = false }: { embedded?: boolean }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [category, setCategory] = useState<CategoryFilter>('All designs');
  const [sortOrder, setSortOrder] = useState<SortOrder>('featured');
  const [selectedDesignId, setSelectedDesignId] = useState('cat-companion');
  const [favoriteDesignIds, setFavoriteDesignIds] = useState<string[]>([]);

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

  return (
    <div className={embedded ? 'bg-white text-[#22212b]' : 'min-h-screen bg-[#fafafa] text-[#22212b]'}>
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
        className={
          embedded
            ? 'mx-auto max-w-[83rem] pb-16'
            : 'mx-auto min-h-[calc(100vh-62px)] max-w-7xl px-5 py-9 sm:px-8 sm:py-14'
        }
      >
        <div className="flex flex-col gap-6 border-b border-[#e6e3df] pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#77727e]">
              <Sparkles className="h-3.5 w-3.5 text-[#8e6bd1]" aria-hidden="true" />
              Cadence design market
            </div>
            <h1 className="mt-3 text-4xl font-semibold tracking-[-0.045em] text-[#24222c] sm:text-5xl">
              Chat bubble designs
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#77727e] sm:text-base">
              A tiny detail that makes your website feel more like you.
            </p>
          </div>
          <label className="relative flex h-11 w-full items-center rounded-xl border border-[#e4e0dc] bg-white/80 px-4 text-sm font-medium text-[#55515e] shadow-[0_2px_8px_rgba(30,26,40,0.03)] sm:w-auto">
            <span className="mr-2 text-[#8a8590]">Sort:</span>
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
              className="h-full min-w-24 appearance-none bg-transparent pr-6 text-sm font-semibold text-[#393641] outline-none"
              aria-label="Sort designs"
            >
              <option value="featured">Featured</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 h-4 w-4 text-[#8a8590]"
              aria-hidden="true"
            />
          </label>
        </div>

        <div className="flex flex-col gap-5 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2" aria-label="Filter designs by style">
            {CATEGORIES.map((item) => {
              const isActive = category === item;
              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    setCategory(item);
                    const firstDesign =
                      item === 'All designs'
                        ? DESIGNS[0]
                        : DESIGNS.find((design) => design.category === item);
                    if (firstDesign) setSelectedDesignId(firstDesign.id);
                  }}
                  className={`rounded-full px-4 py-2 text-[13px] font-medium transition-colors ${
                    isActive
                      ? 'bg-[#292632] text-white shadow-sm'
                      : 'bg-white/70 text-[#77727e] ring-1 ring-inset ring-[#e6e3df] hover:bg-white hover:text-[#292632]'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
          <p className="text-xs font-medium tracking-wide text-[#85808a]">
            {visibleDesigns.length} DESIGNS
          </p>
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          {visibleDesigns.map((design) => {
            const isSelected = selectedDesignId === design.id;
            const isFavorite = favoriteDesignIds.includes(design.id);
            return (
              <article
                key={design.id}
                className={`group overflow-hidden rounded-[28px] border bg-white p-3 shadow-[0_8px_30px_rgba(33,28,44,0.045)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_42px_rgba(33,28,44,0.10)] sm:p-4 ${
                  isSelected ? 'border-[#d3c4ef]' : 'border-[#ebe8e3]'
                }`}
              >
                <div className="relative">
                  <WebsitePreview design={design} />
                  <span className="absolute left-5 top-5 rounded-full border border-white/80 bg-white/85 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6d6874] shadow-sm backdrop-blur">
                    {design.badge}
                  </span>
                  <button
                    type="button"
                    aria-label={isFavorite ? `Unsave ${design.name}` : `Save ${design.name}`}
                    aria-pressed={isFavorite}
                    onClick={() =>
                      setFavoriteDesignIds((current) =>
                        isFavorite
                          ? current.filter((id) => id !== design.id)
                          : [...current, design.id],
                      )
                    }
                    className={`absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full border border-white/80 bg-white/85 shadow-sm backdrop-blur transition-colors ${
                      isFavorite ? 'text-[#c65b84]' : 'text-[#6d6874] hover:text-[#c65b84]'
                    }`}
                  >
                    <Heart
                      className="h-4 w-4"
                      fill={isFavorite ? 'currentColor' : 'none'}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <div className="flex flex-col gap-4 px-2 pb-2 pt-5 sm:flex-row sm:items-end sm:justify-between sm:px-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="truncate text-lg font-semibold tracking-tight text-[#292632]">
                        {design.name}
                      </h2>
                      <span className="rounded-full bg-[#f3eff9] px-2 py-0.5 text-[10px] font-medium text-[#79649a]">
                        {design.category}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#8a8590]">by {design.creator}</p>
                    <p className="mt-2 max-w-md text-sm leading-5 text-[#6f6b75]">
                      {design.description}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
                    <p className="text-xl font-semibold tracking-tight text-[#292632]">
                      ${design.price}
                    </p>
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedDesignId(design.id)}
                      className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors ${
                        isSelected
                          ? 'bg-[#f1edf7] text-[#665486]'
                          : 'bg-[#292632] text-white hover:bg-[#484451]'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Selected
                        </>
                      ) : (
                        <>
                          Select design
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </main>
      {!embedded && <CookieConsentBanner />}
    </div>
  );
}
