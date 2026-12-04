'use client';

import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';

interface AgentCard {
  title: string;
  description: string;
  href: string;
  defaultImage: string;
  hoverBg: string;
  hoverCube: string;
}

const AGENT_CARDS: AgentCard[] = [
  {
    title: 'Customer Support agent',
    description: 'Resolve complex support queries accurately across live chat, email, WhatsApp, Slack, and more.',
    href: '/use-cases/customer-support-agent',
    defaultImage: '/images/features/feature-ai-native.1h2_0tl4258qa.webp',
    hoverBg: '/images/features/feature-hover-support-bg.0xhrqnknms0su.svg',
    hoverCube: '/images/features/feature-cube-support.324xo6hw_xeag.webp',
  },
  {
    title: 'Sales agent',
    description: 'Engage prospects, answer product questions, and guide conversations toward revenue.',
    href: '/use-cases/sales-agent',
    defaultImage: '/images/features/feature-omnichannel.3iux0vc4a2gvp.webp',
    hoverBg: '/images/features/feature-hover-sales-bg.0nvyhopqv5ajy.svg',
    hoverCube: '/images/features/feature-cube-sales.09acsr5rgyi2o.webp',
  },
  {
    title: 'Product guidance agent',
    description: 'Help customers find info and understand your products with a clear, on-brand voice.',
    href: '/use-cases/product-guidance-agent',
    defaultImage: '/images/features/feature-smarter.1j0gv02lsnr5_.webp',
    hoverBg: '/images/features/feature-hover-brand-bg.2ty8w8s8z6js8.svg',
    hoverCube: '/images/features/feature-cube-brand.2llv50pb_gyud.webp',
  },
];

export function CustomerInteractionSection() {
  return (
    <section className="w-full bg-bg-surface-v2 overflow-visible border-y lg:border-y-0 border-border-subtle-v2">
      <div className="mx-auto max-w-[1240px] lg:border border-border-subtle-v2 bg-bg-surface-v2">
        <div className="flex flex-col gap-11 px-6 py-11 lg:gap-16 lg:px-20 lg:py-20">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-[734px]"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-600">
              Omnichannel AI Agents
            </p>
            <h2 className="mt-3 text-balance text-mobile-h2-medium text-text-heading-v2 lg:text-desktop-h3-medium">
              One agent for every customer interaction{' '}
              <span className="text-text-paragraph-4-v2">
                runs customer service, sales, and product guidance 24/7
              </span>
            </h2>
          </motion.div>

          {/* Cards Grid */}
          <div className="flex flex-col gap-10 md:gap-5 lg:flex-row lg:gap-5">
            {AGENT_CARDS.map((card, idx) => (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.5, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="w-full lg:min-w-0 lg:flex-1"
              >
                <Link
                  href={card.href}
                  className="group/card flex flex-col focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-4 gap-4 md:flex-row-reverse md:items-center md:gap-8 md:border md:border-border-subtle-v2 md:p-8 lg:flex-col lg:items-stretch lg:gap-6 lg:border-0 lg:p-0 w-full"
                >
                  {/* Card Visual with Hover Morph */}
                  <div className="group relative w-full overflow-hidden aspect-[694/594] border border-gray-200 bg-gray-50 rounded-xl md:max-w-[260px] md:shrink-0 lg:max-w-none transition-colors group-hover/card:border-blue-200">
                    {/* Default Image */}
                    <Image
                      src={card.defaultImage}
                      alt={card.title}
                      width={694}
                      height={594}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-opacity duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] group-hover/card:opacity-0 group-hover/card:duration-[600ms]"
                    />

                    {/* Hover State Container */}
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] group-hover/card:opacity-100">
                      {/* Isometric Grid Background */}
                      <Image
                        src={card.hoverBg}
                        alt=""
                        aria-hidden="true"
                        fill
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                      {/* Grain Texture Overlay */}
                      <Image
                        src="/images/features/grain.2yo71lp6k8fnp.webp"
                        alt=""
                        aria-hidden="true"
                        fill
                        referrerPolicy="no-referrer"
                        className="pointer-events-none h-full w-full object-cover opacity-45 mix-blend-overlay"
                      />
                      {/* Floating 3D Cube Asset */}
                      <div className="relative z-10 w-44 sm:w-48 transition-transform duration-500 ease-out group-hover/card:scale-105">
                        <Image
                          src={card.hoverCube}
                          alt=""
                          aria-hidden="true"
                          width={320}
                          height={320}
                          referrerPolicy="no-referrer"
                          className="h-auto w-full object-contain drop-shadow-2xl"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Card Label and Description */}
                  <div className="flex flex-col gap-2 flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-desktop-h6-medium text-gray-900 group-hover/card:text-blue-600 font-semibold transition-colors">
                        {card.title}
                      </h3>
                      <span className="text-gray-500 transition-all duration-200 group-hover/card:translate-x-1 group-hover/card:text-blue-600 shrink-0">
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </div>
                    <p className="text-desktop-body-m-medium text-gray-600 leading-relaxed">
                      {card.description}
                    </p>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>

          {/* Testimonial Block */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.5, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="border border-gray-200 bg-white flex flex-col lg:flex-row overflow-hidden rounded-2xl shadow-2xs"
          >
            {/* Left Content Area */}
            <div className="flex flex-col justify-between p-7 sm:p-10 lg:p-12 lg:w-[58%] flex-1 gap-8">
              <div className="flex flex-col gap-5 sm:gap-6">
                <div className="flex items-baseline gap-2.5">
                  <span className="text-desktop-h4-medium text-blue-600 font-semibold tracking-tight tabular-nums">
                    50%
                  </span>
                  <span className="text-desktop-body-m-medium text-gray-500 font-normal">
                    Support volume handled
                  </span>
                </div>
                <blockquote className="text-[17px] sm:text-[19px] lg:text-[20px] font-normal leading-[1.5] text-text-heading-v2 tracking-[-0.01em]">
                  “We went from agents waiting in a human support queue to getting instant answers on WhatsApp, and half our inbound inquiries now never reach our team at all. For a program running across 8 African markets, that kind of scale without added headcount is exactly what we needed.”
                </blockquote>
              </div>

              <div className="flex items-center justify-between border-t border-border-subtle-v2 pt-6">
                <div className="flex items-center gap-3.5">
                  <Image
                    src="/images/features/testimonial-jacquin.2s2tazts33xs-.webp"
                    alt="LT Jacquin"
                    width={48}
                    height={48}
                    referrerPolicy="no-referrer"
                    className="h-11 w-11 sm:h-12 sm:w-12 rounded-full object-cover border border-border-subtle-v2"
                  />
                  <div>
                    <p className="text-sm sm:text-[15px] font-medium text-text-heading-v2">
                      LT Jacquin
                    </p>
                    <p className="text-xs sm:text-sm text-text-paragraph-4-v2">
                      Group Head of J Force
                    </p>
                  </div>
                </div>
                <div className="shrink-0 opacity-80 transition-opacity hover:opacity-100">
                  <Image
                    src="/images/features/jumia-mono.3rsdiyd45qp3o.svg"
                    alt="Jumia"
                    width={110}
                    height={20}
                    referrerPolicy="no-referrer"
                    className="h-4 sm:h-5 w-auto"
                  />
                </div>
              </div>
            </div>

            {/* Right Photo Area */}
            <div className="relative lg:w-[42%] min-h-[280px] sm:min-h-[340px] lg:min-h-[380px] flex flex-col justify-end overflow-hidden border-t lg:border-t-0 lg:border-l border-border-subtle-v2 bg-[#121212]">
              <Image
                src="/images/features/testimonial-jumia-photo.3gkm7l6jl13mg.webp"
                alt="Jumia delivery in Africa"
                fill
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/10" />
              <div className="relative z-10 p-6 sm:p-8 flex items-center justify-between">
                <div className="brightness-0 invert opacity-95">
                  <Image
                    src="/images/features/jumia-mono.3rsdiyd45qp3o.svg"
                    alt="Jumia"
                    width={120}
                    height={22}
                    referrerPolicy="no-referrer"
                    className="h-6 w-auto"
                  />
                </div>
              </div>
              <div className="relative z-10 h-1.5 w-full bg-blue-600" />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
