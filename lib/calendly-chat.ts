import {
  buildSafeBookingEmbedUrl,
  CalendlyAvailableSlot,
  createCalendlyInvitee,
  createCalendlySingleUseLink,
  fetchCalendlyAvailableTimes,
  fetchCalendlyUser,
  resolveValidCalendlyToken,
} from '@/lib/calendly-oauth';
import {
  getCalendlyAgentRecord,
  saveCalendlyAgentRecord,
} from '@/lib/calendly-agent-store';
import { ChatBookingConfirmation } from '@/lib/types';

export interface CalendlyChatTurnInput {
  agentId: string;
  userMessage: string;
  conversationHistory?: Array<{ speaker?: string; content?: string }>;
  bookingEnabled?: boolean;
  bookingLink?: string;
  calendlyContext?: {
    sealedToken?: string;
    eventTypeUri?: string;
    eventTypeName?: string;
    eventTypeDuration?: number;
    schedulingUrl?: string;
  };
  visitorTimezone?: string;
  visitorHost?: string;
}

export interface CalendlyChatTurnResult {
  isBookingTurn: boolean;
  promptAddendum: string;
  bookingUrl?: string;
  bookingConfirmation?: ChatBookingConfirmation;
}

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const BOOKING_INTENT_RE =
  /\b(book|booking|schedule|reschedule|appointment|calendly|acuity|meeting|consultation|reserve|reservation|slot|time\s*slot|calendar|demo|availability|available|open\s+times?|when\s+are\s+you\s+free|free\s+time)\b/i;
const TIME_OR_DAY_RE =
  /\b(today|tomorrow|tonight|mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?|next\s+week|this\s+week|\d{1,2}(?::\d{2})?\s*(?:am|pm)|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2})\b/i;

function normalizeSafeUrl(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  try {
    const candidate = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

function getSafeTimezone(tz?: string): string {
  const clean = (tz || '').trim();
  if (!clean) return 'UTC';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: clean });
    return clean;
  } catch {
    return 'UTC';
  }
}

function formatSlotFriendly(iso: string, timeZone: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString('en-US', {
    timeZone,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  });
}

function getZonedDateParts(iso: string, timeZone: string) {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    weekday: 'long',
    hour: 'numeric',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(dt);

  const get = (type: string) => parts.find((p) => p.type === type)?.value || '';
  const hour24 = Number(get('hour')) % 24;
  const minute = Number(get('minute'));
  const weekday = get('weekday').toLowerCase();
  const monthNum = Number(get('month'));
  const dayNum = Number(get('day'));
  const yearNum = Number(get('year'));
  const dateLabel = dt.toLocaleDateString('en-US', {
    timeZone,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const timeLabel = dt.toLocaleTimeString('en-US', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
  });

  return {
    yearNum,
    monthNum,
    dayNum,
    weekday,
    hour24,
    minute,
    dateLabel,
    timeLabel,
    ymdKey: `${yearNum}-${String(monthNum).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`,
  };
}

function extractVisitorEmailAndName(
  userMessage: string,
  history: Array<{ speaker?: string; content?: string }>
): { email?: string; name?: string } {
  const userTexts = [
    userMessage,
    ...history
      .filter((m) => m?.speaker === 'user' && typeof m.content === 'string')
      .slice(-4)
      .reverse()
      .map((m) => String(m.content)),
  ];

  let email: string | undefined;
  let emailSourceText = userMessage;
  for (const txt of userTexts) {
    const match = txt.match(EMAIL_RE);
    if (match?.[0]) {
      email = match[0].trim();
      emailSourceText = txt;
      break;
    }
  }

  let name: string | undefined;
  for (const txt of userTexts) {
    const explicit =
      txt.match(
        /\b(?:my\s+name\s+is|i['’]?m|i\s+am|this\s+is|name\s*[:=])\s+([A-Z][a-zA-Z'’-]+(?:\s+[A-Z][a-zA-Z'’-]+){0,2})/i
      ) ||
      txt.match(
        /\bfor\s+([A-Z][a-zA-Z'’-]+(?:\s+[A-Z][a-zA-Z'’-]+){1,2})\s*(?:,|\(|<|$)/
      );
    if (explicit?.[1]) {
      const candidate = explicit[1].trim();
      if (
        candidate.length >= 2 &&
        !/^(today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday|booking|schedule|calendly|meeting|call|demo)$/i.test(
          candidate
        )
      ) {
        name = candidate.slice(0, 80);
        break;
      }
    }
  }

  // Fallback: "Sarah Lee, sarah@acme.com" or "Sarah Lee sarah@acme.com"
  if (!name && email) {
    const withoutEmail = emailSourceText
      .replace(email, '')
      .replace(/\b(book|schedule|for|at|on|email|my|is|am|i'm|im|pm|am|please|thanks|thank you|confirm)\b/gi, ' ')
      .replace(/[,:;()<>|/\\]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const words = withoutEmail.split(' ').filter((w) => /^[a-zA-Z'’-]{2,24}$/.test(w));
    if (words.length >= 1 && words.length <= 3) {
      name = words
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ')
        .slice(0, 80);
    }
  }

  return { email, name };
}

function parseTimeTarget(text: string): { hour24: number; minute: number } | null {
  const amPmMatch = text.match(/\b(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*(am|pm)\b/i);
  if (amPmMatch) {
    let hour = Number(amPmMatch[1]);
    const minute = amPmMatch[2] ? Number(amPmMatch[2]) : 0;
    const period = amPmMatch[3].toLowerCase();
    if (period === 'pm' && hour < 12) hour += 12;
    if (period === 'am' && hour === 12) hour = 0;
    return { hour24: hour, minute };
  }
  const h24Match = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (h24Match) {
    return { hour24: Number(h24Match[1]), minute: Number(h24Match[2]) };
  }
  return null;
}

const WEEKDAY_NAMES = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

function parseTargetDateKey(text: string, timeZone: string): {
  ymdKey?: string;
  weekday?: string;
} {
  const lower = text.toLowerCase();
  const nowParts = getZonedDateParts(new Date().toISOString(), timeZone);
  if (nowParts) {
    if (/\btoday\b/.test(lower)) {
      return { ymdKey: nowParts.ymdKey };
    }
    if (/\btomorrow\b/.test(lower)) {
      const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
      const tParts = getZonedDateParts(tomorrow.toISOString(), timeZone);
      if (tParts) return { ymdKey: tParts.ymdKey };
    }
  }

  for (const dayName of WEEKDAY_NAMES) {
    const short = dayName.slice(0, 3);
    if (new RegExp(`\\b(${dayName}|${short})\\b`, 'i').test(lower)) {
      return { weekday: dayName };
    }
  }

  const monthNames = [
    'jan',
    'feb',
    'mar',
    'apr',
    'may',
    'jun',
    'jul',
    'aug',
    'sep',
    'oct',
    'nov',
    'dec',
  ];
  const monthDayMatch = lower.match(
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})\b/i
  );
  if (monthDayMatch && nowParts) {
    const mIdx = monthNames.indexOf(monthDayMatch[1].slice(0, 3).toLowerCase()) + 1;
    const dayNum = Number(monthDayMatch[2]);
    if (mIdx >= 1 && dayNum >= 1 && dayNum <= 31) {
      return {
        ymdKey: `${nowParts.yearNum}-${String(mIdx).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`,
      };
    }
  }

  return {};
}

function matchRequestedSlot(params: {
  slots: CalendlyAvailableSlot[];
  userMessage: string;
  history: Array<{ speaker?: string; content?: string }>;
  timeZone: string;
}): CalendlyAvailableSlot | null {
  const recentUserTexts = [
    params.userMessage,
    ...params.history
      .filter((m) => m?.speaker === 'user' && typeof m.content === 'string')
      .slice(-3)
      .reverse()
      .map((m) => String(m.content)),
  ];

  let targetTime: { hour24: number; minute: number } | null = null;
  for (const t of recentUserTexts) {
    targetTime = parseTimeTarget(t);
    if (targetTime) break;
  }
  if (!targetTime) return null;

  let targetDate: { ymdKey?: string; weekday?: string } = {};
  for (const t of recentUserTexts) {
    const parsed = parseTargetDateKey(t, params.timeZone);
    if (parsed.ymdKey || parsed.weekday) {
      targetDate = parsed;
      break;
    }
  }

  const timeMatches = params.slots.filter((slot) => {
    const parts = getZonedDateParts(slot.start_time, params.timeZone);
    if (!parts) return false;
    return parts.hour24 === targetTime!.hour24 && parts.minute === targetTime!.minute;
  });

  if (timeMatches.length === 0) return null;

  if (targetDate.ymdKey) {
    const exact = timeMatches.filter(
      (s) => getZonedDateParts(s.start_time, params.timeZone)?.ymdKey === targetDate.ymdKey
    );
    return exact.length === 1 ? exact[0] : null;
  }

  if (targetDate.weekday) {
    const dayMatches = timeMatches.filter(
      (s) => getZonedDateParts(s.start_time, params.timeZone)?.weekday === targetDate.weekday
    );
    return dayMatches.length === 1 ? dayMatches[0] : null;
  }

  return timeMatches.length === 1 ? timeMatches[0] : null;
}

export async function prepareCalendlyChatContext(
  input: CalendlyChatTurnInput
): Promise<CalendlyChatTurnResult> {
  if (!input.bookingEnabled) {
    return { isBookingTurn: false, promptAddendum: '' };
  }

  const history = Array.isArray(input.conversationHistory)
    ? input.conversationHistory
    : [];
  const recentHistoryText = history
    .slice(-6)
    .map((m) => m?.content || '')
    .join(' ');
  const isOngoingBookingThread =
    BOOKING_INTENT_RE.test(recentHistoryText) &&
    (TIME_OR_DAY_RE.test(input.userMessage) ||
      EMAIL_RE.test(input.userMessage) ||
      /\b(confirm|yes|that works|works for me|book it|go ahead|sign me up)\b/i.test(
        input.userMessage
      ));

  const isBookingTurn =
    BOOKING_INTENT_RE.test(input.userMessage) || isOngoingBookingThread;
  if (!isBookingTurn) {
    return { isBookingTurn: false, promptAddendum: '' };
  }

  const stored = getCalendlyAgentRecord(input.agentId);
  const sealedToken =
    input.calendlyContext?.sealedToken?.trim() || stored?.sealedToken || '';
  const eventTypeUri =
    input.calendlyContext?.eventTypeUri?.trim() || stored?.eventTypeUri || '';
  const eventTypeName =
    input.calendlyContext?.eventTypeName?.trim() ||
    stored?.eventTypeName ||
    'Appointment';
  const eventTypeDuration =
    input.calendlyContext?.eventTypeDuration ||
    stored?.eventTypeDuration ||
    30;
  const safeSchedulingUrl = normalizeSafeUrl(
    input.calendlyContext?.schedulingUrl ||
      input.bookingLink ||
      stored?.schedulingUrl
  );

  // Fallback when only a manual booking URL exists (no OAuth token)
  if (!sealedToken || !eventTypeUri) {
    if (!safeSchedulingUrl) {
      return { isBookingTurn: false, promptAddendum: '' };
    }
    return {
      isBookingTurn: true,
      bookingUrl: safeSchedulingUrl,
      promptAddendum: `\n- BOOKING SYSTEM READY: You have an active scheduling URL (${safeSchedulingUrl}) for ${eventTypeName}. Share the link directly inside your chat message so the visitor can book—do NOT mention any scheduling or booking button (there is no button), and do NOT respond with the fallback message for booking requests.`,
    };
  }

  try {
    const { payload, refreshedSealedSession } =
      await resolveValidCalendlyToken(sealedToken);

    if (refreshedSealedSession) {
      saveCalendlyAgentRecord({
        agentId: input.agentId,
        sealedToken: refreshedSealedSession,
        eventTypeUri,
        eventTypeName,
        eventTypeDuration,
        schedulingUrl: safeSchedulingUrl || stored?.schedulingUrl,
      });
    }

    let timeZone = getSafeTimezone(input.visitorTimezone);
    if (timeZone === 'UTC') {
      try {
        const calUser = await fetchCalendlyUser(payload.accessToken);
        if (calUser.timezone) {
          timeZone = getSafeTimezone(calUser.timezone);
        }
      } catch {
        // Keep UTC if user profile lookup fails
      }
    }

    const start1 = new Date(Date.now() + 5 * 60 * 1000);
    const end1 = new Date(start1.getTime() + 7 * 24 * 60 * 60 * 1000);
    let slots = await fetchCalendlyAvailableTimes({
      accessToken: payload.accessToken,
      eventTypeUri,
      startTimeIso: start1.toISOString(),
      endTimeIso: end1.toISOString(),
    });

    if (
      /\b(next\s+week|two\s+weeks|later|following\s+week)\b/i.test(input.userMessage) ||
      slots.length < 4
    ) {
      try {
        const start2 = new Date(end1.getTime());
        const end2 = new Date(start2.getTime() + 7 * 24 * 60 * 60 * 1000);
        const week2 = await fetchCalendlyAvailableTimes({
          accessToken: payload.accessToken,
          eventTypeUri,
          startTimeIso: start2.toISOString(),
          endTimeIso: end2.toISOString(),
        });
        slots = [...slots, ...week2];
      } catch {
        // Keep week 1 slots
      }
    }

    const { email, name } = extractVisitorEmailAndName(input.userMessage, history);
    const matchedSlot = matchRequestedSlot({
      slots,
      userMessage: input.userMessage,
      history,
      timeZone,
    });

    // If visitor picked an open slot and gave both name + email, attempt live Calendly booking right inside chat!
    if (matchedSlot && email && name) {
      const friendlySlot = formatSlotFriendly(matchedSlot.start_time, timeZone);
      const bookOutcome = await createCalendlyInvitee({
        accessToken: payload.accessToken,
        eventTypeUri,
        startTimeIso: matchedSlot.start_time,
        email,
        name,
        timezone: timeZone,
      });

      if (bookOutcome.booked) {
        return {
          isBookingTurn: true,
          bookingConfirmation: {
            eventTypeName,
            startTime: bookOutcome.startTime || matchedSlot.start_time,
            friendlyTime: friendlySlot,
            visitorName: name,
            visitorEmail: email,
            ...(bookOutcome.cancelUrl ? { cancelUrl: bookOutcome.cancelUrl } : {}),
            ...(bookOutcome.rescheduleUrl
              ? { rescheduleUrl: bookOutcome.rescheduleUrl }
              : {}),
          },
          promptAddendum: `\n- LIVE CALENDLY BOOKING COMPLETED: You just checked Calendly and booked "${eventTypeName}" (${eventTypeDuration} min) for ${friendlySlot} under ${name} (${email}). Confirm the confirmed date, time, and email clearly and warmly right in the chat.`,
        };
      }

      // Free Calendly plan or custom event questions: prefill the exact slot URL for 1-click completion inside the chat drawer
      let targetUrl = matchedSlot.scheduling_url || safeSchedulingUrl;
      if (!matchedSlot.scheduling_url && eventTypeUri) {
        try {
          const singleUse = await createCalendlySingleUseLink({
            accessToken: payload.accessToken,
            eventTypeUri,
          });
          if (singleUse.bookingUrl) targetUrl = singleUse.bookingUrl;
        } catch {
          // Fall back to base scheduling URL
        }
      }

      const prefilledUrl = buildSafeBookingEmbedUrl({
        rawUrl: targetUrl,
        embedDomain: input.visitorHost,
        name,
        email,
      });

      return {
        isBookingTurn: true,
        ...(prefilledUrl ? { bookingUrl: prefilledUrl } : {}),
        promptAddendum: `\n- LIVE CALENDLY CHECK RESULT: "${friendlySlot}" IS OPEN for ${eventTypeName} (${eventTypeDuration} min). ${
          bookOutcome.fallbackReason === 'additional_input_required'
            ? 'This event requires a quick final confirmation on Calendly.'
            : 'The slot is reserved for quick confirmation.'
        } Tell ${name} that ${friendlySlot} is open and ready with their name and email pre-filled, and share the link directly in your chat message (${prefilledUrl || safeSchedulingUrl}) so they can confirm. Do NOT mention any booking or scheduling button.`,
      };
    }

    // Group live slots by day so the AI can read them accurately and answer naturally
    const byDay = new Map<string, string[]>();
    for (const slot of slots) {
      const parts = getZonedDateParts(slot.start_time, timeZone);
      if (!parts) continue;
      const list = byDay.get(parts.dateLabel) || [];
      if (list.length < 8) {
        list.push(parts.timeLabel);
        byDay.set(parts.dateLabel, list);
      }
      if (byDay.size >= 7 && list.length >= 6) continue;
    }

    const daySummaries = Array.from(byDay.entries())
      .slice(0, 7)
      .map(([day, times]) => `${day}: ${times.join(', ')}`)
      .join(' | ');

    let directSlotUrl = safeSchedulingUrl;
    if (matchedSlot?.scheduling_url) {
      directSlotUrl =
        buildSafeBookingEmbedUrl({
          rawUrl: matchedSlot.scheduling_url,
          embedDomain: input.visitorHost,
          name,
          email,
        }) || matchedSlot.scheduling_url;
    }

    const matchedNote = matchedSlot
      ? `\n- VISITOR REQUESTED SLOT: ${formatSlotFriendly(matchedSlot.start_time, timeZone)} IS AVAILABLE! Ask for ${
          !name && !email
            ? 'their full name and email address'
            : !name
              ? 'their full name'
              : 'their email address'
        } to book it right here in chat, or share the direct link (${directSlotUrl}) inside your reply. Do NOT mention any booking button.`
      : '';

    const availabilityNote =
      slots.length > 0
        ? `LIVE CALENDLY AVAILABILITY (${timeZone}) for "${eventTypeName}" (${eventTypeDuration} min): ${daySummaries}.${matchedNote}\n- CHAT BOOKING INSTRUCTIONS: Check the real open times above to answer accurately. Offer a few clear open times (never dump an overwhelming list), and let the visitor know they can simply reply with their preferred time, full name, and email address right here in the chat to book—or share the direct Calendly link (${directSlotUrl}) inside your reply. Do NOT mention any scheduling or booking button.`
        : `LIVE CALENDLY CHECK: No open slots were found in the next 7–14 days for "${eventTypeName}". Let the visitor know kindly and share the direct Calendly link (${safeSchedulingUrl}) so they can check further out.`;

    return {
      isBookingTurn: true,
      ...(directSlotUrl ? { bookingUrl: directSlotUrl } : {}),
      promptAddendum: `\n- ${availabilityNote}`,
    };
  } catch (err) {
    console.warn('Calendly live check fallback:', err);
    if (!safeSchedulingUrl) {
      return { isBookingTurn: false, promptAddendum: '' };
    }
    return {
      isBookingTurn: true,
      bookingUrl: safeSchedulingUrl,
      promptAddendum: `\n- BOOKING SYSTEM READY: Share the Calendly booking link (${safeSchedulingUrl}) for ${eventTypeName} so the visitor can choose a time directly in chat.`,
    };
  }
}
