'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';

export function AgentLoopSection() {
  return (
    <section
      id="handover"
      className="w-full overflow-visible border-y border-border-subtle-v2 bg-white lg:border-y-0"
    >
      <div className="mx-auto max-w-[1240px] bg-white px-5 py-12 sm:px-8 sm:py-16 lg:border-x lg:border-b lg:border-border-subtle-v2 lg:px-14 lg:py-16">
        <div className="mx-auto flex max-w-[660px] flex-col items-center gap-7 sm:gap-8 lg:max-w-none lg:gap-9">
          {/* Section Header Title */}
          <motion.h2
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="order-1 w-full text-center font-display text-[2.15rem] font-bold leading-[1.08] tracking-[-0.03em] text-[#1b1b1b] sm:text-[2.7rem] lg:-mb-5 lg:text-[3rem]"
          >
            Handover to human seamlessly
          </motion.h2>

          {/* Section Description Copy & Primary Black CTA (below card on mobile, above card on desktop) */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="order-3 w-full text-left md:text-center lg:order-2"
          >
            <p className="mb-6 max-w-[600px] text-[1.125rem] font-normal leading-[1.5] tracking-[-0.01em] text-[#27272a] sm:text-[1.2rem] md:mx-auto">
              Let your JWOKTA sales agent handle the routine stuff. Your team jumps
              in for high-value conversations that close deals.
            </p>

            <div className="md:mb-2">
              <Link
                href="/signup"
                className="inline-flex h-[48px] w-full cursor-pointer items-center justify-center whitespace-nowrap rounded-[10px] bg-[#1b1b1b] px-7 text-[15px] font-semibold tracking-[-0.01em] text-white transition-colors duration-150 ease-out hover:bg-[#333333] active:bg-[#111111] focus-visible:outline-2 focus-visible:outline-[#1b1b1b] focus-visible:outline-offset-2 md:w-auto"
              >
                Boost your team with AI
              </Link>
            </div>
          </motion.div>

          {/* Peach-Orange Seamless Handover Showcase Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.55, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="order-2 @container relative w-full max-w-[540px] overflow-hidden rounded-[22px] sm:max-w-[610px] sm:rounded-[26px] aspect-[780/760] sm:aspect-[820/700] lg:order-3 lg:max-w-none lg:aspect-[1128/500]"
            style={{
              background:
                'radial-gradient(circle at 22% 56%, rgba(255, 244, 235, 0.82) 0%, rgba(255, 214, 186, 0.3) 34%, transparent 60%), radial-gradient(circle at 60% 88%, rgba(255, 218, 190, 0.62) 0%, transparent 45%), linear-gradient(100deg, #FBDCC8 0%, #F8BE98 38%, #F59D66 68%, #F08345 100%)',
            }}
          >
            {/* Thin translucent outer rounded frame wrapping the white chat transcript card */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-[6.4%] right-[24.2%] h-[88%] rounded-b-[4.6cqw] border border-t-0 border-white/55 lg:left-[31.8%] lg:right-[31.8%] lg:h-[88.5%] lg:rounded-b-[2cqw] lg:border-[1.5px] lg:border-white/80 lg:bg-white/15 lg:backdrop-blur-[2px]"
            />

            {/* Smiling human agent holding laptop anchored to bottom-left (desktop) */}
            <div className="pointer-events-none absolute left-[2.2%] bottom-0 z-20 hidden h-[92%] w-[35%] items-end justify-start lg:flex">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/features/jwokta-handover-man.webp"
                alt="Taylor from the wholesale team handling a live chat handoff on a laptop"
                width={700}
                height={900}
                className="block h-full w-auto max-w-full object-contain object-left-bottom select-none"
              />
            </div>

            {/* White Chat Transcript Card */}
            <div className="absolute top-0 left-[10.4%] right-[28.2%] z-10 flex h-[82%] flex-col justify-between rounded-b-[3.4cqw] bg-white px-[3.6cqw] pt-[4.5cqw] pb-[4cqw] shadow-[0_14px_34px_rgba(124,45,18,0.12)] lg:left-[33%] lg:right-[33%] lg:h-[85.5%] lg:justify-center lg:gap-[1.95cqw] lg:rounded-b-[1.55cqw] lg:bg-white/95 lg:px-[1.8cqw] lg:pt-[2.8cqw] lg:pb-[2.6cqw] lg:shadow-[0_16px_38px_rgba(124,45,18,0.1)]">
              {/* Customer opening request */}
              <div className="ml-auto max-w-[76%] rounded-[2cqw] bg-[#0035FA] px-[2.8cqw] py-[1.9cqw] text-left text-[2.15cqw] leading-[1.35] font-normal text-white lg:max-w-[78%] lg:rounded-[0.95cqw] lg:px-[1.35cqw] lg:py-[1cqw] lg:text-[1.09cqw] lg:leading-[1.38]">
                Hi, I&apos;d like to place a bulk order of 20 units. Can I get a quote?
              </div>

              {/* JWOKTA Agent transfer reply */}
              <div className="flex items-start gap-[1.8cqw] pr-[4cqw] lg:gap-[0.85cqw] lg:pr-[0.4cqw]">
                <div className="mt-[0.25cqw] flex h-[5cqw] w-[5cqw] shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#0035FA] lg:mt-[0.1cqw] lg:h-[2.6cqw] lg:w-[2.6cqw]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/logos/jwokta-j-mark-white.png"
                    alt="JWOKTA"
                    width={192}
                    height={192}
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="max-w-[82%] rounded-[2cqw] border border-[#e5e7eb] bg-white px-[2.6cqw] py-[1.9cqw] text-left text-[2.15cqw] leading-[1.35] font-normal text-[#1f2937] shadow-[0_2px_8px_rgba(15,23,42,0.04)] lg:max-w-[86%] lg:rounded-[0.95cqw] lg:px-[1.3cqw] lg:py-[1cqw] lg:text-[1.09cqw] lg:leading-[1.38]">
                  Sure! Let me bring in Taylor from our wholesale team.
                </div>
              </div>

              {/* Transfer divider status */}
              <div className="flex items-center justify-center gap-[1cqw] py-[0.3cqw] text-[2.05cqw] font-medium text-[#374151] lg:gap-[0.5cqw] lg:py-[0.2cqw] lg:text-[1.04cqw]">
                <Check
                  className="h-[2.4cqw] w-[2.4cqw] shrink-0 text-[#1b1b1b] lg:h-[1.25cqw] lg:w-[1.25cqw]"
                  strokeWidth={2.3}
                  aria-hidden="true"
                />
                <span>Chat transferred to Taylor</span>
              </div>

              {/* Human agent reply */}
              <div className="flex items-start gap-[1.8cqw] pr-[4cqw] lg:gap-[0.85cqw] lg:pr-[0.4cqw]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/features/taylor-avatar.webp"
                  alt="Taylor from wholesale team"
                  width={160}
                  height={160}
                  className="mt-[0.25cqw] h-[5cqw] w-[5cqw] shrink-0 rounded-full object-cover object-top shadow-xs lg:mt-[0.1cqw] lg:h-[2.6cqw] lg:w-[2.6cqw]"
                />
                <div className="max-w-[86%] rounded-[2cqw] border border-[#e5e7eb] bg-white px-[2.6cqw] py-[1.9cqw] text-left text-[2.1cqw] leading-[1.35] font-normal text-[#1f2937] shadow-[0_2px_8px_rgba(15,23,42,0.04)] lg:max-w-[88%] lg:rounded-[0.95cqw] lg:px-[1.3cqw] lg:py-[1cqw] lg:text-[1.07cqw] lg:leading-[1.38]">
                  Hi Alex, Thank you for contacting us.
                  <br />
                  What products are you interested in?
                </div>
              </div>

              {/* Customer follow-up reply */}
              <div className="ml-auto mr-[13%] rounded-[2cqw] bg-[#0035FA] px-[2.6cqw] py-[1.8cqw] text-left text-[2.05cqw] leading-[1.35] font-normal whitespace-nowrap text-white lg:mr-0 lg:rounded-[0.95cqw] lg:px-[1.35cqw] lg:py-[0.98cqw] lg:text-[1.08cqw] lg:leading-[1.35]">
                Auralite X3 headphones. 20 units.
              </div>
            </div>

            {/* Smiling woman holding smartphone anchored to bottom-right */}
            <div className="pointer-events-none absolute right-[-5%] bottom-0 z-20 flex h-[74%] w-[45%] items-end justify-end sm:h-[76%] sm:w-[44%] lg:right-[4%] lg:h-[94%] lg:w-[30%]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/features/jwokta-handover-woman.webp"
                alt="Customer smiling while chatting seamlessly with a JWOKTA human specialist"
                width={579}
                height={900}
                className="block h-full w-auto max-w-full object-contain object-right-bottom select-none"
              />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
