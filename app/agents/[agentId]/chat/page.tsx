'use client';

import React, { useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { useApp } from '@/components/providers/app-provider';
import { ChatbotPanel } from '@/components/embed/chatbot-panel';
import { Skeleton } from '@/components/ui/skeleton';
import {
  formatCustomResponseContent,
  isCustomResponseItem,
  normalizeQuestionForMatch,
  parseCustomResponseContent,
} from '@/lib/custom-responses';

export default function StandaloneAgentChatPage() {
  const params = useParams();
  const agentId = params.agentId as string;
  const {
    isLoading,
    agents,
    knowledgeSources,
    actions,
    widgets,
    integrations,
    addWebsiteOrTextKnowledge,
  } = useApp();
  const [expanded, setExpanded] = useState(false);

  const agent = useMemo(
    () => agents.find((a) => a.id === agentId) || null,
    [agents, agentId]
  );

  const connectedCalendly = useMemo(
    () =>
      integrations.find(
        (item) =>
          item.agentId === agentId &&
          item.provider === 'calendly' &&
          item.status === 'connected'
      ) || null,
    [integrations, agentId]
  );

  const knowledgeItems = useMemo(
    () =>
      knowledgeSources
        .filter(
          (s) =>
            s.agentId === agentId &&
            s.processingStatus === 'ready' &&
            typeof s.content === 'string' &&
            s.content.trim().length > 0
        )
        .map((s) => ({
          sourceName: s.sourceName,
          sourceType: s.sourceType,
          sourceUrl: s.sourceUrl,
          content: s.content || '',
        })),
    [knowledgeSources, agentId]
  );

  if (isLoading) {
    return (
      <div className="flex min-h-dvh w-full items-center justify-center bg-neutral-50 p-0 sm:p-6">
        <Skeleton className="h-dvh w-full max-w-[440px] bg-neutral-200/75 sm:h-[85dvh] sm:rounded-2xl" />
      </div>
    );
  }

  if (!agent) {
    return (
      <div className="flex min-h-dvh w-full items-center justify-center bg-neutral-50 p-6 text-center">
        <div className="max-w-sm rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs">
          <h1 className="font-display text-lg font-semibold text-neutral-950">
            Chatbot not found
          </h1>
          <p className="mt-1.5 text-sm text-neutral-500">
            This chatbot may have been removed or belongs to a different account.
          </p>
        </div>
      </div>
    );
  }

  const wc = agent.widgetConfig;
  const isDark = Boolean(wc?.enableDarkMode || agent.widgetTheme === 'dark');
  const heightPercent =
    typeof wc?.height === 'number' && Number.isFinite(wc.height) && wc.height > 0
      ? Math.min(94, Math.max(40, wc.height))
      : 85;

  return (
    <div
      className={`flex min-h-dvh w-full items-center justify-center p-0 sm:p-6 ${
        isDark ? 'bg-gray-950' : 'bg-neutral-50'
      }`}
    >
      <div
        style={{
          '--chat-h': expanded ? '92dvh' : `${heightPercent}dvh`,
        } as React.CSSProperties}
        className={`h-dvh w-full overflow-hidden transition-[max-width,height] duration-200 sm:h-[var(--chat-h)] sm:rounded-2xl sm:border sm:shadow-[0_12px_36px_-8px_rgba(15,23,42,0.12)] ${
          expanded ? 'sm:max-w-2xl' : 'sm:max-w-[440px]'
        } ${
          isDark
            ? 'border-gray-800 bg-gray-900'
            : 'border-gray-200 bg-white'
        }`}
      >
        <ChatbotPanel
          agent={{
            id: agent.id,
            name: agent.name,
            businessName: agent.businessName,
            welcomeMessage:
              agent.welcomeMessage || 'Hello! How can I assist you today?',
            accentColor: agent.accentColor || '#000000',
            widgetTheme: agent.widgetTheme,
            leadCaptureEnabled: agent.leadCaptureEnabled,
            status: agent.status,
            widgetConfig: agent.widgetConfig,
          }}
          hostDomain={
            typeof window !== 'undefined' ? window.location.hostname : ''
          }
          sourcePageUrl={agent.websiteUrl || ''}
          expanded={expanded}
          onToggleExpand={() => setExpanded((prev) => !prev)}
          onFeedbackSubmitted={async (payload) => {
            if (payload.persistedToPublicFeedback || payload.vote !== 'down') {
              return;
            }
            const normQ = normalizeQuestionForMatch(payload.userQuestion);
            const alreadyExists = knowledgeSources.some((k) => {
              if (k.agentId !== agent.id || !isCustomResponseItem(k)) return false;
              const parsed = parseCustomResponseContent(k.content, k.sourceName);
              return normalizeQuestionForMatch(parsed.question) === normQ;
            });
            if (alreadyExists) return;
            await addWebsiteOrTextKnowledge({
              agentId: agent.id,
              sourceType: 'text',
              sourceName: payload.userQuestion.slice(0, 200),
              sourceUrl: 'qna://downvoted',
              content: formatCustomResponseContent({
                question: payload.userQuestion,
                answer: '',
                mode: 'exact',
                originalBotReply: payload.assistantReply,
              }),
              processingStatus: 'queued',
            }).catch(() => {});
          }}
          fallbackInteractContext={{
            agentConfig: {
              name: agent.name,
              businessName: agent.businessName,
              personality: agent.personality,
              customInstructions: agent.customInstructions,
              personaId: wc?.personaId,
              customPersona: wc?.customPersona,
              language: agent.language,
              websiteUrl: agent.websiteUrl,
              gptModel: wc?.gptModel,
              fallbackMessage: wc?.fallbackMessage,
              promptId: wc?.promptId,
              humanSupportEnabled: Boolean(
                wc?.humanSupportEnabled || wc?.humanSupport?.showEscalationButtons
              ),
              escalationPolicy: wc?.humanSupport?.escalationPolicy,
              leadCaptureEnabled: agent.leadCaptureEnabled,
              bookingEnabled: Boolean(wc?.leadCollection?.bookingEnabled),
              bookingLink:
                wc?.leadCollection?.bookingLink || connectedCalendly?.schedulingUrl,
              ...(connectedCalendly
                ? {
                    calendlyContext: {
                      sealedToken: connectedCalendly.sealedToken,
                      eventTypeUri: connectedCalendly.eventTypeUri,
                      eventTypeName: connectedCalendly.eventTypeName,
                      eventTypeDuration: connectedCalendly.eventTypeDuration,
                      schedulingUrl:
                        connectedCalendly.schedulingUrl ||
                        wc?.leadCollection?.bookingLink,
                    },
                  }
                : {}),
            },
            knowledgeItems,
            actions: actions.filter((a) => a.agentId === agent.id),
            widgets: widgets.filter((w) => w.agentId === agent.id),
            preferLiveActions: true,
            workspaceMeta: {
              workspaceId: agent.workspaceId,
              workspaceOwnerId: agent.workspaceOwnerId,
              agentName: agent.name,
            },
          }}
        />
      </div>
    </div>
  );
}
