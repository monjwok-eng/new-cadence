'use client';

import React, { useEffect, useId, useState } from 'react';
import { motion } from 'motion/react';

const MASCOT_LOGO_SRC = '/assets/aistudio/Glossy_Blue_Cadence_Mascot_Logo_8c227c8b.png';

export function BrandMark({ className = 'h-7 w-8' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 32 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M5 12.5C5 6.5 11 3.5 19.5 3.5C24.5 3.5 27.5 6 27.5 9.2C27.5 12.1 24.2 13.8 19.5 13.8C14.2 13.8 10.2 12.2 6.2 14.2C5.4 14.6 5 13.8 5 12.5Z"
        fill="currentColor"
      />
      <path
        d="M27 15.5C27 21.5 21 24.5 12.5 24.5C7.5 24.5 4.5 22 4.5 18.8C4.5 15.9 7.8 14.2 12.5 14.2C17.8 14.2 21.8 15.8 25.8 13.8C26.6 13.4 27 14.2 27 15.5Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function CadenceLogo({ className = 'h-8 w-auto' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const [blinkState, setBlinkState] = useState<{
    mode: 'idle' | 'single' | 'double';
    cycle: number;
  }>({ mode: 'idle', cycle: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPreference = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) {
        setBlinkState((prev) =>
          prev.mode === 'idle' ? prev : { mode: 'idle', cycle: prev.cycle }
        );
      }
    };
    syncPreference();
    mq.addEventListener('change', syncPreference);
    return () => mq.removeEventListener('change', syncPreference);
  }, []);

  useEffect(() => {
    if (reducedMotion || blinkState.mode !== 'idle') return;
    const isInitial = blinkState.cycle === 0;
    const delayMs = isInitial
      ? 1800 + Math.random() * 1400
      : 3000 + Math.random() * 2000;

    const timer = window.setTimeout(() => {
      const nextMode = Math.random() < 0.24 ? 'double' : 'single';
      setBlinkState((prev) => ({ mode: nextMode, cycle: prev.cycle + 1 }));
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [reducedMotion, blinkState.mode, blinkState.cycle]);

  const isBlinking = !reducedMotion && blinkState.mode !== 'idle';
  const eyeAnimClass =
    blinkState.mode === 'double'
      ? 'cadence-eye-blink-double'
      : blinkState.mode === 'single'
        ? 'cadence-eye-blink-single'
        : '';
  const lidAnimClass =
    blinkState.mode === 'double'
      ? 'cadence-lid-cover-double'
      : blinkState.mode === 'single'
        ? 'cadence-lid-cover-single'
        : '';

  const leftClipId = `cadence-eye-l-${uid}`;
  const rightClipId = `cadence-eye-r-${uid}`;
  const leftSkinGradId = `cadence-skin-l-${uid}`;
  const rightSkinGradId = `cadence-skin-r-${uid}`;
  const softFeatherId = `cadence-feather-${uid}`;

  return (
    <svg
      viewBox="150 320 1320 392"
      width={1320}
      height={392}
      style={{ aspectRatio: '1320 / 392' }}
      className={`block shrink-0 select-none ${className}`}
      role="img"
      aria-label="Cadence"
    >
      <defs>
        <clipPath id={leftClipId}>
          <rect
            x={349.8 - 75.5 / 2}
            y={568.5 - 129 / 2}
            width={75.5}
            height={129}
            rx={37}
            transform="rotate(15.7 349.8 568.5)"
          />
        </clipPath>
        <clipPath id={rightClipId}>
          <rect
            x={474.4 - 74.5 / 2}
            y={590.7 - 123.5 / 2}
            width={74.5}
            height={123.5}
            rx={35}
            transform="rotate(12.6 474.4 590.7)"
          />
        </clipPath>

        <linearGradient
          id={leftSkinGradId}
          x1="312"
          y1="504"
          x2="386"
          y2="634"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#0060fd" />
          <stop offset="48%" stopColor="#0049fc" />
          <stop offset="100%" stopColor="#002fe8" />
        </linearGradient>

        <linearGradient
          id={rightSkinGradId}
          x1="436"
          y1="526"
          x2="510"
          y2="650"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#0049fc" />
          <stop offset="50%" stopColor="#0035f8" />
          <stop offset="100%" stopColor="#011dce" />
        </linearGradient>

        <filter id={softFeatherId} x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="1.4" />
        </filter>
      </defs>

      {/* Original stationary mascot & wordmark */}
      <image
        href={MASCOT_LOGO_SRC}
        x={0}
        y={0}
        width={1536}
        height={1024}
        preserveAspectRatio="none"
      />

      {/* Synchronized blinking overlay (active only during a blink) */}
      {isBlinking && (
        <g
          key={blinkState.cycle}
          onAnimationEnd={() =>
            setBlinkState((prev) => ({ mode: 'idle', cycle: prev.cycle }))
          }
        >
          {/* Matched blue skin patches that seamlessly cover the static open eyes during the blink */}
          <g className={lidAnimClass} style={{ opacity: 0 }}>
            <rect
              x={349.8 - 77.5 / 2}
              y={568.5 - 131 / 2}
              width={77.5}
              height={131}
              rx={38}
              transform="rotate(15.7 349.8 568.5)"
              fill={`url(#${leftSkinGradId})`}
              filter={`url(#${softFeatherId})`}
            />
            <rect
              x={474.4 - 76.5 / 2}
              y={590.7 - 125.5 / 2}
              width={76.5}
              height={125.5}
              rx={36}
              transform="rotate(12.6 474.4 590.7)"
              fill={`url(#${rightSkinGradId})`}
              filter={`url(#${softFeatherId})`}
            />
          </g>

          {/* Left white oval eye closing vertically along its natural tilt */}
          <g transform="translate(349.8 568.5) rotate(15.7)">
            <g
              className={eyeAnimClass}
              style={{ transformOrigin: '0 0', willChange: 'transform' }}
            >
              <g transform="rotate(-15.7) translate(-349.8 -568.5)">
                <g clipPath={`url(#${leftClipId})`}>
                  <image
                    href={MASCOT_LOGO_SRC}
                    x={0}
                    y={0}
                    width={1536}
                    height={1024}
                    preserveAspectRatio="none"
                  />
                </g>
              </g>
            </g>
          </g>

          {/* Right white oval eye closing vertically along its natural tilt */}
          <g transform="translate(474.4 590.7) rotate(12.6)">
            <g
              className={eyeAnimClass}
              style={{ transformOrigin: '0 0', willChange: 'transform' }}
            >
              <g transform="rotate(-12.6) translate(-474.4 -590.7)">
                <g clipPath={`url(#${rightClipId})`}>
                  <image
                    href={MASCOT_LOGO_SRC}
                    x={0}
                    y={0}
                    width={1536}
                    height={1024}
                    preserveAspectRatio="none"
                  />
                </g>
              </g>
            </g>
          </g>
        </g>
      )}
    </svg>
  );
}

export function BrandLoader({
  themeAware = false,
  sizeClassName = 'h-10 w-12',
}: {
  themeAware?: boolean;
  sizeClassName?: string;
}) {
  return (
    <div
      role="status"
      aria-label="Loading Cadence"
      className={`flex min-h-screen items-center justify-center ${
        themeAware
          ? 'bg-neutral-50 text-[#14110f] dark:bg-neutral-950 dark:text-white'
          : 'bg-white text-[#14110f]'
      }`}
    >
      <motion.div
        animate={{ opacity: [0.4, 1, 0.4], scale: [0.95, 1.04, 0.95] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
        className="flex items-center justify-center"
      >
        <BrandMark className={sizeClassName} />
      </motion.div>
    </div>
  );
}
