import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';

export function AgentDashboardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading chatbot dashboard"
      className="space-y-6 pb-12"
    >
      <Skeleton className="h-9 w-48 rounded-lg" />

      <div className="space-y-3 pt-2">
        <Skeleton className="h-4 w-24 rounded" />
        <Skeleton className="h-11 w-full rounded-lg" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-11 w-2/3 rounded-lg" />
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
