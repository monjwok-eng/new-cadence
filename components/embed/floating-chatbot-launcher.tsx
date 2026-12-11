'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronDown, X } from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { BrandMark } from '@/components/ui/brand-loader';
import { ChatbotPanel } from '@/components/embed/chatbot-panel';
import {
  formatCustomResponseContent,
  isCustomResponseItem,
  normalizeQuestionForMatch,
  parseCustomResponseContent,
} from '@/lib/custom-responses';
import { IconSizeOption, VoiceAgent } from '@/lib/types';

const ICON_SIZE_PIXELS: Record<IconSizeOption, number> = {
  SMALL: 48,
  MEDIUM: 56,
  LARGE: 64,
  XL: 72,
  '2XL': 80,
  '3XL': 96,
  '4XL': 128,
  '5XL': 156,
};

export function FloatingChatbotLauncher({
  agent,
}: {
  agent: VoiceAgent;
  variant?: 'orb' | 'dark';
}) {
  const {
    user,
    firebaseUser,
    addLead,
    addWebsiteOrTextKnowledge,
    knowledgeSources,
    actions,
    widgets,
    integrations,
  } = useApp();
  const cfg = agent.widgetConfig;
  const connectedCalendly = useMemo(
    () =>
      integrations.find(
        (item) =>
          item.agentId === agent.id &&
          item.provider === 'calendly' &&
          item.status === 'connected'
      ) || null,
    [integrations, agent.id]
  );

  const isLeft =
    cfg?.iconPosition === 'LEFT' || agent.widgetPosition === 'bottom-left';
  const iconShape = cfg?.iconShape === 'SQUARE' ? 'SQUARE' : 'CIRCLE';
  const iconSizePx = ICON_SIZE_PIXELS[cfg?.iconSize || 'SMALL'] || 48;
  const primaryColor = cfg?.brandColor?.trim() || agent.accentColor || '#000000';
  const textColor = cfg?.brandTextColor?.trim() || '#FFFFFF';
  const iconBgColor = cfg?.iconBackgroundColor?.trim() || primaryColor;
  const iconBgTransparent = Boolean(cfg?.iconBackgroundTransparent);
  const isDark = Boolean(cfg?.enableDarkMode || agent.widgetTheme === 'dark');
  const rtl = Boolean(cfg?.rtl);

  const heightPercent =
    typeof cfg?.height === 'number' && Number.isFinite(cfg.height) && cfg.height > 0
      ? Math.min(100, Math.max(40, cfg.height))
      : 85;

  const welcomeMessage =
    agent.welcomeMessage?.trim() || 'Hello! How can I assist you today?';
  const tooltipText = cfg?.tooltip?.trim() || welcomeMessage;
  const hideTooltip = Boolean(cfg?.hideTooltip);

  const desktopBottom =
    typeof cfg?.distanceFromBottom === 'number' ? cfg.distanceFromBottom : 16;
  const mobileBottom =
    typeof cfg?.distanceFromBottomInMobile === 'number'
      ? cfg.distanceFromBottomInMobile
      : desktopBottom;
  const desktopHorizontal =
    typeof cfg?.horizontalDistance === 'number' ? cfg.horizontalDistance : 16;
  const mobileHorizontal =
    typeof cfg?.horizontalDistanceInMobile === 'number'
      ? cfg.horizontalDistanceInMobile
      : desktopHorizontal;

  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [open, setOpen] = useState(false);
  const [tooltipDismissed, setTooltipDismissed] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 639px)');
    const update = () => setIsMobileViewport(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const mode = isMobileViewport
      ? cfg?.autoOpenChatWindowInMobile
      : cfg?.autoOpenChatWindowInDesktop;
    if (mode !== 'ALWAYS_OPEN_WITH_DELAY') return;

    const delaySec = isMobileViewport
      ? cfg?.autoOpenChatWindowDelayInMobile ?? 5
      : cfg?.autoOpenChatWindowDelayInDesktop ?? 5;
    const timer = window.setTimeout(() => {
      setOpen(true);
    }, Math.max(0, delaySec) * 1000);
    return () => window.clearTimeout(timer);
  }, [
    isMobileViewport,
    cfg?.autoOpenChatWindowInDesktop,
    cfg?.autoOpenChatWindowDelayInDesktop,
    cfg?.autoOpenChatWindowInMobile,
    cfg?.autoOpenChatWindowDelayInMobile,
  ]);

  const relevantKnowledgeItems = useMemo(
    () =>
      knowledgeSources
        .filter(
          (s) =>
            s.agentId === agent.id &&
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
    [knowledgeSources, agent.id]
  );

  const bottomOffset = Math.max(8, isMobileViewport ? mobileBottom : desktopBottom);
  const horizontalOffset = Math.max(
    8,
    isMobileViewport ? mobileHorizontal : desktopHorizontal
  );
  const renderedIconPx = isMobileViewport
    ? Math.min(72, Math.max(44, iconSizePx))
    : iconSizePx;

  const windowBottomOffset = bottomOffset + renderedIconPx + 14;

  const bubbleIconSrc = cfg?.bubbleIconSrc?.trim() || cfg?.customIconSrc?.trim() || '';

  return (
    <>
      <motion.div
        initial={false}
        animate={
          open
            ? { opacity: 1, y: 0, scale: 1, visibility: 'visible' as const }
            : {
                opacity: 0,
                y: 12,
                scale: 0.96,
                transitionEnd: { visibility: 'hidden' as const },
              }
        }
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        role="dialog"
        aria-label={`${agent.name} chatbot`}
        aria-hidden={!open}
        dir={rtl ? 'rtl' : 'ltr'}
        style={{
          bottom: isMobileViewport ? 0 : `${windowBottomOffset}px`,
          top: isMobileViewport ? 0 : undefined,
          [isLeft ? 'left' : 'right']: isMobileViewport ? 0 : `${horizontalOffset}px`,
          [isLeft ? 'right' : 'left']: isMobileViewport ? 0 : undefined,
          width: isMobileViewport
            ? '100%'
            : `min(${expanded ? 520 : 395}px, calc(100vw - ${horizontalOffset * 2}px))`,
          height: isMobileViewport
            ? '100dvh'
            : expanded
              ? `calc(100dvh - ${windowBottomOffset + 24}px)`
              : `${heightPercent}dvh`,
          maxHeight: isMobileViewport
            ? '100dvh'
            : `calc(100dvh - ${windowBottomOffset + 20}px)`,
        }}
        className={`!m-0 fixed z-[100] flex flex-col overflow-hidden transition-[width,height] duration-200 max-sm:!inset-0 max-sm:!w-full max-sm:!h-dvh max-sm:!max-h-dvh max-sm:!rounded-none max-sm:!border-0 ${
          isMobileViewport
            ? 'rounded-none border-0'
            : 'rounded-2xl border shadow-[0_24px_56px_-12px_rgba(15,23,42,0.24)]'
        } ${
          open ? 'pointer-events-auto' : 'pointer-events-none'
        } ${
          isDark
            ? 'border-gray-800 bg-gray-900'
            : 'border-gray-200 bg-white'
        }`}
      >
        <ChatbotPanel
          agent={agent}
          expanded={expanded}
          onToggleExpand={() => setExpanded((prev) => !prev)}
          onClose={() => setOpen(false)}
          onLeadCaptured={(lead) => {
            void addLead(lead).catch(() => {});
          }}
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
              personaId: cfg?.personaId,
              customPersona: cfg?.customPersona,
              language: agent.language,
              websiteUrl: agent.websiteUrl,
              gptModel: agent.widgetConfig?.gptModel,
              fallbackMessage: cfg?.fallbackMessage,
              promptId: cfg?.promptId,
              humanSupportEnabled: Boolean(
                cfg?.humanSupportEnabled || cfg?.humanSupport?.showEscalationButtons
              ),
              escalationPolicy: cfg?.humanSupport?.escalationPolicy,
              leadCaptureEnabled: agent.leadCaptureEnabled,
              bookingEnabled: Boolean(cfg?.leadCollection?.bookingEnabled),
              bookingLink:
                cfg?.leadCollection?.bookingLink || connectedCalendly?.schedulingUrl,
              ...(connectedCalendly
                ? {
                    calendlyContext: {
                      sealedToken: connectedCalendly.sealedToken,
                      eventTypeUri: connectedCalendly.eventTypeUri,
                      eventTypeName: connectedCalendly.eventTypeName,
                      eventTypeDuration: connectedCalendly.eventTypeDuration,
                      schedulingUrl:
                        connectedCalendly.schedulingUrl ||
                        cfg?.leadCollection?.bookingLink,
                    },
                  }
                : {}),
            },
            knowledgeItems: relevantKnowledgeItems,
            actions: actions.filter((a) => a.agentId === agent.id),
            widgets: widgets.filter((w) => w.agentId === agent.id),
            preferLiveActions: true,
            notificationEmails: [
              ...(cfg?.supportEmail ? [cfg.supportEmail] : []),
              ...(cfg?.humanSupport?.escalationEmails || []),
              ...(cfg?.leadCollection?.notificationEmails || []),
              ...(user?.email ? [user.email] : []),
              ...(firebaseUser?.email ? [firebaseUser.email] : []),
            ].filter((v, idx, arr) => Boolean(v) && arr.indexOf(v) === idx),
            workspaceMeta: {
              workspaceId: agent.workspaceId,
              workspaceOwnerId: agent.workspaceOwnerId,
              agentName: agent.name,
            },
          }}
        />
      </motion.div>

      {/* Tooltip Bubble Above Launcher */}
      {!open && !hideTooltip && !tooltipDismissed && (
        <div
          style={{
            bottom: `${bottomOffset + renderedIconPx + 12}px`,
            [isLeft ? 'left' : 'right']: `${horizontalOffset}px`,
            maxWidth: `min(384px, calc(100vw - ${horizontalOffset * 2}px))`,
          }}
          className="sitegpt-tooltip tooltip-wrapper !m-0 fixed z-[90] block w-fit cursor-pointer"
        >
          <div className="group relative w-fit max-w-full">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setOpen(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setOpen(true);
                }
              }}
              className={`chtl-hovering-message-container tooltip-text relative w-fit max-w-full cursor-pointer select-none whitespace-pre-wrap [word-break:break-word] rounded-[10px] border px-[15px] py-[10px] text-[15px] leading-[1.4] transition-opacity hover:opacity-95 ${
                isDark
                  ? 'border-white/15 bg-zinc-900 text-white shadow-[-2px_0px_10px_rgba(0,0,0,0.3)]'
                  : 'border-[#e6e9ee] bg-white text-black shadow-[-2px_0px_10px_rgba(0,0,0,0.05)]'
              }`}
            >
              <p className="m-0">{tooltipText}</p>
              {/* Speech bubble tail / pointer cone pointing down to launcher */}
              <div
                className={`absolute -bottom-[5px] ${isLeft ? 'left-6' : 'right-6'} h-3 w-3 rotate-45 border-r border-b ${
                  isDark
                    ? 'border-white/15 bg-zinc-900'
                    : 'border-[#e6e9ee] bg-white'
                }`}
                aria-hidden="true"
              />
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setTooltipDismissed(true);
              }}
              aria-label="Close tooltip"
              className="tooltip-close-btn pointer-events-none absolute -right-[6px] -top-[6px] inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-zinc-900/85 text-white opacity-0 shadow-sm transition-all duration-100 hover:bg-zinc-900 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100"
            >
              <X className="close-icon h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Custom Configured Floating Launcher Button */}
      {!(open && isMobileViewport) && (
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-label={open ? `Close ${agent.name}` : `Open ${agent.name}`}
          title={open ? `Close ${agent.name}` : `Chat with ${agent.name}`}
          style={{
            bottom: `${bottomOffset}px`,
            [isLeft ? 'left' : 'right']: `${horizontalOffset}px`,
            width: `${renderedIconPx}px`,
            height: `${renderedIconPx}px`,
            backgroundColor:
              iconBgTransparent && !open ? 'transparent' : iconBgColor,
            color: iconBgTransparent && !open ? primaryColor : textColor,
          }}
          className={`group !m-0 fixed z-[60] flex items-center justify-center overflow-hidden transition-transform duration-150 hover:scale-105 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${
            iconShape === 'CIRCLE' ? 'rounded-full' : 'rounded-2xl'
          } ${iconBgTransparent && !open ? '' : 'shadow-lg'}`}
        >
          <span className="relative flex h-full w-full items-center justify-center">
            <div
              className={`m-0 flex h-full w-full items-center justify-center overflow-hidden bg-transparent z-[2147483646] ${
                iconShape === 'CIRCLE' ? 'rounded-full' : 'rounded-2xl'
              }`}
            >
              {open ? (
                <ChevronDown
                  id="closeIcon"
                  className="h-6 w-6"
                  style={{ color: textColor }}
                  strokeWidth={2.3}
                  aria-hidden="true"
                />
              ) : bubbleIconSrc ? (
                <img
                  src={bubbleIconSrc}
                  alt={agent.name}
                  className={`h-full w-full object-cover ${
                    iconShape === 'CIRCLE' ? 'rounded-full' : 'rounded-2xl'
                  }`}
                />
              ) : (
                <BrandMark className="h-[52%] w-[52%]" />
              )}
            </div>
          </span>
        </button>
      )}
    </>
  );
}
