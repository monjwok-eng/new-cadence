'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'motion/react';
import { ArrowRight, Bot, Cat } from 'lucide-react';

const BUBBLES = [
  {
    id: 'cat-companion',
    label: 'Cat',
    name: 'Cat Companion',
    speech: 'Hello! How can I assist you today?',
    url: 'https://assets-v2.lottiefiles.com/a/e88e947e-117e-11ee-b32b-1f49352a17f5/s1A5Yx3U5y.gif',
    alt: 'Cat Companion animated chat bubble',
    accent: '#e989bd',
    soft: '#fcebf3',
  },
  {
    id: 'mascot-buddy',
    label: 'Mascot',
    name: 'Mascot Buddy',
    speech: "Need help? I'm here!",
    url: 'https://assets-v2.lottiefiles.com/a/1ae6a4ce-ab48-4d73-bf3c-1822291d84c4/42bTBdDSoc.gif',
    alt: 'Mascot Buddy animated chat bubble',
    accent: '#6391ff',
    soft: '#e8efff',
  },
] as const;

export function ChatBubblesShowcaseSection() {
  const [activeId, setActiveId] = useState<'cat-companion' | 'mascot-buddy'>(
    'cat-companion'
  );
  const active = BUBBLES.find((b) => b.id === activeId) ?? BUBBLES[0];

  return (
    <section
      id="chat-bubbles"
      className="w-full overflow-visible border-b border-border-subtle-v2 bg-white lg:border-b-0"
    >
      <div className="mx-auto max-w-[1240px] bg-white px-5 py-12 sm:px-8 sm:py-16 lg:border-x lg:border-b lg:border-border-subtle-v2 lg:px-20 lg:py-16">
        <div className="mx-auto flex max-w-[660px] flex-col items-center gap-7 sm:gap-9">
          {/* Section Heading */}
          <motion.h2
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="text-center font-display text-[2.15rem] font-bold leading-[1.08] tracking-[-0.03em] text-[#1b1b1b] sm:text-[2.7rem] lg:text-[3rem]"
          >
            Stand out with custom
            <br />
            chat bubbles
          </motion.h2>

          {/* Blue Showcase Card matching the exact Handover card architecture */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.55, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="@container relative w-full max-w-[540px] overflow-hidden rounded-[22px] sm:max-w-[610px] sm:rounded-[26px] aspect-[780/760] sm:aspect-[820/700]"
            style={{
              background:
                'linear-gradient(155deg, #87BFFF 0%, #5B9EFF 45%, #2B6BF3 100%)',
            }}
          >
            {/* Thin translucent outer rounded frame wrapping the white mockup card */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-[6.4%] right-[16%] h-[86%] rounded-b-[4.6cqw] border border-t-0 border-white/55"
            />

            {/* White Website Preview Card hanging cleanly from the top */}
            <div className="absolute top-0 left-[10.4%] right-[20%] z-10 flex h-[80%] flex-col overflow-hidden rounded-b-[3.4cqw] bg-white shadow-[0_14px_34px_rgba(30,58,138,0.18)]">
              {/* Minimal website top bar */}
              <div className="flex items-center justify-between border-b border-gray-100 px-[4cqw] py-[2.8cqw]">
                <div className="flex items-center gap-[1.3cqw]">
                  <span className="h-[1.8cqw] w-[1.8cqw] rounded-full bg-[#f87171]/80" />
                  <span className="h-[1.8cqw] w-[1.8cqw] rounded-full bg-[#fbbf24]/80" />
                  <span className="h-[1.8cqw] w-[1.8cqw] rounded-full bg-[#34d399]/80" />
                </div>
                <div className="rounded-full bg-gray-100 px-[2.4cqw] py-[0.7cqw] text-[1.7cqw] font-medium tracking-wide text-gray-500">
                  yourwebsite.com
                </div>
              </div>

              {/* Clean mini landing page wireframe */}
              <div className="flex flex-1 flex-col px-[4.5cqw] pt-[4cqw] pb-[3.5cqw]">
                {/* Brand bar + tiny nav dots */}
                <div className="flex items-center justify-between">
                  <span
                    className="h-[2cqw] w-[10cqw] rounded-full transition-colors duration-300"
                    style={{ backgroundColor: active.accent }}
                  />
                  <div className="flex gap-[1.8cqw]">
                    <span className="h-[1.4cqw] w-[5cqw] rounded-full bg-gray-200" />
                    <span className="h-[1.4cqw] w-[5cqw] rounded-full bg-gray-200" />
                  </div>
                </div>

                {/* Headline wireframe */}
                <div className="mt-[5.5cqw] max-w-[78%] space-y-[1.8cqw]">
                  <span className="block h-[2.8cqw] w-full rounded-full bg-[#111318]/10" />
                  <span className="block h-[2.8cqw] w-[72%] rounded-full bg-[#111318]/10" />
                  <span className="mt-[2.2cqw] block h-[1.5cqw] w-[90%] rounded-full bg-gray-200/90" />
                  <span className="block h-[1.5cqw] w-[66%] rounded-full bg-gray-200/90" />
                </div>

                {/* Interactive style switcher pills */}
                <div className="mt-[4.8cqw] flex items-center gap-[1.6cqw]">
                  {BUBBLES.map((bubble) => {
                    const isActive = bubble.id === activeId;
                    return (
                      <button
                        key={bubble.id}
                        type="button"
                        onClick={() => setActiveId(bubble.id)}
                        aria-pressed={isActive}
                        className={`inline-flex cursor-pointer items-center gap-[1cqw] rounded-full px-[2.6cqw] py-[1.2cqw] text-[2cqw] font-semibold transition-all ${
                          isActive
                            ? 'bg-[#111318] text-white shadow-xs'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200/80'
                        }`}
                      >
                        {bubble.id === 'cat-companion' ? (
                          <Cat className="h-[2.3cqw] w-[2.3cqw]" aria-hidden="true" />
                        ) : (
                          <Bot className="h-[2.3cqw] w-[2.3cqw]" aria-hidden="true" />
                        )}
                        <span>{bubble.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Mini cards row */}
                <div className="mt-auto grid grid-cols-2 gap-[2.2cqw] pt-[4cqw]">
                  <div
                    className="h-[13cqw] rounded-[2.2cqw] border border-gray-100 transition-colors duration-300"
                    style={{
                      background: `linear-gradient(145deg, ${active.soft} 0%, #ffffff 100%)`,
                    }}
                  />
                  <div className="h-[13cqw] rounded-[2.2cqw] border border-gray-100 bg-gradient-to-br from-gray-50 to-white" />
                </div>
              </div>
            </div>

            {/* Overlapping Floating Speech Bubble + Animated Chat Bubble Launcher (bottom-right) */}
            <div className="pointer-events-none absolute right-[4.5%] bottom-[5%] z-20 flex flex-col items-end gap-[2.2cqw]">
              <div className="relative max-w-[38cqw] rounded-[2.6cqw] border border-gray-100 bg-white px-[3.2cqw] py-[2.1cqw] text-center shadow-[0_10px_28px_rgba(15,23,42,0.16)]">
                <p className="text-[2.35cqw] font-semibold leading-[1.3] text-[#111318]">
                  {active.speech}
                </p>
                <span
                  aria-hidden="true"
                  className="absolute -bottom-[1.2cqw] right-[7cqw] h-[2.4cqw] w-[2.4cqw] rotate-45 bg-white"
                />
              </div>

              <div
                className="relative h-[22cqw] w-[22cqw] overflow-hidden rounded-full border-[0.8cqw] border-white bg-white shadow-[0_16px_36px_rgba(15,23,42,0.22)] transition-colors duration-300"
                style={{ backgroundColor: active.soft }}
              >
                <Image
                  key={active.id}
                  src={active.url}
                  alt={active.alt}
                  width={320}
                  height={320}
                  unoptimized
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </motion.div>

          {/* Supporting Copy + Link */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center gap-5"
          >
            <p className="max-w-[580px] text-center text-[1.125rem] font-normal leading-[1.5] tracking-[-0.01em] text-[#27272a] sm:text-[1.2rem]">
              Pick an animated launcher that matches your brand personality and
              greets every visitor right on your website.
            </p>
            <Link
              href="/chat-bubble"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#0f52e8] px-6 text-[14.5px] font-semibold text-white shadow-[0_4px_14px_rgba(15,82,232,0.22)] transition-colors hover:bg-[#0c43c2] active:bg-[#0a37a1]"
            >
              <span>Explore chat bubbles</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
