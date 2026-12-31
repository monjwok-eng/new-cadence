import type { CallRecord, Lead, PublicWidgetFeedback } from '@/lib/types';

export const DAY_MS = 86_400_000;

export type AnalyticsRange = 7 | 30 | 90;

export type AnalyticsMetricKey =
  | 'widgetOpens'
  | 'conversations'
  | 'aiReplies'
  | 'visitors'
  | 'leads'
  | 'escalations'
  | 'unanswered';

export interface AnalyticsDayBucket {
  dayStart: number;
  label: string;
  fullDate: string;
  widgetOpens: number;
  conversations: number;
  aiReplies: number;
  visitors: number;
  leads: number;
  escalations: number;
  unanswered: number;
}

export interface AnalyticsTopicCount {
  topic: string;
  count: number;
}

export interface AnalyticsFaqGroup {
  question: string;
  count: number;
}

export interface AnalyticsUnansweredItem {
  id: string;
  question: string;
  timestamp: string;
}

export interface ComputedAnalytics {
  days: AnalyticsDayBucket[];
  maxMetricValue: number;
  totalConversations: number;
  totalAiReplies: number;
  totalVisitors: number;
  totalLeads: number;
  totalEscalations: number;
  totalUnanswered: number;
  totalWidgetOpens: number;
  convVsPrevPct: number;
  leadsVsPrevPct: number;
  prevConversations: number;
  prevLeadsCount: number;
  classifiedCount: number;
  resolvedCount: number;
  handedOffCount: number;
  negativeCount: number;
  resolvedPct: number | null;
  handedOffPct: number | null;
  negativePct: number | null;
  topicCounts: AnalyticsTopicCount[];
  faqGroups: AnalyticsFaqGroup[];
  unansweredQuestions: AnalyticsUnansweredItem[];
}

export interface AnalyticsFeedbackStats {
  totalRated: number;
  positiveCount: number;
  negativeCount: number;
  positivePct: number;
  negativePct: number;
}

const BUILTIN_TOPIC_RULES: { topic: string; pattern: RegExp }[] = [
  { topic: 'Pricing & Plans', pattern: /\b(price|pricing|cost|plan|plans|subscription|quote|wholesale|discount|fee|fees)\b/i },
  { topic: 'Billing & Invoices', pattern: /\b(bill|billing|invoice|charge|charged|payment|card|receipt|pay)\b/i },
  { topic: 'Orders & Shipping', pattern: /\b(order|orders|ship|shipping|delivery|track|tracking|bulk|stock|inventory)\b/i },
  { topic: 'Returns & Refunds', pattern: /\b(return|returns|refund|refunds|cancel|cancellation|exchange|warranty)\b/i },
  { topic: 'Booking & Demos', pattern: /\b(book|booking|demo|schedule|appointment|calendly|meeting|call back|callback)\b/i },
  { topic: 'Account & Login', pattern: /\b(account|login|log in|sign in|password|reset|signup|sign up|profile)\b/i },
  { topic: 'Technical Support', pattern: /\b(error|bug|issue|problem|broken|fail|failed|help|not working|troubleshoot|fix)\b/i },
  { topic: 'Integrations & API', pattern: /\b(api|webhook|integration|integrate|zapier|slack|zendesk|intercom|shopify|embed|widget)\b/i },
  { topic: 'Product Details', pattern: /\b(product|products|feature|features|spec|specs|size|color|available|details|how does)\b/i },
  { topic: 'Human Support', pattern: /\b(human|person|representative|specialist|live agent|support team|talk to someone|speak to)\b/i },
];

export function startOfLocalDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/**
 * Resolves a record's local day-start timestamp.
 * Prefers `createdAtMs` whenever available to avoid browser-specific Date.parse bugs
 * (e.g., Chrome parsing "Dec 31, 09:30 AM" without a year as year 2001).
 */
export function resolveDayStart(
  createdAtMs: number | undefined,
  rawTimestamp: string | undefined,
  fallbackNowDayStart: number
): number {
  if (typeof createdAtMs === 'number' && Number.isFinite(createdAtMs) && createdAtMs > 0) {
    return startOfLocalDay(createdAtMs);
  }

  if (!rawTimestamp || !rawTimestamp.trim()) {
    return fallbackNowDayStart;
  }

  const trimmed = rawTimestamp.trim();
  const lower = trimmed.toLowerCase();

  if (lower.includes('just now') || lower === 'today') {
    return fallbackNowDayStart;
  }
  if (lower === 'yesterday') {
    return fallbackNowDayStart - DAY_MS;
  }

  const relMatch = lower.match(/^(\d+)\s*([smhdw])\s*ago$/);
  if (relMatch) {
    const amount = Number(relMatch[1]);
    const unit = relMatch[2];
    if (unit === 'd') return fallbackNowDayStart - amount * DAY_MS;
    if (unit === 'w') return fallbackNowDayStart - amount * 7 * DAY_MS;
    return fallbackNowDayStart;
  }

  // Handle labels without an explicit 4-digit year (e.g. "Dec 31, 09:30 AM")
  const hasYear = /\b\d{4}\b/.test(trimmed);
  if (!hasYear) {
    const currentYear = new Date(fallbackNowDayStart).getFullYear();
    const withYear = trimmed.includes(',')
      ? trimmed.replace(',', ` ${currentYear},`)
      : `${trimmed}, ${currentYear}`;
    const parsedWithYear = Date.parse(withYear);
    if (Number.isFinite(parsedWithYear)) {
      const candidateDay = startOfLocalDay(parsedWithYear);
      // If the candidate lands in the future (e.g. Dec 31 viewed on Jan 2), assume previous year.
      if (candidateDay > fallbackNowDayStart + DAY_MS) {
        const prev = new Date(parsedWithYear);
        prev.setFullYear(currentYear - 1);
        return startOfLocalDay(prev.getTime());
      }
      return candidateDay;
    }
  }

  const parsed = Date.parse(trimmed);
  if (Number.isFinite(parsed)) {
    return startOfLocalDay(parsed);
  }

  return fallbackNowDayStart;
}

const VISITOR_SPEAKER_RE = /^(?:visitor|user|customer|caller)\s*:/i;
const SYSTEM_SPEAKER_RE = /^\[?system\]?\s*:/i;
const ANY_SPEAKER_RE = /^([A-Za-z0-9 _.'()-]{1,40})\s*:\s*\S/;

export function countAiReplies(transcript: string): number {
  const trimmed = (transcript || '').trim();
  if (!trimmed) return 0;

  let speakerReplies = 0;
  let visitorTurns = 0;

  for (const rawLine of trimmed.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (SYSTEM_SPEAKER_RE.test(line)) continue;
    if (VISITOR_SPEAKER_RE.test(line)) {
      visitorTurns += 1;
      continue;
    }
    if (ANY_SPEAKER_RE.test(line)) {
      speakerReplies += 1;
    }
  }

  if (speakerReplies > 0) return speakerReplies;
  if (visitorTurns > 0) return visitorTurns;
  return 1;
}

export function extractFirstVisitorQuestion(transcript: string): string {
  if (!transcript) return '';
  for (const rawLine of transcript.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (VISITOR_SPEAKER_RE.test(line)) {
      const cleaned = line.replace(VISITOR_SPEAKER_RE, '').trim();
      if (cleaned) return cleaned;
    }
  }
  return '';
}

export function extractAllVisitorQuestions(transcript: string): string[] {
  if (!transcript) return [];
  const questions: string[] = [];
  for (const rawLine of transcript.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (VISITOR_SPEAKER_RE.test(line)) {
      const cleaned = line.replace(VISITOR_SPEAKER_RE, '').trim();
      if (cleaned && cleaned.length >= 2) {
        questions.push(cleaned);
      }
    }
  }
  return questions;
}

const GENERIC_CALLER_NAMES = new Set([
  '',
  'anonymous',
  'web visitor',
  'website visitor',
  'visitor',
  'guest',
  'unknown',
]);

export function countUniqueVisitors(dayCalls: CallRecord[]): number {
  const keys = new Set<string>();
  for (const c of dayCalls) {
    const normalizedName = (c.callerName || '').trim().toLowerCase();
    if (normalizedName && !GENERIC_CALLER_NAMES.has(normalizedName)) {
      keys.add(`name:${normalizedName}`);
    } else {
      keys.add(`session:${c.id}`);
    }
  }
  return keys.size;
}

export function isEscalationCall(call: CallRecord): boolean {
  return (
    Boolean(call.isEscalated) ||
    call.callStatus === 'missed' ||
    /\b(escalat\w*|human support|human agent|transferred to)\b/i.test(
      call.transcript || ''
    )
  );
}

export function isUnansweredCall(call: CallRecord): boolean {
  return (
    call.callStatus === 'voicemail' ||
    /\b(don't know|do not know|could not answer|couldn't answer|unable to find|don't have (?:that|enough) information|not sure about that)\b/i.test(
      call.transcript || ''
    )
  );
}

export function isNegativeSentimentCall(call: CallRecord): boolean {
  return /\b(frustrat\w*|terrible|awful|bad experience|unhelpful|wrong answer|angry|useless|horrible|disappointed|annoyed)\b/i.test(
    call.transcript || ''
  );
}

export function computeFeedbackStats(
  feedbackList: PublicWidgetFeedback[]
): AnalyticsFeedbackStats {
  const rated = feedbackList.filter((f) => f.vote === 'up' || f.vote === 'down');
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
}

function classifyTopics(
  periodCalls: CallRecord[],
  customTopics: string[],
  topicMode: 'auto' | 'list'
): AnalyticsTopicCount[] {
  if (periodCalls.length === 0) return [];

  const counts = new Map<string, number>();
  const bump = (label: string) => {
    counts.set(label, (counts.get(label) || 0) + 1);
  };

  const normalizedCustom = customTopics
    .map((t) => t.trim())
    .filter(Boolean);

  for (const call of periodCalls) {
    const text = (call.transcript || '').toLowerCase();
    const matchedLabels = new Set<string>();

    // Match user-defined topic labels first
    for (const topic of normalizedCustom) {
      if (text.includes(topic.toLowerCase())) {
        matchedLabels.add(topic);
      }
    }

    if (topicMode === 'auto' && matchedLabels.size === 0) {
      for (const rule of BUILTIN_TOPIC_RULES) {
        if (rule.pattern.test(text)) {
          matchedLabels.add(rule.topic);
        }
      }
      if (matchedLabels.size === 0 && text.trim().length > 0) {
        matchedLabels.add('General Inquiry');
      }
    } else if (topicMode === 'list' && matchedLabels.size === 0) {
      matchedLabels.add('Other');
    }

    for (const label of matchedLabels) {
      bump(label);
    }
  }

  return Array.from(counts.entries())
    .map(([topic, count]) => ({ topic, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
}

function extractFaqGroups(periodCalls: CallRecord[]): AnalyticsFaqGroup[] {
  const groups = new Map<string, { display: string; count: number }>();

  for (const call of periodCalls) {
    const firstQuestion = extractFirstVisitorQuestion(call.transcript || '');
    if (!firstQuestion) continue;
    const key = firstQuestion.toLowerCase().replace(/[?.!]+$/g, '').replace(/\s+/g, ' ').trim();
    if (!key) continue;
    const existing = groups.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      groups.set(key, { display: firstQuestion, count: 1 });
    }
  }

  return Array.from(groups.values())
    .map(({ display, count }) => ({ question: display, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
}

export function computeAnalytics({
  calls,
  leads,
  feedbackList = [],
  nowDayStart,
  range,
  metric,
  customTopics = [],
  topicMode = 'auto',
}: {
  calls: CallRecord[];
  leads: Lead[];
  feedbackList?: PublicWidgetFeedback[];
  nowDayStart: number;
  range: AnalyticsRange;
  metric: AnalyticsMetricKey;
  customTopics?: string[];
  topicMode?: 'auto' | 'list';
}): ComputedAnalytics {
  const windowStart = nowDayStart - (range - 1) * DAY_MS;
  const windowEnd = nowDayStart + DAY_MS;
  const prevStart = windowStart - range * DAY_MS;

  const periodCalls = calls.filter((c) => {
    const ds = resolveDayStart(c.createdAtMs, c.timestamp, nowDayStart);
    return ds >= windowStart && ds < windowEnd;
  });
  const prevCalls = calls.filter((c) => {
    const ds = resolveDayStart(c.createdAtMs, c.timestamp, nowDayStart);
    return ds >= prevStart && ds < windowStart;
  });

  const periodLeads = leads.filter((l) => {
    const ds = resolveDayStart(l.createdAtMs, l.createdAt, nowDayStart);
    return ds >= windowStart && ds < windowEnd;
  });
  const prevLeads = leads.filter((l) => {
    const ds = resolveDayStart(l.createdAtMs, l.createdAt, nowDayStart);
    return ds >= prevStart && ds < windowStart;
  });

  // Pre-bucket calls & leads by dayStart in O(N)
  const callsByDay = new Map<number, CallRecord[]>();
  for (const c of periodCalls) {
    const ds = resolveDayStart(c.createdAtMs, c.timestamp, nowDayStart);
    const list = callsByDay.get(ds) || [];
    list.push(c);
    callsByDay.set(ds, list);
  }
  const leadsByDay = new Map<number, Lead[]>();
  for (const l of periodLeads) {
    const ds = resolveDayStart(l.createdAtMs, l.createdAt, nowDayStart);
    const list = leadsByDay.get(ds) || [];
    list.push(l);
    leadsByDay.set(ds, list);
  }

  const days: AnalyticsDayBucket[] = Array.from({ length: range }, (_, idx) => {
    const dayStart = windowStart + idx * DAY_MS;
    const d = new Date(dayStart);
    const label = d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
    const fullDate = d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    const dayCalls = callsByDay.get(dayStart) || [];
    const dayLeads = leadsByDay.get(dayStart) || [];
    const visitors = countUniqueVisitors(dayCalls);

    return {
      dayStart,
      label,
      fullDate,
      // Real active widget sessions observed (avoiding fabricated multipliers)
      widgetOpens: visitors,
      conversations: dayCalls.length,
      aiReplies: dayCalls.reduce(
        (sum, c) => sum + countAiReplies(c.transcript || ''),
        0
      ),
      visitors,
      leads: dayLeads.length,
      escalations: dayCalls.filter(isEscalationCall).length,
      unanswered: dayCalls.filter(isUnansweredCall).length,
    };
  });

  const totalConversations = periodCalls.length;
  const totalAiReplies = days.reduce((s, d) => s + d.aiReplies, 0);
  const totalVisitors = days.reduce((s, d) => s + d.visitors, 0);
  const totalLeads = periodLeads.length;
  const totalEscalations = days.reduce((s, d) => s + d.escalations, 0);
  const totalUnanswered = days.reduce((s, d) => s + d.unanswered, 0);
  const totalWidgetOpens = days.reduce((s, d) => s + d.widgetOpens, 0);

  const prevConversations = prevCalls.length;
  const convVsPrevPct =
    prevConversations > 0
      ? Math.round((totalConversations / prevConversations) * 100)
      : totalConversations > 0
        ? 100
        : 0;
  const prevLeadsCount = prevLeads.length;
  const leadsVsPrevPct =
    prevLeadsCount > 0
      ? Math.round((totalLeads / prevLeadsCount) * 100)
      : totalLeads > 0
        ? 100
        : 0;

  // Include negative feedback votes when computing negative sentiment rate
  const negativeSessionIds = new Set(
    feedbackList
      .filter((f) => f.vote === 'down' && f.sessionId)
      .map((f) => f.sessionId as string)
  );

  const classifiedCount = periodCalls.length;
  const handedOffCount = periodCalls.filter(isEscalationCall).length;
  const resolvedCount = Math.max(0, classifiedCount - handedOffCount);
  const negativeCount = periodCalls.filter(
    (c) => isNegativeSentimentCall(c) || negativeSessionIds.has(c.id)
  ).length;

  const topicCounts = classifyTopics(periodCalls, customTopics, topicMode);
  const faqGroups = extractFaqGroups(periodCalls);

  const unansweredQuestions: AnalyticsUnansweredItem[] = periodCalls
    .filter(isUnansweredCall)
    .map((c) => {
      const q = extractFirstVisitorQuestion(c.transcript || '');
      return {
        id: c.id,
        question: q || c.callerName || 'Visitor question',
        timestamp: c.timestamp,
      };
    })
    .slice(0, 8);

  const maxMetricValue = Math.max(1, ...days.map((d) => d[metric]));

  return {
    days,
    maxMetricValue,
    totalConversations,
    totalAiReplies,
    totalVisitors,
    totalLeads,
    totalEscalations,
    totalUnanswered,
    totalWidgetOpens,
    convVsPrevPct,
    leadsVsPrevPct,
    prevConversations,
    prevLeadsCount,
    classifiedCount,
    resolvedCount,
    handedOffCount,
    negativeCount,
    resolvedPct:
      classifiedCount > 0
        ? Math.round((resolvedCount / classifiedCount) * 100)
        : null,
    handedOffPct:
      classifiedCount > 0
        ? Math.round((handedOffCount / classifiedCount) * 100)
        : null,
    negativePct:
      classifiedCount > 0
        ? Math.round((negativeCount / classifiedCount) * 100)
        : null,
    topicCounts,
    faqGroups,
    unansweredQuestions,
  };
}
