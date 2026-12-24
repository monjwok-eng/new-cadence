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
  const bodyHighlightId = `cadence-body-hi-${uid}`;
  const tuftGradId = `cadence-tuft-${uid}`;
  const pawGradId = `cadence-paw-${uid}`;
  const pawHighlightId = `cadence-paw-hi-${uid}`;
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
        <radialGradient id={bodyGradId} cx="34%" cy="24%" r="76%">
          <stop offset="0%" stopColor="#35a2ff" />
          <stop offset="32%" stopColor="#0a6bff" />
          <stop offset="72%" stopColor="#0040f2" />
          <stop offset="100%" stopColor="#001eb0" />
        </radialGradient>

        <radialGradient id={bodyHighlightId} cx="30%" cy="22%" r="48%">
          <stop offset="0%" stopColor="#8fd1ff" stopOpacity="0.65" />
          <stop offset="60%" stopColor="#35a2ff" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#0055ff" stopOpacity="0" />
        </radialGradient>

        <radialGradient id={tuftGradId} cx="34%" cy="24%" r="75%">
          <stop offset="0%" stopColor="#46adff" />
          <stop offset="45%" stopColor="#0a6cff" />
          <stop offset="85%" stopColor="#003be8" />
          <stop offset="100%" stopColor="#001cb2" />
        </radialGradient>

        <radialGradient id={pawGradId} cx="34%" cy="26%" r="72%">
          <stop offset="0%" stopColor="#44aaff" />
          <stop offset="45%" stopColor="#0564ff" />
          <stop offset="85%" stopColor="#0035e0" />
          <stop offset="100%" stopColor="#001aa6" />
        </radialGradient>

        <radialGradient id={pawHighlightId} cx="32%" cy="28%" r="40%">
          <stop offset="0%" stopColor="#b5e4ff" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#44aaff" stopOpacity="0" />
        </radialGradient>

        <linearGradient id={eyeGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="78%" stopColor="#f2f6ff" />
          <stop offset="100%" stopColor="#d9e5ff" />
        </linearGradient>
      </defs>

      {/* Mascot Dome Head */}
      <path
        d="M214 686 C214 516 298 424 406 424 C514 424 596 514 596 686 Z"
        fill={`url(#${bodyGradId})`}
      />
      {/* Glossy Dome Specular Highlight */}
      <path
        d="M226 610 C238 486 312 432 404 432 C474 432 528 468 558 532 C498 492 418 486 346 516 C288 540 248 576 226 610 Z"
        fill={`url(#${bodyHighlightId})`}
      />

      {/* Soft Cast Shadow Under Top Swoop */}
      <path
        d="M406 426 C442 446 492 478 554 494 C570 498 584 486 586 472 C550 486 492 466 438 430 Z"
        fill="#00168a"
        fillOpacity="0.28"
      />

      {/* Top Hair Swoop / Double-Lobed Tuft */}
      <path
        d="M398 400 C382 352 422 324 474 334 C534 344 598 386 602 436 C604 464 584 492 550 494 C522 496 496 478 478 458 C488 454 504 446 512 436 C486 444 454 442 432 428 C414 418 403 410 398 400 Z"
        fill={`url(#${tuftGradId})`}
      />
      {/* Glossy Highlight on Top Tuft */}
      <path
        d="M414 374 C422 346 452 338 492 346 C526 354 556 372 572 394 C538 378 498 372 456 376 C438 378 424 378 414 374 Z"
        fill="#8cd0ff"
        fillOpacity="0.32"
      />

      {/* Left Peeking Hand (3 overlapping glossy fingers) */}
      <g>
        <ellipse cx="282" cy="656" rx="34" ry="34" fill={`url(#${pawGradId})`} />
        <ellipse cx="236" cy="648" rx="37" ry="39" fill={`url(#${pawGradId})`} />
        <ellipse cx="190" cy="657" rx="33" ry="33" fill={`url(#${pawGradId})`} />
        <ellipse cx="182" cy="648" rx="11" ry="9" fill={`url(#${pawHighlightId})`} />
      </g>

      {/* Right Peeking Hand (3 overlapping glossy fingers) */}
      <g>
        <ellipse cx="526" cy="656" rx="34" ry="34" fill={`url(#${pawGradId})`} />
        <ellipse cx="572" cy="648" rx="37" ry="39" fill={`url(#${pawGradId})`} />
        <ellipse cx="618" cy="657" rx="33" ry="33" fill={`url(#${pawGradId})`} />
        <ellipse cx="612" cy="648" rx="10" ry="8" fill={`url(#${pawHighlightId})`} />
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
        x="662"
        y="624"
        fill="#090d16"
        fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, sans-serif"
        fontSize="212"
        fontWeight="800"
        letterSpacing="-8"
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
