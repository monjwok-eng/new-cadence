import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';

const KNOWLEDGE_CARD_KEYS = ['links', 'files', 'responses'];
const ENGAGEMENT_CARD_KEYS = ['messages', 'positive', 'negative'];
const SIDEBAR_PRIMARY_WIDTHS = ['w-24', 'w-28', 'w-28', 'w-20', 'w-16'];
const SIDEBAR_SECONDARY_WIDTHS = ['w-36', 'w-28', 'w-16', 'w-20', 'w-28', 'w-20'];

export function AgentDashboardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading chatbot dashboard"
      className="space-y-8 pb-16"
    >
      {/* Header Row — matches Dashboard h1 */}
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
        <div className="inline-flex items-center gap-3">
          <Skeleton className="h-9 w-36 rounded-lg" />
        </div>
      </div>

      {/* Metrics Grid — matches the 7-card 3-column agent dashboard grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3">
        {KNOWLEDGE_CARD_KEYS.map((key) => (
          <div
            key={key}
            className="rounded-xl border border-neutral-200/90 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
          >
            <div className="flex items-start gap-3">
              <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1">
                <Skeleton className="h-4 w-28 rounded" />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                  <Skeleton className="h-8 w-10 rounded-md" />
                  <Skeleton className="h-7 w-20 rounded-lg" />
                </div>
              </div>
            </div>
          </div>
        ))}

        {ENGAGEMENT_CARD_KEYS.map((key) => (
          <div
            key={key}
            className="rounded-xl border border-neutral-200/90 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
          >
            <div className="flex items-start gap-3">
              <Skeleton className="h-8 w-8 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1">
                <Skeleton className="h-4 w-32 rounded" />
                <div className="mt-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
                  <Skeleton className="h-8 w-12 rounded-md" />
                  <Skeleton className="h-5 w-24 rounded" />
                </div>
              </div>
            </div>
          </div>
        ))}

        <div className="rounded-xl border border-neutral-200/90 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-start gap-3">
            <Skeleton className="h-8 w-8 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <Skeleton className="h-4 w-36 rounded" />
                <Skeleton className="h-4 w-4 rounded-full" />
              </div>
              <div className="mt-3">
                <Skeleton className="h-8 w-10 rounded-md" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <hr className="border-neutral-200/80" />

      {/* Status & Preview — matches status card + 3 quick action buttons */}
      <div className="space-y-4 sm:space-y-6">
        <Skeleton className="h-6 w-36 rounded-md" />

        <div className="rounded-xl border border-neutral-200/90 bg-neutral-50/70 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-start gap-3">
            <Skeleton className="h-6 w-6 shrink-0 rounded-md" />
            <div className="min-w-0 max-w-xl flex-1">
              <Skeleton className="h-4 w-64 rounded" />
              <Skeleton className="mt-2.5 h-4 w-full max-w-md rounded" />
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <Skeleton className="h-8 w-28 rounded-lg" />
                <Skeleton className="h-8 w-28 rounded-lg" />
                <Skeleton className="h-8 w-44 rounded-lg" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <hr className="border-neutral-200/80" />

      {/* Installation — matches Chatbot ID + Embed Code cards */}
      <div className="space-y-4 sm:space-y-6">
        <Skeleton className="h-6 w-28 rounded-md" />

        <div className="rounded-xl border border-blue-200/70 bg-blue-50/40 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-start gap-3">
            <Skeleton className="h-6 w-6 shrink-0 rounded-md" />
            <div className="min-w-0 flex-1">
              <Skeleton className="h-5 w-24 rounded" />
              <Skeleton className="mt-2 h-4 w-full max-w-lg rounded" />
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Skeleton className="h-9 w-72 max-w-full rounded-lg" />
                <Skeleton className="h-8 w-16 rounded-lg" />
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-blue-200/70 bg-blue-50/40 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-start gap-3">
            <Skeleton className="h-6 w-6 shrink-0 rounded-md" />
            <div className="min-w-0 flex-1">
              <Skeleton className="h-5 w-28 rounded" />
              <Skeleton className="mt-2 h-4 w-full max-w-md rounded" />
              <Skeleton className="mt-4 h-18 w-full max-w-2xl rounded-lg" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AgentWorkspacePageSkeleton() {
  return (
    <div className="min-h-screen bg-neutral-50/70 text-neutral-900">
      {/* Top Navbar Skeleton */}
      <header className="sticky top-0 z-50 h-16 border-b border-neutral-200/90 bg-white">
        <div className="mx-auto flex h-full max-w-[86rem] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-8 w-8 rounded-lg" />
            <Skeleton className="h-5 w-24 rounded-md" />
          </div>
          <div className="hidden items-center gap-4 lg:flex">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-4 w-16 rounded-md" />
            ))}
          </div>
          <Skeleton className="h-9 w-9 rounded-full" />
        </div>
      </header>

      <div className="flex">
        {/* Left Sidebar Skeleton */}
        <aside className="hidden shrink-0 border-r border-neutral-200/90 bg-white lg:flex lg:w-[240px] xl:w-[288px]">
          <div className="w-full px-4 py-6 sm:px-6">
            <div className="space-y-6 pb-16">
              {/* Chatbot Switcher Card Skeleton */}
              <div className="-mx-2">
                <div className="flex w-full items-center justify-between gap-2 rounded-xl border border-neutral-200/90 bg-neutral-50/70 px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                  <div className="min-w-0 flex-1 space-y-2">
                    <Skeleton className="h-3 w-32 rounded" />
                    <div className="flex items-center gap-2">
                      <Skeleton className="h-6 w-6 shrink-0 rounded-full" />
                      <Skeleton className="h-4 w-28 rounded" />
                    </div>
                  </div>
                  <Skeleton className="h-5 w-5 shrink-0 rounded" />
                </div>
              </div>

              {/* Navigation Items Skeleton */}
              <div className="space-y-6">
                <div className="space-y-4">
                  {SIDEBAR_PRIMARY_WIDTHS.map((widthClass, idx) => (
                    <div key={idx} className="flex items-center gap-2.5">
                      <Skeleton className="h-5 w-5 shrink-0 rounded-md" />
                      <Skeleton className={`h-4 ${widthClass} rounded`} />
                    </div>
                  ))}
                </div>
                <hr className="border-neutral-200/80" />
                <div className="space-y-4">
                  {SIDEBAR_SECONDARY_WIDTHS.map((widthClass, idx) => (
                    <div key={idx} className="flex items-center gap-2.5">
                      <Skeleton className="h-5 w-5 shrink-0 rounded-md" />
                      <Skeleton className={`h-4 ${widthClass} rounded`} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content Skeleton */}
        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto bg-white">
          <div className="px-4 py-6 sm:px-6 sm:py-8">
            <AgentDashboardSkeleton />
          </div>
        </main>
      </div>
    </div>
  );
}
