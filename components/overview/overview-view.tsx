'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Check,
  X,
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
  const [tutorialOpen, setTutorialOpen] = useState(false);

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
      {/* Header Row — Landing page typography & button geometry */}
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-3">
            <h1 className="font-display text-[30px] sm:text-[32px] font-bold leading-[1.1] tracking-[-0.03em] text-[#18181b]">
              Chatbots
            </h1>
            <button
              type="button"
              onClick={() => setTutorialOpen(true)}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[10px] bg-blue-600 px-3 py-1.5 text-sm font-semibold tracking-[-0.01em] text-white shadow-xs ring-1 ring-inset ring-blue-600 transition-all duration-150 hover:bg-blue-700 hover:ring-blue-700 active:scale-[0.99]"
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
          className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-blue-700/20 bg-blue-600 px-5 text-[15px] font-semibold tracking-[-0.01em] text-white shadow-[0_1px_2px_rgba(37,99,235,0.24),0_6px_16px_rgba(37,99,235,0.18)] transition-colors duration-150 ease-out hover:bg-blue-700 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto"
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
        <div
          role="status"
          aria-label="Loading chatbots"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-2"
        >
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl border border-neutral-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
            >
              <div className="p-6">
                <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                  <Skeleton className="h-12 w-12 shrink-0 rounded-full" />
                  <div className="mr-auto min-w-0 flex-1 space-y-2 overflow-hidden">
                    <Skeleton className="h-5 w-36 rounded-md" />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-3 lg:justify-end">
                    <Skeleton className="h-8 w-24 rounded-[10px]" />
                    <Skeleton className="h-8 w-26 rounded-[10px]" />
                    <Skeleton className="h-8 w-20 rounded-[10px]" />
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
                className="rounded-xl border border-neutral-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-150 hover:border-neutral-300/90 hover:shadow-[0_4px_12px_rgba(15,23,42,0.06)]"
              >
                <div className="p-6">
                  <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                    <Link
                      href={`/agents/${agent.id}`}
                      className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white ring-1 ring-neutral-200/90 transition-transform duration-150 hover:scale-[1.03]"
                    >
                      <img
                        src="/images/logos/jwokta-icon.png"
                        alt="JWOKTA"
                        className="h-8 w-8 object-contain"
                      />
                    </Link>

                    <div className="mr-auto min-w-0 flex-1 overflow-hidden text-ellipsis">
                      <Link
                        href={`/agents/${agent.id}`}
                        className="font-display text-[17px] font-semibold tracking-[-0.02em] text-[#18181b] transition-colors duration-150 hover:text-blue-600"
                      >
                        {agent.name}
                      </Link>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-2 lg:justify-end">
                      <Link
                        href={`/agents/${agent.id}/chat`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[10px] px-2.5 py-1.5 text-[13.5px] font-semibold tracking-[-0.01em] text-[#27272a] transition-colors duration-150 hover:bg-neutral-100 hover:text-[#18181b]"
                      >
                        <svg aria-hidden="true" className="h-4 w-4 text-neutral-500" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256"><path d="M228,104a12,12,0,0,1-24,0V69l-59.51,59.51a12,12,0,0,1-17-17L187,52H152a12,12,0,0,1,0-24h64a12,12,0,0,1,12,12Zm-44,24a12,12,0,0,0-12,12v64H52V84h64a12,12,0,0,0,0-24H48A20,20,0,0,0,28,80V208a20,20,0,0,0,20,20H176a20,20,0,0,0,20-20V140A12,12,0,0,0,184,128Z"></path></svg>
                        Chat Now
                      </Link>

                      <button
                        type="button"
                        onClick={(e) => handleCopyEmbed(e, agent.id, agent.name)}
                        className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[10px] px-2.5 py-1.5 text-[13.5px] font-semibold tracking-[-0.01em] text-[#27272a] transition-colors duration-150 hover:bg-neutral-100 hover:text-[#18181b]"
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-4 w-4 text-emerald-600" />
                            <span className="text-emerald-600">Copied</span>
                          </>
                        ) : (
                          <>
                            <svg aria-hidden="true" className="h-4 w-4 text-neutral-500" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256"><path d="M216,32H88a8,8,0,0,0-8,8V80H40a8,8,0,0,0-8,8V216a8,8,0,0,0,8,8H168a8,8,0,0,0,8-8V176h40a8,8,0,0,0,8-8V40A8,8,0,0,0,216,32Zm-8,128H176V88a8,8,0,0,0-8-8H96V48H208Z"></path></svg>
                            Copy Embed
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        aria-label={`Delete ${agent.name}`}
                        disabled={deleting && deleteTarget?.id === agent.id}
                        onClick={() => setDeleteTarget({ id: agent.id, name: agent.name })}
                        className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[10px] px-2.5 py-1.5 text-[13.5px] font-semibold tracking-[-0.01em] text-neutral-500 transition-colors duration-150 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <svg aria-hidden="true" className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256"><path d="M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM96,40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96Zm96,168H64V64H192ZM112,104v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Z"></path></svg>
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

      {/* Video Tutorial Modal */}
      {tutorialOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dashboard-tutorial-modal-title"
        >
          <div className="w-full max-w-xl rounded-2xl border border-gray-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <h2
                id="dashboard-tutorial-modal-title"
                className="font-display text-lg font-bold tracking-[-0.02em] text-[#18181b]"
              >
                Getting Started with JWOKTA
              </h2>
              <button
                type="button"
                onClick={() => setTutorialOpen(false)}
                aria-label="Close tutorial modal"
                className="cursor-pointer rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 p-6">
              <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-5">
                <ol className="list-decimal space-y-2.5 pl-4 text-sm text-[#27272a]">
                  <li>
                    <strong>Create a Chatbot:</strong> Click{' '}
                    <em>Create New Chatbot</em> to train an AI agent on your
                    website URL, files, or custom knowledge.
                  </li>
                  <li>
                    <strong>Test in Real Time:</strong> Use <em>Chat Now</em> on
                    any chatbot card to preview responses before embedding.
                  </li>
                  <li>
                    <strong>Embed Anywhere:</strong> Click <em>Copy Embed</em> to
                    grab your one-line widget script and paste it before{' '}
                    <code>&lt;/body&gt;</code> on your site.
                  </li>
                </ol>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setTutorialOpen(false)}
                  className="cursor-pointer rounded-[10px] bg-blue-600 px-4 py-2 text-sm font-semibold tracking-[-0.01em] text-white transition-colors duration-150 hover:bg-blue-700"
                >
                  Got it
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
