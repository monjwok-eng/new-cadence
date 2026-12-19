'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Check, Copy, MessageCircle, MessageSquare, Sparkles } from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { LandingNavbar } from '@/components/landing/landing-navbar';
import { LandingFooter } from '@/components/landing/landing-footer';
import { BrandMark } from '@/components/ui/brand-loader';

interface ChatBubblePreset {
  id: string;
  name: string;
  description: string;
  badge?: string;
  renderBubble: () => React.ReactNode;
  snippet: string;
}

const CAT_MASCOT_URL =
  'https://assets-v2.lottiefiles.com/a/e88e947e-117e-11ee-b32b-1f49352a17f5/H98oaTFtdB.png';

const CHAT_BUBBLES: ChatBubblePreset[] = [
  {
    id: 'cat-mascot',
    name: 'Cat Mascot Bubble',
    description: 'Friendly animated-style cat mascot floating inside a clean circular launcher.',
    badge: 'Featured',
    renderBubble: () => (
      <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-neutral-200 bg-white p-2 shadow-lg">
        <img
          src={CAT_MASCOT_URL}
          alt="Cat playing animation"
          width={64}
          height={64}
          className="h-full w-full object-contain"
        />
        <span className="absolute -right-0.5 -bottom-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500" />
      </div>
    ),
    snippet: `<img src="${CAT_MASCOT_URL}" alt="Cat mascot chat bubble" width="56" height="56" />`,
  },
  {
    id: 'classic-dark',
    name: 'Classic Dark Bubble',
    description: 'Minimalist dark launcher with crisp speech icon for modern SaaS sites.',
    renderBubble: () => (
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#171717] text-white shadow-lg">
        <MessageCircle className="h-7 w-7" />
      </div>
    ),
    snippet: `<button aria-label="Open chat" style="width:56px;height:56px;border-radius:9999px;background:#171717;color:#fff;">Chat</button>`,
  },
  {
    id: 'brand-blue',
    name: 'Cadence Blue Pill',
    description: 'High-contrast blue pill launcher with label and online status dot.',
    renderBubble: () => (
      <div className="inline-flex items-center gap-2.5 rounded-full bg-blue-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg">
        <BrandMark className="h-5 w-5 text-white" />
        <span>Talk with us</span>
      </div>
    ),
    snippet: `<button style="border-radius:9999px;background:#2563eb;color:#fff;padding:12px 20px;">Talk with us</button>`,
  },
  {
    id: 'soft-glass',
    name: 'Soft Glass Bubble',
    description: 'Frosted light surface with subtle border and AI sparkle indicator.',
    renderBubble: () => (
      <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-neutral-200 bg-white/90 text-neutral-900 shadow-lg backdrop-blur">
        <MessageSquare className="h-7 w-7" />
        <Sparkles className="absolute top-2 right-2 h-3.5 w-3.5 text-blue-600" />
      </div>
    ),
    snippet: `<button aria-label="AI Assistant" style="width:56px;height:56px;border-radius:16px;border:1px solid #e5e5e5;background:#fff;">AI</button>`,
  },
];

export default function IconsPage() {
  const { openCookieSettings } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, snippet: string) => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <div className="min-h-screen bg-[#fafafa] text-neutral-900 antialiased">
      <LandingNavbar
        isScrolled={false}
        mobileMenuOpen={mobileMenuOpen}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        onCloseMobileMenu={() => setMobileMenuOpen(false)}
      />

      <main className="mx-auto max-w-5xl px-4 pt-28 pb-20 sm:px-6">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium text-neutral-600">
            <Sparkles className="h-3.5 w-3.5 text-blue-600" />
            Chat Bubble Icons
          </span>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-neutral-950 sm:text-4xl">
            Chat bubbles for your AI agent
          </h1>
          <p className="mt-2 text-base text-neutral-600">
            Pick a chat bubble launcher style for your website widget, or copy the snippet directly into your site.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {CHAT_BUBBLES.map((item) => {
            const isCopied = copiedId === item.id;
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xs transition hover:border-neutral-300"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-semibold text-neutral-950">
                      {item.name}
                    </h2>
                    {item.badge && (
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-neutral-500">{item.description}</p>

                  <div className="mt-6 flex h-32 items-center justify-center rounded-xl border border-dashed border-neutral-200 bg-[#fafafa]">
                    {item.renderBubble()}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => void handleCopy(item.id, item.snippet)}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-700 transition hover:bg-neutral-50"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-emerald-600">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-neutral-500" />
                        <span>Copy snippet</span>
                      </>
                    )}
                  </button>

                  <Link
                    href="/onboarding"
                    className="text-xs font-medium text-neutral-600 hover:text-neutral-950"
                  >
                    Use in my agent →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <LandingFooter onOpenCookieSettings={openCookieSettings} />
    </div>
  );
}
