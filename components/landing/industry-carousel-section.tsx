'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { BrandMark } from '@/components/ui/brand-loader';

type IndustryPattern = 'tech' | 'diagonal' | 'lattice';
type IndustryIconKind =
  | 'tech'
  | 'healthcare'
  | 'travel'
  | 'retail'
  | 'financial'
  | 'education'
  | 'government'
  | 'telecom'
  | 'fitness';

interface IndustryTile {
  slug: string;
  title: string;
  href: string;
  bgColor: string;
  ringColor: string;
  pattern: IndustryPattern;
  icon: IndustryIconKind;
  userPrompt: string;
  agentReply: string;
}

const INDUSTRIES: IndustryTile[] = [
  {
    slug: 'tech',
    title: 'Technology',
    href: '/industry/tech',
    bgColor: '#2563eb',
    ringColor: 'white',
    pattern: 'tech',
    icon: 'tech',
    userPrompt: 'How do I rotate my API key?',
    agentReply: 'Rotated and copied to your clipboard. The old key stays valid for 24 hours.',
  },
  {
    slug: 'healthcare',
    title: 'Healthcare',
    href: '/industry/healthcare',
    bgColor: '#0f172a',
    ringColor: 'white',
    pattern: 'diagonal',
    icon: 'healthcare',
    userPrompt: 'I need a refill on my prescription.',
    agentReply: 'Refill request sent to your physician. Ready for pickup within 24 hours.',
  },
  {
    slug: 'travel',
    title: 'Travel & hospitality',
    href: '/industry/travel',
    bgColor: '#0284c7',
    ringColor: 'white',
    pattern: 'lattice',
    icon: 'travel',
    userPrompt: 'Can I check in early on Friday?',
    agentReply: 'Early check-in confirmed for 1pm Friday. Your room key is in the app.',
  },
  {
    slug: 'retail',
    title: 'Retail & e-commerce',
    href: '/industry/retail',
    bgColor: '#1e3a8a',
    ringColor: 'white',
    pattern: 'tech',
    icon: 'retail',
    userPrompt: "Where is my order? It's late.",
    agentReply: 'Your order is out for delivery today. Tracking link sent to your email.',
  },
  {
    slug: 'financial-services',
    title: 'Financial services',
    href: '/industry/financial-services',
    bgColor: '#0f766e',
    ringColor: 'white',
    pattern: 'diagonal',
    icon: 'financial',
    userPrompt: 'I lost my card this morning.',
    agentReply: 'Card frozen and a replacement is on its way. It should arrive in 3 days.',
  },
  {
    slug: 'education',
    title: 'Education',
    href: '/industry/education',
    bgColor: '#1d4ed8',
    ringColor: 'white',
    pattern: 'lattice',
    icon: 'education',
    userPrompt: 'Can you help me in Spanish?',
    agentReply: 'Yes, I answer in 95+ languages. ¿En qué puedo ayudarte?',
  },
  {
    slug: 'government',
    title: 'Government',
    href: '/industry/government',
    bgColor: '#334155',
    ringColor: 'white',
    pattern: 'tech',
    icon: 'government',
    userPrompt: 'A streetlight is out on my road.',
    agentReply: "Logged as SL-4821 with the highways team. I'll text you once the repair is booked.",
  },
  {
    slug: 'telecommunications',
    title: 'Telecommunications',
    href: '/industry/telecommunications',
    bgColor: '#0369a1',
    ringColor: 'white',
    pattern: 'diagonal',
    icon: 'telecom',
    userPrompt: 'Why is my bill up this month?',
    agentReply: 'Your plan is unchanged. The difference is a one-off out-of-bundle charge on the 6th.',
  },
  {
    slug: 'fitness-wellness',
    title: 'Fitness & wellness',
    href: '/industry/fitness-wellness',
    bgColor: '#2563eb',
    ringColor: 'white',
    pattern: 'lattice',
    icon: 'fitness',
    userPrompt: 'Can I freeze my membership?',
    agentReply: 'Frozen for August at no charge. Billing restarts 1 September on your usual date.',
  },
];

function TileBackgroundPattern({ pattern }: { pattern: IndustryPattern }) {
  if (pattern === 'tech') {
    return (
      <svg
        viewBox="0 0 347 346"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <g opacity="0.2">
          <rect x="172.5" y="-4.25" width="1" height="82" fill="white" />
          <rect x="347" y="172" width="1.00002" height="348" transform="rotate(90 347 172)" fill="white" />
          <rect x="347.422" y="346.461" width="1.00002" height="552.551" transform="rotate(135 347.422 346.461)" fill="white" />
          <rect x="347" y="269.75" width="1.00002" height="348" transform="rotate(90 347 269.75)" fill="white" />
          <rect x="347" y="73.75" width="1.00002" height="348" transform="rotate(90 347 73.75)" fill="white" />
          <rect x="272" y="346.75" width="1.00002" height="348" transform="rotate(-180 272 346.75)" fill="white" />
          <rect x="75" y="346.75" width="1.00002" height="348" transform="rotate(-180 75 346.75)" fill="white" />
          <rect x="173" y="74.4649" width="139" height="139" transform="rotate(45 173 74.4649)" fill="currentColor" />
          <rect x="173" y="74.4649" width="139" height="139" transform="rotate(45 173 74.4649)" stroke="white" />
          <rect x="172.5" y="270.75" width="1" height="82" fill="white" />
        </g>
      </svg>
    );
  }

  if (pattern === 'diagonal') {
    return (
      <svg
        viewBox="0 0 347 346"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <g opacity="0.24">
          <rect x="0.335938" y="172.75" width="346" height="1" fill="white" />
          <rect x="-0.476562" y="346.219" width="491.396" height="1" transform="rotate(-45 -0.476562 346.219)" fill="white" />
          <rect width="491.396" height="1" transform="matrix(-0.707107 -0.707107 -0.707107 0.707107 347.703 346.219)" fill="white" />
          <rect x="173.336" y="74.4571" width="139" height="139" transform="rotate(45 173.336 74.4571)" stroke="white" />
          <rect x="173.336" y="271.457" width="139" height="139" transform="rotate(45 173.336 271.457)" stroke="white" />
          <rect x="173.336" y="-122.543" width="139" height="139" transform="rotate(45 173.336 -122.543)" stroke="white" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 347 346"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <g opacity="0.24">
        <rect x="243.164" y="103.25" width="139" height="139" transform="rotate(90 243.164 103.25)" fill="currentColor" />
        <rect x="243.164" y="103.25" width="139" height="139" transform="rotate(90 243.164 103.25)" stroke="white" />
        <rect x="173" y="-0.25" width="1" height="345" fill="white" />
        <rect x="346.664" y="172" width="1.00002" height="347" transform="rotate(90 346.664 172)" fill="white" />
        <rect x="389.914" y="290.289" width="1" height="478.769" transform="rotate(135 389.914 290.289)" fill="white" />
        <rect width="1" height="478.769" transform="matrix(-0.707107 -0.707107 -0.707107 0.707107 389.914 55.4609)" fill="white" />
        <rect x="-75.625" y="325" width="1" height="478.769" transform="rotate(-135 -75.625 325)" fill="white" />
        <rect width="1" height="478.769" transform="matrix(-0.707107 0.707107 0.707107 0.707107 -75.625 20.75)" fill="white" />
        <rect x="173.664" y="74.4649" width="139" height="139" transform="rotate(45 173.664 74.4649)" fill="currentColor" />
        <rect x="173.664" y="74.4649" width="139" height="139" transform="rotate(45 173.664 74.4649)" stroke="white" />
      </g>
    </svg>
  );
}

function TileCenterIcon({ kind }: { kind: IndustryIconKind }) {
  const baseClass =
    'relative size-16 text-white transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-90 group-hover:opacity-0 group-focus-visible:scale-90 group-focus-visible:opacity-0';

  switch (kind) {
    case 'tech':
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={baseClass}>
          <g transform="translate(3.3332 3.3332)">
            <path
              d="M55.3337 0C56.438 0.000176202 57.3335 0.895689 57.3337 2V34C57.3337 35.1045 56.4381 35.9998 55.3337 36H31.3337C30.2291 36 29.3337 35.1046 29.3337 34V2C29.3338 0.89558 30.2292 0 31.3337 0H55.3337ZM40.6667 26V31.334H46.0241V26H40.6667Z"
              fill="currentColor"
            />
            <path
              d="M2.60606 0.000326157C1.16677 0.000326157 0 1.16107 0 2.59292V44.0744C0 45.5062 1.16677 46.667 2.60606 46.667H21.3333V52.0003H15.3333V57.3337H42V52.0003H36V46.667H57.3333V41.4818H5.21212V5.18551H23.3333L23.3333 0.000326157H2.60606Z"
              fill="currentColor"
            />
          </g>
        </svg>
      );
    case 'healthcare':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={baseClass}>
          <path
            d="M14.25 9.75293V3.25391L9.75195 3.25V9.75293H3.25V14.251H9.75195V20.7529H14.25V14.251H20.749L20.7529 9.75293H14.25Z"
            fill="currentColor"
          />
        </svg>
      );
    case 'travel':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={baseClass}>
          <path
            d="M21.1396 2.86134C21.1396 2.86134 21.3107 3.21313 21.3322 3.26512C21.3751 3.36898 21.4305 3.5151 21.4868 3.69676C21.5991 4.05871 21.7178 4.57018 21.7445 5.17496C21.7988 6.40175 21.4707 7.9933 20.0109 9.44555C19.9938 9.46256 19.9759 9.47873 19.9573 9.49401L14.065 14.3215L11.4735 16.555L11.8048 20.1995C11.8363 20.5461 11.6252 20.8689 11.295 20.9789L9.09746 21.7114C8.73334 21.8328 8.33636 21.6597 8.17753 21.3103L6.4626 17.5376L2.68974 15.8228C2.34031 15.664 2.16718 15.267 2.28857 14.9028L3.02109 12.7054C3.13116 12.3752 3.4539 12.1641 3.8005 12.1956L7.44526 12.5269L9.67862 9.93591L14.4996 4.03776C14.5154 4.01836 14.5322 3.99977 14.5499 3.98206C16.0057 2.52638 17.5986 2.20051 18.8256 2.25567C19.4306 2.28287 19.9422 2.40169 20.3042 2.51406C20.4859 2.57045 20.632 2.62588 20.7358 2.66877C20.7878 2.69024 21.1396 2.86134 21.1396 2.86134Z"
            fill="currentColor"
          />
          <path
            d="M11.6527 5.15005L8.52896 8.97183L7.79909 9.81858L3.71091 7.35962C3.51313 7.24066 3.38113 7.03726 3.35305 6.80817C3.32497 6.57909 3.40393 6.34983 3.56712 6.18662L6.0689 3.68457L11.6527 5.15005Z"
            fill="currentColor"
          />
          <path
            d="M18.8483 12.3416L15.0294 15.4703L14.1815 16.2011L16.6399 20.2879C16.7589 20.4857 16.9623 20.6177 17.1914 20.6458C17.4204 20.6738 17.6497 20.5949 17.8129 20.4317L20.3151 17.9301L18.8483 12.3416Z"
            fill="currentColor"
          />
        </svg>
      );
    case 'retail':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={baseClass}>
          <path
            d="M12 1.75C14.0711 1.75 15.75 3.42893 15.75 5.5V6.75H18.6016L21.7324 20.8369L21.75 20.918V22.25H2.25V20.918L2.26758 20.8369L5.39844 6.75H8.25V5.5C8.25 3.42893 9.92893 1.75 12 1.75ZM15.9277 20.748H20.1758L18.0127 11.0156L15.9277 20.748ZM9.25 11.25H13.25V9.75H9.25V11.25ZM12 3.25C10.7574 3.25 9.75 4.25736 9.75 5.5V6.75H14.25V5.5C14.25 4.25736 13.2426 3.25 12 3.25Z"
            fill="currentColor"
          />
        </svg>
      );
    case 'financial':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={baseClass}>
          <path
            d="M1.25 4C1.25 3.58579 1.58579 3.25 2 3.25H22C22.4142 3.25 22.75 3.58579 22.75 4V8.25H1.25V4ZM1.25 9.75H22.75V20C22.75 20.4142 22.4142 20.75 22 20.75H2C1.58579 20.75 1.25 20.4142 1.25 20V9.75ZM11 16.75H13V15.25H11V16.75ZM15 16.75H19V15.25H15V16.75Z"
            fill="currentColor"
            fillRule="evenodd"
            clipRule="evenodd"
          />
        </svg>
      );
    case 'education':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={baseClass}>
          <path
            d="M22.3354 7.41771C22.5895 7.54475 22.75 7.80445 22.75 8.08853C22.75 8.3726 22.5895 8.6323 22.3354 8.75935L12 13.9271L1.66459 8.75935C1.4105 8.6323 1.25 8.3726 1.25 8.08853C1.25 7.80445 1.4105 7.54475 1.66459 7.41771L12 2.25L22.3354 7.41771Z"
            fill="currentColor"
          />
          <path
            d="M6.2511 10.4999L7.7511 10.5002L7.75012 15.5365L12 17.6615L16.249 15.5365V10.5H17.749V16.4635L12.0001 19.3386L6.24994 16.4635L6.2511 10.4999Z"
            fill="currentColor"
            fillRule="evenodd"
            clipRule="evenodd"
          />
          <path
            d="M19.25 16.8229V9H20.75V16.8229L22.6708 20.6646C22.7871 20.8971 22.7746 21.1732 22.638 21.3943C22.5013 21.6154 22.2599 21.75 22 21.75H18C17.7401 21.75 17.4987 21.6154 17.362 21.3943C17.2254 21.1732 17.2129 20.8971 17.3292 20.6646L19.25 16.8229Z"
            fill="currentColor"
          />
        </svg>
      );
    case 'government':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={baseClass}>
          <path
            d="M22.7502 7.3877V9.5625H1.25015V7.3877L12.0002 0.9375L22.7502 7.3877ZM12.0002 4.8125C11.4479 4.8125 11.0002 5.26022 11.0002 5.8125C11.0002 6.36478 11.4479 6.8125 12.0002 6.8125C12.5524 6.8125 13.0002 6.36479 13.0002 5.8125C13.0002 5.26022 12.5524 4.8125 12.0002 4.8125Z"
            fill="currentColor"
          />
          <path d="M4.00015 7.8125H6.00015V19.8125H4.00015V7.8125ZM8.00015 7.8125H10.0002V19.8125H8.00015V7.8125Z" fill="currentColor" />
          <path d="M14.0002 7.8125H16.0002V19.8125H14.0002V7.8125ZM18.0002 7.8125H20.0002V19.8125H18.0002V7.8125Z" fill="currentColor" />
          <path d="M22.7502 20.502L20.3107 18.0625H3.68961L1.25015 20.502V22.5625H22.7502V20.502Z" fill="currentColor" />
        </svg>
      );
    case 'telecom':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={baseClass}>
          <path
            d="M19.5002 11.4999C19.5002 7.63388 16.3662 4.49988 12.5002 4.49988V2.49988C17.4708 2.49988 21.5002 6.52932 21.5002 11.4999H19.5002ZM16.0002 10.9999C16.0002 9.34302 14.657 7.99988 13.0002 7.99988V5.99988C15.7616 5.99988 18.0002 8.23845 18.0002 10.9999H16.0002Z"
            fill="currentColor"
            fillRule="evenodd"
            clipRule="evenodd"
          />
          <path
            d="M8.00019 2.49988H2.50019C2.50019 15.1665 8.83352 21.4999 21.5002 21.4999V15.9999L17.0002 13.9999L14.0002 16.9999C10.3057 15.4165 8.58352 13.6943 7.00019 9.99988L10.0002 6.99988L8.00019 2.49988Z"
            fill="currentColor"
          />
        </svg>
      );
    case 'fitness':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={baseClass}>
          <path
            d="M3.40466 16.6787L2.5597 17.5236C1.47847 18.6049 1.47847 20.3579 2.5597 21.4391C3.64092 22.5203 5.39393 22.5203 6.47515 21.4391L7.32011 20.5941L5.93954 19.2136L5.09458 20.0585C4.77583 20.3773 4.25902 20.3773 3.94027 20.0585C3.62151 19.7398 3.62151 19.223 3.94027 18.9042L4.78523 18.0592L3.40466 16.6787Z"
            fill="currentColor"
          />
          <path
            d="M18.9035 3.94149C19.2222 3.62273 19.739 3.62273 20.0578 3.94149C20.3765 4.26024 20.3765 4.77705 20.0578 5.0958L19.2128 5.94076L20.5934 7.32133L21.4383 6.47637C22.5196 5.39515 22.5196 3.64214 21.4383 2.56092C20.3571 1.47969 18.6041 1.47969 17.5229 2.56092L16.6779 3.40588L18.0585 4.78645L18.9035 3.94149Z"
            fill="currentColor"
          />
          <path
            d="M8.5262 11.8413C8.67284 11.7261 8.82056 11.6217 8.93124 11.5699C9.82663 11.1508 10.258 10.8958 10.5769 10.5769C10.8958 10.258 11.1508 9.82664 11.5699 8.93124C11.6217 8.82057 11.7261 8.67284 11.8413 8.5262C12.0173 8.30215 12.1053 8.19013 12.24 8.18207C12.3746 8.17401 12.4808 8.28019 12.6932 8.49254L15.5058 11.3052C15.7182 11.5176 15.8244 11.6238 15.8163 11.7584C15.8083 11.8931 15.6962 11.9811 15.4722 12.1571C15.3255 12.2722 15.1778 12.3767 15.0671 12.4285C14.1717 12.8476 13.7404 13.1026 13.4215 13.4215C13.1026 13.7404 12.8476 14.1718 12.4285 15.0671C12.3767 15.1778 12.2722 15.3256 12.1571 15.4722C11.9811 15.6962 11.8931 15.8083 11.7584 15.8163C11.6238 15.8244 11.5176 15.7182 11.3052 15.5058L8.49254 12.6932C8.28019 12.4808 8.17401 12.3746 8.18207 12.24C8.19013 12.1053 8.30215 12.0173 8.5262 11.8413Z"
            fill="currentColor"
          />
          <path
            d="M15.5 1.25C15.6989 1.25 15.8897 1.32902 16.0303 1.46967L22.5303 7.96967C22.671 8.11032 22.75 8.30109 22.75 8.5C22.75 8.69891 22.671 8.88968 22.5303 9.03033L19.0303 12.5303C18.7374 12.8232 18.2626 12.8232 17.9697 12.5303L11.4697 6.03033C11.1768 5.73744 11.1768 5.26256 11.4697 4.96967L14.9697 1.46967C15.1103 1.32902 15.3011 1.25 15.5 1.25Z"
            fill="currentColor"
          />
          <path
            d="M5.5 11.25C5.69891 11.25 5.88968 11.329 6.03033 11.4697L12.5303 17.9697C12.671 18.1103 12.75 18.3011 12.75 18.5C12.75 18.6989 12.671 18.8897 12.5303 19.0303L9.03033 22.5303C8.73744 22.8232 8.26256 22.8232 7.96967 22.5303L1.46967 16.0303C1.17678 15.7374 1.17678 15.2626 1.46967 14.9697L4.96967 11.4697C5.11032 11.329 5.30109 11.25 5.5 11.25Z"
            fill="currentColor"
          />
        </svg>
      );
  }
}

function IndustryCard({ tile, hiddenOnTab }: { tile: IndustryTile; hiddenOnTab?: boolean }) {
  return (
    <Link
      href={tile.href}
      tabIndex={hiddenOnTab ? -1 : undefined}
      aria-hidden={hiddenOnTab ? true : undefined}
      className="group flex flex-col items-center gap-6 outline-none"
    >
      <div
        className="group-focus-visible:-outline-offset-2 relative isolate flex aspect-[347/346] w-full items-center justify-center overflow-hidden rounded-xl border border-gray-200 group-focus-visible:outline-2 group-focus-visible:outline-[var(--tile-ring)]"
        style={
          {
            backgroundColor: tile.bgColor,
            color: tile.bgColor,
            transition:
              'background-color 300ms cubic-bezier(0.23, 1, 0.32, 1), color 300ms cubic-bezier(0.23, 1, 0.32, 1)',
            '--tile-ring': tile.ringColor,
          } as React.CSSProperties
        }
      >
        <TileBackgroundPattern pattern={tile.pattern} />

        <Image
          src="/images/features/grain.2yo71lp6k8fnp.webp"
          alt=""
          aria-hidden="true"
          fill
          referrerPolicy="no-referrer"
          sizes="(min-width: 1024px) 347px, 420px"
          className="pointer-events-none object-cover opacity-35 mix-blend-color-dodge"
        />

        <TileCenterIcon kind={tile.icon} />

        {/* Hover/Focus Conversational Preview Bubbles */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] translate-y-2 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
        >
          <div className="w-[292px] max-w-[calc(100%-32px)]">
            <div className="flex w-[292px] max-w-full flex-col gap-4">
              <div
                className="w-fit max-w-[241px] self-end rounded-[20px] bg-white/20 px-4 py-3 backdrop-blur-xl shadow-[0_2px_4px_rgba(0,0,0,0.02),0_6px_6px_rgba(0,0,0,0.02),0_14px_9px_rgba(0,0,0,0.01)]"
              >
                <p className="font-medium text-[14px] text-white leading-[1.5] tracking-[-0.02em]">
                  {tile.userPrompt}
                </p>
              </div>
              <div className="flex w-[268px] max-w-full flex-col self-start rounded-[20px] bg-bg-surface-raised-v2 px-4 py-3 shadow-[0_2px_4px_rgba(0,0,0,0.02),0_6px_6px_rgba(0,0,0,0.02),0_14px_9px_rgba(0,0,0,0.01)]">
                <p className="font-medium text-[14px] text-text-heading-v2 leading-[1.4] tracking-[-0.02em]">
                  {tile.agentReply}
                </p>
                <div className="mt-3 flex items-center gap-1.5 text-blue-600">
                  <BrandMark className="h-4 w-5 shrink-0 text-blue-600" />
                  <span className="font-medium text-[13px] leading-[1.5] tracking-[-0.02em]">
                    Cadence Agent
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <span className="relative inline-flex items-center text-desktop-h7-medium text-gray-900 group-hover:text-blue-600 transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:-translate-x-2">
        {tile.title}
        <ArrowRight
          aria-hidden="true"
          className="-translate-y-1/2 absolute top-1/2 left-full ml-1.5 h-5 w-5 text-blue-600 opacity-0 transition-opacity duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:opacity-100 group-focus-visible:opacity-100"
        />
      </span>
    </Link>
  );
}

export function IndustryCarouselSection() {
  const [pageIndex, setPageIndex] = useState(0);
  const maxPageIndex = Math.max(0, INDUSTRIES.length - 3);

  const handlePrev = () => {
    setPageIndex((prev) => Math.max(0, prev - 3));
  };

  const handleNext = () => {
    setPageIndex((prev) => Math.min(maxPageIndex, prev + 3));
  };

  return (
    <section
      id="industries"
      className="w-full bg-bg-surface-v2 overflow-visible border-y lg:border-y-0 border-border-subtle-v2"
    >
      <div className="mx-auto max-w-[1240px] lg:border border-border-subtle-v2 bg-bg-surface-v2">
        <div className="flex flex-col gap-10 px-5 py-12 sm:px-6 lg:gap-16 lg:px-20 lg:py-20">
          <div className="flex items-end justify-between gap-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            >
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-600">
                Industry Deployments
              </p>
              <h2 className="mt-3 text-balance text-left text-mobile-h2-medium text-text-heading-v2 lg:text-desktop-h3-medium">
                Built for your industry{' '}
                <span className="text-text-paragraph-4-v2">
                  and the
                  <br className="hidden lg:block" /> systems it already runs on
                </span>
              </h2>
            </motion.div>

            {/* Desktop Carousel Prev / Next Controls */}
            <div className="hidden shrink-0 items-center gap-3 lg:flex">
              <span className="text-xs font-medium text-gray-500 tabular-nums">
                {Math.floor(pageIndex / 3) + 1} / {Math.ceil(INDUSTRIES.length / 3)}
              </span>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  aria-label="Previous industries"
                  disabled={pageIndex === 0}
                  onClick={handlePrev}
                  className="flex size-9 cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-700 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2 disabled:cursor-default disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:bg-white disabled:hover:text-gray-700"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Next industries"
                  disabled={pageIndex >= maxPageIndex}
                  onClick={handleNext}
                  className="flex size-9 cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-700 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2 disabled:cursor-default disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:bg-white disabled:hover:text-gray-700"
                >
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Desktop 3-Column Sliding Strip */}
          <div className="hidden overflow-hidden lg:block">
            <div
              className="flex"
              style={{
                gap: '20px',
                transform: `translateX(calc(-${pageIndex} * (100% + 20px) / 3))`,
                transition: 'transform 620ms cubic-bezier(0.23, 1, 0.32, 1)',
              }}
            >
              {INDUSTRIES.map((tile, idx) => {
                const isVisible = idx >= pageIndex && idx < pageIndex + 3;
                return (
                  <div
                    key={tile.slug}
                    className="shrink-0"
                    style={{ width: 'calc((100% - 40px) / 3)' }}
                  >
                    <IndustryCard tile={tile} hiddenOnTab={!isVisible} />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mobile Horizontal Snap Scroller */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:hidden"
          >
            <div
              className="-mx-5 sm:-mx-6 flex scroll-px-5 sm:scroll-px-6 gap-3 overflow-x-auto px-5 sm:px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              style={{ scrollSnapType: 'x mandatory' }}
            >
              {INDUSTRIES.map((tile) => (
                <div
                  key={tile.slug}
                  className="w-[82vw] max-w-[360px] shrink-0"
                  style={{ scrollSnapAlign: 'start' }}
                >
                  <IndustryCard tile={tile} />
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
