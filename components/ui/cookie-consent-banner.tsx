'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '@/components/providers/app-provider';
import { CadenceLogo } from '@/components/ui/brand-loader';

export function CookieConsentBanner() {
  const pathname = usePathname();
  const {
    cookieConsent,
    cookieBannerOpen,
    closeCookieBanner,
    acceptCookies,
    declineCookies,
  } = useApp();
  const [saving, setSaving] = useState<'accept' | 'decline' | 'save' | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [preferencesEnabled, setPreferencesEnabled] = useState(true);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(true);

  if (pathname !== '/') {
    return null;
  }

  const handleAccept = async () => {
    setSaving('accept');
    try {
      await acceptCookies();
    } finally {
      setSaving(null);
    }
  };

  const handleDecline = async () => {
    setSaving('decline');
    try {
      await declineCookies();
    } finally {
      setSaving(null);
    }
  };

  const handleSaveSettings = async () => {
    setSaving('save');
    try {
      if (preferencesEnabled || analyticsEnabled) {
        await acceptCookies();
      } else {
        await declineCookies();
      }
    } finally {
      setSaving(null);
    }
  };

  return (
    <AnimatePresence>
      {cookieBannerOpen && (
        <motion.aside
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          role="region"
          aria-label="Cookie preferences"
          className="fixed right-4 bottom-4 left-4 z-40 sm:right-auto sm:bottom-6 sm:left-6 sm:w-full sm:max-w-[440px]"
        >
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white text-[#1b1b20] shadow-[0_12px_36px_rgba(15,23,42,0.12)]">
            <div className="p-5">
              <div className="flex items-center justify-between gap-3">
                <CadenceLogo className="h-5 w-auto" />
                {cookieConsent !== null && (
                  <button
                    type="button"
                    onClick={closeCookieBanner}
                    aria-label="Close cookie preferences"
                    className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <h2 className="mt-3 text-[15px] font-semibold tracking-[-0.01em] text-[#1b1b20]">
                We value your privacy
              </h2>

              <p className="mt-1.5 text-[13px] leading-[1.55] text-gray-600">
                We use cookies to keep your workspace secure, remember preferences, and improve JWOKTA.{' '}
                <Link
                  href="/privacy-policy"
                  className="font-medium text-[#1b1b20] underline decoration-gray-300 underline-offset-3 transition-colors hover:text-blue-600"
                >
                  Privacy Policy
                </Link>
              </p>

              <AnimatePresence initial={false}>
                {showSettings && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="mt-4 space-y-2.5 border-t border-gray-200/80 pt-3.5">
                      <div className="flex items-center justify-between gap-3 rounded-xl bg-gray-50 px-3 py-2.5">
                        <div>
                          <p className="text-[12.5px] font-semibold text-[#1b1b20]">
                            Essential Cookies
                          </p>
                          <p className="text-[11.5px] text-gray-500">
                            Required for sign-in and session security.
                          </p>
                        </div>
                        <span className="shrink-0 rounded-md bg-gray-200/75 px-2 py-0.5 text-[11px] font-medium text-gray-700">
                          Always on
                        </span>
                      </div>

                      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-gray-200 px-3 py-2.5 transition-colors hover:bg-gray-50/70">
                        <div>
                          <p className="text-[12.5px] font-semibold text-[#1b1b20]">
                            Workspace Preferences
                          </p>
                          <p className="text-[11.5px] text-gray-500">
                            Remembers your active workspace settings.
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={preferencesEnabled}
                          onChange={(e) => setPreferencesEnabled(e.target.checked)}
                          className="h-4 w-4 shrink-0 cursor-pointer accent-blue-600"
                        />
                      </label>

                      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-gray-200 px-3 py-2.5 transition-colors hover:bg-gray-50/70">
                        <div>
                          <p className="text-[12.5px] font-semibold text-[#1b1b20]">
                            Analytics
                          </p>
                          <p className="text-[11.5px] text-gray-500">
                            Helps improve reliability and agent quality.
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={analyticsEnabled}
                          onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                          className="h-4 w-4 shrink-0 cursor-pointer accent-blue-600"
                        />
                      </label>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowSettings((prev) => !prev)}
                  aria-expanded={showSettings}
                  className="inline-flex cursor-pointer items-center gap-1 text-[13px] font-medium text-gray-600 transition-colors hover:text-[#1b1b20]"
                >
                  <span>{showSettings ? 'Hide' : 'Customize'}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      showSettings ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={saving !== null}
                    onClick={handleDecline}
                    className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-gray-200 bg-white px-3.5 text-[13px] font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-60 whitespace-nowrap"
                  >
                    {saving === 'decline' ? 'Saving...' : 'Decline'}
                  </button>
                  {showSettings && (
                    <button
                      type="button"
                      disabled={saving !== null}
                      onClick={handleSaveSettings}
                      className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-gray-300 bg-white px-3.5 text-[13px] font-medium text-[#1b1b20] transition-colors hover:bg-gray-50 disabled:opacity-60 whitespace-nowrap"
                    >
                      {saving === 'save' ? 'Saving...' : 'Save'}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={saving !== null}
                    onClick={handleAccept}
                    className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-[#18181b] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-neutral-800 disabled:opacity-60 whitespace-nowrap"
                  >
                    {saving === 'accept' ? 'Saving...' : 'Accept all'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
