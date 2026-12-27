'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  AudioLines,
  Calendar,
  Check,
  ChevronRight,
  ExternalLink,
  FileText,
  Home,
  LifeBuoy,
  Mail,
  Maximize2,
  MessageSquare,
  Mic,
  MicOff,
  Minimize2,
  MoreHorizontal,
  RotateCw,
  ThumbsDown,
  ThumbsUp,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { BrandMark } from '@/components/ui/brand-loader';
import { pickBrowserVoice } from '@/lib/voice-speech';
import {
  isSafeHttpUrl,
  isSafeProductImageSrc,
  ProductKnowledgeMeta,
} from '@/lib/product-knowledge';
import {
  AgentAction,
  AgentPersonality,
  AgentStatus,
  AgentWidget,
  ChatbotWidgetConfig,
  ChatBookingConfirmation,
  CustomPersonaConfig,
  InlineWidgetAttachment,
  ProductImageAttachment,
  PromptButtonItem,
  WidgetTheme,
} from '@/lib/types';

type ChatTab = 'home' | 'chat' | 'account';
type VoicePhase = 'connecting' | 'listening' | 'thinking' | 'speaking';

interface SpeechRecLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult:
    | ((ev: {
        results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }>;
      }) => void)
    | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  }
  return [24, 24, 27];
}

function normalizeExternalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '#';
  if (/^(https?:\/\/|mailto:|tel:|\/)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function normalizeBookingUrl(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return '';
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

function parseProductImageAttachments(
  raw: unknown
): ProductImageAttachment[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const parsed: ProductImageAttachment[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Record<string, unknown>;
    const name = typeof item.name === 'string' ? item.name.trim() : '';
    const imageUrl = typeof item.imageUrl === 'string' ? item.imageUrl.trim() : '';
    if (!name || !isSafeProductImageSrc(imageUrl)) continue;
    parsed.push({
      ...(typeof item.productId === 'string' && item.productId
        ? { productId: item.productId }
        : {}),
      name,
      ...(typeof item.sku === 'string' && item.sku ? { sku: item.sku } : {}),
      ...(typeof item.priceText === 'string' && item.priceText
        ? { priceText: item.priceText }
        : {}),
      ...(typeof item.inStock === 'boolean' ? { inStock: item.inStock } : {}),
      ...(typeof item.category === 'string' && item.category
        ? { category: item.category }
        : {}),
      imageUrl,
      ...(typeof item.description === 'string' && item.description
        ? { description: item.description }
        : {}),
    });
    if (parsed.length >= 4) break;
  }
  return parsed.length > 0 ? parsed : undefined;
}

function renderMessageTextWithLinks(
  text: string,
  linkColor: string,
  isUser: boolean,
  productImages?: ProductImageAttachment[]
): React.ReactNode {
  const attachedUrls = new Set(
    (productImages || [])
      .map((item) => item.imageUrl?.trim())
      .filter((u): u is string => Boolean(u && /^https?:\/\//i.test(u)))
  );

  let normalizedText = text
    .replace(
      /!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)/gi,
      (_m, alt: string, url: string) => {
        if (attachedUrls.has(url.trim())) {
          return alt && alt.trim() ? alt.trim() : '';
        }
        return alt && alt.trim() ? `${alt.trim()}: ${url}` : url;
      }
    )
    .replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/gi,
      (full, label: string, url: string) =>
        attachedUrls.has(url.trim()) ? label.trim() : full
    );

  for (const imgUrl of attachedUrls) {
    const escaped = imgUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    normalizedText = normalizedText.replace(
      new RegExp(`(?:Image(?:\\s+URL)?:\\s*)?${escaped}[.,!?;:]*`, 'gi'),
      ''
    );
  }
  normalizedText = normalizedText.replace(/[ \t]{2,}/g, ' ').trim() || text;

  const urlRe = /(https?:\/\/[^\s<>()]+)/gi;
  const parts = normalizedText.split(urlRe);
  if (parts.length <= 1) return normalizedText;
  return parts.map((part, idx) => {
    if (!/^https?:\/\//i.test(part)) {
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    }
    const clean = part.replace(/[.,!?;:]+$/, '');
    const trailing = part.slice(clean.length);
    return (
      <React.Fragment key={idx}>
        <a
          href={clean}
          target="_blank"
          rel="noopener noreferrer"
          style={isUser ? undefined : { color: linkColor }}
          className={`underline underline-offset-2 break-all hover:opacity-80 ${
            isUser ? 'text-current' : ''
          }`}
        >
          {clean}
        </a>
        {trailing}
      </React.Fragment>
    );
  });
}

function extractPathname(urlOrPath?: string): string {
  if (!urlOrPath) return '/';
  const trimmed = urlOrPath.trim();
  if (!trimmed) return '/';
  let path = trimmed;
  try {
    path = new URL(trimmed, 'https://placeholder.local').pathname;
  } catch {
    path = trimmed.split('?')[0].split('#')[0];
  }
  const withLeading = path.startsWith('/') ? path : `/${path}`;
  return withLeading.length > 1 && withLeading.endsWith('/')
    ? withLeading.slice(0, -1)
    : withLeading;
}

function matchesPagePath(pages: string[] | undefined, sourcePageUrl?: string): boolean {
  if (!pages || pages.length === 0) return true;
  if (
    !sourcePageUrl &&
    typeof window !== 'undefined' &&
    window.location.pathname.startsWith('/dashboard')
  ) {
    return true;
  }
  const currentPath = extractPathname(
    sourcePageUrl || (typeof window !== 'undefined' ? window.location.pathname : '/')
  );
  return pages.some((pattern) => {
    const clean = pattern.trim();
    if (!clean) return false;
    if (clean === '*') return true;
    const normalizedPattern = clean.startsWith('/') ? clean : `/${clean}`;
    if (normalizedPattern.endsWith('/*')) {
      const prefix = normalizedPattern.slice(0, -2) || '/';
      return currentPath === prefix || currentPath.startsWith(`${prefix}/`);
    }
    if (normalizedPattern.endsWith('*')) {
      const prefix = normalizedPattern.slice(0, -1);
      return currentPath.startsWith(prefix);
    }
    const exactTarget =
      normalizedPattern.length > 1 && normalizedPattern.endsWith('/')
        ? normalizedPattern.slice(0, -1)
        : normalizedPattern;
    return currentPath === exactTarget;
  });
}

function normalizePromptButtons(
  structured: PromptButtonItem[] | undefined,
  legacyStrings: string[] | undefined,
  prefix: string
): PromptButtonItem[] {
  if (Array.isArray(structured) && structured.length > 0) {
    return structured
      .filter((item) => item && typeof item.label === 'string' && item.label.trim().length > 0)
      .map((item, idx) => ({
        id: item.id || `${prefix}_${idx}`,
        label: item.label.trim(),
        actionType:
          item.actionType === 'link' || item.actionType === 'escalate'
            ? item.actionType
            : 'message',
        value:
          typeof item.value === 'string' && item.value.trim().length > 0
            ? item.value.trim()
            : item.label.trim(),
        pages: Array.isArray(item.pages)
          ? item.pages.filter((p) => typeof p === 'string' && p.trim().length > 0)
          : undefined,
      }));
  }
  if (Array.isArray(legacyStrings) && legacyStrings.length > 0) {
    return legacyStrings
      .filter((p) => typeof p === 'string' && p.trim().length > 0)
      .map((p, idx) => ({
        id: `${prefix}_${idx}`,
        label: p.trim(),
        actionType: 'message' as const,
        value: p.trim(),
      }));
  }
  return [];
}

interface ChatSupportNoticeSummary {
  triggered: boolean;
  sent: boolean;
  leadSaved: boolean;
  visitorName?: string;
  visitorEmail?: string;
  recipientsCount: number;
  error?: string;
  capturedLead?: {
    agentId: string;
    agentName: string;
    visitorName: string;
    visitorEmail: string;
    visitorPhone?: string;
    inquirySummary?: string;
    sourcePageUrl?: string;
  };
}

interface ChatTurn {
  id: string;
  speaker: 'user' | 'agent' | 'system';
  senderName?: string;
  content: string;
  userQuestion?: string;
  sources?: string[];
  followUps?: string[];
  feedback?: 'up' | 'down' | null;
  widget?: InlineWidgetAttachment;
  productImages?: ProductImageAttachment[];
  bookingUrl?: string;
  bookingConfirmation?: ChatBookingConfirmation | null;
  supportNotice?: {
    sent: boolean;
    visitorEmail?: string;
    error?: string;
  };
}

export interface ChatbotPanelAgent {
  id: string;
  name: string;
  businessName: string;
  welcomeMessage?: string;
  accentColor?: string;
  widgetTheme?: WidgetTheme;
  leadCaptureEnabled?: boolean;
  status?: AgentStatus;
  voiceId?: string;
  language?: string;
  widgetConfig?: ChatbotWidgetConfig;
}

export interface ChatbotFallbackContext {
  agentConfig: {
    name: string;
    businessName: string;
    personality: AgentPersonality | string;
    customInstructions: string;
    personaId?: string;
    customPersona?: CustomPersonaConfig;
    language: string;
    websiteUrl?: string;
    gptModel?: string;
    fallbackMessage?: string;
    promptId?: string;
    humanSupportEnabled?: boolean;
    escalationPolicy?: string;
    leadCaptureEnabled?: boolean;
    bookingEnabled?: boolean;
    bookingLink?: string;
    calendlyContext?: {
      sealedToken?: string;
      eventTypeUri?: string;
      eventTypeName?: string;
      eventTypeDuration?: number;
      schedulingUrl?: string;
    };
  };
  knowledgeItems: {
    sourceName: string;
    sourceType: string;
    sourceUrl?: string;
    content: string;
    productMeta?: ProductKnowledgeMeta;
  }[];
  actions?: AgentAction[];
  widgets?: AgentWidget[];
  preferLiveActions?: boolean;
  notificationEmails?: string[];
  workspaceMeta?: {
    workspaceId: string;
    workspaceOwnerId: string;
    agentName: string;
  };
}

function createWidgetSessionId(): string {
  return `wsess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function ChatbotPanel({
  agent,
  hostDomain,
  sourcePageUrl,
  expanded = false,
  onToggleExpand,
  onClose,
  fallbackInteractContext,
  onLeadCaptured,
  onFeedbackSubmitted,
  className = '',
}: {
  agent: ChatbotPanelAgent;
  hostDomain?: string;
  sourcePageUrl?: string;
  expanded?: boolean;
  onToggleExpand?: () => void;
  onClose?: () => void;
  fallbackInteractContext?: ChatbotFallbackContext;
  onLeadCaptured?: (lead: {
    agentId: string;
    agentName: string;
    visitorName: string;
    visitorEmail: string;
    visitorPhone?: string;
    inquirySummary?: string;
    sourcePageUrl?: string;
    sessionId?: string;
  }) => Promise<void> | void;
  onFeedbackSubmitted?: (payload: {
    sessionId: string;
    turnKey: string;
    vote: 'up' | 'down' | 'cleared';
    userQuestion: string;
    assistantReply: string;
    persistedToPublicFeedback: boolean;
  }) => Promise<void> | void;
  className?: string;
}) {
  const cfg = agent.widgetConfig;

  const primaryColor = cfg?.brandColor?.trim() || agent.accentColor || '#000000';
  const textColor = cfg?.brandTextColor?.trim() || '#FFFFFF';
  const resolvedLinkColor = cfg?.linkColor?.trim() || primaryColor;
  const isDark = Boolean(cfg?.enableDarkMode || agent.widgetTheme === 'dark');
  const fontSizePx =
    typeof cfg?.fontSize === 'number' && Number.isFinite(cfg.fontSize) && cfg.fontSize > 0
      ? Math.min(22, Math.max(12, cfg.fontSize))
      : 14;

  const welcomeMessage =
    agent.welcomeMessage?.trim() || 'Hey! 👋 Ask me anything.';
  const placeholderText = cfg?.placeholderText?.trim() || 'Ask me anything...';
  const externalLinkUrl = cfg?.externalLinkUrl?.trim() || '';
  const disclaimerText = cfg?.disclaimerText?.trim() || '';
  const botIconSrc = cfg?.botIconSrc?.trim() || '';
  const agentIconSrc = cfg?.agentIconSrc?.trim() || '';
  const personIconSrc = cfg?.personIconSrc?.trim() || '';

  const hideFeedbackButtons = Boolean(cfg?.hideFeedbackButtons);
  const hideSources = Boolean(cfg?.hideSources);
  const emailConversationToVisitor = Boolean(cfg?.emailConversationToVisitor);
  const showMessagesTabForAnonymous = Boolean(cfg?.showMessagesTabForAnonymous);
  const hideRefreshButton = Boolean(cfg?.hideRefreshButton);
  const hideExpandButton = Boolean(cfg?.hideExpandButton);
  const hideHomePage = Boolean(cfg?.hideHomePage);
  const rtl = Boolean(cfg?.rtl);
  const stayOnHomeIfNoThread = Boolean(cfg?.stayOnHomeIfNoThread);
  const requireTermsAcceptance = Boolean(cfg?.requireTermsAcceptance);

  const starterItems = normalizePromptButtons(
    cfg?.starterButtons,
    cfg?.quickPrompts,
    'starter'
  ).filter((item) => matchesPagePath(item.pages, sourcePageUrl));

  const customFollowupItems = normalizePromptButtons(
    cfg?.followupButtons,
    cfg?.customFollowUpPrompts,
    'followup'
  ).filter((item) => matchesPagePath(item.pages, sourcePageUrl));

  const smartFollowUpLimit = Math.max(
    1,
    Math.min(5, cfg?.smartFollowUpPromptsCount ?? 3)
  );
  const requestFollowUpCount = cfg?.disableSmartFollowUpPrompts
    ? 0
    : smartFollowUpLimit;

  const [activeTab, setActiveTab] = useState<ChatTab>(() =>
    !hideHomePage && stayOnHomeIfNoThread ? 'home' : 'chat'
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [disclaimerDismissed, setDisclaimerDismissed] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [attachedFiles, setAttachedFiles] = useState<string[]>([]);
  const [dictating, setDictating] = useState(false);
  const [sending, setSending] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState(() => createWidgetSessionId());
  
  const leadCfg = cfg?.leadCollection;
  const leadFormCfg = cfg?.leadForm;
  const resolvedBookingUrl =
    (leadCfg?.bookingEnabled ? normalizeBookingUrl(leadCfg?.bookingLink) : '') ||
    (fallbackInteractContext?.agentConfig.bookingEnabled
      ? normalizeBookingUrl(fallbackInteractContext.agentConfig.bookingLink)
      : '');

  const [leadSubmitted, setLeadSubmitted] = useState(false);
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadCustomValues, setLeadCustomValues] = useState<Record<string, string>>({});
  const [leadSubmitting, setLeadSubmitting] = useState(false);
  const [leadFormError, setLeadFormError] = useState<string | null>(null);

  const preChatMode = leadCfg?.preChatCollect || 'DO_NOT_COLLECT';

  const customFieldsList = Array.isArray(leadCfg?.customFields)
    ? leadCfg.customFields
    : [];

  // Check if any custom field represents Name
  const customNameField = customFieldsList.find((cf) =>
    /^(name|full\s*name|your\s*name|first\s*name|visitor\s*name)$/i.test(cf.label.trim())
  );

  // Check if any custom field represents Email
  const customEmailField = customFieldsList.find(
    (cf) => cf.type === 'email' || /^(email|email\s*address|e-mail)$/i.test(cf.label.trim())
  );

  // Check if any custom field represents Phone
  const customPhoneField = customFieldsList.find(
    (cf) => cf.type === 'phone' || /^(phone|phone\s*number|mobile|telephone|cell)$/i.test(cf.label.trim())
  );

  const showName = leadCfg?.nameField !== 'off' || Boolean(customNameField);
  const isNameRequired = Boolean(
    customNameField ? customNameField.required : leadCfg?.nameField === 'required'
  );
  const nameLabel = customNameField?.label || 'Name';

  const showEmail = leadCfg?.emailField !== 'off' || Boolean(customEmailField);
  const isEmailRequired = Boolean(
    customEmailField ? customEmailField.required : leadCfg?.emailField === 'required'
  );
  const emailLabel = customEmailField?.label || 'Email';

  const showPhone =
    leadCfg?.phoneField === 'required' ||
    leadCfg?.phoneField === 'optional' ||
    Boolean(customPhoneField);
  const isPhoneRequired = Boolean(
    customPhoneField ? customPhoneField.required : leadCfg?.phoneField === 'required'
  );
  const phoneLabel = customPhoneField?.label || 'Phone';

  // Remaining custom fields: exclude any that match name, email, or phone, and deduplicate by lowercase label
  const otherCustomFields = (() => {
    const seen = new Set<string>();
    return customFieldsList.filter((cf) => {
      const trimmed = cf.label.trim();
      const norm = trimmed.toLowerCase();
      if (/^(name|full\s*name|your\s*name|first\s*name|visitor\s*name)$/i.test(trimmed)) return false;
      if (cf.type === 'email' || /^(email|email\s*address|e-mail)$/i.test(trimmed)) return false;
      if (cf.type === 'phone' || /^(phone|phone\s*number|mobile|telephone|cell)$/i.test(trimmed)) return false;
      if (seen.has(norm)) return false;
      seen.add(norm);
      return true;
    });
  })();

  const hasAnyLeadField =
    showName || showEmail || showPhone || otherCustomFields.length > 0;
  const showPreChatFirst =
    hasAnyLeadField &&
    (preChatMode === 'MANDATORY' || preChatMode === 'OPTIONAL') &&
    !leadSubmitted;

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (leadSubmitting) return;

    if (showName && isNameRequired && !leadName.trim()) {
      setLeadFormError(`Please enter your ${nameLabel.toLowerCase()}.`);
      return;
    }
    if (
      showEmail &&
      isEmailRequired &&
      (!leadEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(leadEmail))
    ) {
      setLeadFormError(`Please enter a valid ${emailLabel.toLowerCase()}.`);
      return;
    }
    if (showPhone && isPhoneRequired && !leadPhone.trim()) {
      setLeadFormError(`Please enter your ${phoneLabel.toLowerCase()}.`);
      return;
    }

    for (const cf of otherCustomFields) {
      if (cf.required && !leadCustomValues[cf.id]?.trim()) {
        setLeadFormError(`Please fill out required field: ${cf.label}`);
        return;
      }
    }

    setLeadFormError(null);
    setLeadSubmitting(true);

    const mergedCustomValues: Record<string, string> = { ...leadCustomValues };
    if (customNameField && leadName.trim()) {
      mergedCustomValues[customNameField.id] = leadName.trim();
    }
    if (customEmailField && leadEmail.trim()) {
      mergedCustomValues[customEmailField.id] = leadEmail.trim();
    }
    if (customPhoneField && leadPhone.trim()) {
      mergedCustomValues[customPhoneField.id] = leadPhone.trim();
    }

    const summaryParts = [
      showName && leadName ? `${nameLabel}: ${leadName}` : '',
      showEmail && leadEmail ? `${emailLabel}: ${leadEmail}` : '',
      showPhone && leadPhone ? `${phoneLabel}: ${leadPhone}` : '',
      ...otherCustomFields.map((cf) => {
        const val = leadCustomValues[cf.id]?.trim();
        return val ? `${cf.label}: ${val}` : '';
      }),
    ]
      .filter(Boolean)
      .join(' | ');

    try {
      const res = await fetch(`/api/widget/${encodeURIComponent(agent.id)}/lead`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitorName: leadName.trim() || 'Anonymous Visitor',
          visitorEmail: leadEmail.trim() || 'anonymous@visitor.local',
          visitorPhone: leadPhone.trim() || undefined,
          inquirySummary: summaryParts || 'Contact details submitted via chat lead form.',
          sourcePageUrl: sourcePageUrl || (typeof window !== 'undefined' ? window.location.href : ''),
          host: hostDomain || (typeof window !== 'undefined' ? window.location.hostname : ''),
          sessionId,
          customFields: mergedCustomValues,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Unable to submit contact information.');
      }

      const capturedLead = {
        agentId: agent.id,
        agentName: agent.name,
        visitorName: leadName.trim() || 'Anonymous Visitor',
        visitorEmail: leadEmail.trim() || 'anonymous@visitor.local',
        visitorPhone: leadPhone.trim() || undefined,
        inquirySummary: summaryParts,
        sourcePageUrl: sourcePageUrl || (typeof window !== 'undefined' ? window.location.href : ''),
        sessionId,
      };

      if (onLeadCaptured) {
        await Promise.resolve(onLeadCaptured(capturedLead)).catch(() => {});
      }

      setLeadSubmitted(true);
      turnCounterRef.current += 1;
      const successMsg = leadFormCfg?.submittedMessage || '✓ Thank you! Your information has been saved.';

      setMessages((prev) => [
        ...prev,
        {
          id: `lead_sub_${turnCounterRef.current}`,
          speaker: 'system',
          content: successMsg,
          ...(resolvedBookingUrl ? { bookingUrl: resolvedBookingUrl } : {}),
        },
      ]);

      if (
        Boolean(leadCfg?.autoEscalate) &&
        cfg?.humanSupportEnabled !== false &&
        !isEscalatedRef.current
      ) {
        void triggerAutoEscalation(
          `Lead captured (${capturedLead.visitorName})`,
          { includeConfirmation: true }
        );
      }
    } catch (err) {
      setLeadFormError(err instanceof Error ? err.message : 'Unable to submit contact details.');
    } finally {
      setLeadSubmitting(false);
    }
  };

  const [messages, setMessages] = useState<ChatTurn[]>(() => [
    {
      id: 'welcome',
      speaker: 'agent',
      content: welcomeMessage,
    },
  ]);

  const [voiceModeActive, setVoiceModeActive] = useState(false);
  const [voicePhase, setVoicePhase] = useState<VoicePhase>('connecting');
  const [micMuted, setMicMuted] = useState(false);
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [orbScale, setOrbScale] = useState(1);
  const [dictationBars, setDictationBars] = useState<number[]>(() =>
    Array.from({ length: 64 }, () => 2)
  );
  const [pendingEscalateChip, setPendingEscalateChip] = useState<PromptButtonItem | null>(null);
  const [escalating, setEscalating] = useState(false);
  const [isEscalated, setIsEscalated] = useState(false);
  const [emailPromptMsgId, setEmailPromptMsgId] = useState<string | null>(null);
  const [transcriptEmailInput, setTranscriptEmailInput] = useState('');
  const [sendingTranscriptEmail, setSendingTranscriptEmail] = useState(false);
  const [transcriptEmailSentCount, setTranscriptEmailSentCount] = useState(0);
  const [transcriptEmailStatus, setTranscriptEmailStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // In-chat Calendly booking drawer state
  const [inlineEmbedDrawer, setInlineEmbedDrawer] = useState<{
    open: boolean;
    url: string;
    slotLabel?: string;
  }>({ open: false, url: '' });
  const [previewProductImage, setPreviewProductImage] =
    useState<ProductImageAttachment | null>(null);

  useEffect(() => {
    const handleCalendlyPostMessage = (event: MessageEvent) => {
      if (!event.origin || !event.origin.includes('calendly.com')) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.event === 'calendly.event_scheduled') {
        setInlineEmbedDrawer({ open: false, url: '' });
        const confId = `turn_conf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        setMessages((prev) => [
          ...prev,
          {
            id: confId,
            speaker: 'system',
            content: '✓ Appointment successfully scheduled via Calendly!',
          },
        ]);
      }
    };
    window.addEventListener('message', handleCalendlyPostMessage);
    return () => window.removeEventListener('message', handleCalendlyPostMessage);
  }, []);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const voiceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dictationWaveContainerRef = useRef<HTMLDivElement | null>(null);
  const turnCounterRef = useRef(0);
  const knownServerMsgIdsRef = useRef<Set<string>>(new Set());

  const voiceActiveRef = useRef(false);
  const voicePhaseRef = useRef<VoicePhase>('connecting');
  const micMutedRef = useRef(false);
  const speakerMutedRef = useRef(false);
  const recognitionRef = useRef<SpeechRecLike | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dictationActiveRef = useRef(false);
  const dictationCancelledRef = useRef(false);
  const dictationBaseInputRef = useRef('');
  const dictationTranscriptRef = useRef('');
  const dictationRecognitionRef = useRef<SpeechRecLike | null>(null);
  const dictationStreamRef = useRef<MediaStream | null>(null);
  const dictationAudioCtxRef = useRef<AudioContext | null>(null);
  const dictationAnalyserRef = useRef<AnalyserNode | null>(null);
  const dictationBarCountRef = useRef(64);
  const messagesRef = useRef<ChatTurn[]>(messages);
  const isEscalatedRef = useRef(isEscalated);
  const streamAbortRef = useRef<AbortController | null>(null);
  const revealIntervalRef = useRef<number | null>(null);

  const resolvedTab: ChatTab = hideHomePage && activeTab === 'home' ? 'chat' : activeTab;

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    isEscalatedRef.current = isEscalated;
  }, [isEscalated]);

  const triggerAutoEscalation = async (
    triggerLabel: string,
    options?: { includeConfirmation?: boolean }
  ) => {
    if (isEscalatedRef.current) return;
    const escalatedBannerText =
      cfg?.chatMessage?.conversationEscalated?.trim() ||
      '👨‍💼 Conversation changed to human mode';
    const confirmationText =
      cfg?.humanSupport?.humanSupportConfirmationMessage?.trim() ||
      'We have escalated the conversation to human support. Please share any additional details you want to include in the support request.';

    try {
      const res = await fetch(
        `/api/widget/${encodeURIComponent(agent.id)}/escalate`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'escalate',
            sessionId,
            host:
              hostDomain ||
              (typeof window !== 'undefined' ? window.location.hostname : ''),
            pageUrl:
              sourcePageUrl ||
              (typeof window !== 'undefined' ? window.location.href : ''),
            triggerLabel,
            escalatedBannerText,
            confirmationMessage: options?.includeConfirmation ? confirmationText : undefined,
            conversationHistory: messagesRef.current.map((m) => ({
              speaker: m.speaker,
              content: m.content,
            })),
            workspaceMeta: fallbackInteractContext?.workspaceMeta,
          }),
        }
      );

      const data = await res.json().catch(() => ({}));
      if (!res.ok) return;

      if (Array.isArray(data.messages)) {
        data.messages.forEach((m: { id?: string }) => {
          if (m?.id) knownServerMsgIdsRef.current.add(m.id);
        });
      }

      isEscalatedRef.current = true;
      setIsEscalated(true);
      turnCounterRef.current += 1;
      const systemTurnId = `s_auto_${turnCounterRef.current}`;
      const extraTurns: ChatTurn[] = [
        { id: systemTurnId, speaker: 'system', content: escalatedBannerText },
      ];
      if (options?.includeConfirmation) {
        turnCounterRef.current += 1;
        extraTurns.push({
          id: `a_auto_${turnCounterRef.current}`,
          speaker: 'agent',
          content: confirmationText,
          feedback: null,
        });
      }
      setMessages((prev) => [...prev, ...extraTurns]);
    } catch {
      // Non-fatal: keep conversation usable if auto-escalation request fails
    }
  };

  useEffect(() => {
    voicePhaseRef.current = voicePhase;
  }, [voicePhase]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending, resolvedTab]);

  useEffect(() => {
    if (!isEscalated) return;
    let active = true;

    const pollEscalation = async () => {
      try {
        const res = await fetch(
          `/api/widget/${encodeURIComponent(agent.id)}/escalate?sessionId=${encodeURIComponent(sessionId)}`,
          { cache: 'no-store' }
        );
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          found?: boolean;
          status?: string;
          messages?: Array<{
            id: string;
            sender: 'visitor' | 'agent' | 'system';
            senderName?: string;
            text: string;
          }>;
        };
        if (!active || !data.found) return;

        const serverMessages = Array.isArray(data.messages) ? data.messages : [];
        const newIncoming: ChatTurn[] = [];
        for (const msg of serverMessages) {
          if (!msg?.id || knownServerMsgIdsRef.current.has(msg.id)) continue;
          knownServerMsgIdsRef.current.add(msg.id);
          if (msg.sender === 'agent' || msg.sender === 'system') {
            newIncoming.push({
              id: `srv_${msg.id}`,
              speaker: msg.sender === 'system' ? 'system' : 'agent',
              senderName: msg.sender === 'agent' ? msg.senderName || 'Support' : undefined,
              content: msg.text,
              feedback: null,
            });
          }
        }
        if (newIncoming.length > 0) {
          setMessages((prev) => [...prev, ...newIncoming]);
        }
        if (data.status === 'ai_resumed' || data.status === 'closed') {
          setIsEscalated(false);
        }
      } catch {
        // Ignore transient polling failures
      }
    };

    const timer = window.setInterval(pollEscalation, 3000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [isEscalated, agent.id, sessionId]);

  const stopVoiceResources = () => {
    voiceActiveRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
  };

  const stopDictationResources = (abortRecognition = false) => {
    dictationActiveRef.current = false;
    if (dictationRecognitionRef.current) {
      try {
        dictationRecognitionRef.current.onresult = null;
        dictationRecognitionRef.current.onerror = null;
        dictationRecognitionRef.current.onend = null;
        if (abortRecognition && typeof dictationRecognitionRef.current.abort === 'function') {
          dictationRecognitionRef.current.abort();
        } else {
          dictationRecognitionRef.current.stop();
        }
      } catch {}
      dictationRecognitionRef.current = null;
    }
    if (dictationStreamRef.current) {
      dictationStreamRef.current.getTracks().forEach((t) => t.stop());
      dictationStreamRef.current = null;
    }
    if (dictationAudioCtxRef.current) {
      dictationAudioCtxRef.current.close().catch(() => {});
      dictationAudioCtxRef.current = null;
    }
    dictationAnalyserRef.current = null;
  };

  const stopActiveStream = () => {
    if (streamAbortRef.current) {
      streamAbortRef.current.abort();
      streamAbortRef.current = null;
    }
    if (revealIntervalRef.current !== null) {
      window.clearInterval(revealIntervalRef.current);
      revealIntervalRef.current = null;
    }
    setStreamingMessageId(null);
  };

  const handleStopGeneration = () => {
    stopActiveStream();
    setSending(false);
  };

  useEffect(() => {
    return () => {
      stopActiveStream();
      stopVoiceResources();
      stopDictationResources(true);
    };
  }, []);

  useEffect(() => {
    if (!dictating) return;

    const updateBarCount = () => {
      const el = dictationWaveContainerRef.current;
      if (!el) return;
      const width = el.clientWidth;
      if (width > 0) {
        const count = Math.max(20, Math.min(84, Math.floor((width + 2) / 4)));
        if (count !== dictationBarCountRef.current) {
          dictationBarCountRef.current = count;
          setDictationBars((prev) => {
            if (prev.length === count) return prev;
            if (prev.length > count) return prev.slice(prev.length - count);
            return [...Array.from({ length: count - prev.length }, () => 2), ...prev];
          });
        }
      }
    };

    updateBarCount();
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && dictationWaveContainerRef.current) {
      resizeObserver = new ResizeObserver(updateBarCount);
      resizeObserver.observe(dictationWaveContainerRef.current);
    }

    let rafId = 0;
    let lastSampleAt = 0;
    const sampleBuffer = new Uint8Array(256);

    const tickWaveform = (now: number) => {
      if (!dictationActiveRef.current) return;
      if (now - lastSampleAt >= 48) {
        lastSampleAt = now;
        let nextHeight = 2;
        const analyser = dictationAnalyserRef.current;
        if (analyser) {
          analyser.getByteTimeDomainData(sampleBuffer);
          let sumSq = 0;
          for (let i = 0; i < sampleBuffer.length; i++) {
            const delta = (sampleBuffer[i] - 128) / 128;
            sumSq += delta * delta;
          }
          const rms = Math.sqrt(sumSq / sampleBuffer.length);
          const gated = Math.max(0, rms - 0.012);
          const normalized = Math.min(1, gated / 0.22);
          nextHeight =
            normalized > 0.01
              ? Number((2 + Math.pow(normalized, 0.85) * 18).toFixed(5))
              : 2;
        }
        const count = dictationBarCountRef.current;
        setDictationBars((prev) => {
          const trimmed =
            prev.length >= count
              ? prev.slice(prev.length - count + 1)
              : [
                  ...Array.from({ length: count - 1 - prev.length }, () => 2),
                  ...prev,
                ];
          return [...trimmed, nextHeight];
        });
      }
      rafId = window.requestAnimationFrame(tickWaveform);
    };

    rafId = window.requestAnimationFrame(tickWaveform);
    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
    };
  }, [dictating]);

  useEffect(() => {
    if (!voiceModeActive) return;
    let rafId = 0;
    const freqBuffer = new Uint8Array(64);
    const [baseR, baseG, baseB] = parseHexRgb(primaryColor);
    const isNearBlack = baseR + baseG + baseB < 90;

    const renderFrame = (ts: number) => {
      const canvas = voiceCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          const cx = w / 2;
          const cy = h / 2;
          const t = ts * 0.001;
          const phase = voicePhaseRef.current;

          let energy = 0;
          if (analyserRef.current && phase === 'listening' && !micMutedRef.current) {
            analyserRef.current.getByteFrequencyData(freqBuffer);
            let sum = 0;
            for (let i = 0; i < 24; i += 1) sum += freqBuffer[i];
            energy = Math.min(1, sum / (24 * 140));
          } else if (phase === 'speaking') {
            energy = 0.35 + 0.25 * Math.sin(t * 7.2) * Math.cos(t * 4.1);
          } else if (phase === 'thinking') {
            energy = 0.22 + 0.1 * Math.sin(t * 5.0);
          } else {
            energy = 0.1 + 0.06 * Math.sin(t * 2.4);
          }

          ctx.clearRect(0, 0, w, h);

          // Ambient soft halo
          const haloRadius = 92 + energy * 24;
          const haloGrad = ctx.createRadialGradient(cx, cy, 30, cx, cy, haloRadius);
          if (isNearBlack) {
            haloGrad.addColorStop(0, 'rgba(59, 130, 246, 0.28)');
            haloGrad.addColorStop(0.55, 'rgba(99, 102, 241, 0.12)');
            haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          } else {
            haloGrad.addColorStop(0, `rgba(${baseR}, ${baseG}, ${baseB}, 0.35)`);
            haloGrad.addColorStop(0.6, `rgba(${baseR}, ${baseG}, ${baseB}, 0.12)`);
            haloGrad.addColorStop(1, `rgba(${baseR}, ${baseG}, ${baseB}, 0)`);
          }
          ctx.fillStyle = haloGrad;
          ctx.beginPath();
          ctx.arc(cx, cy, haloRadius, 0, Math.PI * 2);
          ctx.fill();

          // Organic morphing main orb
          const baseRadius = 68 + energy * 10;
          const steps = 72;
          ctx.beginPath();
          for (let i = 0; i <= steps; i += 1) {
            const angle = (i / steps) * Math.PI * 2;
            const wave1 = Math.sin(angle * 3 + t * (phase === 'speaking' ? 5.2 : 2.2)) * (2.5 + energy * 6.5);
            const wave2 = Math.cos(angle * 5 - t * 3.1) * (1.5 + energy * 4);
            const r = baseRadius + wave1 + wave2;
            const x = cx + Math.cos(angle) * r;
            const y = cy + Math.sin(angle) * r;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();

          const orbGrad = ctx.createRadialGradient(
            cx - 22 + Math.sin(t * 1.3) * 8,
            cy - 24 + Math.cos(t * 1.1) * 8,
            10,
            cx,
            cy,
            baseRadius + 16
          );
          if (isNearBlack) {
            orbGrad.addColorStop(0, '#60a5fa');
            orbGrad.addColorStop(0.35, '#27272a');
            orbGrad.addColorStop(0.75, '#09090b');
            orbGrad.addColorStop(1, '#000000');
          } else {
            orbGrad.addColorStop(
              0,
              `rgb(${Math.min(255, baseR + 110)}, ${Math.min(255, baseG + 110)}, ${Math.min(255, baseB + 110)})`
            );
            orbGrad.addColorStop(0.55, primaryColor);
            orbGrad.addColorStop(
              1,
              `rgb(${Math.max(0, baseR - 45)}, ${Math.max(0, baseG - 45)}, ${Math.max(0, baseB - 45)})`
            );
          }
          ctx.fillStyle = orbGrad;
          ctx.fill();

          // Subtle inner wave ring
          ctx.strokeStyle = isNearBlack
            ? 'rgba(147, 197, 253, 0.35)'
            : 'rgba(255, 255, 255, 0.32)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          for (let i = 0; i <= steps; i += 1) {
            const angle = (i / steps) * Math.PI * 2;
            const wave = Math.sin(angle * 4 - t * 3.8) * (2 + energy * 4.5);
            const r = baseRadius * 0.66 + wave;
            const x = cx + Math.cos(angle) * r;
            const y = cy + Math.sin(angle) * r;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.stroke();
        }
      }
      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [voiceModeActive, primaryColor]);

  const endVoiceMode = () => {
    stopVoiceResources();
    setVoiceModeActive(false);
    setVoicePhase('connecting');
    setVoiceTranscript('');
    setVoiceNotice(null);
    setOrbScale(1);
  };

  const handleResetChat = () => {
    stopActiveStream();
    endVoiceMode();
    setSending(false);
    setMessages([{ id: 'welcome', speaker: 'agent', content: welcomeMessage }]);
    setInputValue('');
    setAttachedFiles([]);
    setNotice(null);
    setTermsAccepted(false);
    setDisclaimerDismissed(false);
    setMenuOpen(false);
    setPendingEscalateChip(null);
    setEscalating(false);
    setIsEscalated(false);
    setEmailPromptMsgId(null);
    setTranscriptEmailInput('');
    setSendingTranscriptEmail(false);
    setTranscriptEmailSentCount(0);
    setTranscriptEmailStatus(null);
    setLeadSubmitted(false);
    setLeadFormError(null);
    knownServerMsgIdsRef.current = new Set();
    setSessionId(createWidgetSessionId());
    setActiveTab(!hideHomePage && stayOnHomeIfNoThread ? 'home' : 'chat');
  };

  const handleFeedback = async (msgId: string, vote: 'up' | 'down') => {
    const idx = messages.findIndex((m) => m.id === msgId);
    if (idx === -1) return;
    const targetMsg = messages[idx];
    const nextFeedback: 'up' | 'down' | null =
      targetMsg.feedback === vote ? null : vote;
    const voteToPersist: 'up' | 'down' | 'cleared' = nextFeedback ?? 'cleared';

    let precedingQuestion = targetMsg.userQuestion?.trim() || '';
    if (!precedingQuestion) {
      for (let i = idx - 1; i >= 0; i -= 1) {
        if (messages[i]?.speaker === 'user' && messages[i]?.content.trim()) {
          precedingQuestion = messages[i].content.trim();
          break;
        }
      }
    }
    const resolvedQuestion = (
      precedingQuestion ||
      welcomeMessage ||
      'Visitor question'
    ).slice(0, 2000);
    const resolvedReply = (targetMsg.content || '').trim().slice(0, 4000);

    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, feedback: nextFeedback } : m))
    );

    if (!resolvedReply) return;

    const currentHost =
      hostDomain ||
      (typeof window !== 'undefined' ? window.location.hostname : '');
    let persisted = false;
    try {
      const res = await fetch(
        `/api/widget/${encodeURIComponent(agent.id)}/feedback`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId,
            turnKey: msgId,
            vote: voteToPersist,
            userQuestion: resolvedQuestion,
            assistantReply: resolvedReply,
            host: currentHost,
          }),
        }
      );
      const data = await res.json().catch(() => ({}));
      persisted = Boolean(res.ok && data?.saved);
    } catch {
      persisted = false;
    }

    if (onFeedbackSubmitted) {
      await Promise.resolve(
        onFeedbackSubmitted({
          sessionId,
          turnKey: msgId,
          vote: voteToPersist,
          userQuestion: resolvedQuestion,
          assistantReply: resolvedReply,
          persistedToPublicFeedback: persisted,
        })
      ).catch(() => {});
    }
  };

  const handleOpenEmailTranscriptPrompt = (msgId: string) => {
    setEmailPromptMsgId((prev) => (prev === msgId ? null : msgId));
    setTranscriptEmailStatus(null);
  };

  const handleSendTranscriptEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sendingTranscriptEmail) return;
    if (transcriptEmailSentCount >= 3) {
      setTranscriptEmailStatus({
        type: 'error',
        text: 'Limit reached: you can email a conversation up to 3 times.',
      });
      return;
    }

    const email = transcriptEmailInput.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setTranscriptEmailStatus({
        type: 'error',
        text: 'Please enter a valid email address.',
      });
      return;
    }

    setSendingTranscriptEmail(true);
    setTranscriptEmailStatus(null);
    try {
      const res = await fetch(
        `/api/widget/${encodeURIComponent(agent.id)}/email-transcript`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId,
            visitorEmail: email,
            host:
              hostDomain ||
              (typeof window !== 'undefined' ? window.location.hostname : ''),
            messages: messages.map((m) => ({
              speaker: m.speaker === 'agent' ? 'assistant' : m.speaker,
              content: m.content,
            })),
          }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Unable to send transcript.');
      }

      const nextCount = transcriptEmailSentCount + 1;
      setTranscriptEmailSentCount(nextCount);
      setTranscriptEmailInput('');
      const remaining =
        typeof data.remainingSends === 'number'
          ? data.remainingSends
          : Math.max(0, 3 - nextCount);
      setTranscriptEmailStatus({
        type: 'success',
        text: `Transcript sent to ${email}${remaining > 0 ? ` (${remaining} left)` : ' (limit reached)'}.`,
      });
    } catch (err) {
      setTranscriptEmailStatus({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to send conversation transcript.',
      });
    } finally {
      setSendingTranscriptEmail(false);
    }
  };

  const submitMessageText = async (rawText: string) => {
    const attachmentSuffix =
      attachedFiles.length > 0 ? `\n[Attachments: ${attachedFiles.join(', ')}]` : '';
    const cleanText = `${rawText.trim()}${attachmentSuffix}`.trim();
    if (!cleanText || sending) return;
    if (requireTermsAcceptance && !termsAccepted) return;
    if (preChatMode === 'MANDATORY' && hasAnyLeadField && !leadSubmitted) return;
    if (preChatMode === 'OPTIONAL' && !leadSubmitted) {
      setLeadSubmitted(true);
    }

    stopActiveStream();
    setNotice(null);
    turnCounterRef.current += 1;
    const userTurn: ChatTurn = {
      id: `u_${turnCounterRef.current}`,
      speaker: 'user',
      content: cleanText,
    };

    const nextHistory = [...messages, userTurn];
    setMessages(nextHistory);
    setInputValue('');
    setAttachedFiles([]);
    setSending(true);
    setStreamingMessageId(null);

    const abortController = new AbortController();
    streamAbortRef.current = abortController;

    const currentHost =
      hostDomain ||
      (typeof window !== 'undefined' ? window.location.hostname : '');
    const currentPageUrl =
      sourcePageUrl ||
      (typeof window !== 'undefined' ? window.location.href : '');

    try {
      if (isEscalated) {
        const escRes = await fetch(
          `/api/widget/${encodeURIComponent(agent.id)}/escalate`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: abortController.signal,
            body: JSON.stringify({
              action: 'visitor_message',
              sessionId,
              host: currentHost,
              pageUrl: currentPageUrl,
              message: cleanText,
            }),
          }
        );
        const escData = await escRes.json();
        if (!escRes.ok) {
          throw new Error(escData.error || 'Unable to send message to human support.');
        }
        if (Array.isArray(escData.messages)) {
          escData.messages.forEach((m: { id?: string }) => {
            if (m?.id) knownServerMsgIdsRef.current.add(m.id);
          });
        }
        return;
      }

      const useFallbackEndpoint =
        Boolean(fallbackInteractContext) &&
        (agent.status !== 'Active' || Boolean(fallbackInteractContext?.preferLiveActions));

      const visitorTimezone =
        typeof Intl !== 'undefined'
          ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
          : 'UTC';

      const res =
        useFallbackEndpoint && fallbackInteractContext
          ? await fetch('/api/voice/interact', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: abortController.signal,
              body: JSON.stringify({
                agentId: agent.id,
                sessionId,
                host: currentHost,
                pageUrl: currentPageUrl,
                timezone: visitorTimezone,
                userMessage: cleanText,
                conversationHistory: nextHistory.map((m) => ({
                  speaker: m.speaker,
                  content: m.content,
                })),
                agentConfig: fallbackInteractContext.agentConfig,
                knowledgeItems: fallbackInteractContext.knowledgeItems,
                actions: fallbackInteractContext.actions,
                widgets: fallbackInteractContext.widgets,
                followUpCount: requestFollowUpCount,
                fallbackRecipientEmails: fallbackInteractContext.notificationEmails,
                workspaceMeta: fallbackInteractContext.workspaceMeta,
                stream: true,
              }),
            })
          : await fetch(`/api/widget/${encodeURIComponent(agent.id)}/chat`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: abortController.signal,
              body: JSON.stringify({
                sessionId,
                host: currentHost,
                pageUrl: currentPageUrl,
                timezone: visitorTimezone,
                userMessage: cleanText,
                conversationHistory: nextHistory.map((m) => ({
                  speaker: m.speaker,
                  content: m.content,
                })),
                stream: true,
              }),
            });

      const contentType = res.headers.get('content-type') || '';

      if (!res.ok && !contentType.includes('text/event-stream')) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Unable to get a response right now.');
      }

      turnCounterRef.current += 1;
      const agentMsgId = `a_${turnCounterRef.current}`;

      let bufferedText = '';
      let revealedLen = 0;
      let bubbleCreated = false;
      let streamCompleted = false;
      let streamError: string | null = null;
      let finalPayload: {
        responseText?: string;
        sourcesUsed?: string[];
        followUpQuestions?: unknown[];
        shouldEscalate?: boolean;
        widgetAttachment?: unknown;
        productImages?: unknown;
        bookingUrl?: string;
        bookingConfirmation?: ChatBookingConfirmation | null;
        supportNotice?: ChatSupportNoticeSummary;
      } | null = null;

      await new Promise<void>((resolve, reject) => {
        const finalizeDisplay = () => {
          if (revealIntervalRef.current !== null) {
            window.clearInterval(revealIntervalRef.current);
            revealIntervalRef.current = null;
          }

          if (streamError) {
            if (bubbleCreated && revealedLen === 0) {
              setMessages((prev) => prev.filter((m) => m.id !== agentMsgId));
            }
            setStreamingMessageId(null);
            reject(new Error(streamError));
            return;
          }

          const payload = finalPayload || {};
          const fullText =
            (typeof payload.responseText === 'string' && payload.responseText.trim()) ||
            bufferedText.trim() ||
            "I'm sorry, I don't have enough information in my knowledge base to answer that question.";

          const nextFollowUps = Array.isArray(payload.followUpQuestions)
            ? payload.followUpQuestions.filter(
                (q): q is string => typeof q === 'string' && q.trim().length > 0
              )
            : undefined;

          const rawWidget = payload.widgetAttachment as
            | { code?: unknown }
            | undefined;
          const widgetAttachment: InlineWidgetAttachment | undefined =
            rawWidget &&
            typeof rawWidget === 'object' &&
            typeof rawWidget.code === 'string'
              ? (rawWidget as InlineWidgetAttachment)
              : undefined;

          const sn = payload.supportNotice;
          const supportSummary =
            sn && sn.triggered
              ? {
                  sent: Boolean(sn.sent),
                  visitorEmail: sn.visitorEmail,
                  error: sn.error,
                }
              : undefined;

          if (sn?.triggered) {
            if (!sn.leadSaved && sn.capturedLead && onLeadCaptured) {
              void Promise.resolve(onLeadCaptured(sn.capturedLead)).catch(() => {});
            }
            if (!sn.sent && sn.error) {
              setNotice(sn.error);
            }
          }

          const payloadBookingUrl =
            typeof payload.bookingUrl === 'string'
              ? normalizeBookingUrl(payload.bookingUrl)
              : '';
          const payloadBookingConf =
            payload.bookingConfirmation &&
            typeof payload.bookingConfirmation === 'object'
              ? payload.bookingConfirmation
              : null;

          if (payloadBookingConf && onLeadCaptured && payloadBookingConf.visitorEmail) {
            void Promise.resolve(
              onLeadCaptured({
                agentId: agent.id,
                agentName: agent.name,
                visitorName: payloadBookingConf.visitorName || 'Calendly Invitee',
                visitorEmail: payloadBookingConf.visitorEmail,
                inquirySummary: `Booked ${payloadBookingConf.eventTypeName} for ${payloadBookingConf.friendlyTime}`,
                sourcePageUrl: currentPageUrl,
                sessionId,
              })
            ).catch(() => {});
          }

          const turnBookingUrl = payloadBookingConf
            ? ''
            : payloadBookingUrl ||
              (resolvedBookingUrl &&
              (fullText.includes(resolvedBookingUrl) ||
                /\b(book|booking|schedule|appointment|calendly|acuity|meeting|consultation|demo)\b/i.test(
                  cleanText
                ))
                ? resolvedBookingUrl
                : '');

          const payloadProductImages = parseProductImageAttachments(
            payload.productImages
          );

          setMessages((prev) => {
            const exists = prev.some((m) => m.id === agentMsgId);
            const nextTurn: ChatTurn = {
              id: agentMsgId,
              speaker: 'agent',
              content: fullText,
              userQuestion: cleanText,
              sources: Array.isArray(payload.sourcesUsed)
                ? payload.sourcesUsed
                : undefined,
              followUps: nextFollowUps,
              feedback: null,
              widget: widgetAttachment,
              ...(payloadProductImages ? { productImages: payloadProductImages } : {}),
              ...(turnBookingUrl ? { bookingUrl: turnBookingUrl } : {}),
              ...(payloadBookingConf ? { bookingConfirmation: payloadBookingConf } : {}),
              supportNotice: supportSummary,
            };
            return exists
              ? prev.map((m) => (m.id === agentMsgId ? nextTurn : m))
              : [...prev, nextTurn];
          });

          setStreamingMessageId(null);
          resolve();
        };

        const tickReveal = () => {
          if (abortController.signal.aborted) {
            if (revealIntervalRef.current !== null) {
              window.clearInterval(revealIntervalRef.current);
              revealIntervalRef.current = null;
            }
            resolve();
            return;
          }

          const targetText =
            streamCompleted && finalPayload?.responseText
              ? finalPayload.responseText
              : bufferedText;

          if (revealedLen < targetText.length) {
            const remaining = targetText.length - revealedLen;
            const step =
              remaining > 140
                ? Math.max(4, Math.ceil(remaining / 12))
                : remaining > 40
                  ? Math.max(2, Math.ceil(remaining / 8))
                  : remaining > 12
                    ? 2
                    : 1;
            const nextLen = Math.min(targetText.length, revealedLen + step);
            revealedLen = nextLen;
            const visibleSlice = targetText.slice(0, nextLen);

            if (!bubbleCreated) {
              bubbleCreated = true;
              setStreamingMessageId(agentMsgId);
              setMessages((prev) => [
                ...prev,
                {
                  id: agentMsgId,
                  speaker: 'agent',
                  content: visibleSlice,
                  feedback: null,
                },
              ]);
            } else {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === agentMsgId ? { ...m, content: visibleSlice } : m
                )
              );
            }
          } else if (streamCompleted || streamError) {
            finalizeDisplay();
          }
        };

        revealIntervalRef.current = window.setInterval(tickReveal, 20);

        const consumeResponse = async () => {
          if (contentType.includes('text/event-stream') && res.body) {
            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            let sseBuffer = '';

            while (true) {
              const { value, done } = await reader.read();
              if (done) break;
              sseBuffer += decoder.decode(value, { stream: true });

              const events = sseBuffer.split('\n\n');
              sseBuffer = events.pop() || '';

              for (const rawEvent of events) {
                if (!rawEvent.trim()) continue;
                let eventName = 'message';
                const dataLines: string[] = [];

                for (const line of rawEvent.split('\n')) {
                  if (line.startsWith('event:')) {
                    eventName = line.slice(6).trim();
                  } else if (line.startsWith('data:')) {
                    dataLines.push(line.slice(5).trim());
                  }
                }

                const rawData = dataLines.join('\n');
                if (!rawData) continue;

                try {
                  const parsed = JSON.parse(rawData) as Record<string, unknown>;
                  if (eventName === 'delta' && typeof parsed.text === 'string') {
                    bufferedText += parsed.text;
                  } else if (eventName === 'done') {
                    finalPayload = parsed as typeof finalPayload;
                    if (
                      typeof finalPayload?.responseText === 'string' &&
                      finalPayload.responseText.length > bufferedText.length
                    ) {
                      bufferedText = finalPayload.responseText;
                    }
                    streamCompleted = true;
                  } else if (eventName === 'error') {
                    streamError =
                      typeof parsed.error === 'string'
                        ? parsed.error
                        : 'Unable to get a response right now.';
                  }
                } catch {
                  // Skip malformed SSE event chunk
                }
              }
            }

            if (!streamCompleted && !streamError) {
              streamCompleted = true;
            }
          } else {
            const data = await res.json();
            if (!res.ok) {
              throw new Error(data.error || 'Unable to get a response right now.');
            }
            finalPayload = data;
            bufferedText =
              typeof data.responseText === 'string' ? data.responseText : '';
            streamCompleted = true;
          }
        };

        void consumeResponse().catch((err) => {
          if (abortController.signal.aborted) {
            streamCompleted = true;
            return;
          }
          streamError =
            err instanceof Error ? err.message : 'Unable to send message.';
        });
      });
    } catch (err) {
      if (!abortController.signal.aborted) {
        setNotice(err instanceof Error ? err.message : 'Unable to send message.');
      }
    } finally {
      if (streamAbortRef.current === abortController) {
        streamAbortRef.current = null;
      }
      setStreamingMessageId(null);
      setSending(false);
    }
  };

  const handleEscalateAction = (chip: PromptButtonItem) => {
    if (sending || escalating) return;
    if (requireTermsAcceptance && !termsAccepted) {
      setNotice('Please accept the terms and conditions before continuing.');
      return;
    }
    setNotice(null);
    setPendingEscalateChip(chip);
  };

  const confirmEscalateAction = async () => {
    if (!pendingEscalateChip || escalating) return;
    const chip = pendingEscalateChip;
    const escalatedBannerText =
      cfg?.chatMessage?.conversationEscalated?.trim() ||
      '👨‍💼 Conversation changed to human mode';
    const confirmationText =
      chip.value?.trim() ||
      cfg?.humanSupport?.humanSupportConfirmationMessage?.trim() ||
      'We have escalated the conversation to human support. Please share any additional details you want to include in the support request.';

    setEscalating(true);
    setNotice(null);

    try {
      const res = await fetch(
        `/api/widget/${encodeURIComponent(agent.id)}/escalate`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'escalate',
            sessionId,
            host:
              hostDomain ||
              (typeof window !== 'undefined' ? window.location.hostname : ''),
            pageUrl:
              sourcePageUrl ||
              (typeof window !== 'undefined' ? window.location.href : ''),
            triggerLabel: chip.label,
            escalatedBannerText,
            confirmationMessage: confirmationText,
            conversationHistory: messagesRef.current.map((m) => ({
              speaker: m.speaker,
              content: m.content,
            })),
            workspaceMeta: fallbackInteractContext?.workspaceMeta,
          }),
        }
      );

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to connect to human support right now.');
      }

      if (Array.isArray(data.messages)) {
        data.messages.forEach((m: { id?: string }) => {
          if (m?.id) knownServerMsgIdsRef.current.add(m.id);
        });
      }

      setPendingEscalateChip(null);
      setIsEscalated(true);
      turnCounterRef.current += 1;
      const userTurnId = `u_${turnCounterRef.current}`;
      turnCounterRef.current += 1;
      const systemTurnId = `s_${turnCounterRef.current}`;
      turnCounterRef.current += 1;
      const agentTurnId = `a_${turnCounterRef.current}`;

      setMessages((prev) => [
        ...prev,
        { id: userTurnId, speaker: 'user', content: chip.label },
        { id: systemTurnId, speaker: 'system', content: escalatedBannerText },
        {
          id: agentTurnId,
          speaker: 'agent',
          content: confirmationText,
          feedback: null,
        },
      ]);
    } catch (err) {
      setPendingEscalateChip(null);
      setNotice(
        err instanceof Error
          ? err.message
          : 'Unable to escalate conversation to human support.'
      );
    } finally {
      setEscalating(false);
    }
  };

  const handleResumeAi = async () => {
    if (sending || !isEscalated) return;
    const switchedBanner =
      cfg?.chatMessage?.switchedToAI?.trim() ||
      '🤖 Conversation switched back to AI mode';
    setIsEscalated(false);
    setMessages((prev) => [
      ...prev,
      {
        id: `s_resume_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        speaker: 'system',
        content: switchedBanner,
      },
    ]);
    try {
      const res = await fetch(
        `/api/widget/${encodeURIComponent(agent.id)}/escalate`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'resume_ai',
            sessionId,
            systemBanner: switchedBanner,
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.messages)) {
          data.messages.forEach((m: { id?: string }) => {
            if (m?.id) knownServerMsgIdsRef.current.add(m.id);
          });
        }
      }
    } catch {
      // Non-blocking cleanup
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitMessageText(inputValue);
  };

  const cancelDictation = () => {
    dictationCancelledRef.current = true;
    stopDictationResources(true);
    dictationTranscriptRef.current = '';
    setDictating(false);
    window.requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  };

  const finishDictation = () => {
    if (!dictating && !dictationActiveRef.current) return;
    dictationCancelledRef.current = false;
    const spoken = dictationTranscriptRef.current.trim();
    const base = dictationBaseInputRef.current;
    stopDictationResources(false);
    dictationTranscriptRef.current = '';
    setDictating(false);
    if (spoken) {
      setInputValue(base.trim() ? `${base.trimEnd()} ${spoken}` : spoken);
    }
    window.requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  };

  const handleDictation = async () => {
    if (typeof window === 'undefined') return;
    if (requireTermsAcceptance && !termsAccepted) {
      setNotice('Please accept the terms and conditions before starting dictation.');
      return;
    }
    if (dictating) {
      finishDictation();
      return;
    }

    setNotice(null);
    dictationCancelledRef.current = false;
    dictationActiveRef.current = true;
    dictationBaseInputRef.current = inputValue;
    dictationTranscriptRef.current = '';
    setDictationBars(Array.from({ length: dictationBarCountRef.current }, () => 2));
    setDictating(true);

    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (!dictationActiveRef.current || dictationCancelledRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        dictationStreamRef.current = stream;
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          const audioCtx = new AudioCtx();
          const source = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 256;
          analyser.smoothingTimeConstant = 0.6;
          source.connect(analyser);
          dictationAudioCtxRef.current = audioCtx;
          dictationAnalyserRef.current = analyser;
        }
      }
    } catch {
      stopDictationResources(true);
      setDictating(false);
      setNotice('Microphone access denied. Check browser permissions to dictate.');
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecLike;
      webkitSpeechRecognition?: new () => SpeechRecLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      return;
    }

    const startSpeechRecognizer = () => {
      if (!dictationActiveRef.current || dictationCancelledRef.current) return;
      try {
        const recognition = new SpeechRec();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';
        dictationRecognitionRef.current = recognition;

        const basePriorSegments = dictationTranscriptRef.current.trim();
        recognition.onresult = (event) => {
          if (!dictationActiveRef.current || dictationCancelledRef.current) return;
          let sessionTranscript = '';
          for (let i = 0; i < event.results.length; i++) {
            const piece = event.results[i]?.[0]?.transcript || '';
            if (piece) {
              sessionTranscript += (sessionTranscript ? ' ' : '') + piece.trim();
            }
          }
          const combined = [basePriorSegments, sessionTranscript.trim()]
            .filter(Boolean)
            .join(' ');
          dictationTranscriptRef.current = combined;
        };

        recognition.onerror = (errEv?: { error?: string }) => {
          const errCode = errEv && typeof errEv === 'object' ? errEv.error : undefined;
          if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
            stopDictationResources(true);
            setDictating(false);
            setNotice('Microphone access denied. Check browser permissions to dictate.');
          }
        };

        recognition.onend = () => {
          if (dictationActiveRef.current && !dictationCancelledRef.current) {
            startSpeechRecognizer();
          }
        };

        recognition.start();
      } catch {
        // Keep waveform active if browser blocks secondary SpeechRecognition restart
      }
    };

    startSpeechRecognizer();
  };

  const beginVoiceListening = () => {
    if (!voiceActiveRef.current || micMutedRef.current || typeof window === 'undefined') {
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecLike;
      webkitSpeechRecognition?: new () => SpeechRecLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoicePhase('listening');
      setVoiceNotice('Voice recognition is unavailable in this browser. Close voice mode to type.');
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {}
    }

    try {
      const recognition = new SpeechRec();
      recognition.continuous = false;
      recognition.interimResults = true;
      const lang = (
        agent.language ||
        fallbackInteractContext?.agentConfig.language ||
        cfg?.locale ||
        'en-US'
      ).toLowerCase();
      recognition.lang = lang.includes('es')
        ? 'es-ES'
        : lang.includes('fr')
          ? 'fr-FR'
          : lang.includes('de')
            ? 'de-DE'
            : lang.includes('uk') || lang.includes('gb')
              ? 'en-GB'
              : 'en-US';

      let latestFinal = '';
      recognition.onresult = (event) => {
        let interim = '';
        for (let i = 0; i < event.results.length; i += 1) {
          const item = event.results[i];
          const text = item?.[0]?.transcript || '';
          if (item.isFinal) {
            latestFinal += ` ${text}`;
          } else {
            interim += text;
          }
        }
        const combined = `${latestFinal} ${interim}`.trim();
        setVoiceTranscript(combined);
      };

      recognition.onerror = () => {
        if (voiceActiveRef.current && voicePhaseRef.current === 'listening') {
          setOrbScale(1);
        }
      };

      recognition.onend = () => {
        if (!voiceActiveRef.current) return;
        const spoken = latestFinal.trim();
        if (spoken) {
          setVoiceTranscript('');
          void handleVoiceTurn(spoken);
        } else if (voicePhaseRef.current === 'listening' && !micMutedRef.current) {
          setTimeout(() => {
            if (voiceActiveRef.current && voicePhaseRef.current === 'listening' && !micMutedRef.current) {
              beginVoiceListening();
            }
          }, 220);
        }
      };

      recognitionRef.current = recognition;
      setVoicePhase('listening');
      setOrbScale(1.02);
      recognition.start();
    } catch {
      setVoicePhase('listening');
    }
  };

  const speakVoiceReply = (replyText: string) => {
    if (!voiceActiveRef.current) return;
    if (
      speakerMutedRef.current ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window)
    ) {
      beginVoiceListening();
      return;
    }

    try {
      window.speechSynthesis.cancel();
      window.speechSynthesis.resume();
      const utterance = new SpeechSynthesisUtterance(replyText);
      const voices = window.speechSynthesis.getVoices();
      const match = pickBrowserVoice(
        voices,
        agent.voiceId,
        agent.language || fallbackInteractContext?.agentConfig.language
      );
      if (match.voice) utterance.voice = match.voice;
      utterance.lang = match.lang;
      utterance.pitch = match.pitch;
      utterance.rate = match.rate;
      utterance.onstart = () => {
        if (!voiceActiveRef.current) return;
        setVoicePhase('speaking');
        setOrbScale(1.06);
      };
      utterance.onend = () => {
        if (!voiceActiveRef.current) return;
        setOrbScale(1);
        beginVoiceListening();
      };
      utterance.onerror = () => {
        if (!voiceActiveRef.current) return;
        setOrbScale(1);
        beginVoiceListening();
      };
      setVoicePhase('speaking');
      window.speechSynthesis.speak(utterance);
    } catch {
      beginVoiceListening();
    }
  };

  const handleVoiceTurn = async (spokenText: string) => {
    if (!voiceActiveRef.current || !spokenText.trim()) return;
    setVoicePhase('thinking');
    setOrbScale(0.96);
    setVoiceNotice(null);

    turnCounterRef.current += 1;
    const userTurn: ChatTurn = {
      id: `u_${turnCounterRef.current}`,
      speaker: 'user',
      content: spokenText.trim(),
    };
    const nextHistory = [...messagesRef.current, userTurn];
    setMessages(nextHistory);

    try {
      if (isEscalatedRef.current) {
        const escRes = await fetch(
          `/api/widget/${encodeURIComponent(agent.id)}/escalate`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'visitor_message',
              sessionId,
              host:
                hostDomain ||
                (typeof window !== 'undefined' ? window.location.hostname : ''),
              pageUrl:
                sourcePageUrl ||
                (typeof window !== 'undefined' ? window.location.href : ''),
              message: spokenText.trim(),
            }),
          }
        );
        const escData = await escRes.json();
        if (!escRes.ok) {
          throw new Error(escData.error || 'Unable to forward message to human support.');
        }
        if (Array.isArray(escData.messages)) {
          escData.messages.forEach((m: { id?: string }) => {
            if (m?.id) knownServerMsgIdsRef.current.add(m.id);
          });
        }
        if (voiceActiveRef.current) {
          speakVoiceReply('Your message has been sent to human support.');
        }
        return;
      }

      const useFallbackEndpoint =
        Boolean(fallbackInteractContext) &&
        (agent.status !== 'Active' || Boolean(fallbackInteractContext?.preferLiveActions));
      const visitorTimezone =
        typeof Intl !== 'undefined'
          ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
          : 'UTC';

      const res =
        useFallbackEndpoint && fallbackInteractContext
          ? await fetch('/api/voice/interact', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                agentId: agent.id,
                sessionId,
                host:
                  hostDomain ||
                  (typeof window !== 'undefined' ? window.location.hostname : ''),
                pageUrl:
                  sourcePageUrl ||
                  (typeof window !== 'undefined' ? window.location.href : ''),
                timezone: visitorTimezone,
                userMessage: spokenText.trim(),
                conversationHistory: nextHistory.map((m) => ({
                  speaker: m.speaker,
                  content: m.content,
                })),
                agentConfig: fallbackInteractContext.agentConfig,
                knowledgeItems: fallbackInteractContext.knowledgeItems,
                actions: fallbackInteractContext.actions,
                widgets: fallbackInteractContext.widgets,
                followUpCount: requestFollowUpCount,
                fallbackRecipientEmails: fallbackInteractContext.notificationEmails,
                workspaceMeta: fallbackInteractContext.workspaceMeta,
              }),
            })
          : await fetch(`/api/widget/${encodeURIComponent(agent.id)}/chat`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                sessionId,
                host:
                  hostDomain ||
                  (typeof window !== 'undefined' ? window.location.hostname : ''),
                pageUrl:
                  sourcePageUrl ||
                  (typeof window !== 'undefined' ? window.location.href : ''),
                timezone: visitorTimezone,
                userMessage: spokenText.trim(),
                conversationHistory: nextHistory.map((m) => ({
                  speaker: m.speaker,
                  content: m.content,
                })),
              }),
            });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to get a voice response right now.');
      }

      const replyText =
        data.responseText ||
        `Thanks for reaching out to ${agent.businessName}. How can I help further?`;

      const nextFollowUps = Array.isArray(data.followUpQuestions)
        ? data.followUpQuestions.filter(
            (q: unknown): q is string => typeof q === 'string' && q.trim().length > 0
          )
        : undefined;
      const safeBookingUrl = normalizeBookingUrl(
        typeof data.bookingUrl === 'string' ? data.bookingUrl : ''
      );
      const voiceBookingConf =
        data.bookingConfirmation && typeof data.bookingConfirmation === 'object'
          ? (data.bookingConfirmation as ChatBookingConfirmation)
          : null;

      const voiceProductImages = parseProductImageAttachments(
        data.productImages
      );

      turnCounterRef.current += 1;
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${turnCounterRef.current}`,
          speaker: 'agent',
          content: replyText,
          sources: Array.isArray(data.sourcesUsed) ? data.sourcesUsed : undefined,
          followUps: nextFollowUps,
          feedback: null,
          ...(voiceProductImages ? { productImages: voiceProductImages } : {}),
          ...(safeBookingUrl ? { bookingUrl: safeBookingUrl } : {}),
          ...(voiceBookingConf ? { bookingConfirmation: voiceBookingConf } : {}),
        },
      ]);

      if (data.shouldEscalate && !isEscalatedRef.current) {
        void triggerAutoEscalation(spokenText.trim(), { includeConfirmation: false });
      }

      if (voiceActiveRef.current) {
        speakVoiceReply(replyText);
      }
    } catch (err) {
      setVoiceNotice(
        err instanceof Error ? err.message : 'Unable to reach assistant.'
      );
      if (voiceActiveRef.current) {
        beginVoiceListening();
      }
    }
  };

  const startVoiceMode = async () => {
    if (requireTermsAcceptance && !termsAccepted) {
      setNotice('Please accept the terms and conditions before starting voice mode.');
      return;
    }
    if (dictating || dictationActiveRef.current) {
      cancelDictation();
    }

    setNotice(null);
    setVoiceNotice(null);
    setVoiceTranscript('');
    setMicMuted(false);
    setSpeakerMuted(false);
    micMutedRef.current = false;
    speakerMutedRef.current = false;
    voiceActiveRef.current = true;
    setVoiceModeActive(true);
    setVoicePhase('connecting');
    setOrbScale(1);

    try {
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (!voiceActiveRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        micStreamRef.current = stream;
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          const audioCtx = new AudioCtx();
          const source = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 128;
          source.connect(analyser);
          audioCtxRef.current = audioCtx;
          analyserRef.current = analyser;
        }
      }
    } catch {
      setVoiceNotice('Microphone access denied. Check browser permissions to speak.');
    }

    setTimeout(() => {
      if (!voiceActiveRef.current) return;
      speakVoiceReply(welcomeMessage);
    }, 500);
  };

  const toggleVoiceMic = () => {
    const nextMuted = !micMuted;
    setMicMuted(nextMuted);
    micMutedRef.current = nextMuted;
    if (nextMuted) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
    } else if (voiceActiveRef.current && voicePhaseRef.current === 'listening') {
      beginVoiceListening();
    }
  };

  const toggleVoiceSpeaker = () => {
    const nextMuted = !speakerMuted;
    setSpeakerMuted(nextMuted);
    speakerMutedRef.current = nextMuted;
    if (nextMuted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      if (voiceActiveRef.current && voicePhaseRef.current === 'speaking') {
        beginVoiceListening();
      }
    }
  };

  const voiceStatusLabel =
    voicePhase === 'connecting'
      ? 'Connecting'
      : voicePhase === 'thinking'
        ? 'Thinking...'
        : voicePhase === 'speaking'
          ? 'Speaking...'
          : micMuted
            ? 'Microphone muted'
            : 'Listening...';

  const hasUserMessages = messages.some((m) => m.speaker === 'user');
  const lastTurn = messages[messages.length - 1];
  const smartFollowUpItems: PromptButtonItem[] =
    !cfg?.disableSmartFollowUpPrompts &&
    lastTurn?.speaker === 'agent' &&
    Array.isArray(lastTurn.followUps)
      ? lastTurn.followUps
          .slice(0, smartFollowUpLimit)
          .map((q, idx) => ({
            id: `smart_${lastTurn.id}_${idx}`,
            label: q.trim(),
            actionType: 'message' as const,
            value: q.trim(),
          }))
      : [];

  const combinedFollowUpItems = (() => {
    const raw: PromptButtonItem[] = cfg?.humanSupport?.replaceOtherSuggestions
      ? []
      : [...customFollowupItems, ...smartFollowUpItems];
    const escalationLabel =
      cfg?.humanSupport?.requestHumanSupportPrompt?.trim() ||
      (cfg?.humanSupportEnabled ? 'Connect to an agent 👤' : '');
    const showAutoEscalation =
      !isEscalated &&
      cfg?.humanSupportEnabled !== false &&
      Boolean(cfg?.humanSupport?.showEscalationButtons) &&
      Boolean(escalationLabel);
    if (showAutoEscalation) {
      raw.push({
        id: 'human_support_escalate',
        label: escalationLabel,
        actionType: 'escalate',
        value:
          cfg?.humanSupport?.humanSupportConfirmationMessage?.trim() ||
          'We have escalated the conversation to human support. Please share any additional details you want to include in the support request.',
      });
    }
    const seen = new Set<string>();
    return raw.filter((item) => {
      const key = item.label.trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  })();

  const activeChips: PromptButtonItem[] = isEscalated
    ? []
    : !hasUserMessages
      ? starterItems
      : !sending
        ? combinedFollowUpItems
        : [];

  const showBanner = !disclaimerDismissed;

  const userTurnsCount = useMemo(
    () => messages.filter((m) => m.speaker === 'user').length,
    [messages]
  );

  const isInChatTriggerMet = useMemo(() => {
    if (!agent.leadCaptureEnabled) return false;
    const triggerMode = leadCfg?.trigger || 'intent';

    if (triggerMode === 'after_x_messages') {
      const targetCount = Math.max(1, Number(leadCfg?.messageCountTrigger) || 1);
      return userTurnsCount >= targetCount;
    }

    if (triggerMode === 'unable_to_answer') {
      const unableRegex =
        /\b(don't know|do not know|not sure|unable to answer|can't answer|cannot answer|couldn't find|could not find|no information|don't have (?:that|enough) information|contact (?:our )?(?:team|support)|reach out to)\b/i;
      return messages.some(
        (m) => m.speaker === 'agent' && m.id !== 'welcome' && unableRegex.test(m.content)
      );
    }

    // Default: 'intent' — match configured keywords or clear buying/contact intent
    const defaultKeywords = [
      'pricing',
      'price',
      'cost',
      'quote',
      'demo',
      'consultation',
      'appointment',
      'contact',
      'schedule',
      'buy',
      'purchase',
      'book',
      'meeting',
      'trial',
      'subscribe',
      'sales',
      'interested',
      'hire',
      'call me',
      'reach out',
      'talk to someone',
      'speak with someone',
    ];
    const customKeywords = (leadCfg?.customTriggerKeywords || '')
      .split(',')
      .map((kw) => kw.trim().toLowerCase())
      .filter(Boolean);
    const activeKeywords =
      customKeywords.length > 0
        ? Array.from(new Set([...customKeywords, ...defaultKeywords]))
        : defaultKeywords;

    return messages.some((m) => {
      if (m.speaker !== 'user') return false;
      const lower = m.content.toLowerCase();
      return activeKeywords.some((kw) => lower.includes(kw));
    });
  }, [
    agent.leadCaptureEnabled,
    leadCfg?.trigger,
    leadCfg?.messageCountTrigger,
    leadCfg?.customTriggerKeywords,
    messages,
    userTurnsCount,
  ]);

  const showInChatForm =
    !sending &&
    !leadSubmitted &&
    !showPreChatFirst &&
    hasAnyLeadField &&
    Boolean(agent.leadCaptureEnabled) &&
    (isEscalated || isInChatTriggerMet);

  const canSend =
    !sending &&
    (inputValue.trim().length > 0 || attachedFiles.length > 0) &&
    (!requireTermsAcceptance || termsAccepted) &&
    (preChatMode !== 'MANDATORY' || !hasAnyLeadField || leadSubmitted);

  const inputFieldClasses = `block w-full text-[length:var(--chat-input-font-size)] caret-[var(--chat-accent-color)] shadow-sm ring-1 ring-inset transition-all duration-200 rounded-lg border-0 px-3 py-2 outline-none focus:ring-2 focus:ring-inset focus:ring-[var(--chat-accent-color)] sm:text-sm ${
    isDark
      ? 'bg-gray-700 text-white ring-gray-600 placeholder:text-gray-400 hover:bg-gray-600'
      : 'bg-white text-gray-950 ring-gray-300 placeholder:text-gray-400 hover:bg-gray-50 hover:ring-gray-400/60'
  }`;

  const labelBaseClasses = `block text-sm font-medium ${
    isDark ? 'text-white' : 'text-gray-950'
  }`;

  const renderLeadFormCard = (isPreChat: boolean) => (
    <div
      className={`inline-flex w-full min-w-[calc(min(25rem,100%))] max-w-full flex-col gap-5 text-base font-normal rounded-xl border p-4 ${
        isDark
          ? 'bg-gray-800 text-white border-gray-700'
          : 'bg-white text-gray-900 border-gray-200'
      }`}
    >
      <div
        className={`text-base font-medium [&>p]:m-0 ${
          isDark ? 'text-white' : 'text-gray-950'
        }`}
      >
        {leadFormCfg?.heading || 'Please provide your contact information:'}
      </div>
      <form onSubmit={handleLeadSubmit} className="space-y-5">
        {showName && (
          <div>
            <label
              htmlFor="lead-form-name"
              className={`${labelBaseClasses}${
                isNameRequired ? " after:text-red-500 after:content-['*'] after:ml-0.5" : ''
              }`}
            >
              {nameLabel}
            </label>
            <div className="mt-1.5">
              <input
                id="lead-form-name"
                type="text"
                name="name"
                required={isNameRequired}
                aria-label={nameLabel}
                placeholder={`Your ${nameLabel.toLowerCase()}`}
                value={leadName}
                onChange={(e) => setLeadName(e.target.value)}
                className={inputFieldClasses}
              />
            </div>
          </div>
        )}
        {showEmail && (
          <div>
            <label
              htmlFor="lead-form-email"
              className={`${labelBaseClasses}${
                isEmailRequired ? " after:text-red-500 after:content-['*'] after:ml-0.5" : ''
              }`}
            >
              {emailLabel}
            </label>
            <div className="mt-1.5">
              <input
                id="lead-form-email"
                type="email"
                name="email"
                required={isEmailRequired}
                aria-label={emailLabel}
                placeholder="name@example.com"
                value={leadEmail}
                onChange={(e) => setLeadEmail(e.target.value)}
                className={inputFieldClasses}
              />
            </div>
          </div>
        )}
        {showPhone && (
          <div>
            <label
              htmlFor="lead-form-phone"
              className={`${labelBaseClasses}${
                isPhoneRequired ? " after:text-red-500 after:content-['*'] after:ml-0.5" : ''
              }`}
            >
              {phoneLabel}
            </label>
            <div className="mt-1.5">
              <input
                id="lead-form-phone"
                type="tel"
                name="phone"
                required={isPhoneRequired}
                aria-label={phoneLabel}
                placeholder="+1 (555) 000-0000"
                value={leadPhone}
                onChange={(e) => setLeadPhone(e.target.value)}
                className={inputFieldClasses}
              />
            </div>
          </div>
        )}
        {otherCustomFields.map((cf) => (
          <div key={cf.id}>
            <label
              htmlFor={`lead-cf-${cf.id}`}
              className={`${labelBaseClasses}${
                cf.required ? " after:text-red-500 after:content-['*'] after:ml-0.5" : ''
              }`}
            >
              {cf.label}
            </label>
            <div className="mt-1.5">
              {cf.type === 'textarea' ? (
                <textarea
                  id={`lead-cf-${cf.id}`}
                  required={cf.required}
                  aria-label={cf.label}
                  placeholder={`Enter ${cf.label.toLowerCase()}`}
                  value={leadCustomValues[cf.id] || ''}
                  onChange={(e) =>
                    setLeadCustomValues((prev) => ({
                      ...prev,
                      [cf.id]: e.target.value,
                    }))
                  }
                  className={`${inputFieldClasses} resize-y min-h-[72px]`}
                />
              ) : (
                <input
                  id={`lead-cf-${cf.id}`}
                  type={
                    cf.type === 'email'
                      ? 'email'
                      : cf.type === 'phone'
                        ? 'tel'
                        : 'text'
                  }
                  required={cf.required}
                  aria-label={cf.label}
                  placeholder={`Enter ${cf.label.toLowerCase()}`}
                  value={leadCustomValues[cf.id] || ''}
                  onChange={(e) =>
                    setLeadCustomValues((prev) => ({
                      ...prev,
                      [cf.id]: e.target.value,
                    }))
                  }
                  className={inputFieldClasses}
                />
              )}
            </div>
          </div>
        ))}
        {leadFormError && (
          <p className="text-xs text-rose-500 font-medium">{leadFormError}</p>
        )}
        <div className="flex items-center gap-2.5">
          <button
            type="submit"
            disabled={leadSubmitting}
            style={{ backgroundColor: primaryColor, color: textColor }}
            className="relative inline-flex flex-1 items-center justify-center gap-2 overflow-hidden rounded-lg px-3.5 py-2.5 text-sm font-semibold shadow-sm transition-all duration-150 hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--chat-accent-color)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/[0.12] to-transparent"
            />
            <span className="relative">
              {leadSubmitting
                ? leadFormCfg?.submittingText || 'Submitting...'
                : leadFormCfg?.continueButton || 'Continue Chat'}
            </span>
          </button>
          {(isPreChat ? preChatMode === 'OPTIONAL' : true) && (
            <button
              type="button"
              onClick={() => setLeadSubmitted(true)}
              className={`rounded-lg px-3.5 py-2.5 text-sm font-medium ring-1 ring-inset transition-colors ${
                isDark
                  ? 'bg-gray-700 text-gray-200 ring-gray-600 hover:bg-gray-600'
                  : 'bg-white text-gray-700 ring-gray-300 hover:bg-gray-50'
              }`}
            >
              Skip
            </button>
          )}
        </div>
        {resolvedBookingUrl && (
          <a
            href={resolvedBookingUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{ borderColor: primaryColor, color: isDark ? '#fff' : primaryColor }}
            className={`inline-flex w-full items-center justify-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
              isDark ? 'bg-gray-900/70 hover:bg-gray-900' : 'bg-gray-50 hover:bg-gray-100'
            }`}
          >
            <Calendar className="size-3.5" />
            <span>Schedule an Appointment Directly</span>
            <ExternalLink className="size-3 opacity-75" />
          </a>
        )}
      </form>
    </div>
  );

  return (
    <main
      role="dialog"
      aria-modal="true"
      aria-label={agent.name}
      data-theme={isDark ? 'dark' : 'light'}
      dir={rtl ? 'rtl' : 'ltr'}
      style={{
        fontFamily:
          "var(--font-sans, 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif)",
        fontSize: `${fontSizePx}px`,
        ['--cb-content-fs' as string]: `${fontSizePx}px`,
        ['--chat-input-font-size' as string]: `${fontSizePx}px`,
        ['--cb-radius' as string]: '20px',
        ['--cb-radius-bubble' as string]: '18px',
        ['--cb-radius-input' as string]: '20px',
        ['--cb-radius-chip' as string]: '24px',
        ['--cb-radius-control' as string]: '9999px',
        ['--chat-color' as string]: primaryColor,
        ['--chat-text-color' as string]: textColor,
        ['--chat-accent-color' as string]: primaryColor,
      }}
      className={`group relative flex h-full min-h-0 w-full flex-col overflow-hidden font-sans antialiased ${
        isDark ? 'bg-zinc-950 text-zinc-100' : 'bg-[#f5f6f8] text-zinc-900'
      } ${className}`}
    >
      {/* Header */}
      <div className="relative z-20 w-full shrink-0 shadow-[0_2px_12px_rgba(15,23,42,0.08)]">
        <header
          className="relative flex h-16 w-full shrink-0 items-center px-4 sm:px-5"
          style={{
            background: `linear-gradient(180deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0) 100%), ${primaryColor}`,
            color: textColor,
          }}
        >
          <div className="flex w-full items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={`relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full ring-2 ring-white/25 ${
                  botIconSrc ? 'bg-white/10 p-0' : 'bg-white/15'
                }`}
              >
                {botIconSrc ? (
                  <img
                    src={botIconSrc}
                    alt={agent.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <BrandMark className="h-4 w-4" />
                )}
              </span>
              <div className="min-w-0">
                <h1
                  dir="auto"
                  tabIndex={-1}
                  className="truncate text-[15px] font-semibold leading-tight tracking-[-0.01em]"
                >
                  {agent.name}
                </h1>
              </div>
            </div>

            <div className="relative flex shrink-0 items-center">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label="Open menu"
                className="flex h-8 w-8 items-center justify-center rounded-lg opacity-80 transition duration-200 hover:bg-white/15 hover:opacity-100"
              >
                <MoreHorizontal className="size-5" strokeWidth={2.25} />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className={`absolute right-0 top-10 z-50 w-48 rounded-xl border p-1.5 shadow-lg ${
                    isDark
                      ? 'border-zinc-800 bg-zinc-900 text-zinc-100'
                      : 'border-zinc-200 bg-white text-zinc-800'
                  }`}
                >
                  {voiceModeActive && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        toggleVoiceSpeaker();
                        setMenuOpen(false);
                      }}
                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                        isDark ? 'hover:bg-zinc-800' : 'hover:bg-zinc-100'
                      }`}
                    >
                      {speakerMuted ? (
                        <VolumeX className="size-3.5" />
                      ) : (
                        <Volume2 className="size-3.5" />
                      )}
                      <span>{speakerMuted ? 'Unmute speaker' : 'Mute speaker'}</span>
                    </button>
                  )}
                  {!hideRefreshButton && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleResetChat}
                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                        isDark ? 'hover:bg-zinc-800' : 'hover:bg-zinc-100'
                      }`}
                    >
                      <RotateCw className="size-3.5" />
                      <span>Start new chat</span>
                    </button>
                  )}
                  {!hideHomePage && resolvedTab !== 'home' && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setActiveTab('home');
                        setMenuOpen(false);
                      }}
                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                        isDark ? 'hover:bg-zinc-800' : 'hover:bg-zinc-100'
                      }`}
                    >
                      <Home className="size-3.5" />
                      <span>Home</span>
                    </button>
                  )}
                  {resolvedTab !== 'chat' && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setActiveTab('chat');
                        setMenuOpen(false);
                      }}
                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                        isDark ? 'hover:bg-zinc-800' : 'hover:bg-zinc-100'
                      }`}
                    >
                      <MessageSquare className="size-3.5" />
                      <span>Messages</span>
                    </button>
                  )}
                  {resolvedTab !== 'account' && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setActiveTab('account');
                        setMenuOpen(false);
                      }}
                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                        isDark ? 'hover:bg-zinc-800' : 'hover:bg-zinc-100'
                      }`}
                    >
                      <User className="size-3.5" />
                      <span>Visitor details</span>
                    </button>
                  )}
                  {!hideExpandButton && onToggleExpand && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onToggleExpand();
                        setMenuOpen(false);
                      }}
                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                        isDark ? 'hover:bg-zinc-800' : 'hover:bg-zinc-100'
                      }`}
                    >
                      {expanded ? (
                        <Minimize2 className="size-3.5" />
                      ) : (
                        <Maximize2 className="size-3.5" />
                      )}
                      <span>{expanded ? 'Collapse' : 'Expand'}</span>
                    </button>
                  )}
                  {externalLinkUrl && (
                    <a
                      href={
                        externalLinkUrl.startsWith('http')
                          ? externalLinkUrl
                          : `https://${externalLinkUrl}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                        isDark ? 'hover:bg-zinc-800' : 'hover:bg-zinc-100'
                      }`}
                    >
                      <ExternalLink className="size-3.5" />
                      <span>Open link</span>
                    </a>
                  )}
                </div>
              )}

              {onClose && (
                <button
                  type="button"
                  onClick={() => {
                    endVoiceMode();
                    onClose();
                  }}
                  title="Close chat"
                  aria-label="Close chat"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md p-1.5 opacity-70 transition duration-200 hover:opacity-100"
                >
                  <X className="size-5" strokeWidth={1.75} />
                </button>
              )}
            </div>
          </div>
        </header>
      </div>

      {/* Voice Mode View or Messages Body */}
      {resolvedTab === 'chat' && voiceModeActive ? (
        <>
          <div className="flex min-h-0 flex-1 flex-col items-center gap-4 px-5">
            <div style={{ flexGrow: 1, height: '0px' }} />
            <div className="flex shrink-0 flex-col items-center">
              <div
                className="relative flex shrink-0 items-center justify-center"
                style={{ width: '200px', height: '200px' }}
              >
                <div
                  className="shrink-0 transition-transform duration-200"
                  style={{
                    width: '200px',
                    height: '200px',
                    transform: `scale(${orbScale})`,
                  }}
                >
                  <div aria-hidden="true" className="relative aspect-square size-full">
                    <canvas
                      ref={voiceCanvasRef}
                      className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                      width={270}
                      height={270}
                      style={{ width: '135%', height: '135%' }}
                    />
                  </div>
                </div>
              </div>
              <p
                className={`mt-3 text-sm font-medium ${
                  isDark ? 'text-zinc-300' : 'text-zinc-600'
                }`}
              >
                {voiceStatusLabel}
              </p>
              {voiceTranscript && (
                <p
                  className={`mt-1 max-w-[260px] text-center text-xs ${
                    isDark ? 'text-zinc-400' : 'text-zinc-500'
                  }`}
                >
                  &ldquo;{voiceTranscript}&rdquo;
                </p>
              )}
              {voiceNotice && (
                <p className="mt-1.5 max-w-[260px] text-center text-xs text-rose-500">
                  {voiceNotice}
                </p>
              )}
            </div>
            <div style={{ flexGrow: 1 }} />
          </div>
          <output className="sr-only">{voiceStatusLabel}</output>

          <div className="relative z-50 flex shrink-0 flex-col justify-end">
            <div className="relative flex shrink-0 items-end gap-2 px-4 pb-4">
              <div className="flex min-w-0 flex-1 [&>:first-child]:m-0 [&>:first-child]:w-full [&_[data-testid=chat-send]]:hidden">
                <div className="mx-4 mb-4 flex flex-col gap-3 [@media(max-height:400px)]:mb-2">
                  <div
                    className={`flex flex-col gap-2 overflow-clip rounded-[var(--cb-radius-input,24px)] border-[1.5px] p-2 shadow-sm transition-colors ${
                      isDark
                        ? 'border-zinc-700 bg-zinc-900'
                        : 'border-zinc-200 bg-white'
                    }`}
                  >
                    <div className="flex flex-row items-center">
                      <div className="flex flex-row gap-1 self-end" />
                      <div className="relative min-w-0 flex-1">
                        <textarea
                          id="message"
                          name="message"
                          data-testid="chat-input"
                          dir="auto"
                          aria-label={placeholderText}
                          maxLength={8000}
                          rows={1}
                          tabIndex={0}
                          placeholder={placeholderText}
                          disabled
                          style={{ height: '40px' }}
                          className={`flex max-h-40 min-h-0 w-full resize-none overflow-y-auto rounded-none border-0 bg-transparent px-2 py-2 text-sm outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
                            isDark
                              ? 'text-zinc-100 placeholder:text-zinc-500'
                              : 'text-zinc-900 placeholder:text-zinc-400'
                          }`}
                        />
                      </div>
                      <div className="flex flex-row gap-1 self-end">
                        <button
                          type="button"
                          disabled
                          aria-label="Send"
                          data-testid="chat-send"
                          style={{
                            backgroundColor: primaryColor,
                            color: textColor,
                          }}
                          className="flex h-8 w-8 items-center justify-center rounded-[var(--cb-radius-control,9999px)] p-1.5"
                        >
                          <ArrowUp className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={endVoiceMode}
                          aria-label="End voice session"
                          className={`flex h-8 items-center justify-center gap-2 whitespace-nowrap rounded-[var(--cb-radius-chip,9999px)] px-3 text-sm font-medium transition-opacity hover:opacity-90 ${
                            isDark
                              ? 'bg-white text-zinc-950'
                              : 'bg-zinc-950 text-white'
                          }`}
                        >
                          <div className="h-6 w-6">
                            <div className="flex h-6 w-full flex-1 items-center justify-center gap-[2px]">
                              {[6, 12, 16, 10, 14, 8].map((barHeight, idx) => {
                                const isActiveBar =
                                  voicePhase !== 'connecting' && !micMuted;
                                return (
                                  <div
                                    key={idx}
                                    className={`w-[2px] rounded-full bg-current transition-all duration-200 ${
                                      isActiveBar ? 'animate-pulse' : ''
                                    }`}
                                    style={{
                                      height: isActiveBar
                                        ? `${barHeight}px`
                                        : '2px',
                                      animationDelay: `${idx * 110}ms`,
                                    }}
                                  />
                                );
                              })}
                            </div>
                          </div>
                          <span className="text-sm font-medium">End</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={toggleVoiceMic}
                aria-label={micMuted ? 'Unmute' : 'Mute'}
                data-voice-primary-action="true"
                className={`flex h-11 w-11 sm:h-13 sm:w-13 shrink-0 items-center justify-center rounded-[var(--cb-radius-control,9999px)] border-2 p-1.5 transition-colors ${
                  micMuted
                    ? isDark
                      ? 'border-rose-800 bg-rose-950/60 text-rose-400'
                      : 'border-rose-300 bg-rose-50 text-rose-600'
                    : isDark
                      ? 'border-zinc-700 bg-transparent text-zinc-300 hover:bg-zinc-900'
                      : 'border-zinc-200 bg-transparent text-zinc-500 hover:bg-zinc-50'
                }`}
              >
                {micMuted ? (
                  <MicOff className="h-5 w-5" />
                ) : (
                  <Mic className="h-5 w-5" />
                )}
              </button>
            </div>

            <div
              className={`pb-3 flex items-center justify-center gap-1.5 text-xs ${
                isDark ? 'text-zinc-400' : 'text-zinc-600'
              }`}
            >
              <BrandMark className="h-4 w-4" />
              <span>
                Powered by{' '}
                <span
                  className={`font-semibold ${
                    isDark ? 'text-zinc-200' : 'text-zinc-900'
                  }`}
                >
                  JWOKTA
                </span>
              </span>
            </div>
          </div>
        </>
      ) : (
      <>
      {/* Messages Body */}
      <div
        id="chatbase-chat-container"
        className="relative flex min-h-0 flex-1 basis-full flex-col overflow-y-hidden scroll-smooth text-[length:var(--cb-content-fs)]"
      >
        <div
          ref={scrollRef}
          id="chatbase-messages-container"
          className="flex w-full flex-1 flex-col space-y-3.5 overflow-y-auto overscroll-y-contain px-4 pt-4 pb-3 sm:px-5 sm:pt-5"
        >
          {resolvedTab === 'home' && !hideHomePage && (
            <div className="space-y-4">
              <div
                className={`rounded-2xl p-5 ${
                  isDark
                    ? 'bg-zinc-900 ring-1 ring-white/[0.06]'
                    : 'bg-white shadow-[0_2px_12px_rgba(15,23,42,0.05)] ring-1 ring-black/[0.04]'
                }`}
              >
                <div className="flex items-center gap-3">
                  {botIconSrc && (
                    <img
                      src={botIconSrc}
                      alt={agent.name}
                      className="size-9 shrink-0 rounded-full object-cover shadow-xs"
                    />
                  )}
                  <p className="text-[15px] font-semibold">Welcome to {agent.name}</p>
                </div>
                <p
                  className={`mt-2 text-sm leading-relaxed ${
                    isDark ? 'text-zinc-300' : 'text-zinc-600'
                  }`}
                >
                  {welcomeMessage}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('chat')}
                  style={{
                    backgroundColor: primaryColor,
                    color: textColor,
                  }}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-xs transition-opacity hover:opacity-90"
                >
                  <span>Send us a message</span>
                </button>
              </div>
            </div>
          )}

          {resolvedTab === 'account' && (
            <div className="space-y-3">
              <div
                className={`rounded-2xl p-4 ${
                  isDark
                    ? 'bg-zinc-900 ring-1 ring-white/[0.06]'
                    : 'bg-white shadow-[0_2px_12px_rgba(15,23,42,0.05)] ring-1 ring-black/[0.04]'
                }`}
              >
                <p className="text-sm font-semibold">Visitor Details</p>
                <p
                  className={`mt-1 text-xs leading-relaxed ${
                    isDark ? 'text-zinc-400' : 'text-zinc-600'
                  }`}
                >
                  {showMessagesTabForAnonymous
                    ? 'Anonymous visitors can view their conversation history in the Messages tab.'
                    : 'Visitors can share their email during chat to persist conversation history.'}
                </p>
              </div>
            </div>
          )}

          {resolvedTab === 'chat' && (
            <section
              className="flex flex-1 flex-col gap-4"
              data-messages-container="true"
              aria-label="Conversation"
            >
              <output aria-live="polite" className="sr-only" />

              <div className="relative flex w-full max-w-full flex-1 flex-col items-stretch gap-3.5">
                {showPreChatFirst && renderLeadFormCard(true)}
                {messages.map((msg) => {
                  if (msg.speaker === 'system') {
                    return (
                      <div
                        key={msg.id}
                        className="flex w-full flex-col items-center gap-2 py-1"
                      >
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            isDark
                              ? 'bg-zinc-900 text-zinc-400'
                              : 'bg-white text-zinc-600 shadow-2xs ring-1 ring-black/[0.05]'
                          }`}
                        >
                          {msg.content}
                        </span>
                        {msg.bookingUrl && (
                          <a
                            href={msg.bookingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              backgroundColor: primaryColor,
                              color: textColor,
                            }}
                            className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold shadow-sm transition-opacity hover:opacity-90"
                          >
                            <Calendar className="size-3.5" />
                            <span>Schedule an Appointment</span>
                            <ExternalLink className="size-3 opacity-80" />
                          </a>
                        )}
                      </div>
                    );
                  }
                  const isUser = msg.speaker === 'user';
                  const isHumanAgent = !isUser && Boolean(msg.senderName);
                  const avatarSrc = isUser
                    ? personIconSrc
                    : isHumanAgent
                      ? agentIconSrc || botIconSrc
                      : botIconSrc;
                  return (
                    <div
                      key={msg.id}
                      className={`group/message relative flex w-full flex-col ${
                        isUser ? 'items-end' : 'items-start'
                      }`}
                    >
                      {!isUser && msg.senderName && (
                        <span
                          className={`mb-1 px-1 text-[11px] font-semibold ${
                            isDark ? 'text-zinc-400' : 'text-zinc-500'
                          }`}
                        >
                          {msg.senderName}
                        </span>
                      )}
                      <div
                        className={`flex w-full items-end gap-2 ${
                          isUser ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        {!isUser && avatarSrc && (
                          <img
                            src={avatarSrc}
                            alt={msg.senderName || agent.name}
                            className="size-7 shrink-0 rounded-full object-cover shadow-xs"
                          />
                        )}
                        <div
                          dir="auto"
                          data-slot={isUser ? 'user-message' : 'assistant-message'}
                          style={
                            isUser
                              ? {
                                  backgroundColor: primaryColor,
                                  color: textColor,
                                  fontSize: `${fontSizePx}px`,
                                }
                              : {
                                  fontSize: `${fontSizePx}px`,
                                }
                          }
                          className={`relative flex w-fit max-w-[min(86%,65ch)] flex-col items-start gap-2 whitespace-pre-wrap break-words rounded-[var(--cb-radius-bubble,18px)] px-4 py-3 text-left leading-[1.55] antialiased ${
                            isUser
                              ? 'shadow-[0_2px_8px_rgba(15,23,42,0.08)]'
                              : isDark
                                ? 'bg-zinc-900 text-zinc-100 ring-1 ring-white/[0.06]'
                                : 'bg-white text-zinc-900 shadow-[0_2px_10px_rgba(15,23,42,0.04)] ring-1 ring-black/[0.04]'
                          }`}
                        >
                          {renderMessageTextWithLinks(
                            msg.content,
                            resolvedLinkColor,
                            isUser,
                            !isUser && msg.id !== streamingMessageId
                              ? msg.productImages
                              : undefined
                          )}
                        </div>
                        {isUser && avatarSrc && (
                          <img
                            src={avatarSrc}
                            alt="User"
                            className="size-7 shrink-0 rounded-full object-cover shadow-sm"
                          />
                        )}
                      </div>

                      {!isUser &&
                        msg.productImages &&
                        msg.productImages.length > 0 &&
                        msg.id !== streamingMessageId && (
                          <div
                            className={`mt-2 grid gap-2 max-w-[min(92%,380px)] ${
                              msg.productImages.length > 1 ? 'grid-cols-2' : 'grid-cols-1'
                            }`}
                          >
                            {msg.productImages.map((item, imgIdx) => (
                              <div
                                key={`${msg.id}_pimg_${item.productId || imgIdx}`}
                                className={`group overflow-hidden rounded-xl border transition-colors ${
                                  isDark
                                    ? 'border-zinc-700 bg-zinc-900 text-zinc-100'
                                    : 'border-zinc-200 bg-white text-zinc-900'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => setPreviewProductImage(item)}
                                  className={`relative block w-full overflow-hidden text-left focus:outline-none ${
                                    isDark ? 'bg-zinc-950' : 'bg-zinc-100'
                                  }`}
                                  aria-label={`View image of ${item.name}`}
                                >
                                  <img
                                    src={item.imageUrl}
                                    alt={item.name}
                                    className={`w-full object-cover transition-transform duration-200 group-hover:scale-[1.02] ${
                                      msg.productImages && msg.productImages.length > 1
                                        ? 'h-32'
                                        : 'max-h-56'
                                    }`}
                                  />
                                  <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-md bg-black/55 text-white opacity-0 transition-opacity group-hover:opacity-100">
                                    <Maximize2 className="size-3.5" />
                                  </span>
                                </button>
                                <div className="p-2.5">
                                  <div className="flex items-start justify-between gap-2">
                                    <p className="text-xs font-semibold leading-snug line-clamp-2">
                                      {item.name}
                                    </p>
                                    {isSafeHttpUrl(item.imageUrl) && (
                                      <a
                                        href={item.imageUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label={`Open full image for ${item.name}`}
                                        className={`shrink-0 rounded p-0.5 transition-colors ${
                                          isDark
                                            ? 'text-zinc-400 hover:text-zinc-200'
                                            : 'text-zinc-400 hover:text-zinc-700'
                                        }`}
                                      >
                                        <ExternalLink className="size-3.5" />
                                      </a>
                                    )}
                                  </div>
                                  {(item.priceText || typeof item.inStock === 'boolean') && (
                                    <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[11px]">
                                      {item.priceText ? (
                                        <span className="font-semibold tabular-nums">
                                          {item.priceText}
                                        </span>
                                      ) : (
                                        <span />
                                      )}
                                      {typeof item.inStock === 'boolean' && (
                                        <span
                                          className={
                                            item.inStock
                                              ? 'font-medium text-emerald-600 dark:text-emerald-400'
                                              : 'font-medium text-rose-500'
                                          }
                                        >
                                          {item.inStock ? 'In Stock' : 'Out of Stock'}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                  {item.sku && (
                                    <p
                                      className={`mt-0.5 text-[10px] font-mono ${
                                        isDark ? 'text-zinc-400' : 'text-zinc-500'
                                      }`}
                                    >
                                      SKU: {item.sku}
                                    </p>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                      {!isUser && msg.bookingConfirmation && msg.id !== streamingMessageId && (
                        <div
                          className={`mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                            isDark
                              ? 'border-emerald-800/70 bg-emerald-950/35 text-emerald-200'
                              : 'border-emerald-200 bg-emerald-50/75 text-emerald-900'
                          }`}
                        >
                          <div className="flex items-center gap-2 font-medium">
                            <Check className="size-3.5 shrink-0 text-emerald-600" />
                            <span>
                              Booked {msg.bookingConfirmation.eventTypeName} ·{' '}
                              {msg.bookingConfirmation.friendlyTime}
                            </span>
                          </div>
                          {(msg.bookingConfirmation.rescheduleUrl ||
                            msg.bookingConfirmation.cancelUrl) && (
                            <div className="flex items-center gap-2 text-[11px] font-semibold">
                              {msg.bookingConfirmation.rescheduleUrl && (
                                <a
                                  href={msg.bookingConfirmation.rescheduleUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="underline hover:opacity-80"
                                >
                                  Reschedule
                                </a>
                              )}
                              {msg.bookingConfirmation.cancelUrl && (
                                <a
                                  href={msg.bookingConfirmation.cancelUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="underline hover:opacity-80"
                                >
                                  Cancel
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {!isUser &&
                        msg.bookingUrl &&
                        msg.id !== streamingMessageId &&
                        !msg.bookingConfirmation &&
                        (/calendly\.com/i.test(msg.bookingUrl) ? (
                          <button
                            type="button"
                            onClick={() =>
                              setInlineEmbedDrawer({
                                open: true,
                                url: msg.bookingUrl || '',
                              })
                            }
                            style={{
                              borderColor: primaryColor,
                              color: isDark ? '#FFFFFF' : primaryColor,
                            }}
                            className={`mt-1.5 inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                              isDark
                                ? 'bg-zinc-900 hover:bg-zinc-800'
                                : 'bg-white hover:bg-zinc-50'
                            }`}
                          >
                            <Calendar className="size-3.5" />
                            <span>
                              {cfg?.chatMessage?.scheduleAppointment?.trim() ||
                                'Schedule on Calendly'}
                            </span>
                            <ExternalLink className="size-3 opacity-75" />
                          </button>
                        ) : (
                          <a
                            href={msg.bookingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              borderColor: primaryColor,
                              color: isDark ? '#FFFFFF' : primaryColor,
                            }}
                            className={`mt-1.5 inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                              isDark
                                ? 'bg-zinc-900 hover:bg-zinc-800'
                                : 'bg-white hover:bg-zinc-50'
                            }`}
                          >
                            <Calendar className="size-3.5" />
                            <span>
                              {cfg?.chatMessage?.scheduleAppointment?.trim() ||
                                'Schedule an Appointment'}
                            </span>
                            <ExternalLink className="size-3 opacity-75" />
                          </a>
                        ))}

                      {!isUser && msg.supportNotice?.sent && (
                        <div className="mt-1 inline-flex items-center gap-1.5 px-1 text-[11px] font-medium text-emerald-600">
                          <Check className="size-3" />
                          <span>
                            Support team notified
                            {msg.supportNotice.visitorEmail
                              ? ` (${msg.supportNotice.visitorEmail})`
                              : ''}
                          </span>
                        </div>
                      )}

                      {!isUser &&
                        !hideSources &&
                        msg.id !== 'welcome' &&
                        msg.id !== streamingMessageId &&
                        Array.isArray(msg.sources) &&
                        msg.sources.length > 0 && (
                          <div
                            className={`mt-1.5 flex max-w-[min(86%,65ch)] flex-wrap items-center gap-1.5 ${
                              avatarSrc ? 'pl-9' : ''
                            }`}
                          >
                            <span
                              className={`text-[11px] font-medium ${
                                isDark ? 'text-zinc-400' : 'text-zinc-500'
                              }`}
                            >
                              Sources:
                            </span>
                            {msg.sources.map((rawSource, sIdx) => {
                              const source = rawSource.trim();
                              if (!source) return null;
                              const isUrl = isSafeHttpUrl(source);
                              let displayLabel = source;
                              if (isUrl) {
                                try {
                                  const parsed = new URL(source);
                                  const path =
                                    parsed.pathname && parsed.pathname !== '/'
                                      ? parsed.pathname.replace(/\/+$/, '')
                                      : '';
                                  displayLabel = `${parsed.hostname.replace(/^www\./, '')}${path}`;
                                } catch {
                                  displayLabel = source;
                                }
                              }
                              const pillClasses = `inline-flex max-w-[240px] items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                                isDark
                                  ? 'border-zinc-800 bg-zinc-900 text-zinc-300'
                                  : 'border-black/[0.06] bg-white text-zinc-600 shadow-2xs'
                              }`;

                              if (isUrl) {
                                return (
                                  <a
                                    key={`${msg.id}_src_${sIdx}`}
                                    href={source}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title={source}
                                    className={`${pillClasses} ${
                                      isDark
                                        ? 'hover:border-zinc-600 hover:text-white'
                                        : 'hover:border-zinc-300 hover:text-zinc-900'
                                    }`}
                                  >
                                    <span className="truncate">{displayLabel}</span>
                                    <ExternalLink className="size-3 shrink-0 opacity-65" />
                                  </a>
                                );
                              }

                              return (
                                <span
                                  key={`${msg.id}_src_${sIdx}`}
                                  title={source}
                                  className={pillClasses}
                                >
                                  <FileText className="size-3 shrink-0 opacity-65" />
                                  <span className="truncate">{displayLabel}</span>
                                </span>
                              );
                            })}
                          </div>
                        )}

                      {!isUser &&
                        msg.id !== 'welcome' &&
                        msg.id !== streamingMessageId &&
                        (!hideFeedbackButtons || emailConversationToVisitor) && (
                          <div className="mt-1 flex flex-col gap-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {!hideFeedbackButtons && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleFeedback(msg.id, 'up')}
                                    aria-label="Helpful"
                                    className={`rounded p-1 transition-colors ${
                                      msg.feedback === 'up'
                                        ? 'text-green-600'
                                        : isDark
                                          ? 'text-zinc-500 hover:text-zinc-300'
                                          : 'text-zinc-400 hover:text-zinc-700'
                                    }`}
                                  >
                                    <ThumbsUp className="size-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleFeedback(msg.id, 'down')}
                                    aria-label="Not helpful"
                                    className={`rounded p-1 transition-colors ${
                                      msg.feedback === 'down'
                                        ? 'text-red-500'
                                        : isDark
                                          ? 'text-zinc-500 hover:text-zinc-300'
                                          : 'text-zinc-400 hover:text-zinc-700'
                                    }`}
                                  >
                                    <ThumbsDown className="size-3.5" />
                                  </button>
                                </>
                              )}

                              {emailConversationToVisitor && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOpenEmailTranscriptPrompt(msg.id)
                                  }
                                  className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium transition-colors ${
                                    isDark
                                      ? 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                                      : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800'
                                  }`}
                                >
                                  <Mail className="size-3" />
                                  Email me this conversation
                                </button>
                              )}
                            </div>

                            {emailConversationToVisitor &&
                              emailPromptMsgId === msg.id && (
                                <form
                                  onSubmit={handleSendTranscriptEmail}
                                  className={`w-full max-w-[290px] rounded-xl border p-2.5 shadow-sm ${
                                    isDark
                                      ? 'border-zinc-700 bg-zinc-900 text-zinc-100'
                                      : 'border-zinc-200 bg-white text-zinc-900'
                                  }`}
                                >
                                  <div className="mb-1.5 flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-semibold">
                                      Email transcript
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => setEmailPromptMsgId(null)}
                                      aria-label="Close email transcript form"
                                      className={`rounded p-0.5 transition-colors ${
                                        isDark
                                          ? 'text-zinc-400 hover:text-zinc-200'
                                          : 'text-zinc-400 hover:text-zinc-700'
                                      }`}
                                    >
                                      <X className="size-3.5" />
                                    </button>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      type="email"
                                      required
                                      value={transcriptEmailInput}
                                      onChange={(e) =>
                                        setTranscriptEmailInput(e.target.value)
                                      }
                                      disabled={
                                        sendingTranscriptEmail ||
                                        transcriptEmailSentCount >= 3
                                      }
                                      placeholder="you@example.com"
                                      className={`min-w-0 flex-1 rounded-lg border px-2.5 py-1.5 text-xs outline-none ${
                                        isDark
                                          ? 'border-zinc-700 bg-zinc-800 text-zinc-100 placeholder:text-zinc-500'
                                          : 'border-zinc-200 bg-zinc-50 text-zinc-900 placeholder:text-zinc-400'
                                      }`}
                                    />
                                    <button
                                      type="submit"
                                      disabled={
                                        sendingTranscriptEmail ||
                                        transcriptEmailSentCount >= 3
                                      }
                                      style={{
                                        backgroundColor: primaryColor,
                                        color: textColor,
                                      }}
                                      className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium disabled:opacity-50"
                                    >
                                      {sendingTranscriptEmail ? 'Sending...' : 'Send'}
                                    </button>
                                  </div>
                                  {transcriptEmailStatus && (
                                    <p
                                      className={`mt-1.5 text-[11px] ${
                                        transcriptEmailStatus.type === 'success'
                                          ? 'text-emerald-600'
                                          : 'text-rose-500'
                                      }`}
                                    >
                                      {transcriptEmailStatus.text}
                                    </p>
                                  )}
                                </form>
                              )}
                          </div>
                        )}
                    </div>
                  );
                })}

                {sending && !streamingMessageId && (
                  <div className="flex w-full items-end gap-2">
                    {(isEscalated ? agentIconSrc || botIconSrc : botIconSrc) && (
                      <img
                        src={isEscalated ? agentIconSrc || botIconSrc : botIconSrc}
                        alt={agent.name}
                        className="size-7 shrink-0 rounded-full object-cover shadow-sm"
                      />
                    )}
                    <div
                      role="status"
                      aria-label="Generating response"
                      className={`flex items-center gap-1.5 rounded-[var(--cb-radius-bubble,18px)] px-4 py-3.5 ${
                        isDark
                          ? 'bg-zinc-900 text-zinc-300 ring-1 ring-white/[0.06]'
                          : 'bg-white text-zinc-500 shadow-[0_2px_10px_rgba(15,23,42,0.04)] ring-1 ring-black/[0.04]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="size-1.5 rounded-full bg-current animate-bounce"
                        style={{ animationDelay: '0ms' }}
                      />
                      <span
                        aria-hidden="true"
                        className="size-1.5 rounded-full bg-current animate-bounce"
                        style={{ animationDelay: '150ms' }}
                      />
                      <span
                        aria-hidden="true"
                        className="size-1.5 rounded-full bg-current animate-bounce"
                        style={{ animationDelay: '300ms' }}
                      />
                    </div>
                  </div>
                )}

                {notice && (
                  <div className="w-full rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs text-rose-600 ring-1 ring-rose-200/70">
                    {notice}
                  </div>
                )}

                {(activeChips.length > 0 || isEscalated) && (
                  <div className="mt-auto w-full pt-3 pb-1">
                    <div
                      className={
                        !hasUserMessages
                          ? 'flex w-full flex-col gap-2'
                          : 'flex w-full flex-wrap items-center justify-start gap-2'
                      }
                    >
                      {isEscalated && (
                        <button
                          type="button"
                          data-suggested-message="true"
                          onClick={() => void handleResumeAi()}
                          style={{
                            ['--button-hover-bg' as string]: primaryColor,
                            ['--button-hover-textColor' as string]: textColor,
                            ['--button-hover-border' as string]: primaryColor,
                          }}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-3.5 py-2 text-left text-[13px] font-medium transition-all whitespace-normal break-words hover:border-[var(--button-hover-border)] hover:bg-[var(--button-hover-bg)] hover:text-[var(--button-hover-textColor)] ${
                            isDark
                              ? 'border-zinc-700 bg-zinc-900 text-zinc-100'
                              : 'border-zinc-200/80 bg-white text-zinc-800 shadow-[0_1px_4px_rgba(15,23,42,0.05)]'
                          }`}
                        >
                          <span>
                            {cfg?.chatMessage?.continueWithAI?.trim() ||
                              '🤖 Continue with AI'}
                          </span>
                        </button>
                      )}
                      {activeChips.map((chip) => {
                        const isStarterCard = !hasUserMessages;
                        const chipClassName = isStarterCard
                          ? `group/chip flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left text-[13.5px] font-medium transition-all whitespace-normal break-words hover:border-[var(--button-hover-border)] hover:bg-[var(--button-hover-bg)] hover:text-[var(--button-hover-textColor)] ${
                              isDark
                                ? 'border-zinc-800 bg-zinc-900 text-zinc-100'
                                : 'border-black/[0.04] bg-white text-zinc-800 shadow-[0_2px_8px_rgba(15,23,42,0.04)] hover:shadow-[0_4px_14px_rgba(15,23,42,0.07)]'
                            }`
                          : `inline-flex max-w-[40ch] cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3.5 py-2 text-left text-[13px] font-medium transition-all whitespace-normal break-words hover:border-[var(--button-hover-border)] hover:bg-[var(--button-hover-bg)] hover:text-[var(--button-hover-textColor)] ${
                              isDark
                                ? 'border-zinc-700 bg-zinc-900 text-zinc-100'
                                : 'border-zinc-200/80 bg-white text-zinc-800 shadow-[0_1px_4px_rgba(15,23,42,0.05)]'
                            }`;
                        const chipStyle = {
                          ['--button-hover-bg' as string]: primaryColor,
                          ['--button-hover-textColor' as string]: textColor,
                          ['--button-hover-border' as string]: primaryColor,
                        };

                        if (chip.actionType === 'link') {
                          return (
                            <a
                              key={chip.id}
                              href={normalizeExternalUrl(chip.value || chip.label)}
                              target="_blank"
                              rel="noopener noreferrer"
                              data-suggested-message="true"
                              dir="auto"
                              aria-label={chip.label}
                              title={chip.value || chip.label}
                              style={chipStyle}
                              className={chipClassName}
                            >
                              <span>{chip.label}</span>
                              <ExternalLink className="size-3.5 shrink-0 opacity-65" />
                            </a>
                          );
                        }

                        if (chip.actionType === 'escalate') {
                          return (
                            <button
                              key={chip.id}
                              type="button"
                              data-suggested-message="true"
                              dir="auto"
                              aria-label={chip.label}
                              title={chip.label}
                              onClick={() => handleEscalateAction(chip)}
                              style={chipStyle}
                              className={chipClassName}
                            >
                              <span className="inline-flex items-center gap-2">
                                <LifeBuoy className="size-3.5 shrink-0 opacity-75" />
                                <span>{chip.label}</span>
                              </span>
                              {isStarterCard && (
                                <ChevronRight className="size-4 shrink-0 opacity-50 transition-transform group-hover/chip:translate-x-0.5" />
                              )}
                            </button>
                          );
                        }

                        return (
                          <button
                            key={chip.id}
                            type="button"
                            data-suggested-message="true"
                            dir="auto"
                            aria-label={chip.label}
                            title={chip.value || chip.label}
                            onClick={() =>
                              void submitMessageText(chip.value || chip.label)
                            }
                            style={chipStyle}
                            className={chipClassName}
                          >
                            <span>{chip.label}</span>
                            {isStarterCard && (
                              <ChevronRight className="size-4 shrink-0 opacity-45 transition-transform group-hover/chip:translate-x-0.5" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                {showInChatForm && renderLeadFormCard(false)}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Bottom Composer & Footer */}
      {resolvedTab === 'chat' && (
        <div
          className={`relative z-50 flex shrink-0 flex-col justify-end border-t px-3 pt-2.5 pb-2.5 sm:px-4 ${
            isDark
              ? 'border-zinc-800/80 bg-zinc-950'
              : 'border-zinc-200/70 bg-white'
          }`}
        >
          {/* Dismissible Disclaimer / Terms Banner */}
          {showBanner && (
            <div
              role="status"
              aria-live="polite"
              className={`mb-2.5 flex items-start gap-2 rounded-xl border px-3 py-2 text-[12px] leading-relaxed ${
                isDark
                  ? 'border-zinc-800 bg-zinc-900 text-zinc-300'
                  : 'border-zinc-200/80 bg-[#f5f6f8] text-zinc-600'
              }`}
            >
              <div
                tabIndex={0}
                dir="auto"
                className="max-h-[14vh] flex-1 overflow-y-auto overflow-x-hidden whitespace-pre-wrap break-words font-normal outline-none [&_p]:m-0 [@media(max-height:400px)]:max-h-14"
              >
                {requireTermsAcceptance ? (
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={termsAccepted}
                      onChange={(e) => setTermsAccepted(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
                    />
                    <span>
                      {disclaimerText ? (
                        disclaimerText
                      ) : (
                        <>
                          By chatting, you agree to our{' '}
                          <a
                            rel="noopener noreferrer nofollow"
                            style={{ color: resolvedLinkColor }}
                            className="cursor-pointer underline"
                            href="/docs/legal/privacy"
                            target="_blank"
                          >
                            <u>privacy policy</u>
                          </a>
                          .
                        </>
                      )}
                    </span>
                  </label>
                ) : disclaimerText ? (
                  <p>{disclaimerText}</p>
                ) : (
                  <p>
                    By chatting, you agree to our{' '}
                    <a
                      rel="noopener noreferrer nofollow"
                      style={{ color: resolvedLinkColor }}
                      className="cursor-pointer underline"
                      href="/docs/legal/privacy"
                      target="_blank"
                    >
                      <u>privacy policy</u>
                    </a>
                    .
                  </p>
                )}
              </div>
              {!requireTermsAcceptance && (
                <button
                  type="button"
                  aria-label="Dismiss"
                  onClick={() => setDisclaimerDismissed(true)}
                  className={`mt-0.5 flex shrink-0 rounded p-0.5 transition-colors ${
                    isDark
                      ? 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                      : 'text-zinc-400 hover:bg-zinc-200/60 hover:text-zinc-700'
                  }`}
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          {/* Rounded Composer Input Box */}
          <div className="relative z-20 flex flex-col gap-2">
            {attachedFiles.length > 0 && (
              <div className="flex flex-wrap gap-1.5 px-1">
                {attachedFiles.map((fileName) => (
                  <span
                    key={fileName}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs ${
                      isDark
                        ? 'border-zinc-700 bg-zinc-900 text-zinc-200'
                        : 'border-zinc-200 bg-zinc-50 text-zinc-700'
                    }`}
                  >
                    <span className="max-w-[160px] truncate">{fileName}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${fileName}`}
                      onClick={() =>
                        setAttachedFiles((prev) =>
                          prev.filter((name) => name !== fileName)
                        )
                      }
                      className="opacity-60 hover:opacity-100"
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <form
              onSubmit={handleSendMessage}
              className={`flex flex-col gap-1.5 overflow-clip rounded-[var(--cb-radius-input,20px)] border px-2.5 py-2 shadow-[0_2px_10px_rgba(15,23,42,0.05)] transition-all ${
                isDark
                  ? 'border-zinc-700 bg-zinc-900 focus-within:border-zinc-500'
                  : 'border-zinc-200/90 bg-white focus-within:border-[var(--chat-accent-color)] focus-within:ring-2 focus-within:ring-[var(--chat-accent-color)]/15'
              }`}
            >
              {dictating ? (
                <div>
                  <div
                    className={`flex flex-1 items-center gap-2 ${
                      isDark ? 'text-zinc-400' : 'text-zinc-500'
                    }`}
                  >
                    <button
                      type="button"
                      aria-label="Cancel recording"
                      data-dictation-cancel="true"
                      onClick={cancelDictation}
                      className={`isolate flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--cb-radius-control,9999px)] border p-2 text-sm font-medium shadow-sm outline-hidden transition duration-200 ${
                        isDark
                          ? 'border-zinc-700 bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                          : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100'
                      }`}
                    >
                      <X className="size-4" aria-hidden="true" />
                    </button>

                    <div
                      ref={dictationWaveContainerRef}
                      aria-label="Live audio waveform"
                      className="flex h-6 w-full min-w-0 flex-1 items-center justify-center gap-[2px] overflow-hidden"
                    >
                      {dictationBars.map((barHeight, idx) => (
                        <div
                          key={idx}
                          className="w-[2px] shrink-0 rounded-full bg-current transition-[height] duration-75"
                          style={{ height: `${barHeight}px` }}
                        />
                      ))}
                    </div>

                    <button
                      type="button"
                      aria-label="Finish recording"
                      onClick={finishDictation}
                      style={{
                        backgroundColor: primaryColor,
                        color: textColor,
                      }}
                      className="isolate flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--cb-radius-control,9999px)] border-none p-2 text-sm font-medium shadow-sm outline-hidden transition duration-200 hover:opacity-90"
                    >
                      <Check className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-row items-center gap-1">
                  <div className="flex flex-row gap-0.5 self-end">
                    <button
                      type="button"
                      aria-label="Add attachments"
                      onClick={() => fileInputRef.current?.click()}
                      className={`flex h-8 w-8 items-center justify-center rounded-[var(--cb-radius-control,9999px)] bg-transparent p-1.5 shadow-none transition duration-200 ${
                        isDark
                          ? 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                          : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900'
                      }`}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        color="currentColor"
                        aria-hidden="true"
                        className="h-[18px] w-[18px]"
                      >
                        <path
                          d="M12 3C10.3431 3 9 4.34315 9 6V8C9 8.55228 8.55228 9 8 9C7.44772 9 7 8.55228 7 8V6C7 3.23858 9.23858 1 12 1C14.7614 1 17 3.23858 17 6V18C17 20.7614 14.7614 23 12 23C9.23858 23 7 20.7614 7 18V13.5C7 11.567 8.567 10 10.5 10C12.433 10 14 11.567 14 13.5V16C14 16.5523 13.5523 17 13 17C12.4477 17 12 16.5523 12 16V13.5C12 12.6716 11.3284 12 10.5 12C9.67157 12 9 12.6716 9 13.5V18C9 19.6569 10.3431 21 12 21C13.6569 21 15 19.6569 15 18V6C15 4.34315 13.6569 3 12 3Z"
                          fill="currentColor"
                          fillRule="evenodd"
                        />
                      </svg>
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      className="hidden"
                      accept=".pdf,.jpg,.jpeg,.png"
                      multiple
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []).map((f) => f.name);
                        if (files.length > 0) {
                          setAttachedFiles((prev) =>
                            Array.from(new Set([...prev, ...files]))
                          );
                        }
                        e.target.value = '';
                      }}
                    />
                  </div>

                  <div className="relative min-w-0 flex-1">
                    <textarea
                      ref={textareaRef}
                      id="message"
                      name="message"
                      data-testid="chat-input"
                      dir="auto"
                      aria-label={placeholderText}
                      maxLength={8000}
                      rows={1}
                      tabIndex={0}
                      placeholder={
                        preChatMode === 'MANDATORY' && hasAnyLeadField && !leadSubmitted
                          ? leadFormCfg?.disabledPlaceholder ||
                            'Please complete the form above to continue...'
                          : placeholderText
                      }
                      enterKeyHint="enter"
                      disabled={
                        sending ||
                        (requireTermsAcceptance && !termsAccepted) ||
                        (preChatMode === 'MANDATORY' && hasAnyLeadField && !leadSubmitted)
                      }
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          if (canSend) {
                            void submitMessageText(inputValue);
                          }
                        }
                      }}
                      className={`field-sizing-content flex max-h-36 min-h-[24px] w-full resize-none overflow-y-auto rounded-none border-0 bg-transparent px-1.5 py-1 font-sans text-[14px] leading-6 outline-none focus-visible:ring-0 focus-visible:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-50 ${
                        isDark
                          ? 'text-zinc-100 placeholder:text-zinc-500'
                          : 'text-zinc-900 placeholder:text-zinc-400'
                      }`}
                    />
                  </div>

                  <div className="flex flex-row gap-1 self-end">
                    <button
                      type="button"
                      data-dictation-mic=""
                      aria-label="Start dictation"
                      onClick={() => void handleDictation()}
                      className={`relative flex h-8 w-8 items-center justify-center rounded-[var(--cb-radius-control,9999px)] bg-transparent p-1.5 shadow-none transition duration-200 ${
                        isDark
                          ? 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                          : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900'
                      }`}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        color="currentColor"
                        aria-hidden="true"
                        className="h-[18px] w-[18px]"
                      >
                        <path
                          d="M17 7V11C17 13.7614 14.7614 16 12 16C9.23858 16 7 13.7614 7 11V7C7 4.23858 9.23858 2 12 2C14.7614 2 17 4.23858 17 7Z"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.5"
                        />
                        <path
                          d="M20 11C20 15.4183 16.4183 19 12 19M12 19C7.58172 19 4 15.4183 4 11M12 19V22M12 22H14.5M12 22H9.5"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.5"
                        />
                      </svg>
                    </button>

                    {sending ? (
                      <button
                        type="button"
                        onClick={handleStopGeneration}
                        aria-label="Stop response"
                        title="Stop generating"
                        style={{
                          backgroundColor: primaryColor,
                          color: textColor,
                        }}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full p-1.5 shadow-none transition duration-200 hover:opacity-90"
                      >
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 rounded-[2px] bg-white"
                        />
                      </button>
                    ) : inputValue.trim().length > 0 || attachedFiles.length > 0 ? (
                      <button
                        type="submit"
                        disabled={!canSend}
                        aria-label="Send message"
                        style={{
                          backgroundColor: primaryColor,
                          color: textColor,
                        }}
                        className="flex h-8 w-8 items-center justify-center rounded-[var(--cb-radius-control,9999px)] p-1.5 shadow-none transition duration-200 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-voice-toggle="true"
                        aria-label="Start voice mode"
                        onClick={() => void startVoiceMode()}
                        style={{
                          backgroundColor: primaryColor,
                          color: textColor,
                        }}
                        className="flex h-8 w-8 items-center justify-center rounded-[var(--cb-radius-control,9999px)] p-1.5 shadow-none transition duration-200 hover:opacity-90"
                      >
                        <AudioLines className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </form>
          </div>

          {/* Powered by JWOKTA */}
          <div
            className={`mt-2 flex items-center justify-center gap-1.5 text-[11px] ${
              isDark ? 'text-zinc-500' : 'text-zinc-500'
            }`}
          >
            <BrandMark className="h-3.5 w-3.5" />
            <span>
              Powered by{' '}
              <span
                className={`font-semibold ${
                  isDark ? 'text-zinc-300' : 'text-zinc-800'
                }`}
              >
                JWOKTA
              </span>
            </span>
          </div>
        </div>
      )}
      </>
      )}

      {pendingEscalateChip && (
        <div
          className="absolute inset-0 z-[60] flex items-center justify-center bg-black/45 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPendingEscalateChip(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setPendingEscalateChip(null);
          }}
        >
          <div
            tabIndex={-1}
            role="alertdialog"
            aria-modal="true"
            aria-label="Escalate the chat to human support"
            className={`relative w-full max-w-xs overflow-hidden shadow-xl outline-none mx-auto rounded-xl ${
              isDark ? 'bg-zinc-900 ring-1 ring-zinc-800' : 'bg-white'
            }`}
          >
            <div className="p-6 text-center">
              <img
                className="h-48 w-48 object-cover mx-auto"
                src="https://b-cdn.sitegpt.ai/images/support.svg"
                alt=""
              />
              <p
                className={`text-lg font-bold mt-2 ${
                  isDark ? 'text-zinc-100' : 'gray-900'
                }`}
              >
                {cfg?.chatMessage?.escalationHeading?.trim() ||
                  'Are you sure you want to escalate the chat to human support?'}
              </p>
              <p
                className={`text-sm font-normal mt-2 ${
                  isDark ? 'text-zinc-400' : 'text-gray-600'
                }`}
              >
                {cfg?.chatMessage?.escalationSubHeading?.trim() ||
                  'This conversation will be shared with the human support and they will get back to you as soon as they can.'}
              </p>
              <div className="flex flex-col gap-4 mt-6">
                <button
                  type="button"
                  disabled={escalating}
                  onClick={() => void confirmEscalateAction()}
                  style={{
                    backgroundColor: primaryColor,
                    color: textColor,
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 bg-[var(--chat-color)] text-sm font-semibold text-[var(--chat-text-color)] shadow-sm transition-all duration-150 rounded-xl px-3 py-2.5 hover:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--chat-accent-color)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {escalating
                    ? 'Connecting...'
                    : cfg?.chatMessage?.yesContinue?.trim() || 'Yes, continue'}
                </button>
                <button
                  type="button"
                  disabled={escalating}
                  onClick={() => setPendingEscalateChip(null)}
                  className={`inline-flex w-full items-center justify-center gap-2 text-sm font-semibold shadow-sm ring-1 ring-inset transition-all duration-150 rounded-xl px-3 py-2.5 disabled:cursor-not-allowed disabled:opacity-60 ${
                    isDark
                      ? 'bg-zinc-800 text-zinc-100 ring-zinc-700 hover:bg-zinc-700'
                      : 'bg-white text-gray-900 ring-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {cfg?.chatMessage?.cancel?.trim() || 'Cancel'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {inlineEmbedDrawer.open && (
        <div className="absolute inset-0 z-50 flex flex-col bg-white dark:bg-zinc-900 animate-in fade-in duration-150">
          <div
            style={{ backgroundColor: primaryColor, color: textColor }}
            className="flex items-center justify-between px-4 py-3 shadow-sm"
          >
            <div className="flex items-center gap-2">
              <Calendar className="size-4" />
              <span className="text-xs font-bold">Schedule Appointment</span>
            </div>
            <div className="flex items-center gap-2">
              {inlineEmbedDrawer.url && (
                <a
                  href={inlineEmbedDrawer.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold bg-black/10 hover:bg-black/20 transition-colors"
                >
                  <span>Open in tab</span>
                  <ExternalLink className="size-3" />
                </a>
              )}
              <button
                type="button"
                onClick={() => setInlineEmbedDrawer({ open: false, url: '' })}
                className="grid size-7 place-items-center rounded-full bg-black/10 hover:bg-black/20 transition-colors"
                aria-label="Close calendar"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>
          <div className="relative flex-1 bg-white dark:bg-zinc-950">
            <iframe
              src={inlineEmbedDrawer.url}
              title="Calendly Booking Scheduler"
              className="absolute inset-0 h-full w-full border-0"
              allow="payment"
            />
          </div>
        </div>
      )}

      {previewProductImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={previewProductImage.name}
          onClick={() => setPreviewProductImage(null)}
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-2xl border shadow-2xl ${
              isDark
                ? 'border-zinc-700 bg-zinc-900 text-zinc-100'
                : 'border-zinc-200 bg-white text-zinc-900'
            }`}
          >
            <div className="flex items-center justify-between gap-3 border-b border-black/10 px-4 py-3 dark:border-white/10">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  {previewProductImage.name}
                </p>
                {previewProductImage.priceText && (
                  <p
                    className={`text-xs font-medium ${
                      isDark ? 'text-zinc-400' : 'text-zinc-500'
                    }`}
                  >
                    {previewProductImage.priceText}
                    {typeof previewProductImage.inStock === 'boolean'
                      ? ` · ${previewProductImage.inStock ? 'In Stock' : 'Out of Stock'}`
                      : ''}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {isSafeHttpUrl(previewProductImage.imageUrl) && (
                  <a
                    href={previewProductImage.imageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      isDark
                        ? 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                        : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                    }`}
                  >
                    <span>Open</span>
                    <ExternalLink className="size-3" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewProductImage(null)}
                  aria-label="Close product image preview"
                  className={`grid size-7 place-items-center rounded-full transition-colors ${
                    isDark
                      ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                  }`}
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>
            <div
              className={`flex max-h-[65vh] items-center justify-center overflow-auto p-3 ${
                isDark ? 'bg-zinc-950' : 'bg-zinc-50'
              }`}
            >
              <img
                src={previewProductImage.imageUrl}
                alt={previewProductImage.name}
                className="max-h-[58vh] w-auto max-w-full rounded-lg object-contain"
              />
            </div>
            {previewProductImage.description && (
              <p
                className={`border-t border-black/10 px-4 py-2.5 text-xs leading-relaxed dark:border-white/10 ${
                  isDark ? 'text-zinc-300' : 'text-zinc-600'
                }`}
              >
                {previewProductImage.description}
              </p>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
