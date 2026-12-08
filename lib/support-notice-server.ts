import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  filterValidEmails,
  sendLeadNotificationEmail,
} from '@/lib/email-server';
import { PublicWidgetConfig } from '@/lib/types';

const EMAIL_IN_TEXT_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const PHONE_IN_TEXT_RE = /(?:\+?\d[\d\s().-]{7,18}\d)/;
const AI_SUPPORT_NOTICE_RE =
  /\b(notif(?:y|ied)|notice|alert(?:ed)?|forward(?:ed)?|pass(?:ed)?\s+(?:this|your|along)|let\s+(?:the|our)\s+(?:support\s+)?team\s+know|reach\s+out|support\s+team\s+(?:has\s+been|will\s+be|was)|team\s+will\s+(?:contact|get\s+back|follow\s+up|reach))\b/i;
const USER_SUPPORT_INTENT_RE =
  /\b(notify|notice|support|team|human|agent|representative|contact\s+me|reach\s+out|follow\s+up|call\s+me|email\s+me|send\s+(?:it|this|that))\b/i;

const NOTICE_TTL_MS = 12 * 60 * 60 * 1000;
const dispatchedNoticeKeys = new Map<string, number>();

function pruneDispatchedMap(now: number) {
  for (const [k, ts] of dispatchedNoticeKeys.entries()) {
    if (now - ts > NOTICE_TTL_MS) {
      dispatchedNoticeKeys.delete(k);
    }
  }
  while (dispatchedNoticeKeys.size > 4000) {
    const oldest = dispatchedNoticeKeys.keys().next().value;
    if (!oldest) break;
    dispatchedNoticeKeys.delete(oldest);
  }
}

function sanitizePlain(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

function cleanCandidateName(raw: string): string {
  let cleaned = raw
    .replace(EMAIL_IN_TEXT_RE, ' ')
    .replace(PHONE_IN_TEXT_RE, ' ')
    .replace(/\b(?:my\s+name\s+is|i'?m|i\s+am|this\s+is|name|email|e-mail|address|is|and|here\s+is|here's|please|notify|support|team|contact|reach|out|to|me|at|with)\b/gi, ' ')
    .replace(/[,:;|/\\-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';
  const words = cleaned
    .split(/\s+/)
    .map((w) => w.replace(/^[^a-zA-Z0-9'-]+|[^a-zA-Z0-9'-]+$/g, ''))
    .filter((w) => w.length >= 1 && !/^\d+$/.test(w));

  if (words.length === 0 || words.length > 4) return '';
  cleaned = words.join(' ').slice(0, 80);
  if (cleaned.length < 2) return '';
  return cleaned;
}

function extractExplicitName(text: string): string {
  const withoutEmail = text.replace(EMAIL_IN_TEXT_RE, ' ').trim();
  const patterns = [
    /(?:my\s+name\s+is|i\s+am|i'm|this\s+is|name\s*[:=-])\s*([a-zA-Z][a-zA-Z' .-]{1,50})/i,
  ];
  for (const re of patterns) {
    const m = withoutEmail.match(re);
    if (m?.[1]) {
      const stop = m[1].split(/\b(?:and|email|e-mail|my|at|is|reach|phone)\b|[,\n;]/i)[0];
      const cleaned = cleanCandidateName(stop || '');
      if (cleaned) return cleaned;
    }
  }
  return cleanCandidateName(withoutEmail);
}

function extractNameFromHistory(
  history: Array<{ speaker: string; content: string }>,
  currentMessage: string
): string {
  const fromCurrent = extractExplicitName(currentMessage);
  if (fromCurrent) return fromCurrent;

  const userTurns = history.filter(
    (m) => m && m.speaker === 'user' && typeof m.content === 'string' && m.content.trim()
  );

  for (let i = userTurns.length - 1; i >= Math.max(0, userTurns.length - 4); i--) {
    const content = userTurns[i].content.trim();
    const explicit = extractExplicitName(content);
    if (explicit) return explicit;
    // Short 1-3 word reply likely answering "what is your name?"
    const plain = content.replace(/[^a-zA-Z' -]/g, ' ').trim();
    const words = plain.split(/\s+/).filter(Boolean);
    if (
      words.length >= 1 &&
      words.length <= 3 &&
      !EMAIL_IN_TEXT_RE.test(content) &&
      !USER_SUPPORT_INTENT_RE.test(content)
    ) {
      return words.join(' ').slice(0, 80);
    }
  }

  return '';
}

function formatNameFromEmail(email: string): string {
  const local = email.split('@')[0] || '';
  const parts = local
    .split(/[._-]+/)
    .filter((p) => p.length > 0 && !/^\d+$/.test(p))
    .slice(0, 3)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase());
  return parts.join(' ').slice(0, 80) || 'Website Visitor';
}

export interface ChatSupportNoticeOutcome {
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

export async function maybeDispatchChatSupportNotice(params: {
  agentId: string;
  agentName: string;
  sessionId?: string;
  userMessage: string;
  assistantReply: string;
  conversationHistory?: Array<{ speaker: string; content: string }>;
  widget?: PublicWidgetConfig | null;
  workspaceMeta?: {
    workspaceId?: string;
    workspaceOwnerId?: string;
    agentName?: string;
  };
  fallbackRecipientEmails?: string[];
  sourcePageUrl?: string;
  hostDomain?: string;
}): Promise<ChatSupportNoticeOutcome> {
  const humanSupportEnabled = Boolean(
    params.widget?.widgetConfig?.humanSupportEnabled
  );
  if (!humanSupportEnabled) {
    return {
      triggered: false,
      sent: false,
      leadSaved: false,
      recipientsCount: 0,
    };
  }

  const history = Array.isArray(params.conversationHistory)
    ? params.conversationHistory
    : [];

  const currentEmailMatch = params.userMessage.match(EMAIL_IN_TEXT_RE);
  const aiMentionsNotice = AI_SUPPORT_NOTICE_RE.test(params.assistantReply || '');
  const userMentionsSupport = USER_SUPPORT_INTENT_RE.test(params.userMessage || '');

  // Look for an email either in the current user message, or in earlier user turns
  // if this turn is asking for/confirming a support notice or the AI claims it notified support.
  let visitorEmail = currentEmailMatch?.[0]?.trim().toLowerCase() || '';
  let emailCameFromCurrentTurn = Boolean(visitorEmail);

  if (!visitorEmail && (aiMentionsNotice || userMentionsSupport)) {
    for (let i = history.length - 1; i >= 0; i--) {
      const turn = history[i];
      if (turn?.speaker !== 'user' || typeof turn.content !== 'string') continue;
      const m = turn.content.match(EMAIL_IN_TEXT_RE);
      if (m?.[0]) {
        visitorEmail = m[0].trim().toLowerCase();
        emailCameFromCurrentTurn = false;
        break;
      }
    }
  }

  if (!visitorEmail) {
    return {
      triggered: false,
      sent: false,
      leadSaved: false,
      recipientsCount: 0,
    };
  }

  const normalizedSession =
    params.sessionId && params.sessionId.trim() ? params.sessionId.trim() : 'default';
  const dedupeKey = `${params.agentId}:${normalizedSession}:${visitorEmail}`;
  const nowMs = Date.now();
  pruneDispatchedMap(nowMs);

  const alreadyDispatched = dispatchedNoticeKeys.has(dedupeKey);
  if (alreadyDispatched && !emailCameFromCurrentTurn && !userMentionsSupport) {
    return {
      triggered: false,
      sent: false,
      leadSaved: false,
      recipientsCount: 0,
    };
  }

  // Also check if history already contained this email in an earlier user turn and user isn't re-asking
  const priorTurnHadSameEmail = history
    .slice(0, -1)
    .some(
      (m) =>
        m?.speaker === 'user' &&
        typeof m.content === 'string' &&
        m.content.toLowerCase().includes(visitorEmail)
    );
  if (alreadyDispatched && priorTurnHadSameEmail) {
    return {
      triggered: false,
      sent: false,
      leadSaved: false,
      recipientsCount: 0,
    };
  }

  // Determine whether this turn should notify support / capture lead:
  // Trigger whenever visitor shares a new email OR AI confirms notifying support OR visitor requests support with email on file.
  if (!emailCameFromCurrentTurn && !aiMentionsNotice && !userMentionsSupport) {
    return {
      triggered: false,
      sent: false,
      leadSaved: false,
      recipientsCount: 0,
    };
  }

  const extractedName = extractNameFromHistory(history, params.userMessage);
  const visitorName = sanitizePlain(
    extractedName || formatNameFromEmail(visitorEmail),
    120
  );

  const phoneMatch =
    params.userMessage.match(PHONE_IN_TEXT_RE) ||
    history
      .filter((m) => m?.speaker === 'user')
      .map((m) => m.content.match(PHONE_IN_TEXT_RE))
      .find(Boolean);
  const visitorPhone = phoneMatch?.[0]
    ? sanitizePlain(phoneMatch[0], 40)
    : undefined;

  const recentVisitorNotes = history
    .filter((m) => m?.speaker === 'user' && typeof m.content === 'string' && m.content.trim())
    .slice(-5)
    .map((m) => m.content.trim())
    .concat(params.userMessage.trim())
    .filter((v, idx, arr) => arr.indexOf(v) === idx)
    .join(' | ');
  const inquirySummary = sanitizePlain(
    recentVisitorNotes || params.userMessage,
    1800
  );

  const agentName = sanitizePlain(
    params.widget?.name || params.workspaceMeta?.agentName || params.agentName,
    120
  ) || 'Support Bot';

  const sourcePageUrl = sanitizePlain(
    params.sourcePageUrl || (params.hostDomain ? `https://${params.hostDomain}` : ''),
    1000
  );

  // Resolve notification recipients across Human Support, Lead Collection, Support Email, and dashboard owner fallback
  const widgetCfg = params.widget?.widgetConfig;
  const recipients = filterValidEmails([
    ...(widgetCfg?.humanSupport?.escalationEmails || []),
    ...(widgetCfg?.leadCollection?.notificationEmails || []),
    ...(widgetCfg?.humanSupport?.newConversationNotificationEmails || []),
    widgetCfg?.supportEmail,
    ...(params.fallbackRecipientEmails || []),
  ]);

  let leadSaved = false;
  const workspaceId =
    params.widget?.workspaceId || sanitizePlain(params.workspaceMeta?.workspaceId, 128);
  const workspaceOwnerId =
    params.widget?.workspaceOwnerId ||
    sanitizePlain(params.workspaceMeta?.workspaceOwnerId, 128);

  if (
    params.widget &&
    params.widget.status === 'Active' &&
    params.widget.leadCaptureEnabled &&
    workspaceId &&
    workspaceOwnerId
  ) {
    try {
      const leadId = `wlead_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const now = serverTimestamp();
      const leadPayload: Record<string, unknown> = {
        id: leadId,
        workspaceId,
        workspaceOwnerId,
        agentId: params.agentId,
        agentName,
        visitorName,
        visitorEmail,
        status: 'New',
        createdAt: now,
        updatedAt: now,
      };
      if (visitorPhone) leadPayload.visitorPhone = visitorPhone;
      if (inquirySummary) leadPayload.inquirySummary = inquirySummary;
      if (sourcePageUrl) leadPayload.sourcePageUrl = sourcePageUrl;

      await setDoc(doc(db, 'public_widget_leads', leadId), leadPayload);
      leadSaved = true;
    } catch (leadErr) {
      console.warn('Auto lead capture write notice:', leadErr);
    }
  }

  let sent = false;
  let error: string | undefined;

  if (recipients.length === 0) {
    error =
      'No support or notification recipient email is configured for this chatbot.';
  } else {
    const emailResult = await sendLeadNotificationEmail({
      to: recipients,
      agentId: params.agentId,
      agentName,
      visitorName,
      visitorEmail,
      visitorPhone,
      inquirySummary,
      sourcePageUrl: sourcePageUrl || undefined,
      replyTo: visitorEmail,
      isSupportNotice: true,
    });
    sent = emailResult.sent;
    if (!emailResult.sent) {
      error = emailResult.error || 'Unable to deliver support notification email.';
    }
  }

  if (sent || leadSaved) {
    dispatchedNoticeKeys.set(dedupeKey, nowMs);
  }

  return {
    triggered: true,
    sent,
    leadSaved,
    visitorName,
    visitorEmail,
    recipientsCount: recipients.length,
    ...(error ? { error } : {}),
    capturedLead: {
      agentId: params.agentId,
      agentName,
      visitorName,
      visitorEmail,
      ...(visitorPhone ? { visitorPhone } : {}),
      ...(inquirySummary ? { inquirySummary } : {}),
      ...(sourcePageUrl ? { sourcePageUrl } : {}),
    },
  };
}
