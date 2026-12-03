'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';

export function UseCasesSection() {
  return (
    <section className="w-full bg-bg-surface-v2 overflow-visible border-y lg:border-y-0 border-border-subtle-v2">
      <div className="mx-auto max-w-[1240px] lg:border border-border-subtle-v2">
        <div className="flex flex-col gap-11 px-6 py-11 lg:gap-16 lg:px-20 lg:py-20">
          <h2 className="max-w-[734px] text-mobile-h2-medium text-text-heading-v2 lg:text-desktop-h3-medium">
            One agent for every customer interaction{' '}
            <span className="text-text-paragraph-4-v2">
              runs customer service, sales, and product guidance 24/7
            </span>
          </h2>
          <div className="flex flex-col gap-10 md:gap-5 lg:flex-row lg:gap-5">
            {/* Customer Support Agent */}
            <Link
              className="group/card flex flex-col focus-visible:outline-2 focus-visible:outline-text-heading-v2 focus-visible:outline-offset-4 gap-4 md:flex-row-reverse md:items-center md:gap-8 md:border md:border-border-subtle-v2 md:p-8 lg:flex-col lg:items-stretch lg:gap-6 lg:border-0 lg:p-0 w-full lg:min-w-0 lg:flex-1"
              href="/use-cases/customer-support-agent"
            >
              <div className="group relative w-full overflow-hidden md:hidden lg:block aspect-[694/594] rounded-xl bg-zinc-100">
                <Image
                  alt="Customer Support agent"
                  width={694}
                  height={594}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-opacity duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] group-hover:opacity-0 group-hover:duration-[600ms]"
                  src="https://www.chatbase.co/__cb/_next/static/immutable/media/feature-ai-native.1h2_0tl4258qa.webp"
                />
                <div className="absolute inset-0 opacity-0 transition-opacity duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] group-hover:opacity-100 group-hover:duration-[600ms]">
                  <Image
                    alt=""
                    aria-hidden="true"
                    fill
                    referrerPolicy="no-referrer"
                    className="object-cover"
                    src="https://www.chatbase.co/__cb/_next/static/immutable/media/feature-hover-support-bg.0xhrqnknms0su.svg"
                  />
                  <Image
                    alt=""
                    aria-hidden="true"
                    fill
                    referrerPolicy="no-referrer"
                    className="pointer-events-none object-cover opacity-30 mix-blend-color-dodge"
                    src="https://www.chatbase.co/__cb/_next/static/immutable/media/grain.2yo71lp6k8fnp.webp"
                  />
                </div>
              </div>
              <Image
                alt=""
                width={238}
                height={272}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="hidden h-[132px] w-auto shrink-0 md:block lg:hidden"
                src="https://www.chatbase.co/__cb/_next/static/immutable/media/feature-cube-support.324xo6hw_xeag.webp"
              />
              <div className="flex flex-col gap-2 md:flex-1">
                <div className="flex items-center gap-1.5 self-start">
                  <h3 className="text-desktop-h7-medium text-text-heading-v2 md:text-desktop-h6-medium">
                    Customer Support agent
                  </h3>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="shrink-0 text-text-paragraph-4-v2 transition-transform duration-150 ease-out motion-reduce:transition-none group-hover/card:[@media(hover:hover)]:translate-x-[2px]"
                    strokeWidth="1.5"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      d="M9.00005 6L15 12L9 18"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                  </svg>
                </div>
                <p className="text-desktop-body-m-medium text-text-paragraph-4-v2 md:max-w-[480px]">
                  Resolve complex support queries accurately across live chat, email, WhatsApp, Slack, and more.
                </p>
              </div>
            </Link>

            {/* Sales Agent */}
            <Link
              className="group/card flex flex-col focus-visible:outline-2 focus-visible:outline-text-heading-v2 focus-visible:outline-offset-4 gap-4 md:flex-row-reverse md:items-center md:gap-8 md:border md:border-border-subtle-v2 md:p-8 lg:flex-col lg:items-stretch lg:gap-6 lg:border-0 lg:p-0 w-full lg:min-w-0 lg:flex-1"
              href="/use-cases/sales-agent"
            >
              <div className="group relative w-full overflow-hidden md:hidden lg:block aspect-[694/594] rounded-xl bg-zinc-100">
                <Image
                  alt="Sales agent"
                  width={694}
                  height={594}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-opacity duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] group-hover:opacity-0 group-hover:duration-[600ms]"
                  src="https://www.chatbase.co/__cb/_next/static/immutable/media/feature-omnichannel.3iux0vc4a2gvp.webp"
                />
                <div className="absolute inset-0 opacity-0 transition-opacity duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] group-hover:opacity-100 group-hover:duration-[600ms]">
                  <Image
                    alt=""
                    aria-hidden="true"
                    fill
                    referrerPolicy="no-referrer"
                    className="object-cover"
                    src="https://www.chatbase.co/__cb/_next/static/immutable/media/feature-hover-sales-bg.0nvyhopqv5ajy.svg"
                  />
                  <Image
                    alt=""
                    aria-hidden="true"
                    fill
                    referrerPolicy="no-referrer"
                    className="pointer-events-none object-cover opacity-30 mix-blend-color-dodge"
                    src="https://www.chatbase.co/__cb/_next/static/immutable/media/grain.2yo71lp6k8fnp.webp"
                  />
                </div>
              </div>
              <Image
                alt=""
                width={239}
                height={272}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="hidden h-[132px] w-auto shrink-0 md:block lg:hidden"
                src="https://www.chatbase.co/__cb/_next/static/immutable/media/feature-cube-sales.09acsr5rgyi2o.webp"
              />
              <div className="flex flex-col gap-2 md:flex-1">
                <div className="flex items-center gap-1.5 self-start">
                  <h3 className="text-desktop-h7-medium text-text-heading-v2 md:text-desktop-h6-medium">
                    Sales agent
                  </h3>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="shrink-0 text-text-paragraph-4-v2 transition-transform duration-150 ease-out motion-reduce:transition-none group-hover/card:[@media(hover:hover)]:translate-x-[2px]"
                    strokeWidth="1.5"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      d="M9.00005 6L15 12L9 18"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                  </svg>
                </div>
                <p className="text-desktop-body-m-medium text-text-paragraph-4-v2 md:max-w-[480px]">
                  Engage prospects, answer product questions, and guide conversations toward revenue.
                </p>
              </div>
            </Link>

            {/* Product Guidance Agent */}
            <Link
              className="group/card flex flex-col focus-visible:outline-2 focus-visible:outline-text-heading-v2 focus-visible:outline-offset-4 gap-4 md:flex-row-reverse md:items-center md:gap-8 md:border md:border-border-subtle-v2 md:p-8 lg:flex-col lg:items-stretch lg:gap-6 lg:border-0 lg:p-0 w-full lg:min-w-0 lg:flex-1"
              href="/use-cases/product-guidance-agent"
            >
              <div className="group relative w-full overflow-hidden md:hidden lg:block aspect-[694/594] rounded-xl bg-zinc-100">
                <Image
                  alt="Product guidance agent"
                  width={694}
                  height={594}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-opacity duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] group-hover:opacity-0 group-hover:duration-[600ms]"
                  src="https://www.chatbase.co/__cb/_next/static/immutable/media/feature-smarter.1j0gv02lsnr5_.webp"
                />
                <div className="absolute inset-0 opacity-0 transition-opacity duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] group-hover:opacity-100 group-hover:duration-[600ms]">
                  <Image
                    alt=""
                    aria-hidden="true"
                    fill
                    referrerPolicy="no-referrer"
                    className="object-cover"
                    src="https://www.chatbase.co/__cb/_next/static/immutable/media/feature-hover-brand-bg.2ty8w8s8z6js8.svg"
                  />
                  <Image
                    alt=""
                    aria-hidden="true"
                    fill
                    referrerPolicy="no-referrer"
                    className="pointer-events-none object-cover opacity-30 mix-blend-color-dodge"
                    src="https://www.chatbase.co/__cb/_next/static/immutable/media/grain.2yo71lp6k8fnp.webp"
                  />
                </div>
              </div>
              <Image
                alt=""
                width={239}
                height={272}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="hidden h-[132px] w-auto shrink-0 md:block lg:hidden"
                src="https://www.chatbase.co/__cb/_next/static/immutable/media/feature-cube-brand.2llv50pb_gyud.webp"
              />
              <div className="flex flex-col gap-2 md:flex-1">
                <div className="flex items-center gap-1.5 self-start">
                  <h3 className="text-desktop-h7-medium text-text-heading-v2 md:text-desktop-h6-medium">
                    Product guidance agent
                  </h3>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="shrink-0 text-text-paragraph-4-v2 transition-transform duration-150 ease-out motion-reduce:transition-none group-hover/card:[@media(hover:hover)]:translate-x-[2px]"
                    strokeWidth="1.5"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      d="M9.00005 6L15 12L9 18"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                  </svg>
                </div>
                <p className="text-desktop-body-m-medium text-text-paragraph-4-v2 md:max-w-[480px]">
                  Help customers find info and understand your products with a clear, on-brand voice.
                </p>
              </div>
            </Link>
          </div>
        </div>

        <div className="border-border-subtle-v2 border-t" />

        {/* Lower Testimonial Block */}
        <div className="grid gap-8 px-5 py-11 md:grid-cols-[minmax(0,1fr)_39.35%] md:px-6 lg:min-h-[585px] lg:grid-cols-[minmax(0,1fr)_425px] lg:gap-[42px] lg:px-20 lg:py-[79px]">
          <div className="flex min-w-0 flex-col justify-between gap-6 md:min-h-[425px] md:gap-12 lg:gap-16">
            <div>
              <p className="text-desktop-h4-medium text-text-heading-v2">50%</p>
              <p className="mt-1 text-desktop-body-m-medium text-text-paragraph-4-v2">
                Support volume handled
              </p>
            </div>
            <div className="lg:max-w-[611px]">
              <blockquote className="text-balance text-mobile-h4-medium text-text-heading-v2 leading-[1.3] md:text-desktop-h6-medium lg:max-w-[558px]">
                “We went from agents waiting in a human support queue to getting instant answers on WhatsApp, and half our inbound inquiries now never reach our team at all.{' '}
                <span className="text-text-paragraph-4-v2">
                  For a program running across 8 African markets, that kind of scale without added headcount is exactly what we needed.”
                </span>
              </blockquote>
              <div className="mt-4 flex items-center gap-4 md:mt-8">
                <div className="relative size-11 shrink-0 overflow-hidden rounded-full bg-bg-brand-subtle-v2">
                  <Image
                    alt="LT Jacquin"
                    fill
                    referrerPolicy="no-referrer"
                    className="object-cover"
                    src="https://www.chatbase.co/__cb/_next/static/immutable/media/testimonial-jacquin.2s2tazts33xs-.webp"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-desktop-body-m-medium text-text-heading-v2">
                    LT Jacquin
                  </p>
                  <p className="text-desktop-body-s-medium text-text-paragraph-4-v2">
                    Group Head of J Force
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="relative order-first h-[220px] w-full overflow-hidden rounded-2xl bg-[#e4e4e7] md:order-last md:h-auto lg:aspect-square lg:max-w-[425px] lg:justify-self-end">
            <Image
              alt="Jumia package outside a doorway"
              fill
              referrerPolicy="no-referrer"
              className="object-cover"
              src="https://www.chatbase.co/__cb/_next/static/immutable/media/testimonial-jumia-photo.3gkm7l6jl13mg.webp"
            />
            <div className="absolute inset-0 bg-black/50" aria-hidden="true" />
            <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
              <Image
                alt="Jumia"
                width={184}
                height={34}
                referrerPolicy="no-referrer"
                className="h-auto brightness-0 invert w-[184px]"
                src="https://www.chatbase.co/__cb/_next/static/immutable/media/jumia-mono.3rsdiyd45qp3o.svg"
              />
            </div>
            <div className="absolute inset-x-0 bottom-0 h-2 md:h-3 bg-[#ff9900]" aria-hidden="true" />
          </div>
        </div>
      </div>
    </section>
  );
}
