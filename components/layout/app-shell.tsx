'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  MailCheck,
  MessageSquareMore,
  MessageSquareText,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  PiBookOpenTextDuotone,
  PiChatCenteredTextFill,
  PiChatTextFill,
  PiCpuDuotone,
  PiCreditCardDuotone,
  PiRobotDuotone,
  PiScrollDuotone,
  PiUserCircleDuotone,
} from 'react-icons/pi';
import { useApp } from '@/components/providers/app-provider';
import { ErrorBoundary } from '@/components/ui/error-boundary';
import { CadenceLogo, BrandLoader } from '@/components/ui/brand-loader';
import { AccountDropdown } from '@/components/layout/account-dropdown';
import { ChatBubblesIcon } from '@/components/layout/chat-bubbles-icon';

type HubIconComponent = React.ComponentType<{
  className?: string;
  'aria-hidden'?: boolean;
}>;

type HubNavItem =
  | { type: 'link'; href: string; label: string; icon: HubIconComponent }
  | { type: 'action'; action: 'support' | 'feedback'; label: string; icon: HubIconComponent };

const HUB_NAV_ITEMS: HubNavItem[] = [
  { type: 'link', href: '/dashboard', label: 'Chatbots', icon: PiCpuDuotone },
  { type: 'link', href: '/agents', label: 'Agents', icon: PiRobotDuotone },
  { type: 'link', href: '/dashboard/chat-bubbles', label: 'Chat Bubbles', icon: ChatBubblesIcon },
  { type: 'link', href: '/pricing', label: 'Billing', icon: PiCreditCardDuotone },
  { type: 'link', href: '/analytics', label: 'Plans', icon: PiScrollDuotone },
  { type: 'link', href: '/profile', label: 'Profile', icon: PiUserCircleDuotone },
  { type: 'link', href: '/docs', label: 'Docs', icon: PiBookOpenTextDuotone },
  { type: 'action', action: 'support', label: 'Support', icon: PiChatCenteredTextFill },
  { type: 'action', action: 'feedback', label: 'Feedback', icon: PiChatTextFill },
];

const PUBLIC_ROUTES = [
  '/',
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/embed/widget',
  '/pricing',
  '/chat-bubble',
  '/icons',
  '/enterprise',
  '/customers',
  '/use-cases',
  '/docs',
  '/privacy-policy',
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    authReady,
    isReady,
    firebaseUser,
    isEmailVerified,
    backendError,
    user,
    logout,
    completeCodeVerification,
    pushToast,
  } = useApp();

  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [supportMessage, setSupportMessage] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [verifyingCheck, setVerifyingCheck] = useState(false);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [verificationCode, setVerificationCode] = useState<string[]>(['', '', '', '', '', '']);
  const [verifyError, setVerifyError] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const codeSentForEmailRef = React.useRef<string | null>(null);

  const targetVerifyEmail = firebaseUser?.email || user?.email || '';

  const sendVerificationCode = React.useCallback(async (emailToSend: string) => {
    const res = await fetch('/api/auth/verify-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'send', email: emailToSend }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      sent?: boolean;
      error?: string;
    };
    if (!res.ok || !data.sent) {
      throw new Error(data.error || 'Unable to send verification code email.');
    }
    setResendCooldown(30);
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (
      isEmailVerified ||
      !firebaseUser ||
      !targetVerifyEmail ||
      codeSentForEmailRef.current === targetVerifyEmail
    ) {
      return;
    }
    codeSentForEmailRef.current = targetVerifyEmail;
    setVerifyError('');
    void sendVerificationCode(targetVerifyEmail).catch((err) => {
      setVerifyError(
        err instanceof Error ? err.message : 'Unable to send verification code.'
      );
    });
  }, [isEmailVerified, firebaseUser, targetVerifyEmail, sendVerificationCode]);

  const isPublicRoute =
    pathname === '/' ||
    PUBLIC_ROUTES.some((route) => route !== '/' && pathname.startsWith(route));
  const isOnboardingRoute = pathname.startsWith('/onboarding');
  const isPricingRoute = pathname.startsWith('/pricing');

  useEffect(() => {
    if (!isPublicRoute && authReady && !firebaseUser) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }

    if (
      !isPublicRoute &&
      authReady &&
      firebaseUser &&
      isEmailVerified &&
      isReady &&
      user
    ) {
      if (!user.onboardingCompleted && !isOnboardingRoute) {
        router.replace('/onboarding');
      } else if (
        user.onboardingCompleted &&
        !user.planSelected &&
        !isPricingRoute
      ) {
        router.replace('/pricing');
      }
    }
  }, [
    isPublicRoute,
    isOnboardingRoute,
    isPricingRoute,
    authReady,
    isReady,
    firebaseUser,
    isEmailVerified,
    user,
    pathname,
    router,
  ]);

  useEffect(() => {
    if (pathname === '/') return;

    const isAuthPage =
      pathname.startsWith('/login') ||
      pathname.startsWith('/signup') ||
      pathname.startsWith('/forgot-password') ||
      pathname.startsWith('/reset-password');

    const removeLandingWidget = () => {
      document
        .querySelectorAll('[data-cadence-widget="agent_1797864574075_q80r1lsh"]')
        .forEach((el) => el.remove());
      if (isAuthPage) {
        document
          .querySelectorAll('[data-cadence-widget]')
          .forEach((el) => el.remove());
      }
      document
        .querySelectorAll('script[src*="agent_1797864574075_q80r1lsh.js"]')
        .forEach((el) => el.remove());
      const win = window as Window & {
        __cadenceWidgetsLoaded?: Record<string, boolean>;
        __cadenceWidgetConfigs?: Record<string, unknown>;
      };
      if (win.__cadenceWidgetsLoaded) {
        delete win.__cadenceWidgetsLoaded['agent_1797864574075_q80r1lsh'];
      }
      if (win.__cadenceWidgetConfigs) {
        delete win.__cadenceWidgetConfigs['agent_1797864574075_q80r1lsh'];
      }
    };

    removeLandingWidget();

    const observer = new MutationObserver(() => {
      if (
        document.querySelector(
          '[data-cadence-widget="agent_1797864574075_q80r1lsh"]'
        ) ||
        (isAuthPage && document.querySelector('[data-cadence-widget]'))
      ) {
        removeLandingWidget();
      }
    });
    observer.observe(document.body, { childList: true });

    return () => observer.disconnect();
  }, [pathname]);

  if (isPublicRoute && (!firebaseUser || pathname !== '/pricing')) {
    return <ErrorBoundary>{children}</ErrorBoundary>;
  }

  if (!authReady || !firebaseUser) {
    return <BrandLoader />;
  }

  if (!isEmailVerified) {
    const codeValue = verificationCode.join('');
    const handleVerifyCheck = async (overrideCode?: string) => {
      const codeToVerify = overrideCode ?? codeValue;
      if (codeToVerify.length !== 6 || !targetVerifyEmail || verifyingCheck) return;
      setVerifyError('');
      setVerifyingCheck(true);
      try {
        const res = await fetch('/api/auth/verify-code', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'verify',
            email: targetVerifyEmail,
            code: codeToVerify,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          verified?: boolean;
          error?: string;
        };
        if (res.ok && data.verified) {
          await completeCodeVerification();
          pushToast({ title: 'Email verified', variant: 'success' });
          return;
        }
        const msg = data.error || 'Incorrect or expired verification code.';
        setVerifyError(msg);
        pushToast({
          title: 'Invalid code',
          description: msg,
          variant: 'error',
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to verify code.';
        setVerifyError(msg);
        pushToast({
          title: 'Verification failed',
          description: msg,
          variant: 'error',
        });
      } finally {
        setVerifyingCheck(false);
      }
    };

    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#fafafa] px-4 py-10 text-neutral-900">
        <div className="mb-8">
          <CadenceLogo className="h-7 w-auto" />
        </div>

        <div className="w-full max-w-[420px] rounded-2xl border border-neutral-200 bg-white p-7 text-center shadow-[0_4px_24px_rgba(0,0,0,0.03)] sm:p-8">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-900">
            <MailCheck className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-xl font-semibold tracking-tight text-neutral-950">
            Check your email
          </h1>
          <p className="mt-1.5 text-sm text-neutral-500">
            We sent a 6-digit verification code to{' '}
            <span className="font-medium text-neutral-900">
              {targetVerifyEmail}
            </span>
            .
          </p>

          {/* 6-digit verification code inputs */}
          <div className="mt-6 flex items-center justify-center gap-2">
            {verificationCode.map((digit, idx) => (
              <input
                key={idx}
                id={`verify-code-${idx}`}
                type="text"
                inputMode="numeric"
                autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                maxLength={1}
                aria-label={`Verification code digit ${idx + 1}`}
                value={digit}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '').slice(-1);
                  const next = [...verificationCode];
                  next[idx] = val;
                  setVerificationCode(next);
                  setVerifyError('');
                  if (val && idx < 5) {
                    document.getElementById(`verify-code-${idx + 1}`)?.focus();
                  }
                  if (val && next.every((d) => d.length === 1)) {
                    void handleVerifyCheck(next.join(''));
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Backspace' && !verificationCode[idx] && idx > 0) {
                    document.getElementById(`verify-code-${idx - 1}`)?.focus();
                  }
                }}
                onPaste={(e) => {
                  const pasted = e.clipboardData
                    .getData('text')
                    .replace(/\D/g, '')
                    .slice(0, 6);
                  if (!pasted) return;
                  e.preventDefault();
                  const next = ['', '', '', '', '', ''];
                  pasted.split('').forEach((ch, i) => {
                    next[i] = ch;
                  });
                  setVerificationCode(next);
                  setVerifyError('');
                  const focusIdx = Math.min(pasted.length, 5);
                  document.getElementById(`verify-code-${focusIdx}`)?.focus();
                  if (pasted.length === 6) {
                    void handleVerifyCheck(pasted);
                  }
                }}
                className="h-12 w-11 rounded-xl border border-neutral-200 bg-white text-center font-mono text-lg font-semibold text-neutral-900 transition focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10 focus:outline-none"
              />
            ))}
          </div>

          {verifyError && (
            <p className="mt-3 text-xs font-medium text-rose-600">{verifyError}</p>
          )}

          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              disabled={verifyingCheck || codeValue.length !== 6}
              onClick={() => void handleVerifyCheck()}
              className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#171717] px-4 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {verifyingCheck && <RefreshCw className="h-4 w-4 animate-spin" />}
              {verifyingCheck ? 'Verifying...' : 'Verify code'}
            </button>

            <button
              type="button"
              disabled={resendingEmail || resendCooldown > 0 || !targetVerifyEmail}
              onClick={async () => {
                if (!targetVerifyEmail) return;
                setResendingEmail(true);
                setVerifyError('');
                try {
                  await sendVerificationCode(targetVerifyEmail);
                  pushToast({
                    title: 'Verification code sent',
                    description: `Check ${targetVerifyEmail} (including spam).`,
                    variant: 'success',
                  });
                } catch (err) {
                  const msg = err instanceof Error ? err.message : 'Unable to send code.';
                  setVerifyError(msg);
                  pushToast({
                    title: 'Unable to send code',
                    description: msg,
                    variant: 'error',
                  });
                } finally {
                  setResendingEmail(false);
                }
              }}
              className="w-full cursor-pointer rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {resendingEmail
                ? 'Sending code...'
                : resendCooldown > 0
                  ? `Resend code in ${resendCooldown}s`
                  : 'Resend code'}
            </button>

            <button
              type="button"
              onClick={async () => {
                await logout();
                router.push('/login');
              }}
              className="w-full rounded-lg px-4 py-2 text-xs font-medium text-neutral-500 hover:text-neutral-800"
            >
              Sign out and use a different account
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isReady) {
    return isOnboardingRoute || isPricingRoute ? (
      <div className="min-h-screen bg-[#fafafa]" />
    ) : (
      <BrandLoader />
    );
  }

  // Keep onboarding UI mounted smoothly while navigating immediately to /pricing after the setup loader
  if (isOnboardingRoute && user && user.onboardingCompleted && !user.planSelected) {
    return <ErrorBoundary>{children}</ErrorBoundary>;
  }

  if (
    user &&
    ((!user.onboardingCompleted && !isOnboardingRoute) ||
      (user.onboardingCompleted && !user.planSelected && !isPricingRoute))
  ) {
    return <div className="min-h-screen bg-[#fafafa]" />;
  }

  const isPostOnboardingPlanSelect = Boolean(
    user && !user.planSelected && isPricingRoute
  );

  if (isOnboardingRoute || isPostOnboardingPlanSelect) {
    return <ErrorBoundary>{children}</ErrorBoundary>;
  }

  const isChatbotWorkspaceRoute =
    pathname.startsWith('/agents/') && pathname !== '/agents';

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      {isChatbotWorkspaceRoute ? (
        <>
          {backendError && (
            <div className="border-b border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
              <div className="mx-auto flex max-w-6xl items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{backendError}</span>
              </div>
            </div>
          )}
          <ErrorBoundary>{children}</ErrorBoundary>
        </>
      ) : (
        <div className="flex min-h-screen flex-col bg-white text-gray-900">
          <header className="sticky top-0 z-30 shrink-0 border-b border-gray-200 bg-white">
            <div className="mx-auto max-w-[86rem] px-4 sm:px-6">
              <div className="flex h-16 items-center justify-between gap-4">
                <Link
                  href="/dashboard"
                  className="mr-auto flex shrink-0 items-center gap-2 text-gray-950 whitespace-nowrap lg:mx-0 lg:-ml-2"
                >
                  <CadenceLogo className="h-8 w-auto lg:h-10" />
                </Link>

                <nav
                  aria-label="Dashboard navigation"
                  className="hidden lg:flex lg:items-center lg:justify-center lg:gap-1.5 xl:gap-3"
                >
                  {HUB_NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    if (item.type === 'action') {
                      const handleClick =
                        item.action === 'support'
                          ? () => setSupportModalOpen(true)
                          : () => setFeedbackModalOpen(true);
                      return (
                        <button
                          key={item.label}
                          type="button"
                          onClick={handleClick}
                          className="group inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-gray-600 transition-all duration-150 hover:bg-gray-100 hover:text-gray-900 whitespace-nowrap shrink-0"
                        >
                          <Icon
                            aria-hidden={true}
                            className="h-5 w-5 shrink-0 text-gray-500 transition-all duration-150 group-hover:text-gray-900"
                          />
                          <span>{item.label}</span>
                        </button>
                      );
                    }

                    const active =
                      item.href === '/dashboard'
                        ? pathname === '/dashboard'
                        : pathname.startsWith(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        target={item.href === '/docs' ? '_blank' : undefined}
                        rel={item.href === '/docs' ? 'noopener noreferrer' : undefined}
                        aria-current={active ? 'page' : undefined}
                        className={`group inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-all duration-150 whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-blue-50 text-blue-600'
                            : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                        }`}
                      >
                        <Icon
                          aria-hidden={true}
                          className={`h-5 w-5 shrink-0 transition-all duration-150 ${
                            active
                              ? 'text-blue-600'
                              : 'text-gray-500 group-hover:text-gray-900'
                          }`}
                        />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </nav>

                <div className="flex items-center">
                  <AccountDropdown
                    onOpenSupport={() => setSupportModalOpen(true)}
                    onOpenFeedback={() => setFeedbackModalOpen(true)}
                  />
                </div>
              </div>
            </div>
          </header>

          <main className="min-w-0 flex-1 bg-white">
            <div
              className={
                pathname === '/create-chatbot'
                  ? 'w-full px-4 py-6 sm:px-6'
                  : pathname === '/agents' || pathname === '/pricing' || pathname === '/analytics'
                    ? 'w-full px-4 py-6 sm:px-6 lg:px-8'
                    : 'px-4 py-6 sm:px-6 sm:py-8'
              }
            >
              {backendError && (
                <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{backendError}</span>
                </div>
              )}
              <ErrorBoundary>{children}</ErrorBoundary>
            </div>
          </main>
        </div>
      )}

      {supportModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="support-modal-title"
          onClick={() => setSupportModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <MessageSquareText className="h-5 w-5" />
                </div>
                <div>
                  <h2 id="support-modal-title" className="text-base font-semibold text-gray-900">
                    Contact Support
                  </h2>
                  <p className="text-xs text-gray-500">
                    Get help from the Cadence team
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSupportModalOpen(false)}
                aria-label="Close support dialog"
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              className="mt-4 space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!supportMessage.trim()) return;
                pushToast({
                  title: 'Support request sent',
                  description: `We'll reply to ${user?.email || firebaseUser.email || 'your email'} shortly.`,
                  variant: 'success',
                });
                setSupportMessage('');
                setSupportModalOpen(false);
              }}
            >
              <div>
                <label className="mb-1.5 block text-xs font-medium text-gray-700">
                  How can we help?
                </label>
                <textarea
                  rows={4}
                  required
                  value={supportMessage}
                  onChange={(e) => setSupportMessage(e.target.value)}
                  placeholder="Describe your question or issue with your chatbot..."
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <a
                  href="mailto:support@cadence.ai"
                  className="text-xs font-medium text-gray-500 hover:text-gray-800"
                >
                  support@cadence.ai
                </a>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSupportModalOpen(false)}
                    className="rounded-lg border border-gray-200 px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    Send message
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {feedbackModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="feedback-modal-title"
          onClick={() => setFeedbackModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <MessageSquareMore className="h-5 w-5" />
                </div>
                <div>
                  <h2 id="feedback-modal-title" className="text-base font-semibold text-gray-900">
                    Share Feedback
                  </h2>
                  <p className="text-xs text-gray-500">
                    Tell us what you&apos;d like to see next in Cadence
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackModalOpen(false)}
                aria-label="Close feedback dialog"
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              className="mt-4 space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!feedbackMessage.trim()) return;
                pushToast({
                  title: 'Feedback received',
                  description: 'Thank you for helping us improve Cadence.',
                  variant: 'success',
                });
                setFeedbackMessage('');
                setFeedbackModalOpen(false);
              }}
            >
              <div>
                <label className="mb-1.5 block text-xs font-medium text-gray-700">
                  Your feedback
                </label>
                <textarea
                  rows={4}
                  required
                  value={feedbackMessage}
                  onChange={(e) => setFeedbackMessage(e.target.value)}
                  placeholder="Feature requests, voice quality notes, or UI improvements..."
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFeedbackModalOpen(false)}
                  className="rounded-lg border border-gray-200 px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Submit feedback
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
