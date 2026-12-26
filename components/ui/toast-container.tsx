'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Check, Info, X } from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';

export function ToastContainer() {
  const pathname = usePathname();
  const { toasts, dismissToast } = useApp();

  if (pathname === '/login' || pathname === '/signup') {
    return null;
  }

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const isSuccess = toast.variant === 'success';
          const isError = toast.variant === 'error';

          return (
            <motion.div
              key={toast.id}
              layout
              role="status"
              initial={{ opacity: 0, y: -20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -14, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className={`pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-xl border bg-white px-4 py-3 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.14),0_4px_12px_-4px_rgba(0,0,0,0.06)] sm:w-auto sm:min-w-[280px] ${
                isSuccess
                  ? 'border-green-200/80'
                  : isError
                    ? 'border-rose-200'
                    : 'border-gray-200'
              }`}
            >
              {isSuccess ? (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-green-500 text-white shadow-xs">
                  <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                </span>
              ) : isError ? (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-500 text-white shadow-xs">
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              ) : (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                  <Info className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              )}

              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-900">
                  {toast.title}
                </p>
                {toast.description && (
                  <p className="mt-0.5 text-xs text-gray-600">
                    {toast.description}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="shrink-0 rounded-md p-1 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
