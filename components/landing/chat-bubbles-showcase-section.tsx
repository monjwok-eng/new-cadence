'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';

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

          {/* Showcase Artwork Card matching Handover section proportions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.55, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-[540px] overflow-hidden rounded-[22px] shadow-[0_16px_40px_rgba(37,99,235,0.14)] sm:max-w-[610px] sm:rounded-[26px]"
          >
            <Link href="/chat-bubble" className="block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/features/jwokta-chat-bubbles-showcase.jpg"
                alt="Custom animated cat and robot chat bubbles floating next to a website preview"
                width={1200}
                height={900}
                className="block h-auto w-full object-cover transition-transform duration-300 hover:scale-[1.015]"
              />
            </Link>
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
