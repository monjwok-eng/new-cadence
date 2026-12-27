'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'motion/react';
import { ArrowRight, Bot, Cat } from 'lucide-react';

const FEATURED_BUBBLES = [
  {
    id: 'cat-companion',
    name: 'Cat Companion',
    category: 'Cat',
    badge: 'Cat Animation',
    price: '$9.00',
    speech: 'Hello! How can I assist you today?',
    url: 'https://assets-v2.lottiefiles.com/a/e88e947e-117e-11ee-b32b-1f49352a17f5/s1A5Yx3U5y.gif',
    alt: 'Cat Companion animated chat bubble',
    ring: '#f5b8d5',
    bg: '#fcebf3',
  },
  {
    id: 'mascot-buddy',
    name: 'Mascot Buddy',
    category: 'Mascot',
    badge: 'Mascot Animation',
    price: '$10.00',
    speech: "Need help? I'm here!",
    url: 'https://assets-v2.lottiefiles.com/a/1ae6a4ce-ab48-4d73-bf3c-1822291d84c4/42bTBdDSoc.gif',
    alt: 'Mascot Buddy animated chat bubble',
    ring: '#b9ceff',
    bg: '#e8efff',
  },
] as const;

export function ChatBubblesShowcaseSection() {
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

          {/* Soft Blue-Lavender Showcase Card matching the Handover card rhythm */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.55, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-[540px] overflow-hidden rounded-[22px] p-4 sm:max-w-[610px] sm:rounded-[26px] sm:p-6"
            style={{
              background:
                'linear-gradient(145deg, #E8F0FF 0%, #D6E4FF 52%, #C5D7FF 100%)',
            }}
          >
            {/* Subtle decorative glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full bg-white/45 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-[#9bbcff]/35 blur-2xl"
            />

            {/* Two featured bubble preview cards inside the showcase */}
            <div className="relative z-10 grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
              {FEATURED_BUBBLES.map((bubble) => (
                <Link
                  key={bubble.id}
                  href="/chat-bubble"
                  className="group flex flex-col justify-between overflow-hidden rounded-[18px] border border-white/80 bg-white/95 p-3.5 shadow-[0_12px_28px_rgba(30,58,138,0.10)] backdrop-blur transition-transform duration-200 hover:-translate-y-0.5"
                >
                  {/* Visual preview panel */}
                  <div
                    className="relative flex flex-col items-center justify-end overflow-hidden rounded-[14px] px-3 pt-3.5 pb-2.5"
                    style={{ backgroundColor: bubble.bg }}
                  >
                    <div className="relative z-10 mb-2.5 rounded-[11px] bg-white px-3 py-1.5 text-center shadow-[0_4px_12px_rgba(15,23,42,0.07)]">
                      <p className="text-[11px] font-medium leading-[1.3] text-[#111318]">
                        {bubble.speech}
                      </p>
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-[4px] right-5 h-2 w-2 rotate-45 bg-white"
                      />
                    </div>
                    <div
                      className="h-20 w-20 overflow-hidden rounded-full border-2 border-white bg-white shadow-[0_8px_18px_rgba(15,23,42,0.12)] sm:h-24 sm:w-24"
                      style={{ boxShadow: `0 0 0 2px ${bubble.ring}40` }}
                    >
                      <Image
                        src={bubble.url}
                        alt={bubble.alt}
                        width={240}
                        height={240}
                        unoptimized
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>

                  {/* Card footer info */}
                  <div className="mt-3 flex items-center justify-between gap-2 px-0.5">
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#eef4ff] px-2 py-0.5 text-[10.5px] font-semibold text-[#1d4ed8]">
                        {bubble.category === 'Cat' ? (
                          <Cat className="h-3 w-3 shrink-0" aria-hidden="true" />
                        ) : (
                          <Bot className="h-3 w-3 shrink-0" aria-hidden="true" />
                        )}
                        {bubble.badge}
                      </span>
                      <p className="mt-1.5 truncate text-[15px] font-bold tracking-[-0.02em] text-[#111318]">
                        {bubble.name}
                      </p>
                    </div>
                    <span className="shrink-0 text-[15px] font-bold tracking-tight text-[#0f52e8] tabular-nums">
                      {bubble.price}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </motion.div>

          {/* Supporting Copy + CTA */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center gap-5"
          >
            <p className="max-w-[560px] text-center text-[1.125rem] font-normal leading-[1.5] tracking-[-0.01em] text-[#27272a] sm:text-[1.2rem]">
              Swap the standard launcher for an animated chat bubble that matches
              your brand personality and welcomes visitors on every page.
            </p>
            <Link
              href="/chat-bubble"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#0f52e8] px-6 text-[14.5px] font-semibold text-white shadow-[0_4px_14px_rgba(15,82,232,0.22)] transition-colors hover:bg-[#0c43c2] active:bg-[#0a37a1]"
            >
              <span>Browse chat bubbles</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
