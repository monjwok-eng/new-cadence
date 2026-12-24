'use client';

import React, { useEffect, useId, useState } from 'react';
import { motion } from 'motion/react';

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
  const eyeAnimClass = !isBlinking
    ? ''
    : blinkState.mode === 'double'
      ? 'cadence-eye-blink-double'
      : 'cadence-eye-blink-single';

  const bodyGradId = `cadence-body-${uid}`;
  const tuftGradId = `cadence-tuft-${uid}`;
  const pawGradId = `cadence-paw-${uid}`;
  const eyeGradId = `cadence-eye-${uid}`;

  return (
    <svg
      viewBox="150 320 1320 392"
      width={1320}
      height={392}
      style={{ aspectRatio: '1320 / 392' }}
      className={`block shrink-0 select-none ${className}`}
      role="img"
      aria-label="Cadence"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient id={bodyGradId} cx="38%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#1f8bff" />
          <stop offset="42%" stopColor="#0055ff" />
          <stop offset="82%" stopColor="#0035e6" />
          <stop offset="100%" stopColor="#001fb8" />
        </radialGradient>

        <linearGradient id={tuftGradId} x1="400" y1="330" x2="585" y2="500" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2a96ff" />
          <stop offset="55%" stopColor="#0055ff" />
          <stop offset="100%" stopColor="#002bd4" />
        </linearGradient>

        <radialGradient id={pawGradId} cx="38%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#2b95ff" />
          <stop offset="55%" stopColor="#0052ff" />
          <stop offset="100%" stopColor="#0025c4" />
        </radialGradient>

        <linearGradient id={eyeGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="80%" stopColor="#f1f5ff" />
          <stop offset="100%" stopColor="#dce7ff" />
        </linearGradient>
      </defs>

      {/* Mascot Dome Head */}
      <path
        d="M210 688 C210 520 302 424 410 424 C518 424 602 518 602 688 Z"
        fill={`url(#${bodyGradId})`}
      />

      {/* Top Hair Swoop / Tuft */}
      <path
        d="M402 406 C386 356 424 326 474 334 C544 346 614 398 596 462 C584 494 550 502 516 490 C486 480 462 454 446 436 C426 428 410 420 402 406 Z"
        fill={`url(#${tuftGradId})`}
      />
      <path
        d="M472 440 C496 424 528 422 552 436"
        stroke="#0024b0"
        strokeOpacity="0.28"
        strokeWidth="12"
        strokeLinecap="round"
        fill="none"
      />

      {/* Left Peeking Hand (3 rounded fingers) */}
      <g>
        <ellipse cx="188" cy="656" rx="34" ry="34" fill={`url(#${pawGradId})`} />
        <ellipse cx="236" cy="648" rx="37" ry="39" fill={`url(#${pawGradId})`} />
        <ellipse cx="284" cy="654" rx="35" ry="36" fill={`url(#${pawGradId})`} />
      </g>

      {/* Right Peeking Hand (3 rounded fingers) */}
      <g>
        <ellipse cx="526" cy="654" rx="35" ry="36" fill={`url(#${pawGradId})`} />
        <ellipse cx="574" cy="648" rx="37" ry="39" fill={`url(#${pawGradId})`} />
        <ellipse cx="622" cy="656" rx="34" ry="34" fill={`url(#${pawGradId})`} />
      </g>

      {/* Animated Eyes */}
      <g
        key={blinkState.cycle}
        onAnimationEnd={() => {
          if (isBlinking) {
            setBlinkState((prev) => ({ mode: 'idle', cycle: prev.cycle }));
          }
        }}
      >
        <g transform="translate(349.8 568.5) rotate(15.7)">
          <rect
            x={-37}
            y={-63}
            width={74}
            height={126}
            rx={37}
            fill={`url(#${eyeGradId})`}
            className={eyeAnimClass}
            style={{ transformOrigin: '0 0', willChange: 'transform' }}
          />
        </g>

        <g transform="translate(474.4 590.7) rotate(12.6)">
          <rect
            x={-36.5}
            y={-60.5}
            width={73}
            height={121}
            rx={35}
            fill={`url(#${eyeGradId})`}
            className={eyeAnimClass}
            style={{ transformOrigin: '0 0', willChange: 'transform' }}
          />
        </g>
      </g>

      {/* Wordmark */}
      <text
        x="658"
        y="626"
        fill="#0b0f17"
        fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, sans-serif"
        fontSize="218"
        fontWeight="800"
        letterSpacing="-7"
      >
        Cadence
      </text>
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
