'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Check,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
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
      <div className="max-w-screen-xl mx-auto px-4 py-6 sm:px-6 sm:py-8 pb-16">
      <div className="space-y-8">
      {/* Header Row — Exact layout, font sizes, and colors from reference */}
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-3">
            <h1 className="text-3xl font-bold text-gray-900">
              Chatbots
            </h1>
            <button
              type="button"
              onClick={() =>
                pushToast({
                  title: 'Video Tutorial',
                  description: 'Walkthrough video coming soon.',
                  variant: 'default',
                })
              }
              className="inline-flex items-center justify-center gap-1.5 bg-blue-50 text-sm font-semibold text-blue-700 ring-1 ring-inset ring-blue-200 transition-all duration-150 rounded-lg px-2.5 py-1.5 hover:bg-blue-700 hover:text-white hover:ring-blue-700"
            >
              <svg
                aria-hidden="true"
                className="h-5 w-5 -ml-0.5"
                xmlns="http://www.w3.org/2000/svg"
                fill="currentColor"
                viewBox="0 0 256 256"
              >
                <path d="M128,24A104,104,0,1,0,232,128,104.13,104.13,0,0,0,128,24Zm36.44,110.66-48,32A8.05,8.05,0,0,1,112,168a8,8,0,0,1-8-8V96a8,8,0,0,1,12.44-6.66l48,32a8,8,0,0,1,0,13.32Z" />
              </svg>
              Watch Video Tutorial
            </button>
          </div>
        </div>

        <Link
          href="/create-chatbot"
          className="inline-flex w-full items-center justify-center gap-2 bg-blue-600 text-sm font-semibold text-white shadow-sm transition-all duration-150 rounded-xl px-3 py-2.5 hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto"
        >
          <svg
            aria-hidden="true"
            className="h-4 w-4"
            xmlns="http://www.w3.org/2000/svg"
            fill="currentColor"
            viewBox="0 0 256 256"
          >
            <path d="M228,128a12,12,0,0,1-12,12H140v76a12,12,0,0,1-24,0V140H40a12,12,0,0,1,0-24h76V40a12,12,0,0,1,24,0v76h76A12,12,0,0,1,228,128Z" />
          </svg>
          Create New Chatbot
        </Link>
      </div>

      {/* Horizontal Chatbot Cards Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="bg-white shadow-sm rounded-xl border border-gray-200"
            >
              <div className="p-6">
                <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                  <Skeleton className="h-12 w-12 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1 overflow-hidden text-ellipsis mr-auto">
                    <Skeleton className="h-7 w-28" />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-4 lg:justify-end">
                    <Skeleton className="h-6 w-20" />
                    <Skeleton className="h-6 w-24" />
                    <Skeleton className="h-6 w-16" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : agents.length === 0 ? null : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-2">
          {agents.map((agent) => {
            const isCopied = copiedAgentId === agent.id;

            return (
              <div
                key={agent.id}
                className="bg-white shadow-sm rounded-xl border border-gray-200"
              >
                <div className="p-6">
                  <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                    <Link
                      href={`/agents/${agent.id}`}
                      className="flex h-12 w-12 items-center justify-center overflow-hidden ring-1 ring-gray-200 rounded-full bg-white shrink-0"
                    >
                      <img
                        src="/images/logos/jwokta-icon.png"
                        alt="JWOKTA"
                        className="h-8 w-8 object-contain"
                      />
                    </Link>

                    <div className="min-w-0 flex-1 overflow-hidden text-ellipsis mr-auto">
                      <Link
                        href={`/agents/${agent.id}`}
                        className="text-lg font-bold text-gray-900"
                      >
                        {agent.name}
                      </Link>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-6 gap-y-4 lg:justify-end">
                      <Link
                        href={`/agents/${agent.id}/chat`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-semibold leading-6 text-gray-500 transition-all duration-150 hover:text-gray-900 whitespace-nowrap"
                      >
                        <svg aria-hidden="true" className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256"><path d="M228,104a12,12,0,0,1-24,0V69l-59.51,59.51a12,12,0,0,1-17-17L187,52H152a12,12,0,0,1,0-24h64a12,12,0,0,1,12,12Zm-44,24a12,12,0,0,0-12,12v64H52V84h64a12,12,0,0,0,0-24H48A20,20,0,0,0,28,80V208a20,20,0,0,0,20,20H176a20,20,0,0,0,20-20V140A12,12,0,0,0,184,128Z"></path></svg>
                        Chat Now
                      </Link>

                      <button
                        type="button"
                        onClick={(e) => handleCopyEmbed(e, agent.id, agent.name)}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold leading-6 text-gray-500 transition-all duration-150 hover:text-gray-900 whitespace-nowrap"
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-5 w-5 text-emerald-600" />
                            <span className="text-emerald-600">Copied</span>
                          </>
                        ) : (
                          <>
                            <svg aria-hidden="true" className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256"><path d="M216,32H88a8,8,0,0,0-8,8V80H40a8,8,0,0,0-8,8V216a8,8,0,0,0,8,8H168a8,8,0,0,0,8-8V176h40a8,8,0,0,0,8-8V40A8,8,0,0,0,216,32Zm-8,128H176V88a8,8,0,0,0-8-8H96V48H208Z"></path></svg>
                            Copy Embed
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        aria-label={`Delete ${agent.name}`}
                        disabled={deleting && deleteTarget?.id === agent.id}
                        onClick={() => setDeleteTarget({ id: agent.id, name: agent.name })}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold leading-6 text-gray-500 transition-all duration-150 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                      >
                        <svg aria-hidden="true" className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256"><path d="M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM96,40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96Zm96,168H64V64H192ZM112,104v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Z"></path></svg>
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      </div>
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
