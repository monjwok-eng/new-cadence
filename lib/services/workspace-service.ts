import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  setDoc,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { User } from 'firebase/auth';
import { DEFAULT_CHATBOT_MODEL_ID } from '@/lib/chatbot-models';
import { isCustomResponseItem } from '@/lib/custom-responses';
import {
  filterProductsForAgent,
  formatProductKnowledgeItem,
} from '@/lib/product-knowledge';
import { db, storage } from '@/lib/firebase';
import { handleFirestoreError, OperationType } from '@/lib/firestore-errors';
import {
  ActionHeaderEntry,
  AgentAction,
  AgentActionType,
  AgentIntegration,
  AgentPersonality,
  AgentStatus,
  AgentWidget,
  ApiKeyItem,
  BillingCycle,
  CallRecord,
  ChatbotWidgetConfig,
  ConversationMeta,
  EscalationSession,
  EscalationStatus,
  FeedbackQueueStatus,
  FeedbackVoteValue,
  HumanChatMessage,
  KnowledgeSource,
  Lead,
  LeadStatus,
  OnboardingData,
  PlanTier,
  Product,
  PromptButtonItem,
  PublicWidgetFeedback,
  TeamMember,
  UserProfile,
  VoiceAgent,
  WidgetNamedExample,
  WidgetPosition,
  WidgetSchemaField,
  WidgetSchemaFieldType,
  WidgetTheme,
  Workspace,
  WorkspaceRole,
} from '@/lib/types';

function serializeWidgetConfig(config?: ChatbotWidgetConfig): string {
  if (!config) return '';
  const clean: ChatbotWidgetConfig = {
    tooltip: config.tooltip ? sanitizeText(config.tooltip, 400) : undefined,
    placeholderText: config.placeholderText
      ? sanitizeText(config.placeholderText, 120)
      : undefined,
    brandColor: config.brandColor ? sanitizeText(config.brandColor, 20) : undefined,
    brandTextColor: config.brandTextColor
      ? sanitizeText(config.brandTextColor, 20)
      : undefined,
    iconBackgroundColor: config.iconBackgroundColor
      ? sanitizeText(config.iconBackgroundColor, 20)
      : undefined,
    iconBackgroundTransparent: Boolean(config.iconBackgroundTransparent),
    customIconSrc: undefined,
    bubbleIconSrc: undefined,
    botIconSrc: sanitizeIconSrc(config.botIconSrc),
    agentIconSrc: sanitizeIconSrc(config.agentIconSrc),
    personIconSrc: sanitizeIconSrc(config.personIconSrc),
    linkColor: config.linkColor ? sanitizeText(config.linkColor, 20) : undefined,
    fontSize:
      typeof config.fontSize === 'number' && Number.isFinite(config.fontSize)
        ? Math.min(28, Math.max(10, Math.round(config.fontSize)))
        : undefined,
    height:
      typeof config.height === 'number' && Number.isFinite(config.height)
        ? Math.min(100, Math.max(20, Math.round(config.height)))
        : undefined,
    externalLinkUrl: config.externalLinkUrl
      ? sanitizeText(config.externalLinkUrl, 400)
      : undefined,
    hideSources: Boolean(config.hideSources),
    hideTooltip: Boolean(config.hideTooltip),
    hideFeedbackButtons: Boolean(config.hideFeedbackButtons),
    hideBottomNavigation: Boolean(config.hideBottomNavigation),
    showMessagesTabForAnonymous: Boolean(config.showMessagesTabForAnonymous),
    hideRefreshButton: Boolean(config.hideRefreshButton),
    hideExpandButton: Boolean(config.hideExpandButton),
    hideHomePage: Boolean(config.hideHomePage),
    rtl: Boolean(config.rtl),
    stayOnHomeIfNoThread: Boolean(config.stayOnHomeIfNoThread),
    requireTermsAcceptance: Boolean(config.requireTermsAcceptance),
    disclaimerText: config.disclaimerText
      ? sanitizeText(config.disclaimerText, 500)
      : undefined,
    enableDarkMode: Boolean(config.enableDarkMode),
    autoOpenChatWindowInDesktop:
      config.autoOpenChatWindowInDesktop === 'ALWAYS_OPEN_WITH_DELAY'
        ? 'ALWAYS_OPEN_WITH_DELAY'
        : 'DONT_OPEN',
    autoOpenChatWindowDelayInDesktop:
      typeof config.autoOpenChatWindowDelayInDesktop === 'number' &&
      Number.isFinite(config.autoOpenChatWindowDelayInDesktop)
        ? Math.max(0, Math.min(300, Math.round(config.autoOpenChatWindowDelayInDesktop)))
        : 5,
    autoOpenChatWindowInMobile:
      config.autoOpenChatWindowInMobile === 'ALWAYS_OPEN_WITH_DELAY'
        ? 'ALWAYS_OPEN_WITH_DELAY'
        : 'DONT_OPEN',
    autoOpenChatWindowDelayInMobile:
      typeof config.autoOpenChatWindowDelayInMobile === 'number' &&
      Number.isFinite(config.autoOpenChatWindowDelayInMobile)
        ? Math.max(0, Math.min(300, Math.round(config.autoOpenChatWindowDelayInMobile)))
        : 5,
    distanceFromBottom:
      typeof config.distanceFromBottom === 'number' &&
      Number.isFinite(config.distanceFromBottom)
        ? Math.max(0, Math.min(200, Math.round(config.distanceFromBottom)))
        : 16,
    distanceFromBottomInMobile:
      typeof config.distanceFromBottomInMobile === 'number' &&
      Number.isFinite(config.distanceFromBottomInMobile)
        ? Math.max(0, Math.min(200, Math.round(config.distanceFromBottomInMobile)))
        : undefined,
    horizontalDistance:
      typeof config.horizontalDistance === 'number' &&
      Number.isFinite(config.horizontalDistance)
        ? Math.max(0, Math.min(200, Math.round(config.horizontalDistance)))
        : 16,
    horizontalDistanceInMobile:
      typeof config.horizontalDistanceInMobile === 'number' &&
      Number.isFinite(config.horizontalDistanceInMobile)
        ? Math.max(0, Math.min(200, Math.round(config.horizontalDistanceInMobile)))
        : undefined,
    iconSize: config.iconSize || 'SMALL',
    iconPosition: config.iconPosition === 'LEFT' ? 'LEFT' : 'RIGHT',
    iconShape: config.iconShape === 'SQUARE' ? 'SQUARE' : 'CIRCLE',
    chatMode:
      config.chatMode && ['AGENT', 'AI', 'SCHEDULE', 'CHOICE'].includes(config.chatMode)
        ? config.chatMode
        : 'AI',
    personaId: config.personaId ? sanitizeText(config.personaId, 48) : undefined,
    customPersona:
      config.customPersona &&
      (config.customPersona.name?.trim() || config.customPersona.instructions?.trim())
        ? {
            name: sanitizeText(config.customPersona.name || 'Custom Persona', 80),
            ...(config.customPersona.tone
              ? { tone: sanitizeText(config.customPersona.tone, 100) }
              : {}),
            instructions: sanitizeText(config.customPersona.instructions || '', 800),
          }
        : undefined,
    fallbackMessage: config.fallbackMessage
      ? sanitizeText(config.fallbackMessage, 400)
      : undefined,
    promptId: config.promptId ? sanitizeText(config.promptId, 60) : undefined,
    workingHours: config.workingHours
      ? {
          enabled: Boolean(config.workingHours.enabled),
          timezone: sanitizeText(
            config.workingHours.timezone || 'America/Los_Angeles',
            80
          ),
          days: {
            mon: Array.isArray(config.workingHours.days?.mon)
              ? config.workingHours.days.mon.slice(0, 4).map((s) => ({
                  start: sanitizeText(s.start, 5),
                  end: sanitizeText(s.end, 5),
                }))
              : [],
            tue: Array.isArray(config.workingHours.days?.tue)
              ? config.workingHours.days.tue.slice(0, 4).map((s) => ({
                  start: sanitizeText(s.start, 5),
                  end: sanitizeText(s.end, 5),
                }))
              : [],
            wed: Array.isArray(config.workingHours.days?.wed)
              ? config.workingHours.days.wed.slice(0, 4).map((s) => ({
                  start: sanitizeText(s.start, 5),
                  end: sanitizeText(s.end, 5),
                }))
              : [],
            thu: Array.isArray(config.workingHours.days?.thu)
              ? config.workingHours.days.thu.slice(0, 4).map((s) => ({
                  start: sanitizeText(s.start, 5),
                  end: sanitizeText(s.end, 5),
                }))
              : [],
            fri: Array.isArray(config.workingHours.days?.fri)
              ? config.workingHours.days.fri.slice(0, 4).map((s) => ({
                  start: sanitizeText(s.start, 5),
                  end: sanitizeText(s.end, 5),
                }))
              : [],
            sat: Array.isArray(config.workingHours.days?.sat)
              ? config.workingHours.days.sat.slice(0, 4).map((s) => ({
                  start: sanitizeText(s.start, 5),
                  end: sanitizeText(s.end, 5),
                }))
              : [],
            sun: Array.isArray(config.workingHours.days?.sun)
              ? config.workingHours.days.sun.slice(0, 4).map((s) => ({
                  start: sanitizeText(s.start, 5),
                  end: sanitizeText(s.end, 5),
                }))
              : [],
          },
          outsideHours: config.workingHours.outsideHours === 'AGENT' ? 'AGENT' : 'AI',
          awayMessage: config.workingHours.awayMessage
            ? sanitizeText(config.workingHours.awayMessage, 800)
            : null,
          liveMessage: config.workingHours.liveMessage
            ? sanitizeText(config.workingHours.liveMessage, 800)
            : null,
        }
      : undefined,
    teamHoursOn: Boolean(config.teamHoursOn),
    humanSupportEnabled: Boolean(config.humanSupportEnabled),
    visitorChoiceQuestion: config.visitorChoiceQuestion
      ? sanitizeText(config.visitorChoiceQuestion, 600)
      : undefined,
    visitorChoiceAiLabel: config.visitorChoiceAiLabel
      ? sanitizeText(config.visitorChoiceAiLabel, 20)
      : undefined,
    visitorChoicePersonLabel: config.visitorChoicePersonLabel
      ? sanitizeText(config.visitorChoicePersonLabel, 20)
      : undefined,
    supportEmail: config.supportEmail
      ? sanitizeText(config.supportEmail, 160)
      : undefined,
    excludedPaths: Array.isArray(config.excludedPaths)
      ? config.excludedPaths
          .map((p) => sanitizeText(String(p), 160))
          .filter(Boolean)
          .slice(0, 20)
      : undefined,
    disableSmartFollowUpPrompts: Boolean(config.disableSmartFollowUpPrompts),
    smartFollowUpPromptsCount:
      typeof config.smartFollowUpPromptsCount === 'number' &&
      Number.isFinite(config.smartFollowUpPromptsCount)
        ? Math.max(1, Math.min(5, Math.round(config.smartFollowUpPromptsCount)))
        : 3,
    quickPrompts: Array.isArray(config.quickPrompts)
      ? config.quickPrompts
          .map((p) => sanitizeText(String(p), 120))
          .filter(Boolean)
          .slice(0, 12)
      : undefined,
    customFollowUpPrompts: Array.isArray(config.customFollowUpPrompts)
      ? config.customFollowUpPrompts
          .map((p) => sanitizeText(String(p), 120))
          .filter(Boolean)
          .slice(0, 12)
      : undefined,
    starterButtons: Array.isArray(config.starterButtons)
      ? config.starterButtons
          .map((btn, idx): PromptButtonItem | null => {
            const label = sanitizeText(String(btn?.label || ''), 80);
            if (!label) return null;
            const actionType =
              btn?.actionType === 'link' || btn?.actionType === 'escalate'
                ? btn.actionType
                : 'message';
            const value = sanitizeText(String(btn?.value || label), 300) || label;
            const pages = Array.isArray(btn?.pages)
              ? btn.pages
                  .map((p) => sanitizeText(String(p), 80))
                  .filter(Boolean)
                  .slice(0, 8)
              : undefined;
            return {
              id: sanitizeText(String(btn?.id || `st_${idx}`), 40) || `st_${idx}`,
              label,
              actionType,
              value,
              ...(pages && pages.length > 0 ? { pages } : {}),
            };
          })
          .filter((b): b is PromptButtonItem => b !== null)
          .slice(0, 12)
      : undefined,
    followupButtons: Array.isArray(config.followupButtons)
      ? config.followupButtons
          .map((btn, idx): PromptButtonItem | null => {
            const label = sanitizeText(String(btn?.label || ''), 80);
            if (!label) return null;
            const actionType =
              btn?.actionType === 'link' || btn?.actionType === 'escalate'
                ? btn.actionType
                : 'message';
            const value = sanitizeText(String(btn?.value || label), 300) || label;
            return {
              id: sanitizeText(String(btn?.id || `fu_${idx}`), 40) || `fu_${idx}`,
              label,
              actionType,
              value,
            };
          })
          .filter((b): b is PromptButtonItem => b !== null)
          .slice(0, 12)
      : undefined,
    leadCollection: config.leadCollection
      ? {
          nameField:
            config.leadCollection.nameField === 'optional' ||
            config.leadCollection.nameField === 'off'
              ? config.leadCollection.nameField
              : 'required',
          emailField:
            config.leadCollection.emailField === 'optional' ||
            config.leadCollection.emailField === 'off'
              ? config.leadCollection.emailField
              : 'required',
          phoneField:
            config.leadCollection.phoneField === 'required' ||
            config.leadCollection.phoneField === 'optional'
              ? config.leadCollection.phoneField
              : 'off',
          preChatCollect:
            config.leadCollection.preChatCollect === 'MANDATORY' ||
            config.leadCollection.preChatCollect === 'OPTIONAL'
              ? config.leadCollection.preChatCollect
              : 'DO_NOT_COLLECT',
          industryTemplate: config.leadCollection.industryTemplate
            ? sanitizeText(config.leadCollection.industryTemplate, 40)
            : undefined,
          trigger:
            config.leadCollection.trigger === 'after_x_messages' ||
            config.leadCollection.trigger === 'unable_to_answer'
              ? config.leadCollection.trigger
              : 'intent',
          messageCountTrigger:
            typeof config.leadCollection.messageCountTrigger === 'number' &&
            Number.isFinite(config.leadCollection.messageCountTrigger)
              ? Math.max(1, Math.min(20, Math.round(config.leadCollection.messageCountTrigger)))
              : 1,
          customTriggerKeywords: config.leadCollection.customTriggerKeywords
            ? sanitizeText(config.leadCollection.customTriggerKeywords, 240)
            : undefined,
          customFields: Array.isArray(config.leadCollection.customFields)
            ? (() => {
                const seenKeys = new Set<string>();
                return config.leadCollection.customFields
                  .filter((f) => f && typeof f.label === 'string' && f.label.trim())
                  .filter((f) => {
                    const norm = f.label.trim().toLowerCase();
                    const key = /^(name|full\s*name|your\s*name|first\s*name|visitor\s*name)$/i.test(norm)
                      ? 'canonical_name'
                      : f.type === 'email' || /^(email|email\s*address|e-mail)$/i.test(norm)
                        ? 'canonical_email'
                        : f.type === 'phone' || /^(phone|phone\s*number|mobile|telephone|cell)$/i.test(norm)
                          ? 'canonical_phone'
                          : norm;
                    if (seenKeys.has(key)) return false;
                    seenKeys.add(key);
                    return true;
                  })
                  .slice(0, 8)
                  .map((f, idx) => ({
                    id: sanitizeText(String(f.id || `cf_${idx}`), 40) || `cf_${idx}`,
                    label: sanitizeText(f.label, 80),
                    type:
                      f.type === 'email' || f.type === 'phone' || f.type === 'textarea'
                        ? f.type
                        : ('text' as const),
                    required: Boolean(f.required),
                  }));
              })()
            : undefined,
          bookingEnabled: Boolean(config.leadCollection.bookingEnabled),
          bookingLink: config.leadCollection.bookingLink
            ? sanitizeText(config.leadCollection.bookingLink, 240)
            : undefined,
          ...(typeof config.leadCollection.calendlyConnected === 'boolean'
            ? { calendlyConnected: config.leadCollection.calendlyConnected }
            : {}),
          ...(config.leadCollection.calendlyEventTypeName
            ? {
                calendlyEventTypeName: sanitizeText(
                  config.leadCollection.calendlyEventTypeName,
                  100
                ),
              }
            : {}),
          ...(typeof config.leadCollection.calendlyEventTypeDuration === 'number' &&
          Number.isFinite(config.leadCollection.calendlyEventTypeDuration) &&
          config.leadCollection.calendlyEventTypeDuration > 0
            ? {
                calendlyEventTypeDuration: Math.min(
                  480,
                  Math.round(config.leadCollection.calendlyEventTypeDuration)
                ),
              }
            : {}),
          notificationsEnabled: config.leadCollection.notificationsEnabled !== false,
          notifyEverySubmission: Boolean(config.leadCollection.notifyEverySubmission),
          notificationEmails: Array.isArray(config.leadCollection.notificationEmails)
            ? config.leadCollection.notificationEmails
                .map((e) => sanitizeText(String(e), 120))
                .filter(Boolean)
                .slice(0, 5)
            : undefined,
          autoEscalate: Boolean(config.leadCollection.autoEscalate),
        }
      : undefined,
    humanSupport: config.humanSupport
      ? {
          showEscalationButtons: Boolean(config.humanSupport.showEscalationButtons),
          replaceOtherSuggestions: Boolean(config.humanSupport.replaceOtherSuggestions),
          positiveFeedbackPrompt: config.humanSupport.positiveFeedbackPrompt
            ? sanitizeText(config.humanSupport.positiveFeedbackPrompt, 80)
            : undefined,
          requestHumanSupportPrompt: config.humanSupport.requestHumanSupportPrompt
            ? sanitizeText(config.humanSupport.requestHumanSupportPrompt, 80)
            : undefined,
          humanSupportConfirmationMessage: config.humanSupport.humanSupportConfirmationMessage
            ? sanitizeText(config.humanSupport.humanSupportConfirmationMessage, 280)
            : undefined,
          escalationPolicy: config.humanSupport.escalationPolicy
            ? sanitizeText(config.humanSupport.escalationPolicy, 400)
            : undefined,
          escalationNotificationsEnabled: Boolean(
            config.humanSupport.escalationNotificationsEnabled
          ),
          escalationEmails: Array.isArray(config.humanSupport.escalationEmails)
            ? config.humanSupport.escalationEmails
                .map((e) => sanitizeText(String(e), 120))
                .filter(Boolean)
                .slice(0, 5)
            : undefined,
          newConversationNotificationsEnabled: Boolean(
            config.humanSupport.newConversationNotificationsEnabled
          ),
          newConversationNotificationEmails: Array.isArray(
            config.humanSupport.newConversationNotificationEmails
          )
            ? config.humanSupport.newConversationNotificationEmails
                .map((e) => sanitizeText(String(e), 120))
                .filter(Boolean)
                .slice(0, 5)
            : undefined,
        }
      : undefined,
    enablePageContextAwareness: Boolean(config.enablePageContextAwareness),
    emailConversationToVisitor: Boolean(config.emailConversationToVisitor),
    gptModel: DEFAULT_CHATBOT_MODEL_ID,
    rateLimitThreadEnabled: Boolean(config.rateLimitThreadEnabled),
    rateLimitThreadMaxMessages:
      typeof config.rateLimitThreadMaxMessages === 'number' &&
      Number.isFinite(config.rateLimitThreadMaxMessages)
        ? Math.max(1, Math.min(1000, Math.round(config.rateLimitThreadMaxMessages)))
        : 20,
    ...(config.googleChatProjectNumber &&
    /^\d{6,20}$/.test(config.googleChatProjectNumber.trim())
      ? { googleChatProjectNumber: config.googleChatProjectNumber.trim() }
      : {}),
    ...(config.locale && config.locale.trim() && config.locale.trim() !== 'en-US'
      ? { locale: sanitizeText(config.locale, 20) }
      : {}),
    ...(() => {
      const m = config.multilingual;
      if (!m) return {};
      const defaultLang = m.default ? sanitizeText(m.default, 12) : 'en';
      const supported = Array.isArray(m.supported)
        ? Array.from(
            new Set([
              defaultLang,
              ...m.supported.map((l) => sanitizeText(String(l), 12)).filter(Boolean),
            ])
          ).slice(0, 19)
        : [defaultLang];
      const cleanOverrides: Record<string, {
        tooltip?: string;
        welcomeMessage?: string;
        placeholderText?: string;
        fallbackMessage?: string;
      }> = {};
      if (m.overrides && typeof m.overrides === 'object') {
        for (const [code, val] of Object.entries(m.overrides)) {
          const safeCode = sanitizeText(code, 12);
          if (!safeCode || safeCode === defaultLang || !val || typeof val !== 'object') continue;
          const entry: {
            tooltip?: string;
            welcomeMessage?: string;
            placeholderText?: string;
            fallbackMessage?: string;
          } = {};
          if (typeof val.tooltip === 'string' && val.tooltip.trim()) {
            entry.tooltip = sanitizeText(val.tooltip, 240);
          }
          if (typeof val.welcomeMessage === 'string' && val.welcomeMessage.trim()) {
            entry.welcomeMessage = sanitizeText(val.welcomeMessage, 400);
          }
          if (typeof val.placeholderText === 'string' && val.placeholderText.trim()) {
            entry.placeholderText = sanitizeText(val.placeholderText, 120);
          }
          if (typeof val.fallbackMessage === 'string' && val.fallbackMessage.trim()) {
            entry.fallbackMessage = sanitizeText(val.fallbackMessage, 400);
          }
          if (Object.keys(entry).length > 0) {
            cleanOverrides[safeCode] = entry;
          }
        }
      }
      const hasNonDefault =
        defaultLang !== 'en' ||
        supported.length > 1 ||
        Object.keys(cleanOverrides).length > 0;
      if (!hasNonDefault) return {};
      return {
        multilingual: {
          default: defaultLang,
          supported,
          ...(Object.keys(cleanOverrides).length > 0 ? { overrides: cleanOverrides } : {}),
        },
      };
    })(),
    ...(() => {
      const compact = <T extends Record<string, unknown>>(
        obj: T | undefined,
        maxLen = 300
      ): Partial<Record<keyof T, string>> | undefined => {
        if (!obj || typeof obj !== 'object') return undefined;
        const out: Partial<Record<keyof T, string>> = {};
        for (const [k, v] of Object.entries(obj)) {
          if (typeof v === 'string' && v.trim()) {
            out[k as keyof T] = sanitizeText(v, maxLen);
          }
        }
        return Object.keys(out).length > 0 ? out : undefined;
      };
      const chatHome = compact(config.chatHome, 120);
      const chatMessages = compact(config.chatMessages, 200);
      const chatMessage = compact(config.chatMessage, 280);
      const chatTopMenu = compact(config.chatTopMenu, 120);
      const chatAccount = compact(config.chatAccount, 200);
      const leadForm = compact(config.leadForm, 280);
      return {
        ...(chatHome ? { chatHome } : {}),
        ...(chatMessages ? { chatMessages } : {}),
        ...(chatMessage ? { chatMessage } : {}),
        ...(chatTopMenu ? { chatTopMenu } : {}),
        ...(chatAccount ? { chatAccount } : {}),
        ...(leadForm ? { leadForm } : {}),
      };
    })(),
    blockedIps: Array.isArray(config.blockedIps)
      ? Array.from(
          new Set(
            config.blockedIps
              .map((ip) => sanitizeText(String(ip), 80))
              .filter(Boolean)
          )
        ).slice(0, 100)
      : undefined,
  };
  let json = JSON.stringify(clean);
  if (json.length > 4000 && clean.workingHours) {
    clean.workingHours.awayMessage = clean.workingHours.awayMessage
      ? clean.workingHours.awayMessage.slice(0, 300)
      : null;
    clean.workingHours.liveMessage = clean.workingHours.liveMessage
      ? clean.workingHours.liveMessage.slice(0, 300)
      : null;
    if (clean.visitorChoiceQuestion) {
      clean.visitorChoiceQuestion = clean.visitorChoiceQuestion.slice(0, 300);
    }
    json = JSON.stringify(clean);
  }
  if (json.length > 4000 && clean.humanSupport?.escalationPolicy) {
    clean.humanSupport.escalationPolicy = clean.humanSupport.escalationPolicy.slice(0, 180);
    json = JSON.stringify(clean);
  }
  if (json.length > 4000 && clean.customPersona?.instructions) {
    clean.customPersona.instructions = clean.customPersona.instructions.slice(0, 400);
    json = JSON.stringify(clean);
  }
  if (json.length > 4000 && clean.leadCollection?.customFields) {
    clean.leadCollection.customFields = clean.leadCollection.customFields.slice(0, 3);
    json = JSON.stringify(clean);
  }
  if (json.length > 4000) {
    throw new Error('Widget configuration or uploaded icons are too large to save together. Remove one icon or use smaller images.');
  }
  return json;
}

function parseWidgetConfig(raw: unknown): ChatbotWidgetConfig | undefined {
  if (typeof raw !== 'string' || !raw.trim()) return undefined;
  try {
    const parsed = JSON.parse(raw) as ChatbotWidgetConfig;
    return parsed && typeof parsed === 'object' ? parsed : undefined;
  } catch {
    return undefined;
  }
}

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB
const MAX_FIRESTORE_FILE_SIZE_BYTES = 10485760; // Matches live firestore.rules <= 10485760 constraint
const STORAGE_SUPPORTED_EXTENSIONS = ['.pdf', '.txt', '.md', '.docx'];
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'text/plain',
  'text/markdown',
  'text/csv',
  'text/html',
  'text/xml',
  'application/json',
  'application/rtf',
  'text/rtf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);
const ALLOWED_EXTENSIONS = [
  '.pdf',
  '.txt',
  '.md',
  '.docx',
  '.pptx',
  '.xlsx',
  '.csv',
  '.tsv',
  '.doc',
  '.json',
  '.html',
  '.htm',
  '.xml',
  '.rtf',
  '.yaml',
  '.yml',
  '.log',
];

export function sanitizeIconSrc(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 3500) return undefined;
  if (
    /^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+$/i.test(trimmed) ||
    /^https?:\/\//i.test(trimmed) ||
    /^\//.test(trimmed)
  ) {
    return trimmed;
  }
  return undefined;
}

export function sanitizeText(value: string, maxLength: number): string {
  const cleaned = value.replace(/[<>]/g, '').trim().slice(0, maxLength);
  if (typeof TextEncoder === 'undefined') return cleaned;
  const encoder = new TextEncoder();
  if (encoder.encode(cleaned).length <= maxLength) return cleaned;
  let lo = 0;
  let hi = cleaned.length;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (encoder.encode(cleaned.slice(0, mid)).length <= maxLength) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return cleaned.slice(0, lo).trim();
}

export function formatTimestamp(ts: unknown): string {
  if (!ts) return 'Just now';
  if (ts instanceof Timestamp) {
    return ts.toDate().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
  if (typeof ts === 'string') return ts;
  return 'Just now';
}

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function ensureUserOnboarding(
  firebaseUser: User,
  preferredName?: string,
  preferredWorkspaceName?: string
): Promise<{ profile: UserProfile; defaultWorkspaceId: string }> {
  const uid = firebaseUser.uid;
  const userRef = doc(db, 'users', uid);

  let existingProfile: UserProfile | null = null;
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const d = snap.data();
      existingProfile = {
        id: d.id,
        fullName: d.fullName,
        email: d.email,
        avatarUrl: d.avatarUrl || '',
        roleTitle: d.roleTitle || 'Workspace Owner',
        initials: makeInitials(d.fullName || 'User'),
        onboardingCompleted:
          typeof d.onboardingCompleted === 'boolean' ? d.onboardingCompleted : true,
        planSelected:
          typeof d.planSelected === 'boolean' ? d.planSelected : true,
        selectedPlan: d.selectedPlan as PlanTier | undefined,
        billingCycle: d.billingCycle as BillingCycle | undefined,
        onboardingData: d.onboardingData as OnboardingData | undefined,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  const membershipsRef = collection(db, 'users', uid, 'memberships');
  let firstWorkspaceId = '';
  try {
    const memSnap = await getDocs(query(membershipsRef, where('userId', '==', uid)));
    if (!memSnap.empty) {
      firstWorkspaceId = memSnap.docs[0].data().workspaceId as string;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/memberships`);
  }

  const displayName = sanitizeText(
    preferredName ||
      firebaseUser.displayName ||
      firebaseUser.email?.split('@')[0] ||
      'Account Owner',
    120
  );
  const email = sanitizeText(firebaseUser.email || '', 200);

  if (existingProfile && firstWorkspaceId) {
    return { profile: existingProfile, defaultWorkspaceId: firstWorkspaceId };
  }

  const batch = writeBatch(db);
  const now = serverTimestamp();

  if (!existingProfile) {
    const profilePayload: Record<string, unknown> = {
      id: uid,
      fullName: displayName,
      email,
      roleTitle: 'Workspace Owner',
      onboardingCompleted: false,
      planSelected: false,
      createdAt: now,
      updatedAt: now,
    };
    if (firebaseUser.photoURL) {
      profilePayload.avatarUrl = sanitizeText(firebaseUser.photoURL, 500);
    }
    batch.set(userRef, profilePayload);
    existingProfile = {
      id: uid,
      fullName: displayName,
      email,
      avatarUrl: firebaseUser.photoURL || '',
      roleTitle: 'Workspace Owner',
      initials: makeInitials(displayName),
      onboardingCompleted: false,
      planSelected: false,
    };
  }

  if (!firstWorkspaceId) {
    const wsId = `ws_${uid.slice(0, 10)}_${Math.random().toString(36).slice(2, 6)}`;
    const wsName = sanitizeText(
      preferredWorkspaceName || `${displayName.split(' ')[0]}'s Workspace`,
      120
    );

    batch.set(doc(db, 'workspaces', wsId), {
      id: wsId,
      name: wsName,
      industry: 'General Business',
      timezone: 'America/New_York',
      ownerId: uid,
      planName: 'Starter',
      subscriptionStatus: 'active',
      memberUids: [uid],
      createdAt: now,
      updatedAt: now,
    });

    batch.set(doc(db, 'workspaces', wsId, 'members', uid), {
      id: uid,
      workspaceId: wsId,
      workspaceOwnerId: uid,
      memberUids: [uid],
      userId: uid,
      fullName: displayName,
      email,
      role: 'owner',
      status: 'Active',
      createdAt: now,
      updatedAt: now,
    });

    batch.set(doc(db, 'users', uid, 'memberships', wsId), {
      workspaceId: wsId,
      userId: uid,
      role: 'owner',
      workspaceName: wsName,
      createdAt: now,
    });

    batch.set(doc(db, 'workspaces', wsId, 'subscriptions', wsId), {
      id: wsId,
      workspaceId: wsId,
      workspaceOwnerId: uid,
      memberUids: [uid],
      planName: 'Starter',
      subscriptionStatus: 'active',
      billingProvider: 'none',
      currentPeriodStart: now,
      currentPeriodEnd: now,
      createdAt: now,
    });

    firstWorkspaceId = wsId;
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `onboarding/${uid}`);
  }

  return { profile: existingProfile, defaultWorkspaceId: firstWorkspaceId };
}

export function subscribeUserWorkspaces(
  uid: string,
  onData: (workspaces: Workspace[]) => void
) {
  const q = query(
    collection(db, 'workspaces'),
    where('memberUids', 'array-contains', uid)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Workspace[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          name: data.name,
          industry: data.industry || 'General Business',
          timezone: data.timezone || 'America/New_York',
          ownerId: data.ownerId,
          planName: data.planName || 'Starter',
          subscriptionStatus: data.subscriptionStatus || 'active',
          memberUids: Array.isArray(data.memberUids) ? data.memberUids : [uid],
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'workspaces');
    }
  );
}

export function subscribeWorkspaceAgents(
  workspaceId: string,
  uid: string,
  onData: (agents: VoiceAgent[]) => void
) {
  const path = `workspaces/${workspaceId}/voice_agents`;
  const q = query(
    collection(db, path),
    where('workspaceId', '==', workspaceId),
    where('memberUids', 'array-contains', uid)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: VoiceAgent[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          workspaceId: data.workspaceId,
          workspaceOwnerId: data.workspaceOwnerId,
          memberUids: data.memberUids || [uid],
          createdBy: data.createdBy,
          name: data.name,
          businessName: data.businessName,
          description: data.description,
          personality: data.personality as AgentPersonality,
          customInstructions: data.customInstructions,
          voiceId: data.voiceId,
          voiceLabel: data.voiceLabel,
          language: data.language || 'English (US)',
          status: data.status as AgentStatus,
          websiteUrl: data.websiteUrl || '',
          welcomeMessage: data.welcomeMessage || '',
          accentColor: data.accentColor || '#2563eb',
          widgetPosition: (data.widgetPosition as WidgetPosition) || 'bottom-right',
          widgetTheme: (data.widgetTheme as WidgetTheme) || 'light',
          launcherLabel: data.launcherLabel || 'Talk with us',
          leadCaptureEnabled:
            typeof data.leadCaptureEnabled === 'boolean'
              ? data.leadCaptureEnabled
              : true,
          allowedDomains: Array.isArray(data.allowedDomains)
            ? data.allowedDomains.slice(0, 20)
            : [],
          widgetConfig: parseWidgetConfig(data.widgetConfigJson),
          callsCount: 0,
          avgDurationSec: 0,
          leadsCaptured: 0,
          updatedAt: formatTimestamp(data.updatedAt),
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeWorkspaceKnowledge(
  workspaceId: string,
  uid: string,
  onData: (items: KnowledgeSource[]) => void
) {
  const path = `workspaces/${workspaceId}/knowledge_sources`;
  const q = query(
    collection(db, path),
    where('workspaceId', '==', workspaceId),
    where('memberUids', 'array-contains', uid)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: KnowledgeSource[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          workspaceId: data.workspaceId,
          workspaceOwnerId: data.workspaceOwnerId,
          memberUids: data.memberUids || [uid],
          createdBy: data.createdBy,
          agentId: data.agentId || 'all',
          sourceType: data.sourceType,
          sourceName: data.sourceName,
          sourceUrl: data.sourceUrl,
          filePath: data.filePath,
          fileSizeBytes: data.fileSizeBytes,
          content: data.content,
          processingStatus: data.processingStatus,
          addedAt: formatTimestamp(data.createdAt),
          updatedAt: formatTimestamp(data.updatedAt),
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeWorkspaceMembers(
  workspaceId: string,
  uid: string,
  onData: (items: TeamMember[]) => void
) {
  const path = `workspaces/${workspaceId}/members`;
  const q = query(
    collection(db, path),
    where('workspaceId', '==', workspaceId),
    where('memberUids', 'array-contains', uid)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: TeamMember[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          workspaceId: data.workspaceId,
          workspaceOwnerId: data.workspaceOwnerId,
          memberUids: data.memberUids || [uid],
          userId: data.userId,
          fullName: data.fullName,
          email: data.email,
          role: (data.role as WorkspaceRole) || 'member',
          status: data.status || 'Active',
          joinedAt: formatTimestamp(data.createdAt),
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeWorkspaceApiKeys(
  workspaceId: string,
  uid: string,
  onData: (items: ApiKeyItem[]) => void
) {
  const path = `workspaces/${workspaceId}/api_keys`;
  const q = query(
    collection(db, path),
    where('workspaceId', '==', workspaceId),
    where('memberUids', 'array-contains', uid)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: ApiKeyItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          workspaceId: data.workspaceId,
          workspaceOwnerId: data.workspaceOwnerId,
          memberUids: data.memberUids || [uid],
          createdBy: data.createdBy,
          name: data.name,
          maskedKey: data.maskedKey,
          createdAt: formatTimestamp(data.createdAt),
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeWorkspaceLeads(
  workspaceId: string,
  uid: string,
  onData: (items: Lead[]) => void
) {
  const path = `workspaces/${workspaceId}/leads`;
  const q = query(
    collection(db, path),
    where('workspaceId', '==', workspaceId),
    where('memberUids', 'array-contains', uid)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Lead[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          workspaceId: data.workspaceId,
          workspaceOwnerId: data.workspaceOwnerId,
          memberUids: data.memberUids || [uid],
          agentId: data.agentId,
          agentName: data.agentName || 'Voice Chatbot',
          visitorName: data.visitorName || 'Website Visitor',
          visitorEmail: data.visitorEmail || '',
          visitorPhone: data.visitorPhone || '',
          company: data.company || '',
          inquirySummary: data.inquirySummary || '',
          sourcePageUrl: data.sourcePageUrl || '',
          sessionId: typeof data.sessionId === 'string' ? data.sessionId : undefined,
          status: (data.status as LeadStatus) || 'New',
          starred: Boolean(data.starred),
          archived: Boolean(data.archived),
          storageCollection: 'workspace',
          createdAt: formatTimestamp(data.createdAt),
          createdAtMs:
            data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : undefined,
          updatedAt: formatTimestamp(data.updatedAt),
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribePublicWidgetLeads(
  workspaceId: string,
  ownerId: string,
  currentUid: string,
  onData: (items: Lead[]) => void
) {
  if (!workspaceId || !ownerId || ownerId !== currentUid) {
    onData([]);
    return () => {};
  }
  const q = query(
    collection(db, 'public_widget_leads'),
    where('workspaceId', '==', workspaceId),
    where('workspaceOwnerId', '==', ownerId)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Lead[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          workspaceId: data.workspaceId,
          workspaceOwnerId: data.workspaceOwnerId,
          memberUids: [ownerId],
          agentId: data.agentId,
          agentName: data.agentName || 'Voice Chatbot',
          visitorName: data.visitorName || 'Website Visitor',
          visitorEmail: data.visitorEmail || '',
          visitorPhone: data.visitorPhone || '',
          company: data.company || '',
          inquirySummary: data.inquirySummary || '',
          sourcePageUrl: data.sourcePageUrl || '',
          sessionId: typeof data.sessionId === 'string' ? data.sessionId : undefined,
          status: (data.status as LeadStatus) || 'New',
          starred: Boolean(data.starred),
          archived: Boolean(data.archived),
          storageCollection: 'public_widget',
          createdAt: formatTimestamp(data.createdAt),
          createdAtMs:
            data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : undefined,
          updatedAt: formatTimestamp(data.updatedAt),
        };
      });
      onData(items);
    },
    (error) => {
      console.warn('Public widget leads listener notice:', error);
    }
  );
}

export function subscribePublicWidgetTurns(
  workspaceId: string,
  ownerId: string,
  currentUid: string,
  onData: (items: CallRecord[]) => void
) {
  if (!workspaceId || !ownerId || ownerId !== currentUid) {
    onData([]);
    return () => {};
  }
  const q = query(
    collection(db, 'public_widget_turns'),
    where('workspaceId', '==', workspaceId),
    where('workspaceOwnerId', '==', ownerId)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const grouped = new Map<
        string,
        {
          sessionId: string;
          agentId: string;
          agentName: string;
          hostDomain: string;
          turns: { ms: number; label: string; user: string; reply: string }[];
        }
      >();

      snapshot.docs.forEach((d) => {
        const data = d.data();
        const sessionId = String(data.sessionId || d.id);
        const createdAt = data.createdAt;
        const ms =
          createdAt instanceof Timestamp ? createdAt.toMillis() : Date.now();
        const timeStr =
          createdAt instanceof Timestamp
            ? createdAt.toDate().toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })
            : 'Just now';

        const existingGroup = grouped.get(sessionId) || {
          sessionId,
          agentId: String(data.agentId || ''),
          agentName: String(data.agentName || 'Voice Chatbot'),
          hostDomain: String(data.hostDomain || 'Website Widget'),
          turns: [],
        };

        existingGroup.turns.push({
          ms,
          label: timeStr,
          user: String(data.userMessage || ''),
          reply: String(data.assistantReply || ''),
        });
        grouped.set(sessionId, existingGroup);
      });

      const records: CallRecord[] = Array.from(grouped.values()).map((grp) => {
        grp.turns.sort((a, b) => a.ms - b.ms);
        const lastTurn = grp.turns[grp.turns.length - 1];
        const transcript = grp.turns
          .map((t) => `Visitor: ${t.user}\n${grp.agentName}: ${t.reply}`)
          .join('\n\n');
        return {
          id: grp.sessionId,
          workspaceId,
          agentId: grp.agentId,
          agentName: grp.agentName,
          sourceDomain: grp.hostDomain || 'Website Widget',
          callerName: 'Anonymous',
          durationSeconds: Math.max(15, grp.turns.length * 28),
          callStatus: 'completed',
          timestamp: lastTurn?.label || 'Just now',
          createdAtMs: lastTurn?.ms || Date.now(),
          transcript,
        };
      });

      onData(records);
    },
    (error) => {
      console.warn('Public widget turns listener notice:', error);
    }
  );
}

export function subscribePublicWidgetFeedback(
  workspaceId: string,
  ownerId: string,
  currentUid: string,
  onData: (items: PublicWidgetFeedback[]) => void
) {
  if (!workspaceId || !ownerId || ownerId !== currentUid) {
    onData([]);
    return () => {};
  }
  const q = query(
    collection(db, 'public_widget_feedback'),
    where('workspaceId', '==', workspaceId),
    where('workspaceOwnerId', '==', ownerId),
    limit(300)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: PublicWidgetFeedback[] = snapshot.docs.map((d) => {
        const data = d.data();
        const createdAtTs = data.createdAt;
        const updatedAtTs = data.updatedAt;
        return {
          id: String(data.id || d.id),
          sessionId: String(data.sessionId || ''),
          workspaceId: String(data.workspaceId || workspaceId),
          workspaceOwnerId: String(data.workspaceOwnerId || ownerId),
          agentId: String(data.agentId || ''),
          agentName: String(data.agentName || 'AI Chatbot'),
          hostDomain: data.hostDomain ? String(data.hostDomain) : undefined,
          turnKey: String(data.turnKey || ''),
          vote: (data.vote as FeedbackVoteValue) || 'down',
          userQuestion: String(data.userQuestion || ''),
          assistantReply: String(data.assistantReply || ''),
          reason: data.reason ? String(data.reason) : undefined,
          status: (data.status as FeedbackQueueStatus) || 'open',
          linkedQnaId: data.linkedQnaId ? String(data.linkedQnaId) : undefined,
          createdAt: formatTimestamp(createdAtTs),
          updatedAt: formatTimestamp(updatedAtTs),
          createdAtMs:
            createdAtTs instanceof Timestamp
              ? createdAtTs.toMillis()
              : typeof data.createdAtMs === 'number'
                ? data.createdAtMs
                : Date.now(),
          updatedAtMs:
            updatedAtTs instanceof Timestamp
              ? updatedAtTs.toMillis()
              : typeof data.updatedAtMs === 'number'
                ? data.updatedAtMs
                : Date.now(),
        };
      });
      items.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
      onData(items);
    },
    (error) => {
      console.warn('Public widget feedback listener notice:', error);
      onData([]);
    }
  );
}

export async function resolvePublicWidgetFeedbackInDb(
  feedbackId: string,
  status: 'resolved' | 'dismissed',
  linkedQnaId?: string
) {
  const path = `public_widget_feedback/${feedbackId}`;
  try {
    const patch: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (linkedQnaId) {
      patch.linkedQnaId = sanitizeText(linkedQnaId, 128);
    }
    await updateDoc(doc(db, path), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePublicWidgetFeedbackInDb(feedbackId: string) {
  const path = `public_widget_feedback/${feedbackId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function parseEscalationMessagesJson(raw: unknown): HumanChatMessage[] {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is HumanChatMessage =>
          Boolean(m) &&
          typeof m === 'object' &&
          typeof m.id === 'string' &&
          typeof m.text === 'string' &&
          (m.sender === 'visitor' || m.sender === 'agent' || m.sender === 'system')
      )
      .map((m) => ({
        id: m.id.slice(0, 80),
        sender: m.sender,
        senderName: sanitizeText(m.senderName || '', 80) || 'Support',
        text: m.text.slice(0, 4000),
        createdAtMs:
          typeof m.createdAtMs === 'number' && Number.isFinite(m.createdAtMs)
            ? m.createdAtMs
            : Date.now(),
      }));
  } catch {
    return [];
  }
}

const CONVERSATION_META_MSG_ID = '__meta__';

function extractConversationMeta(messages: HumanChatMessage[]): ConversationMeta {
  const metaMsg = messages.find((m) => m.id === CONVERSATION_META_MSG_ID);
  if (!metaMsg?.text) return {};
  try {
    const parsed = JSON.parse(metaMsg.text);
    if (!parsed || typeof parsed !== 'object') return {};
    return {
      ...(typeof parsed.title === 'string' && parsed.title.trim() ? { title: parsed.title.trim().slice(0, 120) } : {}),
      ...(Array.isArray(parsed.tags) ? { tags: parsed.tags.filter((t: unknown): t is string => typeof t === 'string' && t.trim().length > 0).slice(0, 20) } : {}),
      ...(typeof parsed.important === 'boolean' ? { important: parsed.important } : {}),
      ...(typeof parsed.locked === 'boolean' ? { locked: parsed.locked } : {}),
      ...(typeof parsed.visitorIp === 'string' && parsed.visitorIp.trim() ? { visitorIp: parsed.visitorIp.trim().slice(0, 80) } : {}),
    };
  } catch {
    return {};
  }
}

function stripConversationMetaMessage(messages: HumanChatMessage[]): HumanChatMessage[] {
  return messages.filter((m) => m.id !== CONVERSATION_META_MSG_ID);
}

function applyConversationMetaMessage(
  messages: HumanChatMessage[],
  meta: ConversationMeta
): HumanChatMessage[] {
  const cleaned = stripConversationMetaMessage(messages);
  const hasAny =
    Boolean(meta.title) ||
    Boolean(meta.tags && meta.tags.length > 0) ||
    Boolean(meta.important) ||
    Boolean(meta.locked) ||
    Boolean(meta.visitorIp);
  if (!hasAny) return cleaned;
  return [
    {
      id: CONVERSATION_META_MSG_ID,
      sender: 'system',
      senderName: 'System',
      text: JSON.stringify(meta),
      createdAtMs: 0,
    },
    ...cleaned,
  ];
}

function serializeEscalationMessages(messages: HumanChatMessage[]): string {
  const metaItem = messages.find((m) => m.id === CONVERSATION_META_MSG_ID);
  const rest = messages.filter((m) => m.id !== CONVERSATION_META_MSG_ID);
  const buildList = () => (metaItem ? [metaItem, ...rest] : [...rest]);
  while (rest.length > 1 && JSON.stringify(buildList()).length > 48000) {
    rest.shift();
  }
  const serialized = JSON.stringify(buildList());
  if (serialized.length <= 48000) return serialized;
  const last = rest[rest.length - 1];
  const fallback = [
    ...(metaItem ? [metaItem] : []),
    ...(last ? [{ ...last, text: last.text.slice(0, 1800) }] : []),
  ];
  return JSON.stringify(fallback);
}

export function subscribePublicWidgetEscalations(
  workspaceId: string,
  ownerId: string,
  currentUid: string,
  onData: (items: EscalationSession[]) => void
) {
  if (!workspaceId || !ownerId || ownerId !== currentUid) {
    onData([]);
    return () => {};
  }
  const q = query(
    collection(db, 'public_widget_escalations'),
    where('workspaceId', '==', workspaceId),
    where('workspaceOwnerId', '==', ownerId)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: EscalationSession[] = snapshot.docs.map((d) => {
        const data = d.data();
        const createdAtMs =
          data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
        const updatedAtMs =
          data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : createdAtMs;
        const timeStr =
          data.updatedAt instanceof Timestamp
            ? data.updatedAt.toDate().toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })
            : 'Just now';
        const statusRaw = String(data.status || 'open');
        const status: EscalationStatus =
          statusRaw === 'closed' || statusRaw === 'ai_resumed' ? statusRaw : 'open';
        const rawMessages = parseEscalationMessagesJson(data.messagesJson);
        const conversationMeta = extractConversationMeta(rawMessages);
        const visibleMessages = stripConversationMetaMessage(rawMessages);
        return {
          id: String(data.id || d.id),
          sessionId: String(data.sessionId || d.id),
          workspaceId: String(data.workspaceId || workspaceId),
          workspaceOwnerId: String(data.workspaceOwnerId || ownerId),
          agentId: String(data.agentId || ''),
          agentName: String(data.agentName || 'Voice Chatbot'),
          hostDomain: String(data.hostDomain || 'Website Widget'),
          status,
          escalationTrigger: String(data.escalationTrigger || 'Connect to an agent'),
          lastMessage: String(data.lastMessage || ''),
          unreadByAgent: Boolean(data.unreadByAgent),
          messages: visibleMessages,
          conversationMeta,
          createdAtMs,
          updatedAtMs,
          timestamp: timeStr,
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'public_widget_escalations');
    }
  );
}

// --- Mutations ---

export async function createWorkspaceInDb(
  uid: string,
  userFullName: string,
  userEmail: string,
  name: string,
  industry: string
): Promise<string> {
  const wsId = generateId('ws');
  const cleanName = sanitizeText(name, 120);
  const cleanIndustry = sanitizeText(industry || 'General Business', 100);
  if (!cleanName) throw new Error('Workspace name is required.');

  const batch = writeBatch(db);
  const now = serverTimestamp();

  batch.set(doc(db, 'workspaces', wsId), {
    id: wsId,
    name: cleanName,
    industry: cleanIndustry,
    timezone: 'America/New_York',
    ownerId: uid,
    planName: 'Starter',
    subscriptionStatus: 'active',
    memberUids: [uid],
    createdAt: now,
    updatedAt: now,
  });

  batch.set(doc(db, 'workspaces', wsId, 'members', uid), {
    id: uid,
    workspaceId: wsId,
    workspaceOwnerId: uid,
    memberUids: [uid],
    userId: uid,
    fullName: sanitizeText(userFullName, 120),
    email: sanitizeText(userEmail, 200),
    role: 'owner',
    status: 'Active',
    createdAt: now,
    updatedAt: now,
  });

  batch.set(doc(db, 'users', uid, 'memberships', wsId), {
    workspaceId: wsId,
    userId: uid,
    role: 'owner',
    workspaceName: cleanName,
    createdAt: now,
  });

  batch.set(doc(db, 'workspaces', wsId, 'subscriptions', wsId), {
    id: wsId,
    workspaceId: wsId,
    workspaceOwnerId: uid,
    memberUids: [uid],
    planName: 'Starter',
    subscriptionStatus: 'active',
    billingProvider: 'none',
    currentPeriodStart: now,
    currentPeriodEnd: now,
    createdAt: now,
  });

  try {
    await batch.commit();
    return wsId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `workspaces/${wsId}`);
  }
}

export async function updateWorkspaceInDb(
  uid: string,
  workspaceId: string,
  updates: { name: string; industry: string; timezone: string }
) {
  const cleanName = sanitizeText(updates.name, 120);
  const cleanIndustry = sanitizeText(updates.industry, 100);
  const cleanTimezone = sanitizeText(updates.timezone, 80);
  if (!cleanName) throw new Error('Workspace name cannot be empty.');

  const batch = writeBatch(db);
  batch.update(doc(db, 'workspaces', workspaceId), {
    name: cleanName,
    industry: cleanIndustry,
    timezone: cleanTimezone,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'users', uid, 'memberships', workspaceId), {
    workspaceName: cleanName,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `workspaces/${workspaceId}`);
  }
}

export async function uploadUserAvatarInDb(
  uid: string,
  file: File
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file for your avatar.');
  }
  if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
    throw new Error('Avatar image must be smaller than 5 MB.');
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
  const storageRef = ref(storage, `users/${uid}/avatar/${Date.now()}_${safeName}`);
  await uploadBytes(storageRef, file, {
    contentType: file.type,
    customMetadata: { uploadedBy: uid },
  });
  const url = await getDownloadURL(storageRef);
  return sanitizeText(url, 500);
}

export async function uploadProductImageToStorage(
  workspaceId: string,
  productId: string,
  file: File
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file.');
  }
  if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
    throw new Error('Product image must be smaller than 5 MB.');
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
  const storageRef = ref(storage, `workspaces/${workspaceId}/products/${productId}/${Date.now()}_${safeName}`);
  await uploadBytes(storageRef, file, {
    contentType: file.type,
    customMetadata: { workspaceId, productId },
  });
  const url = await getDownloadURL(storageRef);
  return sanitizeText(url, 1000);
}

export async function updateUserProfileInDb(
  uid: string,
  updates: { fullName: string; email: string; roleTitle: string; avatarUrl?: string }
) {
  const path = `users/${uid}`;
  const payload: Record<string, unknown> = {
    id: uid,
    fullName: sanitizeText(updates.fullName, 120),
    email: sanitizeText(updates.email, 200),
    roleTitle: sanitizeText(updates.roleTitle, 100),
    updatedAt: serverTimestamp(),
  };
  if (typeof updates.avatarUrl === 'string' && updates.avatarUrl.trim()) {
    const cleanAvatar = sanitizeText(updates.avatarUrl, 500);
    if (cleanAvatar.length <= 500) {
      payload.avatarUrl = cleanAvatar;
    }
  }
  try {
    await setDoc(doc(db, path), payload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveOnboardingInDb(
  uid: string,
  data: OnboardingData,
  completed: boolean
): Promise<OnboardingData> {
  const cleanData: OnboardingData = {
    referralSource: sanitizeText(data.referralSource || '', 120),
    companySize: sanitizeText(data.companySize || '', 80),
    websiteUrl: sanitizeText(data.websiteUrl || '', 500),
    otherSourceSummary: sanitizeText(data.otherSourceSummary || '', 2000),
    agentRole: sanitizeText(data.agentRole || '', 100),
    instructions: sanitizeText(data.instructions || '', 2500),
    techStack: Array.isArray(data.techStack)
      ? data.techStack.map((t) => sanitizeText(t, 80)).filter(Boolean).slice(0, 25)
      : [],
    deployChannels: Array.isArray(data.deployChannels)
      ? data.deployChannels.map((c) => sanitizeText(c, 80)).filter(Boolean).slice(0, 25)
      : [],
  };

  const path = `users/${uid}`;
  try {
    await setDoc(
      doc(db, path),
      {
        id: uid,
        onboardingData: cleanData,
        onboardingCompleted: Boolean(completed),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return cleanData;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function selectPlanInDb(
  uid: string,
  workspace: Workspace | null,
  input: {
    planName: PlanTier;
    billingCycle: BillingCycle;
    subscriptionStatus: 'active' | 'trialing';
    billingProvider: string;
    enterpriseContact?: { company?: string; notes?: string };
  }
) {
  const batch = writeBatch(db);
  const now = serverTimestamp();

  const userUpdates: Record<string, unknown> = {
    id: uid,
    planSelected: true,
    selectedPlan: input.planName,
    billingCycle: input.billingCycle,
    updatedAt: now,
  };

  if (input.enterpriseContact) {
    userUpdates.enterpriseContact = {
      company: sanitizeText(input.enterpriseContact.company || '', 120),
      notes: sanitizeText(input.enterpriseContact.notes || '', 1000),
      requestedAt: new Date().toISOString().slice(0, 80),
    };
  }

  batch.set(doc(db, 'users', uid), userUpdates, { merge: true });

  if (workspace && workspace.ownerId === uid) {
    batch.update(doc(db, 'workspaces', workspace.id), {
      planName: input.planName,
      subscriptionStatus: input.subscriptionStatus,
      updatedAt: now,
    });

    const subRef = doc(db, 'workspaces', workspace.id, 'subscriptions', workspace.id);
    const subSnap = await getDoc(subRef);
    if (subSnap.exists()) {
      batch.update(subRef, {
        planName: input.planName,
        subscriptionStatus: input.subscriptionStatus,
        billingProvider: sanitizeText(input.billingProvider, 60),
        currentPeriodStart: now,
        currentPeriodEnd: now,
      });
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function createVoiceAgentInDb(
  workspace: Workspace,
  uid: string,
  input: {
    name: string;
    businessName: string;
    description: string;
    personality: AgentPersonality;
    customInstructions: string;
    voiceId: string;
    voiceLabel: string;
    language: string;
    status: AgentStatus;
    websiteUrl?: string;
    welcomeMessage?: string;
    accentColor?: string;
    widgetPosition?: WidgetPosition;
    widgetTheme?: WidgetTheme;
    launcherLabel?: string;
    leadCaptureEnabled?: boolean;
    allowedDomains?: string[];
    widgetConfig?: ChatbotWidgetConfig;
  }
) {
  const agentId = generateId('agent');
  const path = `workspaces/${workspace.id}/voice_agents/${agentId}`;
  const now = serverTimestamp();
  const serializedWidgetConfig = serializeWidgetConfig(input.widgetConfig);

  const payload: Record<string, unknown> = {
    id: agentId,
    workspaceId: workspace.id,
    workspaceOwnerId: workspace.ownerId,
    memberUids: workspace.memberUids,
    createdBy: uid,
    name: sanitizeText(input.name, 120),
    businessName: sanitizeText(input.businessName, 120),
    description: sanitizeText(input.description, 1000),
    personality: input.personality,
    customInstructions: sanitizeText(input.customInstructions, 5000),
    voiceId: sanitizeText(input.voiceId, 80),
    voiceLabel: sanitizeText(input.voiceLabel, 120),
    language: sanitizeText(input.language, 60),
    status: input.status,
    websiteUrl: sanitizeText(input.websiteUrl || '', 1000),
    welcomeMessage: sanitizeText(
      input.welcomeMessage || `Hi! Ask me anything about ${sanitizeText(input.businessName, 60)}.`,
      500
    ),
    accentColor: sanitizeText(input.accentColor || '#2563eb', 20) || '#2563eb',
    widgetPosition:
      input.widgetPosition === 'bottom-left' ? 'bottom-left' : 'bottom-right',
    widgetTheme: input.widgetTheme === 'dark' ? 'dark' : 'light',
    launcherLabel: sanitizeText(input.launcherLabel || 'Talk with us', 60) || 'Talk with us',
    leadCaptureEnabled:
      typeof input.leadCaptureEnabled === 'boolean' ? input.leadCaptureEnabled : true,
    allowedDomains: Array.isArray(input.allowedDomains)
      ? input.allowedDomains
          .map((d) => sanitizeText(d, 253).toLowerCase())
          .filter(Boolean)
          .slice(0, 20)
      : [],
    createdAt: now,
    updatedAt: now,
  };
  if (serializedWidgetConfig) {
    payload.widgetConfigJson = serializedWidgetConfig;
  }

  try {
    await setDoc(doc(db, path), payload);
    await syncPublicWidgetDoc(agentId, workspace.id, workspace.ownerId, {
      name: String(payload.name),
      businessName: String(payload.businessName),
      description: String(payload.description || ''),
      personality: payload.personality as AgentPersonality,
      customInstructions: String(payload.customInstructions || ''),
      voiceId: String(payload.voiceId),
      voiceLabel: String(payload.voiceLabel),
      language: String(payload.language),
      status: payload.status as AgentStatus,
      websiteUrl: String(payload.websiteUrl || ''),
      welcomeMessage: String(payload.welcomeMessage || ''),
      accentColor: String(payload.accentColor || '#2563eb'),
      widgetPosition: payload.widgetPosition as WidgetPosition,
      widgetTheme: payload.widgetTheme as WidgetTheme,
      launcherLabel: String(payload.launcherLabel || 'Talk with us'),
      leadCaptureEnabled: Boolean(payload.leadCaptureEnabled),
      allowedDomains: (payload.allowedDomains as string[]) || [],
      widgetConfig: input.widgetConfig,
    });
    return agentId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function syncPublicWidgetDoc(
  agentId: string,
  workspaceId: string,
  workspaceOwnerId: string,
  input: {
    name: string;
    businessName: string;
    description?: string;
    personality: AgentPersonality;
    customInstructions: string;
    voiceId: string;
    voiceLabel: string;
    language: string;
    status: AgentStatus;
    websiteUrl?: string;
    welcomeMessage?: string;
    accentColor?: string;
    widgetPosition?: WidgetPosition;
    widgetTheme?: WidgetTheme;
    launcherLabel?: string;
    leadCaptureEnabled?: boolean;
    allowedDomains?: string[];
    widgetConfig?: ChatbotWidgetConfig;
  }
) {
  const serializedWidgetConfig = serializeWidgetConfig(input.widgetConfig);
  const widgetPayload: Record<string, unknown> = {
    id: agentId,
    workspaceId,
    workspaceOwnerId,
    name: sanitizeText(input.name, 120) || 'AI Voice Chatbot',
    businessName: sanitizeText(input.businessName, 120) || 'Business',
    description: sanitizeText(input.description || '', 1000),
    personality: input.personality || 'Professional',
    customInstructions: sanitizeText(input.customInstructions || '', 5000),
    voiceId: sanitizeText(input.voiceId || 'voice_tom', 80),
    voiceLabel: sanitizeText(input.voiceLabel || 'Tom · Male · English (US)', 120),
    language: sanitizeText(input.language || 'English (US)', 60),
    status: input.status || 'Active',
    websiteUrl: sanitizeText(input.websiteUrl || '', 1000),
    welcomeMessage: sanitizeText(
      input.welcomeMessage || `Hi! Ask me anything about ${sanitizeText(input.businessName, 60)}.`,
      500
    ),
    accentColor: sanitizeText(input.accentColor || '#2563eb', 20) || '#2563eb',
    widgetPosition: input.widgetPosition === 'bottom-left' ? 'bottom-left' : 'bottom-right',
    widgetTheme: input.widgetTheme === 'dark' ? 'dark' : 'light',
    launcherLabel: sanitizeText(input.launcherLabel || 'Talk with us', 60) || 'Talk with us',
    leadCaptureEnabled:
      typeof input.leadCaptureEnabled === 'boolean' ? input.leadCaptureEnabled : true,
    allowedDomains: Array.isArray(input.allowedDomains)
      ? input.allowedDomains
          .map((d) => sanitizeText(d, 253).toLowerCase())
          .filter(Boolean)
          .slice(0, 20)
      : [],
    updatedAt: serverTimestamp(),
  };
  if (serializedWidgetConfig) {
    widgetPayload.widgetConfigJson = serializedWidgetConfig;
  }

  try {
    await setDoc(doc(db, 'public_widgets', agentId), widgetPayload);
  } catch (err) {
    console.warn('Public widget sync notice:', err);
  }
}

export async function syncPublicWidgetKnowledgeBundle(
  workspaceId: string,
  agentId: string,
  sources: KnowledgeSource[],
  productsArg?: Product[]
) {
  const relevant = sources
    .filter(
      (s) =>
        s.agentId === agentId &&
        s.processingStatus === 'ready' &&
        typeof s.content === 'string' &&
        s.content.trim().length > 0
    )
    .sort((a, b) => {
      const aCustom = isCustomResponseItem(a) ? 0 : 1;
      const bCustom = isCustomResponseItem(b) ? 0 : 1;
      return aCustom - bCustom;
    });

  const allProducts =
    productsArg !== undefined ? productsArg : readLocalProducts(workspaceId);
  const matchingProducts = filterProductsForAgent(allProducts, agentId);

  const compactItems: {
    sourceName: string;
    sourceType: string;
    sourceUrl?: string;
    content: string;
  }[] = [];
  let totalChars = 2; // '[]'
  const maxSourcesChars = matchingProducts.length > 0 ? 54000 : 76000;

  for (const src of relevant.slice(0, 60)) {
    const snippet = sanitizeText(src.content || '', 3500);
    if (!snippet) continue;
    const item: {
      sourceName: string;
      sourceType: string;
      sourceUrl?: string;
      content: string;
    } = {
      sourceName: sanitizeText(src.sourceName, 120) || 'Knowledge Source',
      sourceType: src.sourceType,
      ...(src.sourceUrl ? { sourceUrl: sanitizeText(src.sourceUrl, 200) } : {}),
      content: snippet,
    };
    const serialized = JSON.stringify(item);
    if (totalChars + serialized.length + 2 > maxSourcesChars) break;
    compactItems.push(item);
    totalChars += serialized.length + 2;
  }

  // Include product catalog items for live chatbot retrieval
  for (const prod of matchingProducts.slice(0, 100)) {
    const item = formatProductKnowledgeItem(prod);
    if (!item) continue;
    const serialized = JSON.stringify(item);
    if (totalChars + serialized.length + 2 > 76000) break;
    compactItems.push(item);
    totalChars += serialized.length + 2;
  }

  try {
    await setDoc(doc(db, 'public_widgets', agentId, 'knowledge', 'bundle'), {
      agentId,
      workspaceId,
      chunksJson: JSON.stringify(compactItems),
      sourceCount: compactItems.length,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Public widget knowledge sync notice:', err);
  }
}

export async function updateVoiceAgentInDb(
  workspaceId: string,
  agentId: string,
  updates: Partial<{
    name: string;
    businessName: string;
    description: string;
    personality: AgentPersonality;
    customInstructions: string;
    voiceId: string;
    voiceLabel: string;
    language: string;
    status: AgentStatus;
    websiteUrl: string;
    welcomeMessage: string;
    accentColor: string;
    widgetPosition: WidgetPosition;
    widgetTheme: WidgetTheme;
    launcherLabel: string;
    leadCaptureEnabled: boolean;
    allowedDomains: string[];
    widgetConfig: ChatbotWidgetConfig;
  }>
) {
  const path = `workspaces/${workspaceId}/voice_agents/${agentId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.name !== undefined) payload.name = sanitizeText(updates.name, 120);
  if (updates.businessName !== undefined) {
    payload.businessName = sanitizeText(updates.businessName, 120);
  }
  if (updates.description !== undefined) {
    payload.description = sanitizeText(updates.description, 1000);
  }
  if (updates.personality !== undefined) payload.personality = updates.personality;
  if (updates.customInstructions !== undefined) {
    payload.customInstructions = sanitizeText(updates.customInstructions, 5000);
  }
  if (updates.voiceId !== undefined) payload.voiceId = sanitizeText(updates.voiceId, 80);
  if (updates.voiceLabel !== undefined) {
    payload.voiceLabel = sanitizeText(updates.voiceLabel, 120);
  }
  if (updates.language !== undefined) payload.language = sanitizeText(updates.language, 60);
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.websiteUrl !== undefined) {
    payload.websiteUrl = sanitizeText(updates.websiteUrl, 1000);
  }
  if (updates.welcomeMessage !== undefined) {
    payload.welcomeMessage = sanitizeText(updates.welcomeMessage, 500);
  }
  if (updates.accentColor !== undefined) {
    payload.accentColor = sanitizeText(updates.accentColor, 20) || '#2563eb';
  }
  if (updates.widgetPosition !== undefined) {
    payload.widgetPosition =
      updates.widgetPosition === 'bottom-left' ? 'bottom-left' : 'bottom-right';
  }
  if (updates.widgetTheme !== undefined) {
    payload.widgetTheme = updates.widgetTheme === 'dark' ? 'dark' : 'light';
  }
  if (updates.launcherLabel !== undefined) {
    payload.launcherLabel = sanitizeText(updates.launcherLabel, 60);
  }
  if (updates.leadCaptureEnabled !== undefined) {
    payload.leadCaptureEnabled = Boolean(updates.leadCaptureEnabled);
  }
  if (updates.allowedDomains !== undefined) {
    payload.allowedDomains = updates.allowedDomains
      .map((d) => sanitizeText(d, 253).toLowerCase())
      .filter(Boolean)
      .slice(0, 20);
  }
  if (updates.widgetConfig !== undefined) {
    const serialized = serializeWidgetConfig(updates.widgetConfig);
    if (serialized) {
      payload.widgetConfigJson = serialized;
    }
  }

  try {
    await updateDoc(doc(db, path), payload);
    const fullSnap = await getDoc(doc(db, path));
    if (fullSnap.exists()) {
      const full = fullSnap.data();
      await syncPublicWidgetDoc(agentId, workspaceId, String(full.workspaceOwnerId), {
        name: String(full.name),
        businessName: String(full.businessName),
        description: String(full.description || ''),
        personality: full.personality as AgentPersonality,
        customInstructions: String(full.customInstructions || ''),
        voiceId: String(full.voiceId),
        voiceLabel: String(full.voiceLabel),
        language: String(full.language || 'English (US)'),
        status: full.status as AgentStatus,
        websiteUrl: String(full.websiteUrl || ''),
        welcomeMessage: String(full.welcomeMessage || ''),
        accentColor: String(full.accentColor || '#2563eb'),
        widgetPosition: (full.widgetPosition as WidgetPosition) || 'bottom-right',
        widgetTheme: (full.widgetTheme as WidgetTheme) || 'light',
        launcherLabel: String(full.launcherLabel || 'Talk with us'),
        leadCaptureEnabled:
          typeof full.leadCaptureEnabled === 'boolean' ? full.leadCaptureEnabled : true,
        allowedDomains: Array.isArray(full.allowedDomains) ? full.allowedDomains : [],
        widgetConfig: parseWidgetConfig(full.widgetConfigJson),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteVoiceAgentInDb(workspaceId: string, agentId: string) {
  const path = `workspaces/${workspaceId}/voice_agents/${agentId}`;
  try {
    try {
      await deleteDoc(doc(db, 'public_widgets', agentId, 'knowledge', 'bundle'));
    } catch {
      // Ignore if bundle does not exist
    }
    try {
      await deleteDoc(doc(db, 'public_widgets', agentId));
    } catch {
      // Ignore if widget projection does not exist
    }
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createKnowledgeUrlOrTextInDb(
  workspace: Workspace,
  uid: string,
  input: {
    agentId: string;
    sourceType: 'website' | 'text';
    sourceName: string;
    sourceUrl?: string;
    content?: string;
    processingStatus?: 'queued' | 'crawling' | 'processing' | 'ready' | 'failed';
  }
) {
  const sourceId = generateId('kb');
  const path = `workspaces/${workspace.id}/knowledge_sources/${sourceId}`;
  const now = serverTimestamp();

  const payload: Record<string, unknown> = {
    id: sourceId,
    workspaceId: workspace.id,
    workspaceOwnerId: workspace.ownerId,
    memberUids: workspace.memberUids,
    createdBy: uid,
    agentId: input.agentId || 'all',
    sourceType: input.sourceType,
    sourceName: sanitizeText(input.sourceName, 200),
    processingStatus:
      input.processingStatus ||
      (input.sourceType === 'text' ? 'ready' : 'pending_milestone_3'),
    createdAt: now,
    updatedAt: now,
  };

  if (input.sourceUrl) {
    payload.sourceUrl = sanitizeText(input.sourceUrl, 1000);
  }
  if (input.content) {
    payload.content = sanitizeText(input.content, 20000);
  }

  try {
    await setDoc(doc(db, path), payload);
    return sourceId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function uploadKnowledgeDocumentInDb(
  workspace: Workspace,
  uid: string,
  agentId: string,
  file: File,
  options?: {
    sourceName?: string;
    sourceUrl?: string;
    content?: string;
    processingStatus?: 'queued' | 'crawling' | 'processing' | 'ready' | 'failed';
  }
) {
  const lowerName = file.name.toLowerCase();
  const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (!hasValidExt && !ALLOWED_MIME_TYPES.has(file.type) && !file.type.startsWith('text/')) {
    throw new Error(
      'Unsupported file type. Supported formats include PDF, DOCX, PPTX, XLSX, CSV, DOC, TXT, MD, and JSON.'
    );
  }
  if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('File size must be between 1 byte and 25 MB.');
  }

  const sourceId = generateId('kb');
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
  const candidateStoragePath = `workspaces/${workspace.id}/knowledge/${sourceId}/${safeName}`;
  let uploadedStoragePath: string | undefined;

  const canAttemptStorageUpload =
    STORAGE_SUPPORTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext)) &&
    file.size <= MAX_FIRESTORE_FILE_SIZE_BYTES;

  if (canAttemptStorageUpload) {
    try {
      const storageRef = ref(storage, candidateStoragePath);
      await Promise.race([
        uploadBytes(storageRef, file, {
          contentType: file.type || 'application/octet-stream',
          customMetadata: {
            workspaceId: workspace.id,
            uploadedBy: uid,
          },
        }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Storage upload timed out')), 4000)
        ),
      ]);
      uploadedStoragePath = candidateStoragePath;
    } catch {
      // Storage bucket/CORS/rules may be unavailable in preview/unprovisioned projects;
      // continue writing the extracted knowledge_sources document directly to Firestore.
      uploadedStoragePath = undefined;
    }
  }

  const docPath = `workspaces/${workspace.id}/knowledge_sources/${sourceId}`;
  const now = serverTimestamp();
  const cleanContent =
    typeof options?.content === 'string' && options.content.trim().length > 0
      ? sanitizeText(options.content, 20000)
      : undefined;

  const payload: Record<string, unknown> = {
    id: sourceId,
    workspaceId: workspace.id,
    workspaceOwnerId: workspace.ownerId,
    memberUids: workspace.memberUids,
    createdBy: uid,
    agentId: agentId || 'all',
    sourceType: 'document',
    sourceName: sanitizeText(options?.sourceName || file.name, 200) || 'Uploaded Document',
    fileSizeBytes: Math.min(Math.max(0, Math.round(file.size)), MAX_FIRESTORE_FILE_SIZE_BYTES),
    processingStatus: options?.processingStatus || (cleanContent ? 'ready' : 'pending_milestone_3'),
    createdAt: now,
    updatedAt: now,
  };

  if (uploadedStoragePath) {
    payload.filePath = uploadedStoragePath;
  }
  if (options?.sourceUrl) {
    payload.sourceUrl = sanitizeText(options.sourceUrl, 1000);
  }
  if (cleanContent) {
    payload.content = cleanContent;
  }

  try {
    await setDoc(doc(db, docPath), payload);
    return sourceId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function updateKnowledgeSourceInDb(
  workspaceId: string,
  sourceId: string,
  updates: {
    sourceName?: string;
    sourceUrl?: string;
    syncFrequency?: string;
    content?: string;
    fileSizeBytes?: number;
    processingStatus?: 'queued' | 'crawling' | 'processing' | 'ready' | 'failed';
  }
) {
  const path = `workspaces/${workspaceId}/knowledge_sources/${sourceId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.sourceName !== undefined) {
    payload.sourceName = sanitizeText(updates.sourceName, 200);
  }
  if (updates.sourceUrl !== undefined) {
    payload.sourceUrl = sanitizeText(updates.sourceUrl, 1000);
  }
  if (updates.syncFrequency !== undefined) {
    payload.syncFrequency = updates.syncFrequency;
  }
  if (updates.fileSizeBytes !== undefined) {
    payload.fileSizeBytes = updates.fileSizeBytes;
  }
  if (updates.content !== undefined) {
    payload.content = sanitizeText(updates.content, 20000);
  }
  if (updates.processingStatus !== undefined) {
    payload.processingStatus = updates.processingStatus;
  }
  try {
    await updateDoc(doc(db, path), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteKnowledgeSourceInDb(
  workspaceId: string,
  source: KnowledgeSource
) {
  if (source.filePath) {
    try {
      await deleteObject(ref(storage, source.filePath));
    } catch {
      // Ignore missing storage object if already removed
    }
  }
  const path = `workspaces/${workspaceId}/knowledge_sources/${source.id}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function inviteWorkspaceMemberInDb(
  workspace: Workspace,
  email: string,
  role: 'admin' | 'member'
) {
  const inviteId = generateId('invite');
  const cleanEmail = sanitizeText(email, 200);
  const guessedName =
    cleanEmail.split('@')[0]?.replace(/[._-]/g, ' ') || 'Invited Member';
  const formattedName = guessedName
    .split(' ')
    .filter(Boolean)
    .map((s) => s[0].toUpperCase() + s.slice(1))
    .join(' ');
  const path = `workspaces/${workspace.id}/members/${inviteId}`;
  const now = serverTimestamp();

  try {
    await setDoc(doc(db, path), {
      id: inviteId,
      workspaceId: workspace.id,
      workspaceOwnerId: workspace.ownerId,
      memberUids: workspace.memberUids,
      userId: inviteId,
      fullName: sanitizeText(formattedName, 120),
      email: cleanEmail,
      role,
      status: 'Pending Invite',
      createdAt: now,
      updatedAt: now,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateWorkspaceMemberRoleInDb(
  workspaceId: string,
  memberId: string,
  role: 'admin' | 'member'
) {
  const path = `workspaces/${workspaceId}/members/${memberId}`;
  try {
    await updateDoc(doc(db, path), {
      role,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeWorkspaceMemberInDb(
  workspaceId: string,
  memberId: string
) {
  const path = `workspaces/${workspaceId}/members/${memberId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createApiKeyInDb(
  workspace: Workspace,
  uid: string,
  name: string
): Promise<{ id: string; rawPreview: string }> {
  const keyId = generateId('key');
  const suffix = Math.random().toString(36).slice(2, 6);
  const rawPreview = `cdnc_live_${Math.random().toString(36).slice(2, 18)}${suffix}`;
  const maskedKey = `cdnc_live_••••••••••••••••${suffix}`;
  const path = `workspaces/${workspace.id}/api_keys/${keyId}`;

  try {
    await setDoc(doc(db, path), {
      id: keyId,
      workspaceId: workspace.id,
      workspaceOwnerId: workspace.ownerId,
      memberUids: workspace.memberUids,
      createdBy: uid,
      name: sanitizeText(name, 100),
      maskedKey,
      createdAt: serverTimestamp(),
    });
    return { id: keyId, rawPreview };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteApiKeyInDb(workspaceId: string, keyId: string) {
  const path = `workspaces/${workspaceId}/api_keys/${keyId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createLeadInDb(
  workspace: Workspace,
  input: {
    agentId: string;
    agentName: string;
    visitorName: string;
    visitorEmail: string;
    visitorPhone?: string;
    company?: string;
    inquirySummary?: string;
    sourcePageUrl?: string;
    sessionId?: string;
    status?: LeadStatus;
  }
) {
  const leadId = generateId('lead');
  const path = `workspaces/${workspace.id}/leads/${leadId}`;
  const now = serverTimestamp();

  const payload: Record<string, unknown> = {
    id: leadId,
    workspaceId: workspace.id,
    workspaceOwnerId: workspace.ownerId,
    memberUids: workspace.memberUids,
    agentId: sanitizeText(input.agentId, 128),
    agentName: sanitizeText(input.agentName, 120) || 'Voice Chatbot',
    visitorName: sanitizeText(input.visitorName, 120),
    visitorEmail: sanitizeText(input.visitorEmail, 200),
    status: input.status || 'New',
    starred: false,
    archived: false,
    createdAt: now,
    updatedAt: now,
  };
  if (input.visitorPhone) {
    payload.visitorPhone = sanitizeText(input.visitorPhone, 40);
  }
  if (input.company) {
    payload.company = sanitizeText(input.company, 120);
  }
  if (input.inquirySummary) {
    payload.inquirySummary = sanitizeText(input.inquirySummary, 2000);
  }
  if (input.sourcePageUrl) {
    payload.sourcePageUrl = sanitizeText(input.sourcePageUrl, 1000);
  }
  if (input.sessionId && /^[a-zA-Z0-9_-]{4,128}$/.test(input.sessionId.trim())) {
    payload.sessionId = input.sessionId.trim();
  }

  try {
    await setDoc(doc(db, path), payload);
    return leadId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateLeadStatusInDb(
  workspaceId: string,
  leadId: string,
  status: LeadStatus,
  storageCollection: 'workspace' | 'public_widget' = 'workspace'
) {
  const path =
    storageCollection === 'public_widget'
      ? `public_widget_leads/${leadId}`
      : `workspaces/${workspaceId}/leads/${leadId}`;
  try {
    await updateDoc(doc(db, path), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateLeadFieldsInDb(
  workspaceId: string,
  leadId: string,
  updates: {
    status?: LeadStatus;
    starred?: boolean;
    archived?: boolean;
  },
  storageCollection: 'workspace' | 'public_widget' = 'workspace'
) {
  const path =
    storageCollection === 'public_widget'
      ? `public_widget_leads/${leadId}`
      : `workspaces/${workspaceId}/leads/${leadId}`;
  const patch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.status !== undefined) patch.status = updates.status;
  if (updates.starred !== undefined) patch.starred = Boolean(updates.starred);
  if (updates.archived !== undefined) patch.archived = Boolean(updates.archived);
  try {
    await updateDoc(doc(db, path), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteLeadInDb(
  workspaceId: string,
  leadId: string,
  storageCollection: 'workspace' | 'public_widget' = 'workspace'
) {
  const path =
    storageCollection === 'public_widget'
      ? `public_widget_leads/${leadId}`
      : `workspaces/${workspaceId}/leads/${leadId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function sendHumanAgentReply(
  sessionId: string,
  agentDisplayName: string,
  text: string,
  fallbackMeta?: {
    workspaceId: string;
    workspaceOwnerId: string;
    agentId: string;
    agentName: string;
    hostDomain?: string;
    initialMessages?: HumanChatMessage[];
  }
) {
  const cleanText = sanitizeText(text, 2000);
  if (!cleanText) throw new Error('Reply message cannot be empty.');
  const path = `public_widget_escalations/${sessionId}`;
  try {
    const docRef = doc(db, 'public_widget_escalations', sessionId);
    const snap = await getDoc(docRef);
    const nowMs = Date.now();
    const replyMsg: HumanChatMessage = {
      id: `agent_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
      sender: 'agent',
      senderName: sanitizeText(agentDisplayName, 80) || 'Human Support',
      text: cleanText,
      createdAtMs: nowMs,
    };
    if (!snap.exists()) {
      if (!fallbackMeta || sessionId.length < 16) {
        throw new Error('Escalated conversation thread not found.');
      }
      const seeded = Array.isArray(fallbackMeta.initialMessages)
        ? fallbackMeta.initialMessages
        : [];
      const nextMessages: HumanChatMessage[] = [
        ...seeded,
        {
          id: `sys_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
          sender: 'system',
          senderName: 'System',
          text: 'Conversation taken over by human support',
          createdAtMs: nowMs,
        },
        replyMsg,
      ];
      await setDoc(docRef, {
        id: sessionId,
        sessionId,
        workspaceId: sanitizeText(fallbackMeta.workspaceId, 128),
        workspaceOwnerId: sanitizeText(fallbackMeta.workspaceOwnerId, 128),
        agentId: sanitizeText(fallbackMeta.agentId, 128),
        agentName: sanitizeText(fallbackMeta.agentName, 120) || 'Voice Chatbot',
        hostDomain: sanitizeText(fallbackMeta.hostDomain || 'Website', 253),
        status: 'open',
        escalationTrigger: 'Agent reply',
        lastMessage: cleanText,
        unreadByAgent: false,
        messagesJson: serializeEscalationMessages(nextMessages),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return;
    }
    const existing = snap.data();
    const currentMessages = parseEscalationMessagesJson(existing.messagesJson);
    const nextMessages: HumanChatMessage[] = [...currentMessages, replyMsg];
    await updateDoc(docRef, {
      status: 'open',
      lastMessage: cleanText,
      unreadByAgent: false,
      messagesJson: serializeEscalationMessages(nextMessages),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateEscalationStatus(
  sessionId: string,
  status: EscalationStatus,
  systemText?: string,
  fallbackMeta?: {
    workspaceId: string;
    workspaceOwnerId: string;
    agentId: string;
    agentName: string;
    hostDomain?: string;
    initialMessages?: HumanChatMessage[];
  }
) {
  const path = `public_widget_escalations/${sessionId}`;
  try {
    const docRef = doc(db, 'public_widget_escalations', sessionId);
    const snap = await getDoc(docRef);
    const cleanSystemText = systemText ? sanitizeText(systemText, 240) : '';
    const nowMs = Date.now();
    if (!snap.exists()) {
      if (!fallbackMeta) {
        throw new Error('Escalated conversation thread not found.');
      }
      const seeded = Array.isArray(fallbackMeta.initialMessages)
        ? fallbackMeta.initialMessages
        : [];
      const nextMessages: HumanChatMessage[] = cleanSystemText
        ? [
            ...seeded,
            {
              id: `sys_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
              sender: 'system' as const,
              senderName: 'System',
              text: cleanSystemText,
              createdAtMs: nowMs,
            },
          ]
        : seeded;

      await setDoc(docRef, {
        id: sessionId,
        sessionId,
        workspaceId: sanitizeText(fallbackMeta.workspaceId, 128),
        workspaceOwnerId: sanitizeText(fallbackMeta.workspaceOwnerId, 128),
        agentId: sanitizeText(fallbackMeta.agentId, 128),
        agentName: sanitizeText(fallbackMeta.agentName, 120) || 'Voice Chatbot',
        hostDomain: sanitizeText(fallbackMeta.hostDomain || 'Website', 253),
        status,
        escalationTrigger: 'Agent takeover',
        lastMessage:
          cleanSystemText ||
          seeded[seeded.length - 1]?.text?.slice(0, 2000) ||
          'Conversation taken over by human support',
        unreadByAgent: false,
        messagesJson: serializeEscalationMessages(nextMessages),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return;
    }
    const existing = snap.data();
    const currentMessages = parseEscalationMessagesJson(existing.messagesJson);
    const nextMessages = cleanSystemText
      ? [
          ...currentMessages,
          {
            id: `sys_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
            sender: 'system' as const,
            senderName: 'System',
            text: cleanSystemText,
            createdAtMs: nowMs,
          },
        ]
      : currentMessages;

    await updateDoc(docRef, {
      status,
      unreadByAgent: false,
      lastMessage:
        cleanSystemText ||
        String(existing.lastMessage || 'Updated conversation status').slice(0, 2000),
      messagesJson: serializeEscalationMessages(nextMessages),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markEscalationRead(sessionId: string) {
  const path = `public_widget_escalations/${sessionId}`;
  try {
    await updateDoc(doc(db, 'public_widget_escalations', sessionId), {
      unreadByAgent: false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markEscalationUnread(sessionId: string) {
  const path = `public_widget_escalations/${sessionId}`;
  try {
    await updateDoc(doc(db, 'public_widget_escalations', sessionId), {
      unreadByAgent: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function upsertConversationMeta(
  sessionId: string,
  metaPatch: Partial<ConversationMeta>,
  options?: {
    unreadByAgent?: boolean;
    desiredStatus?: EscalationStatus;
    appendSystemText?: string;
    systemMessageId?: string;
    fallbackMeta?: {
      workspaceId: string;
      workspaceOwnerId: string;
      agentId: string;
      agentName: string;
      hostDomain?: string;
      initialMessages?: HumanChatMessage[];
    };
  }
) {
  if (!sessionId || sessionId.length < 16) {
    return;
  }
  const path = `public_widget_escalations/${sessionId}`;
  const cleanSystemText = options?.appendSystemText
    ? sanitizeText(options.appendSystemText, 240)
    : '';
  const buildSystemMsg = (): HumanChatMessage | null =>
    cleanSystemText
      ? {
          id:
            options?.systemMessageId ||
            `sys_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          sender: 'system' as const,
          senderName: 'System',
          text: cleanSystemText,
          createdAtMs: Date.now(),
        }
      : null;

  try {
    const docRef = doc(db, 'public_widget_escalations', sessionId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      const fb = options?.fallbackMeta;
      if (!fb) return;
      const seeded = Array.isArray(fb.initialMessages) ? fb.initialMessages : [];
      const nextMeta: ConversationMeta = {
        ...(metaPatch.title !== undefined ? { title: metaPatch.title } : {}),
        ...(metaPatch.tags !== undefined ? { tags: metaPatch.tags } : {}),
        ...(metaPatch.important !== undefined ? { important: metaPatch.important } : {}),
        ...(metaPatch.locked !== undefined ? { locked: metaPatch.locked } : {}),
        ...(metaPatch.visitorIp !== undefined ? { visitorIp: metaPatch.visitorIp } : {}),
      };
      const sysMsg = buildSystemMsg();
      const nextMessages = applyConversationMetaMessage(
        sysMsg ? [...seeded, sysMsg] : seeded,
        nextMeta
      );
      const lastVisible = stripConversationMetaMessage(nextMessages).slice(-1)[0];
      const desiredStatus = options?.desiredStatus || 'ai_resumed';
      await setDoc(docRef, {
        id: sessionId,
        sessionId,
        workspaceId: sanitizeText(fb.workspaceId, 128),
        workspaceOwnerId: sanitizeText(fb.workspaceOwnerId, 128),
        agentId: sanitizeText(fb.agentId, 128),
        agentName: sanitizeText(fb.agentName, 120) || 'Voice Chatbot',
        hostDomain: sanitizeText(fb.hostDomain || 'Website', 253),
        status: 'open',
        escalationTrigger: 'Conversation metadata',
        lastMessage:
          (lastVisible?.text || 'Conversation updated').slice(0, 2000) ||
          'Conversation updated',
        unreadByAgent: options?.unreadByAgent ?? false,
        messagesJson: serializeEscalationMessages(nextMessages),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (desiredStatus !== 'open') {
        await updateDoc(docRef, {
          status: desiredStatus,
          updatedAt: serverTimestamp(),
        });
      }
      return;
    }

    const existing = snap.data();
    const currentMessages = parseEscalationMessagesJson(existing.messagesJson);
    const currentMeta = extractConversationMeta(currentMessages);
    const mergedMeta: ConversationMeta = {
      ...currentMeta,
      ...metaPatch,
    };
    if (metaPatch.title === '') delete mergedMeta.title;
    if (metaPatch.tags && metaPatch.tags.length === 0) delete mergedMeta.tags;
    if (metaPatch.important === false) delete mergedMeta.important;
    if (metaPatch.locked === false) delete mergedMeta.locked;

    const sysMsg = buildSystemMsg();
    const nextMessages = applyConversationMetaMessage(
      sysMsg ? [...currentMessages, sysMsg] : currentMessages,
      mergedMeta
    );
    const updatePayload: Record<string, unknown> = {
      messagesJson: serializeEscalationMessages(nextMessages),
      updatedAt: serverTimestamp(),
    };
    if (typeof options?.unreadByAgent === 'boolean') {
      updatePayload.unreadByAgent = options.unreadByAgent;
    }
    if (options?.desiredStatus) {
      updatePayload.status = options.desiredStatus;
    }
    await updateDoc(docRef, updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function editEscalationMessage(
  sessionId: string,
  messageId: string,
  newText: string
) {
  const cleanText = sanitizeText(newText, 2000);
  if (!cleanText) throw new Error('Message cannot be empty.');
  const path = `public_widget_escalations/${sessionId}`;
  try {
    const docRef = doc(db, 'public_widget_escalations', sessionId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      throw new Error('Escalated conversation thread not found.');
    }
    const existing = snap.data();
    const currentMessages = parseEscalationMessagesJson(existing.messagesJson);
    const updatedMessages = currentMessages.map((m) =>
      m.id === messageId ? { ...m, text: cleanText } : m
    );
    const lastMsg = updatedMessages[updatedMessages.length - 1];
    await updateDoc(docRef, {
      lastMessage: lastMsg ? lastMsg.text.slice(0, 2000) : String(existing.lastMessage || ''),
      messagesJson: serializeEscalationMessages(updatedMessages),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteEscalationSession(sessionId: string) {
  const path = `public_widget_escalations/${sessionId}`;
  try {
    await deleteDoc(doc(db, 'public_widget_escalations', sessionId));
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code !== 'not-found') {
      throw error;
    }
  }
}

export async function deleteConversationLogInDb(
  workspaceId: string,
  workspaceOwnerId: string,
  currentUid: string,
  sessionId: string,
  isEscalated?: boolean
) {
  if (!workspaceId || !workspaceOwnerId || !currentUid) {
    throw new Error('Workspace not ready.');
  }

  const turnsPath = 'public_widget_turns';
  let snap = null;

  try {
    const primaryQuery = query(
      collection(db, turnsPath),
      where('workspaceId', '==', workspaceId),
      where('workspaceOwnerId', '==', workspaceOwnerId),
      where('sessionId', '==', sessionId)
    );
    snap = await getDocs(primaryQuery);
  } catch {
    // The fallback query can find older turn records that only contain the owner ID.
  }

  if (!snap || snap.empty) {
    try {
      const fallbackQuery = query(
        collection(db, turnsPath),
        where('workspaceOwnerId', '==', workspaceOwnerId),
        where('sessionId', '==', sessionId)
      );
      snap = await getDocs(fallbackQuery);
    } catch (error) {
      throw error;
    }
  }

  if (snap && !snap.empty) {
    for (let i = 0; i < snap.docs.length; i += 10) {
      const chunk = snap.docs.slice(i, i + 10);
      try {
        const batch = writeBatch(db);
        chunk.forEach((d) => batch.delete(d.ref));
        await batch.commit();
      } catch {
        const results = await Promise.allSettled(
          chunk.map((d) => deleteDoc(d.ref))
        );
        const failed = results.find(
          (result): result is PromiseRejectedResult => result.status === 'rejected'
        );
        if (failed) throw failed.reason;
      }
    }
  }

  if (isEscalated) {
    await deleteEscalationSession(sessionId);
  }
}

export async function getAgentCalls(agentId: string): Promise<CallRecord[]> {
  try {
    const q = query(collection(db, 'public_widget_turns'), where('agentId', '==', agentId));
    const snap = await getDocs(q);
    const grouped = new Map<string, { sessionId: string; agentId: string; agentName: string; hostDomain: string; turns: { ms: number; label: string; user: string; reply: string }[] }>();
    snap.docs.forEach((d) => {
      const data = d.data();
      const sessionId = String(data.sessionId || d.id);
      const createdAt = data.createdAt;
      const ms = createdAt instanceof Timestamp ? createdAt.toMillis() : Date.now();
      const timeStr = createdAt instanceof Timestamp ? createdAt.toDate().toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Just now';
      const existing = grouped.get(sessionId) || { sessionId, agentId, agentName: String(data.agentName || 'Voice Chatbot'), hostDomain: String(data.hostDomain || 'Website Widget'), turns: [] };
      existing.turns.push({ ms, label: timeStr, user: String(data.userMessage || ''), reply: String(data.assistantReply || '') });
      grouped.set(sessionId, existing);
    });
    return Array.from(grouped.values()).map((grp) => {
      grp.turns.sort((a, b) => a.ms - b.ms);
      const last = grp.turns[grp.turns.length - 1];
      const transcript = grp.turns.map((t) => `Visitor: ${t.user}\n${grp.agentName}: ${t.reply}`).join('\n\n');
      return {
        id: grp.sessionId,
        workspaceId: '',
        agentId: grp.agentId,
        agentName: grp.agentName,
        sourceDomain: grp.hostDomain || 'Website Widget',
        callerName: 'Anonymous',
        durationSeconds: Math.max(15, grp.turns.length * 28),
        callStatus: 'completed',
        timestamp: last?.label || 'Just now',
        createdAtMs: last?.ms || Date.now(),
        transcript,
      };
    });
  } catch (error) {
    console.warn('getAgentCalls error:', error);
    return [];
  }
}

export async function getAgentLeads(agentId: string): Promise<Lead[]> {
  try {
    const q = query(collection(db, 'public_widget_leads'), where('agentId', '==', agentId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        workspaceId: data.workspaceId || '',
        workspaceOwnerId: data.workspaceOwnerId || '',
        memberUids: [],
        agentId,
        agentName: data.agentName || 'Voice Chatbot',
        visitorName: data.visitorName || 'Website Visitor',
        visitorEmail: data.visitorEmail || '',
        visitorPhone: data.visitorPhone || '',
        company: data.company || '',
        inquirySummary: data.inquirySummary || '',
        sourcePageUrl: data.sourcePageUrl || '',
        status: (data.status as LeadStatus) || 'New',
        storageCollection: 'public_widget',
        createdAt: formatTimestamp(data.createdAt),
        updatedAt: formatTimestamp(data.updatedAt),
      };
    });
  } catch (error) {
    console.warn('getAgentLeads error:', error);
    return [];
  }
}

export async function getAgentKnowledgeSources(agentId: string): Promise<KnowledgeSource[]> {
  try {
    return [];
  } catch {
    return [];
  }
}

export async function updateAgentCallEscalationStatus(
  workspaceId: string,
  sessionId: string,
  status: 'open' | 'closed' | 'ai_resumed',
  systemMessage?: string
) {
  const path = `public_widget_escalations/${sessionId}`;
  try {
    const docRef = doc(db, 'public_widget_escalations', sessionId);
    const snap = await getDoc(docRef);
    const updates: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (snap.exists() && systemMessage) {
      const existing = snap.data();
      const currentMessages = parseEscalationMessagesJson(existing.messagesJson);
      const nowMs = Date.now();
      const nextMessages = [
        ...currentMessages,
        {
          id: `sys_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
          sender: 'system' as const,
          senderName: 'System',
          text: sanitizeText(systemMessage, 2000),
          createdAtMs: nowMs,
        },
      ];
      updates.messagesJson = serializeEscalationMessages(nextMessages);
      updates.lastMessage = sanitizeText(systemMessage, 2000);
    }
    if (snap.exists()) {
      await updateDoc(docRef, updates);
    } else {
      await setDoc(docRef, {
        id: sessionId,
        sessionId,
        workspaceId,
        status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }, { merge: true });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveAgentLeadTags(agentId: string, leadId: string, tags: string[]) {
  try {
    await updateDoc(doc(db, 'public_widget_escalations', leadId), {
      tags: tags.map(t => sanitizeText(t, 40)).filter(Boolean),
      updatedAt: serverTimestamp(),
    });
  } catch {
    try {
      await updateDoc(doc(db, 'public_widget_leads', leadId), {
        tags: tags.map(t => sanitizeText(t, 40)).filter(Boolean),
        updatedAt: serverTimestamp(),
      });
    } catch {}
  }
}

export async function saveAgentLeadNotes(leadId: string, notes: string) {
  try {
    await updateDoc(doc(db, 'public_widget_leads', leadId), {
      notes: sanitizeText(notes, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch {}
}

export async function updateAgentCallTitle(sessionId: string, title: string) {
  try {
    await updateDoc(doc(db, 'public_widget_escalations', sessionId), {
      title: sanitizeText(title, 120),
      updatedAt: serverTimestamp(),
    });
  } catch {}
}

// --- Agent Widgets & Custom Actions ---

const VALID_SCHEMA_TYPES: WidgetSchemaFieldType[] = [
  'string',
  'number',
  'boolean',
  'array',
  'object',
];

function sanitizeSchemaFields(fields: unknown): WidgetSchemaField[] {
  if (!Array.isArray(fields)) return [];
  const result: WidgetSchemaField[] = [];
  const seen = new Set<string>();
  for (const item of fields.slice(0, 30)) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Record<string, unknown>;
    const cleanKey = String(raw.key || '')
      .trim()
      .replace(/[^a-zA-Z0-9_.-]/g, '')
      .slice(0, 64);
    if (!cleanKey || seen.has(cleanKey)) continue;
    seen.add(cleanKey);
    const type = VALID_SCHEMA_TYPES.includes(raw.type as WidgetSchemaFieldType)
      ? (raw.type as WidgetSchemaFieldType)
      : 'string';
    result.push({
      key: cleanKey,
      type,
      description: sanitizeText(String(raw.description || ''), 240),
      required: Boolean(raw.required),
    });
  }
  return result;
}

function sanitizeJsonSafeValue(value: unknown, depth = 0): unknown {
  if (depth > 4) return null;
  if (value === null || value === undefined) return '';
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'string') return value.slice(0, 2000);
  if (Array.isArray(value)) {
    return value.slice(0, 30).map((item) => sanitizeJsonSafeValue(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>).slice(0, 40)) {
      if (v === undefined || typeof v === 'function' || typeof v === 'symbol') continue;
      const cleanKey = String(k).trim().slice(0, 64);
      if (!cleanKey) continue;
      out[cleanKey] = sanitizeJsonSafeValue(v, depth + 1);
    }
    return out;
  }
  return String(value).slice(0, 500);
}

function sanitizeExampleMap(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const cleaned = sanitizeJsonSafeValue(raw, 0);
  return cleaned && typeof cleaned === 'object' && !Array.isArray(cleaned)
    ? (cleaned as Record<string, unknown>)
    : {};
}

function sanitizeNamedExamples(raw: unknown): WidgetNamedExample[] {
  if (!Array.isArray(raw)) return [];
  const out: WidgetNamedExample[] = [];
  for (let i = 0; i < Math.min(raw.length, 15); i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const name = sanitizeText(String(obj.name || `Example ${i + 1}`), 80);
    if (!name) continue;
    const id =
      String(obj.id || `ex_${i + 1}`)
        .replace(/[^a-zA-Z0-9_-]/g, '')
        .slice(0, 64) || `ex_${i + 1}`;
    out.push({
      id,
      name,
      data: sanitizeExampleMap(obj.data),
    });
  }
  return out;
}

function sanitizeWidgetCode(rawCode: string): string {
  return String(rawCode || '').trim().slice(0, 15000);
}

export function sanitizeActionToolName(rawName: string): string {
  let slug = String(rawName || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!slug || !/^[a-zA-Z]/.test(slug)) {
    slug = `action_${slug || 'tool'}`;
  }
  return slug.slice(0, 64);
}

function sanitizeActionHeaders(raw: unknown): ActionHeaderEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: ActionHeaderEntry[] = [];
  for (const item of raw.slice(0, 20)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const key = String(obj.key || '')
      .replace(/[\r\n]/g, '')
      .trim()
      .slice(0, 100);
    const value = String(obj.value || '')
      .replace(/[\r\n]/g, '')
      .trim()
      .slice(0, 500);
    if (!key) continue;
    out.push({ key, value });
  }
  return out;
}

export function subscribeWorkspaceWidgets(
  workspaceId: string,
  uid: string,
  onData: (items: AgentWidget[]) => void
) {
  const path = `workspaces/${workspaceId}/agent_widgets`;
  const q = query(
    collection(db, path),
    where('workspaceId', '==', workspaceId),
    where('memberUids', 'array-contains', uid)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: AgentWidget[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.id || d.id),
          workspaceId: String(data.workspaceId || workspaceId),
          workspaceOwnerId: String(data.workspaceOwnerId || ''),
          memberUids: Array.isArray(data.memberUids) ? data.memberUids : [uid],
          createdBy: String(data.createdBy || ''),
          agentId: String(data.agentId || ''),
          name: String(data.name || 'Untitled Widget'),
          description: data.description ? String(data.description) : undefined,
          code: String(data.code || ''),
          schemaFields: sanitizeSchemaFields(data.schemaFields),
          defaultExample: sanitizeExampleMap(data.defaultExample),
          namedExamples: sanitizeNamedExamples(data.namedExamples),
          createdAt: formatTimestamp(data.createdAt),
          updatedAt: formatTimestamp(data.updatedAt),
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeWorkspaceActions(
  workspaceId: string,
  uid: string,
  onData: (items: AgentAction[]) => void
) {
  const path = `workspaces/${workspaceId}/agent_actions`;
  const q = query(
    collection(db, path),
    where('workspaceId', '==', workspaceId),
    where('memberUids', 'array-contains', uid)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: AgentAction[] = snapshot.docs.map((d) => {
        const data = d.data();
        const actionType: AgentActionType =
          data.actionType === 'call_api_and_show_widget'
            ? 'call_api_and_show_widget'
            : 'show_widget';
        return {
          id: String(data.id || d.id),
          workspaceId: String(data.workspaceId || workspaceId),
          workspaceOwnerId: String(data.workspaceOwnerId || ''),
          memberUids: Array.isArray(data.memberUids) ? data.memberUids : [uid],
          createdBy: String(data.createdBy || ''),
          agentId: String(data.agentId || ''),
          name: String(data.name || 'Untitled Action'),
          toolName: sanitizeActionToolName(String(data.toolName || data.name || 'custom_action')),
          description: String(data.description || ''),
          actionType,
          enabled: Boolean(data.enabled),
          widgetId: String(data.widgetId || ''),
          apiUrl: data.apiUrl ? String(data.apiUrl) : '',
          apiMethod: data.apiMethod === 'POST' ? 'POST' : 'GET',
          apiHeaders: sanitizeActionHeaders(data.apiHeaders),
          syncInputsWithWidget: Boolean(data.syncInputsWithWidget),
          inputFields: sanitizeSchemaFields(data.inputFields),
          createdAt: formatTimestamp(data.createdAt),
          updatedAt: formatTimestamp(data.updatedAt),
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createAgentWidgetInDb(
  workspace: Workspace,
  uid: string,
  input: {
    agentId: string;
    name: string;
    description?: string;
    code: string;
    schemaFields: WidgetSchemaField[];
    defaultExample: Record<string, unknown>;
    namedExamples?: WidgetNamedExample[];
  }
): Promise<string> {
  const widgetId = generateId('widget');
  const path = `workspaces/${workspace.id}/agent_widgets/${widgetId}`;
  const now = serverTimestamp();
  const cleanName = sanitizeText(input.name, 100) || 'Untitled Widget';
  const cleanCode = sanitizeWidgetCode(input.code) || '<Card>\n  <Title value="New Widget" />\n</Card>';
  const payload: Record<string, unknown> = {
    id: widgetId,
    workspaceId: workspace.id,
    workspaceOwnerId: workspace.ownerId,
    memberUids: workspace.memberUids,
    createdBy: uid,
    agentId: sanitizeText(input.agentId, 128),
    name: cleanName,
    description: sanitizeText(input.description || '', 500),
    code: cleanCode,
    schemaFields: sanitizeSchemaFields(input.schemaFields),
    defaultExample: sanitizeExampleMap(input.defaultExample),
    namedExamples: sanitizeNamedExamples(input.namedExamples),
    createdAt: now,
    updatedAt: now,
  };

  try {
    await setDoc(doc(db, path), payload);
    return widgetId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAgentWidgetInDb(
  workspaceId: string,
  widgetId: string,
  updates: Partial<{
    name: string;
    description: string;
    code: string;
    schemaFields: WidgetSchemaField[];
    defaultExample: Record<string, unknown>;
    namedExamples: WidgetNamedExample[];
  }>
) {
  const path = `workspaces/${workspaceId}/agent_widgets/${widgetId}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.name !== undefined) {
    payload.name = sanitizeText(updates.name, 100) || 'Untitled Widget';
  }
  if (updates.description !== undefined) {
    payload.description = sanitizeText(updates.description, 500);
  }
  if (updates.code !== undefined) {
    const cleanCode = sanitizeWidgetCode(updates.code);
    if (cleanCode) payload.code = cleanCode;
  }
  if (updates.schemaFields !== undefined) {
    payload.schemaFields = sanitizeSchemaFields(updates.schemaFields);
  }
  if (updates.defaultExample !== undefined) {
    payload.defaultExample = sanitizeExampleMap(updates.defaultExample);
  }
  if (updates.namedExamples !== undefined) {
    payload.namedExamples = sanitizeNamedExamples(updates.namedExamples);
  }

  try {
    await updateDoc(doc(db, path), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAgentWidgetInDb(workspaceId: string, widgetId: string) {
  const path = `workspaces/${workspaceId}/agent_widgets/${widgetId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createAgentActionInDb(
  workspace: Workspace,
  uid: string,
  input: {
    agentId: string;
    name: string;
    toolName?: string;
    description: string;
    actionType: AgentActionType;
    enabled: boolean;
    widgetId: string;
    apiUrl?: string;
    apiMethod?: 'GET' | 'POST';
    apiHeaders?: ActionHeaderEntry[];
    syncInputsWithWidget?: boolean;
    inputFields: WidgetSchemaField[];
  }
): Promise<string> {
  const actionId = generateId('action');
  const path = `workspaces/${workspace.id}/agent_actions/${actionId}`;
  const now = serverTimestamp();
  const cleanName = sanitizeText(input.name, 100) || 'New Action';
  const cleanToolName = sanitizeActionToolName(input.toolName || cleanName);

  const payload: Record<string, unknown> = {
    id: actionId,
    workspaceId: workspace.id,
    workspaceOwnerId: workspace.ownerId,
    memberUids: workspace.memberUids,
    createdBy: uid,
    agentId: sanitizeText(input.agentId, 128),
    name: cleanName,
    toolName: cleanToolName,
    description: sanitizeText(input.description || cleanName, 1000) || cleanName,
    actionType:
      input.actionType === 'call_api_and_show_widget'
        ? 'call_api_and_show_widget'
        : 'show_widget',
    enabled: Boolean(input.enabled),
    widgetId: String(input.widgetId || '')
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 128),
    apiUrl: sanitizeText(input.apiUrl || '', 1000),
    apiMethod: input.apiMethod === 'POST' ? 'POST' : 'GET',
    apiHeaders: sanitizeActionHeaders(input.apiHeaders),
    syncInputsWithWidget: Boolean(input.syncInputsWithWidget),
    inputFields: sanitizeSchemaFields(input.inputFields),
    createdAt: now,
    updatedAt: now,
  };

  try {
    await setDoc(doc(db, path), payload);
    return actionId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAgentActionInDb(
  workspaceId: string,
  actionId: string,
  updates: Partial<{
    name: string;
    toolName: string;
    description: string;
    actionType: AgentActionType;
    enabled: boolean;
    widgetId: string;
    apiUrl: string;
    apiMethod: 'GET' | 'POST';
    apiHeaders: ActionHeaderEntry[];
    syncInputsWithWidget: boolean;
    inputFields: WidgetSchemaField[];
  }>
) {
  const path = `workspaces/${workspaceId}/agent_actions/${actionId}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.name !== undefined) {
    payload.name = sanitizeText(updates.name, 100) || 'Untitled Action';
  }
  if (updates.toolName !== undefined) {
    payload.toolName = sanitizeActionToolName(updates.toolName);
  }
  if (updates.description !== undefined) {
    payload.description = sanitizeText(updates.description, 1000) || 'Custom action';
  }
  if (updates.actionType !== undefined) {
    payload.actionType =
      updates.actionType === 'call_api_and_show_widget'
        ? 'call_api_and_show_widget'
        : 'show_widget';
  }
  if (updates.enabled !== undefined) {
    payload.enabled = Boolean(updates.enabled);
  }
  if (updates.widgetId !== undefined) {
    payload.widgetId = String(updates.widgetId || '')
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 128);
  }
  if (updates.apiUrl !== undefined) {
    payload.apiUrl = sanitizeText(updates.apiUrl, 1000);
  }
  if (updates.apiMethod !== undefined) {
    payload.apiMethod = updates.apiMethod === 'POST' ? 'POST' : 'GET';
  }
  if (updates.apiHeaders !== undefined) {
    payload.apiHeaders = sanitizeActionHeaders(updates.apiHeaders);
  }
  if (updates.syncInputsWithWidget !== undefined) {
    payload.syncInputsWithWidget = Boolean(updates.syncInputsWithWidget);
  }
  if (updates.inputFields !== undefined) {
    payload.inputFields = sanitizeSchemaFields(updates.inputFields);
  }

  try {
    await updateDoc(doc(db, path), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAgentActionInDb(workspaceId: string, actionId: string) {
  const path = `workspaces/${workspaceId}/agent_actions/${actionId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncPublicWidgetToolsBundle(
  workspaceId: string,
  agentId: string,
  actions: AgentAction[],
  widgets: AgentWidget[]
) {
  const agentActions = actions
    .filter((a) => a.agentId === agentId && a.enabled && a.widgetId)
    .slice(0, 30)
    .map((a) => ({
      id: a.id,
      agentId: a.agentId,
      name: sanitizeText(a.name, 100),
      toolName: sanitizeActionToolName(a.toolName || a.name),
      description: sanitizeText(a.description, 1000),
      actionType: a.actionType,
      enabled: true,
      widgetId: a.widgetId,
      apiUrl: a.actionType === 'call_api_and_show_widget' ? sanitizeText(a.apiUrl || '', 1000) : '',
      apiMethod: a.apiMethod === 'POST' ? 'POST' : 'GET',
      syncInputsWithWidget: Boolean(a.syncInputsWithWidget),
      inputFields: sanitizeSchemaFields(a.inputFields),
    }));

  const agentWidgets = widgets
    .filter((w) => w.agentId === agentId)
    .slice(0, 30)
    .map((w) => ({
      id: w.id,
      agentId: w.agentId,
      name: sanitizeText(w.name, 100),
      description: sanitizeText(w.description || '', 500),
      code: sanitizeWidgetCode(w.code),
      schemaFields: sanitizeSchemaFields(w.schemaFields),
      defaultExample: sanitizeExampleMap(w.defaultExample),
    }));

  try {
    await setDoc(doc(db, 'public_widgets', agentId, 'tools', 'bundle'), {
      agentId,
      workspaceId,
      actions: agentActions,
      widgets: agentWidgets,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Public widget tools sync notice:', err);
  }
}

function buildIntegrationId(provider: string, agentId: string): string {
  const cleanProvider = provider.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'integration';
  const cleanAgent = agentId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80) || 'agent';
  return `${cleanProvider}_${cleanAgent}`.slice(0, 128);
}

function isPermissionDeniedError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = 'code' in error ? String((error as { code?: unknown }).code || '') : '';
  const msg = error instanceof Error ? error.message : String(error);
  return (
    code === 'permission-denied' ||
    code.endsWith('/permission-denied') ||
    /missing or insufficient permissions/i.test(msg)
  );
}

function localIntegrationsKey(workspaceId: string): string {
  return `cadence_ws_integrations_${workspaceId}`;
}

function readLocalIntegrations(workspaceId: string): AgentIntegration[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(localIntegrationsKey(workspaceId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AgentIntegration[]) : [];
  } catch {
    return [];
  }
}

function writeLocalIntegrations(workspaceId: string, items: AgentIntegration[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(localIntegrationsKey(workspaceId), JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function subscribeWorkspaceIntegrations(
  workspaceId: string,
  uid: string,
  onData: (items: AgentIntegration[]) => void
) {
  const path = `workspaces/${workspaceId}/integrations`;
  const q = query(
    collection(db, path),
    where('workspaceId', '==', workspaceId),
    where('memberUids', 'array-contains', uid)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: AgentIntegration[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.id || d.id),
          workspaceId: String(data.workspaceId || workspaceId),
          workspaceOwnerId: String(data.workspaceOwnerId || ''),
          memberUids: Array.isArray(data.memberUids) ? data.memberUids : [uid],
          createdBy: String(data.createdBy || ''),
          agentId: String(data.agentId || ''),
          provider: String(data.provider || ''),
          status: data.status === 'disconnected' ? 'disconnected' : 'connected',
          accountName: data.accountName ? String(data.accountName) : undefined,
          accountEmail: data.accountEmail ? String(data.accountEmail) : undefined,
          accountUri: data.accountUri ? String(data.accountUri) : undefined,
          organizationUri: data.organizationUri ? String(data.organizationUri) : undefined,
          schedulingUrl: data.schedulingUrl ? String(data.schedulingUrl) : undefined,
          eventTypeUri: data.eventTypeUri ? String(data.eventTypeUri) : undefined,
          eventTypeName: data.eventTypeName ? String(data.eventTypeName) : undefined,
          eventTypeDuration:
            typeof data.eventTypeDuration === 'number' && Number.isFinite(data.eventTypeDuration)
              ? data.eventTypeDuration
              : undefined,
          webhookUri: data.webhookUri ? String(data.webhookUri) : undefined,
          sealedToken: data.sealedToken ? String(data.sealedToken) : undefined,
          configValue: data.configValue ? String(data.configValue) : undefined,
          createdAt: formatTimestamp(data.createdAt),
          updatedAt: formatTimestamp(data.updatedAt),
        };
      });
      onData(items);
    },
    (error) => {
      if (isPermissionDeniedError(error)) {
        console.warn(
          'Firestore integrations collection lacks deployed rules yet; falling back to local cache.'
        );
        onData(readLocalIntegrations(workspaceId));
        return;
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function upsertAgentIntegrationInDb(
  workspace: Workspace,
  uid: string,
  input: {
    agentId: string;
    provider: string;
    status: 'connected' | 'disconnected';
    accountName?: string;
    accountEmail?: string;
    accountUri?: string;
    organizationUri?: string;
    schedulingUrl?: string;
    eventTypeUri?: string;
    eventTypeName?: string;
    eventTypeDuration?: number;
    webhookUri?: string;
    sealedToken?: string;
    configValue?: string;
  }
): Promise<AgentIntegration> {
  const cleanAgentId = input.agentId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const cleanProvider = sanitizeText(input.provider, 60) || 'calendly';
  const integrationId = buildIntegrationId(cleanProvider, cleanAgentId);
  const path = `workspaces/${workspace.id}/integrations/${integrationId}`;
  const docRef = doc(db, path);

  const optionalFields: Record<string, unknown> = {};
  if (input.accountName !== undefined) {
    optionalFields.accountName = sanitizeText(input.accountName, 160);
  }
  if (input.accountEmail !== undefined) {
    optionalFields.accountEmail = sanitizeText(input.accountEmail, 200);
  }
  if (input.accountUri !== undefined) {
    optionalFields.accountUri = sanitizeText(input.accountUri, 300);
  }
  if (input.organizationUri !== undefined) {
    optionalFields.organizationUri = sanitizeText(input.organizationUri, 300);
  }
  if (input.schedulingUrl !== undefined) {
    optionalFields.schedulingUrl = sanitizeText(input.schedulingUrl, 500);
  }
  if (input.eventTypeUri !== undefined) {
    optionalFields.eventTypeUri = sanitizeText(input.eventTypeUri, 300);
  }
  if (input.eventTypeName !== undefined) {
    optionalFields.eventTypeName = sanitizeText(input.eventTypeName, 160);
  }
  if (
    typeof input.eventTypeDuration === 'number' &&
    Number.isFinite(input.eventTypeDuration) &&
    input.eventTypeDuration >= 1 &&
    input.eventTypeDuration <= 1440
  ) {
    optionalFields.eventTypeDuration = Math.round(input.eventTypeDuration);
  }
  if (input.webhookUri !== undefined) {
    optionalFields.webhookUri = sanitizeText(input.webhookUri, 300);
  }
  if (input.sealedToken !== undefined) {
    const cleanToken = input.sealedToken.trim().slice(0, 4000);
    if (cleanToken) {
      optionalFields.sealedToken = cleanToken;
    }
  }
  if (input.configValue !== undefined) {
    optionalFields.configValue = sanitizeText(input.configValue, 1000);
  }

  const cleanStatus: 'connected' | 'disconnected' =
    input.status === 'disconnected' ? 'disconnected' : 'connected';
  const isGoogleChat = cleanProvider === 'google-chat';
  const googleProjectNumber =
    typeof optionalFields.configValue === 'string'
      ? optionalFields.configValue.trim()
      : '';

  if (isGoogleChat && cleanStatus === 'connected' && !/^\d{6,20}$/.test(googleProjectNumber)) {
    throw new Error('Please enter a valid numeric Google Cloud project number (6-20 digits).');
  }

  const syncGoogleChatLookup = async (previousProjectNumber?: string) => {
    if (!isGoogleChat) return;
    const prevNum = (previousProjectNumber || '').trim();
    if (prevNum && /^\d{6,20}$/.test(prevNum) && (prevNum !== googleProjectNumber || cleanStatus === 'disconnected')) {
      const oldPublicPath = `public_google_chat_apps/${prevNum}`;
      try {
        await deleteDoc(doc(db, oldPublicPath));
      } catch (err) {
        const code = (err as { code?: string })?.code;
        if (code !== 'not-found') {
          handleFirestoreError(err, OperationType.DELETE, oldPublicPath);
        }
      }
    }

    if (cleanStatus === 'connected' && /^\d{6,20}$/.test(googleProjectNumber)) {
      const publicPath = `public_google_chat_apps/${googleProjectNumber}`;
      const publicRef = doc(db, publicPath);
      let publicSnap;
      try {
        publicSnap = await getDoc(publicRef);
      } catch (err) {
        const code = (err as { code?: string })?.code;
        if (code === 'permission-denied') {
          throw new Error(
            'This Google Cloud project number is already connected to another workspace.'
          );
        }
        handleFirestoreError(err, OperationType.GET, publicPath);
      }

      if (publicSnap && publicSnap.exists()) {
        const existingPublic = publicSnap.data();
        if (existingPublic.workspaceId && existingPublic.workspaceId !== workspace.id) {
          throw new Error(
            'This Google Cloud project number is already connected to another workspace.'
          );
        }
        try {
          await updateDoc(publicRef, {
            agentId: cleanAgentId,
            status: cleanStatus,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          if (isPermissionDeniedError(err)) {
            throw new Error(
              'This Google Cloud project number is already connected to another workspace.'
            );
          }
          handleFirestoreError(err, OperationType.UPDATE, publicPath);
        }
      } else {
        try {
          await setDoc(publicRef, {
            id: googleProjectNumber,
            projectNumber: googleProjectNumber,
            agentId: cleanAgentId,
            workspaceId: workspace.id,
            workspaceOwnerId: workspace.ownerId,
            status: cleanStatus,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          if (isPermissionDeniedError(err)) {
            return;
          }
          handleFirestoreError(err, OperationType.CREATE, publicPath);
        }
      }
    }
  };

  const saveLocalFallback = (): AgentIntegration => {
    const existingList = readLocalIntegrations(workspace.id);
    const existingItem = existingList.find((item) => item.id === integrationId);
    const nowIso = new Date().toISOString();
    const merged: AgentIntegration = {
      ...(existingItem || {
        id: integrationId,
        workspaceId: workspace.id,
        workspaceOwnerId: workspace.ownerId,
        memberUids: workspace.memberUids,
        createdBy: uid,
        agentId: cleanAgentId,
        provider: cleanProvider,
        createdAt: nowIso,
      }),
      status: cleanStatus,
      ...(optionalFields as Partial<AgentIntegration>),
      updatedAt: nowIso,
    };
    const nextList = [
      ...existingList.filter((item) => item.id !== integrationId),
      merged,
    ];
    writeLocalIntegrations(workspace.id, nextList);
    return merged;
  };

  let existingSnap;
  try {
    existingSnap = await getDoc(docRef);
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      return saveLocalFallback();
    }
    handleFirestoreError(error, OperationType.GET, path);
  }

  const now = serverTimestamp();
  if (existingSnap && existingSnap.exists()) {
    const existingData = existingSnap.data();
    const prevGoogleNumber =
      typeof existingData.configValue === 'string' ? existingData.configValue : undefined;
    try {
      await updateDoc(docRef, {
        status: cleanStatus,
        ...optionalFields,
        updatedAt: now,
      });
      await syncGoogleChatLookup(prevGoogleNumber);
      return {
        id: integrationId,
        workspaceId: workspace.id,
        workspaceOwnerId: workspace.ownerId,
        memberUids: workspace.memberUids,
        createdBy: String(existingData.createdBy || uid),
        agentId: cleanAgentId,
        provider: cleanProvider,
        status: cleanStatus,
        accountName:
          (optionalFields.accountName as string | undefined) ??
          (existingData.accountName ? String(existingData.accountName) : undefined),
        accountEmail:
          (optionalFields.accountEmail as string | undefined) ??
          (existingData.accountEmail ? String(existingData.accountEmail) : undefined),
        accountUri:
          (optionalFields.accountUri as string | undefined) ??
          (existingData.accountUri ? String(existingData.accountUri) : undefined),
        organizationUri:
          (optionalFields.organizationUri as string | undefined) ??
          (existingData.organizationUri ? String(existingData.organizationUri) : undefined),
        schedulingUrl:
          (optionalFields.schedulingUrl as string | undefined) ??
          (existingData.schedulingUrl ? String(existingData.schedulingUrl) : undefined),
        eventTypeUri:
          (optionalFields.eventTypeUri as string | undefined) ??
          (existingData.eventTypeUri ? String(existingData.eventTypeUri) : undefined),
        eventTypeName:
          (optionalFields.eventTypeName as string | undefined) ??
          (existingData.eventTypeName ? String(existingData.eventTypeName) : undefined),
        eventTypeDuration:
          (optionalFields.eventTypeDuration as number | undefined) ??
          (typeof existingData.eventTypeDuration === 'number'
            ? existingData.eventTypeDuration
            : undefined),
        webhookUri:
          (optionalFields.webhookUri as string | undefined) ??
          (existingData.webhookUri ? String(existingData.webhookUri) : undefined),
        sealedToken:
          (optionalFields.sealedToken as string | undefined) ??
          (existingData.sealedToken ? String(existingData.sealedToken) : undefined),
        configValue:
          (optionalFields.configValue as string | undefined) ??
          (existingData.configValue ? String(existingData.configValue) : undefined),
      };
    } catch (error) {
      if (error instanceof Error && error.message.includes('Google Cloud project number')) {
        throw error;
      }
      if (isPermissionDeniedError(error)) {
        return saveLocalFallback();
      }
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await syncGoogleChatLookup();
      await setDoc(docRef, {
        id: integrationId,
        workspaceId: workspace.id,
        workspaceOwnerId: workspace.ownerId,
        memberUids: workspace.memberUids,
        createdBy: uid,
        agentId: cleanAgentId,
        provider: cleanProvider,
        status: cleanStatus,
        ...optionalFields,
        createdAt: now,
        updatedAt: now,
      });
      return {
        id: integrationId,
        workspaceId: workspace.id,
        workspaceOwnerId: workspace.ownerId,
        memberUids: workspace.memberUids,
        createdBy: uid,
        agentId: cleanAgentId,
        provider: cleanProvider,
        status: cleanStatus,
        ...(optionalFields as Partial<AgentIntegration>),
      };
    } catch (error) {
      if (error instanceof Error && error.message.includes('Google Cloud project number')) {
        throw error;
      }
      if (isPermissionDeniedError(error)) {
        return saveLocalFallback();
      }
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
  return saveLocalFallback();
}

export async function deleteAgentIntegrationInDb(
  workspaceId: string,
  integrationId: string
) {
  const existingList = readLocalIntegrations(workspaceId);
  if (existingList.length > 0) {
    writeLocalIntegrations(
      workspaceId,
      existingList.filter((item) => item.id !== integrationId)
    );
  }

  const path = `workspaces/${workspaceId}/integrations/${integrationId}`;
  const docRef = doc(db, path);
  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const data = snap.data();
      const projectNumber =
        typeof data.configValue === 'string' ? data.configValue.trim() : '';
      if (data.provider === 'google-chat' && /^\d{6,20}$/.test(projectNumber)) {
        const publicPath = `public_google_chat_apps/${projectNumber}`;
        try {
          await deleteDoc(doc(db, publicPath));
        } catch (err) {
          const code = (err as { code?: string })?.code;
          if (code !== 'not-found' && !isPermissionDeniedError(err)) {
            handleFirestoreError(err, OperationType.DELETE, publicPath);
          }
        }
      }
    }
    await deleteDoc(docRef);
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      return;
    }
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// -------------------------------------------------------------
// Products Catalog Management
// -------------------------------------------------------------

const LOCAL_PRODUCTS_PREFIX = 'cadence_products_';

export function readLocalProducts(workspaceId: string): Product[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(`${LOCAL_PRODUCTS_PREFIX}${workspaceId}`);
    return raw ? (JSON.parse(raw) as Product[]) : [];
  } catch {
    return [];
  }
}

export function writeLocalProducts(workspaceId: string, items: Product[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${LOCAL_PRODUCTS_PREFIX}${workspaceId}`, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export function subscribeWorkspaceProducts(
  workspaceId: string,
  uid: string,
  onData: (items: Product[]) => void
) {
  const localInitial = readLocalProducts(workspaceId);
  if (localInitial.length > 0) {
    onData(localInitial);
  }

  const path = `workspaces/${workspaceId}/products`;
  const q = query(
    collection(db, path),
    where('workspaceId', '==', workspaceId),
    where('memberUids', 'array-contains', uid)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Product[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          workspaceId: data.workspaceId,
          workspaceOwnerId: data.workspaceOwnerId,
          memberUids: data.memberUids || [uid],
          createdBy: data.createdBy,
          agentId: data.agentId || 'all',
          name: data.name,
          sku: data.sku || '',
          price: typeof data.price === 'number' ? data.price : undefined,
          currency: data.currency || 'USD',
          description: data.description || '',
          imageUrl: data.imageUrl || '',
          category: data.category || '',
          inStock: data.inStock !== false,
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : data.createdAt,
          updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : data.updatedAt,
        };
      });

      const currentLocal = readLocalProducts(workspaceId);
      const firestoreIds = new Set(items.map((i) => i.id));
      const unsynced = currentLocal.filter((l) => !firestoreIds.has(l.id));
      const combined = [...items, ...unsynced];

      writeLocalProducts(workspaceId, combined);
      onData(combined);
    },
    (err) => {
      const cached = readLocalProducts(workspaceId);
      onData(cached);
      if (!isPermissionDeniedError(err)) {
        console.warn('Products subscription fallback to local cache:', err);
      }
    }
  );
}

export async function createProductInDb(
  workspaceId: string,
  ownerId: string,
  uid: string,
  agentId: string,
  input: {
    name: string;
    sku?: string;
    price?: number;
    currency?: string;
    description?: string;
    imageUrl?: string;
    category?: string;
    inStock: boolean;
  }
): Promise<Product> {
  const productId = `prod_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const now = new Date().toISOString();
  const cleanImageUrl = input.imageUrl?.trim() || '';
  const firestoreSafeImageUrl =
    cleanImageUrl.length <= 1000 ? cleanImageUrl : '';

  const product: Product = {
    id: productId,
    workspaceId,
    workspaceOwnerId: ownerId,
    memberUids: [uid],
    createdBy: uid,
    agentId: sanitizeText(agentId || 'all', 128) || 'all',
    name: sanitizeText(input.name, 160) || 'Product',
    sku: sanitizeText(input.sku || '', 80),
    price:
      typeof input.price === 'number' && Number.isFinite(input.price)
        ? input.price
        : 0,
    currency: sanitizeText(input.currency || 'USD', 10) || 'USD',
    description: sanitizeText(input.description || '', 1000),
    imageUrl: cleanImageUrl,
    category: sanitizeText(input.category || 'General', 80) || 'General',
    inStock: input.inStock !== false,
    createdAt: now,
    updatedAt: now,
  };

  const current = readLocalProducts(workspaceId);
  writeLocalProducts(workspaceId, [product, ...current]);

  const path = `workspaces/${workspaceId}/products/${productId}`;
  const docRef = doc(db, path);
  try {
    await setDoc(docRef, {
      ...product,
      imageUrl: firestoreSafeImageUrl,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (!isPermissionDeniedError(error)) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  return product;
}

export async function updateProductInDb(
  workspaceId: string,
  productId: string,
  updates: Partial<Product>
): Promise<void> {
  const current = readLocalProducts(workspaceId);
  const updatedList = current.map((p) =>
    p.id === productId ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p
  );
  writeLocalProducts(workspaceId, updatedList);

  const path = `workspaces/${workspaceId}/products/${productId}`;
  const docRef = doc(db, path);
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (typeof updates.agentId === 'string' && updates.agentId.trim()) {
      payload.agentId = sanitizeText(updates.agentId, 128);
    }
    if (typeof updates.name === 'string' && updates.name.trim()) {
      payload.name = sanitizeText(updates.name, 160);
    }
    if (typeof updates.sku === 'string') {
      payload.sku = sanitizeText(updates.sku, 80);
    }
    if (typeof updates.price === 'number' && Number.isFinite(updates.price)) {
      payload.price = updates.price;
    }
    if (typeof updates.currency === 'string') {
      payload.currency = sanitizeText(updates.currency, 10) || 'USD';
    }
    if (typeof updates.description === 'string') {
      payload.description = sanitizeText(updates.description, 1000);
    }
    if (typeof updates.imageUrl === 'string') {
      const trimmedImg = updates.imageUrl.trim();
      payload.imageUrl = trimmedImg.length <= 1000 ? trimmedImg : '';
    }
    if (typeof updates.category === 'string') {
      payload.category = sanitizeText(updates.category, 80) || 'General';
    }
    if (typeof updates.inStock === 'boolean') {
      payload.inStock = updates.inStock;
    }
    await updateDoc(docRef, payload);
  } catch (error) {
    if (!isPermissionDeniedError(error)) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}

export async function deleteProductInDb(
  workspaceId: string,
  productId: string
): Promise<void> {
  const current = readLocalProducts(workspaceId);
  writeLocalProducts(
    workspaceId,
    current.filter((p) => p.id !== productId)
  );

  const path = `workspaces/${workspaceId}/products/${productId}`;
  const docRef = doc(db, path);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    if (!isPermissionDeniedError(error)) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
}

