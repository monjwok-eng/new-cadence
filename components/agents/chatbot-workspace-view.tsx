'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { WIDGET_SCRIPT_ORIGIN } from '@/lib/widget-origins';
import {
  AnalyticsMetricKey,
  AnalyticsRange,
  computeAnalytics,
  startOfLocalDay,
} from '@/lib/analytics';
import {
  Archive,
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CirclePause,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileEdit,
  Filter,
  Globe,
  Headset,
  Info,
  Lock,
  Mail,
  Menu,
  MessageSquare,
  MoreHorizontal,
  Paperclip,
  PenLine,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Star,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import {
  editEscalationMessage,
  markEscalationRead,
  markEscalationUnread,
  sendHumanAgentReply,
  updateEscalationStatus,
  upsertConversationMeta,
} from '@/lib/services/workspace-service';
import { HubHeaderBar } from '@/components/layout/hub-top-nav';
import { RadialSpinner } from '@/components/ui/brand-loader';
import { FloatingChatbotLauncher } from '@/components/embed/floating-chatbot-launcher';
import { ChatbotIntegrationsView } from '@/components/agents/chatbot-integrations-view';
import { ChatbotLinksView } from '@/components/agents/chatbot-links-view';
import { ChatbotAutoSyncView } from '@/components/agents/chatbot-auto-sync-view';
import { ChatbotSettingsView } from '@/components/agents/chatbot-settings-view';
import { AgentDashboardSkeleton } from '@/components/agents/agent-dashboard-skeleton';
import {
  ChatbotMembersView,
  ChatbotPromptsView,
} from '@/components/agents/chatbot-prompts-and-members';
import { KnowledgeBaseView } from '@/components/knowledge-base/knowledge-base-view';
import { EmbedView } from '@/components/embed/embed-view';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { getModelDisplayLabel } from '@/lib/chatbot-models';
import {
  formatCustomResponseContent,
  getCustomResponseOrigin,
  getCustomResponseOriginLabel,
  getCustomResponseStatus,
  isCustomResponseItem,
  parseCustomResponseContent,
} from '@/lib/custom-responses';
import {
  AgentStatus,
  CallOutcome,
  CallRecord,
  ChatbotWidgetConfig,
  CustomResponseDeliveryMode,
  KnowledgeSource,
  Lead,
  LeadStatus,
  PublicWidgetFeedback,
} from '@/lib/types';

type WorkspaceTab =
  | 'dashboard'
  | 'embed'
  | 'logs'
  | 'analytics'
  | 'leads'
  | 'human-support'
  | 'custom-responses'
  | 'text-snippets'
  | 'links'
  | 'files'
  | 'auto-sync'
  | 'appearance'
  | 'integrations'
  | 'localization'
  | 'personas'
  | 'prompts'
  | 'followup-prompts'
  | 'quick-prompts'
  | 'members'
  | 'settings';

const VALID_TABS: WorkspaceTab[] = [
  'dashboard',
  'embed',
  'logs',
  'analytics',
  'leads',
  'human-support',
  'custom-responses',
  'text-snippets',
  'links',
  'files',
  'auto-sync',
  'appearance',
  'integrations',
  'localization',
  'personas',
  'prompts',
  'followup-prompts',
  'quick-prompts',
  'members',
  'settings',
];

function formatDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s.toString().padStart(2, '0')}s`;
}

function outcomeLabel(status: CallOutcome): string {
  if (status === 'lead_captured') return 'Lead Captured';
  if (status === 'completed') return 'Completed';
  if (status === 'voicemail') return 'Callback Requested';
  return 'Dropped';
}

function StatusDisplay({ status }: { status: AgentStatus }) {
  if (status === 'Active') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Active
      </span>
    );
  }
  if (status === 'Draft') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
        <FileEdit className="h-3.5 w-3.5" />
        Draft
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500">
      <CirclePause className="h-3.5 w-3.5" />
      Inactive
    </span>
  );
}

type QnaStatusFilter = 'all' | 'open' | 'updated';
type QnaOriginType = 'downvoted' | 'manual' | 'marked';

type UnifiedCustomResponseItem =
  | {
      kind: 'source';
      id: string;
      source: KnowledgeSource;
      question: string;
      answer: string;
      mode: CustomResponseDeliveryMode;
      variants: string[];
      originalBotReply?: string;
      origin: QnaOriginType;
      status: 'open' | 'updated';
      updatedAtMs: number;
    }
  | {
      kind: 'feedback';
      id: string;
      feedback: PublicWidgetFeedback;
      question: string;
      answer: string;
      mode: CustomResponseDeliveryMode;
      variants: string[];
      originalBotReply?: string;
      origin: QnaOriginType;
      status: 'open' | 'updated';
      updatedAtMs: number;
    };

function parseVariantsInput(raw: string): string[] {
  return raw
    .split(/[\n|]+/)
    .map((v) => v.trim())
    .filter((v) => v.length > 0)
    .filter((v, idx, arr) => arr.findIndex((x) => x.toLowerCase() === v.toLowerCase()) === idx)
    .slice(0, 12);
}

type LeadFilterMode = 'all' | 'open' | 'archived' | 'starred' | 'not_starred';

function formatLeadRelativeTime(createdAtMs?: number, fallback?: string): string {
  if (!createdAtMs || !Number.isFinite(createdAtMs)) {
    return fallback || 'Just now';
  }
  const diffSec = Math.max(0, Math.floor((Date.now() - createdAtMs) / 1000));
  if (diffSec < 60) return 'just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  return new Date(createdAtMs).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatLeadFullTimestamp(createdAtMs?: number, fallback?: string): string {
  if (!createdAtMs || !Number.isFinite(createdAtMs)) {
    return fallback || 'Just now';
  }
  return new Date(createdAtMs).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

function getLeadAvatarInitials(name?: string): string {
  const clean = (name || '').trim();
  if (!clean) return 'V';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return (parts[0][0] || 'V').toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase() || 'V';
}

const INSTALL_ORIGIN = WIDGET_SCRIPT_ORIGIN;

export function ChatbotWorkspaceView({ agentId }: { agentId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    isLoading,
    knowledgeReady,
    callsReady,
    feedbackReady,
    user,
    firebaseUser,
    activeWorkspace,
    agents,
    calls,
    deleteConversationLog,
    leads,
    knowledgeSources,
    publicWidgetFeedback,
    toggleAgentStatus,
    updateAgent,
    updateLeadStatus,
    updateLead,
    deleteLead,
    deleteAgent,
    addWebsiteOrTextKnowledge,
    updateKnowledgeSource,
    deleteKnowledgeSource,
    resolveWidgetFeedback,
    pushToast,
  } = useApp();

  const tabParam = searchParams.get('tab') as WorkspaceTab | null;
  const activeTab: WorkspaceTab =
    tabParam && VALID_TABS.includes(tabParam) ? tabParam : 'dashboard';

  const showKnowledgeSkeleton = isLoading || !knowledgeReady;
  const showCallsSkeleton = isLoading || !callsReady;
  const showFeedbackSkeleton = isLoading || !callsReady || !feedbackReady;
  const showCustomResponsesSkeleton =
    isLoading || !knowledgeReady || !feedbackReady;

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [chatbotSwitcherOpen, setChatbotSwitcherOpen] = useState(false);
  const [isPageChanging, setIsPageChanging] = useState(false);
  const pageChangeStartedAtRef = useRef<number | null>(null);
  const pageChangeFinishTimerRef = useRef<number | null>(null);
  const pageChangeSafetyTimerRef = useRef<number | null>(null);
  const prevRouteKeyRef = useRef(`${agentId}:${activeTab}`);

  const startPageChange = React.useCallback(() => {
    if (pageChangeFinishTimerRef.current !== null) {
      window.clearTimeout(pageChangeFinishTimerRef.current);
      pageChangeFinishTimerRef.current = null;
    }
    if (pageChangeSafetyTimerRef.current !== null) {
      window.clearTimeout(pageChangeSafetyTimerRef.current);
      pageChangeSafetyTimerRef.current = null;
    }
    pageChangeStartedAtRef.current = Date.now();
    setIsPageChanging(true);
    pageChangeSafetyTimerRef.current = window.setTimeout(() => {
      setIsPageChanging(false);
      pageChangeStartedAtRef.current = null;
      pageChangeSafetyTimerRef.current = null;
    }, 6000);
  }, []);

  const stopPageChange = React.useCallback(() => {
    if (pageChangeStartedAtRef.current === null) return;
    if (pageChangeSafetyTimerRef.current !== null) {
      window.clearTimeout(pageChangeSafetyTimerRef.current);
      pageChangeSafetyTimerRef.current = null;
    }
    const elapsed = Date.now() - pageChangeStartedAtRef.current;
    const remaining = Math.max(0, 420 - elapsed);
    if (pageChangeFinishTimerRef.current !== null) {
      window.clearTimeout(pageChangeFinishTimerRef.current);
    }
    pageChangeFinishTimerRef.current = window.setTimeout(() => {
      setIsPageChanging(false);
      pageChangeStartedAtRef.current = null;
      pageChangeFinishTimerRef.current = null;
    }, remaining);
  }, []);

  useEffect(() => {
    const nextKey = `${agentId}:${activeTab}`;
    if (prevRouteKeyRef.current !== nextKey) {
      prevRouteKeyRef.current = nextKey;
      stopPageChange();
    }
  }, [agentId, activeTab, stopPageChange]);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== '_self') return;
      if (anchor.hasAttribute('download')) return;

      const rawHref = anchor.getAttribute('href');
      if (
        !rawHref ||
        rawHref.startsWith('#') ||
        rawHref.startsWith('mailto:') ||
        rawHref.startsWith('tel:')
      ) {
        return;
      }

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;

      const nextKey = `${url.pathname}${url.search}`;
      const currentKey = `${window.location.pathname}${window.location.search}`;
      if (nextKey === currentKey) return;

      startPageChange();
    };

    const handlePopState = () => {
      startPageChange();
    };

    document.addEventListener('click', handleClick, true);
    window.addEventListener('popstate', handlePopState);
    return () => {
      document.removeEventListener('click', handleClick, true);
      window.removeEventListener('popstate', handlePopState);
      if (pageChangeFinishTimerRef.current !== null) {
        window.clearTimeout(pageChangeFinishTimerRef.current);
      }
      if (pageChangeSafetyTimerRef.current !== null) {
        window.clearTimeout(pageChangeSafetyTimerRef.current);
      }
    };
  }, [startPageChange]);
  const [cyclingStatus, setCyclingStatus] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [selectedCall, setSelectedCall] = useState<CallRecord | null>(null);
  const [chatHistoryTab, setChatHistoryTab] = useState<'Attention' | 'Open' | 'Closed' | 'All'>('Open');
  const [chatSearch, setChatSearch] = useState('');
  const [chatDateRange, setChatDateRange] = useState('All time');
  const [chatDateFrom, setChatDateFrom] = useState('');
  const [chatDateTo, setChatDateTo] = useState('');
  const [chatUserFilterSearch, setChatUserFilterSearch] = useState('');
  const [selectedChatIds, setSelectedChatIds] = useState<string[]>([]);
  const [chatFilters, setChatFilters] = useState<{
    sources: string[];
    readStatus: string[];
    escalations: string[];
    importance: string[];
    userInfo: string[];
    models: string[];
  }>({
    sources: [],
    readStatus: [],
    escalations: [],
    importance: [],
    userInfo: [],
    models: [],
  });
  const [chatTitleOverrides, setChatTitleOverrides] = useState<Record<string, string>>({});
  const [editingChatId, setEditingChatId] = useState<string | null>(null);
  const [editingChatTitle, setEditingChatTitle] = useState('');
  const [chatTagsById, setChatTagsById] = useState<Record<string, string[]>>({});
  const [chatTagPopoverOpen, setChatTagPopoverOpen] = useState(false);
  const [chatNewTag, setChatNewTag] = useState('');
  const [chatImportantOverrides, setChatImportantOverrides] = useState<Record<string, boolean>>({});
  const [chatLockedOverrides, setChatLockedOverrides] = useState<Record<string, boolean>>({});
  const [chatBlockedOverrides, setChatBlockedOverrides] = useState<Record<string, boolean>>({});
  const [chatSystemEventsById, setChatSystemEventsById] = useState<
    Record<string, Array<{ id: string; text: string; createdAtMs: number }>>
  >({});
  const [chatDeletedIds, setChatDeletedIds] = useState<string[]>([]);
  const [chatMoreMenuOpen, setChatMoreMenuOpen] = useState(false);
  const [chatDetailsOpen, setChatDetailsOpen] = useState(false);
  const [detailsTagInputOpen, setDetailsTagInputOpen] = useState(false);
  const [editingDetailsTitle, setEditingDetailsTitle] = useState(false);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingMsgText, setEditingMsgText] = useState('');
  const [savingEditedMsg, setSavingEditedMsg] = useState(false);
  const [replyAttachments, setReplyAttachments] = useState<File[]>([]);
  const replyFileInputRef = useRef<HTMLInputElement | null>(null);
  const [humanReplyText, setHumanReplyText] = useState('');
  const [sendingHumanReply, setSendingHumanReply] = useState(false);
  const [updatingEscalationStatus, setUpdatingEscalationStatus] = useState(false);
  const [deletingConversation, setDeletingConversation] = useState(false);
  const [conversationDeleteIds, setConversationDeleteIds] = useState<string[]>([]);
  const appOrigin = INSTALL_ORIGIN;
  const [pagesInfoOpen, setPagesInfoOpen] = useState(false);
  const [appearanceDraft, setAppearanceDraft] = useState<
    (Partial<ChatbotWidgetConfig> & { name?: string; welcomeMessage?: string }) | null
  >(null);
  const [textDraftState, setTextDraftState] = useState<{
    key: string;
    value: string;
  } | null>(null);
  const [savingTextSnippet, setSavingTextSnippet] = useState(false);
  const [textTutorialOpen, setTextTutorialOpen] = useState(false);
  const [qnaStatusFilter, setQnaStatusFilter] = useState<QnaStatusFilter>('all');
  const [qnaTypeFilters, setQnaTypeFilters] = useState<
    Record<QnaOriginType, boolean>
  >({
    downvoted: true,
    manual: true,
    marked: true,
  });
  const [qnaStatusMenuOpen, setQnaStatusMenuOpen] = useState(false);
  const [qnaFilterMenuOpen, setQnaFilterMenuOpen] = useState(false);
  const [selectedQnaId, setSelectedQnaId] = useState<string | null>(null);
  const [qnaEditState, setQnaEditState] = useState<{
    key: string;
    question: string;
    answer: string;
    mode: CustomResponseDeliveryMode;
    variantsText: string;
  } | null>(null);
  const [savingQna, setSavingQna] = useState(false);
  const [deletingQnaId, setDeletingQnaId] = useState<string | null>(null);
  const [qnaAddModalOpen, setQnaAddModalOpen] = useState(false);
  const [qnaNewQuestion, setQnaNewQuestion] = useState('');
  const [qnaNewAnswer, setQnaNewAnswer] = useState('');
  const [qnaNewMode, setQnaNewMode] = useState<CustomResponseDeliveryMode>('exact');
  const [qnaNewVariants, setQnaNewVariants] = useState('');
  const [qnaAddOrigin, setQnaAddOrigin] = useState<'manual' | 'marked'>('manual');
  const [qnaFlaggedBotReply, setQnaFlaggedBotReply] = useState<string | undefined>(undefined);
  const [qnaTutorialOpen, setQnaTutorialOpen] = useState(false);
  const [leadsSubTab, setLeadsSubTab] = useState<
    'overview' | 'settings' | 'human-support'
  >('overview');
  const [leadsSearch, setLeadsSearch] = useState('');
  const [leadFilter, setLeadFilter] = useState<LeadFilterMode>('open');
  const [leadFilterMenuOpen, setLeadFilterMenuOpen] = useState(false);
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [viewingLead, setViewingLead] = useState<Lead | null>(null);
  const [leadRowMenuId, setLeadRowMenuId] = useState<string | null>(null);
  const [deletingLeadTarget, setDeletingLeadTarget] = useState<Lead | null>(null);
  const [deletingLeadAction, setDeletingLeadAction] = useState(false);
  const [leadSettingsDraft, setLeadSettingsDraft] = useState<{
    key: string;
    enabled: boolean;
    nameField: 'required' | 'optional' | 'off';
    emailField: 'required' | 'optional' | 'off';
    phoneField: 'required' | 'optional' | 'off';
    preChatCollect: 'MANDATORY' | 'OPTIONAL' | 'DO_NOT_COLLECT';
    industryTemplate: string;
    trigger: 'intent' | 'unable_to_answer' | 'after_x_messages';
    messageCountTrigger: number;
    customTriggerKeywords: string;
    customFields: {
      id: string;
      label: string;
      type: 'text' | 'email' | 'phone' | 'textarea';
      required: boolean;
    }[];
    bookingEnabled: boolean;
    bookingLink: string;
    notificationsEnabled: boolean;
    notifyEverySubmission: boolean;
    notificationEmails: string[];
    autoEscalate: boolean;
  } | null>(null);
  const [newNotificationEmail, setNewNotificationEmail] = useState('');
  const [showAddCustomFieldForm, setShowAddCustomFieldForm] = useState(false);
  const [newCustomFieldLabel, setNewCustomFieldLabel] = useState('');
  const [newCustomFieldType, setNewCustomFieldType] = useState<
    'text' | 'email' | 'phone' | 'textarea'
  >('text');
  const [newCustomFieldRequired, setNewCustomFieldRequired] = useState(false);
  const [humanSupportDraft, setHumanSupportDraft] = useState<{
    key: string;
    enabled: boolean;
    showEscalationButtons: boolean;
    replaceOtherSuggestions: boolean;
    positiveFeedbackPrompt: string;
    requestHumanSupportPrompt: string;
    humanSupportConfirmationMessage: string;
    escalationPolicy: string;
    escalationNotificationsEnabled: boolean;
    escalationEmails: string[];
    newConversationNotificationsEnabled: boolean;
    newConversationNotificationEmails: string[];
  } | null>(null);
  const [newEscalationEmail, setNewEscalationEmail] = useState('');
  const [newConvNotificationEmail, setNewConvNotificationEmail] = useState('');
  const [savingLeadsConfig, setSavingLeadsConfig] = useState(false);
  const [analyticsNowDayStart, setAnalyticsNowDayStart] = useState<number>(() =>
    startOfLocalDay(Date.now())
  );
  const [analyticsRange, setAnalyticsRange] = useState<AnalyticsRange>(30);
  const [analyticsChartMetric, setAnalyticsChartMetric] =
    useState<AnalyticsMetricKey>('conversations');
  const [hoveredAnalyticsBarIdx, setHoveredAnalyticsBarIdx] = useState<
    number | null
  >(null);
  const [analyticsTopics, setAnalyticsTopics] = useState<string[]>([]);
  const [analyticsTopicInput, setAnalyticsTopicInput] = useState('');
  const [analyticsTopicMode, setAnalyticsTopicMode] = useState<'auto' | 'list'>(
    'auto'
  );
  const [analyticsTopicsDirty, setAnalyticsTopicsDirty] = useState(false);
  const [analyticsAnalyzedAt, setAnalyticsAnalyzedAt] = useState<number | null>(
    null
  );
  const [analyticsPrefsLoadedFor, setAnalyticsPrefsLoadedFor] = useState<string | null>(
    null
  );

  useEffect(() => {
    if (!agentId || typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(`jwokta-analytics-topics:${agentId}`);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          topics?: unknown;
          mode?: unknown;
          analyzedAt?: unknown;
        };
        setAnalyticsTopics(
          Array.isArray(parsed.topics)
            ? parsed.topics.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
            : []
        );
        setAnalyticsTopicMode(parsed.mode === 'list' ? 'list' : 'auto');
        setAnalyticsAnalyzedAt(
          typeof parsed.analyzedAt === 'number' && Number.isFinite(parsed.analyzedAt)
            ? parsed.analyzedAt
            : null
        );
      } else {
        setAnalyticsTopics([]);
        setAnalyticsTopicMode('auto');
        setAnalyticsAnalyzedAt(null);
      }
    } catch {
      setAnalyticsTopics([]);
      setAnalyticsTopicMode('auto');
      setAnalyticsAnalyzedAt(null);
    } finally {
      setAnalyticsTopicsDirty(false);
      setAnalyticsPrefsLoadedFor(agentId);
    }
  }, [agentId]);

  useEffect(() => {
    if (!agentId || analyticsPrefsLoadedFor !== agentId || typeof window === 'undefined') {
      return;
    }
    try {
      window.localStorage.setItem(
        `jwokta-analytics-topics:${agentId}`,
        JSON.stringify({
          topics: analyticsTopics,
          mode: analyticsTopicMode,
          analyzedAt: analyticsAnalyzedAt,
        })
      );
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [agentId, analyticsPrefsLoadedFor, analyticsTopics, analyticsTopicMode, analyticsAnalyzedAt]);

  const agent = useMemo(
    () => agents.find((a) => a.id === agentId) || null,
    [agents, agentId]
  );

  const launcherAgent = useMemo(() => {
    if (!agent) return null;
    if (activeTab !== 'appearance' || !appearanceDraft) return agent;
    const { name: draftName, welcomeMessage: draftWelcome, ...draftWidgetFields } =
      appearanceDraft;
    return {
      ...agent,
      name: draftName || agent.name,
      welcomeMessage: draftWelcome ?? agent.welcomeMessage,
      accentColor: draftWidgetFields.brandColor || agent.accentColor,
      widgetPosition:
        draftWidgetFields.iconPosition === 'LEFT'
          ? ('bottom-left' as const)
          : draftWidgetFields.iconPosition === 'RIGHT'
            ? ('bottom-right' as const)
            : agent.widgetPosition,
      widgetTheme:
        draftWidgetFields.enableDarkMode !== undefined
          ? draftWidgetFields.enableDarkMode
            ? ('dark' as const)
            : ('light' as const)
          : agent.widgetTheme,
      widgetConfig: {
        ...agent.widgetConfig,
        ...draftWidgetFields,
      },
    };
  }, [agent, activeTab, appearanceDraft]);

  const agentCalls = useMemo(
    () => calls.filter((c) => c.agentId === agentId),
    [calls, agentId]
  );

  const chatParam = searchParams.get('chat');
  const appliedChatParamRef = useRef<string | null>(null);
  useEffect(() => {
    if (activeTab !== 'logs' || !chatParam || agentCalls.length === 0) return;
    if (appliedChatParamRef.current === chatParam) return;
    const matched = agentCalls.find((c) => c.id === chatParam);
    if (!matched) return;
    appliedChatParamRef.current = chatParam;
    setSelectedCall(matched);
    if (matched.escalationStatus === 'closed') {
      setChatHistoryTab('Closed');
    } else if (chatHistoryTab === 'Attention' && !(matched.isEscalated && matched.escalationStatus === 'open')) {
      setChatHistoryTab('All');
    }
    if (matched.unreadByAgent) {
      markEscalationRead(matched.id).catch(() => {});
    }
  }, [activeTab, chatParam, agentCalls, chatHistoryTab]);

  const agentLeads = useMemo(
    () =>
      leads
        .filter((l) => l.agentId === agentId)
        .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)),
    [leads, agentId]
  );

  const leadFilterCounts = useMemo(
    () => ({
      all: agentLeads.length,
      open: agentLeads.filter((l) => !l.archived).length,
      archived: agentLeads.filter((l) => Boolean(l.archived)).length,
      starred: agentLeads.filter((l) => Boolean(l.starred)).length,
      not_starred: agentLeads.filter((l) => !l.starred).length,
    }),
    [agentLeads]
  );

  const filteredLeads = useMemo(() => {
    const q = leadsSearch.trim().toLowerCase();
    return agentLeads.filter((lead) => {
      if (leadFilter === 'open' && lead.archived) return false;
      if (leadFilter === 'archived' && !lead.archived) return false;
      if (leadFilter === 'starred' && !lead.starred) return false;
      if (leadFilter === 'not_starred' && lead.starred) return false;
      if (!q) return true;
      return [
        lead.visitorName,
        lead.visitorEmail,
        lead.visitorPhone,
        lead.company,
        lead.inquirySummary,
        lead.sourcePageUrl,
        lead.status,
      ]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));
    });
  }, [agentLeads, leadsSearch, leadFilter]);

  const defaultOwnerEmail =
    user?.email || firebaseUser?.email || '';
  const lc = agent?.widgetConfig?.leadCollection;
  const leadSettingsKey = agent
    ? `${agent.id}:${agent.updatedAt}:${Boolean(agent.leadCaptureEnabled)}:${JSON.stringify(lc || {})}`
    : '';

  const deduplicateCustomFields = (
    fields: Array<{
      id: string;
      label: string;
      type: 'text' | 'email' | 'phone' | 'textarea';
      required: boolean;
    }>
  ) => {
    const seen = new Set<string>();
    const list: typeof fields = [];
    for (const f of fields) {
      if (!f || !f.label) continue;
      const norm = f.label.trim().toLowerCase();
      const key = /^(name|full\s*name|your\s*name|first\s*name|visitor\s*name)$/i.test(norm)
        ? 'canonical_name'
        : f.type === 'email' || /^(email|email\s*address|e-mail)$/i.test(norm)
          ? 'canonical_email'
          : f.type === 'phone' || /^(phone|phone\s*number|mobile|telephone|cell)$/i.test(norm)
            ? 'canonical_phone'
            : norm;
      if (!seen.has(key)) {
        seen.add(key);
        list.push(f);
      }
    }
    return list;
  };

  const effectiveLeadSettings =
    leadSettingsDraft && leadSettingsDraft.key === leadSettingsKey
      ? leadSettingsDraft
      : {
          key: leadSettingsKey,
          enabled: Boolean(agent?.leadCaptureEnabled),
          nameField: lc?.nameField ?? ('required' as const),
          emailField: lc?.emailField ?? ('required' as const),
          phoneField: lc?.phoneField ?? ('off' as const),
          preChatCollect: lc?.preChatCollect ?? ('DO_NOT_COLLECT' as const),
          industryTemplate: lc?.industryTemplate ?? 'custom',
          trigger: lc?.trigger ?? ('intent' as const),
          messageCountTrigger: lc?.messageCountTrigger ?? 1,
          customTriggerKeywords: lc?.customTriggerKeywords ?? '',
          customFields: deduplicateCustomFields(lc?.customFields ?? []),
          bookingEnabled: lc?.bookingEnabled ?? false,
          bookingLink: lc?.bookingLink ?? '',
          notificationsEnabled: lc?.notificationsEnabled ?? true,
          notifyEverySubmission: lc?.notifyEverySubmission ?? false,
          notificationEmails:
            lc?.notificationEmails ??
            (defaultOwnerEmail.includes('@') ? [defaultOwnerEmail] : []),
          autoEscalate: lc?.autoEscalate ?? false,
        };

  const hs = agent?.widgetConfig?.humanSupport;
  const humanSupportKey = agent
    ? `${agent.id}:${agent.updatedAt}:${Boolean(agent.widgetConfig?.humanSupportEnabled)}:${JSON.stringify(hs || {})}`
    : '';

  const effectiveHumanSupport =
    humanSupportDraft && humanSupportDraft.key === humanSupportKey
      ? humanSupportDraft
      : {
          key: humanSupportKey,
          enabled: Boolean(agent?.widgetConfig?.humanSupportEnabled),
          showEscalationButtons: hs?.showEscalationButtons ?? true,
          replaceOtherSuggestions: hs?.replaceOtherSuggestions ?? true,
          positiveFeedbackPrompt:
            hs?.positiveFeedbackPrompt ?? 'That answered my question 👍',
          requestHumanSupportPrompt:
            hs?.requestHumanSupportPrompt ?? 'Connect to an agent 👤',
          humanSupportConfirmationMessage:
            hs?.humanSupportConfirmationMessage ??
            'Your request has been forwarded to our human support team. They will respond soon.',
          escalationPolicy: hs?.escalationPolicy ?? '',
          escalationNotificationsEnabled:
            hs?.escalationNotificationsEnabled ?? false,
          escalationEmails:
            hs?.escalationEmails ??
            (defaultOwnerEmail.includes('@') ? [defaultOwnerEmail] : []),
          newConversationNotificationsEnabled:
            hs?.newConversationNotificationsEnabled ?? false,
          newConversationNotificationEmails:
            hs?.newConversationNotificationEmails ?? [],
        };

  const agentKnowledge = useMemo(
    () =>
      knowledgeSources.filter(
        (s) => s.agentId === agentId
      ),
    [knowledgeSources, agentId]
  );

  const linksCount = useMemo(
    () => agentKnowledge.filter((s) => s.sourceType === 'website').length,
    [agentKnowledge]
  );

  const filesCount = useMemo(
    () => agentKnowledge.filter((s) => s.sourceType === 'document').length,
    [agentKnowledge]
  );

  const customResponseSources = useMemo(
    () =>
      agentKnowledge.filter(
        (s) =>
          isCustomResponseItem(s) ||
          (s.sourceType === 'text' && s.sourceName !== 'Text Snippets')
      ),
    [agentKnowledge]
  );

  const agentFeedbackList = useMemo(
    () => publicWidgetFeedback.filter((f) => f.agentId === agentId),
    [publicWidgetFeedback, agentId]
  );

  const feedbackStats = useMemo(() => {
    const rated = agentFeedbackList.filter(
      (f) => f.vote === 'up' || f.vote === 'down'
    );
    const positiveCount = rated.filter((f) => f.vote === 'up').length;
    const negativeCount = rated.filter((f) => f.vote === 'down').length;
    const totalRated = rated.length;
    const positivePct =
      totalRated > 0 ? Math.round((positiveCount / totalRated) * 100) : 0;
    const negativePct = totalRated > 0 ? Math.max(0, 100 - positivePct) : 0;
    return {
      totalRated,
      positiveCount,
      negativeCount,
      positivePct,
      negativePct,
    };
  }, [agentFeedbackList]);

  const feedbackBySessionId = useMemo(() => {
    const map = new Map<string, { up: number; down: number }>();
    for (const item of agentFeedbackList) {
      if (!item.sessionId || (item.vote !== 'up' && item.vote !== 'down')) continue;
      const cur = map.get(item.sessionId) || { up: 0, down: 0 };
      if (item.vote === 'up') cur.up += 1;
      if (item.vote === 'down') cur.down += 1;
      map.set(item.sessionId, cur);
    }
    return map;
  }, [agentFeedbackList]);

  const openFeedbackDownvotes = useMemo(
    () =>
      agentFeedbackList.filter(
        (f) => f.vote === 'down' && f.status === 'open'
      ),
    [agentFeedbackList]
  );

  const customResponsesCount = useMemo(
    () => customResponseSources.length + openFeedbackDownvotes.length,
    [customResponseSources.length, openFeedbackDownvotes.length]
  );

  const existingTextSource = useMemo(
    () =>
      knowledgeSources.find(
        (s) =>
          s.sourceType === 'text' &&
          s.agentId === agentId &&
          s.sourceName === 'Text Snippets'
      ) ||
      knowledgeSources.find(
        (s) =>
          s.sourceType === 'text' &&
          s.agentId === agentId &&
          !s.sourceUrl?.startsWith('qna://')
      ) ||
      null,
    [knowledgeSources, agentId]
  );

  const unifiedCustomResponses = useMemo<UnifiedCustomResponseItem[]>(() => {
    const sourceEntries: UnifiedCustomResponseItem[] = customResponseSources.map(
      (source) => {
        const parsed = parseCustomResponseContent(source.content, source.sourceName);
        const rawTs = source.updatedAt || source.addedAt;
        const parsedMs = rawTs ? Date.parse(rawTs) : NaN;
        return {
          kind: 'source',
          id: source.id,
          source,
          question: parsed.question,
          answer: parsed.answer,
          mode: parsed.mode,
          variants: parsed.variants,
          originalBotReply: parsed.originalBotReply,
          origin: getCustomResponseOrigin(source.sourceUrl),
          status: getCustomResponseStatus(source),
          updatedAtMs: Number.isFinite(parsedMs) ? parsedMs : 0,
        };
      }
    );

    const feedbackEntries: UnifiedCustomResponseItem[] = openFeedbackDownvotes.map(
      (feedback) => ({
        kind: 'feedback',
        id: `fb_${feedback.id}`,
        feedback,
        question: feedback.userQuestion || 'Visitor question',
        answer: '',
        mode: 'exact',
        variants: [],
        originalBotReply: feedback.assistantReply,
        origin: 'downvoted',
        status: 'open',
        updatedAtMs: feedback.updatedAtMs || feedback.createdAtMs || 0,
      })
    );

    return [...feedbackEntries, ...sourceEntries].sort((a, b) => {
      if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
      return b.updatedAtMs - a.updatedAtMs;
    });
  }, [customResponseSources, openFeedbackDownvotes]);

  const filteredCustomResponses = useMemo(
    () =>
      unifiedCustomResponses.filter((item) => {
        if (!qnaTypeFilters[item.origin]) return false;
        if (qnaStatusFilter !== 'all' && item.status !== qnaStatusFilter) {
          return false;
        }
        return true;
      }),
    [unifiedCustomResponses, qnaTypeFilters, qnaStatusFilter]
  );

  const activeQnaItem = useMemo(
    () =>
      filteredCustomResponses.find((item) => item.id === selectedQnaId) ||
      filteredCustomResponses[0] ||
      null,
    [filteredCustomResponses, selectedQnaId]
  );

  const qnaEditKey = activeQnaItem
    ? activeQnaItem.kind === 'source'
      ? `${activeQnaItem.id}:${activeQnaItem.source.content ?? ''}:${activeQnaItem.source.sourceName}:${activeQnaItem.source.processingStatus}`
      : `${activeQnaItem.id}:${activeQnaItem.feedback.updatedAtMs}`
    : '';
  const qnaQuestionDraft =
    qnaEditState && qnaEditState.key === qnaEditKey
      ? qnaEditState.question
      : activeQnaItem?.question || '';
  const qnaAnswerDraft =
    qnaEditState && qnaEditState.key === qnaEditKey
      ? qnaEditState.answer
      : activeQnaItem?.answer || '';
  const qnaModeDraft: CustomResponseDeliveryMode =
    qnaEditState && qnaEditState.key === qnaEditKey
      ? qnaEditState.mode
      : activeQnaItem?.mode || 'exact';
  const qnaVariantsDraft =
    qnaEditState && qnaEditState.key === qnaEditKey
      ? qnaEditState.variantsText
      : (activeQnaItem?.variants || []).join('\n');

  const existingTextSourceId = existingTextSource?.id ?? '';
  const existingTextContent = existingTextSource?.content ?? '';
  const textDraftKey = `${agentId}:${existingTextSourceId}:${existingTextContent}`;
  const textDraft =
    textDraftState && textDraftState.key === textDraftKey
      ? textDraftState.value
      : existingTextContent;

  const pagesConsumed = useMemo(
    () =>
      agentKnowledge.reduce((sum, item) => {
        const len = item.content?.trim().length || 0;
        return sum + Math.max(1, Math.ceil(len / 2500));
      }, 0),
    [agentKnowledge]
  );

  const avgDurationSec = useMemo(() => {
    if (agentCalls.length === 0) return 0;
    const total = agentCalls.reduce((acc, c) => acc + (c.durationSeconds || 0), 0);
    return Math.round(total / agentCalls.length);
  }, [agentCalls]);

  const analyticsData = useMemo(
    () =>
      computeAnalytics({
        calls: agentCalls,
        leads: agentLeads,
        feedbackList: agentFeedbackList,
        nowDayStart: analyticsNowDayStart,
        range: analyticsRange,
        metric: analyticsChartMetric,
        customTopics: analyticsTopics,
        topicMode: analyticsTopicMode,
      }),
    [
      agentCalls,
      agentLeads,
      agentFeedbackList,
      analyticsNowDayStart,
      analyticsRange,
      analyticsChartMetric,
      analyticsTopics,
      analyticsTopicMode,
    ]
  );

  const handleExportAnalyticsCsv = () => {
    const rows = [
      [
        'Date',
        'Widget opens',
        'Conversations',
        'AI replies',
        'Visitors',
        'Leads',
        'Escalations',
        'Unanswered',
      ].join(','),
      ...analyticsData.days.map((d) =>
        [
          `"${d.fullDate}"`,
          d.widgetOpens,
          d.conversations,
          d.aiReplies,
          d.visitors,
          d.leads,
          d.escalations,
          d.unanswered,
        ].join(',')
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeName = (agent?.name || 'chatbot')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    link.download = `${safeName}-analytics-${analyticsRange}d.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    pushToast({
      title: 'Analytics CSV exported',
      variant: 'success',
    });
  };

  const dashboardEmbedCode = useMemo(() => {
    const id = agent?.id || agentId;
    return `<script src="${appOrigin}/widget/${id}.js" async></script>`;
  }, [agent?.id, agentId, appOrigin]);

  const handleCopyDashboardValue = async (key: 'id' | 'embed', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      pushToast({
        title: key === 'id' ? 'Chatbot ID copied' : 'Embed code copied',
        variant: 'success',
      });
    } catch {
      pushToast({
        title: 'Unable to copy',
        description: 'Select the text and copy manually.',
        variant: 'error',
      });
    }
  };

  const handleSelectTab = (nextTab: WorkspaceTab) => {
    setMobileSidebarOpen(false);
    setChatbotSwitcherOpen(false);
    if (nextTab === activeTab) return;
    startPageChange();
    router.replace(`/agents/${agentId}?tab=${nextTab}`, { scroll: false });
  };

  const handleToggleStatus = async () => {
    if (!agent || cyclingStatus) return;
    const next: AgentStatus = agent.status === 'Active' ? 'Inactive' : 'Active';
    setCyclingStatus(true);
    try {
      await toggleAgentStatus(agent.id, next);
      pushToast({
        title: `Chatbot is now ${next}`,
        description: `${agent.name} updated.`,
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Status update failed',
        description: err instanceof Error ? err.message : 'Unable to update status.',
        variant: 'error',
      });
    } finally {
      setCyclingStatus(false);
    }
  };

  const handleDeleteChatbot = async () => {
    if (!agent || deleting) return;
    setDeleting(true);
    try {
      await deleteAgent(agent.id);
      pushToast({
        title: 'Chatbot deleted',
        description: `${agent.name} has been removed from your workspace.`,
      });
      router.push('/dashboard');
    } catch (err) {
      pushToast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Unable to delete chatbot.',
        variant: 'error',
      });
      setDeleting(false);
    }
  };

  const handleSaveTextSnippet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agent || !activeWorkspace || savingTextSnippet) return;
    const normalized = textDraft.slice(0, 10000);
    const trimmed = normalized.trim();
    setSavingTextSnippet(true);
    try {
      let targetSourceId = existingTextSource?.id;
      if (targetSourceId) {
        await updateKnowledgeSource(targetSourceId, {
          content: normalized,
          processingStatus: trimmed ? 'processing' : 'ready',
        });
      } else {
        if (!trimmed) {
          pushToast({
            title: 'Enter text content first',
            description: 'Add FAQs or product details before saving.',
            variant: 'error',
          });
          return;
        }
        targetSourceId = await addWebsiteOrTextKnowledge({
          agentId: agent.id,
          sourceType: 'text',
          sourceName: 'Text Snippets',
          content: normalized,
        });
      }

      if (targetSourceId && trimmed) {
        const res = await fetch('/api/kb/process', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workspaceId: activeWorkspace.id,
            sourceId: targetSourceId,
            action: 'process',
            textContent: normalized,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          await updateKnowledgeSource(targetSourceId, {
            processingStatus: 'failed',
          });
          throw new Error(data.error || 'Failed to index text snippets');
        }
        await updateKnowledgeSource(targetSourceId, {
          content: normalized,
          processingStatus: 'ready',
        });
      }

      pushToast({
        title: 'Saved',
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Save failed',
        description:
          err instanceof Error ? err.message : 'Unable to save text snippets.',
        variant: 'error',
      });
    } finally {
      setSavingTextSnippet(false);
    }
  };

  const handleAddCustomResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agent || !activeWorkspace || savingQna) return;
    const question = qnaNewQuestion.trim();
    const answer = qnaNewAnswer.trim();
    if (!question || !answer) {
      pushToast({
        title: 'Question and answer required',
        description: 'Provide both the question and custom response.',
        variant: 'error',
      });
      return;
    }
    setSavingQna(true);
    try {
      const formatted = formatCustomResponseContent({
        question,
        answer,
        mode: qnaNewMode,
        variants: parseVariantsInput(qnaNewVariants),
        originalBotReply: qnaFlaggedBotReply,
      });
      const sourceUrl =
        qnaAddOrigin === 'marked' ? 'qna://chat-history' : 'qna://manual';
      const sourceId = await addWebsiteOrTextKnowledge({
        agentId: agent.id,
        sourceType: 'text',
        sourceName: question.slice(0, 200),
        sourceUrl,
        content: formatted,
        processingStatus: 'ready',
      });
      if (sourceId) {
        const res = await fetch('/api/kb/process', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workspaceId: activeWorkspace.id,
            sourceId,
            action: 'process',
            textContent: formatted,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          await updateKnowledgeSource(sourceId, { processingStatus: 'failed' });
          throw new Error(data.error || 'Failed to index custom response');
        }
        await updateKnowledgeSource(sourceId, {
          sourceName: question.slice(0, 200),
          content: formatted,
          processingStatus: 'ready',
        });
        setSelectedQnaId(sourceId);
      }
      setQnaNewQuestion('');
      setQnaNewAnswer('');
      setQnaNewMode('exact');
      setQnaNewVariants('');
      setQnaAddOrigin('manual');
      setQnaFlaggedBotReply(undefined);
      setQnaAddModalOpen(false);
      pushToast({
        title: 'Custom response added',
        description: 'Trained and ready for live conversations.',
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Add failed',
        description:
          err instanceof Error ? err.message : 'Unable to save custom response.',
        variant: 'error',
      });
    } finally {
      setSavingQna(false);
    }
  };

  const handleUpdateCustomResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQnaItem || !activeWorkspace || !agent || savingQna) return;
    const question = qnaQuestionDraft.trim();
    const answer = qnaAnswerDraft.trim();
    if (!question || !answer) {
      pushToast({
        title: 'Question and answer required',
        description: 'Provide both the question and custom response.',
        variant: 'error',
      });
      return;
    }
    setSavingQna(true);
    try {
      const formatted = formatCustomResponseContent({
        question,
        answer,
        mode: qnaModeDraft,
        variants: parseVariantsInput(qnaVariantsDraft),
        originalBotReply: activeQnaItem.originalBotReply,
      });

      if (activeQnaItem.kind === 'feedback') {
        const sourceId = await addWebsiteOrTextKnowledge({
          agentId: agent.id,
          sourceType: 'text',
          sourceName: question.slice(0, 200),
          sourceUrl: 'qna://downvoted',
          content: formatted,
          processingStatus: 'ready',
        });
        if (!sourceId) {
          throw new Error('Unable to create custom response source');
        }
        const res = await fetch('/api/kb/process', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workspaceId: activeWorkspace.id,
            sourceId,
            action: 'process',
            textContent: formatted,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          await updateKnowledgeSource(sourceId, { processingStatus: 'failed' });
          throw new Error(data.error || 'Failed to publish custom response');
        }
        await updateKnowledgeSource(sourceId, {
          sourceName: question.slice(0, 200),
          content: formatted,
          processingStatus: 'ready',
        });
        await resolveWidgetFeedback(
          activeQnaItem.feedback.id,
          'resolved',
          sourceId
        );
        setQnaEditState(null);
        setSelectedQnaId(sourceId);
        pushToast({
          title: 'Custom response published',
          description: 'Visitors asking this question will now receive your answer.',
          variant: 'success',
        });
      } else {
        await updateKnowledgeSource(activeQnaItem.source.id, {
          sourceName: question.slice(0, 200),
          content: formatted,
          processingStatus: 'processing',
        });
        const res = await fetch('/api/kb/process', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workspaceId: activeWorkspace.id,
            sourceId: activeQnaItem.source.id,
            action: 'process',
            textContent: formatted,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          await updateKnowledgeSource(activeQnaItem.source.id, {
            processingStatus: 'failed',
          });
          throw new Error(data.error || 'Failed to update custom response');
        }
        await updateKnowledgeSource(activeQnaItem.source.id, {
          sourceName: question.slice(0, 200),
          content: formatted,
          processingStatus: 'ready',
        });
        setQnaEditState(null);
        pushToast({
          title: 'Custom response updated',
          description: 'Your changes have been saved and published.',
          variant: 'success',
        });
      }
    } catch (err) {
      pushToast({
        title: 'Update failed',
        description:
          err instanceof Error ? err.message : 'Unable to update custom response.',
        variant: 'error',
      });
    } finally {
      setSavingQna(false);
    }
  };

  const handleMoveCustomResponseToOpen = async () => {
    if (!activeQnaItem || activeQnaItem.kind !== 'source' || savingQna) return;
    const question = qnaQuestionDraft.trim() || activeQnaItem.question;
    const answer = qnaAnswerDraft.trim();
    setSavingQna(true);
    try {
      const formatted = formatCustomResponseContent({
        question,
        answer,
        mode: qnaModeDraft,
        variants: parseVariantsInput(qnaVariantsDraft),
        originalBotReply: activeQnaItem.originalBotReply,
      });
      await updateKnowledgeSource(activeQnaItem.source.id, {
        sourceName: question.slice(0, 200),
        content: formatted,
        processingStatus: 'queued',
      });
      setQnaEditState(null);
      pushToast({
        title: 'Moved to Open',
        description: 'Paused from live answers until you publish it again.',
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Failed to pause',
        description:
          err instanceof Error ? err.message : 'Unable to move custom response to Open.',
        variant: 'error',
      });
    } finally {
      setSavingQna(false);
    }
  };

  const handleDeleteCustomResponse = async (item: UnifiedCustomResponseItem) => {
    if (deletingQnaId) return;
    setDeletingQnaId(item.id);
    try {
      if (item.kind === 'source') {
        await deleteKnowledgeSource(item.source);
      } else {
        await resolveWidgetFeedback(item.feedback.id, 'dismissed');
      }
      if (selectedQnaId === item.id) {
        setSelectedQnaId(null);
      }
      pushToast({
        title: item.kind === 'feedback' ? 'Feedback dismissed' : 'Custom response removed',
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Delete failed',
        description:
          err instanceof Error ? err.message : 'Unable to remove custom response.',
        variant: 'error',
      });
    } finally {
      setDeletingQnaId(null);
    }
  };

  const handleSaveLeadsSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agent || savingLeadsConfig) return;
    setSavingLeadsConfig(true);
    try {
      await updateAgent(agent.id, {
        leadCaptureEnabled: effectiveLeadSettings.enabled,
        widgetConfig: {
          ...(agent.widgetConfig || {}),
          leadCollection: {
            nameField: effectiveLeadSettings.nameField,
            emailField: effectiveLeadSettings.emailField,
            phoneField: effectiveLeadSettings.phoneField,
            preChatCollect: effectiveLeadSettings.preChatCollect,
            industryTemplate: effectiveLeadSettings.industryTemplate,
            trigger: effectiveLeadSettings.trigger,
            messageCountTrigger: effectiveLeadSettings.messageCountTrigger,
            customTriggerKeywords:
              effectiveLeadSettings.customTriggerKeywords.trim() || undefined,
            customFields: effectiveLeadSettings.customFields,
            bookingEnabled: effectiveLeadSettings.bookingEnabled,
            bookingLink: effectiveLeadSettings.bookingLink.trim() || undefined,
            notificationsEnabled: effectiveLeadSettings.notificationsEnabled,
            notifyEverySubmission: effectiveLeadSettings.notifyEverySubmission,
            notificationEmails: effectiveLeadSettings.notificationEmails,
            autoEscalate: effectiveLeadSettings.autoEscalate,
          },
        },
      });
      setLeadSettingsDraft(null);
      pushToast({
        title: 'Lead collection settings saved',
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Save failed',
        description:
          err instanceof Error ? err.message : 'Unable to save lead settings.',
        variant: 'error',
      });
    } finally {
      setSavingLeadsConfig(false);
    }
  };

  const handleSaveHumanSupportSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agent || savingLeadsConfig) return;
    setSavingLeadsConfig(true);
    try {
      await updateAgent(agent.id, {
        widgetConfig: {
          ...(agent.widgetConfig || {}),
          humanSupportEnabled: effectiveHumanSupport.enabled,
          supportEmail:
            effectiveHumanSupport.escalationEmails[0] ||
            agent.widgetConfig?.supportEmail ||
            undefined,
          humanSupport: {
            showEscalationButtons:
              effectiveHumanSupport.showEscalationButtons,
            replaceOtherSuggestions:
              effectiveHumanSupport.replaceOtherSuggestions,
            positiveFeedbackPrompt:
              effectiveHumanSupport.positiveFeedbackPrompt.trim(),
            requestHumanSupportPrompt:
              effectiveHumanSupport.requestHumanSupportPrompt.trim(),
            humanSupportConfirmationMessage:
              effectiveHumanSupport.humanSupportConfirmationMessage.trim(),
            escalationPolicy: effectiveHumanSupport.escalationPolicy.trim(),
            escalationNotificationsEnabled:
              effectiveHumanSupport.escalationNotificationsEnabled,
            escalationEmails: effectiveHumanSupport.escalationEmails,
            newConversationNotificationsEnabled:
              effectiveHumanSupport.newConversationNotificationsEnabled,
            newConversationNotificationEmails:
              effectiveHumanSupport.newConversationNotificationEmails,
          },
        },
      });
      setHumanSupportDraft(null);
      pushToast({
        title: 'Human support settings saved',
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Save failed',
        description:
          err instanceof Error
            ? err.message
            : 'Unable to save human support settings.',
        variant: 'error',
      });
    } finally {
      setSavingLeadsConfig(false);
    }
  };

  const leadFilterLabelMap: Record<LeadFilterMode, string> = {
    all: 'All',
    open: 'Open',
    archived: 'Archived',
    starred: 'Starred',
    not_starred: 'Not Starred',
  };

  const handleExportLeadsCsv = () => {
    const sourceRows =
      selectedLeadIds.length > 0
        ? filteredLeads.filter((l) => selectedLeadIds.includes(l.id))
        : filteredLeads;
    if (sourceRows.length === 0) return;
    const escCsv = (val: unknown) =>
      `"${String(val ?? '').replace(/"/g, '""')}"`;
    const csvLines = [
      [
        'Name',
        'Email',
        'Phone',
        'Company',
        'Status',
        'Starred',
        'Archived',
        'Summary',
        'Source URL',
        'Captured At',
      ].join(','),
      ...sourceRows.map((lead) =>
        [
          escCsv(lead.visitorName),
          escCsv(lead.visitorEmail),
          escCsv(lead.visitorPhone || ''),
          escCsv(lead.company || ''),
          escCsv(lead.status),
          escCsv(lead.starred ? 'Yes' : 'No'),
          escCsv(lead.archived ? 'Yes' : 'No'),
          escCsv(lead.inquirySummary || ''),
          escCsv(lead.sourcePageUrl || ''),
          escCsv(formatLeadFullTimestamp(lead.createdAtMs, lead.createdAt)),
        ].join(',')
      ),
    ];
    const blob = new Blob([csvLines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeName = (agent?.name || 'chatbot')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    link.download = `${safeName}-leads.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    pushToast({
      title: 'Leads CSV exported',
      description: `Downloaded ${sourceRows.length} lead${sourceRows.length === 1 ? '' : 's'}.`,
      variant: 'success',
    });
  };

  const handleToggleLeadStar = async (lead: Lead) => {
    const nextStarred = !lead.starred;
    try {
      await updateLead(lead.id, { starred: nextStarred });
      if (viewingLead?.id === lead.id) {
        setViewingLead({ ...viewingLead, starred: nextStarred });
      }
      pushToast({
        title: nextStarred ? 'Marked as important' : 'Removed important mark',
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Unable to update lead.',
        variant: 'error',
      });
    }
  };

  const handleToggleLeadArchive = async (lead: Lead) => {
    const nextArchived = !lead.archived;
    try {
      await updateLead(lead.id, { archived: nextArchived });
      if (viewingLead?.id === lead.id) {
        setViewingLead({ ...viewingLead, archived: nextArchived });
      }
      setSelectedLeadIds((prev) => prev.filter((id) => id !== lead.id));
      pushToast({
        title: nextArchived ? 'Lead archived' : 'Lead reopened',
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Unable to update lead.',
        variant: 'error',
      });
    }
  };

  const handleConfirmDeleteLead = async () => {
    if (!deletingLeadTarget || deletingLeadAction) return;
    setDeletingLeadAction(true);
    try {
      await deleteLead(deletingLeadTarget.id);
      setSelectedLeadIds((prev) =>
        prev.filter((id) => id !== deletingLeadTarget.id)
      );
      if (viewingLead?.id === deletingLeadTarget.id) {
        setViewingLead(null);
      }
      setDeletingLeadTarget(null);
      pushToast({
        title: 'Lead deleted',
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Unable to delete lead.',
        variant: 'error',
      });
    } finally {
      setDeletingLeadAction(false);
    }
  };

  const handleShowLeadConversations = (lead: Lead) => {
    setLeadRowMenuId(null);
    setViewingLead(null);
    const emailLower = (lead.visitorEmail || '').trim().toLowerCase();
    const nameLower = (lead.visitorName || '').trim().toLowerCase();
    const matchedCall =
      (lead.sessionId
        ? agentCalls.find((c) => c.id === lead.sessionId)
        : undefined) ||
      agentCalls.find((c) => {
        const transcriptLower = (c.transcript || '').toLowerCase();
        const callerLower = (c.callerName || '').toLowerCase();
        return (
          (emailLower &&
            emailLower !== 'anonymous@visitor.local' &&
            (transcriptLower.includes(emailLower) || callerLower.includes(emailLower))) ||
          (nameLower &&
            nameLower !== 'anonymous visitor' &&
            (callerLower.includes(nameLower) || transcriptLower.includes(nameLower)))
        );
      }) ||
      null;

    setChatHistoryTab('All');
    if (matchedCall) {
      setChatSearch('');
      setSelectedCall(matchedCall);
    } else {
      setSelectedCall(null);
      setChatSearch(
        lead.visitorEmail && lead.visitorEmail !== 'anonymous@visitor.local'
          ? lead.visitorEmail
          : lead.visitorName
      );
    }
    handleSelectTab('logs');
  };

  const accountEmail = user?.email || firebaseUser?.email || 'Workspace';

  const navIconClass = (active: boolean) =>
    active
      ? 'h-5 w-5 shrink-0 group-hover:-rotate-6'
      : 'h-5 w-5 shrink-0 text-gray-500 transition-all duration-150 group-hover:-rotate-6 group-hover:text-gray-900';

  const navBtnClass = (active: boolean) =>
    `group flex w-full items-center gap-2.5 text-left font-medium text-base transition-all duration-150 whitespace-nowrap ${
      active ? 'text-blue-600' : 'text-gray-600 hover:text-gray-900'
    }`;

  const SidebarNav = (
    <div className="flex h-full min-h-0 w-full flex-col overflow-x-hidden overflow-y-auto overscroll-y-contain touch-pan-y">
      <div className="min-w-0 flex-1 space-y-6 px-4 py-6 sm:px-6">
        {/* Chatbot Switcher Card */}
        <div className="relative -mx-2">
          {isLoading && !agent ? (
            <div className="flex w-full items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 shadow-sm">
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-3 w-36" />
                <div className="mt-1 flex items-center gap-2">
                  <Skeleton className="h-6 w-6 shrink-0 rounded-full" />
                  <Skeleton className="h-4 w-28" />
                </div>
              </div>
              <Skeleton className="h-5 w-5 shrink-0" />
            </div>
          ) : (
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={chatbotSwitcherOpen}
              onClick={() => setChatbotSwitcherOpen((prev) => !prev)}
              className="flex w-full items-center justify-between gap-2 bg-gray-50 shadow-sm transition-all duration-150 rounded-xl border border-gray-200 px-4 py-3 text-left hover:shadow-md hover:border-gray-300"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-gray-500">
                  {accountEmail}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  {isPageChanging ? (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center">
                      <RadialSpinner className="h-6 w-6 text-gray-900" />
                    </span>
                  ) : (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-600 ring-1 ring-gray-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/logos/jwokta-j-mark-white.png"
                        alt="JWOKTA"
                        className="h-3.5 w-3.5 object-contain"
                      />
                    </span>
                  )}
                  <p className="min-w-0 flex-1 truncate text-base font-semibold text-gray-900">
                    {agent?.name || 'Select Chatbot'}
                  </p>
                </div>
              </div>
              <svg
                aria-hidden="true"
                className="h-5 w-5 shrink-0 text-gray-400"
                xmlns="http://www.w3.org/2000/svg"
                fill="currentColor"
                viewBox="0 0 256 256"
              >
                <path d="M184.49,167.51a12,12,0,0,1,0,17l-48,48a12,12,0,0,1-17,0l-48-48a12,12,0,0,1,17-17L128,207l39.51-39.52A12,12,0,0,1,184.49,167.51Zm-96-79L128,49l39.51,39.52a12,12,0,0,0,17-17l-48-48a12,12,0,0,0-17,0l-48,48a12,12,0,0,0,17,17Z" />
              </svg>
            </button>
          )}

          {chatbotSwitcherOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setChatbotSwitcherOpen(false)}
                aria-hidden="true"
              />
              <div
                role="listbox"
                aria-orientation="vertical"
                tabIndex={0}
                className="absolute z-20 max-h-56 w-full overflow-auto bg-white text-base shadow-lg ring-1 ring-black/5 mt-1 rounded-md py-1 focus:outline-none sm:text-sm"
              >
                {agents.map((item) => {
                  const isCurrent = item.id === agentId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={isCurrent}
                      onClick={() => {
                        setChatbotSwitcherOpen(false);
                        setMobileSidebarOpen(false);
                        if (!isCurrent) {
                          startPageChange();
                          router.push(`/agents/${item.id}?tab=${activeTab}`);
                        }
                      }}
                      className={`group relative block w-full text-left cursor-default select-none py-2 pl-3 pr-9 transition-colors ${
                        isCurrent
                          ? 'bg-gray-500 text-white'
                          : 'text-gray-900 hover:bg-gray-500 hover:text-white'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mt-1">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-600 ring-1 ring-gray-200">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src="/images/logos/jwokta-j-mark-white.png"
                              alt="JWOKTA"
                              className="h-3.5 w-3.5 object-contain"
                            />
                          </span>
                          <p
                            className={`min-w-0 flex-1 truncate text-base font-semibold ${
                              isCurrent
                                ? 'text-white'
                                : 'text-gray-900 group-hover:text-white'
                            }`}
                          >
                            {item.name}
                          </p>
                        </div>
                      </div>
                      {isCurrent && (
                        <span className="text-white absolute flex items-center inset-y-0 right-0 pr-4">
                          <Check className="h-5 w-5" aria-hidden="true" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Scoped Sidebar Items */}
        <nav aria-label="Chatbot workspace navigation" className="space-y-6">
          <ul className="space-y-5">
            <li>
              <button
                type="button"
                aria-current={activeTab === 'dashboard' ? 'page' : undefined}
                onClick={() => handleSelectTab('dashboard')}
                className={navBtnClass(activeTab === 'dashboard')}
              >
                <svg
                  aria-hidden="true"
                  className={navIconClass(activeTab === 'dashboard')}
                  xmlns="http://www.w3.org/2000/svg"
                  fill="currentColor"
                  viewBox="0 0 256 256"
                >
                  {activeTab === 'dashboard' ? (
                    <path d="M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40ZM40,56H216V96H40ZM216,200H112V112H216v88Z" />
                  ) : (
                    <>
                      <path d="M224,104V200a8,8,0,0,1-8,8H104V104Z" opacity="0.2" />
                      <path d="M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40Zm0,16V96H40V56ZM40,112H96v88H40Zm176,88H112V112H216v88Z" />
                    </>
                  )}
                </svg>
                <span>Dashboard</span>
              </button>
            </li>

            <li>
              <button
                type="button"
                aria-current={activeTab === 'embed' ? 'page' : undefined}
                onClick={() => handleSelectTab('embed')}
                className={navBtnClass(activeTab === 'embed')}
              >
                <svg
                  aria-hidden="true"
                  className={navIconClass(activeTab === 'embed')}
                  xmlns="http://www.w3.org/2000/svg"
                  fill="currentColor"
                  viewBox="0 0 256 256"
                >
                  {activeTab === 'embed' ? (
                    <path d="M224,64H176V56a24,24,0,0,0-24-24H104A24,24,0,0,0,80,56v8H32A16,16,0,0,0,16,80v28a4,4,0,0,0,4,4H64V96.27A8.17,8.17,0,0,1,71.47,88,8,8,0,0,1,80,96v16h96V96.27A8.17,8.17,0,0,1,183.47,88,8,8,0,0,1,192,96v16h44a4,4,0,0,0,4-4V80A16,16,0,0,0,224,64Zm-64,0H96V56a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8Zm80,68v60a16,16,0,0,1-16,16H32a16,16,0,0,1-16-16V132a4,4,0,0,1,4-4H64v16a8,8,0,0,0,8.53,8A8.17,8.17,0,0,0,80,143.73V128h96v16a8,8,0,0,0,8.53,8,8.17,8.17,0,0,0,7.47-8.25V128h44A4,4,0,0,1,240,132Z" />
                  ) : (
                    <>
                      <path d="M232,120v72a8,8,0,0,1-8,8H32a8,8,0,0,1-8-8V120Z" opacity="0.2" />
                      <path d="M224,64H176V56a24,24,0,0,0-24-24H104A24,24,0,0,0,80,56v8H32A16,16,0,0,0,16,80V192a16,16,0,0,0,16,16H224a16,16,0,0,0,16-16V80A16,16,0,0,0,224,64ZM96,56a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96ZM32,80H224v32H192v-8a8,8,0,0,0-16,0v8H80v-8a8,8,0,0,0-16,0v8H32ZM224,192H32V128H64v8a8,8,0,0,0,16,0v-8h96v8a8,8,0,0,0,16,0v-8h32v64Z" />
                    </>
                  )}
                </svg>
                <span>Installation</span>
              </button>
            </li>

            <li>
              <button
                type="button"
                aria-current={activeTab === 'logs' ? 'page' : undefined}
                onClick={() => handleSelectTab('logs')}
                className={navBtnClass(activeTab === 'logs')}
              >
                <svg
                  aria-hidden="true"
                  className={navIconClass(activeTab === 'logs')}
                  xmlns="http://www.w3.org/2000/svg"
                  fill="currentColor"
                  viewBox="0 0 256 256"
                >
                  {activeTab === 'logs' ? (
                    <path d="M232,96a16,16,0,0,0-16-16H184V48a16,16,0,0,0-16-16H40A16,16,0,0,0,24,48V176a8,8,0,0,0,13,6.22L72,154V184a16,16,0,0,0,16,16h93.59L219,230.22a8,8,0,0,0,5,1.78,8,8,0,0,0,8-8Zm-42.55,89.78a8,8,0,0,0-5-1.78H88V152h80a16,16,0,0,0,16-16V96h32V207.25Z" />
                  ) : (
                    <>
                      <path d="M224,96V224l-39.58-32H88a8,8,0,0,1-8-8V144h88a8,8,0,0,0,8-8V88h40A8,8,0,0,1,224,96Z" opacity="0.2" />
                      <path d="M216,80H184V48a16,16,0,0,0-16-16H40A16,16,0,0,0,24,48V176a8,8,0,0,0,13,6.22L72,154V184a16,16,0,0,0,16,16h93.59L219,230.22a8,8,0,0,0,5,1.78,8,8,0,0,0,8-8V96A16,16,0,0,0,216,80ZM66.55,137.78,40,159.25V48H168v88H71.58A8,8,0,0,0,66.55,137.78ZM216,207.25l-26.55-21.47a8,8,0,0,0-5-1.78H88V152h80a16,16,0,0,0,16-16V96h32Z" />
                    </>
                  )}
                </svg>
                <span>Chat History</span>
              </button>
            </li>

            <li>
              <button
                type="button"
                aria-current={activeTab === 'analytics' ? 'page' : undefined}
                onClick={() => handleSelectTab('analytics')}
                className={navBtnClass(activeTab === 'analytics')}
              >
                <svg
                  aria-hidden="true"
                  className={navIconClass(activeTab === 'analytics')}
                  xmlns="http://www.w3.org/2000/svg"
                  fill="currentColor"
                  viewBox="0 0 256 256"
                >
                  {activeTab === 'analytics' ? (
                    <path d="M232,208a8,8,0,0,1-8,8H32a8,8,0,0,1,0-16h8V136a8,8,0,0,1,8-8H80a8,8,0,0,1,8,8v64h16V88a8,8,0,0,1,8-8h40a8,8,0,0,1,8,8V200h16V48a8,8,0,0,1,8-8h40a8,8,0,0,1,8,8V200h8A8,8,0,0,1,232,208Z" />
                  ) : (
                    <>
                      <path d="M208,40V200H160V40Z" opacity="0.2" />
                      <path d="M224,200h-8V40a8,8,0,0,0-8-8H152a8,8,0,0,0-8,8V80H96a8,8,0,0,0-8,8v40H48a8,8,0,0,0-8,8v64H32a8,8,0,0,0,0,16H224a8,8,0,0,0,0-16ZM160,48h40V200H160ZM104,96h40V200H104ZM56,144H88v56H56Z" />
                    </>
                  )}
                </svg>
                <span>Analytics</span>
              </button>
            </li>

            <li>
              <button
                type="button"
                aria-current={activeTab === 'leads' ? 'page' : undefined}
                onClick={() => handleSelectTab('leads')}
                className={navBtnClass(activeTab === 'leads')}
              >
                <svg
                  aria-hidden="true"
                  className={navIconClass(activeTab === 'leads')}
                  xmlns="http://www.w3.org/2000/svg"
                  fill="currentColor"
                  viewBox="0 0 256 256"
                >
                  {activeTab === 'leads' ? (
                    <path d="M160,112a24,24,0,1,1-24-24A24,24,0,0,1,160,112Zm64-72V216a16,16,0,0,1-16,16H64a16,16,0,0,1-16-16V192H32a8,8,0,0,1,0-16H48V136H32a8,8,0,0,1,0-16H48V80H32a8,8,0,0,1,0-16H48V40A16,16,0,0,1,64,24H208A16,16,0,0,1,224,40ZM190.4,163.2A67.88,67.88,0,0,0,163,141.51a40,40,0,1,0-53.94,0A67.88,67.88,0,0,0,81.6,163.2a8,8,0,1,0,12.8,9.6,52,52,0,0,1,83.2,0,8,8,0,1,0,12.8-9.6Z" />
                  ) : (
                    <>
                      <path d="M208,32H64a8,8,0,0,0-8,8V216a8,8,0,0,0,8,8H208a8,8,0,0,0,8-8V40A8,8,0,0,0,208,32ZM136,144a32,32,0,1,1,32-32A32,32,0,0,1,136,144Z" opacity="0.2" />
                      <path d="M83.19,174.4a8,8,0,0,0,11.21-1.6,52,52,0,0,1,83.2,0,8,8,0,1,0,12.8-9.6A67.88,67.88,0,0,0,163,141.51a40,40,0,1,0-53.94,0A67.88,67.88,0,0,0,81.6,163.2,8,8,0,0,0,83.19,174.4ZM112,112a24,24,0,1,1,24,24A24,24,0,0,1,112,112Zm96-88H64A16,16,0,0,0,48,40V64H32a8,8,0,0,0,0,16H48v40H32a8,8,0,0,0,0,16H48v40H32a8,8,0,0,0,0,16H48v24a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V40A16,16,0,0,0,208,24Zm0,192H64V40H208Z" />
                    </>
                  )}
                </svg>
                <span>Leads</span>
              </button>
            </li>
          </ul>

          <hr className="border-gray-200" />

          {/* KNOWLEDGE BASE Section */}
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Knowledge Base
            </p>
            <ul className="space-y-5">
              <li>
                <button
                  type="button"
                  aria-current={activeTab === 'custom-responses' ? 'page' : undefined}
                  onClick={() => handleSelectTab('custom-responses')}
                  className={navBtnClass(activeTab === 'custom-responses')}
                >
                  <svg
                    aria-hidden="true"
                    className={navIconClass(activeTab === 'custom-responses')}
                    xmlns="http://www.w3.org/2000/svg"
                    fill="currentColor"
                    viewBox="0 0 256 256"
                  >
                    {activeTab === 'custom-responses' ? (
                      <path d="M116,72v88a48.05,48.05,0,0,1-48,48,8,8,0,0,1,0-16,32,32,0,0,0,32-32v-8H40a16,16,0,0,1-16-16V72A16,16,0,0,1,40,56h60A16,16,0,0,1,116,72ZM216,56H156a16,16,0,0,0-16,16v64a16,16,0,0,0,16,16h60v8a32,32,0,0,1-32,32,8,8,0,0,0,0,16,48.05,48.05,0,0,0,48-48V72A16,16,0,0,0,216,56Z" />
                    ) : (
                      <>
                        <path d="M108,72v72H40a8,8,0,0,1-8-8V72a8,8,0,0,1,8-8h60A8,8,0,0,1,108,72Zm108-8H156a8,8,0,0,0-8,8v64a8,8,0,0,0,8,8h68V72A8,8,0,0,0,216,64Z" opacity="0.2" />
                        <path d="M100,56H40A16,16,0,0,0,24,72v64a16,16,0,0,0,16,16h60v8a32,32,0,0,1-32,32,8,8,0,0,0,0,16,48.05,48.05,0,0,0,48-48V72A16,16,0,0,0,100,56Zm0,80H40V72h60ZM216,56H156a16,16,0,0,0-16,16v64a16,16,0,0,0,16,16h60v8a32,32,0,0,1-32,32,8,8,0,0,0,0,16,48.05,48.05,0,0,0,48-48V72A16,16,0,0,0,216,56Zm0,80H156V72h60Z" />
                      </>
                    )}
                  </svg>
                  <span>Custom Responses</span>
                </button>
              </li>

              <li>
                <button
                  type="button"
                  aria-current={activeTab === 'text-snippets' ? 'page' : undefined}
                  onClick={() => handleSelectTab('text-snippets')}
                  className={navBtnClass(activeTab === 'text-snippets')}
                >
                  <svg
                    aria-hidden="true"
                    className={navIconClass(activeTab === 'text-snippets')}
                    xmlns="http://www.w3.org/2000/svg"
                    fill="currentColor"
                    viewBox="0 0 256 256"
                  >
                    {activeTab === 'text-snippets' ? (
                      <path d="M200,156c0,6.5-7.33,12-16,12s-16-5.5-16-12,7.33-12,16-12S200,149.5,200,156ZM73.61,136h36.78L92,92.53ZM232,56V200a16,16,0,0,1-16,16H40a16,16,0,0,1-16-16V56A16,16,0,0,1,40,40H216A16,16,0,0,1,232,56ZM143.37,172.88l-44-104a8,8,0,0,0-14.74,0l-44,104a8,8,0,0,0,14.74,6.24L66.84,152h50.32l11.47,27.12a8,8,0,0,0,14.74-6.24ZM216,132c0-15.44-14.36-28-32-28a34.86,34.86,0,0,0-20.78,6.68,8,8,0,0,0,9.56,12.83A18.84,18.84,0,0,1,184,120c8.56,0,15.8,5.36,16,11.76A35.24,35.24,0,0,0,184,128c-17.64,0-32,12.56-32,28s14.36,28,32,28a35.13,35.13,0,0,0,16.93-4.26A8,8,0,0,0,216,176Z" />
                    ) : (
                      <>
                        <path d="M232,164c0,15.46-14.33,28-32,28s-32-12.54-32-28,14.33-28,32-28S232,148.54,232,164ZM34.82,152h90.36L80,56Z" opacity="0.2" />
                        <path d="M87.24,52.59a8,8,0,0,0-14.48,0l-64,136a8,8,0,1,0,14.48,6.81L39.9,160h80.2l16.66,35.4a8,8,0,1,0,14.48-6.81ZM47.43,144,80,74.79,112.57,144ZM200,96c-12.76,0-22.73,3.47-29.63,10.32a8,8,0,0,0,11.26,11.36c3.8-3.77,10-5.68,18.37-5.68,13.23,0,24,9,24,20v3.22A42.76,42.76,0,0,0,200,128c-22.06,0-40,16.15-40,36s17.94,36,40,36a42.73,42.73,0,0,0,24-7.25,8,8,0,0,0,16-.75V132C240,112.15,222.06,96,200,96Zm0,88c-13.23,0-24-9-24-20s10.77-20,24-20,24,9,24,20S213.23,184,200,184Z" />
                      </>
                    )}
                  </svg>
                  <span>Text Snippets</span>
                </button>
              </li>

              <li>
                <button
                  type="button"
                  aria-current={activeTab === 'links' ? 'page' : undefined}
                  onClick={() => handleSelectTab('links')}
                  className={navBtnClass(activeTab === 'links')}
                >
                  <svg
                    aria-hidden="true"
                    className={navIconClass(activeTab === 'links')}
                    xmlns="http://www.w3.org/2000/svg"
                    fill="currentColor"
                    viewBox="0 0 256 256"
                  >
                    {activeTab === 'links' ? (
                      <path d="M208,32H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM128.57,189.66l-5.46,5.45a44,44,0,0,1-62.22-62.22l24-24a44.08,44.08,0,0,1,55.56-5.48,8,8,0,0,1-8.9,13.3A28,28,0,0,0,96.2,120.2l-24,24a28,28,0,0,0,39.6,39.6l5.45-5.46a8,8,0,0,1,11.32,11.32Zm66.54-66.55-24,24a44.08,44.08,0,0,1-55.56,5.48,8,8,0,0,1,8.9-13.3,28.06,28.06,0,0,0,35.35-3.49l24-24a28,28,0,0,0-39.6-39.6l-5.45,5.46a8,8,0,0,1-11.32-11.32l5.46-5.45a44,44,0,0,1,62.22,62.22Z" />
                    ) : (
                      <>
                        <path d="M209.94,113.94l-28,28a47.76,47.76,0,0,1-26.52,13.48,47.76,47.76,0,0,1-13.48,26.52l-28,28a48,48,0,0,1-67.88-67.88l28-28a47.76,47.76,0,0,1,26.52-13.48,47.76,47.76,0,0,1,13.48-26.52l28-28a48,48,0,0,1,67.88,67.88Z" opacity="0.2" />
                        <path d="M137.54,186.36a8,8,0,0,1,0,11.31l-17.94,18A56,56,0,0,1,40.38,136.4L68.5,108.29A56,56,0,0,1,145.31,106a8,8,0,1,1-10.64,12,40,40,0,0,0-54.85,1.63L51.7,147.72a40,40,0,1,0,56.58,56.58l17.94-17.94A8,8,0,0,1,137.54,186.36Zm78.08-146a56.08,56.08,0,0,0-79.22,0L118.46,58.33a8,8,0,0,0,11.32,11.31L147.72,51.7a40,40,0,0,1,56.58,56.58L176.18,136.4A40,40,0,0,1,121.33,138,8,8,0,1,0,110.69,150a56,56,0,0,0,76.81-2.27l28.12-28.11A56.08,56.08,0,0,0,215.62,40.38Z" />
                      </>
                    )}
                  </svg>
                  <span>Website Links</span>
                </button>
              </li>

              <li>
                <button
                  type="button"
                  aria-current={activeTab === 'files' ? 'page' : undefined}
                  onClick={() => handleSelectTab('files')}
                  className={navBtnClass(activeTab === 'files')}
                >
                  <svg
                    aria-hidden="true"
                    className={navIconClass(activeTab === 'files')}
                    xmlns="http://www.w3.org/2000/svg"
                    fill="currentColor"
                    viewBox="0 0 256 256"
                  >
                    {activeTab === 'files' ? (
                      <path d="M213.66,66.34l-40-40A8,8,0,0,0,168,24H88A16,16,0,0,0,72,40V56H56A16,16,0,0,0,40,72V216a16,16,0,0,0,16,16H168a16,16,0,0,0,16-16V200h16a16,16,0,0,0,16-16V72A8,8,0,0,0,213.66,66.34ZM136,192H88a8,8,0,0,1,0-16h48a8,8,0,0,1,0,16Zm0-32H88a8,8,0,0,1,0-16h48a8,8,0,0,1,0,16Zm64,24H184V104a8,8,0,0,0-2.34-5.66l-40-40A8,8,0,0,0,136,56H88V40h76.69L200,75.31Z" />
                    ) : (
                      <>
                        <path d="M208,72V184a8,8,0,0,1-8,8H176V104L136,64H80V40a8,8,0,0,1,8-8h80Z" opacity="0.2" />
                        <path d="M213.66,66.34l-40-40A8,8,0,0,0,168,24H88A16,16,0,0,0,72,40V56H56A16,16,0,0,0,40,72V216a16,16,0,0,0,16,16H168a16,16,0,0,0,16-16V200h16a16,16,0,0,0,16-16V72A8,8,0,0,0,213.66,66.34ZM168,216H56V72h76.69L168,107.31v84.53c0,.06,0,.11,0,.16s0,.1,0,.16V216Zm32-32H184V104a8,8,0,0,0-2.34-5.66l-40-40A8,8,0,0,0,136,56H88V40h76.69L200,75.31Zm-56-32a8,8,0,0,1-8,8H88a8,8,0,0,1,0-16h48A8,8,0,0,1,144,152Zm0,32a8,8,0,0,1-8,8H88a8,8,0,0,1,0-16h48A8,8,0,0,1,144,184Z" />
                      </>
                    )}
                  </svg>
                  <span>Files &amp; Data Sources</span>
                </button>
              </li>

              <li>
                <button
                  type="button"
                  aria-current={activeTab === 'auto-sync' ? 'page' : undefined}
                  onClick={() => handleSelectTab('auto-sync')}
                  className={navBtnClass(activeTab === 'auto-sync')}
                >
                  <svg
                    aria-hidden="true"
                    className={navIconClass(activeTab === 'auto-sync')}
                    xmlns="http://www.w3.org/2000/svg"
                    fill="currentColor"
                    viewBox="0 0 256 256"
                  >
                    {activeTab === 'auto-sync' ? (
                      <path d="M208,96a12,12,0,1,1,12,12A12,12,0,0,1,208,96ZM196,72a12,12,0,1,0-12-12A12,12,0,0,0,196,72Zm28.66,56a8,8,0,0,0-8.63,7.31A88.12,88.12,0,1,1,120.66,40,8,8,0,0,0,119.34,24,104.12,104.12,0,1,0,232,136.66,8,8,0,0,0,224.66,128ZM128,56a72,72,0,1,1-72,72A72.08,72.08,0,0,1,128,56Zm-8,72a8,8,0,0,0,8,8h48a8,8,0,0,0,0-16H136V80a8,8,0,0,0-16,0Zm40-80a12,12,0,1,0-12-12A12,12,0,0,0,160,48Z" />
                    ) : (
                      <>
                        <path d="M224,128a96,96,0,1,1-96-96A96,96,0,0,1,224,128Z" opacity="0.2" />
                        <path d="M232,136.66A104.12,104.12,0,1,1,119.34,24,8,8,0,0,1,120.66,40,88.12,88.12,0,1,0,216,135.34,8,8,0,0,1,232,136.66ZM120,72v56a8,8,0,0,0,8,8h56a8,8,0,0,0,0-16H136V72a8,8,0,0,0-16,0Zm40-24a12,12,0,1,0-12-12A12,12,0,0,0,160,48Zm36,24a12,12,0,1,0-12-12A12,12,0,0,0,196,72Zm24,36a12,12,0,1,0-12-12A12,12,0,0,0,220,108Z" />
                      </>
                    )}
                  </svg>
                  <span>Auto Sync</span>
                </button>
              </li>
            </ul>
          </div>

          <hr className="border-gray-200" />

          {/* CUSTOMIZATIONS Section */}
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Customizations
            </p>
            <ul className="space-y-5">
              <li>
                <button
                  type="button"
                  aria-current={activeTab === 'quick-prompts' ? 'page' : undefined}
                  onClick={() => handleSelectTab('quick-prompts')}
                  className={navBtnClass(activeTab === 'quick-prompts')}
                >
                  <svg
                    aria-hidden="true"
                    className={navIconClass(activeTab === 'quick-prompts')}
                    xmlns="http://www.w3.org/2000/svg"
                    fill="currentColor"
                    viewBox="0 0 256 256"
                  >
                    {activeTab === 'quick-prompts' ? (
                      <path d="M225.86,102.82c-3.77-3.94-7.67-8-9.14-11.57-1.36-3.27-1.44-8.69-1.52-13.94-.15-9.76-.31-20.82-8-28.51s-18.75-7.85-28.51-8c-5.25-.08-10.67-.16-13.94-1.52-3.56-1.47-7.63-5.37-11.57-9.14C146.28,23.51,138.44,16,128,16s-18.27,7.51-25.18,14.14c-3.94,3.77-8,7.67-11.57,9.14C88,40.64,82.56,40.72,77.31,40.8c-9.76.15-20.82.31-28.51,8S41,67.55,40.8,77.31c-.08,5.25-.16,10.67-1.52,13.94-1.47,3.56-5.37,7.63-9.14,11.57C23.51,109.72,16,117.56,16,128s7.51,18.27,14.14,25.18c3.77,3.94,7.67,8,9.14,11.57,1.36,3.27,1.44,8.69,1.52,13.94.15,9.76.31,20.82,8,28.51s18.75,7.85,28.51,8c5.25.08,10.67.16,13.94,1.52,3.56,1.47,7.63,5.37,11.57,9.14C109.72,232.49,117.56,240,128,240s18.27-7.51,25.18-14.14c3.94-3.77,8-7.67,11.57-9.14,3.27-1.36,8.69-1.44,13.94-1.52,9.76-.15,20.82-.31,28.51-8s7.85-18.75,8-28.51c.08-5.25.16-10.67,1.52-13.94,1.47-3.56,5.37-7.63,9.14-11.57C232.49,146.28,240,138.44,240,128S232.49,109.73,225.86,102.82ZM128,192a12,12,0,1,1,12-12A12,12,0,0,1,128,192Zm8-48.72V144a8,8,0,0,1-16,0v-8a8,8,0,0,1,8-8c13.23,0,24-9,24-20s-10.77-20-24-20-24,9-24,20v4a8,8,0,0,1-16,0v-4c0-19.85,17.94-36,40-36S168,88.15,168,108Z" />
                    ) : (
                      <>
                        <path d="M232,128c0,12.51-17.82,21.95-22.68,33.69-4.68,11.32,1.42,30.64-7.78,39.85s-28.53,3.1-39.85,7.78C150,214.18,140.5,232,128,232s-22-17.82-33.69-22.68c-11.32-4.68-30.65,1.42-39.85-7.78s-3.1-28.53-7.78-39.85C41.82,150,24,140.5,24,128s17.82-22,22.68-33.69C51.36,83,45.26,63.66,54.46,54.46S83,51.36,94.31,46.68C106.05,41.82,115.5,24,128,24S150,41.82,161.69,46.68c11.32,4.68,30.65-1.42,39.85,7.78s3.1,28.53,7.78,39.85C214.18,106.05,232,115.5,232,128Z" opacity="0.2" />
                        <path d="M225.86,102.82c-3.77-3.94-7.67-8-9.14-11.57-1.36-3.27-1.44-8.69-1.52-13.94-.15-9.76-.31-20.82-8-28.51s-18.75-7.85-28.51-8c-5.25-.08-10.67-.16-13.94-1.52-3.56-1.47-7.63-5.37-11.57-9.14C146.28,23.51,138.44,16,128,16s-18.27,7.51-25.18,14.14c-3.94,3.77-8,7.67-11.57,9.14C88,40.64,82.56,40.72,77.31,40.8c-9.76.15-20.82.31-28.51,8S41,67.55,40.8,77.31c-.08,5.25-.16,10.67-1.52,13.94-1.47,3.56-5.37,7.63-9.14,11.57C23.51,109.72,16,117.56,16,128s7.51,18.27,14.14,25.18c3.77,3.94,7.67,8,9.14,11.57,1.36,3.27,1.44,8.69,1.52,13.94.15,9.76.31,20.82,8,28.51s18.75,7.85,28.51,8c5.25.08,10.67.16,13.94,1.52,3.56,1.47,7.63,5.37,11.57,9.14C109.72,232.49,117.56,240,128,240s18.27-7.51,25.18-14.14c3.94-3.77,8-7.67,11.57-9.14,3.27-1.36,8.69-1.44,13.94-1.52,9.76-.15,20.82-.31,28.51-8s7.85-18.75,8-28.51c.08-5.25.16-10.67,1.52-13.94,1.47-3.56,5.37-7.63,9.14-11.57C232.49,146.28,240,138.44,240,128S232.49,109.73,225.86,102.82Zm-11.55,39.29c-4.79,5-9.75,10.17-12.38,16.52-2.52,6.1-2.63,13.07-2.73,19.82-.1,7-.21,14.33-3.32,17.43s-10.39,3.22-17.43,3.32c-6.75.1-13.72.21-19.82,2.73-6.35,2.63-11.52,7.59-16.52,12.38S132,224,128,224s-9.15-4.92-14.11-9.69-10.17-9.75-16.52-12.38c-6.1-2.52-13.07-2.63-19.82-2.73-7-.1-14.33-.21-17.43-3.32s-3.22-10.39-3.32-17.43c-.1-6.75-.21-13.72-2.73-19.82-2.63-6.35-7.59-11.52-12.38-16.52S32,132,32,128s4.92-9.15,9.69-14.11,9.75-10.17,12.38-16.52c2.52-6.1,2.63-13.07,2.73-19.82.1-7,.21-14.33,3.32-17.43S70.51,56.9,77.55,56.8c6.75-.1,13.72-.21,19.82-2.73,6.35-2.63,11.52-7.59,16.52-12.38S124,32,128,32s9.15,4.92,14.11,9.69,10.17,9.75,16.52,12.38c6.1,2.52,13.07,2.63,19.82,2.73,7,.1,14.33.21,17.43,3.32s3.22,10.39,3.32,17.43c.1,6.75.21,13.72,2.73,19.82,2.63,6.35,7.59,11.52,12.38,16.52S224,124,224,128,219.08,137.15,214.31,142.11ZM140,180a12,12,0,1,1-12-12A12,12,0,0,1,140,180Zm28-72c0,17.38-13.76,31.93-32,35.28V144a8,8,0,0,1-16,0v-8a8,8,0,0,1,8-8c13.23,0,24-9,24-20s-10.77-20-24-20-24,9-24,20v4a8,8,0,0,1-16,0v-4c0-19.85,17.94-36,40-36S168,88.15,168,108Z" />
                      </>
                    )}
                  </svg>
                  <span>Conversation Starters</span>
                </button>
              </li>

              <li>
                <button
                  type="button"
                  aria-current={activeTab === 'followup-prompts' ? 'page' : undefined}
                  onClick={() => handleSelectTab('followup-prompts')}
                  className={navBtnClass(activeTab === 'followup-prompts')}
                >
                  <svg
                    aria-hidden="true"
                    className={navIconClass(activeTab === 'followup-prompts')}
                    xmlns="http://www.w3.org/2000/svg"
                    fill="currentColor"
                    viewBox="0 0 256 256"
                  >
                    {activeTab === 'followup-prompts' ? (
                      <path d="M232,200a8,8,0,0,1-16,0,88.1,88.1,0,0,0-88-88H88v40a8,8,0,0,1-13.66,5.66l-48-48a8,8,0,0,1,0-11.32l48-48A8,8,0,0,1,88,56V96h40A104.11,104.11,0,0,1,232,200Z" />
                    ) : (
                      <>
                        <path d="M80,56v96L32,104Z" opacity="0.2" />
                        <path d="M128,96H88V56a8,8,0,0,0-13.66-5.66l-48,48a8,8,0,0,0,0,11.32l48,48A8,8,0,0,0,88,152V112h40a88.1,88.1,0,0,1,88,88,8,8,0,0,0,16,0A104.11,104.11,0,0,0,128,96ZM72,132.69,43.31,104,72,75.31Z" />
                      </>
                    )}
                  </svg>
                  <span>Conversation Followups</span>
                </button>
              </li>

              <li>
                <button
                  type="button"
                  aria-current={activeTab === 'prompts' ? 'page' : undefined}
                  onClick={() => handleSelectTab('prompts')}
                  className={navBtnClass(activeTab === 'prompts')}
                >
                  <svg
                    aria-hidden="true"
                    className={navIconClass(activeTab === 'prompts')}
                    xmlns="http://www.w3.org/2000/svg"
                    fill="currentColor"
                    viewBox="0 0 256 256"
                  >
                    {activeTab === 'prompts' ? (
                      <path d="M208,144a15.78,15.78,0,0,1-10.42,14.94L146,178l-19,51.62a15.92,15.92,0,0,1-29.88,0L78,178l-51.62-19a15.92,15.92,0,0,1,0-29.88L78,110l19-51.62a15.92,15.92,0,0,1,29.88,0L146,110l51.62,19A15.78,15.78,0,0,1,208,144ZM152,48h16V64a8,8,0,0,0,16,0V48h16a8,8,0,0,0,0-16H184V16a8,8,0,0,0-16,0V32H152a8,8,0,0,0,0,16Zm88,32h-8V72a8,8,0,0,0-16,0v8h-8a8,8,0,0,0,0,16h8v8a8,8,0,0,0,16,0V96h8a8,8,0,0,0,0-16Z" />
                    ) : (
                      <>
                        <path d="M194.82,151.43l-55.09,20.3-20.3,55.09a7.92,7.92,0,0,1-14.86,0l-20.3-55.09-55.09-20.3a7.92,7.92,0,0,1,0-14.86l55.09-20.3,20.3-55.09a7.92,7.92,0,0,1,14.86,0l20.3,55.09,55.09,20.3A7.92,7.92,0,0,1,194.82,151.43Z" opacity="0.2" />
                        <path d="M197.58,129.06,146,110l-19-51.62a15.92,15.92,0,0,0-29.88,0L78,110l-51.62,19a15.92,15.92,0,0,0,0,29.88L78,178l19,51.62a15.92,15.92,0,0,0,29.88,0L146,178l51.62-19a15.92,15.92,0,0,0,0-29.88ZM137,164.22a8,8,0,0,0-4.74,4.74L112,223.85,91.78,169A8,8,0,0,0,87,164.22L32.15,144,87,123.78A8,8,0,0,0,91.78,119L112,64.15,132.22,119a8,8,0,0,0,4.74,4.74L191.85,144ZM144,40a8,8,0,0,1,8-8h16V16a8,8,0,0,1,16,0V32h16a8,8,0,0,1,0,16H184V64a8,8,0,0,1-16,0V48H152A8,8,0,0,1,144,40ZM248,88a8,8,0,0,1-8,8h-8v8a8,8,0,0,1-16,0V96h-8a8,8,0,0,1,0-16h8V72a8,8,0,0,1,16,0v8h8A8,8,0,0,1,248,88Z" />
                      </>
                    )}
                  </svg>
                  <span>Chatbot Instructions</span>
                </button>
              </li>

              <li>
                <button
                  type="button"
                  aria-current={activeTab === 'personas' ? 'page' : undefined}
                  onClick={() => handleSelectTab('personas')}
                  className={navBtnClass(activeTab === 'personas')}
                >
                  <svg
                    aria-hidden="true"
                    className={navIconClass(activeTab === 'personas')}
                    xmlns="http://www.w3.org/2000/svg"
                    fill="currentColor"
                    viewBox="0 0 256 256"
                  >
                    {activeTab === 'personas' ? (
                      <path d="M172,120a44,44,0,1,1-44-44A44.05,44.05,0,0,1,172,120Zm60,8A104,104,0,1,1,128,24,104.11,104.11,0,0,1,232,128Zm-16,0a88.09,88.09,0,0,0-91.47-87.93C77.43,41.89,39.87,81.12,40,128.25a87.65,87.65,0,0,0,22.24,58.16A79.71,79.71,0,0,1,84,165.1a4,4,0,0,1,4.83.32,59.83,59.83,0,0,0,78.28,0,4,4,0,0,1,4.83-.32,79.71,79.71,0,0,1,21.79,21.31A87.62,87.62,0,0,0,216,128Z" />
                    ) : (
                      <>
                        <path d="M224,128a95.76,95.76,0,0,1-31.8,71.37A72,72,0,0,0,128,160a40,40,0,1,0-40-40,40,40,0,0,0,40,40,72,72,0,0,0-64.2,39.37h0A96,96,0,1,1,224,128Z" opacity="0.2" />
                        <path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24ZM74.08,197.5a64,64,0,0,1,107.84,0,87.83,87.83,0,0,1-107.84,0ZM96,120a32,32,0,1,1,32,32A32,32,0,0,1,96,120Zm97.76,66.41a79.66,79.66,0,0,0-36.06-28.75,48,48,0,1,0-59.4,0,79.66,79.66,0,0,0-36.06,28.75,88,88,0,1,1,131.52,0Z" />
                      </>
                    )}
                  </svg>
                  <span>Chatbot Persona</span>
                </button>
              </li>

              <li>
                <button
                  type="button"
                  aria-current={activeTab === 'localization' ? 'page' : undefined}
                  onClick={() => handleSelectTab('localization')}
                  className={navBtnClass(activeTab === 'localization')}
                >
                  <svg
                    aria-hidden="true"
                    className={navIconClass(activeTab === 'localization')}
                    xmlns="http://www.w3.org/2000/svg"
                    fill="currentColor"
                    viewBox="0 0 256 256"
                  >
                    {activeTab === 'localization' ? (
                      <path d="M128,24h0A104,104,0,1,0,232,128,104.12,104.12,0,0,0,128,24Zm78.36,64H170.71a135.28,135.28,0,0,0-22.3-45.6A88.29,88.29,0,0,1,206.37,88ZM216,128a87.61,87.61,0,0,1-3.33,24H174.16a157.44,157.44,0,0,0,0-48h38.51A87.61,87.61,0,0,1,216,128ZM128,43a115.27,115.27,0,0,1,26,45H102A115.11,115.11,0,0,1,128,43ZM102,168H154a115.11,115.11,0,0,1-26,45A115.27,115.27,0,0,1,102,168Zm-3.9-16a140.84,140.84,0,0,1,0-48h59.88a140.84,140.84,0,0,1,0,48Zm50.35,61.6a135.28,135.28,0,0,0,22.3-45.6h35.66A88.29,88.29,0,0,1,148.41,213.6Z" />
                    ) : (
                      <>
                        <path d="M224,128a96,96,0,1,1-96-96A96,96,0,0,1,224,128Z" opacity="0.2" />
                        <path d="M128,24h0A104,104,0,1,0,232,128,104.12,104.12,0,0,0,128,24Zm88,104a87.61,87.61,0,0,1-3.33,24H174.16a157.44,157.44,0,0,0,0-48h38.51A87.61,87.61,0,0,1,216,128ZM102,168H154a115.11,115.11,0,0,1-26,45A115.27,115.27,0,0,1,102,168Zm-3.9-16a140.84,140.84,0,0,1,0-48h59.88a140.84,140.84,0,0,1,0,48ZM40,128a87.61,87.61,0,0,1,3.33-24H81.84a157.44,157.44,0,0,0,0,48H43.33A87.61,87.61,0,0,1,40,128ZM154,88H102a115.11,115.11,0,0,1,26-45A115.27,115.27,0,0,1,154,88Zm52.33,0H170.71a135.28,135.28,0,0,0-22.3-45.6A88.29,88.29,0,0,1,206.37,88ZM107.59,42.4A135.28,135.28,0,0,0,85.29,88H49.63A88.29,88.29,0,0,1,107.59,42.4ZM49.63,168H85.29a135.28,135.28,0,0,0,22.3,45.6A88.29,88.29,0,0,1,49.63,168Zm98.78,45.6a135.28,135.28,0,0,0,22.3-45.6h35.66A88.29,88.29,0,0,1,148.41,213.6Z" />
                      </>
                    )}
                  </svg>
                  <span>Language &amp; Region</span>
                </button>
              </li>

              <li>
                <button
                  type="button"
                  aria-current={activeTab === 'appearance' ? 'page' : undefined}
                  onClick={() => handleSelectTab('appearance')}
                  className={navBtnClass(activeTab === 'appearance')}
                >
                  <svg
                    aria-hidden="true"
                    className={navIconClass(activeTab === 'appearance')}
                    xmlns="http://www.w3.org/2000/svg"
                    fill="currentColor"
                    viewBox="0 0 256 256"
                  >
                    {activeTab === 'appearance' ? (
                      <path d="M200.77,53.89A103.27,103.27,0,0,0,128,24h-1.07A104,104,0,0,0,24,128c0,43,26.58,79.06,69.36,94.17A32,32,0,0,0,136,192a16,16,0,0,1,16-16h46.21a31.81,31.81,0,0,0,31.2-24.88,104.43,104.43,0,0,0,2.59-24A103.28,103.28,0,0,0,200.77,53.89ZM84,168a12,12,0,1,1,12-12A12,12,0,0,1,84,168Zm0-56a12,12,0,1,1,12-12A12,12,0,0,1,84,112Zm44-24a12,12,0,1,1,12-12A12,12,0,0,1,128,88Zm44,24a12,12,0,1,1,12-12A12,12,0,0,1,172,112Z" />
                    ) : (
                      <>
                        <path d="M224,127.17a96.48,96.48,0,0,1-2.39,22.18A24,24,0,0,1,198.21,168H152a24,24,0,0,0-24,24,24,24,0,0,1-32,22.61C58.73,201.44,32,169.81,32,128a96,96,0,0,1,95-96C179.84,31.47,223.55,74.35,224,127.17Z" opacity="0.2" />
                        <path d="M200.77,53.89A103.27,103.27,0,0,0,128,24h-1.07A104,104,0,0,0,24,128c0,43,26.58,79.06,69.36,94.17A32,32,0,0,0,136,192a16,16,0,0,1,16-16h46.21a31.81,31.81,0,0,0,31.2-24.88,104.43,104.43,0,0,0,2.59-24A103.28,103.28,0,0,0,200.77,53.89Zm13,93.71A15.89,15.89,0,0,1,198.21,160H152a32,32,0,0,0-32,32,16,16,0,0,1-21.31,15.07C62.49,194.3,40,164,40,128a88,88,0,0,1,87.09-88h.9a88.35,88.35,0,0,1,88,87.25A88.86,88.86,0,0,1,213.81,147.6ZM140,76a12,12,0,1,1-12-12A12,12,0,0,1,140,76ZM96,100A12,12,0,1,1,84,88,12,12,0,0,1,96,100Zm0,56a12,12,0,1,1-12-12A12,12,0,0,1,96,156Zm88-56a12,12,0,1,1-12-12A12,12,0,0,1,184,100Z" />
                      </>
                    )}
                  </svg>
                  <span>Appearance</span>
                </button>
              </li>

              <li>
                <button
                  type="button"
                  aria-current={activeTab === 'human-support' ? 'page' : undefined}
                  onClick={() => handleSelectTab('human-support')}
                  className={navBtnClass(activeTab === 'human-support')}
                >
                  <svg
                    aria-hidden="true"
                    className={navIconClass(activeTab === 'human-support')}
                    xmlns="http://www.w3.org/2000/svg"
                    fill="currentColor"
                    viewBox="0 0 256 256"
                  >
                    {activeTab === 'human-support' ? (
                      <path d="M232,128v80a40,40,0,0,1-40,40H136a8,8,0,0,1,0-16h56a24,24,0,0,0,24-24H192a24,24,0,0,1-24-24V144a24,24,0,0,1,24-24h23.65A88,88,0,0,0,66,65.54,87.29,87.29,0,0,0,40.36,120H64a24,24,0,0,1,24,24v40a24,24,0,0,1-24,24H48a24,24,0,0,1-24-24V128A104.11,104.11,0,0,1,201.89,54.66,103.41,103.41,0,0,1,232,128Z" />
                    ) : (
                      <>
                        <path d="M80,144v40a16,16,0,0,1-16,16H48a16,16,0,0,1-16-16V128H64A16,16,0,0,1,80,144Zm112-16a16,16,0,0,0-16,16v40a16,16,0,0,0,16,16h32V128Z" opacity="0.2" />
                        <path d="M201.89,54.66A104.08,104.08,0,0,0,24,128v56a24,24,0,0,0,24,24H64a24,24,0,0,0,24-24V144a24,24,0,0,0-24-24H40.36A88.12,88.12,0,0,1,190.54,65.93,87.39,87.39,0,0,1,215.65,120H192a24,24,0,0,0-24,24v40a24,24,0,0,0,24,24h24a24,24,0,0,1-24,24H136a8,8,0,0,0,0,16h56a40,40,0,0,0,40-40V128A103.41,103.41,0,0,0,201.89,54.66ZM64,136a8,8,0,0,1,8,8v40a8,8,0,0,1-8,8H48a8,8,0,0,1-8-8V136Zm128,56a8,8,0,0,1-8-8V144a8,8,0,0,1,8-8h24v56Z" />
                      </>
                    )}
                  </svg>
                  <span>Human Support</span>
                </button>
              </li>
            </ul>
          </div>

          <hr className="border-gray-200" />

          {/* ADVANCED Section */}
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Advanced
            </p>
            <ul className="space-y-5">
              <li>
                <button
                  type="button"
                  aria-current={activeTab === 'members' ? 'page' : undefined}
                  onClick={() => handleSelectTab('members')}
                  className={navBtnClass(activeTab === 'members')}
                >
                  <svg
                    aria-hidden="true"
                    className={navIconClass(activeTab === 'members')}
                    xmlns="http://www.w3.org/2000/svg"
                    fill="currentColor"
                    viewBox="0 0 256 256"
                  >
                    {activeTab === 'members' ? (
                      <path d="M164.47,195.63a8,8,0,0,1-6.7,12.37H10.23a8,8,0,0,1-6.7-12.37,95.83,95.83,0,0,1,47.22-37.71,60,60,0,1,1,66.5,0A95.83,95.83,0,0,1,164.47,195.63Zm87.91-.15a95.87,95.87,0,0,0-47.13-37.56A60,60,0,0,0,144.7,54.59a4,4,0,0,0-1.33,6A75.83,75.83,0,0,1,147,150.53a4,4,0,0,0,1.07,5.53,112.32,112.32,0,0,1,29.85,30.83,23.92,23.92,0,0,1,3.65,16.47,4,4,0,0,0,3.95,4.64h60.3a8,8,0,0,0,7.73-5.93A8.22,8.22,0,0,0,252.38,195.48Z" />
                    ) : (
                      <>
                        <path d="M136,108A52,52,0,1,1,84,56,52,52,0,0,1,136,108Z" opacity="0.2" />
                        <path d="M117.25,157.92a60,60,0,1,0-66.5,0A95.83,95.83,0,0,0,3.53,195.63a8,8,0,1,0,13.4,8.74,80,80,0,0,1,134.14,0,8,8,0,0,0,13.4-8.74A95.83,95.83,0,0,0,117.25,157.92ZM40,108a44,44,0,1,1,44,44A44.05,44.05,0,0,1,40,108Zm210.14,98.7a8,8,0,0,1-11.07-2.33A79.83,79.83,0,0,0,172,168a8,8,0,0,1,0-16,44,44,0,1,0-16.34-84.87,8,8,0,1,1-5.94-14.85,60,60,0,0,1,55.53,105.64,95.83,95.83,0,0,1,47.22,37.71A8,8,0,0,1,250.14,206.7Z" />
                      </>
                    )}
                  </svg>
                  <span>Members</span>
                </button>
              </li>

              <li>
                <button
                  type="button"
                  aria-current={activeTab === 'integrations' ? 'page' : undefined}
                  onClick={() => handleSelectTab('integrations')}
                  className={navBtnClass(activeTab === 'integrations')}
                >
                  <svg
                    aria-hidden="true"
                    className={navIconClass(activeTab === 'integrations')}
                    xmlns="http://www.w3.org/2000/svg"
                    fill="currentColor"
                    viewBox="0 0 256 256"
                  >
                    {activeTab === 'integrations' ? (
                      <path d="M149.66,149.66,131.31,168l18.35,18.34a8,8,0,0,1-11.32,11.32L132,191.31l-23.31,23.32a32.06,32.06,0,0,1-45.26,0l-5.37-5.38-28.4,28.41a8,8,0,0,1-11.32-11.32l28.41-28.4-5.38-5.37a32,32,0,0,1,0-45.26L64.69,124l-6.35-6.34a8,8,0,0,1,11.32-11.32L88,124.69l18.34-18.35a8,8,0,0,1,11.32,11.32L99.31,136,120,156.69l18.34-18.35a8,8,0,0,1,11.32,11.32Zm88-131.32a8,8,0,0,0-11.32,0l-28.4,28.41-5.37-5.38a32.05,32.05,0,0,0-45.26,0L124,64.69l-6.34-6.35a8,8,0,0,0-11.32,11.32l80,80a8,8,0,0,0,11.32-11.32L191.31,132l23.32-23.31a32,32,0,0,0,0-45.26l-5.38-5.37,28.41-28.4A8,8,0,0,0,237.66,18.34Z" />
                    ) : (
                      <>
                        <path d="M76,124l56,56-29,29a24,24,0,0,1-33.94,0L47,186.91A24,24,0,0,1,47,153ZM209,69.09,186.91,47A24,24,0,0,0,153,47L124,76l56,56,29-29A24,24,0,0,0,209,69.09Z" opacity="0.2" />
                        <path d="M149.66,138.34a8,8,0,0,0-11.32,0L120,156.69,99.31,136l18.35-18.34a8,8,0,0,0-11.32-11.32L88,124.69,69.66,106.34a8,8,0,0,0-11.32,11.32L64.69,124,41.37,147.31a32,32,0,0,0,0,45.26l5.38,5.37-28.41,28.4a8,8,0,0,0,11.32,11.32l28.4-28.41,5.37,5.38a32,32,0,0,0,45.26,0L132,191.31l6.34,6.35a8,8,0,0,0,11.32-11.32L131.31,168l18.35-18.34A8,8,0,0,0,149.66,138.34Zm-52.29,65a16,16,0,0,1-22.62,0L52.69,181.25a16,16,0,0,1,0-22.62L76,135.31,120.69,180Zm140.29-185a8,8,0,0,0-11.32,0l-28.4,28.41-5.37-5.38a32.05,32.05,0,0,0-45.26,0L124,64.69l-6.34-6.35a8,8,0,0,0-11.32,11.32l80,80a8,8,0,0,0,11.32-11.32L191.31,132l23.32-23.31a32,32,0,0,0,0-45.26l-5.38-5.37,28.41-28.4A8,8,0,0,0,237.66,18.34Zm-34.35,79L180,120.69,135.31,76l23.32-23.31a16,16,0,0,1,22.62,0l22.06,22A16,16,0,0,1,203.31,97.37Z" />
                      </>
                    )}
                  </svg>
                  <span>Integrations</span>
                </button>
              </li>

              <li>
                <button
                  type="button"
                  aria-current={activeTab === 'settings' ? 'page' : undefined}
                  onClick={() => handleSelectTab('settings')}
                  className={navBtnClass(activeTab === 'settings')}
                >
                  <svg
                    aria-hidden="true"
                    className={navIconClass(activeTab === 'settings')}
                    xmlns="http://www.w3.org/2000/svg"
                    fill="currentColor"
                    viewBox="0 0 256 256"
                  >
                    {activeTab === 'settings' ? (
                      <path d="M216,130.16q.06-2.16,0-4.32l14.92-18.64a8,8,0,0,0,1.48-7.06,107.6,107.6,0,0,0-10.88-26.25,8,8,0,0,0-6-3.93l-23.72-2.64q-1.48-1.56-3-3L186,40.54a8,8,0,0,0-3.94-6,107.29,107.29,0,0,0-26.25-10.86,8,8,0,0,0-7.06,1.48L130.16,40Q128,40,125.84,40L107.2,25.11a8,8,0,0,0-7.06-1.48A107.6,107.6,0,0,0,73.89,34.51a8,8,0,0,0-3.93,6L67.32,64.27q-1.56,1.49-3,3L40.54,70a8,8,0,0,0-6,3.94,107.71,107.71,0,0,0-10.87,26.25,8,8,0,0,0,1.49,7.06L40,125.84Q40,128,40,130.16L25.11,148.8a8,8,0,0,0-1.48,7.06,107.6,107.6,0,0,0,10.88,26.25,8,8,0,0,0,6,3.93l23.72,2.64q1.49,1.56,3,3L70,215.46a8,8,0,0,0,3.94,6,107.71,107.71,0,0,0,26.25,10.87,8,8,0,0,0,7.06-1.49L125.84,216q2.16.06,4.32,0l18.64,14.92a8,8,0,0,0,7.06,1.48,107.21,107.21,0,0,0,26.25-10.88,8,8,0,0,0,3.93-6l2.64-23.72q1.56-1.48,3-3L215.46,186a8,8,0,0,0,6-3.94,107.71,107.71,0,0,0,10.87-26.25,8,8,0,0,0-1.49-7.06ZM128,168a40,40,0,1,1,40-40A40,40,0,0,1,128,168Z" />
                    ) : (
                      <>
                        <path d="M207.86,123.18l16.78-21a99.14,99.14,0,0,0-10.07-24.29l-26.7-3a81,81,0,0,0-6.81-6.81l-3-26.71a99.43,99.43,0,0,0-24.3-10l-21,16.77a81.59,81.59,0,0,0-9.64,0l-21-16.78A99.14,99.14,0,0,0,77.91,41.43l-3,26.7a81,81,0,0,0-6.81,6.81l-26.71,3a99.43,99.43,0,0,0-10,24.3l16.77,21a81.59,81.59,0,0,0,0,9.64l-16.78,21a99.14,99.14,0,0,0,10.07,24.29l26.7,3a81,81,0,0,0,6.81,6.81l3,26.71a99.43,99.43,0,0,0,24.3,10l21-16.77a81.59,81.59,0,0,0,9.64,0l21,16.78a99.14,99.14,0,0,0,24.29-10.07l3-26.7a81,81,0,0,0,6.81-6.81l26.71-3a99.43,99.43,0,0,0,10-24.3l-16.77-21A81.59,81.59,0,0,0,207.86,123.18ZM128,168a40,40,0,1,1,40-40A40,40,0,0,1,128,168Z" opacity="0.2" />
                        <path d="M128,80a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,80Zm0,80a32,32,0,1,1,32-32A32,32,0,0,1,128,160Zm88-29.84q.06-2.16,0-4.32l14.92-18.64a8,8,0,0,0,1.48-7.06,107.6,107.6,0,0,0-10.88-26.25,8,8,0,0,0-6-3.93l-23.72-2.64q-1.48-1.56-3-3L186,40.54a8,8,0,0,0-3.94-6,107.29,107.29,0,0,0-26.25-10.86,8,8,0,0,0-7.06,1.48L130.16,40Q128,40,125.84,40L107.2,25.11a8,8,0,0,0-7.06-1.48A107.6,107.6,0,0,0,73.89,34.51a8,8,0,0,0-3.93,6L67.32,64.27q-1.56,1.49-3,3L40.54,70a8,8,0,0,0-6,3.94,107.71,107.71,0,0,0-10.87,26.25,8,8,0,0,0,1.49,7.06L40,125.84Q40,128,40,130.16L25.11,148.8a8,8,0,0,0-1.48,7.06,107.6,107.6,0,0,0,10.88,26.25,8,8,0,0,0,6,3.93l23.72,2.64q1.49,1.56,3,3L70,215.46a8,8,0,0,0,3.94,6,107.71,107.71,0,0,0,26.25,10.87,8,8,0,0,0,7.06-1.49L125.84,216q2.16.06,4.32,0l18.64,14.92a8,8,0,0,0,7.06,1.48,107.21,107.21,0,0,0,26.25-10.88,8,8,0,0,0,3.93-6l2.64-23.72q1.56-1.48,3-3L215.46,186a8,8,0,0,0,6-3.94,107.71,107.71,0,0,0,10.87-26.25,8,8,0,0,0-1.49-7.06Zm-16.1-6.5a73.93,73.93,0,0,1,0,8.68,8,8,0,0,0,1.74,5.48l14.19,17.73a91.57,91.57,0,0,1-6.23,15L187,173.11a8,8,0,0,0-5.1,2.64,74.11,74.11,0,0,1-6.14,6.14,8,8,0,0,0-2.64,5.1l-2.51,22.58a91.32,91.32,0,0,1-15,6.23l-17.74-14.19a8,8,0,0,0-5-1.75h-.48a73.93,73.93,0,0,1-8.68,0,8.06,8.06,0,0,0-5.48,1.74L100.45,215.8a91.57,91.57,0,0,1-15-6.23L82.89,187a8,8,0,0,0-2.64-5.1,74.11,74.11,0,0,1-6.14-6.14,8,8,0,0,0-5.1-2.64L46.43,170.6a91.32,91.32,0,0,1-6.23-15l14.19-17.74a8,8,0,0,0,1.74-5.48,73.93,73.93,0,0,1,0-8.68,8,8,0,0,0-1.74-5.48L40.2,100.45a91.57,91.57,0,0,1,6.23-15L69,82.89a8,8,0,0,0,5.1-2.64,74.11,74.11,0,0,1,6.14-6.14A8,8,0,0,0,82.89,69L85.4,46.43a91.32,91.32,0,0,1,15-6.23l17.74,14.19a8,8,0,0,0,5.48,1.74,73.93,73.93,0,0,1,8.68,0,8.06,8.06,0,0,0,5.48-1.74L155.55,40.2a91.57,91.57,0,0,1,15,6.23L173.11,69a8,8,0,0,0,2.64,5.1,74.11,74.11,0,0,1,6.14,6.14,8,8,0,0,0,5.1,2.64l22.58,2.51a91.32,91.32,0,0,1,6.23,15l-14.19,17.74A8,8,0,0,0,199.87,123.66Z" />
                      </>
                    )}
                  </svg>
                  <span>Settings</span>
                </button>
              </li>
            </ul>
          </div>
        </nav>
      </div>

    </div>
  );

  return (
    <div className="min-h-screen bg-neutral-50/70 text-neutral-900">
      {/* Desktop-Responsive Hub Navbar (matches /dashboard) */}
      <HubHeaderBar
        zIndexClass="z-50"
        leftMobileControl={
          <button
            type="button"
            onClick={() => setMobileSidebarOpen((prev) => !prev)}
            aria-label={
              mobileSidebarOpen
                ? 'Close chatbot workspace menu'
                : 'Open chatbot workspace menu'
            }
            aria-expanded={mobileSidebarOpen}
            className={`rounded-lg p-1.5 text-neutral-700 transition-colors lg:hidden ${
              mobileSidebarOpen
                ? 'bg-neutral-100 hover:bg-neutral-200/70'
                : 'hover:bg-neutral-100'
            }`}
          >
            {mobileSidebarOpen ? (
              <X className="h-5 w-5" strokeWidth={1.85} />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={1.85} />
            )}
          </button>
        }
      />

      <div className="flex lg:pl-[240px] xl:pl-[288px]">
        {/* Desktop Scoped Left Sidebar */}
        <aside
          id="sideNavigation"
          className="fixed top-16 bottom-0 left-0 z-30 hidden border-r border-gray-200 bg-white lg:flex lg:w-[240px] xl:w-[288px]"
        >
          <div className="h-full w-full overflow-hidden">
            {SidebarNav}
          </div>
        </aside>

        {/* Mobile Slide-Over Sidebar Drawer (sits cleanly beneath the h-16 header) */}
        {mobileSidebarOpen && (
          <div className="fixed inset-x-0 top-16 bottom-0 z-40 flex lg:hidden">
            <div
              className="fixed inset-x-0 top-16 bottom-0 bg-neutral-950/35"
              onClick={() => setMobileSidebarOpen(false)}
            />
            <aside className="relative z-10 h-full w-72 max-w-[85vw] overflow-hidden border-r border-gray-200 bg-white shadow-xl">
              {SidebarNav}
            </aside>
          </div>
        )}

        {/* Main Workspace Content */}
        {activeTab === 'logs' && !isLoading && agent && agentCalls.length === 0 ? (
          <main className="min-w-0 flex-1 min-h-[calc(100vh-4rem)] overflow-y-auto overflow-x-hidden bg-white border-l border-gray-200 flex flex-col lg:flex-row">
            <div className="flex flex-1 items-center justify-center">
              <div className="w-full max-w-xs text-center">
                <Image
                  src="https://b-cdn.sitegpt.ai/images/illustration-no-messages.svg"
                  alt=""
                  width={256}
                  height={256}
                  className="h-auto w-64 mx-auto"
                  referrerPolicy="no-referrer"
                />
                <p className="text-lg font-semibold text-gray-900 mt-4">
                  It’s quiet in here...
                </p>
                <p className="text-sm font-normal text-gray-600 mt-1">
                  You don’t have any conversations at the moment, but once you do they will show up here.
                </p>
              </div>
            </div>
          </main>
        ) : (
        <main
          className={
            activeTab === 'logs'
              ? 'min-w-0 flex-1 h-[calc(100dvh-4rem)] overflow-y-hidden overflow-x-hidden bg-white border-gray-200 flex flex-col lg:border-l lg:flex-row lg:h-[calc(100vh-4rem)]'
              : activeTab === 'custom-responses'
              ? 'min-w-0 flex-1 overflow-y-hidden overflow-x-hidden bg-white border-l border-gray-200 flex flex-col h-[calc(100vh-4rem)]'
              : activeTab === 'leads'
                ? 'min-h-0 flex-1 overflow-y-auto bg-white'
                : activeTab === 'text-snippets' ||
                    activeTab === 'analytics' ||
                    activeTab === 'embed' ||
                    activeTab === 'human-support' ||
                    activeTab === 'followup-prompts' ||
                    activeTab === 'quick-prompts' ||
                    activeTab === 'members' ||
                    activeTab === 'auto-sync'
                  ? 'min-w-0 flex-1 overflow-y-auto overflow-x-hidden bg-white border-l border-gray-200'
                  : activeTab === 'appearance'
                    ? 'min-h-0 min-w-0 flex-1 overflow-x-clip bg-white'
                    : activeTab === 'dashboard' ||
                        activeTab === 'integrations' ||
                        activeTab === 'links' ||
                        activeTab === 'settings' ||
                        activeTab === 'files' ||
                        activeTab === 'localization' ||
                        activeTab === 'personas' ||
                        activeTab === 'prompts'
                      ? 'min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden bg-white'
                      : 'min-w-0 flex-1 px-4 py-6 sm:px-8'
          }
        >
          <div
            className={
              activeTab === 'logs'
                ? 'flex min-h-0 flex-1 flex-col lg:flex-row w-full'
                : activeTab === 'custom-responses'
                ? 'flex min-h-0 flex-1 flex-col'
                : activeTab === 'dashboard' ||
                    activeTab === 'integrations' ||
                    activeTab === 'links' ||
                    activeTab === 'settings' ||
                    activeTab === 'files' ||
                    activeTab === 'text-snippets' ||
                    activeTab === 'analytics' ||
                    activeTab === 'embed' ||
                    activeTab === 'leads' ||
                    activeTab === 'human-support' ||
                    activeTab === 'followup-prompts' ||
                    activeTab === 'quick-prompts' ||
                    activeTab === 'members' ||
                    activeTab === 'auto-sync' ||
                    activeTab === 'appearance' ||
                    activeTab === 'localization' ||
                    activeTab === 'personas' ||
                    activeTab === 'prompts'
                  ? activeTab === 'dashboard' ||
                    activeTab === 'text-snippets' ||
                    activeTab === 'analytics' ||
                    activeTab === 'embed' ||
                    activeTab === 'leads' ||
                    activeTab === 'human-support' ||
                    activeTab === 'followup-prompts' ||
                    activeTab === 'quick-prompts' ||
                    activeTab === 'members' ||
                    activeTab === 'auto-sync' ||
                    (isLoading && !agent)
                    ? 'px-4 py-6 sm:px-6 sm:py-8'
                    : ''
                  : 'mx-auto max-w-4xl'
            }
          >
            {isLoading && !agent ? (
              <AgentDashboardSkeleton />
            ) : !agent ? (
              <div className="space-y-6">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-neutral-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Chatbots
                </Link>
                <EmptyState
                  icon={Sparkles}
                  title="Chatbot not found"
                  description="This AI chatbot may have been deleted or belongs to a different workspace."
                  actionLabel="Return to Chatbots"
                  onAction={() => router.push('/dashboard')}
                />
              </div>
            ) : (
              <>
                {activeTab === 'dashboard' && (
                  <div className="space-y-8 pb-16">
                    {/* Header Row */}
                    <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                      <div>
                        <div className="inline-flex items-center gap-3">
                          <h1 className="font-display text-[30px] sm:text-[32px] font-bold leading-[1.1] tracking-[-0.03em] text-[#18181b]">
                            Dashboard
                          </h1>
                        </div>
                      </div>
                    </div>

                    {/* Metrics Grid */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3">
                      {/* Total Links */}
                      <button
                        type="button"
                        onClick={() => handleSelectTab('links')}
                        className="group cursor-pointer text-left bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-150 rounded-xl border border-neutral-200/90 hover:border-neutral-300/90 hover:shadow-[0_4px_12px_rgba(15,23,42,0.06)]"
                      >
                        <div className="p-6">
                          <div className="flex items-start gap-3">
                            <svg aria-hidden="true" className="h-8 w-8 shrink-0 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256"><path d="M208,32H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM128.57,189.66l-5.46,5.45a44,44,0,0,1-62.22-62.22l24-24a44.08,44.08,0,0,1,55.56-5.48,8,8,0,0,1-8.9,13.3A28,28,0,0,0,96.2,120.2l-24,24a28,28,0,0,0,39.6,39.6l5.45-5.46a8,8,0,0,1,11.32,11.32Zm66.54-66.55-24,24a44.08,44.08,0,0,1-55.56,5.48,8,8,0,0,1,8.9-13.3,28.06,28.06,0,0,0,35.35-3.49l24-24a28,28,0,0,0-39.6-39.6l-5.45,5.46a8,8,0,0,1-11.32-11.32l5.46-5.45a44,44,0,0,1,62.22,62.22Z" /></svg>
                            <div className="min-w-0 flex-1">
                              <p className="text-[13.5px] font-medium text-neutral-600 transition-colors duration-150 group-hover:text-neutral-900">
                                Total Links
                              </p>
                              <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                                {showKnowledgeSkeleton ? (
                                  <>
                                    <div className="flex-1 py-1">
                                      <Skeleton className="h-8 w-16 rounded-md" />
                                    </div>
                                    <span className="inline-flex items-center gap-1 text-[13px] font-semibold leading-6 text-blue-600">
                                      View All Links
                                      <ChevronRight className="h-4 w-4" />
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <p
                                      className={`flex-1 text-[30px] font-bold tracking-[-0.025em] tabular-nums ${
                                        linksCount === 0 ? 'text-neutral-400' : 'text-neutral-900'
                                      }`}
                                    >
                                      {linksCount}
                                    </p>
                                    {linksCount === 0 ? (
                                      <div className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-[13px] font-semibold text-white shadow-[0_1px_2px_rgba(37,99,235,0.24)] transition-all duration-150 hover:bg-blue-700">
                                        <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                                        Add
                                      </div>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-[13px] font-semibold leading-6 text-blue-600 transition-all duration-150 group-hover:gap-1.5 group-hover:text-blue-700">
                                        View All Links
                                        <ChevronRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                                      </span>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </button>

                      {/* Total Files */}
                      <button
                        type="button"
                        onClick={() => handleSelectTab('files')}
                        className={`group cursor-pointer text-left bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-150 rounded-xl ${
                          !showKnowledgeSkeleton && filesCount === 0
                            ? 'border-2 border-dashed border-blue-400 hover:bg-blue-50/30 hover:shadow-[0_4px_12px_rgba(15,23,42,0.06)] hover:border-blue-500'
                            : 'border border-neutral-200/90 hover:border-neutral-300/90 hover:shadow-[0_4px_12px_rgba(15,23,42,0.06)]'
                        }`}
                      >
                        <div className="p-6">
                          <div className="flex items-start gap-3">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50">
                              <svg aria-hidden="true" className="h-5 w-5 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256"><path d="M213.66,66.34l-40-40A8,8,0,0,0,168,24H88A16,16,0,0,0,72,40V56H56A16,16,0,0,0,40,72V216a16,16,0,0,0,16,16H168a16,16,0,0,0,16-16V200h16a16,16,0,0,0,16-16V72A8,8,0,0,0,213.66,66.34ZM136,192H88a8,8,0,0,1,0-16h48a8,8,0,0,1,0,16Zm0-32H88a8,8,0,0,1,0-16h48a8,8,0,0,1,0,16Zm64,24H184V104a8,8,0,0,0-2.34-5.66l-40-40A8,8,0,0,0,136,56H88V40h76.69L200,75.31Z" /></svg>
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-[13.5px] font-medium text-neutral-600 transition-colors duration-150 group-hover:text-neutral-900">
                                Total Files
                              </p>
                              <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                                {showKnowledgeSkeleton ? (
                                  <>
                                    <div className="flex-1 py-1">
                                      <Skeleton className="h-8 w-16 rounded-md" />
                                    </div>
                                    <span className="inline-flex items-center gap-1 text-[13px] font-semibold leading-6 text-blue-600">
                                      View All Files
                                      <ChevronRight className="h-4 w-4" />
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <p
                                      className={`flex-1 text-[30px] font-bold tracking-[-0.025em] tabular-nums ${
                                        filesCount === 0 ? 'text-neutral-400' : 'text-neutral-900'
                                      }`}
                                    >
                                      {filesCount}
                                    </p>
                                    {filesCount === 0 ? (
                                      <div className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-[13px] font-semibold text-white shadow-[0_1px_2px_rgba(37,99,235,0.24)] transition-all duration-150 hover:bg-blue-700">
                                        <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                                        Add
                                      </div>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-[13px] font-semibold leading-6 text-blue-600 transition-all duration-150 group-hover:gap-1.5 group-hover:text-blue-700">
                                        View All Files
                                        <ChevronRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                                      </span>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </button>

                      {/* Total Custom Responses */}
                      <button
                        type="button"
                        onClick={() => handleSelectTab('custom-responses')}
                        className={`group cursor-pointer text-left bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-150 rounded-xl ${
                          !showCustomResponsesSkeleton && customResponsesCount === 0
                            ? 'border-2 border-dashed border-blue-400 hover:bg-blue-50/30 hover:shadow-[0_4px_12px_rgba(15,23,42,0.06)] hover:border-blue-500'
                            : 'border border-neutral-200/90 hover:border-neutral-300/90 hover:shadow-[0_4px_12px_rgba(15,23,42,0.06)]'
                        }`}
                      >
                        <div className="p-6">
                          <div className="flex items-start gap-3">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50">
                              <svg aria-hidden="true" className="h-5 w-5 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256"><path d="M116,72v88a48.05,48.05,0,0,1-48,48,8,8,0,0,1,0-16,32,32,0,0,0,32-32v-8H40a16,16,0,0,1-16-16V72A16,16,0,0,1,40,56h60A16,16,0,0,1,116,72ZM216,56H156a16,16,0,0,0-16,16v64a16,16,0,0,0,16,16h60v8a32,32,0,0,1-32,32,8,8,0,0,0,0,16,48.05,48.05,0,0,0,48-48V72A16,16,0,0,0,216,56Z" /></svg>
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-[13.5px] font-medium text-neutral-600 transition-colors duration-150 group-hover:text-neutral-900">
                                Total Custom Responses
                              </p>
                              <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                                {showCustomResponsesSkeleton ? (
                                  <>
                                    <div className="flex-1 py-1">
                                      <Skeleton className="h-8 w-16 rounded-md" />
                                    </div>
                                    <span className="inline-flex items-center gap-1 text-[13px] font-semibold leading-6 text-blue-600">
                                      View All Responses
                                      <ChevronRight className="h-4 w-4" />
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <p
                                      className={`flex-1 text-[30px] font-bold tracking-[-0.025em] tabular-nums ${
                                        customResponsesCount === 0
                                          ? 'text-neutral-400'
                                          : 'text-neutral-900'
                                      }`}
                                    >
                                      {customResponsesCount}
                                    </p>
                                    {customResponsesCount === 0 ? (
                                      <div className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-[13px] font-semibold text-white shadow-[0_1px_2px_rgba(37,99,235,0.24)] transition-all duration-150 hover:bg-blue-700">
                                        <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                                        Add
                                      </div>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-[13px] font-semibold leading-6 text-blue-600 transition-all duration-150 group-hover:gap-1.5 group-hover:text-blue-700">
                                        View All Responses
                                        <ChevronRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                                      </span>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </button>

                      {/* Total Messages */}
                      <div className="group rounded-xl border border-neutral-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-150 hover:border-neutral-300/90 hover:shadow-[0_4px_12px_rgba(15,23,42,0.06)]">
                        <div className="p-6">
                          <div className="flex items-start gap-3">
                            <svg aria-hidden="true" className="h-8 w-8 shrink-0 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256"><path d="M208,32H184V24a8,8,0,0,0-16,0v8H88V24a8,8,0,0,0-16,0v8H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32Zm0,48H48V48H72v8a8,8,0,0,0,16,0V48h80v8a8,8,0,0,0,16,0V48h24Z" /></svg>
                            <div className="min-w-0 flex-1">
                              <p className="text-[13.5px] font-medium text-neutral-600 transition-colors duration-200 group-hover:text-neutral-900">
                                Total Messages
                              </p>
                              <div className="mt-2 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
                                {showCallsSkeleton ? (
                                  <div className="flex-1 py-1.5">
                                    <Skeleton className="h-8 w-16 rounded-md" />
                                  </div>
                                ) : (
                                  <p className="flex-1 text-[30px] font-bold tracking-[-0.025em] text-neutral-900 tabular-nums">
                                    {agentCalls.length}
                                  </p>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleSelectTab('logs')}
                                  className="inline-flex cursor-pointer items-center gap-1 text-[13px] font-semibold leading-6 text-blue-600 transition-all duration-150 hover:gap-1.5 hover:text-blue-700"
                                >
                                  View Chat History
                                  <ChevronRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Positive Feedback */}
                      <div className="group rounded-xl border border-neutral-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-150 hover:border-neutral-300/90 hover:shadow-[0_4px_12px_rgba(15,23,42,0.06)]">
                        <div className="p-6">
                          <div className="flex items-start gap-3">
                            <svg aria-hidden="true" className="h-8 w-8 shrink-0 text-green-600" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256"><path d="M234,80.12A24,24,0,0,0,216,72H160V56a40,40,0,0,0-40-40,8,8,0,0,0-7.16,4.42L75.06,96H32a16,16,0,0,0-16,16v88a16,16,0,0,0,16,16H204a24,24,0,0,0,23.82-21l12-96A24,24,0,0,0,234,80.12ZM32,112H72v88H32Z" /></svg>
                            <div className="min-w-0 flex-1">
                              <p className="text-[13.5px] font-medium text-neutral-600 transition-colors duration-200 group-hover:text-neutral-900">
                                Positive Feedback
                              </p>
                              <div className="mt-2 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
                                {showFeedbackSkeleton ? (
                                  <div className="flex-1 py-1.5">
                                    <Skeleton className="h-8 w-16 rounded-md" />
                                  </div>
                                ) : (
                                  <p className="flex-1 text-[30px] font-bold tracking-[-0.025em] text-neutral-900 tabular-nums">
                                    {feedbackStats.positivePct}%
                                  </p>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleSelectTab('logs')}
                                  className="inline-flex cursor-pointer items-center gap-1 text-[13px] font-semibold leading-6 text-blue-600 transition-all duration-150 hover:gap-1.5 hover:text-blue-700"
                                >
                                  View Feedback
                                  <ChevronRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Negative Feedback */}
                      <div className="group rounded-xl border border-neutral-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-150 hover:border-neutral-300/90 hover:shadow-[0_4px_12px_rgba(15,23,42,0.06)]">
                        <div className="p-6">
                          <div className="flex items-start gap-3">
                            <svg aria-hidden="true" className="h-8 w-8 shrink-0 text-red-600" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256"><path d="M239.82,157l-12-96A24,24,0,0,0,204,40H32A16,16,0,0,0,16,56v88a16,16,0,0,0,16,16H75.06l37.78,75.58A8,8,0,0,0,120,240a40,40,0,0,0,40-40V184h56a24,24,0,0,0,23.82-27ZM72,144H32V56H72Z" /></svg>
                            <div className="min-w-0 flex-1">
                              <p className="text-[13.5px] font-medium text-neutral-600 transition-colors duration-200 group-hover:text-neutral-900">
                                Negative Feedback
                              </p>
                              <div className="mt-2 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
                                {showFeedbackSkeleton ? (
                                  <div className="flex-1 py-1.5">
                                    <Skeleton className="h-8 w-16 rounded-md" />
                                  </div>
                                ) : (
                                  <p className="flex-1 text-[30px] font-bold tracking-[-0.025em] text-neutral-900 tabular-nums">
                                    {feedbackStats.negativePct}%
                                  </p>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleSelectTab('custom-responses')}
                                  className="inline-flex cursor-pointer items-center gap-1 text-[13px] font-semibold leading-6 text-blue-600 transition-all duration-150 hover:gap-1.5 hover:text-blue-700"
                                >
                                  Review Queue
                                  <ChevronRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Total Pages Consumed */}
                      <div className="group rounded-xl border border-neutral-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-150 hover:border-neutral-300/90 hover:shadow-[0_4px_12px_rgba(15,23,42,0.06)]">
                        <div className="p-6">
                          <div className="flex items-start gap-3">
                            <svg aria-hidden="true" className="h-8 w-8 shrink-0 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256"><path d="M208,32H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM80,208H48V48H80Zm96-56H112a8,8,0,0,1,0-16h64a8,8,0,0,1,0,16Zm0-32H112a8,8,0,0,1,0-16h64a8,8,0,0,1,0,16Z" /></svg>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <p className="text-[13.5px] font-medium text-neutral-600 transition-colors duration-200 group-hover:text-neutral-900">
                                  Total Pages Consumed
                                </p>
                                <div
                                  className="relative shrink-0"
                                  onMouseEnter={() => setPagesInfoOpen(true)}
                                  onMouseLeave={() => setPagesInfoOpen(false)}
                                >
                                  <button
                                    type="button"
                                    onClick={() => setPagesInfoOpen((prev) => !prev)}
                                    onFocus={() => setPagesInfoOpen(true)}
                                    onBlur={() => setPagesInfoOpen(false)}
                                    aria-label="A page represents 2,500 cleaned characters of content from your sources. Each webpage, document, or content unit is divided into pages based on this measurement."
                                    className="group/info cursor-pointer p-1"
                                  >
                                    <Info className="h-4 w-4 text-neutral-400 group-hover/info:text-neutral-600" />
                                  </button>
                                  {pagesInfoOpen && (
                                    <div
                                      role="tooltip"
                                      className="absolute bottom-full left-0 z-30 mb-2 w-64 rounded-lg bg-neutral-900 p-2.5 text-xs font-normal leading-relaxed text-white shadow-lg"
                                    >
                                      A page represents 2,500 cleaned characters of content from your sources. Each webpage, document, or content unit is divided into pages based on this measurement.
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="mt-2 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
                                {showKnowledgeSkeleton ? (
                                  <div className="flex-1 py-1.5">
                                    <Skeleton className="h-8 w-16 rounded-md" />
                                  </div>
                                ) : (
                                  <p className="flex-1 text-[30px] font-bold tracking-[-0.025em] text-neutral-900 tabular-nums">
                                    {pagesConsumed}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <hr className="border-neutral-200/80" />

                    {/* Status & Preview */}
                    <div className="space-y-4 sm:space-y-6">
                      <div className="inline-flex items-center gap-3">
                        <h2 className="font-display text-[19px] font-bold tracking-[-0.02em] text-[#18181b]">
                          Status &amp; Preview
                        </h2>
                      </div>

                      <div className="relative overflow-hidden rounded-xl border border-neutral-200/90 bg-neutral-50/70 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                        <div className="p-6">
                          {agentKnowledge.length === 0 ? (
                            <div className="flex items-start gap-3">
                              <PenLine className="h-5 w-5 shrink-0 text-neutral-600 mt-0.5" />
                              <div className="max-w-xl">
                                <p className="text-[14px] font-semibold tracking-[-0.01em] text-[#18181b]">
                                  Your chatbot doesn&apos;t know anything yet.
                                </p>
                                <p className="mt-1 text-[13.5px] font-normal leading-relaxed text-[#52525b]">
                                  Add links, files, or custom responses to train your chatbot and bring it to life!
                                </p>
                                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                                  <button
                                    type="button"
                                    onClick={() => handleSelectTab('links')}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-gray-200 bg-white px-3.5 py-1.5 text-[13.5px] font-semibold tracking-[-0.01em] text-[#18181b] shadow-xs transition-colors duration-150 hover:bg-gray-50 active:scale-[0.99]"
                                  >
                                    <Plus className="h-3.5 w-3.5 text-blue-600" strokeWidth={2.5} />
                                    Add Links
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSelectTab('files')}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-gray-200 bg-white px-3.5 py-1.5 text-[13.5px] font-semibold tracking-[-0.01em] text-[#18181b] shadow-xs transition-colors duration-150 hover:bg-gray-50 active:scale-[0.99]"
                                  >
                                    <Plus className="h-3.5 w-3.5 text-blue-600" strokeWidth={2.5} />
                                    Add Files
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSelectTab('custom-responses')}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-gray-200 bg-white px-3.5 py-1.5 text-[13.5px] font-semibold tracking-[-0.01em] text-[#18181b] shadow-xs transition-colors duration-150 hover:bg-gray-50 active:scale-[0.99]"
                                  >
                                    <Plus className="h-3.5 w-3.5 text-blue-600" strokeWidth={2.5} />
                                    Add Custom Responses
                                  </button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-start gap-3">
                              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
                              <div className="max-w-xl">
                                <p className="text-[14px] font-semibold tracking-[-0.01em] text-[#18181b]">
                                  {agent.name} is trained with {agentKnowledge.length}{' '}
                                  knowledge source{agentKnowledge.length === 1 ? '' : 's'}.
                                </p>
                                <p className="mt-1 text-[13.5px] font-normal leading-relaxed text-[#52525b]">
                                  Your chatbot can answer questions from your indexed sources ({pagesConsumed} page{pagesConsumed === 1 ? '' : 's'}). Test it anytime using the floating chat bubble.
                                </p>
                                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                                  <button
                                    type="button"
                                    onClick={() => handleSelectTab('links')}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-gray-200 bg-white px-3.5 py-1.5 text-[13.5px] font-semibold tracking-[-0.01em] text-[#18181b] shadow-xs transition-colors duration-150 hover:bg-gray-50 active:scale-[0.99]"
                                  >
                                    <Plus className="h-3.5 w-3.5 text-blue-600" strokeWidth={2.5} />
                                    Add Links
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSelectTab('files')}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-gray-200 bg-white px-3.5 py-1.5 text-[13.5px] font-semibold tracking-[-0.01em] text-[#18181b] shadow-xs transition-colors duration-150 hover:bg-gray-50 active:scale-[0.99]"
                                  >
                                    <Plus className="h-3.5 w-3.5 text-blue-600" strokeWidth={2.5} />
                                    Add Files
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSelectTab('custom-responses')}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-gray-200 bg-white px-3.5 py-1.5 text-[13.5px] font-semibold tracking-[-0.01em] text-[#18181b] shadow-xs transition-colors duration-150 hover:bg-gray-50 active:scale-[0.99]"
                                  >
                                    <Plus className="h-3.5 w-3.5 text-blue-600" strokeWidth={2.5} />
                                    Add Custom Responses
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <hr className="border-neutral-200/80" />

                    {/* Installation */}
                    <div className="space-y-4 sm:space-y-6">
                      <div className="inline-flex items-center gap-3">
                        <h2 className="font-display text-[19px] font-bold tracking-[-0.02em] text-[#18181b]">
                          Installation
                        </h2>
                      </div>

                      {/* Chatbot ID */}
                      <div className="rounded-xl border border-blue-200/80 bg-blue-50/70 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                        <div className="p-6">
                          <div className="flex items-start gap-3">
                            <Copy className="h-5 w-5 shrink-0 text-blue-600 mt-0.5" />
                            <div className="min-w-0 flex-1">
                              <h3 className="font-display text-[15px] font-semibold tracking-[-0.015em] text-blue-950">
                                Chatbot ID
                              </h3>
                              <p className="mt-1 text-[13.5px] font-normal leading-relaxed text-blue-800/80">
                                This is your unique chatbot identifier. Use this ID when integrating with third-party platforms like WordPress plugins.
                              </p>
                              <div className="mt-4 flex flex-wrap items-center gap-2">
                                <code className="select-all rounded-[10px] border border-blue-200/70 bg-blue-100/80 px-3 py-1.5 font-mono text-[13px] text-blue-900">
                                  {agent.id}
                                </code>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopyDashboardValue('id', agent.id)
                                  }
                                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-blue-200/80 bg-white/85 px-3 py-1.5 text-[13px] font-semibold tracking-[-0.01em] text-blue-700 shadow-2xs transition-colors duration-150 hover:bg-white hover:text-blue-800 active:scale-[0.98]"
                                >
                                  <Copy className="h-3.5 w-3.5" />
                                  Copy
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Embed Code */}
                      <div className="rounded-xl border border-blue-200/80 bg-blue-50/70 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                        <div className="p-6">
                          <div className="flex items-start gap-3">
                            <Code2 className="h-5 w-5 shrink-0 text-blue-600 mt-0.5" />
                            <div className="min-w-0 flex-1">
                              <h3 className="font-display text-[15px] font-semibold tracking-[-0.015em] text-blue-950">
                                Embed Code
                              </h3>
                              <p className="mt-1 text-[13.5px] font-normal leading-relaxed text-blue-800/80">
                                Copy this universal snippet and paste it into your HTML, React, or Next.js site to embed your chatbot.
                              </p>
                              <div className="mt-4">
                                <div className="relative max-w-2xl rounded-[10px] border border-blue-200/70 bg-blue-100/80 p-3.5">
                                  <code className="block select-all break-words pr-20 font-mono text-[12px] leading-relaxed text-blue-900">
                                    {dashboardEmbedCode}
                                  </code>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopyDashboardValue(
                                        'embed',
                                        dashboardEmbedCode
                                      )
                                    }
                                    className="absolute right-2 top-2 inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-blue-200/80 bg-white/90 px-3 py-1 text-[12.5px] font-semibold tracking-[-0.01em] text-blue-700 shadow-2xs transition-colors duration-150 hover:bg-white hover:text-blue-800 active:scale-[0.98]"
                                  >
                                    <Copy className="h-3.5 w-3.5" />
                                    Copy
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'embed' && (
                  <EmbedView scopedAgentId={agent.id} embedded />
                )}



                {activeTab === 'links' && <ChatbotLinksView agent={agent} />}

                {activeTab === 'files' && (
                  <KnowledgeBaseView
                    key="files"
                    scopedAgentId={agent.id}
                    initialSourceType="document"
                    embedded
                  />
                )}

                {activeTab === 'auto-sync' && (
                  <ChatbotAutoSyncView key={`${agent.id}-autosync`} agent={agent} />
                )}

                {activeTab === 'custom-responses' && (
                  <>
                    {(qnaStatusMenuOpen || qnaFilterMenuOpen) && (
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => {
                          setQnaStatusMenuOpen(false);
                          setQnaFilterMenuOpen(false);
                        }}
                      />
                    )}
                    <div className="border-b border-gray-200 p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="inline-flex items-center gap-3">
                            <h1 className="text-3xl font-bold text-gray-900">
                              Custom Responses
                            </h1>
                            <button
                              type="button"
                              onClick={() => setQnaTutorialOpen(true)}
                              className="inline-flex items-center justify-center gap-1.5 bg-blue-600 text-sm font-semibold text-white shadow-xs ring-1 ring-inset ring-blue-600 transition-all duration-150 rounded-lg px-2.5 py-1.5 hover:bg-blue-700 hover:ring-blue-700"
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
                        <button
                          type="button"
                          onClick={() => {
                            setQnaAddOrigin('manual');
                            setQnaFlaggedBotReply(undefined);
                            setQnaNewQuestion('');
                            setQnaNewAnswer('');
                            setQnaNewMode('exact');
                            setQnaNewVariants('');
                            setQnaAddModalOpen(true);
                          }}
                          className="inline-flex items-center justify-center gap-2 bg-blue-600 text-sm font-semibold text-white shadow-sm transition-all duration-150 rounded-xl px-3 py-2.5 hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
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
                          Add
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-1 overflow-y-auto">
                      <div className="flex w-full shrink-0 flex-col bg-white lg:max-w-xs 2xl:max-w-sm">
                        <div className="flex h-16 shrink-0 items-center justify-between gap-4 p-4">
                          <div className="flex w-full items-center gap-4">
                            <div className="relative z-20">
                              <button
                                type="button"
                                id="qna-status-menu-button"
                                aria-expanded={qnaStatusMenuOpen}
                                aria-haspopup="true"
                                onClick={() => {
                                  setQnaStatusMenuOpen((prev) => !prev);
                                  setQnaFilterMenuOpen(false);
                                }}
                                className="inline-flex cursor-pointer appearance-none items-center gap-1 text-sm font-semibold text-gray-900 transition-all duration-150 rounded-lg px-2 py-1.5 hover:bg-gray-100 focus:bg-gray-100 active:bg-gray-100"
                              >
                                {qnaStatusFilter === 'all'
                                  ? 'All'
                                  : qnaStatusFilter === 'open'
                                    ? 'Open'
                                    : 'Updated'}
                                <svg
                                  aria-hidden="true"
                                  className="h-4 w-4"
                                  xmlns="http://www.w3.org/2000/svg"
                                  fill="currentColor"
                                  viewBox="0 0 256 256"
                                >
                                  <path d="M216.49,104.49l-80,80a12,12,0,0,1-17,0l-80-80a12,12,0,0,1,17-17L128,159l71.51-71.52a12,12,0,0,1,17,17Z" />
                                </svg>
                              </button>
                              {qnaStatusMenuOpen && (
                                <div className="absolute z-20 divide-gray-200 whitespace-nowrap bg-white shadow-xl left-0 top-8 mt-1.5 divide-y rounded-lg border border-gray-200">
                                  <div className="py-1" role="none">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setQnaStatusFilter('all');
                                        setQnaStatusMenuOpen(false);
                                      }}
                                      className="flex w-full items-center gap-3 text-sm font-medium text-gray-600 transition-all duration-200 px-4 py-2 hover:bg-gray-100 hover:text-gray-900"
                                    >
                                      <svg
                                        aria-hidden="true"
                                        className="h-4 w-4 shrink-0"
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="currentColor"
                                        viewBox="0 0 256 256"
                                      >
                                        <path d="M228.75,100.05c-3.52-3.67-7.15-7.46-8.34-10.33-1.06-2.56-1.14-7.83-1.21-12.47-.15-10-.34-22.44-9.18-31.27s-21.27-9-31.27-9.18c-4.64-.07-9.91-.15-12.47-1.21-2.87-1.19-6.66-4.82-10.33-8.34C148.87,20.46,140.05,12,128,12s-20.87,8.46-27.95,15.25c-3.67,3.52-7.46,7.15-10.33,8.34-2.56,1.06-7.83,1.14-12.47,1.21C67.25,37,54.81,37.14,46,46S37,67.25,36.8,77.25c-.07,4.64-.15,9.91-1.21,12.47-1.19,2.87-4.82,6.66-8.34,10.33C20.46,107.13,12,116,12,128S20.46,148.87,27.25,156c3.52,3.67,7.15,7.46,8.34,10.33,1.06,2.56,1.14,7.83,1.21,12.47.15,10,.34,22.44,9.18,31.27s21.27,9,31.27,9.18c4.64.07,9.91.15,12.47,1.21,2.87,1.19,6.66,4.82,10.33,8.34C107.13,235.54,116,244,128,244s20.87-8.46,27.95-15.25c3.67-3.52,7.46-7.15,10.33-8.34,2.56-1.06,7.83-1.14,12.47-1.21,10-.15,22.44-.34,31.27-9.18s9-21.27,9.18-31.27c.07-4.64.15-9.91,1.21-12.47,1.19-2.87,4.82-6.66,8.34-10.33C235.54,148.87,244,140.05,244,128S235.54,107.13,228.75,100.05Zm-17.32,39.29c-4.82,5-10.28,10.72-13.19,17.76-2.82,6.8-2.93,14.16-3,21.29-.08,5.36-.19,12.71-2.15,14.66s-9.3,2.07-14.66,2.15c-7.13.11-14.49.22-21.29,3-7,2.91-12.73,8.37-17.76,13.19C135.78,214.84,130.4,220,128,220s-7.78-5.16-11.34-8.57c-5-4.82-10.72-10.28-17.76-13.19-6.8-2.82-14.16-2.93-21.29-3-5.36-.08-12.71-.19-14.66-2.15s-2.07-9.3-2.15-14.66c-.11-7.13-.22-14.49-3-21.29-2.91-7-8.37-12.73-13.19-17.76C41.16,135.78,36,130.4,36,128s5.16-7.78,8.57-11.34c4.82-5,10.28-10.72,13.19-17.76,2.82-6.8,2.93-14.16,3-21.29C60.88,72.25,61,64.9,63,63s9.3-2.07,14.66-2.15c7.13-.11,14.49-.22,21.29-3,7-2.91,12.73-8.37,17.76-13.19C120.22,41.16,125.6,36,128,36s7.78,5.16,11.34,8.57c5,4.82,10.72,10.28,17.76,13.19,6.8,2.82,14.16,2.93,21.29,3,5.36.08,12.71.19,14.66,2.15s2.07,9.3,2.15,14.66c.11,7.13.22,14.49,3,21.29,2.91,7,8.37,12.73,13.19,17.76,3.41,3.56,8.57,8.94,8.57,11.34S214.84,135.78,211.43,139.34ZM144,180a16,16,0,1,1-16-16A16,16,0,0,1,144,180Zm28-72c0,18.37-13.69,33.88-32.27,38.56A12,12,0,0,1,116,144v-8a12,12,0,0,1,12-12c11,0,20-7.18,20-16s-9-16-20-16-20,7.18-20,16v4a12,12,0,0,1-24,0v-4c0-22.06,19.74-40,44-40S172,85.94,172,108Z" />
                                      </svg>
                                      All
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setQnaStatusFilter('open');
                                        setQnaStatusMenuOpen(false);
                                      }}
                                      className="flex w-full items-center gap-3 text-sm font-medium text-gray-600 transition-all duration-200 px-4 py-2 hover:bg-gray-100 hover:text-gray-900"
                                    >
                                      <svg
                                        aria-hidden="true"
                                        className="h-4 w-4 shrink-0"
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="currentColor"
                                        viewBox="0 0 256 256"
                                      >
                                        <path d="M208,28H48A20,20,0,0,0,28,48V208a20,20,0,0,0,20,20H208a20,20,0,0,0,20-20V48A20,20,0,0,0,208,28Zm-4,24v92H179.31a19.86,19.86,0,0,0-14.14,5.86L147,168H109L90.83,149.86A19.86,19.86,0,0,0,76.69,144H52V52ZM52,204V168H75l18.14,18.14A19.86,19.86,0,0,0,107.31,192h41.38a19.86,19.86,0,0,0,14.14-5.86L181,168h23v36Z" />
                                      </svg>
                                      Open
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setQnaStatusFilter('updated');
                                        setQnaStatusMenuOpen(false);
                                      }}
                                      className="flex w-full items-center gap-3 text-sm font-medium text-gray-600 transition-all duration-200 px-4 py-2 hover:bg-gray-100 hover:text-gray-900"
                                    >
                                      <svg
                                        aria-hidden="true"
                                        className="h-4 w-4 shrink-0"
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="currentColor"
                                        viewBox="0 0 256 256"
                                      >
                                        <path d="M79.51,144.49a12,12,0,1,1,17-17L112,143l47.51-47.52a12,12,0,0,1,17,17l-56,56a12,12,0,0,1-17,0ZM228,48V208a20,20,0,0,1-20,20H48a20,20,0,0,1-20-20V48A20,20,0,0,1,48,28H208A20,20,0,0,1,228,48Zm-24,4H52V204H204Z" />
                                      </svg>
                                      Updated
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>

                            <div className="relative ml-auto z-20">
                              <button
                                type="button"
                                id="qna-filter-menu-button"
                                aria-expanded={qnaFilterMenuOpen}
                                aria-haspopup="true"
                                onClick={() => {
                                  setQnaFilterMenuOpen((prev) => !prev);
                                  setQnaStatusMenuOpen(false);
                                }}
                                className="inline-flex cursor-pointer appearance-none items-center gap-1 border-dashed bg-white text-sm font-semibold text-gray-900 transition-all duration-150 rounded-lg border border-gray-300 px-2 py-1.5 hover:bg-gray-50 focus:bg-gray-100 active:bg-gray-100"
                              >
                                <svg
                                  aria-hidden="true"
                                  className="h-4 w-4"
                                  xmlns="http://www.w3.org/2000/svg"
                                  fill="currentColor"
                                  viewBox="0 0 256 256"
                                >
                                  <path d="M204,128a12,12,0,0,1-12,12H64a12,12,0,0,1,0-24H192A12,12,0,0,1,204,128Zm28-60H24a12,12,0,0,0,0,24H232a12,12,0,0,0,0-24Zm-80,96H104a12,12,0,0,0,0,24h48a12,12,0,0,0,0-24Z" />
                                </svg>
                                Filter
                              </button>
                              {qnaFilterMenuOpen && (
                                <div className="absolute z-20 divide-gray-200 whitespace-nowrap bg-white shadow-xl left-0 top-8 mt-1.5 divide-y rounded-lg border border-gray-200">
                                  <div className="py-1" role="none">
                                    <p className="text-xs font-medium text-gray-500 px-4 py-2">
                                      Type
                                    </p>
                                    <div className="relative flex items-center gap-3 transition-all duration-150 px-4 py-2 hover:bg-gray-100">
                                      <div className="flex h-6 items-center">
                                        <input
                                          type="checkbox"
                                          id="downvoted"
                                          name="downvoted"
                                          aria-label="Downvoted by User"
                                          checked={qnaTypeFilters.downvoted}
                                          onChange={(e) =>
                                            setQnaTypeFilters((prev) => ({
                                              ...prev,
                                              downvoted: e.target.checked,
                                            }))
                                          }
                                          className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-600"
                                        />
                                      </div>
                                      <label
                                        htmlFor="downvoted"
                                        className="flex-1 text-sm font-medium leading-6 text-gray-900 cursor-pointer"
                                      >
                                        Downvoted by User
                                      </label>
                                    </div>
                                    <div className="relative flex items-center gap-3 transition-all duration-150 px-4 py-2 hover:bg-gray-100">
                                      <div className="flex h-6 items-center">
                                        <input
                                          type="checkbox"
                                          id="manual"
                                          name="manual"
                                          aria-label="Manually Added"
                                          checked={qnaTypeFilters.manual}
                                          onChange={(e) =>
                                            setQnaTypeFilters((prev) => ({
                                              ...prev,
                                              manual: e.target.checked,
                                            }))
                                          }
                                          className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-600"
                                        />
                                      </div>
                                      <label
                                        htmlFor="manual"
                                        className="flex-1 text-sm font-medium leading-6 text-gray-900 cursor-pointer"
                                      >
                                        Manually Added
                                      </label>
                                    </div>
                                    <div className="relative flex items-center gap-3 transition-all duration-150 px-4 py-2 hover:bg-gray-100">
                                      <div className="flex h-6 items-center">
                                        <input
                                          type="checkbox"
                                          id="marked"
                                          name="marked"
                                          aria-label="Marked by Admin"
                                          checked={qnaTypeFilters.marked}
                                          onChange={(e) =>
                                            setQnaTypeFilters((prev) => ({
                                              ...prev,
                                              marked: e.target.checked,
                                            }))
                                          }
                                          className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-600"
                                        />
                                      </div>
                                      <label
                                        htmlFor="marked"
                                        className="flex-1 text-sm font-medium leading-6 text-gray-900 cursor-pointer"
                                      >
                                        Added from Chat History
                                      </label>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex-1 overflow-y-auto border-t border-gray-200 p-3">
                          {filteredCustomResponses.length === 0 ? (
                            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 bg-gray-50/70 px-4 py-10 text-center">
                              <MessageSquare className="h-6 w-6 text-gray-400" />
                              <p className="mt-2.5 text-sm font-semibold text-gray-900">
                                No custom responses match
                              </p>
                              <p className="mt-1 text-xs text-gray-500">
                                Add an exact Q&amp;A rule or adjust your status/origin filters.
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  setQnaAddOrigin('manual');
                                  setQnaFlaggedBotReply(undefined);
                                  setQnaNewQuestion('');
                                  setQnaNewAnswer('');
                                  setQnaNewMode('exact');
                                  setQnaNewVariants('');
                                  setQnaAddModalOpen(true);
                                }}
                                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-500"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                Add Custom Response
                              </button>
                            </div>
                          ) : (
                            <ul className="relative z-0 space-y-2">
                              {filteredCustomResponses.map((item) => {
                                const isSelected = activeQnaItem?.id === item.id;
                                const originLabel = getCustomResponseOriginLabel(
                                  item.origin
                                );
                                return (
                                  <li key={item.id}>
                                    <button
                                      type="button"
                                      onClick={() => setSelectedQnaId(item.id)}
                                      className={`w-full rounded-xl border p-3 text-left transition-all duration-150 ${
                                        isSelected
                                          ? 'border-blue-200 bg-blue-50/70'
                                          : 'border-gray-200 bg-white hover:bg-gray-50'
                                      }`}
                                    >
                                      <div className="flex items-start justify-between gap-2">
                                        <p className="line-clamp-2 text-sm font-semibold text-gray-900">
                                          {item.question}
                                        </p>
                                        <span
                                          className={`shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-medium ${
                                            item.status === 'updated'
                                              ? 'bg-emerald-50 text-emerald-700'
                                              : 'bg-amber-50 text-amber-700'
                                          }`}
                                        >
                                          {item.status === 'updated' ? 'Updated' : 'Open'}
                                        </span>
                                      </div>
                                      <p className="mt-1 line-clamp-2 text-xs text-gray-600">
                                        {item.answer || 'Needs your approved response before publishing.'}
                                      </p>

                                    </button>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col bg-white border-l border-gray-200">
                        {activeQnaItem && (
                          <form
                            onSubmit={handleUpdateCustomResponse}
                            className="flex flex-1 flex-col justify-between p-6"
                          >
                            <div className="space-y-5">
                              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
                                <div className="flex items-center gap-2.5">
                                  <span
                                    className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${
                                      activeQnaItem.status === 'updated'
                                        ? 'bg-emerald-50 text-emerald-700'
                                        : 'bg-amber-50 text-amber-700'
                                    }`}
                                  >
                                    {activeQnaItem.status === 'updated' ? 'Updated' : 'Open'}
                                  </span>
                                  <span className="text-xs font-medium text-gray-500">
                                    {getCustomResponseOriginLabel(activeQnaItem.origin)}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleDeleteCustomResponse(activeQnaItem)
                                  }
                                  disabled={deletingQnaId === activeQnaItem.id}
                                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
                                >
                                  <Trash2 className="h-4 w-4" />
                                  {deletingQnaId === activeQnaItem.id
                                    ? 'Removing...'
                                    : activeQnaItem.kind === 'feedback'
                                      ? 'Dismiss'
                                      : 'Delete'}
                                </button>
                              </div>



                              <div>
                                <label
                                  htmlFor="qna-edit-question"
                                  className="block text-sm font-semibold text-gray-900"
                                >
                                  Question
                                </label>
                                <input
                                  id="qna-edit-question"
                                  type="text"
                                  value={qnaQuestionDraft}
                                  onChange={(e) =>
                                    setQnaEditState({
                                      key: qnaEditKey,
                                      question: e.target.value,
                                      answer: qnaAnswerDraft,
                                      mode: qnaModeDraft,
                                      variantsText: qnaVariantsDraft,
                                    })
                                  }
                                  className="mt-2 block w-full rounded-xl border-0 px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600"
                                  placeholder="What question should trigger this response?"
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor="qna-edit-answer"
                                  className="block text-sm font-semibold text-gray-900"
                                >
                                  Answer
                                </label>
                                <textarea
                                  id="qna-edit-answer"
                                  rows={8}
                                  value={qnaAnswerDraft}
                                  onChange={(e) =>
                                    setQnaEditState({
                                      key: qnaEditKey,
                                      question: qnaQuestionDraft,
                                      answer: e.target.value,
                                      mode: qnaModeDraft,
                                      variantsText: qnaVariantsDraft,
                                    })
                                  }
                                  className="mt-2 block w-full resize-y rounded-xl border-0 px-3 py-2 text-sm leading-6 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600"
                                  placeholder="Enter the exact response the chatbot should provide..."
                                />
                              </div>
                            </div>

                            <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-gray-200 pt-4">
                              {activeQnaItem.kind === 'source' &&
                                activeQnaItem.status === 'updated' && (
                                  <button
                                    type="button"
                                    disabled={savingQna}
                                    onClick={() => void handleMoveCustomResponseToOpen()}
                                    className="inline-flex items-center justify-center rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition-colors hover:bg-gray-50 disabled:opacity-50"
                                  >
                                    Move to Open
                                  </button>
                                )}
                              <button
                                type="submit"
                                disabled={savingQna}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-blue-500 disabled:opacity-50"
                              >
                                {savingQna
                                  ? 'Saving...'
                                  : activeQnaItem.status === 'open'
                                    ? 'Save & Publish'
                                    : 'Save Changes'}
                              </button>
                            </div>
                          </form>
                        )}

                      </div>
                    </div>
                  </>
                )}

                {activeTab === 'text-snippets' && (
                  <form className="space-y-8" onSubmit={handleSaveTextSnippet}>
                    <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                      <div>
                        <div className="inline-flex items-center gap-3">
                          <h1 className="text-3xl font-bold text-gray-900">Text</h1>
                          <button
                            type="button"
                            onClick={() => setTextTutorialOpen(true)}
                            className="inline-flex items-center justify-center gap-1.5 bg-blue-600 text-sm font-semibold text-white shadow-xs ring-1 ring-inset ring-blue-600 transition-all duration-150 rounded-lg px-2.5 py-1.5 hover:bg-blue-700 hover:ring-blue-700"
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
                    </div>

                    <hr className="border-gray-200" />

                    <div className="col-span-full">
                      <label htmlFor="text" className="sr-only">
                        Text Snippets
                      </label>
                      <p className="text-sm leading-6 text-gray-600 mb-3">
                        Only add reference content like FAQs or product details—
                        <strong>no instructions or system prompts</strong>.
                      </p>
                      <div>
                        <textarea
                          id="text"
                          name="text"
                          rows={16}
                          value={textDraft}
                          onChange={(e) =>
                            setTextDraftState({
                              key: textDraftKey,
                              value: e.target.value,
                            })
                          }
                          disabled={savingTextSnippet}
                          className="block w-full resize-y text-gray-900 caret-blue-600 shadow-sm ring-1 ring-inset ring-gray-300 rounded-xl border-0 px-3 py-2 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6"
                          aria-label="Text"
                          maxLength={10000}
                          placeholder={`What is the pricing of the product?\nThe pricing of our product is $99.\n\nHow to contact you?\nYou can contact us by sending an email to support@company.com.\n\nDo you offer any discounts?\nWe currently do not have any kind of discounts. But we have a generous free plan which you can make use of.\n\nOur product has 4 pricing plans – $19/month, $49/month, $99/month and $199/month.`}
                        />
                      </div>
                    </div>

                    <div className="sticky bottom-3 z-30 flex items-center justify-end rounded-xl border border-gray-200 bg-white/95 px-4 py-3 pr-16 shadow-lg backdrop-blur-sm sm:pr-5">
                      <button
                        type="submit"
                        disabled={savingTextSnippet}
                        className="inline-flex w-full items-center justify-center gap-2 bg-blue-600 text-sm font-semibold text-white shadow-sm transition-all duration-150 rounded-xl px-4 py-2.5 hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                      >
                        <span>{savingTextSnippet ? 'Saving...' : 'Save Changes'}</span>
                      </button>
                    </div>
                  </form>
                )}

                {activeTab === 'logs' && agentCalls.length > 0 && (() => {
                  const toggleFilterValue = (
                    category: keyof typeof chatFilters,
                    val: string
                  ) => {
                    setChatFilters((prev) => ({
                      ...prev,
                      [category]: prev[category].includes(val)
                        ? prev[category].filter((item) => item !== val)
                        : [...prev[category], val],
                    }));
                  };

                  const activeSelectedCall = selectedCall
                    ? agentCalls.find((c) => c.id === selectedCall.id) || selectedCall
                    : null;

                  const openEscalationCount = agentCalls.filter(
                    (c) => c.isEscalated && c.escalationStatus === 'open'
                  ).length;

                  const selectConversation = (call: CallRecord) => {
                    setSelectedCall(call);
                    setHumanReplyText('');
                    setReplyAttachments([]);
                    setEditingMsgId(null);
                    setChatTagPopoverOpen(false);
                    setChatMoreMenuOpen(false);
                    setDetailsTagInputOpen(false);
                    setEditingDetailsTitle(false);
                    if (call.isEscalated && call.unreadByAgent) {
                      markEscalationRead(call.id).catch(() => {});
                    }
                  };

                  const handleSendHumanReply = async (e: React.FormEvent) => {
                    e.preventDefault();
                    if (!activeSelectedCall || sendingHumanReply) return;
                    const trimmed = humanReplyText.trim();
                    const attachmentNote =
                      replyAttachments.length > 0
                        ? `\n[Attachments: ${replyAttachments.map((f) => f.name).join(', ')}]`
                        : '';
                    const finalMessage = `${trimmed}${attachmentNote}`.trim();
                    if (!finalMessage) return;
                    setSendingHumanReply(true);
                    try {
                      const seededFromTranscript =
                        !activeSelectedCall.isEscalated && activeSelectedCall.transcript
                          ? activeSelectedCall.transcript
                              .split(/\n\s*\n/)
                              .flatMap((blk) => blk.split(/\r?\n/))
                              .map((line) => line.trim())
                              .filter(Boolean)
                              .map((line, i) => {
                                const isVis = /^(?:Visitor|User|Customer)\s*:/i.test(line);
                                return {
                                  id: `seed_${Date.now()}_${i}`,
                                  sender: isVis ? ('visitor' as const) : ('agent' as const),
                                  senderName: isVis ? 'Visitor' : 'Bot',
                                  text: line.replace(/^[^:]+:\s*/, '').trim(),
                                  createdAtMs:
                                    (activeSelectedCall.createdAtMs || Date.now()) + i * 1000,
                                };
                              })
                          : undefined;
                      await sendHumanAgentReply(
                        activeSelectedCall.id,
                        user?.fullName || agent.name || 'Human Support',
                        finalMessage,
                        activeWorkspace
                          ? {
                              workspaceId: activeWorkspace.id,
                              workspaceOwnerId: activeWorkspace.ownerId,
                              agentId: agent.id,
                              agentName: agent.name,
                              hostDomain: activeSelectedCall.sourceDomain || 'Website',
                              initialMessages: seededFromTranscript,
                            }
                          : undefined
                      );
                      setHumanReplyText('');
                      setReplyAttachments([]);
                    } catch (err) {
                      pushToast({
                        title: 'Failed to send reply',
                        description:
                          err instanceof Error ? err.message : 'Unable to send human support reply.',
                        variant: 'error',
                      });
                    } finally {
                      setSendingHumanReply(false);
                    }
                  };

                  const handleEscalationStatusAction = async (
                    status: 'open' | 'closed' | 'ai_resumed',
                    systemText?: string
                  ) => {
                    if (!activeSelectedCall || updatingEscalationStatus) return;
                    setUpdatingEscalationStatus(true);
                    try {
                      const seededFromTranscript =
                        !activeSelectedCall.isEscalated && activeSelectedCall.transcript
                          ? activeSelectedCall.transcript
                              .split(/\n\s*\n/)
                              .flatMap((blk) => blk.split(/\r?\n/))
                              .map((line) => line.trim())
                              .filter(Boolean)
                              .map((line, i) => {
                                const isVis = /^(?:Visitor|User|Customer)\s*:/i.test(line);
                                return {
                                  id: `seed_${Date.now()}_${i}`,
                                  sender: isVis ? ('visitor' as const) : ('agent' as const),
                                  senderName: isVis ? 'Visitor' : 'Bot',
                                  text: line.replace(/^[^:]+:\s*/, '').trim(),
                                  createdAtMs:
                                    (activeSelectedCall.createdAtMs || Date.now()) + i * 1000,
                                };
                              })
                          : undefined;
                      await updateEscalationStatus(
                        activeSelectedCall.id,
                        status,
                        systemText,
                        activeWorkspace
                          ? {
                              workspaceId: activeWorkspace.id,
                              workspaceOwnerId: activeWorkspace.ownerId,
                              agentId: agent.id,
                              agentName: agent.name,
                              hostDomain: activeSelectedCall.sourceDomain || 'Website',
                              initialMessages: seededFromTranscript,
                            }
                          : undefined
                      );
                      pushToast({
                        title:
                          status === 'closed'
                            ? 'Marked as resolved'
                            : status === 'ai_resumed'
                              ? 'Released back to AI'
                              : systemText
                                ? 'Took over the chat'
                                : 'Conversation reopened',
                        variant: 'success',
                      });
                    } catch (err) {
                      pushToast({
                        title: 'Status update failed',
                        description:
                          err instanceof Error ? err.message : 'Unable to update conversation status.',
                        variant: 'error',
                      });
                    } finally {
                      setUpdatingEscalationStatus(false);
                    }
                  };

                  const filteredCalls = agentCalls.filter((call) => {
                    if (chatDeletedIds.includes(call.id)) return false;
                    const displayTitle = chatTitleOverrides[call.id] || call.callerName || 'Anonymous';
                    const q = chatSearch.trim().toLowerCase();
                    if (
                      q &&
                      !displayTitle.toLowerCase().includes(q) &&
                      !(call.transcript || '').toLowerCase().includes(q) &&
                      !(call.sourceDomain || '').toLowerCase().includes(q)
                    ) {
                      return false;
                    }
                    if (chatHistoryTab === 'Attention') {
                      if (!(call.isEscalated && call.escalationStatus === 'open')) {
                        return false;
                      }
                    } else if (chatHistoryTab === 'Open') {
                      if (call.escalationStatus === 'closed') {
                        return false;
                      }
                    } else if (chatHistoryTab === 'Closed') {
                      if (call.escalationStatus !== 'closed') {
                        return false;
                      }
                    }

                    if (
                      chatFilters.readStatus.includes('unread') &&
                      !chatFilters.readStatus.includes('read') &&
                      !call.unreadByAgent
                    ) {
                      return false;
                    }
                    if (
                      chatFilters.readStatus.includes('read') &&
                      !chatFilters.readStatus.includes('unread') &&
                      Boolean(call.unreadByAgent)
                    ) {
                      return false;
                    }

                    if (
                      chatFilters.escalations.includes('escalated') &&
                      !chatFilters.escalations.includes('not-escalated') &&
                      !call.isEscalated
                    ) {
                      return false;
                    }
                    if (
                      chatFilters.escalations.includes('not-escalated') &&
                      !chatFilters.escalations.includes('escalated') &&
                      Boolean(call.isEscalated)
                    ) {
                      return false;
                    }

                    const callIsImportant =
                      chatImportantOverrides[call.id] ??
                      Boolean(call.conversationMeta?.important);
                    if (
                      chatFilters.importance.includes('important') &&
                      !chatFilters.importance.includes('not-important') &&
                      !callIsImportant
                    ) {
                      return false;
                    }
                    if (
                      chatFilters.importance.includes('not-important') &&
                      !chatFilters.importance.includes('important') &&
                      callIsImportant
                    ) {
                      return false;
                    }

                    if (
                      chatFilters.userInfo.includes('anonymous') &&
                      !chatFilters.userInfo.includes('not-anonymous') &&
                      displayTitle.toLowerCase() !== 'anonymous'
                    ) {
                      return false;
                    }
                    if (
                      chatFilters.userInfo.includes('not-anonymous') &&
                      !chatFilters.userInfo.includes('anonymous') &&
                      displayTitle.toLowerCase() === 'anonymous'
                    ) {
                      return false;
                    }

                    if (chatDateRange !== 'All time' && call.createdAtMs) {
                      const d = new Date(call.createdAtMs);
                      const now = new Date();
                      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
                      if (chatDateRange === 'Today' && call.createdAtMs < startOfToday) {
                        return false;
                      }
                      if (
                        chatDateRange === 'Last 7 days' &&
                        call.createdAtMs < startOfToday - 6 * 86400000
                      ) {
                        return false;
                      }
                      if (
                        chatDateRange === 'Last 30 days' &&
                        call.createdAtMs < startOfToday - 29 * 86400000
                      ) {
                        return false;
                      }
                      if (
                        chatDateRange === 'This month' &&
                        (d.getFullYear() !== now.getFullYear() || d.getMonth() !== now.getMonth())
                      ) {
                        return false;
                      }
                      if (chatDateRange === 'Last month') {
                        const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                        if (
                          d.getFullYear() !== lastMonth.getFullYear() ||
                          d.getMonth() !== lastMonth.getMonth()
                        ) {
                          return false;
                        }
                      }
                      if (chatDateRange === 'Custom') {
                        if (chatDateFrom && call.createdAtMs < new Date(chatDateFrom).getTime()) {
                          return false;
                        }
                        if (
                          chatDateTo &&
                          call.createdAtMs > new Date(chatDateTo).getTime() + 86399999
                        ) {
                          return false;
                        }
                      }
                    }

                    return true;
                  });

                  const allSelected =
                    filteredCalls.length > 0 &&
                    filteredCalls.every((c) => selectedChatIds.includes(c.id));

                  const handleExportChats = () => {
                    const rows = [
                      ['ID', 'Visitor', 'Domain', 'Status', 'Duration (s)', 'Time', 'Transcript'],
                      ...filteredCalls.map((c) => [
                        c.id,
                        chatTitleOverrides[c.id] || c.callerName || 'Anonymous',
                        c.sourceDomain || 'Website Widget',
                        c.callStatus,
                        String(c.durationSeconds),
                        c.timestamp,
                        (c.transcript || '').replace(/\r?\n/g, ' '),
                      ]),
                    ];
                    const csv = rows
                      .map((r) =>
                        r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
                      )
                      .join('\n');
                    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${agent.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-chat-history.csv`;
                    a.click();
                    URL.revokeObjectURL(url);
                  };

                  const getPreviewLine = (call: CallRecord) => {
                    if (call.humanMessages && call.humanMessages.length > 0) {
                      const lastMsg = call.humanMessages[call.humanMessages.length - 1];
                      if (
                        lastMsg.sender === 'system' &&
                        /switched.*ai|ai mode|released.*ai/i.test(lastMsg.text)
                      ) {
                        return 'Switched back to AI';
                      }
                      if (lastMsg.text.trim()) {
                        return lastMsg.text.trim();
                      }
                    }
                    const raw = (call.transcript || '').trim();
                    if (!raw) return 'No messages recorded yet.';
                    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
                    const lastLine = lines[lines.length - 1] || raw;
                    if (
                      /^\[System\]:\s*.*(?:switched.*ai|ai mode|released.*ai)/i.test(
                        lastLine
                      )
                    ) {
                      return 'Switched back to AI';
                    }
                    return lastLine.replace(/^\[System\]:\s*/i, '');
                  };

                  const formatListTimestamp = (call: CallRecord) => {
                    if (!call.createdAtMs) return call.timestamp;
                    const date = new Date(call.createdAtMs);
                    const datePart = date.toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    });
                    const timePart = date.toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true,
                    });
                    return `${datePart}, ${timePart}`;
                  };

                  return (
                    <>
                      <div
                        className={`w-full shrink-0 flex-col bg-white lg:max-w-sm 2xl:max-w-md ${
                          activeSelectedCall ? 'hidden lg:flex' : 'flex'
                        }`}
                      >
                        <div className="h-auto shrink-0 px-4 py-3">
                          <div className="flex items-center justify-between gap-4">
                            <p className="text-lg font-semibold text-gray-900">Chat History</p>
                            <div className="flex items-center justify-end gap-4">
                              <div className="group relative z-10 flex items-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    pushToast({
                                      title: 'Chat History Tutorial',
                                      description:
                                        'Select any conversation on the left to inspect transcripts and manage filters.',
                                      variant: 'default',
                                    })
                                  }
                                  className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-blue-700 ring-inset ring-blue-200 transition-all duration-150 rounded-lg px-2.5 py-1.5 hover:bg-blue-700 hover:text-white hover:ring-blue-700 bg-transparent ring-0 -m-1.5"
                                >
                                  <svg
                                    aria-hidden="true"
                                    className="-ml-0.5 h-5 w-5"
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="currentColor"
                                    viewBox="0 0 256 256"
                                  >
                                    <path d="M128,24A104,104,0,1,0,232,128,104.13,104.13,0,0,0,128,24Zm36.44,110.66-48,32A8.05,8.05,0,0,1,112,168a8,8,0,0,1-8-8V96a8,8,0,0,1,12.44-6.66l48,32a8,8,0,0,1,0,13.32Z" />
                                  </svg>
                                </button>
                                <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 left-1/2 mt-14 rounded-md px-3 py-2 group-hover:scale-100">
                                  Video Tutorial
                                </span>
                              </div>
                              <div className="group relative z-10 flex items-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    pushToast({
                                      title: 'Conversations refreshed',
                                      description: 'Your chat history is up to date.',
                                      variant: 'success',
                                    })
                                  }
                                  className="inline-flex items-center justify-center text-gray-500 transition-all duration-150 -m-1.5 rounded-lg p-1.5 hover:bg-gray-100 hover:text-blue-600 focus:bg-gray-100 focus:text-blue-600"
                                >
                                  <span className="sr-only">Refresh Conversations</span>
                                  <RefreshCw className="h-5 w-5" aria-hidden="true" />
                                </button>
                                <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 left-1/2 mt-14 rounded-md px-3 py-2 group-hover:scale-100">
                                  Refresh
                                </span>
                              </div>
                              <div className="group relative z-10 flex items-center">
                                <button
                                  type="button"
                                  onClick={handleExportChats}
                                  className="inline-flex items-center justify-center text-gray-500 transition-all duration-150 -m-1.5 rounded-lg p-1.5 hover:bg-gray-100 hover:text-blue-600 focus:bg-gray-100 focus:text-blue-600"
                                >
                                  <span className="sr-only">Export Conversations</span>
                                  <Download className="h-5 w-5" aria-hidden="true" />
                                </button>
                                <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 left-1/2 mt-14 rounded-md px-3 py-2 group-hover:scale-100">
                                  Export Conversations
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-col items-center gap-3 mt-3">
                            <div
                              className="flex w-full items-center gap-0.5 bg-gray-100 rounded-lg p-0.5"
                              role="tablist"
                              aria-label="Conversation views"
                            >
                              {(['Attention', 'Open', 'Closed', 'All'] as const).map((tab) => {
                                const selected = chatHistoryTab === tab;
                                return (
                                  <button
                                    key={tab}
                                    type="button"
                                    role="tab"
                                    aria-selected={selected}
                                    onClick={() => setChatHistoryTab(tab)}
                                    className={
                                      selected
                                        ? 'flex flex-1 items-center justify-center gap-1.5 text-xs font-semibold rounded-md px-1.5 py-1.5 bg-white text-gray-900 ring-1 ring-gray-950/10'
                                        : 'flex flex-1 items-center justify-center gap-1.5 text-xs font-semibold rounded-md px-1.5 py-1.5 text-gray-500 hover:text-gray-900'
                                    }
                                  >
                                    <span>{tab}</span>
                                    {tab === 'Attention' && openEscalationCount > 0 && (
                                      <span className="inline-flex min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white">
                                        {openEscalationCount}
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>

                            <div className="relative w-full">
                              <div className="pointer-events-none absolute flex items-center inset-y-0 left-0 pl-2.5">
                                <Search className="h-4 w-4 text-gray-400" aria-hidden="true" />
                              </div>
                              <input
                                type="search"
                                placeholder="Search conversations"
                                aria-label="Search conversations"
                                className="block w-full text-sm text-gray-900 caret-blue-600 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-lg border-0 py-1.5 pl-8 pr-3 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600"
                                value={chatSearch}
                                onChange={(e) => setChatSearch(e.target.value)}
                              />
                            </div>

                            <div className="flex w-full items-center gap-4">
                              <details className="menu-details relative flex flex-1">
                                <summary
                                  className="inline-flex w-full cursor-pointer appearance-none items-center justify-center gap-1.5 text-sm font-medium ring-1 ring-inset rounded-lg px-2.5 py-1.5 bg-white text-gray-700 ring-gray-950/10 hover:bg-gray-50 focus:bg-gray-50 active:bg-gray-50"
                                  aria-haspopup="true"
                                  aria-label={`Date range: ${chatDateRange}`}
                                >
                                  <svg
                                    aria-hidden="true"
                                    className="h-4 w-4 shrink-0"
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="currentColor"
                                    viewBox="0 0 256 256"
                                  >
                                    <path d="M208,32H184V24a8,8,0,0,0-16,0v8H88V24a8,8,0,0,0-16,0v8H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM72,48v8a8,8,0,0,0,16,0V48h80v8a8,8,0,0,0,16,0V48h24V80H48V48ZM208,208H48V96H208V208Z" />
                                  </svg>
                                  <span className="min-w-0 truncate">{chatDateRange}</span>
                                </summary>
                                <div className="absolute z-20 w-64 bg-white shadow-xl left-0 top-8 mt-2 rounded-lg border border-gray-200">
                                  <div className="p-1.5">
                                    {['All time', 'Today', 'Last 7 days', 'Last 30 days', 'This month', 'Last month'].map(
                                      (preset) => (
                                        <button
                                          key={preset}
                                          type="button"
                                          onClick={() => setChatDateRange(preset)}
                                          className={`block w-full text-sm font-medium transition-all duration-150 rounded-md px-2.5 py-1.5 text-left hover:bg-gray-50 focus:bg-gray-100 ${
                                            chatDateRange === preset
                                              ? 'bg-blue-50 text-blue-700'
                                              : 'text-gray-900'
                                          }`}
                                        >
                                          {preset}
                                        </button>
                                      )
                                    )}
                                  </div>
                                  <div className="border-t border-gray-200 px-3 pb-3 pt-2.5">
                                    <div className="flex items-center justify-between gap-4">
                                      <p className="text-xs font-medium text-gray-500">Custom</p>
                                    </div>
                                    <div className="flex items-center gap-2 mt-2">
                                      <label className="min-w-0 flex-1">
                                        <span className="text-xs font-medium text-gray-700">From</span>
                                        <input
                                          type="date"
                                          name="activity-start"
                                          aria-label="From date"
                                          className="block w-full appearance-none bg-white text-xs font-medium text-gray-900 ring-1 ring-gray-200 transition-all duration-200 mt-1 rounded-lg border-0 px-2 py-1.5 focus:ring-blue-600"
                                          value={chatDateFrom}
                                          onChange={(e) => {
                                            setChatDateFrom(e.target.value);
                                            setChatDateRange('Custom');
                                          }}
                                        />
                                      </label>
                                      <label className="min-w-0 flex-1">
                                        <span className="text-xs font-medium text-gray-700">To</span>
                                        <input
                                          type="date"
                                          name="activity-end"
                                          aria-label="To date"
                                          className="block w-full appearance-none bg-white text-xs font-medium text-gray-900 ring-1 ring-gray-200 transition-all duration-200 mt-1 rounded-lg border-0 px-2 py-1.5 focus:ring-blue-600"
                                          value={chatDateTo}
                                          onChange={(e) => {
                                            setChatDateTo(e.target.value);
                                            setChatDateRange('Custom');
                                          }}
                                        />
                                      </label>
                                    </div>
                                  </div>
                                </div>
                              </details>

                              <details className="menu-details relative flex flex-1 ml-auto">
                                <summary
                                  className="inline-flex w-full cursor-pointer appearance-none items-center justify-center gap-1.5 text-sm font-medium ring-1 ring-inset rounded-lg px-2.5 py-1.5 bg-white text-gray-700 ring-gray-950/10 hover:bg-gray-50 focus:bg-gray-50 active:bg-gray-50"
                                  aria-haspopup="true"
                                >
                                  <svg
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="currentColor"
                                    viewBox="0 0 256 256"
                                  >
                                    <path d="M204,128a12,12,0,0,1-12,12H64a12,12,0,0,1,0-24H192A12,12,0,0,1,204,128Zm28-60H24a12,12,0,0,0,0,24H232a12,12,0,0,0,0-24Zm-80,96H104a12,12,0,0,0,0,24h48a12,12,0,0,0,0-24Z" />
                                  </svg>
                                  Filter
                                </summary>
                                <div className="absolute z-20 max-h-[80vh] w-[200%] max-w-xs divide-gray-200 overflow-y-auto whitespace-nowrap bg-white shadow-xl right-0 top-8 mt-2 divide-y rounded-lg border border-gray-200">
                                  <div className="px-4 pb-3.5 pt-3">
                                    <p className="text-xs font-medium text-gray-500">Source</p>
                                    <div className="flex flex-wrap items-center gap-2.5 mt-2">
                                      {[
                                        { id: 'website', label: 'Website' },
                                        { id: 'api', label: 'API' },
                                        { id: 'messenger', label: 'Messenger', img: 'https://b-cdn.sitegpt.ai/images/integrations/messenger.png' },
                                        { id: 'slack', label: 'Slack', img: 'https://b-cdn.sitegpt.ai/images/integrations/slack.png' },
                                        { id: 'email', label: 'Email' },
                                      ].map((src) => (
                                        <label key={src.id} htmlFor={`source-${src.id}`} className="relative">
                                          <input
                                            type="checkbox"
                                            id={`source-${src.id}`}
                                            checked={chatFilters.sources.includes(src.id)}
                                            onChange={() => toggleFilterValue('sources', src.id)}
                                            className="peer absolute h-1 w-1 !appearance-none left-2 top-2"
                                          />
                                          <div className="relative flex cursor-pointer items-center justify-between gap-4 overflow-hidden bg-white ring-1 ring-gray-200 transition-all duration-200 rounded-xl px-2 py-1 hover:shadow-md peer-checked:bg-blue-50 peer-checked:text-blue-600 peer-checked:ring-blue-600">
                                            <div className="flex items-center gap-1.5">
                                              {src.img && (
                                                <img
                                                  aria-hidden="true"
                                                  className="h-4 w-4 shrink-0 object-contain"
                                                  src={src.img}
                                                  alt=""
                                                />
                                              )}
                                              <p className="text-xs font-medium">{src.label}</p>
                                            </div>
                                          </div>
                                        </label>
                                      ))}
                                    </div>
                                  </div>

                                  <div className="px-4 pb-3.5 pt-3">
                                    <p className="text-xs font-medium text-gray-500">Tags</p>
                                    <p className="text-sm text-gray-500 pt-2">Your tags will show up here.</p>
                                  </div>

                                  <div className="px-4 pb-3.5 pt-3">
                                    <p className="text-xs font-medium text-gray-500">Read/Unread</p>
                                    <div className="flex flex-wrap items-center gap-2.5 mt-2">
                                      {[
                                        { id: 'unread', label: 'Unread' },
                                        { id: 'read', label: 'Read' },
                                      ].map((opt) => (
                                        <label key={opt.id} htmlFor={`chat-${opt.id}`} className="relative">
                                          <input
                                            type="checkbox"
                                            id={`chat-${opt.id}`}
                                            checked={chatFilters.readStatus.includes(opt.id)}
                                            onChange={() => toggleFilterValue('readStatus', opt.id)}
                                            className="peer absolute h-1 w-1 !appearance-none left-2 top-2"
                                          />
                                          <div className="relative flex cursor-pointer items-center justify-between gap-4 overflow-hidden bg-white ring-1 ring-gray-200 transition-all duration-200 rounded-xl px-2 py-1 hover:shadow-md peer-checked:bg-blue-50 peer-checked:text-blue-600 peer-checked:ring-blue-600">
                                            <p className="text-xs font-medium">{opt.label}</p>
                                          </div>
                                        </label>
                                      ))}
                                    </div>
                                  </div>

                                  <div className="px-4 pb-3.5 pt-3">
                                    <p className="text-xs font-medium text-gray-500">User Escalations</p>
                                    <div className="flex flex-wrap items-center gap-2.5 mt-2">
                                      {[
                                        { id: 'escalated', label: 'Escalated' },
                                        { id: 'not-escalated', label: 'Not Escalated' },
                                      ].map((opt) => (
                                        <label key={opt.id} htmlFor={`chat-${opt.id}`} className="relative">
                                          <input
                                            type="checkbox"
                                            id={`chat-${opt.id}`}
                                            checked={chatFilters.escalations.includes(opt.id)}
                                            onChange={() => toggleFilterValue('escalations', opt.id)}
                                            className="peer absolute h-1 w-1 !appearance-none left-2 top-2"
                                          />
                                          <div className="relative flex cursor-pointer items-center justify-between gap-4 overflow-hidden bg-white ring-1 ring-gray-200 transition-all duration-200 rounded-xl px-2 py-1 hover:shadow-md peer-checked:bg-blue-50 peer-checked:text-blue-600 peer-checked:ring-blue-600">
                                            <p className="text-xs font-medium">{opt.label}</p>
                                          </div>
                                        </label>
                                      ))}
                                    </div>
                                  </div>

                                  <div className="px-4 pb-3.5 pt-3">
                                    <p className="text-xs font-medium text-gray-500">User Information</p>
                                    <div className="flex flex-wrap items-center gap-2.5 mt-2">
                                      {[
                                        { id: 'anonymous', label: 'Anonymous' },
                                        { id: 'not-anonymous', label: 'Not Anonymous' },
                                      ].map((opt) => (
                                        <label key={opt.id} htmlFor={`chat-${opt.id}`} className="relative">
                                          <input
                                            type="checkbox"
                                            id={`chat-${opt.id}`}
                                            checked={chatFilters.userInfo.includes(opt.id)}
                                            onChange={() => toggleFilterValue('userInfo', opt.id)}
                                            className="peer absolute h-1 w-1 !appearance-none left-2 top-2"
                                          />
                                          <div className="relative flex cursor-pointer items-center justify-between gap-4 overflow-hidden bg-white ring-1 ring-gray-200 transition-all duration-200 rounded-xl px-2 py-1 hover:shadow-md peer-checked:bg-blue-50 peer-checked:text-blue-600 peer-checked:ring-blue-600">
                                            <p className="text-xs font-medium">{opt.label}</p>
                                          </div>
                                        </label>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              </details>

                              <details className="menu-details relative flex min-w-0 flex-1">
                                <summary
                                  className="flex w-full cursor-pointer appearance-none items-center justify-between gap-1 text-sm font-medium ring-1 ring-inset rounded-lg px-2.5 py-1.5 bg-white text-gray-700 ring-gray-950/10 hover:bg-gray-50 focus:bg-gray-50 active:bg-gray-50"
                                  aria-haspopup="true"
                                >
                                  <span className="min-w-0 truncate">Filter by user</span>
                                  <svg
                                    aria-hidden="true"
                                    className="h-4 w-4 shrink-0 ml-auto"
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="currentColor"
                                    viewBox="0 0 256 256"
                                  >
                                    <path d="M216.49,104.49l-80,80a12,12,0,0,1-17,0l-80-80a12,12,0,0,1,17-17L128,159l71.51-71.52a12,12,0,0,1,17,17Z" />
                                  </svg>
                                </summary>
                                <div className="absolute z-20 w-72 max-w-[calc(100vw-2rem)] divide-gray-200 whitespace-nowrap bg-white shadow-xl right-0 top-8 mt-1.5 divide-y rounded-lg border border-gray-200">
                                  <div className="p-2">
                                    <div className="relative">
                                      <div className="pointer-events-none absolute flex items-center inset-y-0 left-0 pl-3">
                                        <Search className="h-4 w-4 text-gray-400" aria-hidden="true" />
                                      </div>
                                      <input
                                        type="search"
                                        placeholder="Search"
                                        className="block w-full text-gray-900 caret-blue-600 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 py-2 pl-8 pr-3 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6"
                                        aria-label="Search"
                                        value={chatUserFilterSearch}
                                        onChange={(e) => setChatUserFilterSearch(e.target.value)}
                                      />
                                    </div>
                                  </div>
                                  <div className="max-h-72 overflow-y-auto py-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setChatUserFilterSearch('');
                                        setChatSearch('');
                                      }}
                                      className="flex w-full text-xs font-semibold text-red-600 transition-all duration-150 p-1 px-4 hover:text-red-500 hover:underline"
                                    >
                                      Clear Filter
                                    </button>
                                    {Array.from(
                                      new Set(
                                        agentCalls.map(
                                          (c) => chatTitleOverrides[c.id] || c.callerName || 'Anonymous'
                                        )
                                      )
                                    )
                                      .filter((name) =>
                                        name
                                          .toLowerCase()
                                          .includes(chatUserFilterSearch.trim().toLowerCase())
                                      )
                                      .map((name) => (
                                        <button
                                          key={name}
                                          type="button"
                                          onClick={() => setChatSearch(name)}
                                          className="flex w-full items-center gap-2 px-4 py-1.5 text-left text-xs font-medium text-gray-700 hover:bg-gray-50"
                                        >
                                          {name}
                                        </button>
                                      ))}
                                  </div>
                                </div>
                              </details>
                            </div>
                          </div>
                        </div>

                        <div className="flex-1 overflow-y-auto border-t border-gray-200 p-3">
                          <div className="flex items-center justify-between gap-2 mb-3 pl-1">
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                aria-label="Select all conversations"
                                checked={allSelected}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedChatIds(filteredCalls.map((c) => c.id));
                                  } else {
                                    setSelectedChatIds([]);
                                  }
                                }}
                                className="h-4 w-4 cursor-pointer text-blue-600 rounded border-gray-300 focus:ring-blue-600"
                              />
                              <span className="text-xs font-medium text-gray-500">Select all</span>
                            </div>
                            {selectedChatIds.length > 0 && (
                              <button
                                type="button"
                                disabled={deletingConversation}
                                onClick={() => {
                                  const idsToDelete = [...selectedChatIds];
                                  if (idsToDelete.length === 0 || deletingConversation) return;
                                  setConversationDeleteIds(idsToDelete);
                                }}
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>
                                  {deletingConversation
                                    ? 'Deleting...'
                                    : `Delete (${selectedChatIds.length})`}
                                </span>
                              </button>
                            )}
                          </div>

                          <ul className="relative z-0 space-y-0.5">
                            <li className="select-none text-[11px] font-semibold uppercase tracking-wider text-gray-400 px-2 pb-1 pt-3 first:pt-1">
                              Today
                            </li>
                            {filteredCalls.length === 0 ? (
                              <li className="px-2 py-8 text-center text-xs text-gray-500">
                                No conversations match your filters.
                              </li>
                            ) : (
                              filteredCalls.map((call) => {
                                const isChecked = selectedChatIds.includes(call.id);
                                const isActive = activeSelectedCall?.id === call.id;
                                const displayTitle =
                                  chatTitleOverrides[call.id] || call.callerName || 'Anonymous';
                                return (
                                  <li
                                    key={call.id}
                                    className="group/row flex items-center gap-1.5"
                                  >
                                    <input
                                      type="checkbox"
                                      aria-label={`Select conversation with ${displayTitle}`}
                                      checked={isChecked}
                                      onChange={(e) => {
                                        if (e.target.checked) {
                                          setSelectedChatIds((prev) => [...prev, call.id]);
                                        } else {
                                          setSelectedChatIds((prev) =>
                                            prev.filter((id) => id !== call.id)
                                          );
                                        }
                                      }}
                                      className={`h-4 w-4 shrink-0 cursor-pointer text-blue-600 transition-opacity duration-150 rounded border-gray-300 focus:ring-blue-600 focus-visible:opacity-100 max-lg:opacity-100 ${
                                        isChecked
                                          ? 'opacity-100'
                                          : 'opacity-0 group-hover/row:opacity-100'
                                      }`}
                                    />
                                    <div
                                      role="button"
                                      tabIndex={0}
                                      onClick={() => selectConversation(call)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                          e.preventDefault();
                                          selectConversation(call);
                                        }
                                      }}
                                      className={`min-w-0 flex-1 group relative flex cursor-pointer items-start gap-3 rounded-lg px-3 py-2.5 focus-within:ring-2 focus-within:ring-inset focus-within:ring-blue-600 ${
                                        isActive
                                          ? 'bg-blue-50/70 hover:bg-blue-50/70'
                                          : 'hover:bg-gray-50'
                                      }`}
                                    >
                                      <span className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100">
                                        <img
                                          className="h-4 w-4"
                                          src="https://b-cdn.sitegpt.ai/images/user-icon.png"
                                          alt=""
                                        />
                                        {call.unreadByAgent && (
                                          <span
                                            aria-label="Unread message"
                                            className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-white"
                                          />
                                        )}
                                      </span>
                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-baseline justify-between gap-3">
                                          <div className="group/title flex min-w-0 items-center gap-1">
                                            {editingChatId === call.id ? (
                                              <input
                                                type="text"
                                                value={editingChatTitle}
                                                onChange={(e) => setEditingChatTitle(e.target.value)}
                                                onClick={(e) => e.stopPropagation()}
                                                onBlur={() => {
                                                  if (editingChatTitle.trim()) {
                                                    setChatTitleOverrides((prev) => ({
                                                      ...prev,
                                                      [call.id]: editingChatTitle.trim(),
                                                    }));
                                                  }
                                                  setEditingChatId(null);
                                                }}
                                                onKeyDown={(e) => {
                                                  if (e.key === 'Enter') {
                                                    if (editingChatTitle.trim()) {
                                                      setChatTitleOverrides((prev) => ({
                                                        ...prev,
                                                        [call.id]: editingChatTitle.trim(),
                                                      }));
                                                    }
                                                    setEditingChatId(null);
                                                  } else if (e.key === 'Escape') {
                                                    setEditingChatId(null);
                                                  }
                                                }}
                                                autoFocus
                                                className="w-32 rounded border border-blue-500 px-1.5 py-0.5 text-xs font-medium text-gray-900 outline-none"
                                              />
                                            ) : (
                                              <>
                                                <p className="truncate text-sm text-gray-900 font-medium">
                                                  {displayTitle}
                                                </p>
                                                <button
                                                  type="button"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    setEditingChatId(call.id);
                                                    setEditingChatTitle(displayTitle);
                                                  }}
                                                  className="shrink-0 text-gray-400 opacity-0 transition-opacity hover:text-blue-600 group-hover/title:opacity-100"
                                                  aria-label="Edit title"
                                                >
                                                  <svg
                                                    className="h-3.5 w-3.5"
                                                    xmlns="http://www.w3.org/2000/svg"
                                                    fill="currentColor"
                                                    viewBox="0 0 256 256"
                                                  >
                                                    <path d="M230.14,70.54,185.46,25.85a20,20,0,0,0-28.29,0L33.86,149.17A19.85,19.85,0,0,0,28,163.31V208a20,20,0,0,0,20,20H92.69a19.86,19.86,0,0,0,14.14-5.86L230.14,98.82a20,20,0,0,0,0-28.28ZM91,204H52V165l84-84,39,39ZM192,103,153,64l18.34-18.34,39,39Z" />
                                                  </svg>
                                                </button>
                                              </>
                                            )}
                                          </div>
                                          <span className="shrink-0 text-xs font-medium tabular-nums text-gray-500">
                                            {formatListTimestamp(call)}
                                          </span>
                                        </div>
                                        <div className="flex items-center justify-between gap-3 mt-0.5">
                                          <p className="min-w-0 truncate text-sm font-normal text-gray-500">
                                            {getPreviewLine(call)}
                                          </p>
                                          <div className="flex shrink-0 items-center gap-1.5">
                                            {(() => {
                                              const voteSummary = feedbackBySessionId.get(call.id);
                                              if (!voteSummary) return null;
                                              return (
                                                <>
                                                  {voteSummary.up > 0 && (
                                                    <span
                                                      title={`${voteSummary.up} positive rating${voteSummary.up === 1 ? '' : 's'}`}
                                                      className="inline-flex items-center gap-0.5 text-emerald-600"
                                                    >
                                                      <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                                                    </span>
                                                  )}
                                                  {voteSummary.down > 0 && (
                                                    <span
                                                      title={`${voteSummary.down} downvoted response${voteSummary.down === 1 ? '' : 's'}`}
                                                      className="inline-flex items-center gap-0.5 text-rose-600"
                                                    >
                                                      <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
                                                    </span>
                                                  )}
                                                </>
                                              );
                                            })()}
                                            {call.isEscalated &&
                                              (call.escalationStatus === 'closed' ? (
                                                <span
                                                  aria-label="Resolved"
                                                  title="Resolved"
                                                  className="inline-flex cursor-default"
                                                >
                                                  <svg
                                                    aria-hidden="true"
                                                    className="h-4 w-4 text-emerald-600"
                                                    xmlns="http://www.w3.org/2000/svg"
                                                    fill="currentColor"
                                                    viewBox="0 0 256 256"
                                                  >
                                                    <path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm45.66,85.66-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35a8,8,0,0,1,11.32,11.32Z" />
                                                  </svg>
                                                </span>
                                              ) : (
                                                <span
                                                  aria-label="Escalated"
                                                  title="Escalated"
                                                  className="inline-flex cursor-default"
                                                >
                                                  <svg
                                                    aria-hidden="true"
                                                    className="h-4 w-4 text-amber-500"
                                                    xmlns="http://www.w3.org/2000/svg"
                                                    fill="currentColor"
                                                    viewBox="0 0 256 256"
                                                  >
                                                    <path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm-8,56a8,8,0,0,1,16,0v56a8,8,0,0,1-16,0Zm8,104a12,12,0,1,1,12-12A12,12,0,0,1,128,184Z" />
                                                  </svg>
                                                </span>
                                              ))}
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </li>
                                );
                              })
                            )}
                          </ul>
                        </div>
                      </div>

                      <div
                        className={`relative min-w-0 flex-1 flex-col overflow-y-hidden bg-white border-gray-200 lg:border-l ${
                          activeSelectedCall ? 'flex' : 'hidden lg:flex'
                        }`}
                      >
                        {!activeSelectedCall ? (
                          <div className="hidden flex-1 items-center justify-center lg:flex">
                            <div className="w-full max-w-xs text-center">
                              <span className="inline-flex h-12 w-12 items-center justify-center bg-gray-50 ring-1 ring-inset ring-gray-950/5 rounded-full">
                                <MessageSquare className="h-6 w-6 text-gray-400" aria-hidden="true" />
                              </span>
                              <p className="text-sm font-semibold text-gray-900 mt-4">
                                Select a conversation
                              </p>
                              <p className="text-xs font-normal text-gray-500 mt-1">
                                Pick a conversation from the list to read the transcript, reply, and manage its status.
                              </p>
                            </div>
                          </div>
                        ) : (() => {
                          const rawCallerTitle =
                            activeSelectedCall.callerName &&
                            !activeSelectedCall.callerName.startsWith('Web Visitor')
                              ? activeSelectedCall.callerName
                              : 'Anonymous';
                          const activeTitle =
                            chatTitleOverrides[activeSelectedCall.id] ??
                            activeSelectedCall.conversationMeta?.title ??
                            rawCallerTitle;
                          const activeTags =
                            chatTagsById[activeSelectedCall.id] ??
                            activeSelectedCall.conversationMeta?.tags ??
                            [];
                          const isImportant =
                            chatImportantOverrides[activeSelectedCall.id] ??
                            Boolean(activeSelectedCall.conversationMeta?.important);
                          const isLocked =
                            chatLockedOverrides[activeSelectedCall.id] ??
                            Boolean(activeSelectedCall.conversationMeta?.locked);
                          const blockKey =
                            activeSelectedCall.conversationMeta?.visitorIp ||
                            `session:${activeSelectedCall.id}`;
                          const persistedBlockedIps = Array.isArray(
                            agent.widgetConfig?.blockedIps
                          )
                            ? agent.widgetConfig.blockedIps
                            : [];
                          const isBlockedIp =
                            chatBlockedOverrides[blockKey] ??
                            persistedBlockedIps.includes(blockKey);

                          const formatRelativeOrTime = (ms?: number) => {
                            if (!ms) return activeSelectedCall.timestamp;
                            const diffMin = Math.floor((Date.now() - ms) / 60000);
                            if (diffMin < 1) return 'Just now';
                            if (diffMin < 60) return `${diffMin}m ago`;
                            const diffHr = Math.floor(diffMin / 60);
                            if (diffHr < 24) return `${diffHr}h ago`;
                            return new Date(ms).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            });
                          };

                          const getDayLabel = (ms?: number) => {
                            if (!ms) return 'Today';
                            const target = new Date(ms);
                            const now = new Date();
                            const startToday = new Date(
                              now.getFullYear(),
                              now.getMonth(),
                              now.getDate()
                            ).getTime();
                            const startTarget = new Date(
                              target.getFullYear(),
                              target.getMonth(),
                              target.getDate()
                            ).getTime();
                            if (startTarget >= startToday) return 'Today';
                            if (startTarget >= startToday - 86400000) return 'Yesterday';
                            return target.toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            });
                          };

                          type ThreadEntry = {
                            id: string;
                            role: 'visitor' | 'bot' | 'human' | 'system';
                            senderName: string;
                            text: string;
                            createdAtMs: number;
                            isEscalationBanner?: boolean;
                            isEscalationCard?: boolean;
                          };

                          const buildThreadEntries = (): ThreadEntry[] => {
                            if (
                              activeSelectedCall.humanMessages &&
                              activeSelectedCall.humanMessages.length > 0
                            ) {
                              let passedEscalation = false;
                              const hasEscalationNoticeCard = activeSelectedCall.humanMessages.some(
                                (m) =>
                                  m.sender === 'agent' &&
                                  (/^a_\d+_3$/.test(m.id) ||
                                    /forwarded to our human support|escalated the conversation to human support/i.test(
                                      m.text
                                    ))
                              );
                              return activeSelectedCall.humanMessages.map((msg) => {
                                const isEscBanner =
                                  !passedEscalation &&
                                  msg.sender === 'system' &&
                                  /human support|human mode|escalat|forwarded/i.test(
                                    msg.text
                                  );
                                if (isEscBanner) passedEscalation = true;
                                if (msg.sender === 'system') {
                                  return {
                                    id: msg.id,
                                    role: 'system',
                                    senderName: 'System',
                                    text: msg.text,
                                    createdAtMs: msg.createdAtMs,
                                    isEscalationBanner:
                                      isEscBanner && !hasEscalationNoticeCard,
                                  };
                                }
                                if (
                                  msg.sender === 'agent' &&
                                  (/^a_\d+_3$/.test(msg.id) ||
                                    (passedEscalation &&
                                      /forwarded to our human support|escalated the conversation to human support/i.test(
                                        msg.text
                                      )))
                                ) {
                                  return {
                                    id: msg.id,
                                    role: 'system',
                                    senderName: 'System',
                                    text: msg.text,
                                    createdAtMs: msg.createdAtMs,
                                    isEscalationCard: true,
                                  };
                                }
                                if (msg.sender === 'visitor') {
                                  return {
                                    id: msg.id,
                                    role: 'visitor',
                                    senderName:
                                      msg.senderName && msg.senderName !== 'Website Visitor'
                                        ? msg.senderName
                                        : 'User',
                                    text: msg.text,
                                    createdAtMs: msg.createdAtMs,
                                  };
                                }
                                const isHumanAgentReply =
                                  msg.id.startsWith('agent_') ||
                                  (passedEscalation &&
                                    msg.senderName !== 'Bot' &&
                                    msg.senderName !== agent.name);
                                return {
                                  id: msg.id,
                                  role: isHumanAgentReply ? 'human' : 'bot',
                                  senderName: isHumanAgentReply
                                    ? msg.senderName || user?.fullName || 'Human Agent'
                                    : 'Bot',
                                  text: msg.text,
                                  createdAtMs: msg.createdAtMs,
                                };
                              });
                            }

                            const raw = (activeSelectedCall.transcript || '').trim();
                            if (!raw) return [];
                            const baseMs = activeSelectedCall.createdAtMs || Date.now();
                            const blocks = raw.split(/\n\s*\n/);
                            const entries: ThreadEntry[] = [];
                            let idx = 0;
                            for (const block of blocks) {
                              const lines = block.split(/\r?\n/);
                              for (const line of lines) {
                                const trimmedLine = line.trim();
                                if (!trimmedLine) continue;
                                const visitorMatch = trimmedLine.match(
                                  /^(?:Visitor|User|Customer)\s*:\s*(.*)$/i
                                );
                                const botMatch = trimmedLine.match(
                                  /^(?:Agent|Assistant|AI|Bot|Support)\s*:\s*(.*)$/i
                                );
                                const namedBotPrefix = `${agent.name}:`;
                                if (visitorMatch) {
                                  entries.push({
                                    id: `tr_${idx}`,
                                    role: 'visitor',
                                    senderName: 'User',
                                    text: visitorMatch[1].trim(),
                                    createdAtMs: baseMs + idx * 1000,
                                  });
                                } else if (botMatch) {
                                  entries.push({
                                    id: `tr_${idx}`,
                                    role: 'bot',
                                    senderName: 'Bot',
                                    text: botMatch[1].trim(),
                                    createdAtMs: baseMs + idx * 1000,
                                  });
                                } else if (
                                  trimmedLine
                                    .toLowerCase()
                                    .startsWith(namedBotPrefix.toLowerCase())
                                ) {
                                  entries.push({
                                    id: `tr_${idx}`,
                                    role: 'bot',
                                    senderName: 'Bot',
                                    text: trimmedLine.slice(namedBotPrefix.length).trim(),
                                    createdAtMs: baseMs + idx * 1000,
                                  });
                                } else if (entries.length > 0) {
                                  entries[entries.length - 1].text += `\n${trimmedLine}`;
                                } else {
                                  entries.push({
                                    id: `tr_${idx}`,
                                    role: 'bot',
                                    senderName: 'Bot',
                                    text: trimmedLine,
                                    createdAtMs: baseMs + idx * 1000,
                                  });
                                }
                                idx += 1;
                              }
                            }
                            return entries;
                          };

                          const baseThreadEntries = buildThreadEntries();
                          const optimisticSystemEvents: ThreadEntry[] = (
                            chatSystemEventsById[activeSelectedCall.id] || []
                          )
                            .filter(
                              (ev) => !baseThreadEntries.some((entry) => entry.id === ev.id)
                            )
                            .map((ev) => ({
                              id: ev.id,
                              role: 'system' as const,
                              senderName: 'System',
                              text: ev.text,
                              createdAtMs: ev.createdAtMs,
                            }));
                          const threadEntries: ThreadEntry[] = [
                            ...baseThreadEntries,
                            ...optimisticSystemEvents,
                          ];
                          const matchedVisitorLead = agentLeads.find(
                            (lead) =>
                              lead.id === activeSelectedCall.id ||
                              (activeSelectedCall.callerName &&
                                activeSelectedCall.callerName !== 'Anonymous' &&
                                lead.visitorName.toLowerCase() ===
                                  activeSelectedCall.callerName.toLowerCase())
                          );
                          const activeVisitorEmail =
                            matchedVisitorLead?.visitorEmail || '';

                          const handleExportSingleConversation = () => {
                            const rows = [
                              ['Sender', 'Message', 'Timestamp'],
                              ...threadEntries.map((entry) => [
                                entry.senderName,
                                entry.text,
                                new Date(entry.createdAtMs).toISOString(),
                              ]),
                            ];
                            const csv = rows
                              .map((r) =>
                                r
                                  .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
                                  .join(',')
                              )
                              .join('\n');
                            const blob = new Blob([csv], {
                              type: 'text/csv;charset=utf-8;',
                            });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `conversation-${activeSelectedCall.id}.csv`;
                            a.click();
                            URL.revokeObjectURL(url);
                            pushToast({
                              title: 'Transcript exported',
                              variant: 'success',
                            });
                          };

                          const buildActiveFallbackMeta = () => {
                            if (!activeWorkspace) return undefined;
                            const seeded =
                              !activeSelectedCall.humanMessages?.length &&
                              activeSelectedCall.transcript
                                ? activeSelectedCall.transcript
                                    .split(/\n\s*\n/)
                                    .flatMap((blk) => blk.split(/\r?\n/))
                                    .map((line) => line.trim())
                                    .filter(Boolean)
                                    .map((line, i) => {
                                      const isVis = /^(?:Visitor|User|Customer)\s*:/i.test(line);
                                      return {
                                        id: `seed_${Date.now()}_${i}`,
                                        sender: isVis ? ('visitor' as const) : ('agent' as const),
                                        senderName: isVis ? 'Visitor' : 'Bot',
                                        text: line.replace(/^[^:]+:\s*/, '').trim(),
                                        createdAtMs:
                                          (activeSelectedCall.createdAtMs || Date.now()) +
                                          i * 1000,
                                      };
                                    })
                                : undefined;
                            return {
                              workspaceId: activeWorkspace.id,
                              workspaceOwnerId: activeWorkspace.ownerId,
                              agentId: agent.id,
                              agentName: agent.name,
                              hostDomain: activeSelectedCall.sourceDomain || 'Website',
                              initialMessages: seeded,
                            };
                          };

                          const handleSaveChatTitle = (nextTitleRaw: string) => {
                            const trimmed = nextTitleRaw.trim();
                            if (!trimmed) return;
                            const targetId = activeSelectedCall.id;
                            setChatTitleOverrides((prev) => ({
                              ...prev,
                              [targetId]: trimmed,
                            }));
                            void upsertConversationMeta(
                              targetId,
                              { title: trimmed },
                              { fallbackMeta: buildActiveFallbackMeta() }
                            ).catch((err) => {
                              pushToast({
                                title: 'Failed to save title',
                                description:
                                  err instanceof Error ? err.message : 'Unable to save title.',
                                variant: 'error',
                              });
                            });
                          };

                          const handleAddTagToActive = (e: React.FormEvent) => {
                            e.preventDefault();
                            const tagVal = chatNewTag.trim();
                            if (!tagVal) return;
                            const targetId = activeSelectedCall.id;
                            const existing = activeTags;
                            if (!existing.includes(tagVal)) {
                              const nextTags = [...existing, tagVal];
                              setChatTagsById((prev) => ({
                                ...prev,
                                [targetId]: nextTags,
                              }));
                              void upsertConversationMeta(
                                targetId,
                                { tags: nextTags },
                                { fallbackMeta: buildActiveFallbackMeta() }
                              ).catch(() => {});
                            }
                            setChatNewTag('');
                            setChatTagPopoverOpen(false);
                          };

                          const handleRemoveTagFromActive = (tagToRemove: string) => {
                            const targetId = activeSelectedCall.id;
                            const nextTags = activeTags.filter((t) => t !== tagToRemove);
                            setChatTagsById((prev) => ({
                              ...prev,
                              [targetId]: nextTags,
                            }));
                            void upsertConversationMeta(
                              targetId,
                              { tags: nextTags },
                              { fallbackMeta: buildActiveFallbackMeta() }
                            ).catch(() => {});
                          };

                          const handleSaveEditedMessage = async (msgId: string) => {
                            const trimmed = editingMsgText.trim();
                            if (!trimmed || savingEditedMsg) return;
                            setSavingEditedMsg(true);
                            try {
                              await editEscalationMessage(
                                activeSelectedCall.id,
                                msgId,
                                trimmed
                              );
                              setEditingMsgId(null);
                              setEditingMsgText('');
                              pushToast({
                                title: 'Message updated',
                                variant: 'success',
                              });
                            } catch (err) {
                              pushToast({
                                title: 'Unable to edit message',
                                description:
                                  err instanceof Error
                                    ? err.message
                                    : 'Failed to update message.',
                                variant: 'error',
                              });
                            } finally {
                              setSavingEditedMsg(false);
                            }
                          };

                          const handleDeleteActiveConversation = () => {
                            if (deletingConversation) return;
                            setChatMoreMenuOpen(false);
                            const targetId = activeSelectedCall.id;
                            setConversationDeleteIds([targetId]);
                          };

                          return (
                            <>
                              {(chatTagPopoverOpen || chatMoreMenuOpen) && (
                                <div
                                  className="fixed inset-0 z-20"
                                  onClick={() => {
                                    setChatTagPopoverOpen(false);
                                    setChatMoreMenuOpen(false);
                                  }}
                                />
                              )}

                              {/* Header Bar (Element 1) */}
                              <div className="flex shrink-0 flex-col gap-2 bg-white px-3 py-2.5 sm:h-16 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-4">
                                <div className="flex min-w-0 flex-1 items-center gap-3 truncate">
                                  <div className="group relative z-10 flex items-center lg:hidden">
                                    <button
                                      type="button"
                                      onClick={() => setSelectedCall(null)}
                                      className="inline-flex items-center justify-center text-gray-500 transition-all duration-150 -m-1.5 rounded-lg p-1.5 hover:bg-gray-100 hover:text-blue-600 focus:bg-gray-100 focus:text-blue-600"
                                      aria-label="Back"
                                    >
                                      <svg
                                        aria-hidden="true"
                                        className="h-5 w-5"
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="currentColor"
                                        viewBox="0 0 256 256"
                                      >
                                        <path d="M228,128a12,12,0,0,1-12,12H69l51.52,51.51a12,12,0,0,1-17,17l-72-72a12,12,0,0,1,0-17l72-72a12,12,0,0,1,17,17L69,116H216A12,12,0,0,1,228,128Z" />
                                      </svg>
                                      <span className="sr-only">Back</span>
                                    </button>
                                    <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -bottom-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                                      Back
                                    </span>
                                  </div>

                                  <span className="h-8 w-8 shrink-0 items-center justify-center bg-blue-50 transition-all duration-150 rounded-full group-hover:bg-blue-100 max-lg:hidden lg:inline-flex">
                                    <img
                                      className="h-5 w-5"
                                      src="https://b-cdn.sitegpt.ai/images/user-icon.png"
                                      alt=""
                                    />
                                  </span>

                                  <div className="flex flex-col gap-0.5 overflow-x-hidden">
                                    <div className="flex items-center gap-2">
                                      {editingChatId === activeSelectedCall.id ? (
                                        <input
                                          type="text"
                                          value={editingChatTitle}
                                          onChange={(e) => setEditingChatTitle(e.target.value)}
                                          onBlur={() => {
                                            handleSaveChatTitle(editingChatTitle);
                                            setEditingChatId(null);
                                          }}
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                              handleSaveChatTitle(editingChatTitle);
                                              setEditingChatId(null);
                                            } else if (e.key === 'Escape') {
                                              setEditingChatId(null);
                                            }
                                          }}
                                          autoFocus
                                          className="w-44 rounded-md border border-blue-500 px-2 py-0.5 text-sm font-semibold text-gray-900 outline-none"
                                        />
                                      ) : (
                                        <>
                                          <p className="truncate text-lg font-semibold text-gray-900">
                                            {activeTitle}
                                          </p>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setEditingChatId(activeSelectedCall.id);
                                              setEditingChatTitle(activeTitle);
                                            }}
                                            className="shrink-0 text-gray-400 hover:text-blue-600"
                                            aria-label="Edit title"
                                          >
                                            <svg
                                              className="h-4 w-4"
                                              xmlns="http://www.w3.org/2000/svg"
                                              fill="currentColor"
                                              viewBox="0 0 256 256"
                                            >
                                              <path d="M230.14,70.54,185.46,25.85a20,20,0,0,0-28.29,0L33.86,149.17A19.85,19.85,0,0,0,28,163.31V208a20,20,0,0,0,20,20H92.69a19.86,19.86,0,0,0,14.14-5.86L230.14,98.82a20,20,0,0,0,0-28.28ZM91,204H52V165l84-84,39,39ZM192,103,153,64l18.34-18.34,39,39Z" />
                                            </svg>
                                          </button>
                                        </>
                                      )}
                                    </div>

                                    <div className="flex min-w-0 items-center gap-2">
                                      <span
                                        title={`Started on Website${
                                          activeSelectedCall.sourceDomain
                                            ? ` (${activeSelectedCall.sourceDomain})`
                                            : ''
                                        }`}
                                        className="inline-flex shrink-0 items-center gap-1 bg-white text-xs font-medium text-gray-700 ring-1 ring-inset ring-gray-950/10 rounded-full py-0.5 pl-1.5 pr-2 max-sm:hidden"
                                      >
                                        <svg
                                          aria-hidden="true"
                                          className="shrink-0 text-gray-500 h-3.5 w-3.5"
                                          xmlns="http://www.w3.org/2000/svg"
                                          fill="currentColor"
                                          viewBox="0 0 256 256"
                                        >
                                          <path d="M128,24h0A104,104,0,1,0,232,128,104.12,104.12,0,0,0,128,24Zm87.62,96H175.79C174,83.49,159.94,57.67,148.41,42.4A88.19,88.19,0,0,1,215.62,120ZM96.23,136h63.54c-2.31,41.61-22.23,67.11-31.77,77C118.45,203.1,98.54,177.6,96.23,136Zm0-16C98.54,78.39,118.46,52.89,128,43c9.55,9.93,29.46,35.43,31.77,77Zm11.36-77.6C96.06,57.67,82,83.49,80.21,120H40.37A88.19,88.19,0,0,1,107.59,42.4ZM40.37,136H80.21c1.82,36.51,15.85,62.33,27.38,77.6A88.19,88.19,0,0,1,40.37,136Zm108,77.6c11.53-15.27,25.56-41.09,27.38-77.6h39.84A88.19,88.19,0,0,1,148.41,213.6Z" />
                                        </svg>
                                        Website
                                      </span>

                                      {activeSelectedCall.isEscalated && (
                                        <span
                                          title={
                                            activeSelectedCall.escalationStatus === 'open'
                                              ? 'Escalated'
                                              : activeSelectedCall.escalationStatus === 'closed'
                                                ? 'Resolved'
                                                : 'AI Mode'
                                          }
                                          className={`inline-flex min-w-0 items-center gap-1 text-xs font-medium ring-1 ring-inset rounded-full px-2 py-0.5 max-sm:hidden ${
                                            activeSelectedCall.escalationStatus === 'open'
                                              ? 'bg-amber-50 text-amber-700 ring-amber-600/20'
                                              : activeSelectedCall.escalationStatus === 'closed'
                                                ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                                                : 'bg-blue-50 text-blue-700 ring-blue-600/20'
                                          }`}
                                        >
                                          {activeSelectedCall.escalationStatus === 'open'
                                            ? 'Escalated'
                                            : activeSelectedCall.escalationStatus === 'closed'
                                              ? 'Resolved'
                                              : 'AI Mode'}
                                        </span>
                                      )}

                                      {(() => {
                                        const headerVote = feedbackBySessionId.get(
                                          activeSelectedCall.id
                                        );
                                        if (!headerVote) return null;
                                        return (
                                          <>
                                            {headerVote.up > 0 && (
                                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20 max-sm:hidden">
                                                <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                                                <span className="tabular-nums">{headerVote.up}</span>
                                              </span>
                                            )}
                                            {headerVote.down > 0 && (
                                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-600/20 max-sm:hidden">
                                                <ThumbsDown className="h-3 w-3" aria-hidden="true" />
                                                <span className="tabular-nums">{headerVote.down}</span>
                                              </span>
                                            )}
                                          </>
                                        );
                                      })()}

                                      {isImportant && (
                                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20 max-sm:hidden">
                                          Important
                                        </span>
                                      )}

                                      {isLocked && (
                                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700 ring-1 ring-inset ring-gray-300 max-sm:hidden">
                                          <Lock className="h-3 w-3" aria-hidden="true" />
                                          Locked
                                        </span>
                                      )}

                                      {activeTags.map((tag) => (
                                        <span
                                          key={tag}
                                          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-600/20 max-sm:hidden"
                                        >
                                          <span>{tag}</span>
                                          <button
                                            type="button"
                                            onClick={() => handleRemoveTagFromActive(tag)}
                                            aria-label={`Remove tag ${tag}`}
                                            className="hover:text-blue-900"
                                          >
                                            <X className="h-2.5 w-2.5" />
                                          </button>
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex w-full shrink-0 flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-2 sm:w-auto sm:justify-end sm:border-t-0 sm:pt-0">
                                  {/* Add Tags */}
                                  <div className="group relative z-30 flex items-center">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setChatTagPopoverOpen((prev) => !prev);
                                        setChatMoreMenuOpen(false);
                                      }}
                                      aria-label="Add tags"
                                      className={`inline-flex items-center justify-center transition-all duration-150 -m-1.5 rounded-lg p-1.5 hover:bg-gray-100 hover:text-blue-600 focus:bg-gray-100 focus:text-blue-600 ${
                                        activeTags.length > 0 ? 'text-blue-600' : 'text-gray-500'
                                      }`}
                                    >
                                      <svg
                                        className="h-5 w-5"
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="currentColor"
                                        viewBox="0 0 256 256"
                                      >
                                        <path d="M246.15,133.18,146.83,33.86A19.85,19.85,0,0,0,132.69,28H40A12,12,0,0,0,28,40v92.69a19.85,19.85,0,0,0,5.86,14.14l99.32,99.32a20,20,0,0,0,28.28,0l84.69-84.69A20,20,0,0,0,246.15,133.18Zm-98.83,93.17L52,131V52h79l95.32,95.32ZM104,88A16,16,0,1,1,88,72,16,16,0,0,1,104,88Z" />
                                      </svg>
                                    </button>
                                    <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -bottom-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                                      Add Tags
                                    </span>

                                    {chatTagPopoverOpen && (
                                      <form
                                        onSubmit={handleAddTagToActive}
                                        className="absolute left-0 top-10 z-30 w-60 rounded-lg border border-gray-200 bg-white p-3 shadow-xl sm:left-auto sm:right-0"
                                      >
                                        <p className="text-xs font-semibold text-gray-900">
                                          Add tag to conversation
                                        </p>
                                        <div className="mt-2 flex items-center gap-1.5">
                                          <input
                                            type="text"
                                            value={chatNewTag}
                                            onChange={(e) => setChatNewTag(e.target.value)}
                                            placeholder="e.g. billing, vip"
                                            className="min-w-0 flex-1 rounded-md border border-gray-300 px-2.5 py-1.5 text-xs text-gray-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                                            autoFocus
                                          />
                                          <button
                                            type="submit"
                                            className="rounded-md bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                                          >
                                            Add
                                          </button>
                                        </div>
                                      </form>
                                    )}
                                  </div>

                                  {/* Mark as Important */}
                                  <div className="group relative z-10 flex items-center">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const nextImportant = !isImportant;
                                        const targetId = activeSelectedCall.id;
                                        setChatImportantOverrides((prev) => ({
                                          ...prev,
                                          [targetId]: nextImportant,
                                        }));
                                        void upsertConversationMeta(
                                          targetId,
                                          { important: nextImportant },
                                          { fallbackMeta: buildActiveFallbackMeta() }
                                        ).catch(() => {});
                                        pushToast({
                                          title: nextImportant
                                            ? 'Marked as important'
                                            : 'Removed from important',
                                          variant: 'success',
                                        });
                                      }}
                                      className={`inline-flex items-center justify-center transition-all duration-150 -m-1.5 rounded-lg p-1.5 hover:bg-gray-100 hover:text-blue-600 focus:bg-gray-100 focus:text-blue-600 disabled:cursor-not-allowed disabled:opacity-50 ${
                                        isImportant ? 'text-amber-500' : 'text-gray-500'
                                      }`}
                                    >
                                      <span className="sr-only">Mark as Important</span>
                                      <svg
                                        aria-hidden="true"
                                        className="h-5 w-5"
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="currentColor"
                                        viewBox="0 0 256 256"
                                      >
                                        <path d="M243,96.05a20,20,0,0,0-17.26-13.72l-57-4.93-22.3-53.14h0a20,20,0,0,0-36.82,0L87.29,77.4l-57,4.93A20,20,0,0,0,18.87,117.4l43.32,37.8-13,56.24A20,20,0,0,0,79,233.1l49-29.76,49,29.76a20,20,0,0,0,29.8-21.66l-13-56.24,43.32-37.8A20,20,0,0,0,243,96.05Zm-66.75,42.62a20,20,0,0,0-6.35,19.63l11.39,49.32-42.94-26.08a19.9,19.9,0,0,0-20.7,0L74.71,207.62,86.1,158.3a20,20,0,0,0-6.35-19.63L41.66,105.44,91.8,101.1a19.92,19.92,0,0,0,16.69-12.19L128,42.42l19.51,46.49A19.92,19.92,0,0,0,164.2,101.1l50.14,4.34Z" />
                                      </svg>
                                    </button>
                                    <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -bottom-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                                      {isImportant ? 'Remove Important' : 'Mark as Important'}
                                    </span>
                                  </div>

                                  {/* Release to AI / Take over the chat */}
                                  {(() => {
                                    const isInHumanMode = Boolean(
                                      activeSelectedCall.isEscalated &&
                                        activeSelectedCall.escalationStatus === 'open'
                                    );
                                    return (
                                      <div className="group relative z-10 flex items-center">
                                        <button
                                          type="button"
                                          disabled={updatingEscalationStatus}
                                          onClick={() =>
                                            isInHumanMode
                                              ? void handleEscalationStatusAction(
                                                  'ai_resumed',
                                                  agent.widgetConfig?.chatMessage?.switchedToAI?.trim() ||
                                                    'Conversation switched back to AI mode'
                                                )
                                              : void handleEscalationStatusAction(
                                                  'open',
                                                  'Conversation taken over by human support'
                                                )
                                          }
                                          className={`inline-flex items-center justify-center transition-all duration-150 -m-1.5 rounded-lg p-1.5 hover:bg-gray-100 hover:text-blue-600 focus:bg-gray-100 focus:text-blue-600 disabled:cursor-not-allowed disabled:opacity-50 ${
                                            isInHumanMode ? 'text-blue-600' : 'text-gray-500'
                                          }`}
                                        >
                                          <span className="sr-only">
                                            {isInHumanMode ? 'Release to AI' : 'Take over the chat'}
                                          </span>
                                          <svg
                                            aria-hidden="true"
                                            className="h-5 w-5"
                                            xmlns="http://www.w3.org/2000/svg"
                                            fill="currentColor"
                                            viewBox="0 0 256 256"
                                          >
                                            <path d="M230.92,212c-15.23-26.33-38.7-45.21-66.09-54.16a72,72,0,1,0-73.66,0C63.78,166.78,40.31,185.66,25.08,212a8,8,0,1,0,13.85,8c18.84-32.56,52.14-52,89.07-52s70.23,19.44,89.07,52a8,8,0,1,0,13.85-8ZM72,96a56,56,0,1,1,56,56A56.06,56.06,0,0,1,72,96Z" />
                                          </svg>
                                        </button>
                                        <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -bottom-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                                          {isInHumanMode ? 'Release to AI' : 'Take over the chat'}
                                        </span>
                                      </div>
                                    );
                                  })()}

                                  {/* Mark as Resolved */}
                                  <div className="group relative z-10 flex items-center">
                                    <button
                                      type="button"
                                      disabled={updatingEscalationStatus}
                                      onClick={() => {
                                        if (activeSelectedCall.isEscalated) {
                                          if (activeSelectedCall.escalationStatus === 'closed') {
                                            void handleEscalationStatusAction('open');
                                          } else {
                                            void handleEscalationStatusAction(
                                              'closed',
                                              'Conversation marked as resolved by human support'
                                            );
                                          }
                                        } else {
                                          pushToast({
                                            title: 'Marked as resolved',
                                            variant: 'success',
                                          });
                                        }
                                      }}
                                      className={`inline-flex items-center justify-center transition-all duration-150 -m-1.5 rounded-lg p-1.5 hover:bg-gray-100 hover:text-blue-600 focus:bg-gray-100 focus:text-blue-600 disabled:cursor-not-allowed disabled:opacity-50 ${
                                        activeSelectedCall.escalationStatus === 'closed'
                                          ? 'text-emerald-600'
                                          : 'text-gray-500'
                                      }`}
                                    >
                                      <span className="sr-only">
                                        {activeSelectedCall.escalationStatus === 'closed'
                                          ? 'Reopen Conversation'
                                          : 'Mark as Resolved'}
                                      </span>
                                      <svg
                                        aria-hidden="true"
                                        className="h-5 w-5"
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="currentColor"
                                        viewBox="0 0 256 256"
                                      >
                                        <path d="M149.61,85.71l-89.6,88a8,8,0,0,1-11.22,0L10.39,136a8,8,0,1,1,11.22-11.41L54.4,156.79l84-82.5a8,8,0,1,1,11.22,11.42Zm96.1-11.32a8,8,0,0,0-11.32-.1l-84,82.5-18.83-18.5a8,8,0,0,0-11.21,11.42l24.43,24a8,8,0,0,0,11.22,0l89.6-88A8,8,0,0,0,245.71,74.39Z" />
                                      </svg>
                                    </button>
                                    <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -bottom-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                                      {activeSelectedCall.escalationStatus === 'closed'
                                        ? 'Reopen Conversation'
                                        : 'Mark as Resolved'}
                                    </span>
                                  </div>

                                  {/* Export Chat History */}
                                  <div className="group relative z-10 flex items-center">
                                    <button
                                      type="button"
                                      onClick={handleExportSingleConversation}
                                      className="inline-flex items-center justify-center text-gray-500 transition-all duration-150 -m-1.5 rounded-lg p-1.5 hover:bg-gray-100 hover:text-blue-600 focus:bg-gray-100 focus:text-blue-600"
                                    >
                                      <span className="sr-only">Export Chat History</span>
                                      <svg
                                        aria-hidden="true"
                                        className="h-5 w-5"
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="currentColor"
                                        viewBox="0 0 256 256"
                                      >
                                        <path d="M224,152v56a16,16,0,0,1-16,16H48a16,16,0,0,1-16-16V152a8,8,0,0,1,16,0v56H208V152a8,8,0,0,1,16,0Zm-101.66,5.66a8,8,0,0,0,11.32,0l40-40a8,8,0,0,0-11.32-11.32L136,132.69V40a8,8,0,0,0-16,0v92.69L93.66,106.34a8,8,0,0,0-11.32,11.32Z" />
                                      </svg>
                                    </button>
                                    <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -bottom-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                                      Export Chat History
                                    </span>
                                  </div>

                                  {/* Delete Conversation */}
                                  <div className="group relative z-10 flex items-center">
                                    <button
                                      type="button"
                                      disabled={deletingConversation}
                                      onClick={() => void handleDeleteActiveConversation()}
                                      aria-label="Delete Conversation"
                                      className="inline-flex items-center justify-center text-gray-500 transition-all duration-150 -m-1.5 rounded-lg p-1.5 hover:bg-red-50 hover:text-red-600 focus:bg-red-50 focus:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                      <Trash2 className="h-5 w-5" aria-hidden="true" />
                                    </button>
                                    <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -bottom-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                                      Delete Conversation
                                    </span>
                                  </div>

                                  {/* More Options */}
                                  <div className="group relative z-30 flex items-center">
                                    <div className="relative">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setChatMoreMenuOpen((prev) => !prev);
                                          setChatTagPopoverOpen(false);
                                        }}
                                        id="menu-button"
                                        aria-haspopup="true"
                                        aria-expanded={chatMoreMenuOpen}
                                        className="inline-flex cursor-pointer appearance-none items-center justify-center text-gray-500 transition-all duration-150 rounded-lg p-1.5 hover:bg-gray-100 hover:text-blue-600 focus:bg-gray-100 focus:text-blue-600"
                                      >
                                        <span className="sr-only">More Options</span>
                                        <svg
                                          aria-hidden="true"
                                          className="h-5 w-5"
                                          xmlns="http://www.w3.org/2000/svg"
                                          fill="currentColor"
                                          viewBox="0 0 256 256"
                                        >
                                          <path d="M156,128a28,28,0,1,1-28-28A28,28,0,0,1,156,128ZM48,100a28,28,0,1,0,28,28A28,28,0,0,0,48,100Zm160,0a28,28,0,1,0,28,28A28,28,0,0,0,208,100Z" />
                                        </svg>
                                      </button>

                                      {chatMoreMenuOpen && (
                                        <div className="absolute z-30 divide-gray-200 whitespace-nowrap bg-white shadow-xl right-0 top-8 mt-1.5 divide-y rounded-lg border border-gray-200">
                                          <div className="py-1">
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const nextLocked = !isLocked;
                                                const targetId = activeSelectedCall.id;
                                                setChatLockedOverrides((prev) => ({
                                                  ...prev,
                                                  [targetId]: nextLocked,
                                                }));
                                                setChatMoreMenuOpen(false);
                                                void upsertConversationMeta(
                                                  targetId,
                                                  { locked: nextLocked },
                                                  { fallbackMeta: buildActiveFallbackMeta() }
                                                ).catch(() => {});
                                                pushToast({
                                                  title: nextLocked
                                                    ? 'Conversation locked'
                                                    : 'Conversation unlocked',
                                                  description: nextLocked
                                                    ? 'The visitor cannot switch to the AI.'
                                                    : 'Visitor can choose to switch back to AI.',
                                                  variant: 'success',
                                                });
                                              }}
                                              className="flex w-full items-center gap-3 text-sm font-medium text-gray-600 transition-all duration-150 px-4 py-2 text-left hover:bg-gray-100 hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                              <svg
                                                aria-hidden="true"
                                                className="h-4 w-4 shrink-0"
                                                xmlns="http://www.w3.org/2000/svg"
                                                fill="currentColor"
                                                viewBox="0 0 256 256"
                                              >
                                                <path d="M208,80H176V56a48,48,0,0,0-96,0V80H48A16,16,0,0,0,32,96V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V96A16,16,0,0,0,208,80ZM96,56a32,32,0,0,1,64,0V80H96ZM208,208H48V96H208V208Zm-68-56a12,12,0,1,1-12-12A12,12,0,0,1,140,152Z" />
                                              </svg>
                                              <span>
                                                <span className="block">
                                                  {isLocked
                                                    ? 'Unlock conversation'
                                                    : 'Lock conversation'}
                                                </span>
                                                <span className="block text-xs font-normal text-gray-500">
                                                  The visitor cannot switch to the AI.
                                                </span>
                                              </span>
                                            </button>

                                            <button
                                              type="button"
                                              onClick={async () => {
                                                setChatMoreMenuOpen(false);
                                                const targetId = activeSelectedCall.id;
                                                try {
                                                  if (activeSelectedCall.isEscalated) {
                                                    await markEscalationUnread(targetId);
                                                  } else {
                                                    await upsertConversationMeta(
                                                      targetId,
                                                      {},
                                                      {
                                                        unreadByAgent: true,
                                                        fallbackMeta: buildActiveFallbackMeta(),
                                                      }
                                                    );
                                                  }
                                                  pushToast({
                                                    title: 'Marked as unread',
                                                    variant: 'success',
                                                  });
                                                } catch (err) {
                                                  pushToast({
                                                    title: 'Failed to mark as unread',
                                                    description:
                                                      err instanceof Error
                                                        ? err.message
                                                        : 'Unable to update unread state.',
                                                    variant: 'error',
                                                  });
                                                }
                                              }}
                                              className="flex w-full items-center gap-3 text-sm font-medium text-gray-600 transition-all duration-150 px-4 py-2 hover:bg-gray-100 hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                              <svg
                                                aria-hidden="true"
                                                className="h-4 w-4 shrink-0"
                                                xmlns="http://www.w3.org/2000/svg"
                                                fill="currentColor"
                                                viewBox="0 0 256 256"
                                              >
                                                <path d="M220,132v76a20,20,0,0,1-20,20H48a20,20,0,0,1-20-20V56A20,20,0,0,1,48,36h76a12,12,0,0,1,0,24H52V204H196V132a12,12,0,0,1,24,0Zm16-72a40,40,0,1,1-40-40A40,40,0,0,1,236,60Zm-24,0a16,16,0,1,0-16,16A16,16,0,0,0,212,60Z" />
                                              </svg>
                                              <span>Mark as unread</span>
                                            </button>

                                            <button
                                              type="button"
                                              onClick={() => {
                                                setChatMoreMenuOpen(false);
                                                const url = `${window.location.origin}/agents/${agent.id}?tab=logs&chat=${activeSelectedCall.id}`;
                                                navigator.clipboard?.writeText(url);
                                                pushToast({
                                                  title: 'Conversation link copied',
                                                  variant: 'success',
                                                });
                                              }}
                                              className="flex w-full items-center gap-3 text-sm font-medium text-gray-600 transition-all duration-150 px-4 py-2 hover:bg-gray-100 hover:text-gray-900"
                                            >
                                              <svg
                                                aria-hidden="true"
                                                className="h-4 w-4 shrink-0"
                                                xmlns="http://www.w3.org/2000/svg"
                                                fill="currentColor"
                                                viewBox="0 0 256 256"
                                              >
                                                <path d="M180,64H40A12,12,0,0,0,28,76V216a12,12,0,0,0,12,12H180a12,12,0,0,0,12-12V76A12,12,0,0,0,180,64ZM168,204H52V88H168ZM228,40V180a12,12,0,0,1-24,0V52H76a12,12,0,0,1,0-24H216A12,12,0,0,1,228,40Z" />
                                              </svg>
                                              Copy Link
                                            </button>

                                            <Link
                                              href={`/agents/${agent.id}/chat`}
                                              onClick={() => setChatMoreMenuOpen(false)}
                                              className="flex items-center gap-3 text-sm font-medium text-gray-600 transition-all duration-150 px-4 py-2 hover:bg-gray-100 hover:text-gray-900"
                                            >
                                              <svg
                                                aria-hidden="true"
                                                className="h-4 w-4 shrink-0"
                                                xmlns="http://www.w3.org/2000/svg"
                                                fill="currentColor"
                                                viewBox="0 0 256 256"
                                              >
                                                <path d="M228,104a12,12,0,0,1-24,0V69l-59.51,59.51a12,12,0,0,1-17-17L187,52H152a12,12,0,0,1,0-24h64a12,12,0,0,1,12,12Zm-44,24a12,12,0,0,0-12,12v64H52V84h64a12,12,0,0,0,0-24H48A20,20,0,0,0,28,80V208a20,20,0,0,0,20,20H176a20,20,0,0,0,20-20V140A12,12,0,0,0,184,128Z" />
                                              </svg>
                                              Open as User
                                            </Link>

                                            <button
                                              type="button"
                                              onClick={async () => {
                                                const nextBlocked = !isBlockedIp;
                                                const targetId = activeSelectedCall.id;
                                                const currentList = Array.isArray(
                                                  agent.widgetConfig?.blockedIps
                                                )
                                                  ? agent.widgetConfig.blockedIps
                                                  : [];
                                                const nextBlockedList = nextBlocked
                                                  ? Array.from(new Set([...currentList, blockKey]))
                                                  : currentList.filter((item) => item !== blockKey);
                                                const nowMs = Date.now();
                                                const sysMsgId = `block_${nowMs}_${Math.random().toString(36).slice(2, 6)}`;
                                                const blockSystemText = nextBlocked
                                                  ? 'You have blocked this user'
                                                  : 'You have unblocked this user';

                                                setChatBlockedOverrides((prev) => ({
                                                  ...prev,
                                                  [blockKey]: nextBlocked,
                                                }));
                                                setChatSystemEventsById((prev) => ({
                                                  ...prev,
                                                  [targetId]: [
                                                    ...(prev[targetId] || []),
                                                    {
                                                      id: sysMsgId,
                                                      text: blockSystemText,
                                                      createdAtMs: nowMs,
                                                    },
                                                  ],
                                                }));
                                                setChatMoreMenuOpen(false);

                                                try {
                                                  await Promise.all([
                                                    updateAgent(agent.id, {
                                                      widgetConfig: {
                                                        ...(agent.widgetConfig || {}),
                                                        blockedIps: nextBlockedList,
                                                      },
                                                    }),
                                                    upsertConversationMeta(
                                                      targetId,
                                                      {},
                                                      {
                                                        fallbackMeta: buildActiveFallbackMeta(),
                                                        appendSystemText: blockSystemText,
                                                        systemMessageId: sysMsgId,
                                                      }
                                                    ),
                                                  ]);
                                                } catch (err) {
                                                  console.error('Failed to update block list:', err);
                                                  setChatBlockedOverrides((prev) => ({
                                                    ...prev,
                                                    [blockKey]: isBlockedIp,
                                                  }));
                                                }
                                              }}
                                              className="flex w-full items-center gap-3 text-sm font-medium text-gray-600 transition-all duration-150 px-4 py-2 text-left hover:bg-gray-100 hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                              <svg
                                                aria-hidden="true"
                                                className="h-4 w-4 shrink-0"
                                                xmlns="http://www.w3.org/2000/svg"
                                                fill="currentColor"
                                                viewBox="0 0 256 256"
                                              >
                                                <path d="M128,20A108,108,0,1,0,236,128,108.12,108.12,0,0,0,128,20Zm84,108a83.6,83.6,0,0,1-16.75,50.28L77.72,60.75A84,84,0,0,1,212,128ZM44,128A83.6,83.6,0,0,1,60.75,77.72L178.28,195.25A84,84,0,0,1,44,128Z" />
                                              </svg>
                                              {isBlockedIp
                                                ? 'Unblock this IP address'
                                                : 'Block this IP address'}
                                            </button>
                                          </div>

                                          <div className="py-1">
                                            <button
                                              type="button"
                                              onClick={() => void handleDeleteActiveConversation()}
                                              className="flex w-full items-center gap-3 text-sm font-medium text-red-600 transition-all duration-150 px-4 py-2 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                              <svg
                                                aria-hidden="true"
                                                className="h-4 w-4 shrink-0"
                                                xmlns="http://www.w3.org/2000/svg"
                                                fill="currentColor"
                                                viewBox="0 0 256 256"
                                              >
                                                <path d="M216,48H180V36A28,28,0,0,0,152,8H104A28,28,0,0,0,76,36V48H40a12,12,0,0,0,0,24h4V208a20,20,0,0,0,20,20H192a20,20,0,0,0,20-20V72h4a12,12,0,0,0,0-24ZM100,36a4,4,0,0,1,4-4h48a4,4,0,0,1,4,4V48H100Zm88,168H68V72H188ZM116,104v64a12,12,0,0,1-24,0V104a12,12,0,0,1,24,0Zm48,0v64a12,12,0,0,1-24,0V104a12,12,0,0,1,24,0Z" />
                                              </svg>
                                              <span>Delete Conversation</span>
                                            </button>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                    {!chatMoreMenuOpen && (
                                      <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -bottom-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                                        More Options
                                      </span>
                                    )}
                                  </div>

                                  <div className="h-6 w-px bg-gray-200" />

                                  <button
                                    type="button"
                                    onClick={() => setChatDetailsOpen(true)}
                                    className="items-center justify-center bg-blue-50 text-sm font-semibold text-blue-600 shadow-sm ring-1 ring-inset ring-blue-200 transition-all duration-150 rounded-md px-2.5 py-1.5 hover:bg-blue-100 max-lg:hidden lg:inline-flex"
                                  >
                                    View Details
                                  </button>

                                  <div className="group relative z-10 items-center max-lg:flex lg:hidden">
                                    <button
                                      type="button"
                                      onClick={() => setChatDetailsOpen((prev) => !prev)}
                                      className="inline-flex items-center justify-center text-blue-600 transition-all duration-150 -m-1.5 rounded-lg p-1.5 hover:bg-gray-100 hover:text-blue-600 focus:bg-gray-100 focus:text-blue-600"
                                    >
                                      <span className="sr-only">View Details</span>
                                      <svg
                                        aria-hidden="true"
                                        className="h-5 w-5"
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="currentColor"
                                        viewBox="0 0 256 256"
                                      >
                                        <path d="M251,123.13c-.37-.81-9.13-20.26-28.48-39.61C196.63,57.67,164,44,128,44S59.37,57.67,33.51,83.52C14.16,102.87,5.4,122.32,5,123.13a12.08,12.08,0,0,0,0,9.75c.37.82,9.13,20.26,28.49,39.61C59.37,198.34,92,212,128,212s68.63-13.66,94.48-39.51c19.36-19.35,28.12-38.79,28.49-39.61A12.08,12.08,0,0,0,251,123.13Zm-46.06,33C183.47,177.27,157.59,188,128,188s-55.47-10.73-76.91-31.88A130.36,130.36,0,0,1,29.52,128,130.45,130.45,0,0,1,51.09,99.89C72.54,78.73,98.41,68,128,68s55.46,10.73,76.91,31.89A130.36,130.36,0,0,1,226.48,128,130.45,130.45,0,0,1,204.91,156.12ZM128,84a44,44,0,1,0,44,44A44.05,44.05,0,0,0,128,84Zm0,64a20,20,0,1,1,20-20A20,20,0,0,1,128,148Z" />
                                      </svg>
                                    </button>
                                    <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -bottom-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                                      View Details
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Message Thread + Optional Details Drawer */}
                              <div className="flex min-h-0 flex-1 overflow-hidden">
                                {/* Message Thread (Element 2) */}
                                <div className="flex flex-1 flex-col space-y-6 overflow-y-auto border-t border-gray-200 p-4 sm:p-6">
                                  {threadEntries.length === 0 ? (
                                    <div className="flex flex-1 items-center justify-center text-sm text-gray-500">
                                      No messages recorded for this conversation yet.
                                    </div>
                                  ) : (
                                    threadEntries.map((entry, idx) => {
                                      const prevEntry = idx > 0 ? threadEntries[idx - 1] : null;
                                      const currentDay = getDayLabel(entry.createdAtMs);
                                      const prevDay = prevEntry
                                        ? getDayLabel(prevEntry.createdAtMs)
                                        : null;
                                      const showDayHeader = idx === 0 || currentDay !== prevDay;

                                      let precedingQuestion = 'How can you help me?';
                                      for (let j = idx - 1; j >= 0; j -= 1) {
                                        if (threadEntries[j].role === 'visitor') {
                                          precedingQuestion = threadEntries[j].text;
                                          break;
                                        }
                                      }

                                      const showFooterAction =
                                        entry.role === 'bot' ||
                                        Boolean(activeSelectedCall.isEscalated);

                                      const rightAlignedBubble =
                                        entry.role === 'bot' || entry.role === 'human' ? (
                                          <div className="flex justify-end">
                                            <div className="max-w-[85%] space-y-2 sm:max-w-lg lg:max-w-4xl xl:max-w-6xl">
                                              <div className="flex items-center gap-1.5">
                                                <img
                                                  className="h-6 w-6 shrink-0 object-cover rounded-full"
                                                  src="https://b-cdn.sitegpt.ai/images/logo.svg"
                                                  alt=""
                                                />
                                                <span className="text-sm font-medium text-gray-900">
                                                  {entry.senderName}
                                                </span>
                                              </div>

                                              <div className="group relative flex text-base font-normal text-white rounded-xl rounded-tr-sm px-4 py-3 bg-blue-600">
                                                {entry.role === 'bot' && (
                                                  <div className="absolute hidden bg-yellow-400 text-xs font-bold text-yellow-800 right-0 top-0 mr-2 mt-2 rounded px-1 py-0.5 group-hover:block">
                                                    {getModelDisplayLabel(agent.widgetConfig?.gptModel)}
                                                  </div>
                                                )}

                                                {editingMsgId === entry.id ? (
                                                  <div className="w-full space-y-2">
                                                    <textarea
                                                      rows={3}
                                                      value={editingMsgText}
                                                      onChange={(e) =>
                                                        setEditingMsgText(e.target.value)
                                                      }
                                                      className="w-full min-w-[260px] rounded-lg border border-blue-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:outline-none"
                                                    />
                                                    <div className="flex items-center justify-end gap-2">
                                                      <button
                                                        type="button"
                                                        onClick={() => {
                                                          setEditingMsgId(null);
                                                          setEditingMsgText('');
                                                        }}
                                                        className="rounded-md bg-white/15 px-2.5 py-1 text-xs font-medium text-white hover:bg-white/25"
                                                      >
                                                        Cancel
                                                      </button>
                                                      <button
                                                        type="button"
                                                        disabled={
                                                          savingEditedMsg ||
                                                          !editingMsgText.trim()
                                                        }
                                                        onClick={() =>
                                                          void handleSaveEditedMessage(entry.id)
                                                        }
                                                        className="rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                                                      >
                                                        {savingEditedMsg ? 'Saving...' : 'Save'}
                                                      </button>
                                                    </div>
                                                  </div>
                                                ) : (
                                                  <div className="prose prose-sm whitespace-pre-wrap text-base font-normal prose-li:marker:text-current prose-invert text-white">
                                                    {entry.text}
                                                  </div>
                                                )}
                                              </div>

                                              <div className="flex items-center justify-end gap-2">
                                                {entry.role === 'bot' ? (
                                                  <div className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 transition-all duration-150 hover:text-blue-500">
                                                    <button
                                                      type="button"
                                                      onClick={() => {
                                                        setQnaAddOrigin('marked');
                                                        setQnaFlaggedBotReply(entry.text);
                                                        setQnaNewQuestion(precedingQuestion);
                                                        setQnaNewAnswer(entry.text);
                                                        setQnaNewMode('exact');
                                                        setQnaNewVariants('');
                                                        setQnaAddModalOpen(true);
                                                      }}
                                                      className="flex items-center gap-1 whitespace-nowrap"
                                                    >
                                                      <svg
                                                        aria-hidden="true"
                                                        className="h-4 w-4"
                                                        xmlns="http://www.w3.org/2000/svg"
                                                        fill="currentColor"
                                                        viewBox="0 0 256 256"
                                                      >
                                                        <path d="M227.31,73.37,182.63,28.68a16,16,0,0,0-22.63,0L36.69,152A15.86,15.86,0,0,0,32,163.31V208a16,16,0,0,0,16,16H92.69A15.86,15.86,0,0,0,104,219.31L227.31,96a16,16,0,0,0,0-22.63ZM192,108.68,147.31,64l24-24L216,84.68Z" />
                                                      </svg>
                                                      Incorrect? Modify bot&apos;s answer!
                                                    </button>
                                                  </div>
                                                ) : (
                                                  activeSelectedCall.isEscalated && (
                                                    <div className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 transition-all duration-150 hover:text-blue-500">
                                                      <button
                                                        type="button"
                                                        onClick={() => {
                                                          setEditingMsgId(entry.id);
                                                          setEditingMsgText(entry.text);
                                                        }}
                                                        className="flex items-center gap-1 whitespace-nowrap"
                                                      >
                                                        <svg
                                                          aria-hidden="true"
                                                          className="h-4 w-4"
                                                          xmlns="http://www.w3.org/2000/svg"
                                                          fill="currentColor"
                                                          viewBox="0 0 256 256"
                                                        >
                                                          <path d="M227.31,73.37,182.63,28.68a16,16,0,0,0-22.63,0L36.69,152A15.86,15.86,0,0,0,32,163.31V208a16,16,0,0,0,16,16H92.69A15.86,15.86,0,0,0,104,219.31L227.31,96a16,16,0,0,0,0-22.63ZM192,108.68,147.31,64l24-24L216,84.68Z" />
                                                        </svg>
                                                        Edit Message
                                                      </button>
                                                    </div>
                                                  )
                                                )}
                                                {showFooterAction && (
                                                  <div className="h-3 w-px bg-gray-300" />
                                                )}
                                                <span className="block text-xs font-normal text-gray-500 text-right">
                                                  <time
                                                    dateTime={new Date(
                                                      entry.createdAtMs
                                                    ).toISOString()}
                                                    title={new Date(
                                                      entry.createdAtMs
                                                    ).toLocaleString('en-US', {
                                                      weekday: 'long',
                                                      month: 'long',
                                                      day: 'numeric',
                                                      year: 'numeric',
                                                      hour: 'numeric',
                                                      minute: '2-digit',
                                                      second: '2-digit',
                                                      hour12: true,
                                                    })}
                                                    className="tabular-nums"
                                                  >
                                                    {formatRelativeOrTime(entry.createdAtMs)}
                                                  </time>
                                                </span>
                                              </div>
                                            </div>
                                          </div>
                                        ) : null;

                                      return (
                                        <React.Fragment key={entry.id}>
                                          {showDayHeader && (
                                            <div className="relative flex items-center justify-center py-1">
                                              <div className="absolute inset-x-0 border-t border-gray-100" />
                                              <span className="relative bg-white px-4 text-xs font-medium text-gray-500">
                                                {currentDay}
                                              </span>
                                            </div>
                                          )}

                                          {entry.role === 'system' ? (
                                            entry.isEscalationCard ? (
                                              <div className="py-1.5">
                                                <div className="flex max-w-md items-start justify-center gap-2.5 bg-gray-50 mx-auto rounded-lg border border-gray-200 px-4 py-3">
                                                  <svg
                                                    className="h-4 w-4 shrink-0 text-gray-400 mt-0.5"
                                                    viewBox="0 0 20 20"
                                                    fill="currentColor"
                                                    aria-hidden="true"
                                                  >
                                                    <path
                                                      fillRule="evenodd"
                                                      d="M10 2a6 6 0 0 0-6 6v1.5a2.5 2.5 0 0 0-2 2.45v1.1A2.95 2.95 0 0 0 4.95 16H5.5A1.5 1.5 0 0 0 7 14.5v-4A1.5 1.5 0 0 0 5.5 9v-.999A4.5 4.5 0 0 1 10 3.5a4.5 4.5 0 0 1 4.5 4.5V9A1.5 1.5 0 0 0 13 10.5v4a1.5 1.5 0 0 0 1.5 1.5h.55c.31 0 .607-.049.885-.14A2.5 2.5 0 0 1 13.5 18H11a1 1 0 1 0 0 1.5h2.5a4 4 0 0 0 3.98-3.6A2.95 2.95 0 0 0 18 13.05v-1.1a2.5 2.5 0 0 0-2-2.45V8a6 6 0 0 0-6-6Z"
                                                      clipRule="evenodd"
                                                    />
                                                  </svg>
                                                  <p className="whitespace-pre-wrap text-sm text-gray-600 text-center">
                                                    {entry.text}
                                                  </p>
                                                </div>
                                              </div>
                                            ) : entry.isEscalationBanner ? (
                                              <div className="space-y-4">
                                                <div className="relative flex items-center justify-center py-2">
                                                  <div className="absolute inset-x-0 border-t border-gray-200" />
                                                  <span className="relative bg-white px-4 text-center text-xs font-medium text-gray-500">
                                                    {entry.text}
                                                  </span>
                                                </div>
                                                <div className="py-1.5">
                                                  <div className="flex max-w-md items-start justify-center gap-2.5 bg-gray-50 mx-auto rounded-lg border border-gray-200 px-4 py-3">
                                                    <svg
                                                      className="h-4 w-4 shrink-0 text-gray-400 mt-0.5"
                                                      viewBox="0 0 20 20"
                                                      fill="currentColor"
                                                      aria-hidden="true"
                                                    >
                                                      <path
                                                        fillRule="evenodd"
                                                        d="M10 2a6 6 0 0 0-6 6v1.5a2.5 2.5 0 0 0-2 2.45v1.1A2.95 2.95 0 0 0 4.95 16H5.5A1.5 1.5 0 0 0 7 14.5v-4A1.5 1.5 0 0 0 5.5 9v-.999A4.5 4.5 0 0 1 10 3.5a4.5 4.5 0 0 1 4.5 4.5V9A1.5 1.5 0 0 0 13 10.5v4a1.5 1.5 0 0 0 1.5 1.5h.55c.31 0 .607-.049.885-.14A2.5 2.5 0 0 1 13.5 18H11a1 1 0 1 0 0 1.5h2.5a4 4 0 0 0 3.98-3.6A2.95 2.95 0 0 0 18 13.05v-1.1a2.5 2.5 0 0 0-2-2.45V8a6 6 0 0 0-6-6Z"
                                                        clipRule="evenodd"
                                                      />
                                                    </svg>
                                                    <p className="whitespace-pre-wrap text-sm text-gray-600 text-center">
                                                      Your request has been forwarded to our human support team. They will respond soon.
                                                    </p>
                                                  </div>
                                                </div>
                                              </div>
                                            ) : (
                                              <div className="relative flex items-center justify-center py-1">
                                                <div className="absolute inset-x-0 border-t border-gray-200" />
                                                <span className="relative bg-white px-4 text-center text-xs font-medium text-gray-500">
                                                  {entry.text}
                                                </span>
                                              </div>
                                            )
                                          ) : entry.role === 'visitor' ? (
                                            <div className="relative max-w-[85%] space-y-2 sm:max-w-lg lg:max-w-4xl xl:max-w-6xl">
                                              <div className="flex items-center gap-1.5">
                                                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center bg-blue-50 rounded-full">
                                                  <span className="text-sm font-medium leading-none text-blue-600">
                                                    {(activeTitle || entry.senderName || 'A')
                                                      .charAt(0)
                                                      .toUpperCase()}
                                                  </span>
                                                </span>
                                                <span className="text-sm font-medium text-gray-900">
                                                  {entry.senderName === 'Anonymous'
                                                    ? 'User'
                                                    : entry.senderName}
                                                </span>
                                              </div>
                                              <div className="inline-flex whitespace-pre-wrap bg-gray-100 text-base font-normal text-gray-900 rounded-xl rounded-tl-sm py-3 pl-4 pr-6">
                                                <span>
                                                  <span>{entry.text}</span>
                                                </span>
                                              </div>
                                              <span className="block text-xs font-normal text-gray-500">
                                                <time
                                                  dateTime={new Date(
                                                    entry.createdAtMs
                                                  ).toISOString()}
                                                  title={new Date(entry.createdAtMs).toLocaleString(
                                                    'en-US',
                                                    {
                                                      weekday: 'long',
                                                      month: 'long',
                                                      day: 'numeric',
                                                      year: 'numeric',
                                                      hour: 'numeric',
                                                      minute: '2-digit',
                                                      second: '2-digit',
                                                      hour12: true,
                                                    }
                                                  )}
                                                  className="tabular-nums"
                                                >
                                                  {formatRelativeOrTime(entry.createdAtMs)}
                                                </time>
                                              </span>
                                            </div>
                                          ) : (
                                            rightAlignedBubble
                                          )}
                                        </React.Fragment>
                                      );
                                    })
                                  )}
                                </div>

                                {chatDetailsOpen && (() => {
                                  const detailsTitle =
                                    chatTitleOverrides[activeSelectedCall.id] ||
                                    (activeSelectedCall.callerName &&
                                    activeSelectedCall.callerName !== 'Anonymous'
                                      ? activeSelectedCall.callerName
                                      : '-');
                                  const totalMessagesCount = threadEntries.filter(
                                    (e) => e.role !== 'system'
                                  ).length;
                                  const positiveCount = 0;
                                  const negativeCount = 0;
                                  const totalFeedbackCount = positiveCount + negativeCount;
                                  const positivePct =
                                    totalFeedbackCount > 0
                                      ? Math.round((positiveCount / totalFeedbackCount) * 100)
                                      : 0;
                                  const negativePct =
                                    totalFeedbackCount > 0
                                      ? Math.round((negativeCount / totalFeedbackCount) * 100)
                                      : 0;
                                  const startedMs =
                                    threadEntries[0]?.createdAtMs ||
                                    activeSelectedCall.createdAtMs ||
                                    Date.now();
                                  const startedDate = new Date(startedMs);
                                  const startedOnFormatted = `${startedDate.toLocaleDateString(
                                    'en-US',
                                    {
                                      month: 'short',
                                      day: 'numeric',
                                      year: 'numeric',
                                    }
                                  )}, ${startedDate.toLocaleTimeString('en-US', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                    hour12: true,
                                  })}`;
                                  const matchedLead = agentLeads.find(
                                    (lead) =>
                                      lead.id === activeSelectedCall.id ||
                                      (activeSelectedCall.callerName &&
                                        activeSelectedCall.callerName !== 'Anonymous' &&
                                        lead.visitorName.toLowerCase() ===
                                          activeSelectedCall.callerName.toLowerCase())
                                  );
                                  const rawDomain = (
                                    activeSelectedCall.sourceDomain || ''
                                  ).trim();
                                  const detailsPageUrl =
                                    matchedLead?.sourcePageUrl ||
                                    (/^https?:\/\//i.test(rawDomain)
                                      ? rawDomain
                                      : rawDomain &&
                                          !/^website(?:\s+widget)?$/i.test(rawDomain)
                                        ? `https://${rawDomain}`
                                        : agent.websiteUrl || '');
                                  const contactName =
                                    matchedLead?.visitorName ||
                                    (activeTitle && activeTitle !== 'Anonymous'
                                      ? activeTitle
                                      : '-');

                                  return (
                                    <div
                                      className="fixed z-50 bg-gray-700/75 inset-0"
                                      role="dialog"
                                      aria-modal="true"
                                      aria-labelledby="slide-over-title"
                                      onClick={() => {
                                        setChatDetailsOpen(false);
                                        setDetailsTagInputOpen(false);
                                        setEditingDetailsTitle(false);
                                      }}
                                    >
                                      <div className="pointer-events-none fixed flex max-w-full inset-y-0 right-0 pl-0">
                                        <div
                                          className="pointer-events-auto w-screen max-w-xs sm:max-w-sm md:max-w-md"
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          <div className="conversation-details-sidebar flex h-full flex-col overflow-y-scroll bg-white shadow-xl">
                                            <div className="px-4 py-3.5 sm:px-6">
                                              <div className="flex items-center justify-between">
                                                <h2
                                                  className="text-base font-semibold leading-6 text-gray-900"
                                                  id="slide-over-title"
                                                >
                                                  Conversation Details
                                                </h2>
                                                <div className="flex h-7 items-center ml-3">
                                                  <button
                                                    type="button"
                                                    onClick={() => {
                                                      setChatDetailsOpen(false);
                                                      setDetailsTagInputOpen(false);
                                                      setEditingDetailsTitle(false);
                                                    }}
                                                    className="bg-white text-gray-400 rounded-md hover:text-gray-500 focus:ring-2 focus:ring-blue-600"
                                                  >
                                                    <span className="sr-only">Close</span>
                                                    <svg
                                                      aria-hidden="true"
                                                      className="h-5 w-5"
                                                      xmlns="http://www.w3.org/2000/svg"
                                                      fill="currentColor"
                                                      viewBox="0 0 256 256"
                                                    >
                                                      <path d="M208.49,191.51a12,12,0,0,1-17,17L128,145,64.49,208.49a12,12,0,0,1-17-17L111,128,47.51,64.49a12,12,0,0,1,17-17L128,111l63.51-63.52a12,12,0,0,1,17,17L145,128Z" />
                                                    </svg>
                                                  </button>
                                                </div>
                                              </div>
                                            </div>

                                            <div className="space-y-6 border-t border-gray-200 px-4 py-6 sm:px-6 sm:py-8">
                                              <div className="space-y-4">
                                                <p className="text-sm font-medium text-gray-500">
                                                  Tags
                                                </p>
                                                <div className="flex flex-wrap items-center gap-3">
                                                  {activeTags.map((tag) => (
                                                    <span
                                                      key={tag}
                                                      className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-600/20"
                                                    >
                                                      <span>{tag}</span>
                                                      <button
                                                        type="button"
                                                        onClick={() =>
                                                          handleRemoveTagFromActive(tag)
                                                        }
                                                        aria-label={`Remove tag ${tag}`}
                                                        className="text-blue-500 hover:text-blue-800"
                                                      >
                                                        <X className="h-3 w-3" />
                                                      </button>
                                                    </span>
                                                  ))}

                                                  {detailsTagInputOpen ? (
                                                    <form
                                                      onSubmit={(e) => {
                                                        handleAddTagToActive(e);
                                                        setDetailsTagInputOpen(false);
                                                      }}
                                                      className="inline-flex items-center gap-1.5"
                                                    >
                                                      <input
                                                        type="text"
                                                        value={chatNewTag}
                                                        onChange={(e) =>
                                                          setChatNewTag(e.target.value)
                                                        }
                                                        placeholder="Tag name"
                                                        autoFocus
                                                        className="w-28 rounded-md border border-gray-300 px-2 py-1 text-xs text-gray-900 focus:border-blue-600 focus:outline-none"
                                                      />
                                                      <button
                                                        type="submit"
                                                        className="rounded-md bg-blue-600 px-2 py-1 text-xs font-semibold text-white hover:bg-blue-700"
                                                      >
                                                        Add
                                                      </button>
                                                      <button
                                                        type="button"
                                                        onClick={() => {
                                                          setDetailsTagInputOpen(false);
                                                          setChatNewTag('');
                                                        }}
                                                        className="rounded-md px-1.5 py-1 text-xs text-gray-500 hover:bg-gray-100"
                                                      >
                                                        Cancel
                                                      </button>
                                                    </form>
                                                  ) : (
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        setDetailsTagInputOpen(true)
                                                      }
                                                      className="inline-flex items-center gap-x-1.5 border-dashed text-xs font-medium text-gray-600 transition-all duration-150 rounded-md border border-gray-300 px-2 py-1 hover:bg-gray-100 hover:text-gray-900"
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
                                                      Add tags
                                                    </button>
                                                  )}
                                                </div>
                                              </div>

                                              <hr className="border-gray-200" />

                                              <div className="space-y-4">
                                                <p className="text-sm font-medium text-gray-500">
                                                  Conversation Details
                                                </p>
                                                <div className="space-y-4">
                                                  <div className="flex items-start gap-2">
                                                    <p className="w-32 shrink-0 text-sm font-normal text-gray-500 pt-0.5">
                                                      Title
                                                    </p>
                                                    <div className="flex min-w-0 flex-1 items-center gap-2">
                                                      {editingDetailsTitle ? (
                                                        <input
                                                          type="text"
                                                          value={editingChatTitle}
                                                          onChange={(e) =>
                                                            setEditingChatTitle(e.target.value)
                                                          }
                                                          onBlur={() => {
                                                            handleSaveChatTitle(editingChatTitle);
                                                            setEditingDetailsTitle(false);
                                                          }}
                                                          onKeyDown={(e) => {
                                                            if (e.key === 'Enter') {
                                                              handleSaveChatTitle(editingChatTitle);
                                                              setEditingDetailsTitle(false);
                                                            } else if (e.key === 'Escape') {
                                                              setEditingDetailsTitle(false);
                                                            }
                                                          }}
                                                          autoFocus
                                                          className="w-full rounded-md border border-blue-500 px-2 py-0.5 text-sm font-medium text-gray-900 outline-none"
                                                        />
                                                      ) : (
                                                        <>
                                                          <p className="truncate text-sm font-medium text-gray-900">
                                                            {detailsTitle}
                                                          </p>
                                                          <button
                                                            type="button"
                                                            onClick={() => {
                                                              setEditingChatTitle(
                                                                detailsTitle === '-'
                                                                  ? ''
                                                                  : detailsTitle
                                                              );
                                                              setEditingDetailsTitle(true);
                                                            }}
                                                            className="shrink-0 text-gray-400 hover:text-blue-600"
                                                            aria-label="Edit title"
                                                          >
                                                            <svg
                                                              className="h-3.5 w-3.5"
                                                              xmlns="http://www.w3.org/2000/svg"
                                                              fill="currentColor"
                                                              viewBox="0 0 256 256"
                                                            >
                                                              <path d="M230.14,70.54,185.46,25.85a20,20,0,0,0-28.29,0L33.86,149.17A19.85,19.85,0,0,0,28,163.31V208a20,20,0,0,0,20,20H92.69a19.86,19.86,0,0,0,14.14-5.86L230.14,98.82a20,20,0,0,0,0-28.28ZM91,204H52V165l84-84,39,39ZM192,103,153,64l18.34-18.34,39,39Z" />
                                                            </svg>
                                                          </button>
                                                        </>
                                                      )}
                                                    </div>
                                                  </div>

                                                  <div className="flex items-center gap-2">
                                                    <p className="w-32 text-sm font-normal text-gray-500">
                                                      Total Messages
                                                    </p>
                                                    <p className="min-w-0 flex-1 truncate text-sm font-medium text-gray-900 tabular-nums">
                                                      {totalMessagesCount}
                                                    </p>
                                                  </div>

                                                  <div className="flex items-center gap-2">
                                                    <p className="w-32 text-sm font-normal text-gray-500">
                                                      Positive
                                                    </p>
                                                    <p className="min-w-0 flex-1 truncate text-sm font-medium text-gray-900 tabular-nums">
                                                      {positiveCount} ({positivePct}%)
                                                    </p>
                                                  </div>

                                                  <div className="flex items-center gap-2">
                                                    <p className="w-32 text-sm font-normal text-gray-500">
                                                      Negative
                                                    </p>
                                                    <p className="min-w-0 flex-1 truncate text-sm font-medium text-gray-900 tabular-nums">
                                                      {negativeCount} ({negativePct}%)
                                                    </p>
                                                  </div>

                                                  <div className="flex items-center gap-2">
                                                    <p className="w-32 text-sm font-normal text-gray-500">
                                                      ID
                                                    </p>
                                                    <p className="min-w-0 flex-1 truncate text-sm font-medium text-gray-900 tabular-nums">
                                                      {activeSelectedCall.id}
                                                    </p>
                                                  </div>

                                                  <div className="flex items-center gap-2">
                                                    <p className="w-32 text-sm font-normal text-gray-500">
                                                      Started On
                                                    </p>
                                                    <p className="min-w-0 flex-1 truncate text-sm font-medium text-gray-900 tabular-nums">
                                                      {startedOnFormatted}
                                                    </p>
                                                  </div>

                                                  <div className="flex items-center gap-2">
                                                    <p className="w-32 text-sm font-normal text-gray-500">
                                                      Source
                                                    </p>
                                                    <p className="flex min-w-0 flex-1 items-center gap-1.5 truncate text-sm font-medium text-gray-900">
                                                      <svg
                                                        aria-hidden="true"
                                                        className="h-4 w-4 shrink-0 text-gray-500"
                                                        xmlns="http://www.w3.org/2000/svg"
                                                        fill="currentColor"
                                                        viewBox="0 0 256 256"
                                                      >
                                                        <path d="M128,24h0A104,104,0,1,0,232,128,104.12,104.12,0,0,0,128,24Zm87.62,96H175.79C174,83.49,159.94,57.67,148.41,42.4A88.19,88.19,0,0,1,215.62,120ZM96.23,136h63.54c-2.31,41.61-22.23,67.11-31.77,77C118.45,203.1,98.54,177.6,96.23,136Zm0-16C98.54,78.39,118.46,52.89,128,43c9.55,9.93,29.46,35.43,31.77,77Zm11.36-77.6C96.06,57.67,82,83.49,80.21,120H40.37A88.19,88.19,0,0,1,107.59,42.4ZM40.37,136H80.21c1.82,36.51,15.85,62.33,27.38,77.6A88.19,88.19,0,0,1,40.37,136Zm108,77.6c11.53-15.27,25.56-41.09,27.38-77.6h39.84A88.19,88.19,0,0,1,148.41,213.6Z" />
                                                      </svg>
                                                      Website
                                                    </p>
                                                  </div>

                                                  <div className="flex items-center gap-2">
                                                    <p className="w-32 text-sm font-normal text-gray-500">
                                                      Escalated
                                                    </p>
                                                    <p className="min-w-0 flex-1 truncate text-sm font-medium text-gray-900">
                                                      {activeSelectedCall.isEscalated ? 'Yes' : 'No'}
                                                    </p>
                                                  </div>

                                                  <div className="flex items-start gap-2">
                                                    <p className="w-32 shrink-0 text-sm font-normal text-gray-500">
                                                      Page URL
                                                    </p>
                                                    {detailsPageUrl ? (
                                                      <a
                                                        href={detailsPageUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="min-w-0 flex-1 break-all text-sm font-medium text-blue-600 hover:underline"
                                                      >
                                                        {detailsPageUrl}
                                                      </a>
                                                    ) : (
                                                      <p className="min-w-0 flex-1 truncate text-sm font-medium text-gray-900">
                                                        -
                                                      </p>
                                                    )}
                                                  </div>
                                                </div>
                                              </div>

                                              <hr className="border-gray-200" />

                                              <div className="space-y-4">
                                                <p className="text-sm font-medium text-gray-500">
                                                  Contact Details
                                                </p>
                                                <div className="space-y-4">
                                                  <div className="flex items-center gap-2">
                                                    <p className="w-32 text-sm font-normal text-gray-500">
                                                      Name
                                                    </p>
                                                    <p className="min-w-0 flex-1 truncate text-sm font-medium text-gray-900">
                                                      {contactName}
                                                    </p>
                                                  </div>
                                                  <div className="flex items-center gap-2">
                                                    <p className="w-32 text-sm font-normal text-gray-500">
                                                      Email
                                                    </p>
                                                    <p className="min-w-0 flex-1 truncate text-sm font-medium text-gray-900">
                                                      {matchedLead?.visitorEmail || '-'}
                                                    </p>
                                                  </div>
                                                  <div className="flex items-center gap-2">
                                                    <p className="w-32 text-sm font-normal text-gray-500">
                                                      Phone
                                                    </p>
                                                    <p className="min-w-0 flex-1 truncate text-sm font-medium text-gray-900 tabular-nums">
                                                      {matchedLead?.visitorPhone || '-'}
                                                    </p>
                                                  </div>
                                                </div>
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })()}
                              </div>

                              {/* Bottom Reply Form (Element 3) */}
                              <form
                                onSubmit={(e) => void handleSendHumanReply(e)}
                                className="bg-white border-t border-gray-200 px-4 py-3"
                              >
                                {activeSelectedCall.escalationStatus === 'closed' && (
                                  <div className="mb-2 flex items-center justify-between rounded-lg bg-gray-50 px-3 py-1.5 text-xs text-gray-600">
                                    <span>
                                      This conversation is resolved. Sending a reply will reopen it.
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => void handleEscalationStatusAction('open')}
                                      className="font-semibold text-blue-600 hover:underline"
                                    >
                                      Reopen
                                    </button>
                                  </div>
                                )}

                                {replyAttachments.length > 0 && (
                                  <div className="mb-2 flex flex-wrap items-center gap-2">
                                    {replyAttachments.map((file, fileIdx) => (
                                      <span
                                        key={`${file.name}-${fileIdx}`}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-700"
                                      >
                                        <Paperclip className="h-3 w-3 text-gray-400" />
                                        <span className="max-w-[180px] truncate">{file.name}</span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setReplyAttachments((prev) =>
                                              prev.filter((_, i) => i !== fileIdx)
                                            )
                                          }
                                          aria-label={`Remove ${file.name}`}
                                          className="text-gray-400 hover:text-gray-700"
                                        >
                                          <X className="h-3 w-3" />
                                        </button>
                                      </span>
                                    ))}
                                  </div>
                                )}

                                <div className="relative">
                                  <label htmlFor="human-reply-input" className="sr-only">
                                    Reply
                                  </label>
                                  <textarea
                                    id="human-reply-input"
                                    name="answer"
                                    value={humanReplyText}
                                    onChange={(e) => setHumanReplyText(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        void handleSendHumanReply(e);
                                      }
                                    }}
                                    placeholder="Reply as an agent..."
                                    aria-label="Write message"
                                    autoComplete="off"
                                    spellCheck={false}
                                    disabled={sendingHumanReply}
                                    maxLength={2000}
                                    style={{ height: '50px' }}
                                    className="block w-full resize-y appearance-none bg-white text-base text-gray-900 caret-blue-600 rounded-xl border border-gray-300 py-3 pl-3 pr-24 placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                                  />

                                  <div className="absolute flex items-center bottom-1 right-1">
                                    <input
                                      ref={replyFileInputRef}
                                      type="file"
                                      multiple
                                      className="sr-only"
                                      tabIndex={-1}
                                      aria-hidden="true"
                                      onChange={(e) => {
                                        const files = e.target.files
                                          ? Array.from(e.target.files)
                                          : [];
                                        if (files.length > 0) {
                                          setReplyAttachments((prev) => [...prev, ...files]);
                                        }
                                        e.target.value = '';
                                      }}
                                    />
                                    <button
                                      type="button"
                                      onClick={() => replyFileInputRef.current?.click()}
                                      aria-label="Attach files"
                                      title="Attach files"
                                      disabled={sendingHumanReply}
                                      className="inline-flex items-center justify-center text-gray-500 transition-all duration-150 rounded-md p-2 hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                      <svg
                                        aria-hidden="true"
                                        className="h-5 w-5"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.8"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                      >
                                        <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                                      </svg>
                                    </button>
                                    <button
                                      type="submit"
                                      disabled={
                                        sendingHumanReply ||
                                        (!humanReplyText.trim() && replyAttachments.length === 0)
                                      }
                                      aria-label="Send message"
                                      className="inline-flex items-center justify-center gap-2 text-sm font-semibold text-blue-600 shadow-sm transition-all duration-150 rounded-md border border-transparent p-2 hover:bg-blue-600 hover:text-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                      <svg
                                        className="h-5 w-5"
                                        xmlns="http://www.w3.org/2000/svg"
                                        viewBox="0 0 24 24"
                                        fill="currentColor"
                                      >
                                        <path d="m21.426 11.095-17-8A1 1 0 0 0 3.03 4.242l1.212 4.849L12 12l-7.758 2.909-1.212 4.849a.998.998 0 0 0 1.396 1.147l17-8a1 1 0 0 0 0-1.81z" />
                                      </svg>
                                    </button>
                                  </div>
                                </div>
                              </form>
                            </>
                          );
                        })()}
                      </div>
                    </>
                  );
                })()}

                {activeTab === 'analytics' && (
                  <div className="space-y-6 sm:space-y-8">
                    {/* Header Row */}
                    <div className="flex flex-col justify-between gap-4 sm:gap-6 lg:flex-row lg:items-center">
                      <div>
                        <div className="inline-flex items-center gap-3">
                          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                            Analytics
                          </h1>
                        </div>
                      </div>
                      <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
                        <div className="grid w-full grid-cols-3 rounded-lg border border-gray-200 bg-white p-0.5 shadow-xs sm:inline-flex sm:w-auto">
                          {(
                            [
                              { days: 7 as const, label: 'Last 7 days', shortLabel: '7d' },
                              { days: 30 as const, label: 'Last 30 days', shortLabel: '30d' },
                              { days: 90 as const, label: 'Last 90 days', shortLabel: '90d' },
                            ] as const
                          ).map((opt) => {
                            const active = analyticsRange === opt.days;
                            return (
                              <button
                                key={opt.days}
                                type="button"
                                onClick={() => {
                                  setAnalyticsRange(opt.days);
                                  setHoveredAnalyticsBarIdx(null);
                                }}
                                className={
                                  active
                                    ? 'whitespace-nowrap rounded-md bg-gray-50 px-2.5 py-1.5 text-center text-xs font-semibold text-gray-900 shadow-xs ring-1 ring-inset ring-gray-200 transition-colors duration-150 hover:text-gray-900 sm:px-3 sm:text-sm'
                                    : 'whitespace-nowrap rounded-md px-2.5 py-1.5 text-center text-xs font-semibold text-gray-500 transition-colors duration-150 hover:text-gray-900 sm:px-3 sm:text-sm'
                                }
                              >
                                <span className="sm:hidden">{opt.shortLabel}</span>
                                <span className="hidden sm:inline">{opt.label}</span>
                              </button>
                            );
                          })}
                        </div>
                        <button
                          type="button"
                          onClick={handleExportAnalyticsCsv}
                          className="inline-flex w-full items-center justify-center whitespace-nowrap rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-semibold text-gray-600 shadow-xs hover:text-gray-900 sm:w-auto"
                        >
                          Export CSV
                        </button>
                      </div>
                    </div>

                    {/* 6 Metric Cards (no "New" badges) */}
                    <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3">
                      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
                        <p className="text-xs font-semibold text-gray-700 sm:text-sm">
                          Conversations
                        </p>
                        <div className="mt-2 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
                          <p className="text-2xl font-bold text-gray-900 tabular-nums sm:text-3xl">
                            {analyticsData.totalConversations}
                          </p>
                        </div>
                      </div>
                      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
                        <p className="text-xs font-semibold text-gray-700 sm:text-sm">
                          AI replies
                        </p>
                        <div className="mt-2 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
                          <p className="text-2xl font-bold text-gray-900 tabular-nums sm:text-3xl">
                            {analyticsData.totalAiReplies}
                          </p>
                        </div>
                      </div>
                      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
                        <p
                          className="text-xs font-semibold text-gray-700 sm:text-sm"
                          title="Sum of each day's unique visitors. A returning visitor counts once per active day."
                        >
                          Visitors
                        </p>
                        <div className="mt-2 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
                          <p className="text-2xl font-bold text-gray-900 tabular-nums sm:text-3xl">
                            {analyticsData.totalVisitors}
                          </p>
                        </div>
                      </div>
                      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
                        <p className="text-xs font-semibold text-gray-700 sm:text-sm">
                          Leads
                        </p>
                        <div className="mt-2 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
                          <p className="text-2xl font-bold text-gray-900 tabular-nums sm:text-3xl">
                            {analyticsData.totalLeads}
                          </p>
                        </div>
                      </div>
                      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
                        <p className="text-xs font-semibold text-gray-700 sm:text-sm">
                          Escalations
                        </p>
                        <div className="mt-2 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
                          <p className="text-2xl font-bold text-gray-900 tabular-nums sm:text-3xl">
                            {analyticsData.totalEscalations}
                          </p>
                        </div>
                      </div>
                      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
                        <p className="text-xs font-semibold text-gray-700 sm:text-sm">
                          Positive feedback
                        </p>
                        <div className="mt-2 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
                          {feedbackStats.totalRated > 0 ? (
                            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                              <p className="text-2xl font-bold text-gray-900 tabular-nums sm:text-3xl">
                                {feedbackStats.positivePct}%
                              </p>
                              <span className="text-xs font-medium text-gray-500 tabular-nums">
                                ({feedbackStats.totalRated} rated)
                              </span>
                            </div>
                          ) : (
                            <p className="text-sm font-medium text-gray-400">
                              No ratings yet
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Daily Chart Card */}
                    {(() => {
                      const metricOptions: {
                        key: AnalyticsMetricKey;
                        label: string;
                        heading: string;
                      }[] = [
                        {
                          key: 'widgetOpens',
                          label: 'Widget opens',
                          heading: 'Daily widget opens',
                        },
                        {
                          key: 'conversations',
                          label: 'Conversations',
                          heading: 'Daily conversations',
                        },
                        {
                          key: 'aiReplies',
                          label: 'AI replies',
                          heading: 'Daily AI replies',
                        },
                        {
                          key: 'visitors',
                          label: 'Visitors',
                          heading: 'Daily visitors',
                        },
                        {
                          key: 'leads',
                          label: 'Leads',
                          heading: 'Daily leads',
                        },
                        {
                          key: 'escalations',
                          label: 'Escalations',
                          heading: 'Daily escalations',
                        },
                        {
                          key: 'unanswered',
                          label: 'Unanswered',
                          heading: 'Daily unanswered',
                        },
                      ];
                      const activeOption =
                        metricOptions.find(
                          (m) => m.key === analyticsChartMetric
                        ) || metricOptions[1];
                      const desktopLabelStep =
                        analyticsRange === 7
                          ? 1
                          : analyticsRange === 30
                            ? 3
                            : 10;
                      const mobileLabelStep =
                        analyticsRange === 7
                          ? 2
                          : analyticsRange === 30
                            ? 7
                            : 22;

                      return (
                        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
                          <div className="flex flex-col gap-3 border-b border-gray-200 p-4 sm:gap-4 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
                            <h2 className="text-base font-semibold text-gray-900 sm:text-lg">
                              {activeOption.heading}
                            </h2>
                            <div className="-mx-1 flex gap-1 overflow-x-auto pb-0.5 sm:mx-0 sm:flex-wrap sm:pb-0">
                              {metricOptions.map((opt) => {
                                const isActive =
                                  analyticsChartMetric === opt.key;
                                return (
                                  <button
                                    key={opt.key}
                                    type="button"
                                    onClick={() => {
                                      setAnalyticsChartMetric(opt.key);
                                      setHoveredAnalyticsBarIdx(null);
                                    }}
                                    className={
                                      isActive
                                        ? 'shrink-0 whitespace-nowrap rounded-md bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 transition-colors duration-150 hover:text-gray-900 sm:text-sm'
                                        : 'shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium text-gray-500 transition-colors duration-150 hover:text-gray-900 sm:text-sm'
                                    }
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="relative p-4 pt-3 sm:p-6 sm:pt-4">
                            <div
                              className="relative flex h-[260px] flex-col pt-6 sm:h-[320px]"
                              onMouseLeave={() =>
                                setHoveredAnalyticsBarIdx(null)
                              }
                            >
                              <div className="flex min-h-0 flex-1 gap-2 sm:gap-3">
                                {/* Y-Axis */}
                                <div className="flex w-7 shrink-0 flex-col justify-between pb-6 text-right text-[11px] text-[#667085] tabular-nums sm:text-xs">
                                  <span>{analyticsData.maxMetricValue}</span>
                                  <span>0</span>
                                </div>

                                {/* Plot Area */}
                                <div className="relative flex min-w-0 flex-1 flex-col">
                                  <div className="relative flex flex-1 items-end border-t border-b border-[#f2f4f7]">
                                    <div
                                      className="grid h-full w-full items-end gap-[2px] px-0.5 sm:gap-1 sm:px-1"
                                      style={{
                                        gridTemplateColumns: `repeat(${analyticsData.days.length}, minmax(0, 1fr))`,
                                      }}
                                    >
                                      {analyticsData.days.map((day, idx) => {
                                        const val = day[analyticsChartMetric];
                                        const pct = Math.max(
                                          0,
                                          Math.min(
                                            100,
                                            (val /
                                              analyticsData.maxMetricValue) *
                                              100
                                          )
                                        );
                                        const isHovered =
                                          hoveredAnalyticsBarIdx === idx;
                                        const tooltipPosClass =
                                          idx < 3
                                            ? 'left-0'
                                            : idx >
                                                analyticsData.days.length - 4
                                              ? 'right-0'
                                              : 'left-1/2 -translate-x-1/2';
                                        return (
                                          <button
                                            key={day.dayStart}
                                            type="button"
                                            onMouseEnter={() =>
                                              setHoveredAnalyticsBarIdx(idx)
                                            }
                                            onClick={() =>
                                              setHoveredAnalyticsBarIdx(
                                                (prev) =>
                                                  prev === idx ? null : idx
                                              )
                                            }
                                            aria-label={`${day.fullDate}: ${val} ${activeOption.label}`}
                                            className="group relative flex h-full w-full cursor-pointer items-end justify-center focus:outline-none"
                                          >
                                            {isHovered && (
                                              <div
                                                className={`pointer-events-none absolute bottom-full z-20 mb-2 whitespace-nowrap rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-left text-xs shadow-md ${tooltipPosClass}`}
                                              >
                                                <p className="font-semibold text-gray-900">
                                                  {day.fullDate}
                                                </p>
                                                <p className="mt-0.5 flex items-center gap-1.5 text-gray-600">
                                                  <span className="inline-block h-2 w-2 rounded-full bg-[#155dee]" />
                                                  {activeOption.label}:{' '}
                                                  <span className="font-semibold text-gray-900 tabular-nums">
                                                    {val}
                                                  </span>
                                                </p>
                                              </div>
                                            )}
                                            {isHovered && (
                                              <div className="pointer-events-none absolute inset-y-0 w-3/4 bg-slate-200/35" />
                                            )}
                                            <div
                                              className={`relative z-10 w-3/4 max-w-[14px] rounded-t-[3px] transition-all duration-200 ${
                                                val > 0
                                                  ? isHovered
                                                    ? 'bg-[#155dee]'
                                                    : 'bg-[#155dee]/85'
                                                  : 'bg-transparent'
                                              }`}
                                              style={{
                                                height:
                                                  val > 0 ? `${pct}%` : '0%',
                                              }}
                                            />
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  {/* X-Axis */}
                                  <div
                                    className="grid h-6 items-center gap-[2px] px-0.5 pt-1.5 text-center text-[10px] text-[#667085] sm:gap-1 sm:px-1 sm:text-xs"
                                    style={{
                                      gridTemplateColumns: `repeat(${analyticsData.days.length}, minmax(0, 1fr))`,
                                    }}
                                  >
                                    {analyticsData.days.map((day, idx) => (
                                      <span
                                        key={day.dayStart}
                                        className="overflow-visible whitespace-nowrap"
                                        title={day.label}
                                      >
                                        {idx % mobileLabelStep === 0 ? (
                                          <span className="sm:hidden">
                                            {day.label}
                                          </span>
                                        ) : null}
                                        {idx % desktopLabelStep === 0 ? (
                                          <span className="hidden sm:inline">
                                            {day.label}
                                          </span>
                                        ) : null}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Middle 2-Column Grid */}
                    <div className="grid grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-2">
                      {/* Top Topics */}
                      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
                        <div className="border-b border-gray-200 p-4 sm:p-6">
                          <h2 className="text-base font-semibold text-gray-900 sm:text-lg">
                            Top topics
                          </h2>
                          <p className="mt-1 text-sm text-gray-500">
                            What visitors asked about in this period.
                          </p>
                        </div>

                        {analyticsData.topicCounts.length === 0 ? (
                          <p className="p-4 text-sm font-medium text-gray-400 sm:p-6">
                            No conversations in this period yet. Topics appear
                            automatically as visitors chat with your agent.
                          </p>
                        ) : (
                          <div className="divide-y divide-gray-100 p-4 sm:p-6">
                            {analyticsData.topicCounts.map((item) => (
                              <div
                                key={item.topic}
                                className="flex items-center justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0"
                              >
                                <span className="font-medium text-gray-900">
                                  {item.topic}
                                </span>
                                <span className="shrink-0 text-gray-500 tabular-nums">
                                  {item.count}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="border-t border-gray-200 p-4 sm:p-6">
                          <div className="space-y-4">
                            <div>
                              <h3 className="text-sm font-semibold text-gray-900">
                                Topic list
                              </h3>
                              <p className="mt-1 max-w-2xl text-sm text-gray-500">
                                Name the categories that matter to your
                                business. New conversations are filed against
                                this list as they are classified.
                              </p>
                            </div>

                            {analyticsTopics.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {analyticsTopics.map((topic) => (
                                  <span
                                    key={topic}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700"
                                  >
                                    {topic}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setAnalyticsTopics((prev) =>
                                          prev.filter((t) => t !== topic)
                                        );
                                        setAnalyticsTopicsDirty(true);
                                      }}
                                      aria-label={`Remove ${topic}`}
                                      className="text-gray-400 hover:text-gray-700"
                                    >
                                      <X
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                    </button>
                                  </span>
                                ))}
                              </div>
                            )}

                            <div className="flex items-center gap-2.5 sm:gap-3">
                              <input
                                type="text"
                                placeholder="Add a topic, e.g. billing"
                                value={analyticsTopicInput}
                                onChange={(e) =>
                                  setAnalyticsTopicInput(e.target.value)
                                }
                                onKeyDown={(e) => {
                                  if (e.key !== 'Enter') return;
                                  e.preventDefault();
                                  const trimmed = analyticsTopicInput.trim();
                                  if (
                                    !trimmed ||
                                    analyticsTopics.some(
                                      (t) =>
                                        t.toLowerCase() ===
                                        trimmed.toLowerCase()
                                    )
                                  ) {
                                    return;
                                  }
                                  setAnalyticsTopics((prev) => [
                                    ...prev,
                                    trimmed,
                                  ]);
                                  setAnalyticsTopicInput('');
                                  setAnalyticsTopicsDirty(true);
                                }}
                                className="min-w-0 flex-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm shadow-xs focus:border-blue-600 focus:outline-none sm:w-56 sm:flex-none"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const trimmed = analyticsTopicInput.trim();
                                  if (
                                    !trimmed ||
                                    analyticsTopics.some(
                                      (t) =>
                                        t.toLowerCase() ===
                                        trimmed.toLowerCase()
                                    )
                                  ) {
                                    return;
                                  }
                                  setAnalyticsTopics((prev) => [
                                    ...prev,
                                    trimmed,
                                  ]);
                                  setAnalyticsTopicInput('');
                                  setAnalyticsTopicsDirty(true);
                                }}
                                className="shrink-0 rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-700"
                              >
                                Add
                              </button>
                            </div>

                            <fieldset className="space-y-2">
                              <legend className="sr-only">Topic mode</legend>
                              <label
                                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${
                                  analyticsTopicMode === 'auto'
                                    ? 'border-blue-600 bg-blue-50/50'
                                    : 'border-gray-200'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name="topic-mode"
                                  checked={analyticsTopicMode === 'auto'}
                                  onChange={() => {
                                    setAnalyticsTopicMode('auto');
                                    setAnalyticsTopicsDirty(true);
                                  }}
                                  className="size-4 text-blue-600 mt-0.5 border-gray-300 focus:ring-blue-600"
                                />
                                <span>
                                  <span className="block text-sm font-medium text-gray-900">
                                    Discover new topics automatically
                                  </span>
                                  <span className="block text-sm text-gray-500 mt-0.5">
                                    The AI prefers your labels whenever one fits
                                    a conversation, and can add topics it
                                    discovers on its own.
                                  </span>
                                </span>
                              </label>
                              <label
                                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${
                                  analyticsTopicMode === 'list'
                                    ? 'border-blue-600 bg-blue-50/50'
                                    : 'border-gray-200'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name="topic-mode"
                                  checked={analyticsTopicMode === 'list'}
                                  onChange={() => {
                                    setAnalyticsTopicMode('list');
                                    setAnalyticsTopicsDirty(true);
                                  }}
                                  className="size-4 text-blue-600 mt-0.5 border-gray-300 focus:ring-blue-600"
                                />
                                <span>
                                  <span className="block text-sm font-medium text-gray-900">
                                    Only use my topic list
                                  </span>
                                  <span className="block text-sm text-gray-500 mt-0.5">
                                    Every conversation is filed under one of
                                    your labels, or &quot;other&quot;. Trends
                                    stay stable; nothing new appears.
                                  </span>
                                </span>
                              </label>
                            </fieldset>

                            <div className="border-t border-gray-100 pt-4">
                              <div className="flex flex-wrap items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const now = Date.now();
                                    setAnalyticsNowDayStart(startOfLocalDay(now));
                                    setAnalyticsAnalyzedAt(now);
                                    setAnalyticsTopicsDirty(false);
                                    pushToast({
                                      title:
                                        analyticsData.totalConversations > 0
                                          ? 'Conversations re-analyzed'
                                          : 'No conversations in this period to classify',
                                      variant:
                                        analyticsData.totalConversations > 0
                                          ? 'success'
                                          : 'default',
                                    });
                                  }}
                                  className="bg-white text-sm font-semibold text-gray-600 shadow-xs rounded-lg border border-gray-200 px-3 py-1.5 hover:text-gray-900"
                                >
                                  Re-analyze conversations
                                </button>
                                <p className="text-sm text-gray-500">
                                  {analyticsTopicsDirty
                                    ? 'Topic settings saved — click Re-analyze to refresh timestamp.'
                                    : analyticsAnalyzedAt
                                      ? `Last analyzed ${new Date(analyticsAnalyzedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}.`
                                      : 'Conversations are classified automatically from live chat history.'}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Right Stack: Conversation Outcomes + Engagement Funnel */}
                      <div className="flex flex-col gap-4 sm:gap-6">
                        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
                          <div className="border-b border-gray-200 p-4 sm:p-6">
                            <h2 className="text-base font-semibold text-gray-900 sm:text-lg">
                              Conversation outcomes
                            </h2>
                            <p className="mt-1 text-sm text-gray-500">
                              Share of classified conversations in this period.
                            </p>
                          </div>
                          <dl className="grid grid-cols-3 gap-3 p-4 sm:gap-4 sm:p-6">
                            <div>
                              <dt className="text-xs font-semibold text-gray-700 sm:text-sm">
                                Resolved by AI
                              </dt>
                              <dd className="mt-1.5 text-2xl font-bold text-gray-900 tabular-nums sm:mt-2 sm:text-3xl">
                                {analyticsData.resolvedPct !== null
                                  ? `${analyticsData.resolvedPct}%`
                                  : '—'}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-xs font-semibold text-gray-700 sm:text-sm">
                                Handed off
                              </dt>
                              <dd className="mt-1.5 text-2xl font-bold text-gray-900 tabular-nums sm:mt-2 sm:text-3xl">
                                {analyticsData.handedOffPct !== null
                                  ? `${analyticsData.handedOffPct}%`
                                  : '—'}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-xs font-semibold text-gray-700 sm:text-sm">
                                Negative sentiment
                              </dt>
                              <dd className="mt-1.5 text-2xl font-bold text-gray-900 tabular-nums sm:mt-2 sm:text-3xl">
                                {analyticsData.negativePct !== null
                                  ? `${analyticsData.negativePct}%`
                                  : '—'}
                              </dd>
                            </div>
                          </dl>
                          <p className="border-t border-gray-100 px-4 py-3 text-xs text-gray-400 sm:px-6">
                            Based on {analyticsData.classifiedCount} conversations in this period.
                          </p>
                        </div>

                        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
                          <div className="border-b border-gray-200 p-4 sm:p-6">
                            <h2 className="text-base font-semibold text-gray-900 sm:text-lg">
                              Engagement funnel
                            </h2>
                            <p className="mt-1 text-sm text-gray-500">
                              From active widget sessions to conversations and
                              captured leads.
                            </p>
                          </div>
                          <ol className="space-y-4 p-4 sm:p-6">
                            <li>
                              <div className="flex items-baseline justify-between gap-4">
                                <p className="text-sm font-semibold text-gray-700">
                                  Widget opens
                                </p>
                                <p className="text-sm tabular-nums text-gray-500">
                                  {analyticsData.totalWidgetOpens}
                                </p>
                              </div>
                              <div className="h-3 bg-gray-100 mt-1.5 rounded-full">
                                <div
                                  className="h-3 bg-blue-600 transition-all rounded-full"
                                  style={{
                                    width: `${
                                      analyticsData.totalWidgetOpens > 0
                                        ? 100
                                        : 0
                                    }%`,
                                  }}
                                />
                              </div>
                            </li>
                            <li>
                              <div className="flex items-baseline justify-between gap-4">
                                <p className="text-sm font-semibold text-gray-700">
                                  Conversations
                                </p>
                                <p className="text-sm tabular-nums text-gray-500">
                                  {analyticsData.totalConversations}
                                  <span className="text-gray-400">
                                    {' '}
                                    · {analyticsData.convVsPrevPct}% of previous
                                  </span>
                                </p>
                              </div>
                              <div className="h-3 bg-gray-100 mt-1.5 rounded-full">
                                <div
                                  className="h-3 bg-blue-600 transition-all rounded-full"
                                  style={{
                                    width: `${
                                      analyticsData.totalWidgetOpens > 0
                                        ? Math.min(
                                            100,
                                            Math.round(
                                              (analyticsData.totalConversations /
                                                analyticsData.totalWidgetOpens) *
                                                100
                                            )
                                          )
                                        : 0
                                    }%`,
                                  }}
                                />
                              </div>
                            </li>
                            <li>
                              <div className="flex items-baseline justify-between gap-4">
                                <p className="text-sm font-semibold text-gray-700">
                                  Leads
                                </p>
                                <p className="text-sm tabular-nums text-gray-500">
                                  {analyticsData.totalLeads}
                                  <span className="text-gray-400">
                                    {' '}
                                    · {analyticsData.leadsVsPrevPct}% of
                                    previous
                                  </span>
                                </p>
                              </div>
                              <div className="h-3 bg-gray-100 mt-1.5 rounded-full">
                                <div
                                  className="h-3 bg-blue-600 transition-all rounded-full"
                                  style={{
                                    width: `${
                                      analyticsData.totalConversations > 0
                                        ? Math.min(
                                            100,
                                            Math.round(
                                              (analyticsData.totalLeads /
                                                analyticsData.totalConversations) *
                                                100
                                            )
                                          )
                                        : 0
                                    }%`,
                                  }}
                                />
                              </div>
                            </li>
                          </ol>
                          <p className="border-t border-gray-100 px-4 py-3 text-xs text-gray-400 sm:px-6">
                            Active sessions count unique widget sessions with
                            activity; conversations require at least one
                            message.
                          </p>
                        </div>
                      </div>

                      {/* Frequently Asked Questions */}
                      <div className="xl:col-span-2">
                        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
                          <div className="border-b border-gray-200 p-4 sm:p-6">
                            <h2 className="text-base font-semibold text-gray-900 sm:text-lg">
                              Frequently asked questions
                            </h2>
                            <p className="mt-1 text-sm text-gray-500">
                              The exact questions visitors keep asking, grouped
                              by meaning and ranked by how often they came up in
                              this period.
                            </p>
                          </div>
                          {analyticsData.faqGroups.length === 0 ? (
                            <p className="p-4 text-sm font-medium text-gray-400 sm:p-6">
                              No question groups in this period yet. They appear
                              automatically as visitors send messages.
                            </p>
                          ) : (
                            <ul className="divide-y divide-gray-100 p-4 sm:p-6">
                              {analyticsData.faqGroups.map((faq) => (
                                <li
                                  key={faq.question}
                                  className="flex items-start justify-between gap-4 py-3 text-sm first:pt-0 last:pb-0"
                                >
                                  <span className="min-w-0 break-words text-gray-900">
                                    {faq.question}
                                  </span>
                                  <span className="shrink-0 font-medium text-gray-500 tabular-nums">
                                    {faq.count}x
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Unanswered Questions */}
                    <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
                      <div className="border-b border-gray-200 p-4 sm:p-6">
                        <h2 className="text-base font-semibold text-gray-900 sm:text-lg">
                          Unanswered questions
                        </h2>
                        <p className="mt-1 text-sm text-gray-500">
                          Questions your chatbot could not answer from its
                          knowledge base. Add answers to close the gaps.
                        </p>
                      </div>
                      {analyticsData.unansweredQuestions.length === 0 ? (
                        <p className="p-4 text-sm font-medium text-gray-400 sm:p-6">
                          No unanswered questions here. Your knowledge base is
                          keeping up.
                        </p>
                      ) : (
                        <ul className="divide-y divide-gray-100 p-4 sm:p-6">
                          {analyticsData.unansweredQuestions.map((item) => (
                            <li
                              key={item.id}
                              className="flex items-start justify-between gap-4 py-3 text-sm first:pt-0 last:pb-0"
                            >
                              <span className="min-w-0 break-words text-gray-900">
                                {item.question}
                              </span>
                              <span className="shrink-0 text-xs text-gray-400">
                                {item.timestamp}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}

                {(activeTab === 'leads' || activeTab === 'human-support') && (
                  <div className="space-y-8">
                    {activeTab === 'human-support' ? (
                      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                        <div>
                          <div className="inline-flex items-center gap-3">
                            <h1 className="text-3xl font-bold text-gray-900">
                              Human Support
                            </h1>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                          <div>
                            <div className="inline-flex items-center gap-3">
                              <h1 className="text-3xl font-bold text-gray-900">Leads</h1>
                            </div>
                          </div>
                        </div>

                        <div className="border-b border-gray-200">
                          <nav
                            className="flex w-full overflow-x-auto -mb-px space-x-6"
                            aria-label="Tabs"
                          >
                            <button
                              type="button"
                              onClick={() => setLeadsSubTab('overview')}
                              aria-current={leadsSubTab === 'overview' ? 'page' : undefined}
                              className={`whitespace-nowrap text-sm font-medium border-b-2 px-1 py-4 ${
                                leadsSubTab === 'overview'
                                  ? 'text-blue-600 border-blue-600'
                                  : 'text-gray-500 border-transparent hover:text-gray-700 hover:border-gray-300'
                              }`}
                            >
                              Overview
                            </button>
                            <button
                              type="button"
                              onClick={() => setLeadsSubTab('settings')}
                              aria-current={leadsSubTab === 'settings' ? 'page' : undefined}
                              className={`whitespace-nowrap text-sm font-medium border-b-2 px-1 py-4 ${
                                leadsSubTab === 'settings'
                                  ? 'text-blue-600 border-blue-600'
                                  : 'text-gray-500 border-transparent hover:text-gray-700 hover:border-gray-300'
                              }`}
                            >
                              Settings
                            </button>
                            <button
                              type="button"
                              onClick={() => setLeadsSubTab('human-support')}
                              aria-current={
                                leadsSubTab === 'human-support' ? 'page' : undefined
                              }
                              className={`whitespace-nowrap text-sm font-medium border-b-2 px-1 py-4 ${
                                leadsSubTab === 'human-support'
                                  ? 'text-blue-600 border-blue-600'
                                  : 'text-gray-500 border-transparent hover:text-gray-700 hover:border-gray-300'
                              }`}
                            >
                              Human Support
                            </button>
                          </nav>
                        </div>
                      </>
                    )}

                    <div className={activeTab === 'human-support' ? '' : 'mt-6'}>
                      {activeTab === 'leads' && leadsSubTab === 'overview' && (
                        <div className="space-y-6">
                          {/* Header row with count, search, export */}
                          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div className="flex items-center gap-3">
                              <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">
                                Leads ({filteredLeads.length})
                              </h2>
                            </div>
                            <div className="flex flex-wrap items-center justify-end gap-3">
                              <label htmlFor="leads-search" className="sr-only">
                                Search leads
                              </label>
                              <div className="relative flex-1 sm:flex-initial">
                                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                                  <Search
                                    aria-hidden="true"
                                    className="h-4 w-4 text-gray-400"
                                  />
                                </div>
                                <input
                                  id="leads-search"
                                  type="search"
                                  placeholder="Search leads..."
                                  value={leadsSearch}
                                  onChange={(e) => setLeadsSearch(e.target.value)}
                                  className="block w-full appearance-none rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm text-gray-900 caret-blue-600 placeholder:text-gray-500 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600 sm:w-64"
                                  aria-label="Search leads"
                                />
                              </div>
                              <button
                                type="button"
                                onClick={handleExportLeadsCsv}
                                disabled={filteredLeads.length === 0}
                                className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 shadow-xs transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <Download className="h-4 w-4 text-gray-500" />
                                <span>Export CSV</span>
                              </button>
                            </div>
                          </div>

                          {/* Filter controls & Clear Filters */}
                          {agentLeads.length > 0 && (
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="flex flex-wrap items-center gap-2.5">
                                <div className="relative">
                                  <button
                                    type="button"
                                    aria-haspopup="menu"
                                    aria-expanded={leadFilterMenuOpen}
                                    onClick={() =>
                                      setLeadFilterMenuOpen((prev) => !prev)
                                    }
                                    className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-xs transition-colors hover:bg-gray-50"
                                  >
                                    <Filter className="h-3.5 w-3.5 text-gray-500" />
                                    <span>
                                      {leadFilterLabelMap[leadFilter]} (
                                      {leadFilterCounts[leadFilter]})
                                    </span>
                                    <ChevronDown className="h-4 w-4 text-gray-400" />
                                  </button>

                                  {leadFilterMenuOpen && (
                                    <>
                                      <div
                                        className="fixed inset-0 z-20"
                                        onClick={() => setLeadFilterMenuOpen(false)}
                                        aria-hidden="true"
                                      />
                                      <div
                                        role="menu"
                                        className="absolute left-0 z-30 mt-1.5 w-48 rounded-xl border border-gray-200 bg-white p-1 shadow-lg"
                                      >
                                        {(
                                          [
                                            'all',
                                            'open',
                                            'archived',
                                            'starred',
                                            'not_starred',
                                          ] as const
                                        ).map((mode) => (
                                          <button
                                            key={mode}
                                            type="button"
                                            role="menuitem"
                                            onClick={() => {
                                              setLeadFilter(mode);
                                              setSelectedLeadIds([]);
                                              setLeadFilterMenuOpen(false);
                                            }}
                                            className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                                              leadFilter === mode
                                                ? 'bg-blue-50 font-semibold text-blue-700'
                                                : 'text-gray-700 hover:bg-gray-50'
                                            }`}
                                          >
                                            <span>{leadFilterLabelMap[mode]}</span>
                                            <span className="text-xs text-gray-400">
                                              {leadFilterCounts[mode]}
                                            </span>
                                          </button>
                                        ))}
                                      </div>
                                    </>
                                  )}
                                </div>

                                {(leadFilter !== 'all' || leadsSearch.trim() !== '') && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setLeadFilter('all');
                                      setLeadsSearch('');
                                      setSelectedLeadIds([]);
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                    <span>Clear Filters</span>
                                  </button>
                                )}
                              </div>

                              {selectedLeadIds.length > 0 && (
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-xs font-medium text-gray-500">
                                    {selectedLeadIds.length} selected
                                  </span>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const ids = [...selectedLeadIds];
                                      const shouldArchive = leadFilter !== 'archived';
                                      await Promise.all(
                                        ids.map((id) =>
                                          updateLead(id, { archived: shouldArchive }).catch(
                                            () => {}
                                          )
                                        )
                                      );
                                      setSelectedLeadIds([]);
                                      pushToast({
                                        title: shouldArchive
                                          ? `${ids.length} lead${ids.length === 1 ? '' : 's'} archived`
                                          : `${ids.length} lead${ids.length === 1 ? '' : 's'} reopened`,
                                        variant: 'success',
                                      });
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                                  >
                                    <Archive className="h-3.5 w-3.5" />
                                    <span>
                                      {leadFilter === 'archived'
                                        ? 'Unarchive'
                                        : 'Archive'}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const ids = [...selectedLeadIds];
                                      await Promise.all(
                                        ids.map((id) => deleteLead(id).catch(() => {}))
                                      );
                                      setSelectedLeadIds([]);
                                      pushToast({
                                        title: `Deleted ${ids.length} lead${ids.length === 1 ? '' : 's'}`,
                                        variant: 'success',
                                      });
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    <span>Delete</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          )}

                          {filteredLeads.length === 0 ? (
                            <div className="flex items-center justify-center py-16 lg:p-24">
                              <div className="w-full max-w-xs text-center">
                                <Image
                                  className="mx-auto h-auto w-64"
                                  src="https://b-cdn.sitegpt.ai/images/illustration-no-contacts.svg"
                                  alt=""
                                  width={256}
                                  height={256}
                                  referrerPolicy="no-referrer"
                                />
                                <p className="mt-4 text-lg font-semibold text-gray-900">
                                  {agentLeads.length === 0
                                    ? 'There are no leads yet!'
                                    : 'No matching leads found'}
                                </p>
                                <p className="mt-1 text-sm font-normal text-gray-600">
                                  {agentLeads.length === 0
                                    ? 'Your registered users list will be displayed here.'
                                    : 'Try adjusting your search or filter settings.'}
                                </p>
                                {agentLeads.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setLeadFilter('all');
                                      setLeadsSearch('');
                                    }}
                                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                  >
                                    Show all leads ({agentLeads.length})
                                  </button>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="overflow-visible rounded-xl border border-gray-200 bg-white shadow-xs">
                              <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                  <tr>
                                    <th
                                      scope="col"
                                      className="w-12 py-3.5 pl-4 pr-2 sm:pl-6"
                                    >
                                      <input
                                        type="checkbox"
                                        aria-label="Select all leads"
                                        checked={
                                          filteredLeads.length > 0 &&
                                          filteredLeads.every((l) =>
                                            selectedLeadIds.includes(l.id)
                                          )
                                        }
                                        onChange={(e) => {
                                          if (e.target.checked) {
                                            setSelectedLeadIds(
                                              filteredLeads.map((l) => l.id)
                                            );
                                          } else {
                                            setSelectedLeadIds([]);
                                          }
                                        }}
                                        className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-600"
                                      />
                                    </th>
                                    <th
                                      scope="col"
                                      className="py-3.5 pl-2 pr-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500"
                                    >
                                      Name
                                    </th>
                                    <th
                                      scope="col"
                                      className="px-3 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500"
                                    >
                                      Captured At
                                    </th>
                                    <th
                                      scope="col"
                                      className="relative py-3.5 pl-3 pr-4 sm:pr-6"
                                    >
                                      <span className="sr-only">Actions</span>
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 bg-white">
                                  {filteredLeads.map((lead) => {
                                    const isSelected = selectedLeadIds.includes(
                                      lead.id
                                    );
                                    const menuOpen = leadRowMenuId === lead.id;
                                    return (
                                      <tr
                                        key={lead.id}
                                        className={`transition-colors hover:bg-gray-50/75 ${
                                          isSelected ? 'bg-blue-50/35' : ''
                                        }`}
                                      >
                                        <td className="w-12 py-4 pl-4 pr-2 sm:pl-6">
                                          <input
                                            type="checkbox"
                                            aria-label={`Select ${lead.visitorName}`}
                                            checked={isSelected}
                                            onChange={(e) => {
                                              if (e.target.checked) {
                                                setSelectedLeadIds((prev) =>
                                                  Array.from(
                                                    new Set([...prev, lead.id])
                                                  )
                                                );
                                              } else {
                                                setSelectedLeadIds((prev) =>
                                                  prev.filter(
                                                    (id) => id !== lead.id
                                                  )
                                                );
                                              }
                                            }}
                                            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-600"
                                          />
                                        </td>

                                        <td className="py-4 pl-2 pr-3">
                                          <button
                                            type="button"
                                            onClick={() => setViewingLead(lead)}
                                            className="flex items-center gap-3.5 text-left focus:outline-none"
                                          >
                                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-50 text-lg font-bold text-blue-600">
                                              {getLeadAvatarInitials(
                                                lead.visitorName
                                              )}
                                            </div>
                                            <div className="min-w-0">
                                              <p className="truncate text-base font-medium text-gray-900">
                                                {lead.visitorName}
                                              </p>
                                              <p className="mt-px truncate text-sm text-gray-600">
                                                {lead.visitorEmail}
                                              </p>
                                            </div>
                                          </button>
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-600">
                                          <time
                                            dateTime={
                                              lead.createdAtMs
                                                ? new Date(
                                                    lead.createdAtMs
                                                  ).toISOString()
                                                : undefined
                                            }
                                            title={formatLeadFullTimestamp(
                                              lead.createdAtMs,
                                              lead.createdAt
                                            )}
                                          >
                                            {formatLeadRelativeTime(
                                              lead.createdAtMs,
                                              lead.createdAt
                                            )}
                                          </time>
                                        </td>

                                        <td className="whitespace-nowrap py-4 pl-3 pr-4 text-right sm:pr-6">
                                          <div className="inline-flex items-center justify-end gap-1">
                                            <button
                                              type="button"
                                              title="View Details"
                                              aria-label="View Details"
                                              onClick={() => setViewingLead(lead)}
                                              className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
                                            >
                                              <Eye className="h-4 w-4" />
                                            </button>

                                            <button
                                              type="button"
                                              title={
                                                lead.starred
                                                  ? 'Unmark Important'
                                                  : 'Mark as Important'
                                              }
                                              aria-label="Mark as Important"
                                              onClick={() =>
                                                void handleToggleLeadStar(lead)
                                              }
                                              className={`rounded-lg p-2 transition-colors hover:bg-gray-100 ${
                                                lead.starred
                                                  ? 'text-amber-500 hover:text-amber-600'
                                                  : 'text-gray-400 hover:text-gray-700'
                                              }`}
                                            >
                                              <Star
                                                className={`h-4 w-4 ${
                                                  lead.starred ? 'fill-amber-400' : ''
                                                }`}
                                              />
                                            </button>

                                            <button
                                              type="button"
                                              title={
                                                lead.archived
                                                  ? 'Unarchive'
                                                  : 'Mark as Archived'
                                              }
                                              aria-label="Mark as Archived"
                                              onClick={() =>
                                                void handleToggleLeadArchive(lead)
                                              }
                                              className={`rounded-lg p-2 transition-colors hover:bg-gray-100 ${
                                                lead.archived
                                                  ? 'text-blue-600 hover:text-blue-700'
                                                  : 'text-gray-400 hover:text-gray-700'
                                              }`}
                                            >
                                              <Archive className="h-4 w-4" />
                                            </button>

                                            <button
                                              type="button"
                                              title="Delete"
                                              aria-label="Delete"
                                              onClick={() =>
                                                setDeletingLeadTarget(lead)
                                              }
                                              className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                                            >
                                              <Trash2 className="h-4 w-4" />
                                            </button>

                                            <div className="relative">
                                              <button
                                                type="button"
                                                title="More Options"
                                                aria-label="More Options"
                                                aria-haspopup="menu"
                                                aria-expanded={menuOpen}
                                                onClick={() =>
                                                  setLeadRowMenuId((prev) =>
                                                    prev === lead.id ? null : lead.id
                                                  )
                                                }
                                                className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
                                              >
                                                <MoreHorizontal className="h-4 w-4" />
                                              </button>

                                              {menuOpen && (
                                                <>
                                                  <div
                                                    className="fixed inset-0 z-20"
                                                    onClick={() =>
                                                      setLeadRowMenuId(null)
                                                    }
                                                    aria-hidden="true"
                                                  />
                                                  <div
                                                    role="menu"
                                                    className="absolute right-0 z-30 mt-1 w-48 rounded-xl border border-gray-200 bg-white p-1 text-left shadow-lg"
                                                  >
                                                    <button
                                                      type="button"
                                                      role="menuitem"
                                                      onClick={() =>
                                                        handleShowLeadConversations(
                                                          lead
                                                        )
                                                      }
                                                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 hover:text-gray-900"
                                                    >
                                                      <MessageSquare className="h-4 w-4 text-gray-500" />
                                                      <span>
                                                        Show Conversations
                                                      </span>
                                                    </button>
                                                    <button
                                                      type="button"
                                                      role="menuitem"
                                                      onClick={() => {
                                                        setLeadRowMenuId(null);
                                                        setViewingLead(lead);
                                                      }}
                                                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 hover:text-gray-900"
                                                    >
                                                      <Eye className="h-4 w-4 text-gray-500" />
                                                      <span>View Details</span>
                                                    </button>
                                                  </div>
                                                </>
                                              )}
                                            </div>
                                          </div>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      )}

                      {activeTab === 'leads' && leadsSubTab === 'settings' && (
                        <form id="settings-form" onSubmit={handleSaveLeadsSettings}>
                          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 mb-6 rounded-lg border border-blue-200 p-4">
                            <div className="flex items-start space-x-3">
                              <div className="shrink-0">
                                <div className="flex h-8 w-8 items-center justify-center bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg">
                                  <svg
                                    className="h-4 w-4 text-white"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                                    />
                                  </svg>
                                </div>
                              </div>
                              <div className="flex-1">
                                <h1 className="text-lg font-semibold text-gray-900 mb-1">
                                  Lead Collection Settings
                                </h1>
                                <p className="text-sm text-gray-600">
                                  Configure how your chatbot collects visitor information and generates leads for your business.
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* Lead Collection Options */}
                          <div className="bg-white shadow-sm transition-shadow duration-200 mb-6 rounded-xl border border-gray-200 p-6 hover:shadow-md">
                            <div className="mb-6">
                              <h2 className="flex items-center gap-3 text-lg font-semibold text-gray-900">
                                <span className="text-2xl">🔧</span>Lead Collection Options
                              </h2>
                              <p className="text-sm text-gray-600 mt-2">
                                Toggle to enable or disable lead collection functionality
                              </p>
                            </div>
                            <div className="space-y-6">
                              <div className="flex items-start justify-between gap-6">
                                <label
                                  htmlFor="enableLeadCollection"
                                  className="min-w-0 flex-1 cursor-pointer"
                                >
                                  <p className="text-base font-medium text-gray-900">
                                    Enable Lead Collection
                                  </p>
                                  <p className="text-sm font-normal text-gray-600 mt-1">
                                    Allow the AI to collect visitor contact information when appropriate
                                  </p>
                                </label>
                                <div className="relative">
                                  <input
                                    id="enableLeadCollection"
                                    type="checkbox"
                                    name="enableLeadCollection"
                                    checked={effectiveLeadSettings.enabled}
                                    onChange={(e) =>
                                      setLeadSettingsDraft({
                                        ...effectiveLeadSettings,
                                        enabled: e.target.checked,
                                      })
                                    }
                                    className="peer sr-only opacity-0 disabled:cursor-not-allowed disabled:opacity-50"
                                    aria-label="Enable Lead Collection"
                                  />
                                  <label
                                    htmlFor="enableLeadCollection"
                                    className="relative flex h-5 w-9 cursor-pointer items-center bg-gray-400 outline-gray-400 transition-colors rounded-full px-0.5 before:h-4 before:w-4 before:bg-white before:shadow before:transition-transform before:duration-300 before:rounded-full peer-checked:bg-green-500 peer-checked:before:translate-x-full peer-focus-visible:outline peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gray-400 peer-checked:peer-focus-visible:outline-green-500"
                                  >
                                    <span className="sr-only">
                                      Enable Lead Collection
                                    </span>
                                  </label>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Contact Fields */}
                          <div
                            className={`bg-white shadow-sm transition-all duration-200 mb-6 rounded-xl border border-gray-200 p-6 ${
                              effectiveLeadSettings.enabled
                                ? 'hover:shadow-md'
                                : 'pointer-events-none opacity-50'
                            }`}
                          >
                            <div className="mb-6">
                              <h2 className="flex items-center gap-3 text-lg font-semibold text-gray-900">
                                <span className="text-2xl">📋</span>Contact Fields
                              </h2>
                              <p className="text-sm text-gray-600 mt-2">
                                Choose what the lead form asks visitors for.
                              </p>
                            </div>
                            <div className="divide-gray-100 divide-y">
                              {(
                                [
                                  {
                                    key: 'nameField',
                                    name: 'leadField-name',
                                    labelId: 'leadField-name-label',
                                    title: 'Name',
                                    desc: 'So replies can greet the visitor by name.',
                                  },
                                  {
                                    key: 'emailField',
                                    name: 'leadField-email',
                                    labelId: 'leadField-email-label',
                                    title: 'Email',
                                    desc: 'To reply by email.',
                                  },
                                  {
                                    key: 'phoneField',
                                    name: 'leadField-phone',
                                    labelId: 'leadField-phone-label',
                                    title: 'Phone number',
                                    desc: 'With the country code, to call or message the visitor.',
                                  },
                                ] as const
                              ).map((field) => (
                                <div
                                  key={field.key}
                                  className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                                >
                                  <div className="text-sm">
                                    <p
                                      id={field.labelId}
                                      className="font-medium text-gray-900"
                                    >
                                      {field.title}
                                    </p>
                                    <p className="text-gray-500">{field.desc}</p>
                                  </div>
                                  <div
                                    role="radiogroup"
                                    aria-labelledby={field.labelId}
                                    className="inline-flex shrink-0 self-start bg-gray-100 rounded-lg p-0.5 sm:self-auto"
                                  >
                                    {(['required', 'optional', 'off'] as const).map(
                                      (opt) => {
                                        const isSelected =
                                          effectiveLeadSettings[field.key] === opt;
                                        return (
                                          <label
                                            key={opt}
                                            className={`cursor-pointer select-none rounded-md px-3 py-1.5 text-sm font-medium transition-colors hover:text-gray-900 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue-600 ${
                                              isSelected
                                                ? 'bg-white text-gray-900 shadow-sm'
                                                : 'text-gray-600'
                                            }`}
                                          >
                                            <input
                                              type="radio"
                                              className="sr-only"
                                              name={field.name}
                                              disabled={!effectiveLeadSettings.enabled}
                                              value={opt}
                                              checked={isSelected}
                                              onChange={() =>
                                                setLeadSettingsDraft({
                                                  ...effectiveLeadSettings,
                                                  [field.key]: opt,
                                                })
                                              }
                                            />
                                            {opt === 'required'
                                              ? 'Required'
                                              : opt === 'optional'
                                                ? 'Optional'
                                                : 'Off'}
                                          </label>
                                        );
                                      }
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Pre-Chat User Details */}
                          <div className="bg-white shadow-sm transition-all duration-200 mb-6 rounded-xl border border-gray-200 p-6 hover:shadow-md">
                            <div className="mb-6">
                              <h2 className="flex items-center gap-3 text-lg font-semibold text-gray-900">
                                <span className="text-2xl">🪪</span>Pre-Chat User Details
                              </h2>
                              <p className="text-sm text-gray-600 mt-2">
                                Ask visitors for their details before the conversation starts. Works independently of AI lead collection.
                              </p>
                            </div>
                            <fieldset>
                              <legend className="sr-only">Collect user details</legend>
                              <div className="space-y-5">
                                {(
                                  [
                                    {
                                      id: 'preChat-MANDATORY',
                                      value: 'MANDATORY',
                                      title: 'Required',
                                      desc: 'Visitors must enter their details before they can start the conversation.',
                                    },
                                    {
                                      id: 'preChat-OPTIONAL',
                                      value: 'OPTIONAL',
                                      title: 'Optional',
                                      desc: 'The form is shown before the conversation, but visitors can skip it.',
                                    },
                                    {
                                      id: 'preChat-DO_NOT_COLLECT',
                                      value: 'DO_NOT_COLLECT',
                                      title: 'Off',
                                      desc: 'No pre-chat form. Details can still be collected by the AI or on escalation.',
                                    },
                                  ] as const
                                ).map((opt) => (
                                  <div
                                    key={opt.value}
                                    className="relative flex items-start"
                                  >
                                    <div className="flex h-6 items-center">
                                      <input
                                        type="radio"
                                        id={opt.id}
                                        name="collectUserDetailsChoice"
                                        checked={
                                          effectiveLeadSettings.preChatCollect ===
                                          opt.value
                                        }
                                        onChange={() =>
                                          setLeadSettingsDraft({
                                            ...effectiveLeadSettings,
                                            preChatCollect: opt.value,
                                          })
                                        }
                                        className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-600"
                                        aria-label={opt.title}
                                      />
                                    </div>
                                    <div className="text-sm leading-6 ml-3">
                                      <label
                                        htmlFor={opt.id}
                                        className="font-medium text-gray-900 cursor-pointer"
                                      >
                                        {opt.title}
                                      </label>
                                      <p className="text-gray-500">{opt.desc}</p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </fieldset>
                          </div>

                          {/* Industry Template */}
                          <div
                            className={`bg-white shadow-sm transition-all duration-200 mb-6 rounded-xl border border-gray-200 p-6 ${
                              effectiveLeadSettings.enabled
                                ? 'hover:shadow-md'
                                : 'pointer-events-none opacity-50'
                            }`}
                          >
                            <div className="mb-6">
                              <h2 className="flex items-center gap-3 text-lg font-semibold text-gray-900">
                                <span className="text-2xl">🏭</span>Industry Template
                              </h2>
                              <p className="text-sm text-gray-600 mt-2">
                                Choose a template optimized for your industry, or select Custom to configure manually
                              </p>
                            </div>
                            <div className="space-y-6">
                              <div>
                                <label
                                  htmlFor="industryTemplate"
                                  className="block text-sm font-medium text-gray-700"
                                >
                                  Template Selection
                                </label>
                                <select
                                  id="industryTemplate"
                                  value={effectiveLeadSettings.industryTemplate}
                                  disabled={!effectiveLeadSettings.enabled}
                                  onChange={(e) =>
                                    setLeadSettingsDraft({
                                      ...effectiveLeadSettings,
                                      industryTemplate: e.target.value,
                                    })
                                  }
                                  className="block w-full bg-white shadow-sm mt-2 rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                  aria-label="Industry Template"
                                >
                                  <option value="custom">
                                    Custom - Configure your own lead collection settings
                                  </option>
                                  <option value="dental">
                                    Dental Clinic - Optimized for dental practices and patient scheduling
                                  </option>
                                  <option value="hvac">
                                    HVAC Services - For heating, cooling, and air conditioning services
                                  </option>
                                  <option value="legal">
                                    Legal Services - For law firms and legal consultations
                                  </option>
                                  <option value="real_estate">
                                    Real Estate - For realtors and property services
                                  </option>
                                  <option value="automotive">
                                    Automotive - For auto repair, dealerships, and car services
                                  </option>
                                  <option value="healthcare">
                                    Healthcare - For medical practices and health services
                                  </option>
                                  <option value="saas">
                                    SaaS/Software - For software companies and SaaS products
                                  </option>
                                  <option value="ecommerce">
                                    E-commerce - For online stores and retail businesses
                                  </option>
                                  <option value="consulting">
                                    Consulting - For consultants and professional services
                                  </option>
                                </select>
                              </div>
                            </div>
                          </div>

                          {/* Collection Triggers */}
                          <div
                            className={`bg-white shadow-sm transition-all duration-200 mb-6 rounded-xl border border-gray-200 p-6 ${
                              effectiveLeadSettings.enabled
                                ? 'hover:shadow-md'
                                : 'pointer-events-none opacity-50'
                            }`}
                          >
                            <div className="mb-6">
                              <h2 className="flex items-center gap-3 text-lg font-semibold text-gray-900">
                                <span className="text-2xl">⏰</span>Collection Triggers
                              </h2>
                              <p className="text-sm text-gray-600 mt-2">
                                Choose when the AI should attempt to collect visitor contact information
                              </p>
                              <p className="text-xs text-gray-500 mt-1">
                                Lead forms appear in the website widget. &quot;After X messages&quot; shows the widget&apos;s static form after that many messages. Other chat channels do not show lead forms.
                              </p>
                            </div>
                            <div className="space-y-6">
                              <fieldset>
                                <legend className="text-sm font-medium text-gray-900">
                                  When to collect leads
                                </legend>
                                <div className="mt-4 space-y-3">
                                  <div className="flex items-center">
                                    <input
                                      id="trigger-intent"
                                      name="leadCollectionTrigger"
                                      type="radio"
                                      disabled={!effectiveLeadSettings.enabled}
                                      checked={
                                        effectiveLeadSettings.trigger === 'intent'
                                      }
                                      onChange={() =>
                                        setLeadSettingsDraft({
                                          ...effectiveLeadSettings,
                                          trigger: 'intent',
                                        })
                                      }
                                      className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-600"
                                      aria-label="When user shows interest"
                                      value="intent"
                                    />
                                    <label
                                      htmlFor="trigger-intent"
                                      className="block text-sm font-medium text-gray-700 ml-3 cursor-pointer"
                                    >
                                      When user shows interest (Recommended)
                                    </label>
                                  </div>
                                  <div className="flex items-center">
                                    <input
                                      id="trigger-unable"
                                      name="leadCollectionTrigger"
                                      type="radio"
                                      disabled={!effectiveLeadSettings.enabled}
                                      checked={
                                        effectiveLeadSettings.trigger ===
                                        'unable_to_answer'
                                      }
                                      onChange={() =>
                                        setLeadSettingsDraft({
                                          ...effectiveLeadSettings,
                                          trigger: 'unable_to_answer',
                                        })
                                      }
                                      className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-600"
                                      aria-label="When unable to answer"
                                      value="unable_to_answer"
                                    />
                                    <label
                                      htmlFor="trigger-unable"
                                      className="block text-sm font-medium text-gray-700 ml-3 cursor-pointer"
                                    >
                                      When unable to answer
                                    </label>
                                  </div>
                                  <div className="flex items-center">
                                    <input
                                      id="trigger-messages"
                                      name="leadCollectionTrigger"
                                      type="radio"
                                      disabled={!effectiveLeadSettings.enabled}
                                      checked={
                                        effectiveLeadSettings.trigger ===
                                        'after_x_messages'
                                      }
                                      onChange={() =>
                                        setLeadSettingsDraft({
                                          ...effectiveLeadSettings,
                                          trigger: 'after_x_messages',
                                        })
                                      }
                                      className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-600"
                                      aria-label="After X messages"
                                      value="after_x_messages"
                                    />
                                    <label
                                      htmlFor="trigger-messages"
                                      className="block text-sm font-medium text-gray-700 ml-3 cursor-pointer"
                                    >
                                      After{' '}
                                      <input
                                        type="number"
                                        name="messageCountTrigger"
                                        min={1}
                                        max={20}
                                        disabled={!effectiveLeadSettings.enabled}
                                        value={
                                          effectiveLeadSettings.messageCountTrigger
                                        }
                                        onChange={(e) =>
                                          setLeadSettingsDraft({
                                            ...effectiveLeadSettings,
                                            messageCountTrigger: Math.min(
                                              20,
                                              Math.max(
                                                1,
                                                Number(e.target.value) || 1
                                              )
                                            ),
                                          })
                                        }
                                        className="w-16 text-sm mx-1 rounded border border-gray-300 px-2 py-1 text-center focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                                        aria-label="Number of messages"
                                      />{' '}
                                      messages (static form)
                                    </label>
                                  </div>
                                </div>
                              </fieldset>
                            </div>
                          </div>

                          {/* Custom Trigger Keywords */}
                          <div
                            className={`bg-white shadow-sm transition-all duration-200 mb-6 rounded-xl border border-gray-200 p-6 ${
                              effectiveLeadSettings.enabled
                                ? 'hover:shadow-md'
                                : 'pointer-events-none opacity-50'
                            }`}
                          >
                            <div className="mb-6">
                              <h2 className="flex items-center gap-3 text-lg font-semibold text-gray-900">
                                <span className="text-2xl">🔤</span>Custom Trigger Keywords
                              </h2>
                              <p className="text-sm text-gray-600 mt-2">
                                Define specific keywords that trigger lead collection
                                <span className="block font-medium text-amber-600 mt-1">
                                  💡 Not used with &quot;After X messages&quot; - form shows automatically
                                </span>
                              </p>
                            </div>
                            <div className="space-y-6">
                              <div>
                                <div className="flex justify-between">
                                  <label
                                    htmlFor="customTriggerKeywords"
                                    className="block text-sm font-medium leading-6 text-gray-900"
                                  >
                                    Keywords (Optional)
                                  </label>
                                </div>
                                <div className="mt-2">
                                  <textarea
                                    className="block w-full resize-y text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3 py-2 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-inset disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                                    name="customTriggerKeywords"
                                    id="customTriggerKeywords"
                                    aria-label="Keywords (Optional)"
                                    rows={4}
                                    disabled={!effectiveLeadSettings.enabled}
                                    value={effectiveLeadSettings.customTriggerKeywords}
                                    onChange={(e) =>
                                      setLeadSettingsDraft({
                                        ...effectiveLeadSettings,
                                        customTriggerKeywords: e.target.value,
                                      })
                                    }
                                    placeholder="pricing, demo, consultation, quote, appointment, contact, schedule, buy, purchase"
                                  />
                                </div>
                                <p className="text-sm leading-6 text-gray-600 mt-3">
                                  Enter keywords separated by commas. When visitors mention these words, the AI will attempt to collect their contact information.
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* Custom Form Fields */}
                          <div
                            className={`bg-white shadow-sm transition-all duration-200 mb-6 rounded-xl border border-gray-200 p-6 ${
                              effectiveLeadSettings.enabled
                                ? 'hover:shadow-md'
                                : 'pointer-events-none opacity-50'
                            }`}
                          >
                            <div className="mb-6">
                              <h2 className="flex items-center gap-3 text-lg font-semibold text-gray-900">
                                <span className="text-2xl">⚙️</span>Custom Form Fields
                              </h2>
                              <p className="text-sm text-gray-600 mt-2">
                                Design your lead collection form with custom fields
                              </p>
                            </div>
                            <div className="space-y-6">
                              <div className="flex items-center justify-between gap-4">
                                <p className="text-sm text-gray-700">
                                  <span className="font-medium">Default fields:</span> Email and name are automatically collected. Add additional fields below to gather more specific information.
                                </p>
                                <button
                                  type="button"
                                  disabled={!effectiveLeadSettings.enabled}
                                  onClick={() =>
                                    setShowAddCustomFieldForm((prev) => !prev)
                                  }
                                  className="inline-flex shrink-0 items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-sm font-medium text-white shadow-sm transition-all duration-200 rounded-lg px-4 py-2 hover:from-blue-700 hover:to-indigo-700 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                                >
                                  <Plus className="h-4 w-4" aria-hidden="true" />
                                  Add Field
                                </button>
                              </div>

                              <div className="bg-blue-50 mb-4 rounded-lg border border-blue-200 p-3">
                                <p className="text-sm text-blue-800">
                                  <span className="font-medium">Default fields:</span> Email and name are automatically collected. Add additional fields below to gather more specific information.
                                </p>
                              </div>

                              {showAddCustomFieldForm &&
                                effectiveLeadSettings.enabled && (
                                  <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-3">
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                      <input
                                        type="text"
                                        placeholder="Field label (e.g. Company Name)"
                                        value={newCustomFieldLabel}
                                        onChange={(e) =>
                                          setNewCustomFieldLabel(e.target.value)
                                        }
                                        className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-blue-600 sm:col-span-2"
                                      />
                                      <select
                                        value={newCustomFieldType}
                                        onChange={(e) =>
                                          setNewCustomFieldType(
                                            e.target.value as
                                              | 'text'
                                              | 'email'
                                              | 'phone'
                                              | 'textarea'
                                          )
                                        }
                                        className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-blue-600"
                                      >
                                        <option value="text">Text</option>
                                        <option value="email">Email</option>
                                        <option value="phone">Phone</option>
                                        <option value="textarea">Long Text</option>
                                      </select>
                                    </div>
                                    <div className="flex items-center justify-between">
                                      <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                                        <input
                                          type="checkbox"
                                          checked={newCustomFieldRequired}
                                          onChange={(e) =>
                                            setNewCustomFieldRequired(
                                              e.target.checked
                                            )
                                          }
                                          className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-600"
                                        />
                                        Required field
                                      </label>
                                      <div className="flex items-center gap-2">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setShowAddCustomFieldForm(false)
                                          }
                                          className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                                        >
                                          Cancel
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const label = newCustomFieldLabel.trim();
                                            if (!label) return;
                                            const lower = label.toLowerCase();
                                            const canonicalKey = /^(name|full\s*name|your\s*name|first\s*name|visitor\s*name)$/i.test(lower)
                                              ? 'canonical_name'
                                              : newCustomFieldType === 'email' || /^(email|email\s*address|e-mail)$/i.test(lower)
                                                ? 'canonical_email'
                                                : newCustomFieldType === 'phone' || /^(phone|phone\s*number|mobile|telephone|cell)$/i.test(lower)
                                                  ? 'canonical_phone'
                                                  : lower;
                                            const existingIndex =
                                              effectiveLeadSettings.customFields.findIndex(
                                                (f) => {
                                                  const fNorm = f.label.trim().toLowerCase();
                                                  const fKey = /^(name|full\s*name|your\s*name|first\s*name|visitor\s*name)$/i.test(fNorm)
                                                    ? 'canonical_name'
                                                    : f.type === 'email' || /^(email|email\s*address|e-mail)$/i.test(fNorm)
                                                      ? 'canonical_email'
                                                      : f.type === 'phone' || /^(phone|phone\s*number|mobile|telephone|cell)$/i.test(fNorm)
                                                        ? 'canonical_phone'
                                                        : fNorm;
                                                  return fKey === canonicalKey;
                                                }
                                              );
                                            let nextList;
                                            if (existingIndex >= 0) {
                                              nextList = effectiveLeadSettings.customFields.map(
                                                (f, idx) =>
                                                  idx === existingIndex
                                                    ? {
                                                        ...f,
                                                        label,
                                                        type: newCustomFieldType,
                                                        required: newCustomFieldRequired,
                                                      }
                                                    : f
                                              );
                                            } else {
                                              nextList = [
                                                ...effectiveLeadSettings.customFields,
                                                {
                                                  id: `cf_${Date.now()}`,
                                                  label,
                                                  type: newCustomFieldType,
                                                  required: newCustomFieldRequired,
                                                },
                                              ];
                                            }
                                            setLeadSettingsDraft({
                                              ...effectiveLeadSettings,
                                              customFields: deduplicateCustomFields(nextList),
                                            });
                                            setNewCustomFieldLabel('');
                                            setNewCustomFieldType('text');
                                            setNewCustomFieldRequired(false);
                                            setShowAddCustomFieldForm(false);
                                          }}
                                          className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
                                        >
                                          Add
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                )}

                              <div className="space-y-8">
                                {effectiveLeadSettings.customFields.length === 0 ? (
                                  <div className="border-dashed bg-gray-50 rounded-xl border-2 border-gray-300 py-12 text-center">
                                    <div className="flex flex-col items-center space-y-3">
                                      <div className="flex h-12 w-12 items-center justify-center bg-gray-200 rounded-lg">
                                        <svg
                                          className="h-6 w-6 text-gray-400"
                                          fill="none"
                                          viewBox="0 0 24 24"
                                          stroke="currentColor"
                                        >
                                          <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                                          />
                                        </svg>
                                      </div>
                                      <div>
                                        <p className="text-sm font-medium text-gray-900">
                                          No custom fields yet
                                        </p>
                                        <p className="text-xs text-gray-500 mt-1">
                                          Click &quot;Add Field&quot; above to create your first custom field
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
                                    {effectiveLeadSettings.customFields.map(
                                      (cf) => (
                                        <div
                                          key={cf.id}
                                          className="flex items-center justify-between px-4 py-3 text-sm"
                                        >
                                          <div>
                                            <p className="font-medium text-gray-900">
                                              {cf.label}
                                              {cf.required && (
                                                <span className="ml-1.5 text-xs font-normal text-red-600">
                                                  *Required
                                                </span>
                                              )}
                                            </p>
                                            <p className="text-xs text-gray-500 capitalize">
                                              {cf.type}
                                            </p>
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setLeadSettingsDraft({
                                                ...effectiveLeadSettings,
                                                customFields:
                                                  effectiveLeadSettings.customFields.filter(
                                                    (item) => item.id !== cf.id
                                                  ),
                                              })
                                            }
                                            className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                                            aria-label={`Remove ${cf.label}`}
                                          >
                                            <Trash2 className="h-4 w-4" />
                                          </button>
                                        </div>
                                      )
                                    )}
                                  </div>
                                )}
                              </div>

                              <div className="bg-gradient-to-r from-yellow-50 to-orange-50 mt-6 rounded-lg border border-yellow-200 p-4">
                                <div className="flex items-start space-x-3">
                                  <div className="flex h-8 w-8 shrink-0 items-center justify-center bg-yellow-100 rounded-lg">
                                    <svg
                                      className="h-5 w-5 text-yellow-600"
                                      viewBox="0 0 20 20"
                                      fill="currentColor"
                                    >
                                      <path
                                        fillRule="evenodd"
                                        d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                                        clipRule="evenodd"
                                      />
                                    </svg>
                                  </div>
                                  <div>
                                    <h4 className="font-semibold text-yellow-800 mb-1">
                                      💡 Consider Industry Templates
                                    </h4>
                                    <p className="text-sm text-yellow-700">
                                      Our industry-specific templates include pre-configured fields optimized for different business types and are much quicker to set up than custom forms.
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Optional Booking Integration */}
                          <div className="bg-white shadow-sm transition-all duration-200 mb-6 rounded-xl border border-gray-200 p-6 hover:shadow-md">
                            <div className="mb-6">
                              <h2 className="flex items-center gap-3 text-lg font-semibold text-gray-900">
                                <span className="text-2xl">📅</span>Optional Booking Integration
                              </h2>
                              <p className="text-sm text-gray-600 mt-2">
                                Connect a scheduling system for appointment booking
                              </p>
                            </div>
                            <div className="space-y-6">
                              <div className="rounded-lg border border-gray-200 p-4">
                                <div className="flex items-start justify-between gap-6">
                                  <label
                                    htmlFor="bookingEnabledSwitch"
                                    className="min-w-0 flex-1 cursor-pointer"
                                  >
                                    <p className="text-base font-medium text-gray-900">
                                      Enable booking integration
                                    </p>
                                    <p className="text-sm font-normal text-gray-600 mt-1">
                                      Allow visitors to schedule appointments directly through the chat
                                    </p>
                                  </label>
                                  <div className="relative">
                                    <input
                                      id="bookingEnabledSwitch"
                                      type="checkbox"
                                      name="bookingEnabledSwitch"
                                      checked={effectiveLeadSettings.bookingEnabled}
                                      onChange={(e) =>
                                        setLeadSettingsDraft({
                                          ...effectiveLeadSettings,
                                          bookingEnabled: e.target.checked,
                                        })
                                      }
                                      className="peer sr-only opacity-0"
                                      aria-label="Enable booking integration"
                                    />
                                    <label
                                      htmlFor="bookingEnabledSwitch"
                                      className="relative flex h-5 w-9 cursor-pointer items-center bg-gray-400 outline-gray-400 transition-colors rounded-full px-0.5 before:h-4 before:w-4 before:bg-white before:shadow before:transition-transform before:duration-300 before:rounded-full peer-checked:bg-green-500 peer-checked:before:translate-x-full peer-focus-visible:outline peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gray-400 peer-checked:peer-focus-visible:outline-green-500"
                                    >
                                      <span className="sr-only">
                                        Enable booking integration
                                      </span>
                                    </label>
                                  </div>
                                </div>
                              </div>
                              <div>
                                <div className="flex justify-between">
                                  <label
                                    htmlFor="bookingLink"
                                    className="block text-sm font-medium leading-6 text-gray-900"
                                  >
                                    Booking System URL
                                  </label>
                                </div>
                                <div className="mt-2">
                                  <input
                                    className="block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3 py-2 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                                    name="bookingLink"
                                    id="bookingLink"
                                    aria-label="Booking System URL"
                                    type="url"
                                    value={effectiveLeadSettings.bookingLink}
                                    onChange={(e) =>
                                      setLeadSettingsDraft({
                                        ...effectiveLeadSettings,
                                        bookingLink: e.target.value,
                                      })
                                    }
                                    placeholder="https://calendly.com/your-username"
                                  />
                                </div>
                                <p className="text-sm leading-6 text-gray-600 mt-2">
                                  Optional: Add your Calendly, Acuity, or other booking system URL. The AI will include this link when collecting leads.
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* Lead Capture Email Notifications */}
                          <div
                            className={`bg-white shadow-sm transition-all duration-200 mb-6 rounded-xl border border-gray-200 p-6 ${
                              effectiveLeadSettings.enabled
                                ? 'hover:shadow-md'
                                : 'pointer-events-none opacity-50'
                            }`}
                          >
                            <div className="mb-6">
                              <h2 className="flex items-center gap-3 text-lg font-semibold text-gray-900">
                                <span className="text-2xl">📬</span>Lead Capture Email Notifications
                              </h2>
                              <p className="text-sm text-gray-600 mt-2">
                                Configure who gets notified when new leads are captured
                              </p>
                            </div>
                            <div className="space-y-6">
                              <div className="flex items-start justify-between gap-6">
                                <label
                                  htmlFor="enableLeadNotifications"
                                  className="min-w-0 flex-1 cursor-pointer"
                                >
                                  <p className="text-base font-medium text-gray-900">
                                    Enable Lead Notifications
                                  </p>
                                  <p className="text-sm font-normal text-gray-600 mt-1">
                                    Send email notifications when new leads are captured
                                  </p>
                                </label>
                                <div className="relative">
                                  <input
                                    id="enableLeadNotifications"
                                    type="checkbox"
                                    name="enableLeadNotifications"
                                    disabled={!effectiveLeadSettings.enabled}
                                    checked={
                                      effectiveLeadSettings.notificationsEnabled
                                    }
                                    onChange={(e) =>
                                      setLeadSettingsDraft({
                                        ...effectiveLeadSettings,
                                        notificationsEnabled: e.target.checked,
                                      })
                                    }
                                    className="peer sr-only opacity-0 disabled:cursor-not-allowed disabled:opacity-50"
                                    aria-label="Enable Lead Notifications"
                                  />
                                  <label
                                    htmlFor="enableLeadNotifications"
                                    className="relative flex h-5 w-9 cursor-pointer items-center bg-gray-400 outline-gray-400 transition-colors rounded-full px-0.5 before:h-4 before:w-4 before:bg-white before:shadow before:transition-transform before:duration-300 before:rounded-full peer-checked:bg-green-500 peer-checked:before:translate-x-full peer-focus-visible:outline peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gray-400 peer-checked:peer-focus-visible:outline-green-500"
                                  >
                                    <span className="sr-only">
                                      Enable Lead Notifications
                                    </span>
                                  </label>
                                </div>
                              </div>

                              <div className="flex items-start justify-between gap-6">
                                <label
                                  htmlFor="notifyEverySubmission"
                                  className="min-w-0 flex-1 cursor-pointer"
                                >
                                  <p className="text-base font-medium text-gray-900">
                                    Email for every form submission
                                  </p>
                                  <p className="text-sm font-normal text-gray-600 mt-1">
                                    Also send an email when a returning visitor fills out the lead form again.
                                  </p>
                                </label>
                                <div className="relative">
                                  <input
                                    id="notifyEverySubmission"
                                    type="checkbox"
                                    name="notifyEverySubmission"
                                    disabled={!effectiveLeadSettings.enabled}
                                    checked={
                                      effectiveLeadSettings.notifyEverySubmission
                                    }
                                    onChange={(e) =>
                                      setLeadSettingsDraft({
                                        ...effectiveLeadSettings,
                                        notifyEverySubmission: e.target.checked,
                                      })
                                    }
                                    className="peer sr-only opacity-0 disabled:cursor-not-allowed disabled:opacity-50"
                                    aria-label="Email for every form submission"
                                  />
                                  <label
                                    htmlFor="notifyEverySubmission"
                                    className="relative flex h-5 w-9 cursor-pointer items-center bg-gray-400 outline-gray-400 transition-colors rounded-full px-0.5 before:h-4 before:w-4 before:bg-white before:shadow before:transition-transform before:duration-300 before:rounded-full peer-checked:bg-green-500 peer-checked:before:translate-x-full peer-focus-visible:outline peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gray-400 peer-checked:peer-focus-visible:outline-green-500"
                                  >
                                    <span className="sr-only">
                                      Email for every form submission
                                    </span>
                                  </label>
                                </div>
                              </div>

                              <div
                                className={
                                  effectiveLeadSettings.enabled &&
                                  effectiveLeadSettings.notificationsEnabled
                                    ? ''
                                    : 'pointer-events-none opacity-50'
                                }
                              >
                                <div className="space-y-4">
                                  <div>
                                    <div className="block text-sm font-medium text-gray-700 mb-2">
                                      Email Recipients
                                    </div>
                                    <p className="text-sm text-gray-500 mb-3">
                                      List of email addresses to notify when new leads are captured. If no emails are provided, notifications will be sent to default recipients.
                                    </p>
                                    <div className="flex flex-wrap gap-2 mb-3">
                                      {effectiveLeadSettings.notificationEmails.map(
                                        (email) => (
                                          <div
                                            key={email}
                                            className="inline-flex items-center gap-1 bg-blue-100 text-sm text-blue-800 rounded-md px-2 py-1"
                                          >
                                            {email}
                                            <button
                                              type="button"
                                              disabled={
                                                !effectiveLeadSettings.enabled
                                              }
                                              onClick={() =>
                                                setLeadSettingsDraft({
                                                  ...effectiveLeadSettings,
                                                  notificationEmails:
                                                    effectiveLeadSettings.notificationEmails.filter(
                                                      (e) => e !== email
                                                    ),
                                                })
                                              }
                                              className="text-blue-600 hover:text-blue-800"
                                              aria-label={`Remove ${email}`}
                                            >
                                              <svg
                                                xmlns="http://www.w3.org/2000/svg"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                                strokeWidth={1.5}
                                                stroke="currentColor"
                                                aria-hidden="true"
                                                className="h-3 w-3"
                                              >
                                                <path
                                                  strokeLinecap="round"
                                                  strokeLinejoin="round"
                                                  d="M6 18L18 6M6 6l12 12"
                                                />
                                              </svg>
                                            </button>
                                          </div>
                                        )
                                      )}
                                    </div>
                                    <div className="flex gap-2">
                                      <span className="sr-only">
                                        Enter email address for lead notifications
                                      </span>
                                      <input
                                        type="email"
                                        placeholder="Enter email address"
                                        aria-label="Enter email address for lead notifications"
                                        disabled={!effectiveLeadSettings.enabled}
                                        value={newNotificationEmail}
                                        onChange={(e) =>
                                          setNewNotificationEmail(e.target.value)
                                        }
                                        className="max-w-80 flex-1 text-sm rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                      />
                                      <button
                                        type="button"
                                        disabled={!effectiveLeadSettings.enabled}
                                        onClick={() => {
                                          const trimmed = newNotificationEmail
                                            .trim()
                                            .toLowerCase();
                                          if (
                                            !trimmed ||
                                            !trimmed.includes('@') ||
                                            effectiveLeadSettings.notificationEmails.includes(
                                              trimmed
                                            )
                                          ) {
                                            return;
                                          }
                                          setLeadSettingsDraft({
                                            ...effectiveLeadSettings,
                                            notificationEmails: [
                                              ...effectiveLeadSettings.notificationEmails,
                                              trimmed,
                                            ],
                                          });
                                          setNewNotificationEmail('');
                                        }}
                                        className="inline-flex items-center gap-1 bg-blue-600 text-sm text-white rounded-md px-3 py-2 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                      >
                                        <svg
                                          xmlns="http://www.w3.org/2000/svg"
                                          fill="none"
                                          viewBox="0 0 24 24"
                                          strokeWidth={1.5}
                                          stroke="currentColor"
                                          aria-hidden="true"
                                          className="h-4 w-4"
                                        >
                                          <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M12 4.5v15m7.5-7.5h-15"
                                          />
                                        </svg>
                                        Add
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Auto-Escalation */}
                          <div
                            className={`bg-white shadow-sm transition-all duration-200 mb-6 rounded-xl border border-gray-200 p-6 ${
                              effectiveLeadSettings.enabled
                                ? 'hover:shadow-md'
                                : 'pointer-events-none opacity-50'
                            }`}
                          >
                            <div className="mb-6">
                              <h2 className="flex items-center gap-3 text-lg font-semibold text-gray-900">
                                <span className="text-2xl">🔀</span>Auto-Escalation
                              </h2>
                              <p className="text-sm text-gray-600 mt-2">
                                Automatically hand off conversations to a human agent when a lead is captured
                              </p>
                            </div>
                            <div className="space-y-6">
                              <div className="flex items-start justify-between gap-6">
                                <label
                                  htmlFor="escalateOnLeadCollection"
                                  className="min-w-0 flex-1 cursor-pointer"
                                >
                                  <p className="text-base font-medium text-gray-900">
                                    Auto-escalate on lead capture
                                  </p>
                                  <p className="text-sm font-normal text-gray-600 mt-1">
                                    When enabled, the conversation will automatically be escalated to a human agent after a lead submits their contact information
                                  </p>
                                </label>
                                <div className="relative">
                                  <input
                                    id="escalateOnLeadCollection"
                                    type="checkbox"
                                    name="escalateOnLeadCollection"
                                    disabled={!effectiveLeadSettings.enabled}
                                    checked={effectiveLeadSettings.autoEscalate}
                                    onChange={(e) =>
                                      setLeadSettingsDraft({
                                        ...effectiveLeadSettings,
                                        autoEscalate: e.target.checked,
                                      })
                                    }
                                    className="peer sr-only opacity-0 disabled:cursor-not-allowed disabled:opacity-50"
                                    aria-label="Auto-escalate on lead capture"
                                  />
                                  <label
                                    htmlFor="escalateOnLeadCollection"
                                    className="relative flex h-5 w-9 cursor-pointer items-center bg-gray-400 outline-gray-400 transition-colors rounded-full px-0.5 before:h-4 before:w-4 before:bg-white before:shadow before:transition-transform before:duration-300 before:rounded-full peer-checked:bg-green-500 peer-checked:before:translate-x-full peer-focus-visible:outline peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gray-400 peer-checked:peer-focus-visible:outline-green-500"
                                  >
                                    <span className="sr-only">
                                      Auto-escalate on lead capture
                                    </span>
                                  </label>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="sticky bottom-3 z-30 mt-6 flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white/95 px-4 py-3 pr-16 shadow-lg backdrop-blur-sm sm:pr-5">
                            <span className="text-xs font-medium text-gray-500">
                              {leadSettingsDraft
                                ? 'You have unsaved changes'
                                : 'All lead settings saved'}
                            </span>
                            <button
                              type="submit"
                              disabled={savingLeadsConfig}
                              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-500 disabled:opacity-50"
                            >
                              {savingLeadsConfig ? 'Saving...' : 'Save Changes'}
                            </button>
                          </div>
                        </form>
                      )}

                      {(activeTab === 'human-support' ||
                        (activeTab === 'leads' && leadsSubTab === 'human-support')) && (
                        <form
                          id="human-support-form"
                          onSubmit={handleSaveHumanSupportSettings}
                        >
                          {/* Human Support Options */}
                          <div className="bg-white shadow-sm transition-shadow duration-200 mb-6 rounded-xl border border-gray-200 p-6 hover:shadow-md">
                            <div className="mb-6">
                              <h2 className="flex items-center gap-3 text-lg font-semibold text-gray-900">
                                <span className="text-2xl">🔧</span>
                                Human Support Options
                              </h2>
                              <p className="text-sm text-gray-600 mt-2">
                                Toggle to enable or disable human support
                                functionality
                              </p>
                            </div>
                            <div className="space-y-6">
                              <div className="flex items-start justify-between gap-6">
                                <label
                                  htmlFor="enableHumanSupport"
                                  className="min-w-0 flex-1 cursor-pointer"
                                >
                                  <p className="text-base font-medium text-gray-900">
                                    Enable Human Support
                                  </p>
                                  <p className="text-sm font-normal text-gray-600 mt-1">
                                    Allow users to request human assistance
                                    during conversations
                                  </p>
                                </label>
                                <div className="relative">
                                  <input
                                    id="enableHumanSupport"
                                    type="checkbox"
                                    name="enableHumanSupport"
                                    checked={effectiveHumanSupport.enabled}
                                    onChange={(e) =>
                                      setHumanSupportDraft({
                                        ...effectiveHumanSupport,
                                        enabled: e.target.checked,
                                      })
                                    }
                                    className="peer sr-only opacity-0 disabled:cursor-not-allowed disabled:opacity-50"
                                    aria-label="Enable human support"
                                  />
                                  <label
                                    htmlFor="enableHumanSupport"
                                    className="relative flex h-5 w-9 cursor-pointer items-center bg-gray-400 outline-gray-400 transition-colors rounded-full px-0.5 before:h-4 before:w-4 before:bg-white before:shadow before:transition-transform before:duration-300 before:rounded-full peer-checked:bg-green-500 peer-checked:before:translate-x-full peer-focus-visible:outline peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gray-400 peer-checked:peer-focus-visible:outline-green-500"
                                  >
                                    <span className="sr-only">
                                      Enable human support
                                    </span>
                                  </label>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Escalation Button Settings */}
                          <div
                            className={`bg-white shadow-sm transition-all duration-200 mb-6 rounded-xl border border-gray-200 p-6 ${
                              effectiveHumanSupport.enabled
                                ? 'hover:shadow-md'
                                : 'pointer-events-none opacity-50'
                            }`}
                          >
                            <div className="mb-6">
                              <h2 className="flex items-center gap-3 text-lg font-semibold text-gray-900">
                                <span className="text-2xl">💬</span>
                                Escalation Button Settings
                              </h2>
                              <p className="text-sm text-gray-600 mt-2">
                                Configure escalation buttons and messages shown
                                to users
                              </p>
                            </div>
                            <div className="space-y-6">
                              <div className="flex items-start justify-between gap-6">
                                <label
                                  htmlFor="showEscalationButtons"
                                  className="min-w-0 flex-1 cursor-pointer"
                                >
                                  <p className="text-base font-medium text-gray-900">
                                    Show escalation buttons after responses
                                  </p>
                                  <p className="text-sm font-normal text-gray-600 mt-1">
                                    Display escalation buttons after each
                                    chatbot response. When disabled, users can
                                    only request human support through
                                    conversation.
                                  </p>
                                </label>
                                <div className="relative">
                                  <input
                                    id="showEscalationButtons"
                                    type="checkbox"
                                    name="showEscalationButtons"
                                    disabled={!effectiveHumanSupport.enabled}
                                    checked={
                                      effectiveHumanSupport.showEscalationButtons
                                    }
                                    onChange={(e) =>
                                      setHumanSupportDraft({
                                        ...effectiveHumanSupport,
                                        showEscalationButtons: e.target.checked,
                                      })
                                    }
                                    className="peer sr-only opacity-0 disabled:cursor-not-allowed disabled:opacity-50"
                                    aria-label="Show escalation buttons after responses"
                                  />
                                  <label
                                    htmlFor="showEscalationButtons"
                                    className="relative flex h-5 w-9 cursor-pointer items-center bg-gray-400 outline-gray-400 transition-colors rounded-full px-0.5 before:h-4 before:w-4 before:bg-white before:shadow before:transition-transform before:duration-300 before:rounded-full peer-checked:bg-green-500 peer-checked:before:translate-x-full peer-focus-visible:outline peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gray-400 peer-checked:peer-focus-visible:outline-green-500"
                                  >
                                    <span className="sr-only">
                                      Show escalation buttons after responses
                                    </span>
                                  </label>
                                </div>
                              </div>

                              <div className="flex items-start justify-between gap-6">
                                <label
                                  htmlFor="replaceOtherSuggestions"
                                  className="min-w-0 flex-1 cursor-pointer"
                                >
                                  <p className="text-base font-medium text-gray-900">
                                    Show only the escalation buttons after an
                                    answer
                                  </p>
                                  <p className="text-sm font-normal text-gray-600 mt-1">
                                    When on, the escalation buttons replace the
                                    suggested follow-up questions and your fixed
                                    follow-ups after each answer. When off, they
                                    show together. A button with an empty label
                                    never shows.
                                  </p>
                                </label>
                                <div className="relative">
                                  <input
                                    id="replaceOtherSuggestions"
                                    type="checkbox"
                                    name="replaceOtherSuggestions"
                                    disabled={!effectiveHumanSupport.enabled}
                                    checked={
                                      effectiveHumanSupport.replaceOtherSuggestions
                                    }
                                    onChange={(e) =>
                                      setHumanSupportDraft({
                                        ...effectiveHumanSupport,
                                        replaceOtherSuggestions:
                                          e.target.checked,
                                      })
                                    }
                                    className="peer sr-only opacity-0 disabled:cursor-not-allowed disabled:opacity-50"
                                    aria-label="Show only the escalation buttons after an answer"
                                  />
                                  <label
                                    htmlFor="replaceOtherSuggestions"
                                    className="relative flex h-5 w-9 cursor-pointer items-center bg-gray-400 outline-gray-400 transition-colors rounded-full px-0.5 before:h-4 before:w-4 before:bg-white before:shadow before:transition-transform before:duration-300 before:rounded-full peer-checked:bg-green-500 peer-checked:before:translate-x-full peer-focus-visible:outline peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gray-400 peer-checked:peer-focus-visible:outline-green-500"
                                  >
                                    <span className="sr-only">
                                      Show only the escalation buttons after an
                                      answer
                                    </span>
                                  </label>
                                </div>
                              </div>

                              <div
                                className={`space-y-6 transition-opacity duration-200 ${
                                  effectiveHumanSupport.showEscalationButtons
                                    ? ''
                                    : 'pointer-events-none opacity-50'
                                }`}
                              >
                                <div>
                                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                                    <label
                                      htmlFor="positiveFeedbackPrompt"
                                      className="block text-sm font-medium text-gray-900"
                                    >
                                      Positive Feedback Prompt
                                    </label>
                                    <span className="text-xs text-gray-500">
                                      Text shown to users after receiving a
                                      helpful response
                                    </span>
                                  </div>
                                  <input
                                    id="positiveFeedbackPrompt"
                                    type="text"
                                    name="positiveFeedbackPrompt"
                                    disabled={
                                      !effectiveHumanSupport.enabled ||
                                      !effectiveHumanSupport.showEscalationButtons
                                    }
                                    value={
                                      effectiveHumanSupport.positiveFeedbackPrompt
                                    }
                                    onChange={(e) =>
                                      setHumanSupportDraft({
                                        ...effectiveHumanSupport,
                                        positiveFeedbackPrompt: e.target.value,
                                      })
                                    }
                                    placeholder="That answered my question 👍"
                                    className="block w-full rounded-xl border-0 px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600"
                                  />
                                </div>

                                <div>
                                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                                    <label
                                      htmlFor="requestHumanSupportPrompt"
                                      className="block text-sm font-medium text-gray-900"
                                    >
                                      Request Human Support Prompt
                                    </label>
                                    <span className="text-xs text-gray-500">
                                      Text shown to users to request human
                                      assistance
                                    </span>
                                  </div>
                                  <input
                                    id="requestHumanSupportPrompt"
                                    type="text"
                                    name="requestHumanSupportPrompt"
                                    disabled={
                                      !effectiveHumanSupport.enabled ||
                                      !effectiveHumanSupport.showEscalationButtons
                                    }
                                    value={
                                      effectiveHumanSupport.requestHumanSupportPrompt
                                    }
                                    onChange={(e) =>
                                      setHumanSupportDraft({
                                        ...effectiveHumanSupport,
                                        requestHumanSupportPrompt:
                                          e.target.value,
                                      })
                                    }
                                    placeholder="Connect to an agent 👤"
                                    className="block w-full rounded-xl border-0 px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600"
                                  />
                                </div>

                                <div>
                                  <label
                                    htmlFor="humanSupportConfirmationMessage"
                                    className="block text-sm font-medium text-gray-900 mb-2"
                                  >
                                    Human Support Confirmation Message
                                  </label>
                                  <textarea
                                    id="humanSupportConfirmationMessage"
                                    name="humanSupportConfirmationMessage"
                                    rows={3}
                                    disabled={
                                      !effectiveHumanSupport.enabled ||
                                      !effectiveHumanSupport.showEscalationButtons
                                    }
                                    value={
                                      effectiveHumanSupport.humanSupportConfirmationMessage
                                    }
                                    onChange={(e) =>
                                      setHumanSupportDraft({
                                        ...effectiveHumanSupport,
                                        humanSupportConfirmationMessage:
                                          e.target.value,
                                      })
                                    }
                                    placeholder="Your request has been forwarded to our human support team. They will respond soon."
                                    className="block w-full rounded-xl border-0 px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600"
                                  />
                                  <p className="text-xs text-gray-500 mt-1.5">
                                    Message shown to users after they request
                                    human support
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Escalation Policy */}
                          <div
                            className={`bg-white shadow-sm transition-all duration-200 mb-6 rounded-xl border border-gray-200 p-6 ${
                              effectiveHumanSupport.enabled
                                ? 'hover:shadow-md'
                                : 'pointer-events-none opacity-50'
                            }`}
                          >
                            <div className="mb-6">
                              <h2 className="flex items-center gap-3 text-lg font-semibold text-gray-900">
                                <span className="text-2xl">🎯</span>
                                Escalation Policy
                              </h2>
                              <p className="text-sm text-gray-600 mt-2">
                                Define when the AI should hand off the
                                conversation to a human agent
                              </p>
                            </div>
                            <div>
                              <label
                                htmlFor="escalationPolicy"
                                className="block text-sm font-medium text-gray-900 mb-2"
                              >
                                When should the AI escalate?
                              </label>
                              <textarea
                                id="escalationPolicy"
                                name="escalationPolicy"
                                rows={4}
                                maxLength={2000}
                                disabled={!effectiveHumanSupport.enabled}
                                value={effectiveHumanSupport.escalationPolicy}
                                onChange={(e) =>
                                  setHumanSupportDraft({
                                    ...effectiveHumanSupport,
                                    escalationPolicy: e.target.value,
                                  })
                                }
                                placeholder="Example: Escalate only when the visitor explicitly asks to speak with a human, or asks about pricing, demos, quotes, or appointments. In all other cases, answer the question."
                                className="block w-full rounded-xl border-0 px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600"
                              />
                              <p className="text-xs text-gray-500 mt-2">
                                Write the conditions in plain language. Leave
                                blank to use the defaults: the visitor
                                explicitly asks for a human, the situation is
                                urgent, or the visitor is frustrated after a
                                failed answer.
                              </p>
                            </div>
                          </div>

                          {/* Escalation Notifications */}
                          <div
                            className={`bg-white shadow-sm transition-all duration-200 mb-6 rounded-xl border border-gray-200 p-6 ${
                              effectiveHumanSupport.enabled
                                ? 'hover:shadow-md'
                                : 'pointer-events-none opacity-50'
                            }`}
                          >
                            <div className="mb-6">
                              <h2 className="flex items-center gap-3 text-lg font-semibold text-gray-900">
                                <span className="text-2xl">📧</span>
                                Escalation Notifications
                              </h2>
                              <p className="text-sm text-gray-600 mt-2">
                                Configure email notifications when human support
                                is requested
                              </p>
                            </div>
                            <div className="space-y-6">
                              <div className="flex items-start justify-between gap-6">
                                <label
                                  htmlFor="escalationNotificationsEnabled"
                                  className="min-w-0 flex-1 cursor-pointer"
                                >
                                  <p className="text-base font-medium text-gray-900">
                                    Enable Escalation Notifications
                                  </p>
                                  <p className="text-sm font-normal text-gray-600 mt-1">
                                    Send email notifications when users request
                                    human support escalation
                                  </p>
                                </label>
                                <div className="relative">
                                  <input
                                    id="escalationNotificationsEnabled"
                                    type="checkbox"
                                    name="escalationNotificationsEnabled"
                                    disabled={!effectiveHumanSupport.enabled}
                                    checked={
                                      effectiveHumanSupport.escalationNotificationsEnabled
                                    }
                                    onChange={(e) =>
                                      setHumanSupportDraft({
                                        ...effectiveHumanSupport,
                                        escalationNotificationsEnabled:
                                          e.target.checked,
                                      })
                                    }
                                    className="peer sr-only opacity-0 disabled:cursor-not-allowed disabled:opacity-50"
                                    aria-label="Enable escalation notifications"
                                  />
                                  <label
                                    htmlFor="escalationNotificationsEnabled"
                                    className="relative flex h-5 w-9 cursor-pointer items-center bg-gray-400 outline-gray-400 transition-colors rounded-full px-0.5 before:h-4 before:w-4 before:bg-white before:shadow before:transition-transform before:duration-300 before:rounded-full peer-checked:bg-green-500 peer-checked:before:translate-x-full peer-focus-visible:outline peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gray-400 peer-checked:peer-focus-visible:outline-green-500"
                                  >
                                    <span className="sr-only">
                                      Enable escalation notifications
                                    </span>
                                  </label>
                                </div>
                              </div>

                              <div
                                className={`transition-opacity duration-200 ${
                                  effectiveHumanSupport.escalationNotificationsEnabled
                                    ? ''
                                    : 'pointer-events-none opacity-50'
                                }`}
                              >
                                <p className="text-sm font-medium text-gray-900 mb-2">
                                  Email Recipients
                                </p>
                                {effectiveHumanSupport.escalationEmails.length >
                                  0 && (
                                  <div className="flex flex-wrap gap-2 mb-3">
                                    {effectiveHumanSupport.escalationEmails.map(
                                      (email) => (
                                        <span
                                          key={email}
                                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-200"
                                        >
                                          {email}
                                          <button
                                            type="button"
                                            disabled={
                                              !effectiveHumanSupport.enabled ||
                                              !effectiveHumanSupport.escalationNotificationsEnabled
                                            }
                                            onClick={() =>
                                              setHumanSupportDraft({
                                                ...effectiveHumanSupport,
                                                escalationEmails:
                                                  effectiveHumanSupport.escalationEmails.filter(
                                                    (item) => item !== email
                                                  ),
                                              })
                                            }
                                            aria-label={`Remove ${email}`}
                                            className="rounded p-0.5 text-blue-600 hover:bg-blue-100 hover:text-blue-800"
                                          >
                                            <X
                                              className="h-3.5 w-3.5"
                                              aria-hidden="true"
                                            />
                                          </button>
                                        </span>
                                      )
                                    )}
                                  </div>
                                )}
                                <div className="flex gap-2">
                                  <label
                                    htmlFor="escalation-email-input"
                                    className="sr-only"
                                  >
                                    Enter email address for escalation
                                    notifications
                                  </label>
                                  <input
                                    id="escalation-email-input"
                                    type="email"
                                    placeholder="Enter email address"
                                    disabled={
                                      !effectiveHumanSupport.enabled ||
                                      !effectiveHumanSupport.escalationNotificationsEnabled
                                    }
                                    value={newEscalationEmail}
                                    onChange={(e) =>
                                      setNewEscalationEmail(e.target.value)
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key !== 'Enter') return;
                                      e.preventDefault();
                                      const trimmed = newEscalationEmail
                                        .trim()
                                        .toLowerCase();
                                      if (
                                        !trimmed ||
                                        !trimmed.includes('@') ||
                                        effectiveHumanSupport.escalationEmails.includes(
                                          trimmed
                                        )
                                      ) {
                                        return;
                                      }
                                      setHumanSupportDraft({
                                        ...effectiveHumanSupport,
                                        escalationEmails: [
                                          ...effectiveHumanSupport.escalationEmails,
                                          trimmed,
                                        ],
                                      });
                                      setNewEscalationEmail('');
                                    }}
                                    className="max-w-80 flex-1 text-sm rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                  />
                                  <button
                                    type="button"
                                    disabled={
                                      !effectiveHumanSupport.enabled ||
                                      !effectiveHumanSupport.escalationNotificationsEnabled
                                    }
                                    onClick={() => {
                                      const trimmed = newEscalationEmail
                                        .trim()
                                        .toLowerCase();
                                      if (
                                        !trimmed ||
                                        !trimmed.includes('@') ||
                                        effectiveHumanSupport.escalationEmails.includes(
                                          trimmed
                                        )
                                      ) {
                                        return;
                                      }
                                      setHumanSupportDraft({
                                        ...effectiveHumanSupport,
                                        escalationEmails: [
                                          ...effectiveHumanSupport.escalationEmails,
                                          trimmed,
                                        ],
                                      });
                                      setNewEscalationEmail('');
                                    }}
                                    className="inline-flex items-center gap-1 bg-blue-600 text-sm text-white rounded-md px-3 py-2 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    <Plus
                                      className="h-4 w-4"
                                      aria-hidden="true"
                                    />
                                    Add
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* New Conversation Notifications */}
                          <div className="bg-white shadow-sm transition-shadow duration-200 mb-6 rounded-xl border border-gray-200 p-6 hover:shadow-md">
                            <div className="mb-6">
                              <h2 className="flex items-center gap-3 text-lg font-semibold text-gray-900">
                                <span className="text-2xl">💬</span>
                                New Conversation Notifications
                              </h2>
                              <p className="text-sm text-gray-600 mt-2">
                                Receive an alert whenever a visitor starts a new
                                chat
                              </p>
                            </div>
                            <div className="space-y-6">
                              <div className="flex items-start justify-between gap-6">
                                <label
                                  htmlFor="newConversationNotificationsEnabled"
                                  className="min-w-0 flex-1 cursor-pointer"
                                >
                                  <p className="text-base font-medium text-gray-900">
                                    Enable New Conversation Notifications
                                  </p>
                                  <p className="text-sm font-normal text-gray-600 mt-1">
                                    Send an email with a link to each new
                                    conversation. The email does not include
                                    what the visitor wrote.
                                  </p>
                                </label>
                                <div className="relative">
                                  <input
                                    id="newConversationNotificationsEnabled"
                                    type="checkbox"
                                    name="newConversationNotificationsEnabled"
                                    checked={
                                      effectiveHumanSupport.newConversationNotificationsEnabled
                                    }
                                    onChange={(e) =>
                                      setHumanSupportDraft({
                                        ...effectiveHumanSupport,
                                        newConversationNotificationsEnabled:
                                          e.target.checked,
                                      })
                                    }
                                    className="peer sr-only opacity-0 disabled:cursor-not-allowed disabled:opacity-50"
                                    aria-label="Enable new conversation notifications"
                                  />
                                  <label
                                    htmlFor="newConversationNotificationsEnabled"
                                    className="relative flex h-5 w-9 cursor-pointer items-center bg-gray-400 outline-gray-400 transition-colors rounded-full px-0.5 before:h-4 before:w-4 before:bg-white before:shadow before:transition-transform before:duration-300 before:rounded-full peer-checked:bg-green-500 peer-checked:before:translate-x-full peer-focus-visible:outline peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gray-400 peer-checked:peer-focus-visible:outline-green-500"
                                  >
                                    <span className="sr-only">
                                      Enable new conversation notifications
                                    </span>
                                  </label>
                                </div>
                              </div>

                              <div
                                className={`transition-opacity duration-200 ${
                                  effectiveHumanSupport.newConversationNotificationsEnabled
                                    ? ''
                                    : 'pointer-events-none opacity-50'
                                }`}
                              >
                                <p className="text-sm font-medium text-gray-900 mb-2">
                                  Email Recipients
                                </p>
                                {effectiveHumanSupport
                                  .newConversationNotificationEmails.length >
                                  0 && (
                                  <div className="flex flex-wrap gap-2 mb-3">
                                    {effectiveHumanSupport.newConversationNotificationEmails.map(
                                      (email) => (
                                        <span
                                          key={email}
                                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-200"
                                        >
                                          {email}
                                          <button
                                            type="button"
                                            disabled={
                                              !effectiveHumanSupport.newConversationNotificationsEnabled
                                            }
                                            onClick={() =>
                                              setHumanSupportDraft({
                                                ...effectiveHumanSupport,
                                                newConversationNotificationEmails:
                                                  effectiveHumanSupport.newConversationNotificationEmails.filter(
                                                    (item) => item !== email
                                                  ),
                                              })
                                            }
                                            aria-label={`Remove ${email}`}
                                            className="rounded p-0.5 text-blue-600 hover:bg-blue-100 hover:text-blue-800"
                                          >
                                            <X
                                              className="h-3.5 w-3.5"
                                              aria-hidden="true"
                                            />
                                          </button>
                                        </span>
                                      )
                                    )}
                                  </div>
                                )}
                                <div className="flex gap-2">
                                  <label
                                    htmlFor="new-conversation-email-input"
                                    className="sr-only"
                                  >
                                    Enter email address for new conversation
                                    notifications
                                  </label>
                                  <input
                                    id="new-conversation-email-input"
                                    type="email"
                                    placeholder="Enter email address"
                                    disabled={
                                      !effectiveHumanSupport.newConversationNotificationsEnabled
                                    }
                                    value={newConvNotificationEmail}
                                    onChange={(e) =>
                                      setNewConvNotificationEmail(
                                        e.target.value
                                      )
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key !== 'Enter') return;
                                      e.preventDefault();
                                      const trimmed = newConvNotificationEmail
                                        .trim()
                                        .toLowerCase();
                                      if (
                                        !trimmed ||
                                        !trimmed.includes('@') ||
                                        effectiveHumanSupport.newConversationNotificationEmails.includes(
                                          trimmed
                                        )
                                      ) {
                                        return;
                                      }
                                      setHumanSupportDraft({
                                        ...effectiveHumanSupport,
                                        newConversationNotificationEmails: [
                                          ...effectiveHumanSupport.newConversationNotificationEmails,
                                          trimmed,
                                        ],
                                      });
                                      setNewConvNotificationEmail('');
                                    }}
                                    className="max-w-80 flex-1 text-sm rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                  />
                                  <button
                                    type="button"
                                    disabled={
                                      !effectiveHumanSupport.newConversationNotificationsEnabled
                                    }
                                    onClick={() => {
                                      const trimmed = newConvNotificationEmail
                                        .trim()
                                        .toLowerCase();
                                      if (
                                        !trimmed ||
                                        !trimmed.includes('@') ||
                                        effectiveHumanSupport.newConversationNotificationEmails.includes(
                                          trimmed
                                        )
                                      ) {
                                        return;
                                      }
                                      setHumanSupportDraft({
                                        ...effectiveHumanSupport,
                                        newConversationNotificationEmails: [
                                          ...effectiveHumanSupport.newConversationNotificationEmails,
                                          trimmed,
                                        ],
                                      });
                                      setNewConvNotificationEmail('');
                                    }}
                                    className="inline-flex items-center gap-1 bg-blue-600 text-sm text-white rounded-md px-3 py-2 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    <Plus
                                      className="h-4 w-4"
                                      aria-hidden="true"
                                    />
                                    Add
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="sticky bottom-3 z-30 mt-6 flex items-center justify-end rounded-xl border border-gray-200 bg-white/95 px-4 py-3 pr-16 shadow-lg backdrop-blur-sm sm:pr-5">
                            <button
                              type="submit"
                              disabled={savingLeadsConfig}
                              className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-500 disabled:opacity-50"
                            >
                              {savingLeadsConfig ? 'Saving...' : 'Save Changes'}
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'integrations' && (
                  <ChatbotIntegrationsView agent={agent} />
                )}

                {activeTab === 'appearance' && (
                  <ChatbotSettingsView
                    key={`${agent.id}-appearance`}
                    agent={agent}
                    onRequestDelete={() => setConfirmDeleteOpen(true)}
                    forcedSubTab="appearance"
                    onAppearanceDraftChange={setAppearanceDraft}
                  />
                )}

                {activeTab === 'localization' && (
                  <ChatbotSettingsView
                    key={`${agent.id}-localization`}
                    agent={agent}
                    onRequestDelete={() => setConfirmDeleteOpen(true)}
                    forcedSubTab="localization"
                  />
                )}

                {activeTab === 'personas' && (
                  <ChatbotSettingsView
                    key={`${agent.id}-personas`}
                    agent={agent}
                    onRequestDelete={() => setConfirmDeleteOpen(true)}
                    forcedSubTab="personas"
                  />
                )}

                {activeTab === 'prompts' && (
                  <ChatbotSettingsView
                    key={`${agent.id}-prompts`}
                    agent={agent}
                    onRequestDelete={() => setConfirmDeleteOpen(true)}
                    forcedSubTab="instructions"
                  />
                )}

                {activeTab === 'followup-prompts' && (
                  <ChatbotPromptsView
                    key={`${agent.id}-followup`}
                    agent={agent}
                    mode="followup"
                  />
                )}

                {activeTab === 'quick-prompts' && (
                  <ChatbotPromptsView
                    key={`${agent.id}-starters`}
                    agent={agent}
                    mode="starters"
                  />
                )}

                {activeTab === 'members' && <ChatbotMembersView />}

                {activeTab === 'settings' && (
                  <ChatbotSettingsView
                    key={agent.id}
                    agent={agent}
                    onRequestDelete={() => setConfirmDeleteOpen(true)}
                  />
                )}
              </>
            )}
          </div>
        </main>
        )}
      </div>

      {/* Floating Bottom-Right Interactive Chatbot Launcher */}
      {launcherAgent && activeTab !== 'logs' && (
        <FloatingChatbotLauncher key={launcherAgent.id} agent={launcherAgent} />
      )}

      <ConfirmDialog
        open={conversationDeleteIds.length > 0}
        title={
          conversationDeleteIds.length === 1
            ? 'Delete conversation?'
            : `Delete ${conversationDeleteIds.length} conversations?`
        }
        description="This permanently removes the conversation and transcript. This action cannot be undone."
        confirmLabel={
          conversationDeleteIds.length === 1
            ? 'Delete Conversation'
            : `Delete ${conversationDeleteIds.length} Conversations`
        }
        destructive
        loading={deletingConversation}
        onCancel={() => {
          if (!deletingConversation) setConversationDeleteIds([]);
        }}
        onConfirm={() => {
          if (conversationDeleteIds.length === 0 || deletingConversation) return;
          const idsToDelete = [...conversationDeleteIds];
          setDeletingConversation(true);
          void Promise.all(idsToDelete.map((id) => deleteConversationLog(id)))
            .then(() => {
              setChatDeletedIds((prev) => [
                ...prev,
                ...idsToDelete,
              ]);
              setSelectedChatIds((prev) =>
                prev.filter((id) => !idsToDelete.includes(id))
              );
              if (
                selectedCall &&
                idsToDelete.includes(selectedCall.id)
              ) {
                setSelectedCall(null);
              }
              setConversationDeleteIds([]);
              pushToast({
                title:
                  idsToDelete.length === 1
                    ? 'Conversation deleted'
                    : `${idsToDelete.length} conversations deleted`,
                variant: 'success',
              });
            })
            .catch((err) => {
              pushToast({
                title: 'Delete failed',
                description:
                  err instanceof Error
                    ? err.message
                    : 'Unable to delete the selected conversations.',
                variant: 'error',
              });
            })
            .finally(() => setDeletingConversation(false));
        }}
      />

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete AI chatbot?"
        description={
          agent
            ? `This will permanently delete "${agent.name}" and disconnect its public widget embed snippet.`
            : ''
        }
        confirmLabel={deleting ? 'Deleting...' : 'Delete Chatbot'}
        destructive
        onConfirm={handleDeleteChatbot}
        onCancel={() => setConfirmDeleteOpen(false)}
      />

      {textTutorialOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="text-tutorial-title"
          onClick={() => setTextTutorialOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-gray-200 px-6 py-4">
              <div>
                <h3
                  id="text-tutorial-title"
                  className="text-base font-semibold text-gray-950"
                >
                  How to Add Text Snippets
                </h3>
                <p className="mt-0.5 text-sm text-gray-600">
                  Best practices for training your chatbot with plain text
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTextTutorialOpen(false)}
                aria-label="Close tutorial"
                className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 px-6 py-5 text-sm leading-6 text-gray-600">
              <p>
                Use <strong>Text</strong> for quick factual reference content—such as pricing tiers, hours of operation, return policies, or common FAQs—that isn&apos;t already covered by your website links or uploaded files.
              </p>
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-xs leading-relaxed text-gray-700">
                <p className="font-semibold text-gray-900">Recommended format</p>
                <p className="mt-1">
                  Write short question-and-answer blocks or clear paragraphs separated by blank lines. Keep content up to 10,000 characters, and place tone or behavior rules under <strong>Settings</strong> instead of here.
                </p>
              </div>
            </div>
            <div className="flex justify-end border-t border-gray-200 bg-gray-50 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setTextTutorialOpen(false)}
                className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-500"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {qnaAddModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qna-add-title"
          onClick={() => {
            if (savingQna) return;
            setQnaNewQuestion('');
            setQnaNewAnswer('');
            setQnaNewMode('exact');
            setQnaNewVariants('');
            setQnaAddOrigin('manual');
            setQnaFlaggedBotReply(undefined);
            setQnaAddModalOpen(false);
          }}
        >
          <div
            className="relative w-full overflow-hidden bg-white shadow-xl mx-auto rounded-xl lg:max-w-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute right-0 top-0 pr-5 pt-5">
              <button
                type="button"
                onClick={() => {
                  if (savingQna) return;
                  setQnaNewQuestion('');
                  setQnaNewAnswer('');
                  setQnaNewMode('exact');
                  setQnaNewVariants('');
                  setQnaAddOrigin('manual');
                  setQnaFlaggedBotReply(undefined);
                  setQnaAddModalOpen(false);
                }}
                className="bg-white text-gray-400 rounded-lg hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
              >
                <span className="sr-only">Close</span>
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddCustomResponse}>
              <div className="max-h-[84vh] overflow-y-auto space-y-6 p-6 sm:p-8 lg:max-h-[90vh]">
                <div>
                  <div className="flex items-center gap-2.5">
                    <p id="qna-add-title" className="text-lg font-bold text-gray-900">
                      Add Custom Response
                    </p>
                    <span className="rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                      {qnaAddOrigin === 'marked'
                        ? 'Added from Chat History'
                        : 'Manually Added'}
                    </span>
                  </div>
                  <Link
                    href="/docs/guides/knowledge-sync"
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Add custom responses"
                    className="group inline-flex items-center gap-2.5 text-sm font-medium text-gray-500 transition-all duration-150 hover:text-gray-900 mt-1"
                  >
                    <BookOpen aria-hidden="true" className="h-5 w-5 shrink-0" />
                    <span className="inline-flex items-center gap-1">
                      Read the guide
                      <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                      <span className="sr-only">: Add custom responses (opens in a new tab)</span>
                    </span>
                  </Link>
                </div>

                {qnaFlaggedBotReply && (
                  <div className="rounded-xl border border-gray-200 bg-gray-50 p-3.5">
                    <p className="text-xs font-semibold text-gray-700">
                      Original Bot Reply from Chat History
                    </p>
                    <p className="mt-1 line-clamp-4 whitespace-pre-wrap text-xs leading-relaxed text-gray-600">
                      {qnaFlaggedBotReply}
                    </p>
                  </div>
                )}

                <div className="space-y-5">
                  <div>
                    <label
                      htmlFor="question"
                      className="block text-sm font-medium leading-6 text-gray-900"
                    >
                      Question
                    </label>
                    <div className="mt-2">
                      <textarea
                        name="question"
                        id="question"
                        aria-label="Question"
                        rows={2}
                        required
                        value={qnaNewQuestion}
                        onChange={(e) => setQnaNewQuestion(e.target.value)}
                        disabled={savingQna}
                        placeholder="What is the pricing?"
                        className="block w-full resize-y px-3 text-gray-900 caret-blue-600 shadow-sm ring-1 ring-inset ring-gray-300 rounded-xl border-0 py-2 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6"
                        spellCheck={false}
                      />
                    </div>
                  </div>



                  <div>
                    <label
                      htmlFor="answer"
                      className="block text-sm font-medium leading-6 text-gray-900"
                    >
                      Answer
                    </label>
                    <div className="mt-2">
                      <textarea
                        name="answer"
                        id="answer"
                        aria-label="Answer"
                        rows={5}
                        required
                        value={qnaNewAnswer}
                        onChange={(e) => setQnaNewAnswer(e.target.value)}
                        disabled={savingQna}
                        placeholder={
                          'Pricing depends on what plans and what frequency you choose.\nThere are currently 4 pricing plans which would cost $19/month, $49/month, $99/month, and $999/month. There are also yearly plans which you can take to get 2 months discount.'
                        }
                        className="block w-full resize-y px-3 text-gray-900 caret-blue-600 shadow-sm ring-1 ring-inset ring-gray-300 rounded-xl border-0 py-2 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6"
                        spellCheck={false}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-end">
                  <button
                    type="submit"
                    disabled={savingQna}
                    className="inline-flex w-full items-center justify-center gap-2 bg-blue-600 text-sm font-semibold text-white shadow-sm transition-all duration-150 rounded-xl px-3 py-2.5 hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50 sm:order-2 sm:w-auto"
                  >
                    <span>{savingQna ? 'Adding...' : 'Add Custom Response'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (savingQna) return;
                      setQnaNewQuestion('');
                      setQnaNewAnswer('');
                      setQnaNewMode('exact');
                      setQnaNewVariants('');
                      setQnaAddOrigin('manual');
                      setQnaFlaggedBotReply(undefined);
                      setQnaAddModalOpen(false);
                    }}
                    disabled={savingQna}
                    className="inline-flex w-full items-center justify-center gap-2 bg-white text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl px-3 py-2.5 hover:bg-gray-50 disabled:opacity-50 sm:order-1 sm:w-auto"
                  >
                    Discard
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {qnaTutorialOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qna-tutorial-title"
          onClick={() => setQnaTutorialOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-gray-200 px-6 py-4">
              <div>
                <h3
                  id="qna-tutorial-title"
                  className="text-base font-semibold text-gray-950"
                >
                  How Custom Responses Work
                </h3>
                <p className="mt-0.5 text-sm text-gray-600">
                  Fine-tune specific Q&amp;A answers for your chatbot
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQnaTutorialOpen(false)}
                aria-label="Close tutorial"
                className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 px-6 py-5 text-sm leading-6 text-gray-600">
              <p>
                <strong>Custom Responses</strong> let you define exact answers to high-priority questions—or correct answers flagged from downvoted chats and conversation history.
              </p>
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-xs leading-relaxed text-gray-700">
                <p className="font-semibold text-gray-900">Tips for great Q&amp;A entries</p>
                <p className="mt-1">
                  Write the question naturally as a visitor would ask it, then provide a complete, self-contained answer. Saved responses are immediately indexed into your chatbot&apos;s knowledge base.
                </p>
              </div>
            </div>
            <div className="flex justify-end border-t border-gray-200 bg-gray-50 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setQnaTutorialOpen(false)}
                className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-500"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {viewingLead && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lead-details-title"
          onClick={() => setViewingLead(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-gray-200 px-6 py-5">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-50 text-lg font-bold text-blue-600">
                  {getLeadAvatarInitials(viewingLead.visitorName)}
                </div>
                <div className="min-w-0">
                  <h3
                    id="lead-details-title"
                    className="truncate text-lg font-semibold text-gray-900"
                  >
                    {viewingLead.visitorName}
                  </h3>
                  <p className="truncate text-sm text-gray-600">
                    {viewingLead.visitorEmail}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingLead(null)}
                aria-label="Close lead details"
                className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 px-6 py-5 text-sm">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                    <Mail className="h-3.5 w-3.5" />
                    Email
                  </p>
                  <p className="mt-1 truncate font-medium text-gray-900">
                    {viewingLead.visitorEmail || '—'}
                  </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                    <Phone className="h-3.5 w-3.5" />
                    Phone
                  </p>
                  <p className="mt-1 truncate font-medium text-gray-900">
                    {viewingLead.visitorPhone || '—'}
                  </p>
                </div>

                {viewingLead.company && (
                  <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3">
                    <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                      <Building2 className="h-3.5 w-3.5" />
                      Company
                    </p>
                    <p className="mt-1 truncate font-medium text-gray-900">
                      {viewingLead.company}
                    </p>
                  </div>
                )}

                <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                    <Calendar className="h-3.5 w-3.5" />
                    Captured At
                  </p>
                  <p className="mt-1 font-medium text-gray-900">
                    {formatLeadFullTimestamp(
                      viewingLead.createdAtMs,
                      viewingLead.createdAt
                    )}
                  </p>
                </div>
              </div>

              <div>
                <label
                  htmlFor="viewing-lead-status"
                  className="block text-xs font-medium text-gray-500"
                >
                  Lead Status
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <select
                    id="viewing-lead-status"
                    value={viewingLead.status}
                    onChange={async (e) => {
                      const nextStatus = e.target.value as LeadStatus;
                      setViewingLead({ ...viewingLead, status: nextStatus });
                      await updateLeadStatus(viewingLead.id, nextStatus).catch(
                        () => {}
                      );
                    }}
                    className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                  >
                    <option value="New">New</option>
                    <option value="Contacted">Contacted</option>
                    <option value="Qualified">Qualified</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => void handleToggleLeadStar(viewingLead)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      viewingLead.starred
                        ? 'border-amber-200 bg-amber-50 text-amber-700'
                        : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <Star
                      className={`h-3.5 w-3.5 ${
                        viewingLead.starred ? 'fill-amber-400 text-amber-500' : ''
                      }`}
                    />
                    <span>{viewingLead.starred ? 'Important' : 'Star'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleLeadArchive(viewingLead)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      viewingLead.archived
                        ? 'border-blue-200 bg-blue-50 text-blue-700'
                        : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <Archive className="h-3.5 w-3.5" />
                    <span>{viewingLead.archived ? 'Archived' : 'Archive'}</span>
                  </button>
                </div>
              </div>

              {viewingLead.inquirySummary && (
                <div className="rounded-xl border border-gray-200 bg-gray-50 p-3.5">
                  <p className="text-xs font-medium text-gray-500">
                    Submitted Details &amp; Summary
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-gray-800">
                    {viewingLead.inquirySummary}
                  </p>
                </div>
              )}

              {viewingLead.sourcePageUrl && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5">
                  <div className="flex min-w-0 items-center gap-2 text-xs text-gray-600">
                    <Globe className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                    <span className="truncate">{viewingLead.sourcePageUrl}</span>
                  </div>
                  <a
                    href={viewingLead.sourcePageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                  >
                    <span>Open</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-gray-200 bg-gray-50 px-6 py-3.5">
              <button
                type="button"
                onClick={() => handleShowLeadConversations(viewingLead)}
                className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 shadow-xs transition-colors hover:bg-gray-50"
              >
                <MessageSquare className="h-4 w-4 text-gray-500" />
                <span>Show Conversations</span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = viewingLead;
                    setViewingLead(null);
                    setDeletingLeadTarget(target);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewingLead(null)}
                  className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-500"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deletingLeadTarget)}
        title="Delete Lead"
        description={`Are you sure you want to delete ${deletingLeadTarget?.visitorName || 'this lead'}? This action cannot be undone.`}
        confirmLabel="Delete Lead"
        destructive
        loading={deletingLeadAction}
        onCancel={() => {
          if (!deletingLeadAction) setDeletingLeadTarget(null);
        }}
        onConfirm={() => void handleConfirmDeleteLead()}
      />
    </div>
  );
}
