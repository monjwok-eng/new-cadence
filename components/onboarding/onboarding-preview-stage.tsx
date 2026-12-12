'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUp,
  ChevronRight,
  FileText,
  Globe,
  Layers,
  Radio,
  RotateCcw,
} from 'lucide-react';
import { BrandMark } from '@/components/ui/brand-loader';

interface OnboardingPreviewStageProps {
  step: number;
  isFullStage?: boolean;
  userName?: string;
  userEmail?: string;
  companySize?: string;
  websiteUrl?: string;
  otherSourceSummary?: string;
  agentRole?: string;
  instructions?: string;
  techStack?: string[];
  deployChannels?: string[];
  onContinueToPricing?: () => void;
  onBackToEdit?: () => void;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'agent';
  text: string;
}

function formatBrandDisplay(host: string): string {
  const bare = host.replace(/^www\./i, '').split('/')[0] || '';
  if (!bare) return 'Your Business';
  const root = bare.split('.')[0] || bare;
  return root.charAt(0).toUpperCase() + root.slice(1);
}

function getStarterPromptPair(
  agentRole: string,
  brandTitle: string,
  cleanDomain: string,
  hasWebsite: boolean
): {
  messages: ChatMessage[];
  quickPrompts: string[];
} {
  const sourceLabel = hasWebsite ? cleanDomain : 'your knowledge base';

  switch (agentRole) {
    case 'Sales agent':
      return {
        messages: [
          {
            id: 'starter-user',
            sender: 'user',
            text: `Hi! Can you compare ${brandTitle}'s plans and show what's included?`,
          },
          {
            id: 'starter-agent',
            sender: 'agent',
            text: `Welcome to ${brandTitle}. I'm trained on ${sourceLabel} to answer pricing questions, walk through features, and connect your team when you're ready.\n\nWhat are you looking to accomplish?`,
          },
        ],
        quickPrompts: ['Compare plans & pricing', 'Book a walkthrough'],
      };
    case 'Lead capture':
      return {
        messages: [
          {
            id: 'starter-user',
            sender: 'user',
            text: `Hi! I'd like to learn more about working with ${brandTitle}.`,
          },
          {
            id: 'starter-agent',
            sender: 'agent',
            text: `Hi there! I represent ${brandTitle}. I can answer questions using ${sourceLabel} and pass your inquiry straight to the right person.\n\nWhat project or goal can I help with?`,
          },
        ],
        quickPrompts: ['Tell me what you offer', 'Request a follow-up'],
      };
    case 'Appointment booking':
      return {
        messages: [
          {
            id: 'starter-user',
            sender: 'user',
            text: `Hi! Can I schedule a session with the ${brandTitle} team?`,
          },
          {
            id: 'starter-agent',
            sender: 'agent',
            text: `Of course. I can share availability, answer pre-booking questions from ${sourceLabel}, and confirm the right time slot for you.\n\nWhich day works best?`,
          },
        ],
        quickPrompts: ['Check available times', 'What should I prepare?'],
      };
    case 'Customer support':
    default:
      return {
        messages: [
          {
            id: 'starter-user',
            sender: 'user',
            text: `Hi! Can you help me get started with ${brandTitle}?`,
          },
          {
            id: 'starter-agent',
            sender: 'agent',
            text: `Hello! I'm your ${brandTitle} AI assistant trained on ${sourceLabel}. I can resolve common questions, share setup guides, and escalate to a teammate whenever needed.\n\nHow can I help you today?`,
          },
        ],
        quickPrompts: ['How do I get started?', 'Contact human support'],
      };
  }
}

export function OnboardingPreviewStage({
  step,
  isFullStage = false,
  companySize,
  websiteUrl,
  otherSourceSummary,
  agentRole,
  instructions,
  techStack = [],
  deployChannels = [],
  onContinueToPricing,
  onBackToEdit,
}: OnboardingPreviewStageProps) {
  const shouldReduceMotion = useReducedMotion();
  const hasWebsite = Boolean(websiteUrl?.trim());
  const cleanDomain = hasWebsite
    ? websiteUrl!
        .trim()
        .replace(/^https?:\/\//i, '')
        .replace(/\/+$/, '')
    : 'yourwebsite.com';

  const brandName = cleanDomain.split('/')[0].replace(/^www\./i, '');
  const brandTitle = hasWebsite ? formatBrandDisplay(brandName) : 'Your Business';
  const roleLabel = agentRole?.trim() || 'Customer support';

  const activeInstructionsSummary =
    instructions?.trim() ||
    (hasWebsite
      ? `${brandTitle} AI Agent trained on ${cleanDomain} to guide visitors and handle ${roleLabel.toLowerCase()} inquiries.`
      : 'Your AI Agent will use your website pages, help docs, and custom instructions to answer visitor questions accurately.');

  const starter = getStarterPromptPair(roleLabel, brandTitle, cleanDomain, hasWebsite);

  const [customMessages, setCustomMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const replyTimeoutRef = useRef<number | null>(null);
  const messagesScrollRef = useRef<HTMLDivElement | null>(null);
  const messageIdRef = useRef(0);

  useEffect(() => {
    return () => {
      if (replyTimeoutRef.current !== null) {
        window.clearTimeout(replyTimeoutRef.current);
      }
    };
  }, []);

  const displayedMessages = [...starter.messages, ...customMessages];

  useEffect(() => {
    const el = messagesScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [displayedMessages.length, isTyping]);

  const sendTestPrompt = (rawText: string) => {
    const text = rawText.trim();
    if (!text || isTyping) return;

    messageIdRef.current += 1;
    const userMsg: ChatMessage = {
      id: `user-${messageIdRef.current}`,
      sender: 'user',
      text,
    };

    setCustomMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsTyping(true);

    if (replyTimeoutRef.current !== null) {
      window.clearTimeout(replyTimeoutRef.current);
    }

    replyTimeoutRef.current = window.setTimeout(() => {
      const notesClause = otherSourceSummary?.trim()
        ? ' and your attached FAQ notes'
        : '';
      const stackClause =
        techStack.length > 0
          ? ` I can also trigger workflows connected to ${techStack.slice(0, 2).join(' and ')}.`
          : '';
      const channelClause =
        deployChannels.length > 0
          ? ` Ready for ${deployChannels.slice(0, 2).join(' & ')}.`
          : '';

      const replyText = hasWebsite
        ? `Based on ${cleanDomain}${notesClause}, here's how ${brandTitle} handles "${text}": our ${roleLabel.toLowerCase()} workflow responds immediately with grounded answers.${stackClause}${channelClause}`
        : `Here is how your ${roleLabel.toLowerCase()} agent would respond to "${text}" once trained on your knowledge base.${notesClause ? ' Your custom FAQ notes are already included.' : ''}${stackClause}`;

      messageIdRef.current += 1;
      setCustomMessages((prev) => [
        ...prev,
        {
          id: `agent-${messageIdRef.current}`,
          sender: 'agent',
          text: replyText,
        },
      ]);
      setIsTyping(false);
    }, 650);
  };

  const handleStopTyping = () => {
    if (replyTimeoutRef.current !== null) {
      window.clearTimeout(replyTimeoutRef.current);
      replyTimeoutRef.current = null;
    }
    setIsTyping(false);
  };

  const handleSendMessage = (e?: React.FormEvent) => {
    e?.preventDefault();
    sendTestPrompt(inputValue);
  };

  const metadataParts = [
    !isFullStage ? `Step ${Math.min(Math.max(step, 1), 6)} of 6` : 'Agent Blueprint',
    roleLabel,
    companySize || null,
  ].filter(Boolean);

  const highlightModelCard = step === 4;
  const highlightSourcesCard = step === 3 || step === 5 || step === 6;

  return (
    <div
      className={`relative flex flex-col justify-between overflow-y-auto bg-[#fafafa] font-sans text-neutral-900 antialiased ${
        isFullStage
          ? 'min-h-screen w-full p-4 sm:p-8 lg:p-12'
          : 'h-full w-full px-6 py-6 xl:px-10 xl:py-8'
      }`}
    >
      {/* Subtle architectural diamond lines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      >
        <div className="absolute top-[16%] left-[52%] -translate-x-1/2 -translate-y-1/2 opacity-[0.18]">
          <div className="h-56 w-56 rotate-45 rounded-3xl border border-neutral-300" />
          <div className="absolute -top-6 -left-6 h-68 w-68 rotate-45 rounded-3xl border border-neutral-300/60" />
        </div>
        <div className="absolute right-[10%] bottom-[16%] opacity-[0.14]">
          <div className="h-44 w-44 rotate-45 rounded-3xl border border-neutral-300" />
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex w-full flex-1 items-center justify-center">
        <div
          className={`flex w-full flex-col gap-4 ${
            isFullStage ? 'max-w-[840px]' : 'max-w-[560px]'
          }`}
        >
          {/* Live Agent Preview Header */}
          <div className="flex items-center justify-between gap-3 px-0.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#171717] text-white shadow-2xs">
                <BrandMark className="h-4 w-4 text-white" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold tracking-tight text-neutral-950">
                  {hasWebsite ? `${brandTitle} AI Agent` : 'Live Agent Preview'}
                </p>
                <p className="truncate text-xs text-neutral-500">
                  {metadataParts.join(' · ')}
                </p>
              </div>
            </div>

            {isFullStage && onBackToEdit && (
              <button
                type="button"
                onClick={onBackToEdit}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50 whitespace-nowrap"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to edit
              </button>
            )}
          </div>

          {/* Layout Container */}
          <div
            className={`flex w-full gap-4 ${
              isFullStage ? 'flex-col lg:flex-row lg:items-stretch' : 'flex-col'
            }`}
          >
            {/* Blueprint Config Summary */}
            <div
              className={`grid gap-3 ${
                isFullStage
                  ? 'w-full shrink-0 grid-cols-1 sm:grid-cols-2 lg:w-[320px] lg:grid-cols-1'
                  : 'grid-cols-1 sm:grid-cols-2'
              }`}
            >
              {/* Card 1: Model & Instructions */}
              <div
                className={`rounded-xl border bg-white p-3.5 transition-colors ${
                  highlightModelCard
                    ? 'border-neutral-400 shadow-[0_2px_12px_rgba(0,0,0,0.03)]'
                    : 'border-neutral-200/90'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-neutral-500">
                    Model &amp; Instructions
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-800 whitespace-nowrap">
                    <svg
                      className="h-3.5 w-3.5 text-neutral-700"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <polygon points="12 2 2 8.5 2 15.5 12 22 22 15.5 22 8.5 12 2" />
                      <line x1="12" y1="22" x2="12" y2="15.5" />
                      <polyline points="22 8.5 12 15.5 2 8.5" />
                      <polyline points="2 15.5 12 8.5 22 15.5" />
                      <line x1="12" y1="2" x2="12" y2="8.5" />
                    </svg>
                    GPT-4.1
                  </span>
                </div>

                <AnimatePresence mode="wait">
                  <motion.p
                    key={activeInstructionsSummary.slice(0, 60)}
                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="mt-2 line-clamp-3 text-xs leading-relaxed text-neutral-600"
                  >
                    {activeInstructionsSummary}
                  </motion.p>
                </AnimatePresence>
              </div>

              {/* Card 2: Sources, Stack & Channels */}
              <div
                className={`rounded-xl border bg-white p-3.5 transition-colors ${
                  highlightSourcesCard
                    ? 'border-neutral-400 shadow-[0_2px_12px_rgba(0,0,0,0.03)]'
                    : 'border-neutral-200/90'
                }`}
              >
                <span className="block text-[11px] font-medium text-neutral-500">
                  Sources &amp; Setup
                </span>

                <div className="mt-2 space-y-2 text-xs">
                  <div className="flex items-center gap-2 text-neutral-800">
                    <Globe className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                    <span className="truncate font-medium">
                      {hasWebsite ? cleanDomain : 'Website URL pending'}
                    </span>
                  </div>

                  {otherSourceSummary?.trim() && (
                    <div className="flex items-center gap-2 text-neutral-600">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                      <span className="truncate">Custom FAQ notes included</span>
                    </div>
                  )}

                  {techStack.length > 0 && (
                    <div className="flex items-center gap-2 text-neutral-600">
                      <Layers className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                      <span className="truncate">
                        {techStack.slice(0, 3).join(' · ')}
                        {techStack.length > 3 ? ` +${techStack.length - 3}` : ''}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-neutral-600">
                    <Radio className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                    <span className="truncate">
                      {deployChannels.length > 0
                        ? deployChannels.slice(0, 3).join(' · ')
                        : 'Website chat widget'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Live Chatbot Preview Card */}
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className={`flex flex-1 flex-col justify-between overflow-hidden rounded-2xl border border-neutral-200/90 bg-white shadow-[0_12px_32px_rgba(0,0,0,0.04)] ${
                isFullStage ? 'min-h-[450px]' : 'min-h-[380px] max-h-[470px]'
              }`}
            >
              {/* Widget Top Header */}
              <div className="flex items-center justify-between border-b border-neutral-100 px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#171717] text-white">
                    <BrandMark className="h-3.5 w-4 text-white" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-neutral-900">
                      {brandTitle} Assistant
                    </p>
                    <p className="truncate text-[11px] text-neutral-500">
                      {hasWebsite ? cleanDomain : roleLabel}
                    </p>
                  </div>
                </div>

                {customMessages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCustomMessages([])}
                    title="Reset preview chat"
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 whitespace-nowrap"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                )}
              </div>

              {/* Chat Thread */}
              <div
                ref={messagesScrollRef}
                className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
              >
                <AnimatePresence initial={false}>
                  {displayedMessages.map((m) => (
                    <motion.div
                      key={m.id}
                      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2 }}
                      className={`flex ${
                        m.sender === 'user' ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-[85%] text-xs leading-relaxed ${
                          m.sender === 'user'
                            ? 'rounded-2xl rounded-br-xs bg-[#171717] px-3.5 py-2.5 text-white'
                            : 'rounded-2xl rounded-bl-xs border border-neutral-200/80 bg-neutral-50/70 px-3.5 py-2.5 whitespace-pre-line text-neutral-800'
                        }`}
                      >
                        {m.text}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>

                {isTyping && (
                  <div className="flex justify-start">
                    <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-xs border border-neutral-200/80 bg-neutral-50/70 px-3.5 py-2.5">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-neutral-400" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-neutral-400 [animation-delay:150ms]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-neutral-400 [animation-delay:300ms]" />
                    </div>
                  </div>
                )}
              </div>

              {/* Starter Prompt Chips + Input Composer */}
              <div className="border-t border-neutral-100 px-4 pt-2.5 pb-3">
                {customMessages.length === 0 && (
                  <div className="mb-2.5 flex flex-wrap gap-1.5">
                    {starter.quickPrompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendTestPrompt(prompt)}
                        className="cursor-pointer rounded-lg border border-neutral-200 bg-neutral-50/80 px-2.5 py-1 text-[11px] font-medium text-neutral-700 transition-colors hover:border-neutral-300 hover:bg-neutral-100 whitespace-nowrap"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                )}

                <form onSubmit={handleSendMessage} className="relative flex items-center">
                  <input
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder={
                      hasWebsite
                        ? `Ask ${brandTitle} anything...`
                        : 'Test your agent here...'
                    }
                    className="h-10 w-full rounded-xl border border-neutral-200 bg-neutral-50/60 pr-11 pl-3.5 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:bg-white focus:ring-1 focus:ring-neutral-900 focus:outline-none"
                  />
                  {isTyping ? (
                    <button
                      type="button"
                      onClick={handleStopTyping}
                      aria-label="Stop response"
                      title="Stop generating"
                      className="absolute right-1.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#171717] text-white transition-opacity hover:opacity-90"
                    >
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 rounded-[2px] bg-white"
                      />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={!inputValue.trim()}
                      aria-label="Send test message"
                      className="absolute right-1.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#171717] text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-20"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                  )}
                </form>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Bottom Right Continue Button for Full Stage */}
      {isFullStage && (
        <div className="relative z-20 mx-auto flex w-full max-w-[840px] justify-end pt-3 pb-1">
          <button
            type="button"
            onClick={onContinueToPricing}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-4 py-2 text-xs font-medium text-neutral-800 shadow-2xs transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
          >
            <span>Continue</span>
            <ChevronRight className="h-3.5 w-3.5 text-neutral-600" />
          </button>
        </div>
      )}
    </div>
  );
}
