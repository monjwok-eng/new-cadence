'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '@/components/providers/app-provider';

function CadenceMarkDark({ className = 'h-6 w-7' }: { className?: string }) {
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
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          onClick={cookieConsent !== null ? closeCookieBanner : undefined}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="privacy-settings-title"
            aria-describedby="privacy-settings-description"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[540px] overflow-hidden rounded-xl border border-[#e4e4e7] bg-white text-black shadow-[0_24px_64px_rgba(15,23,42,0.22)]"
          >
            <div className="max-h-[75vh] overflow-y-auto px-7 pt-7 pb-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-2 text-black">
                  <CadenceMarkDark className="h-6 w-7 text-black" />
                </div>
                {cookieConsent !== null && (
                  <button
                    type="button"
                    onClick={closeCookieBanner}
                    aria-label="Close privacy settings"
                    className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-black"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <h2
                id="privacy-settings-title"
                className="mt-5 text-[22px] font-semibold tracking-tight text-black"
              >
                Privacy Settings
              </h2>

              <p
                id="privacy-settings-description"
                className="mt-3 text-[14px] leading-[1.6] text-[#374151]"
              >
                This site uses cookies and website technologies to provide and continually improve our services, remember your workspace preferences, and keep your session secure. You agree and may revoke or change your consent at any time with effect for the future.
              </p>

              <div className="mt-5 flex items-center justify-between gap-4 text-[13px]">
                <Link
                  href="/privacy-policy"
                  className="font-medium text-black underline underline-offset-4 transition-colors hover:text-blue-600"
                >
                  Privacy Policy
                </Link>
                <button
                  type="button"
                  onClick={() => setShowSettings((prev) => !prev)}
                  aria-expanded={showSettings}
                  className="inline-flex cursor-pointer items-center gap-1 font-medium text-black underline underline-offset-4 transition-colors hover:text-blue-600"
                >
                  <span>{showSettings ? 'Hide Settings' : 'Edit Settings'}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      showSettings ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>

              {showSettings && (
                <div className="mt-5 space-y-3 border-t border-[#e4e4e7] pt-4">
                  <div className="flex items-start justify-between gap-4 rounded-lg bg-[#fafafa] p-3">
                    <div>
                      <p className="text-[13px] font-semibold text-black">
                        Essential Cookies
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#52525b]">
                        Required for authentication, security, and session continuity.
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md bg-neutral-200/80 px-2 py-1 text-[11px] font-medium text-black">
                      Always active
                    </span>
                  </div>

                  <label className="flex cursor-pointer items-start justify-between gap-4 rounded-lg border border-[#e4e4e7] p-3">
                    <div>
                      <p className="text-[13px] font-semibold text-black">
                        Workspace &amp; Preferences
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#52525b]">
                        Remembers your active workspace and dashboard display settings.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={preferencesEnabled}
                      onChange={(e) => setPreferencesEnabled(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-black"
                    />
                  </label>

                  <label className="flex cursor-pointer items-start justify-between gap-4 rounded-lg border border-[#e4e4e7] p-3">
                    <div>
                      <p className="text-[13px] font-semibold text-black">
                        Analytics &amp; Service Improvement
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#52525b]">
                        Helps us understand usage patterns and improve agent reliability.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={analyticsEnabled}
                      onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-black"
                    />
                  </label>
                </div>
              )}
            </div>

            <div className="border-t border-[#e4e4e7] bg-[#fafafa] px-7 py-4">
              <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-end">
                <button
                  type="button"
                  disabled={saving !== null}
                  onClick={handleDecline}
                  className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg border border-[#d4d4d8] bg-white px-5 text-[14px] font-medium text-black transition-colors hover:bg-[#f4f4f5] disabled:opacity-60 whitespace-nowrap"
                >
                  {saving === 'decline' ? 'Saving...' : 'Decline'}
                </button>
                {showSettings && (
                  <button
                    type="button"
                    disabled={saving !== null}
                    onClick={handleSaveSettings}
                    className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg border border-black bg-white px-5 text-[14px] font-medium text-black transition-colors hover:bg-neutral-100 disabled:opacity-60 whitespace-nowrap"
                  >
                    {saving === 'save' ? 'Saving...' : 'Save Settings'}
                  </button>
                )}
                <button
                  type="button"
                  disabled={saving !== null}
                  onClick={handleAccept}
                  className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg bg-black px-6 text-[14px] font-medium text-white transition-colors hover:bg-[#1f2937] disabled:opacity-60 whitespace-nowrap"
                >
                  {saving === 'accept' ? 'Saving...' : 'Accept All'}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

