import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';

export function AgentDashboardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading chatbot dashboard"
      className="space-y-6 pb-12"
    >
      <Skeleton className="h-8 w-36 rounded-lg" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-neutral-200/80 bg-white p-6 space-y-3"
          >
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-7 w-14 rounded-md" />
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-neutral-200/80 bg-white p-6 space-y-3">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-4 w-full max-w-md" />
        <Skeleton className="h-4 w-2/3 max-w-sm" />
      </div>
    </div>
  );
}

export function AgentWorkspacePageSkeleton() {
  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <header className="h-16 border-b border-neutral-200/80 bg-white">
        <div className="mx-auto flex h-full max-w-[86rem] items-center justify-between px-4 sm:px-6">
          <Skeleton className="h-6 w-28 rounded-md" />
          <Skeleton className="h-8 w-8 rounded-full" />
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <AgentDashboardSkeleton />
      </main>
    </div>
  );
}
