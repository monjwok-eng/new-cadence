'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';

interface CustomerVertex {
  id: number;
  cx: number;
  cy: number;
  avatar: string;
  label: string;
  accent: string;
}

const CENTER = { x: 212.46, y: 200.48 };

const VERTICES: CustomerVertex[] = [
  {
    id: 0,
    cx: 212,
    cy: 73.7,
    avatar: '/images/avatars/avatar-1.jpg',
    label: 'Customer inquiry resolved via live chat',
    accent: '#7dd3fc',
  },
  {
    id: 1,
    cx: 321.6,
    cy: 137,
    avatar: '/images/avatars/avatar-2.jpg',
    label: 'Order lookup handled in CRM',
    accent: '#60a5fa',
  },
  {
    id: 2,
    cx: 321.6,
    cy: 263.5,
    avatar: '/images/avatars/avatar-3.jpg',
    label: 'Refund workflow automated in billing stack',
    accent: '#fb923c',
  },
  {
    id: 3,
    cx: 212,
    cy: 326.7,
    avatar: '/images/avatars/avatar-4.jpg',
    label: 'Voice support call resolved instantly',
    accent: '#38bdf8',
  },
  {
    id: 4,
    cx: 102.4,
    cy: 263.5,
    avatar: '/images/avatars/avatar-5.jpg',
    label: 'Complex billing issue routed with full context',
    accent: '#f59e0b',
  },
  {
    id: 5,
    cx: 102.4,
    cy: 137,
    avatar: '/images/avatars/avatar-6.jpg',
    label: 'Account onboarding guided in web chat',
    accent: '#93c5fd',
  },
];

const AVATAR_RADIUS = 40.48;

const FEATURES = [
  {
    title: 'Answer accurately',
    description:
      'Ground every reply in your approved knowledge so customers get consistent, on-brand answers.',
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="h-6 w-6 text-[#fdba74]"
      >
        <path
          d="M12 12H12.01M8 12H8.01M16 12H16.01M21 12C21 16.9706 16.9706 21 12 21C10.2289 21 8.57736 20.4884 7.18497 19.605L3 20L4.39499 16.815C3.51156 15.4226 3 13.7711 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    title: 'Take action',
    description:
      'Look up orders, update records, create tickets, and trigger workflows across your stack.',
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="h-6 w-6 text-[#fdba74]"
      >
        <path
          d="M13 3L4 14H12L11 21L20 10H12L13 3Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    title: 'Hand off cleanly',
    description:
      'When a human is needed, the full conversation, context, and customer details go with them.',
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="h-6 w-6 text-[#fdba74]"
      >
        <path
          d="M15 14L20 9L15 4"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M4 20V13C4 11.9391 4.42143 10.9217 5.17157 10.1716C5.92172 9.42143 6.93913 9 8 9H20"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
];

export function AgentLoopSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPreference = () => setReducedMotion(mediaQuery.matches);
    syncPreference();
    mediaQuery.addEventListener('change', syncPreference);
    return () => mediaQuery.removeEventListener('change', syncPreference);
  }, []);

  useEffect(() => {
    if (reducedMotion || hoveredIndex !== null) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % VERTICES.length);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [reducedMotion, hoveredIndex]);

  const currentIdx = hoveredIndex ?? activeIndex;
  const activeVertex = VERTICES[currentIdx];

  return (
    <section className="w-full bg-[#09090b] overflow-visible border-y border-white/12">
      <div className="mx-auto max-w-[1240px] px-5 py-12 sm:px-6 lg:px-20 lg:py-20 lg:border-x border-white/12 flex flex-col gap-10 lg:gap-16">
        <div className="flex flex-col items-start gap-8 lg:flex-row lg:items-center lg:gap-16">
          <motion.h2
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 text-balance font-display text-mobile-h2-medium text-white lg:text-wrap lg:text-desktop-h3-medium"
          >
            Agent that answers questions, acts in your tools,{' '}
            <span className="text-zinc-400">
              and hands off to a human only when needed.
            </span>
          </motion.h2>

          <div className="w-full shrink-0 lg:w-[425px]">
            <svg
              viewBox="0 0 425 400"
              className="mx-auto block h-auto w-full max-w-[425px] overflow-visible select-none"
              role="img"
              aria-label="The Cadence agent at the center of six customers, reaching each of them in turn."
            >
              <defs>
                {VERTICES.map((v) => (
                  <clipPath key={`clip-${v.id}`} id={`agent-hex-clip-${v.id}`}>
                    <circle cx={v.cx} cy={v.cy} r={AVATAR_RADIUS} />
                  </clipPath>
                ))}

                <linearGradient id="cadence-hub-top" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#1e293b" />
                  <stop offset="100%" stopColor="#0f172a" />
                </linearGradient>

                <linearGradient id="cadence-hub-left" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#0f172a" />
                  <stop offset="100%" stopColor="#09090b" />
                </linearGradient>

                <linearGradient id="cadence-hub-right" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#172554" />
                  <stop offset="100%" stopColor="#0b1120" />
                </linearGradient>

                <radialGradient id="cadence-active-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={activeVertex.accent} stopOpacity="0.28" />
                  <stop offset="70%" stopColor={activeVertex.accent} stopOpacity="0.06" />
                  <stop offset="100%" stopColor={activeVertex.accent} stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Soft radial ambiance behind active node */}
              <circle
                cx={activeVertex.cx}
                cy={activeVertex.cy}
                r={58}
                fill="url(#cadence-active-glow)"
                className="transition-all duration-500 ease-out"
              />

              {/* Outer hexagon edge lines */}
              <polygon
                points={VERTICES.map((v) => `${v.cx},${v.cy}`).join(' ')}
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="1"
              />

              {/* Radial spokes from center to each vertex */}
              <g>
                {VERTICES.map((v) => {
                  const isActive = v.id === currentIdx;
                  return (
                    <g key={`spoke-${v.id}`}>
                      <line
                        x1={CENTER.x}
                        y1={CENTER.y}
                        x2={v.cx}
                        y2={v.cy}
                        stroke={isActive ? v.accent : 'rgba(255,255,255,0.12)'}
                        strokeOpacity={isActive ? 0.72 : 1}
                        strokeWidth={isActive ? 1.5 : 1}
                        className="transition-all duration-300 ease-out"
                      />
                      {isActive && !reducedMotion && (
                        <circle r="3" fill={v.accent}>
                          <animateMotion
                            dur="1.4s"
                            repeatCount="indefinite"
                            path={`M ${CENTER.x} ${CENTER.y} L ${v.cx} ${v.cy}`}
                          />
                        </circle>
                      )}
                    </g>
                  );
                })}
              </g>

              {/* Customer portrait nodes */}
              {VERTICES.map((v) => {
                const isActive = v.id === currentIdx;
                return (
                  <g
                    key={`node-${v.id}`}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIndex(v.id)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    onClick={() => setActiveIndex(v.id)}
                    style={{
                      transform: isActive ? 'scale(1.045)' : 'scale(1)',
                      transformOrigin: `${v.cx}px ${v.cy}px`,
                      transition: 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  >
                    <title>{v.label}</title>
                    {/* Backing disc */}
                    <circle
                      cx={v.cx}
                      cy={v.cy}
                      r={AVATAR_RADIUS + 2}
                      fill="#09090b"
                    />
                    <image
                      href={v.avatar}
                      x={v.cx - AVATAR_RADIUS}
                      y={v.cy - AVATAR_RADIUS}
                      width={AVATAR_RADIUS * 2}
                      height={AVATAR_RADIUS * 2}
                      preserveAspectRatio="xMidYMid slice"
                      clipPath={`url(#agent-hex-clip-${v.id})`}
                      style={{
                        filter: isActive
                          ? 'grayscale(0%) contrast(1.02)'
                          : 'grayscale(100%) brightness(0.68)',
                        transition: 'filter 360ms ease',
                      }}
                    />
                    {/* Crisp border ring */}
                    <circle
                      cx={v.cx}
                      cy={v.cy}
                      r={AVATAR_RADIUS}
                      fill="none"
                      stroke={isActive ? v.accent : 'rgba(255,255,255,0.16)'}
                      strokeWidth={isActive ? 2 : 1}
                      className="transition-all duration-300"
                    />
                  </g>
                );
              })}

              {/* Center Cadence Isometric Hub */}
              <g transform={`translate(${CENTER.x}, ${CENTER.y})`}>
                {/* Outer hexagonal pedestal */}
                <polygon
                  points="0,-52 45,-26 45,26 0,52 -45,26 -45,-26"
                  fill="#09090b"
                  stroke="rgba(255,255,255,0.18)"
                  strokeWidth="1"
                />

                {/* Isometric 3-face inner cube */}
                {/* Top face */}
                <polygon
                  points="0,-46 40,-23 0,0 -40,-23"
                  fill="url(#cadence-hub-top)"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="0.9"
                />
                {/* Left face */}
                <polygon
                  points="-40,-23 0,0 0,46 -40,23"
                  fill="url(#cadence-hub-left)"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="0.9"
                />
                {/* Right face */}
                <polygon
                  points="0,0 40,-23 40,23 0,46"
                  fill="url(#cadence-hub-right)"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="0.9"
                />

                {/* Accent top seam */}
                <polyline
                  points="-39,-22.5 0,0 39,-22.5"
                  fill="none"
                  stroke={activeVertex.accent}
                  strokeOpacity="0.65"
                  strokeWidth="1.25"
                  className="transition-colors duration-300"
                />

                {/* Central Cadence emblem disc */}
                <circle
                  cx="0"
                  cy="0"
                  r="19"
                  fill="#09090b"
                  stroke={activeVertex.accent}
                  strokeOpacity="0.7"
                  strokeWidth="1.25"
                />
                <g transform="translate(-11.5, -10) scale(0.72)">
                  <path
                    d="M5 12.5C5 6.5 11 3.5 19.5 3.5C24.5 3.5 27.5 6 27.5 9.2C27.5 12.1 24.2 13.8 19.5 13.8C14.2 13.8 10.2 12.2 6.2 14.2C5.4 14.6 5 13.8 5 12.5Z"
                    fill="#ffffff"
                  />
                  <path
                    d="M27 15.5C27 21.5 21 24.5 12.5 24.5C7.5 24.5 4.5 22 4.5 18.8C4.5 15.9 7.8 14.2 12.5 14.2C17.8 14.2 21.8 15.8 25.8 13.8C26.6 13.4 27 14.2 27 15.5Z"
                    fill={activeVertex.accent}
                    className="transition-colors duration-300"
                  />
                </g>
              </g>
            </svg>
          </div>
        </div>

        {/* 3-Column Feature Grid */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-5">
          {FEATURES.map((feature, index) => (
            <div
              key={feature.title}
              className={`flex flex-col gap-3 ${
                index > 0 ? 'md:border-l md:border-white/15 md:pl-6 lg:pl-8' : ''
              }`}
            >
              {feature.icon}
              <div className="flex flex-col gap-2">
                <h3 className="text-[15px] leading-snug font-medium text-white">
                  {feature.title}
                </h3>
                <p className="text-desktop-body-m-medium text-zinc-400">
                  {feature.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
