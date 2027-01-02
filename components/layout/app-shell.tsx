'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  MessageSquareMore,
  MessageSquareText,
  X,
} from 'lucide-react';
import {
  PiBookOpenTextDuotone,
  PiChatCenteredTextFill,
  PiChatTextFill,
  PiCpuDuotone,
  PiCreditCardDuotone,
  PiRobotDuotone,
  PiUserCircleDuotone,
} from 'react-icons/pi';
import { useApp } from '@/components/providers/app-provider';
import { ErrorBoundary } from '@/components/ui/error-boundary';
import { CadenceLogo, BrandLoader } from '@/components/ui/brand-loader';
import { AccountDropdown } from '@/components/layout/account-dropdown';
import { ChatBubblesIcon } from '@/components/layout/chat-bubbles-icon';
import {
  CpuFillIcon,
  CreditCardFillIcon,
  RobotFillIcon,
  UserCircleFillIcon,
} from '@/components/layout/hub-nav-icons';
import { WIDGET_SCRIPT_ORIGIN } from '@/lib/widget-origins';

type HubIconComponent = React.ComponentType<{
  className?: string;
  'aria-hidden'?: boolean;
}>;

type HubNavItem =
  | {
      type: 'link';
      href: string;
      label: string;
      icon: HubIconComponent;
      activeIcon?: HubIconComponent;
    }
  | { type: 'action'; action: 'support' | 'feedback'; label: string; icon: HubIconComponent };

const HUB_NAV_ITEMS: HubNavItem[] = [
  { type: 'link', href: '/dashboard', label: 'Chatbots', icon: PiCpuDuotone, activeIcon: CpuFillIcon },
  { type: 'link', href: '/agents', label: 'Agents', icon: PiRobotDuotone, activeIcon: RobotFillIcon },
  { type: 'link', href: '/dashboard/chat-bubbles', label: 'Chat Bubbles', icon: ChatBubblesIcon },
  { type: 'link', href: '/pricing', label: 'Billing', icon: PiCreditCardDuotone, activeIcon: CreditCardFillIcon },
  { type: 'link', href: '/profile', label: 'Profile', icon: PiUserCircleDuotone, activeIcon: UserCircleFillIcon },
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
  '/blog',
  '/privacy-policy',
];

const LANDING_WIDGET_AGENT_ID = 'agent_1798330925231_re38xuh2';
const LANDING_WIDGET_SCRIPT_SRC = `${WIDGET_SCRIPT_ORIGIN}/widget/${LANDING_WIDGET_AGENT_ID}.js`;

const LANDING_WIDGET_ROUTES = [
  '/',
  '/pricing',
  '/chat-bubble',
  '/icons',
  '/enterprise',
  '/customers',
  '/use-cases',
  '/industry',
  '/docs',
  '/blog',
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
  const [verifySuccess, setVerifySuccess] = useState('');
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

  const showLandingWidget =
    pathname === '/' ||
    LANDING_WIDGET_ROUTES.some(
      (route) => route !== '/' && pathname.startsWith(route)
    );

  useEffect(() => {
    if (showLandingWidget) {
      const existingScript = document.querySelector(
        `script[src*="${LANDING_WIDGET_AGENT_ID}.js"]`
      );
      if (!existingScript) {
        const script = document.createElement('script');
        script.src = LANDING_WIDGET_SCRIPT_SRC;
        script.async = true;
        script.setAttribute('data-landing-widget', LANDING_WIDGET_AGENT_ID);
        document.body.appendChild(script);
      }
      return;
    }

    const isAuthPage =
      pathname.startsWith('/login') ||
      pathname.startsWith('/signup') ||
      pathname.startsWith('/forgot-password') ||
      pathname.startsWith('/reset-password');

    const removeLandingWidget = () => {
      document
        .querySelectorAll(`[data-cadence-widget="${LANDING_WIDGET_AGENT_ID}"]`)
        .forEach((el) => el.remove());
      if (isAuthPage) {
        document
          .querySelectorAll('[data-cadence-widget]')
          .forEach((el) => el.remove());
      }
      document
        .querySelectorAll(`script[src*="${LANDING_WIDGET_AGENT_ID}.js"]`)
        .forEach((el) => el.remove());
      const win = window as Window & {
        __cadenceWidgetsLoaded?: Record<string, boolean>;
        __cadenceWidgetConfigs?: Record<string, unknown>;
      };
      if (win.__cadenceWidgetsLoaded) {
        delete win.__cadenceWidgetsLoaded[LANDING_WIDGET_AGENT_ID];
      }
      if (win.__cadenceWidgetConfigs) {
        delete win.__cadenceWidgetConfigs[LANDING_WIDGET_AGENT_ID];
      }
    };

    removeLandingWidget();

    const observer = new MutationObserver(() => {
      if (
        document.querySelector(
          `[data-cadence-widget="${LANDING_WIDGET_AGENT_ID}"]`
        ) ||
        (isAuthPage && document.querySelector('[data-cadence-widget]'))
      ) {
        removeLandingWidget();
      }
    });
    observer.observe(document.body, { childList: true });

    return () => observer.disconnect();
  }, [pathname, showLandingWidget]);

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
      setVerifySuccess('');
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
          return;
        }
        const msg = data.error || 'Incorrect or expired verification code.';
        setVerifyError(msg);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to verify code.';
        setVerifyError(msg);
      } finally {
        setVerifyingCheck(false);
      }
    };

    return (
      <div className="flex min-h-screen flex-col bg-white text-[#111827]">
        {/* Top Header */}
        <header className="flex w-full items-center justify-between px-5 py-4 sm:px-8 sm:py-5">
          <CadenceLogo className="h-7 w-auto" />
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push('/login');
            }}
            className="cursor-pointer rounded-lg border border-gray-300 bg-white px-4 py-2 text-[14.5px] font-medium text-[#111827] transition-colors hover:bg-gray-50"
          >
            Log out
          </button>
        </header>

        {/* Main Centered Content */}
        <main className="flex flex-1 flex-col items-center justify-center px-4 pb-20 text-center">
          <div className="w-full max-w-[400px]">
            <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#111827] sm:text-[26px]">
              Confirm your email address
            </h1>
            <p className="mt-3 text-[15px] leading-[1.6] text-[#374151]">
              Enter the 6-digit code
              <br />
              we sent to{' '}
              <span className="font-semibold text-[#111827]">
                {targetVerifyEmail}
              </span>
            </p>

            {/* 6-digit verification code inputs */}
            <div className="mt-8 flex items-center justify-center gap-2 sm:gap-2.5">
              {verificationCode.map((digit, idx) => (
                <input
                  key={idx}
                  id={`verify-code-${idx}`}
                  type="text"
                  inputMode="numeric"
                  autoFocus={idx === 0}
                  autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                  maxLength={1}
                  disabled={verifyingCheck}
                  aria-label={`Verification code digit ${idx + 1}`}
                  value={digit}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '').slice(-1);
                    const next = [...verificationCode];
                    next[idx] = val;
                    setVerificationCode(next);
                    setVerifyError('');
                    setVerifySuccess('');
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
                    setVerifySuccess('');
                    const focusIdx = Math.min(pasted.length, 5);
                    document.getElementById(`verify-code-${focusIdx}`)?.focus();
                    if (pasted.length === 6) {
                      void handleVerifyCheck(pasted);
                    }
                  }}
                  className="h-[52px] w-[42px] rounded-lg border border-gray-300 bg-white text-center text-[20px] font-medium text-[#111827] caret-[#2563eb] transition focus:border-[#2563eb] focus:ring-1 focus:ring-[#2563eb] focus:outline-none disabled:opacity-60 sm:h-[54px] sm:w-[46px]"
                />
              ))}
            </div>

            {verifyingCheck && (
              <p className="mt-4 text-xs font-medium text-[#2563eb]">
                Verifying code...
              </p>
            )}

            {verifyError && (
              <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
                {verifyError}
              </div>
            )}

            {verifySuccess && (
              <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-700">
                {verifySuccess}
              </div>
            )}

            {/* Open Gmail Button */}
            <div className="mt-7 flex justify-center">
              <a
                href="https://mail.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-[44px] items-center justify-center gap-2.5 rounded-lg border border-gray-300 bg-white px-5 text-[15px] font-semibold text-[#111827] transition-colors hover:bg-gray-50"
              >
                <svg
                  aria-hidden="true"
                  className="h-[18px] w-[18px] shrink-0"
                  viewBox="0 0 24 24"
                >
                  <path
                    fill="#4285F4"
                    d="M22 6.27V18a2 2 0 0 1-2 2h-2V10.5l-6 4.5-6-4.5V20H4a2 2 0 0 1-2-2V6.27c0-1.63 1.85-2.57 3.16-1.59L12 9.81l6.84-5.13C20.15 3.7 22 4.64 22 6.27Z"
                  />
                  <path
                    fill="#34A853"
                    d="M18 20h2a2 2 0 0 0 2-2V6.27c0-1.63-1.85-2.57-3.16-1.59L18 5.31V20Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 15l6-4.5V5.31L12 9.81 6 5.31V10.5L12 15Z"
                  />
                  <path
                    fill="#FBBC04"
                    d="M2 6.27V18a2 2 0 0 0 2 2h2V5.31l-.84-.63C3.85 3.7 2 4.64 2 6.27Z"
                  />
                  <path
                    fill="#C5221F"
                    d="M22 6.27V8.5l-4 3V5.31l.84-.63C20.15 3.7 22 4.64 22 6.27Z"
                  />
                </svg>
                <span>Open Gmail</span>
              </a>
            </div>

            {/* Spam / Resend Footer */}
            <p className="mt-7 text-[14.5px] leading-[1.6] text-[#374151]">
              Didn&apos;t get an email? Check your{' '}
              <span className="font-semibold text-[#111827]">spam folder</span>
              <br />
              or{' '}
              <button
                type="button"
                disabled={resendingEmail || resendCooldown > 0 || !targetVerifyEmail}
                onClick={async () => {
                  if (!targetVerifyEmail) return;
                  setResendingEmail(true);
                  setVerifyError('');
                  setVerifySuccess('');
                  try {
                    await sendVerificationCode(targetVerifyEmail);
                    setVerifySuccess(`A new code was sent to ${targetVerifyEmail}.`);
                  } catch (err) {
                    const msg = err instanceof Error ? err.message : 'Unable to send code.';
                    setVerifyError(msg);
                  } finally {
                    setResendingEmail(false);
                  }
                }}
                className="cursor-pointer font-normal text-[#0066ff] transition-colors hover:underline disabled:cursor-not-allowed disabled:opacity-60 disabled:no-underline"
              >
                {resendingEmail
                  ? 'sending a new code...'
                  : resendCooldown > 0
                    ? `send a new code (${resendCooldown}s)`
                    : 'send a new code.'}
              </button>
            </p>
          </div>
        </main>
      </div>
    );
  }

  const isSkeletonRoute =
    pathname === '/dashboard' ||
    (pathname.startsWith('/agents/') && pathname !== '/agents');

  if (!isReady && !isSkeletonRoute) {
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
                  <CadenceLogo className="h-7 w-auto lg:h-8" />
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
                          className="group inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-gray-600 transition-all duration-150 hover:bg-gray-100 hover:text-gray-900 whitespace-nowrap shrink-0"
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
                    const NavIcon = active && item.activeIcon ? item.activeIcon : Icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        target={item.href === '/docs' ? '_blank' : undefined}
                        rel={item.href === '/docs' ? 'noopener noreferrer' : undefined}
                        aria-current={active ? 'page' : undefined}
                        className={`group inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium transition-all duration-150 whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-blue-50 text-blue-600'
                            : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                        }`}
                      >
                        <NavIcon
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
                pathname === '/dashboard'
                  ? 'w-full'
                  : pathname === '/create-chatbot'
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
                    Get help from the JWOKTA team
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
                    Tell us what you&apos;d like to see next in JWOKTA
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
                  description: 'Thank you for helping us improve JWOKTA.',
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
