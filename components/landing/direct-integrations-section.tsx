'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { motion } from 'motion/react';
import { BrandMark } from '@/components/ui/brand-loader';

type IntegrationId =
  | 'all'
  | 'whatsapp'
  | 'crisp'
  | 'zendesk'
  | 'freshdesk'
  | 'slack'
  | 'gcal'
  | 'messenger'
  | 'intercom'
  | 'hubspot';

interface OrbitalNode {
  id: Exclude<IntegrationId, 'all'>;
  name: string;
  iconSrc: string;
  x: number;
  y: number;
  size: number;
  bgClass: string;
  borderClass?: string;
  imgClass: string;
}

// Coordinates aligned to a 1002 x 432 orbital canvas around the 176x176 center hub
const ORBITAL_NODES: OrbitalNode[] = [
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    iconSrc: '/images/integrations/whatsapp.png',
    x: 86,
    y: 55,
    size: 80,
    bgClass: 'bg-white',
    borderClass: 'border border-[#EAECF0]',
    imgClass: 'p-[22%] object-contain',
  },
  {
    id: 'crisp',
    name: 'Crisp',
    iconSrc: '/images/integrations/crisp.png',
    x: 220,
    y: 39,
    size: 112,
    bgClass: 'bg-[#1972F5]',
    imgClass: 'h-full w-full object-cover scale-[1.06]',
  },
  {
    id: 'zendesk',
    name: 'Zendesk',
    iconSrc: '/images/integrations/zendesk.png',
    x: 60,
    y: 193,
    size: 96,
    bgClass: 'bg-[#04363D]',
    imgClass: 'h-full w-full object-cover scale-[1.06]',
  },
  {
    id: 'freshdesk',
    name: 'Freshdesk',
    iconSrc: '/images/integrations/freshdesk.png',
    x: 234,
    y: 283,
    size: 80,
    bgClass: 'bg-white',
    borderClass: 'border border-[#EAECF0]',
    imgClass: 'p-[14%] object-contain',
  },
  {
    id: 'slack',
    name: 'Slack',
    iconSrc: '/images/integrations/slack.png',
    x: 582,
    y: 40,
    size: 80,
    bgClass: 'bg-[#3F1C47]',
    imgClass: 'p-[24%] object-contain',
  },
  {
    id: 'gcal',
    name: 'Google Calendar',
    iconSrc: '/images/integrations/google-calendar.svg',
    x: 741,
    y: 32,
    size: 128,
    bgClass: 'bg-white',
    borderClass: 'border-2 border-[#EAECF0]',
    imgClass: 'p-[22%] object-contain',
  },
  {
    id: 'messenger',
    name: 'Messenger',
    iconSrc: '/images/integrations/messenger.png',
    x: 855,
    y: 170,
    size: 80,
    bgClass: 'bg-white',
    borderClass: 'border border-[#EAECF0]',
    imgClass: 'p-[22%] object-contain',
  },
  {
    id: 'intercom',
    name: 'Intercom',
    iconSrc: '/images/integrations/intercom.svg',
    x: 582,
    y: 297,
    size: 96,
    bgClass: 'bg-[#1F8DED]',
    imgClass: 'p-[25%] object-contain brightness-0 invert',
  },
  {
    id: 'hubspot',
    name: 'HubSpot',
    iconSrc: '/images/integrations/hubspot.svg',
    x: 763,
    y: 283,
    size: 84,
    bgClass: 'bg-[#FF7A59]',
    imgClass: 'p-[25%] object-contain brightness-0 invert',
  },
];

const RING_RADII = [192, 254, 322, 396, 465, 544, 611, 678];

export function DirectIntegrationsSection() {
  const [selectedId, setSelectedId] = useState<IntegrationId>('all');

  const toggleNode = (id: Exclude<IntegrationId, 'all'>) => {
    setSelectedId((prev) => (prev === id ? 'all' : id));
  };

  return (
    <section
      id="integrations"
      className="w-full overflow-visible border-y border-border-subtle-v2 bg-bg-surface-v2 lg:border-y-0"
    >
      <div className="mx-auto max-w-[1240px] border-border-subtle-v2 bg-bg-surface-v2 lg:border-x lg:border-b">
        <div className="mx-auto max-w-screen-xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20 xl:py-32">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto max-w-xl text-center lg:max-w-3xl"
          >
            <p className="text-sm font-bold uppercase tracking-wide text-blue-600">
              Supercharge your chatbot
            </p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-gray-900 sm:mt-6 sm:text-4xl lg:text-5xl">
              <button
                type="button"
                onClick={() => setSelectedId('all')}
                className="cursor-pointer hover:text-blue-600"
                style={{
                  textDecorationLine: 'underline',
                  textDecorationStyle: 'dotted',
                  textUnderlineOffset: '4px',
                }}
              >
                Direct integrations
              </button>{' '}
              with your favorite tools
            </h2>
            <p className="mt-4 text-base text-gray-700 sm:text-lg">
              With native integrations into platforms like{' '}
              <button
                type="button"
                onClick={() => toggleNode('crisp')}
                className={`cursor-pointer hover:text-blue-600 ${
                  selectedId === 'crisp' ? 'font-medium text-blue-600' : ''
                }`}
                style={{
                  textDecorationLine: 'underline',
                  textDecorationStyle: 'dotted',
                  textUnderlineOffset: '3px',
                }}
              >
                Crisp
              </button>
              ,{' '}
              <button
                type="button"
                onClick={() => toggleNode('slack')}
                className={`cursor-pointer hover:text-blue-600 ${
                  selectedId === 'slack' ? 'font-medium text-blue-600' : ''
                }`}
                style={{
                  textDecorationLine: 'underline',
                  textDecorationStyle: 'dotted',
                  textUnderlineOffset: '3px',
                }}
              >
                Slack
              </button>
              , and{' '}
              <button
                type="button"
                onClick={() => toggleNode('zendesk')}
                className={`cursor-pointer hover:text-blue-600 ${
                  selectedId === 'zendesk' ? 'font-medium text-blue-600' : ''
                }`}
                style={{
                  textDecorationLine: 'underline',
                  textDecorationStyle: 'dotted',
                  textUnderlineOffset: '3px',
                }}
              >
                Zendesk
              </button>
              , our chatbot becomes an extended arm of your existing toolkit.
            </p>
          </motion.div>

          {/* Concentric Orbital Integrations Diagram */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-12 max-w-5xl sm:mt-16"
          >
            {/* Mobile Circular Orbs Grid */}
            <div className="flex flex-col items-center gap-8 md:hidden">
              <button
                type="button"
                onClick={() => setSelectedId('all')}
                aria-label="Cadence integrations hub"
                className="flex h-24 w-24 cursor-pointer items-center justify-center rounded-full border border-[#528BFF] bg-white text-[#155EEF] shadow-[0_18px_36px_-10px_rgba(16,24,40,0.14)] transition-transform hover:scale-105"
              >
                <BrandMark className="h-12 w-12" />
              </button>
              <div className="grid w-full grid-cols-3 gap-x-4 gap-y-6">
                {ORBITAL_NODES.map((node) => {
                  const isSelected = selectedId === node.id;
                  const isHighlighted = selectedId === 'all' || isSelected;
                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => toggleNode(node.id)}
                      className={`flex cursor-pointer flex-col items-center gap-2 transition-all duration-150 ${
                        isSelected
                          ? 'scale-105'
                          : isHighlighted
                            ? 'opacity-100'
                            : 'opacity-40 hover:opacity-100'
                      }`}
                    >
                      <span
                        className={`flex h-14 w-14 items-center justify-center overflow-hidden rounded-full shadow-[0_10px_24px_-6px_rgba(16,24,40,0.12)] ${node.bgClass} ${
                          node.borderClass ?? ''
                        } ${isSelected ? 'ring-4 ring-blue-500/25' : ''}`}
                      >
                        <Image
                          src={node.iconSrc}
                          alt={node.name}
                          width={56}
                          height={56}
                          unoptimized
                          className={node.imgClass}
                        />
                      </span>
                      <span className="text-xs font-medium text-gray-700">
                        {node.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Desktop 1002x432 Concentric Rings + Floating Circular Orbs */}
            <div className="relative hidden aspect-[1002/432] w-full overflow-hidden md:block">
              <svg
                viewBox="0 0 1002 432"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <defs>
                  <radialGradient
                    id="integrations-orbital-fade"
                    cx="0"
                    cy="0"
                    r="1"
                    gradientUnits="userSpaceOnUse"
                    gradientTransform="translate(501 216) rotate(90) scale(216 501)"
                  >
                    <stop stopColor="white" stopOpacity="0.82" />
                    <stop offset="1" stopColor="white" stopOpacity="0.08" />
                  </radialGradient>
                  <mask
                    id="integrations-orbital-mask"
                    style={{ maskType: 'alpha' }}
                    maskUnits="userSpaceOnUse"
                    x="0"
                    y="0"
                    width="1002"
                    height="432"
                  >
                    <rect
                      width="1002"
                      height="432"
                      fill="url(#integrations-orbital-fade)"
                    />
                  </mask>
                </defs>

                <g mask="url(#integrations-orbital-mask)">
                  {RING_RADII.map((radius) => (
                    <circle
                      key={radius}
                      opacity="0.48"
                      cx="501"
                      cy="216"
                      r={radius}
                      stroke="#155EEF"
                      strokeWidth="1.75"
                    />
                  ))}
                </g>
              </svg>

              {/* Center White Cadence Hub Orb (176x176 at 413, 130) */}
              <button
                type="button"
                onClick={() => setSelectedId('all')}
                aria-label="Show all Cadence direct integrations"
                style={{
                  left: '41.218%',
                  top: '30.093%',
                  width: '17.565%',
                }}
                className="absolute z-10 flex aspect-square cursor-pointer items-center justify-center rounded-full border border-[#528BFF] bg-white text-[#155EEF] shadow-[0_24px_48px_-12px_rgba(16,24,40,0.14),0_8px_18px_-4px_rgba(16,24,40,0.06)] transition-transform duration-200 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-4"
              >
                <BrandMark className="h-[52%] w-[52%]" />
              </button>

              {/* 9 Asymmetric Floating Circular Tool Orbs */}
              {ORBITAL_NODES.map((node) => {
                const isSelected = selectedId === node.id;
                const isHighlighted = selectedId === 'all' || isSelected;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => toggleNode(node.id)}
                    title={node.name}
                    aria-label={`${node.name} integration`}
                    style={{
                      left: `${(node.x / 1002) * 100}%`,
                      top: `${(node.y / 432) * 100}%`,
                      width: `${(node.size / 1002) * 100}%`,
                    }}
                    className={`group absolute z-10 flex aspect-square cursor-pointer items-center justify-center overflow-hidden rounded-full shadow-[0_20px_36px_-10px_rgba(16,24,40,0.14),0_6px_14px_-4px_rgba(16,24,40,0.06)] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-4 ${node.bgClass} ${
                      node.borderClass ?? ''
                    } ${
                      isSelected
                        ? 'scale-105 ring-4 ring-blue-500/30 opacity-100'
                        : isHighlighted
                          ? 'opacity-100 hover:scale-105'
                          : 'opacity-35 hover:opacity-95'
                    }`}
                  >
                    <Image
                      src={node.iconSrc}
                      alt={node.name}
                      width={node.size}
                      height={node.size}
                      unoptimized
                      className={node.imgClass}
                    />
                  </button>
                );
              })}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
