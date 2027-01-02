'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, LogOut } from 'lucide-react';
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
import { ChatBubblesIcon } from '@/components/layout/chat-bubbles-icon';
import {
  CpuFillIcon,
  CreditCardFillIcon,
  RobotFillIcon,
  UserCircleDuotoneIcon,
  UserCircleFillIcon,
} from '@/components/layout/hub-nav-icons';

interface AccountDropdownProps {
  onOpenSupport?: () => void;
  onOpenFeedback?: () => void;
}

export function AccountDropdown({
  onOpenSupport,
  onOpenFeedback,
}: AccountDropdownProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useApp();
  const [open, setOpen] = useState(false);

  const isRouteActive = (href: string) =>
    href === '/dashboard'
      ? pathname === '/dashboard'
      : href === '/agents'
        ? pathname === '/agents'
        : pathname.startsWith(href);

  const handleSignOut = async () => {
    setOpen(false);
    await logout();
    router.push('/login');
  };

  return (
    <div className="relative shrink-0">
      {open && (
        <div
          className="fixed inset-0 z-30"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="group relative z-40 inline-flex min-h-[44px] lg:min-h-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 whitespace-nowrap shrink-0"
      >
        <UserCircleDuotoneIcon
          aria-hidden={true}
          className="h-5 w-5 text-gray-500 transition-all duration-150 group-hover:text-gray-900"
        />
        <span>My Account</span>
        <ChevronDown className="h-4 w-4 text-gray-400" />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-40 mt-1.5 w-44 rounded-xl border border-gray-200/90 bg-white p-1.5 shadow-[0_10px_25px_-5px_rgba(15,23,42,0.12),0_4px_10px_-2px_rgba(15,23,42,0.06)] lg:w-40">
          <div className="lg:hidden">
            <div className="space-y-0.5">
              <Link
                href="/dashboard"
                onClick={() => setOpen(false)}
                aria-current={isRouteActive('/dashboard') ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isRouteActive('/dashboard')
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                {isRouteActive('/dashboard') ? (
                  <CpuFillIcon aria-hidden={true} className="h-[18px] w-[18px] shrink-0 text-blue-600" />
                ) : (
                  <PiCpuDuotone aria-hidden={true} className="h-[18px] w-[18px] shrink-0 text-gray-500" />
                )}
                Chatbots
              </Link>
              <Link
                href="/agents"
                onClick={() => setOpen(false)}
                aria-current={isRouteActive('/agents') ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isRouteActive('/agents')
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                {isRouteActive('/agents') ? (
                  <RobotFillIcon aria-hidden={true} className="h-[18px] w-[18px] shrink-0 text-blue-600" />
                ) : (
                  <PiRobotDuotone aria-hidden={true} className="h-[18px] w-[18px] shrink-0 text-gray-500" />
                )}
                Agents
              </Link>
              <Link
                href="/dashboard/chat-bubbles"
                onClick={() => setOpen(false)}
                aria-current={isRouteActive('/dashboard/chat-bubbles') ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isRouteActive('/dashboard/chat-bubbles')
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <ChatBubblesIcon
                  aria-hidden={true}
                  className={`h-[18px] w-[18px] shrink-0 ${
                    isRouteActive('/dashboard/chat-bubbles') ? 'text-blue-600' : 'text-gray-500'
                  }`}
                />
                Chat Bubbles
              </Link>
              <Link
                href="/pricing"
                onClick={() => setOpen(false)}
                aria-current={isRouteActive('/pricing') ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isRouteActive('/pricing')
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                {isRouteActive('/pricing') ? (
                  <CreditCardFillIcon aria-hidden={true} className="h-[18px] w-[18px] shrink-0 text-blue-600" />
                ) : (
                  <PiCreditCardDuotone aria-hidden={true} className="h-[18px] w-[18px] shrink-0 text-gray-500" />
                )}
                Billing
              </Link>
              <Link
                href="/profile"
                onClick={() => setOpen(false)}
                aria-current={isRouteActive('/profile') ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isRouteActive('/profile')
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                {isRouteActive('/profile') ? (
                  <UserCircleFillIcon aria-hidden={true} className="h-[18px] w-[18px] shrink-0 text-blue-600" />
                ) : (
                  <PiUserCircleDuotone aria-hidden={true} className="h-[18px] w-[18px] shrink-0 text-gray-500" />
                )}
                Profile
              </Link>
              <Link
                href="/docs"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                aria-current={isRouteActive('/docs') ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isRouteActive('/docs')
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <PiBookOpenTextDuotone
                  aria-hidden={true}
                  className={`h-[18px] w-[18px] shrink-0 ${
                    isRouteActive('/docs') ? 'text-blue-600' : 'text-gray-500'
                  }`}
                />
                Docs
              </Link>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenSupport?.();
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <PiChatCenteredTextFill aria-hidden={true} className="h-[18px] w-[18px] shrink-0 text-gray-500" />
                Support
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenFeedback?.();
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <PiChatTextFill aria-hidden={true} className="h-[18px] w-[18px] shrink-0 text-gray-500" />
                Feedback
              </button>
            </div>

            <div className="my-1.5 border-t border-gray-200/80" />
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" />
            Logout
          </button>
        </div>
      )}
    </div>
  );
}
