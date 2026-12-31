'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Check, Info, X } from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';

const NOISE_TEXTURE_URI =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E\")";

export function ToastContainer() {
  const pathname = usePathname();
  const { toasts, dismissToast } = useApp();

  if (pathname === '/login' || pathname === '/signup') {
    return null;
  }

  const visibleToasts = toasts.slice(-4);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4"
    >
      <AnimatePresence initial={false}>
        {visibleToasts.map((toast) => {
          const isSuccess = toast.variant === 'success';
          const isError = toast.variant === 'error';

          return (
            <motion.div
              key={toast.id}
              layout
              role="status"
              initial={{ opacity: 0, y: -14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.97 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto relative w-full max-w-[400px] overflow-hidden rounded-[12px] border border-white/[0.09] bg-gradient-to-b from-[#1f1f23] to-[#151518] font-sans text-[#f4f4f5] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_18px_40px_-12px_rgba(0,0,0,0.48),0_4px_12px_-2px_rgba(0,0,0,0.28)] sm:w-auto sm:min-w-[310px]"
            >
              {/* Subtle tactile grain texture */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.035] mix-blend-overlay"
                style={{ backgroundImage: NOISE_TEXTURE_URI }}
              />

              <div className="relative flex items-start gap-3 px-3.5 py-3">
                {/* Restrained status indicator */}
                {isSuccess ? (
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md bg-emerald-400/12 text-emerald-400 ring-1 ring-inset ring-emerald-400/20">
                    <Check className="size-3 stroke-[2.25]" aria-hidden="true" />
                  </span>
                ) : isError ? (
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md bg-rose-400/12 text-rose-400 ring-1 ring-inset ring-rose-400/20">
                    <AlertCircle className="size-3 stroke-[2]" aria-hidden="true" />
                  </span>
                ) : (
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md bg-white/[0.07] text-[#d4d4d8] ring-1 ring-inset ring-white/[0.1]">
                    <Info className="size-3 stroke-[2]" aria-hidden="true" />
                  </span>
                )}

                {/* Crisp typography */}
                <div className="min-w-0 flex-1 pt-[1px]">
                  <p className="text-[13.5px] leading-[1.35] font-medium tracking-[-0.012em] text-[#f4f4f5]">
                    {toast.title}
                  </p>
                  {toast.description && (
                    <p className="mt-1 text-[12.5px] leading-[1.45] font-normal tracking-[-0.004em] text-[#a1a1aa]">
                      {toast.description}
                    </p>
                  )}
                </div>

                {/* Tactile dismiss button */}
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss notification"
                  className="mt-0.5 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md border border-white/[0.08] bg-white/[0.04] text-[#a1a1aa] transition-all hover:border-white/[0.16] hover:bg-white/[0.1] hover:text-white active:scale-95 focus-visible:ring-2 focus-visible:ring-white/30 focus-visible:outline-none"
                >
                  <X className="size-3 stroke-[1.85]" />
                </button>
              </div>

              {/* Hairline auto-dismiss progress indicator */}
              <motion.div
                aria-hidden="true"
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: 4.5, ease: 'linear' }}
                className={`h-[1.5px] w-full origin-left ${
                  isSuccess
                    ? 'bg-emerald-400/45'
                    : isError
                      ? 'bg-rose-400/45'
                      : 'bg-white/20'
                }`}
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
