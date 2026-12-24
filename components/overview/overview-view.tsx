'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Check,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { BrandMark } from '@/components/ui/brand-loader';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { FloatingChatbotLauncher } from '@/components/embed/floating-chatbot-launcher';
import { Skeleton } from '@/components/ui/skeleton';
import { WIDGET_SCRIPT_ORIGIN } from '@/lib/widget-origins';

export function OverviewView() {
  const router = useRouter();
  const { isLoading, agents, deleteAgent, pushToast } = useApp();
  const [copiedAgentId, setCopiedAgentId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const origin = WIDGET_SCRIPT_ORIGIN;

  const featuredAgent = useMemo(
    () => agents.find((a) => a.status === 'Active') || agents[0] || null,
    [agents]
  );

  const handleCopyEmbed = async (
    e: React.MouseEvent,
    agentId: string,
    agentName: string
  ) => {
    e.preventDefault();
    e.stopPropagation();

    const snippet = `<script src="${origin}/widget/${agentId}.js" async></script>`;
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedAgentId(agentId);
      pushToast({
        title: 'Embed snippet copied',
        description: `Paste before </body> on your website for ${agentName}.`,
        variant: 'success',
      });
      window.setTimeout(() => {
        setCopiedAgentId((curr) => (curr === agentId ? null : curr));
      }, 2000);
    } catch {
      pushToast({
        title: 'Copy failed',
        description: 'Open the chatbot workspace to copy the embed snippet manually.',
        variant: 'error',
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteAgent(deleteTarget.id);
      pushToast({
        title: 'Chatbot deleted',
        description: `${deleteTarget.name} has been removed.`,
        variant: 'success',
      });
      setDeleteTarget(null);
    } catch (err) {
      pushToast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Unable to delete chatbot.',
        variant: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="space-y-7 pb-16">
      {/* Header Row — Exact layout, font sizes, and colors from reference */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-bold tracking-tight text-gray-900">
            Chatbots
          </h1>
        </div>

        <Link
          href="/create-chatbot"
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4 shrink-0" />
          Create New Chatbot
        </Link>
      </div>

      {/* Horizontal Chatbot Cards Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white px-5 py-4"
            >
              <div className="flex items-center gap-3.5">
                <Skeleton className="h-10 w-10 rounded-full" />
                <Skeleton className="h-4 w-24" />
              </div>
              <div className="flex items-center gap-4">
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-12" />
              </div>
            </div>
          ))}
        </div>
      ) : agents.length === 0 ? null : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {agents.map((agent) => {
            const isCopied = copiedAgentId === agent.id;

            return (
              <div
                key={agent.id}
                onClick={() => router.push(`/agents/${agent.id}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    router.push(`/agents/${agent.id}`);
                  }
                }}
                className="group flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-5 py-4 shadow-2xs transition-all duration-150 hover:border-gray-300 hover:shadow-sm cursor-pointer sm:flex-nowrap"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white">
                    <BrandMark className="h-5 w-6 text-white" />
                  </span>
                  <h2 className="truncate font-display text-[15px] font-bold text-gray-900 transition-colors group-hover:text-blue-600">
                    {agent.name}
                  </h2>
                </div>

                <div className="flex shrink-0 items-center gap-4">
                  <Link
                    href={`/agents/${agent.id}/chat`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 text-[13px] font-medium text-gray-600 transition-colors hover:text-gray-900 whitespace-nowrap"
                  >
                    <svg aria-hidden="true" className="h-4 w-4 text-gray-500" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256"><path d="M228,104a12,12,0,0,1-24,0V69l-59.51,59.51a12,12,0,0,1-17-17L187,52H152a12,12,0,0,1,0-24h64a12,12,0,0,1,12,12Zm-44,24a12,12,0,0,0-12,12v64H52V84h64a12,12,0,0,0,0-24H48A20,20,0,0,0,28,80V208a20,20,0,0,0,20,20H176a20,20,0,0,0,20-20V140A12,12,0,0,0,184,128Z"></path></svg>
                    Chat Now
                  </Link>

                  <button
                    type="button"
                    onClick={(e) => handleCopyEmbed(e, agent.id, agent.name)}
                    className="inline-flex items-center gap-1.5 text-[13px] font-medium text-gray-600 transition-colors hover:text-gray-900 whitespace-nowrap"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-600" />
                        <span className="text-emerald-600">Copied</span>
                      </>
                    ) : (
                      <>
                        <svg aria-hidden="true" className="h-4 w-4 text-gray-500" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256"><path d="M216,32H88a8,8,0,0,0-8,8V80H40a8,8,0,0,0-8,8V216a8,8,0,0,0,8,8H168a8,8,0,0,0,8-8V176h40a8,8,0,0,0,8-8V40A8,8,0,0,0,216,32Zm-8,128H176V88a8,8,0,0,0-8-8H96V48H208Z"></path></svg>
                        Copy Embed
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteTarget({ id: agent.id, name: agent.name });
                    }}
                    className="inline-flex items-center gap-1.5 text-[13px] font-medium text-gray-600 transition-colors hover:text-rose-600 whitespace-nowrap"
                  >
                    <Trash2 className="h-4 w-4 text-gray-500" aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Chatbot"
        description={`Are you sure you want to delete ${deleteTarget?.name || 'this chatbot'}? This action cannot be undone.`}
        confirmLabel={deleting ? 'Deleting...' : 'Delete'}
        destructive
        loading={deleting}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={() => void handleConfirmDelete()}
      />

      {/* Floating Bottom-Right Chatbot Launcher */}
      {!isLoading && featuredAgent && (
        <FloatingChatbotLauncher
          key={featuredAgent.id}
          agent={featuredAgent}
          variant="dark"
        />
      )}
    </>
  );
}
