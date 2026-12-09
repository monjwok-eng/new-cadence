'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';

export function BottomCtaSection() {
  return (
    <section className="w-full bg-bg-surface-v2 overflow-visible border-y lg:border-y-0 border-border-subtle-v2 border-b-0 px-5 sm:px-6 lg:px-0">
      <div className="relative mx-auto max-w-[1240px] overflow-hidden border border-border-subtle-v2 mt-10 bg-white lg:mt-0">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-[radial-gradient(ellipse_at_top,rgba(37,99,235,0.08),transparent_70%)]"
        />
        <div className="relative flex flex-col items-start md:items-center px-5 py-10 sm:p-8 md:px-10 md:py-20 lg:px-20 lg:py-[112px]">
          <motion.h2
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="text-balance font-display text-mobile-h2-medium text-gray-950 md:text-center lg:text-desktop-h1-medium"
          >
            The world’s best customer experiences run on Cadence
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="mt-4 text-[17px] leading-[1.48] text-gray-600 md:mt-6 md:max-w-[717px] md:text-center md:text-desktop-h7-regular"
          >
            Join thousands of teams using Cadence to build AI agents that deliver exceptional support at scale — across chat, email, and voice.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="mt-7 flex w-full flex-col gap-3 md:mt-10 md:w-auto md:flex-row"
          >
            <Link
              href="/create-chatbot"
              className="inline-flex h-12 w-full md:w-auto cursor-pointer items-center justify-center gap-2 rounded-[10px] transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2 border border-blue-700/20 bg-blue-600 text-white shadow-[0_1px_2px_rgba(37,99,235,0.24),0_6px_16px_rgba(37,99,235,0.18)] hover:bg-blue-700 px-5 py-3 text-[15px] font-medium whitespace-nowrap"
            >
              Create agent
            </Link>
            <Link
              href="/docs/introduction/quickstart"
              className="inline-flex h-12 w-full md:w-auto cursor-pointer items-center justify-center gap-2 rounded-[10px] transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2 border border-gray-200 bg-white text-gray-900 shadow-xs hover:bg-gray-50 px-5 py-3 text-[15px] font-medium whitespace-nowrap"
            >
              Get a demo
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
