'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, LogOut, UserCircle2 } from 'lucide-react';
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
import { ChatBubblesIcon } from '@/components/layout/chat-bubbles-icon';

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
  const { firebaseUser, user, activeWorkspace, logout } = useApp();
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
        className="relative z-40 inline-flex min-h-[44px] lg:min-h-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 whitespace-nowrap shrink-0"
      >
        <UserCircle2 className="h-5 w-5 text-gray-500" />
        <span>My Account</span>
        <ChevronDown className="h-4 w-4 text-gray-400" />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-64 rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg lg:w-40">
          <div className="lg:hidden">
            <div className="px-2.5 py-2">
              <p className="truncate text-xs font-semibold text-gray-900">
                {user?.fullName || firebaseUser?.displayName || 'My Account'}
              </p>
              <p className="truncate text-[11px] text-gray-500">
                {user?.email || firebaseUser?.email}
              </p>
              {activeWorkspace && (
                <p className="mt-1 truncate text-[11px] text-gray-400">
                  {activeWorkspace.name}
                </p>
              )}
            </div>

            <div className="my-1 border-t border-gray-200 pt-1 space-y-0.5">
              <Link
                href="/dashboard"
                onClick={() => setOpen(false)}
                aria-current={isRouteActive('/dashboard') ? 'page' : undefined}
                className={`flex min-h-[44px] items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                  isRouteActive('/dashboard')
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <PiCpuDuotone
                  aria-hidden={true}
                  className={`h-5 w-5 shrink-0 ${
                    isRouteActive('/dashboard') ? 'text-blue-600' : 'text-gray-500'
                  }`}
                />
                Chatbots
              </Link>
              <Link
                href="/agents"
                onClick={() => setOpen(false)}
                aria-current={isRouteActive('/agents') ? 'page' : undefined}
                className={`flex min-h-[44px] items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                  isRouteActive('/agents')
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <PiRobotDuotone
                  aria-hidden={true}
                  className={`h-5 w-5 shrink-0 ${
                    isRouteActive('/agents') ? 'text-blue-600' : 'text-gray-500'
                  }`}
                />
                Agents
              </Link>
              <Link
                href="/dashboard/chat-bubbles"
                onClick={() => setOpen(false)}
                aria-current={isRouteActive('/dashboard/chat-bubbles') ? 'page' : undefined}
                className={`flex min-h-[44px] items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                  isRouteActive('/dashboard/chat-bubbles')
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <ChatBubblesIcon
                  aria-hidden={true}
                  className={`h-5 w-5 shrink-0 ${
                    isRouteActive('/dashboard/chat-bubbles') ? 'text-blue-600' : 'text-gray-500'
                  }`}
                />
                Chat Bubbles
              </Link>
              <Link
                href="/pricing"
                onClick={() => setOpen(false)}
                aria-current={isRouteActive('/pricing') ? 'page' : undefined}
                className={`flex min-h-[44px] items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                  isRouteActive('/pricing')
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <PiCreditCardDuotone
                  aria-hidden={true}
                  className={`h-5 w-5 shrink-0 ${
                    isRouteActive('/pricing') ? 'text-blue-600' : 'text-gray-500'
                  }`}
                />
                Billing
              </Link>
              <Link
                href="/analytics"
                onClick={() => setOpen(false)}
                aria-current={isRouteActive('/analytics') ? 'page' : undefined}
                className={`flex min-h-[44px] items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                  isRouteActive('/analytics')
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <PiScrollDuotone
                  aria-hidden={true}
                  className={`h-5 w-5 shrink-0 ${
                    isRouteActive('/analytics') ? 'text-blue-600' : 'text-gray-500'
                  }`}
                />
                Plans
              </Link>
              <Link
                href="/profile"
                onClick={() => setOpen(false)}
                aria-current={isRouteActive('/profile') ? 'page' : undefined}
                className={`flex min-h-[44px] items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                  isRouteActive('/profile')
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <PiUserCircleDuotone
                  aria-hidden={true}
                  className={`h-5 w-5 shrink-0 ${
                    isRouteActive('/profile') ? 'text-blue-600' : 'text-gray-500'
                  }`}
                />
                Profile
              </Link>
              <Link
                href="/docs"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                aria-current={isRouteActive('/docs') ? 'page' : undefined}
                className={`flex min-h-[44px] items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                  isRouteActive('/docs')
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <PiBookOpenTextDuotone
                  aria-hidden={true}
                  className={`h-5 w-5 shrink-0 ${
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
                className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <PiChatCenteredTextFill aria-hidden={true} className="h-5 w-5 shrink-0 text-gray-500" />
                Support
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenFeedback?.();
                }}
                className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <PiChatTextFill aria-hidden={true} className="h-5 w-5 shrink-0 text-gray-500" />
                Feedback
              </button>
            </div>

            <div className="my-1 border-t border-gray-200" />
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 lg:min-h-0"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            Logout
          </button>
        </div>
      )}
    </div>
  );
}
