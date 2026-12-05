import { NextRequest, NextResponse } from 'next/server';
import {
  isValidEmailAddress,
  sendTranscriptToVisitorEmail,
} from '@/lib/email-server';
import { fetchPublicWidgetConfig } from '@/lib/rag-server';
import {
  isDomainAllowed,
  widgetCorsHeaders,
  widgetOptionsResponse,
} from '@/lib/widget-domain';

const AGENT_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const SESSION_ID_RE = /^[a-zA-Z0-9_-]{4,128}$/;
const MAX_SENDS_PER_SESSION = 3;
const MAX_MESSAGES = 50;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

const sessionSendCounts = new Map<
  string,
  { count: number; updatedAt: number }
>();

function pruneSessionStore(now: number) {
  for (const [key, entry] of sessionSendCounts.entries()) {
    if (now - entry.updatedAt > SESSION_TTL_MS) {
      sessionSendCounts.delete(key);
    }
  }
  while (sessionSendCounts.size > 5000) {
    const oldestKey = sessionSendCounts.keys().next().value;
    if (!oldestKey) break;
    sessionSendCounts.delete(oldestKey);
  }
}

function sanitizePlain(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

export async function OPTIONS() {
  return widgetOptionsResponse();
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ agentId: string }> }
) {
  try {
    const { agentId } = await context.params;
    if (!AGENT_ID_RE.test(agentId)) {
      return NextResponse.json(
        { error: 'Invalid chatbot identifier.' },
        { status: 400, headers: widgetCorsHeaders() }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'Invalid request payload.' },
        { status: 400, headers: widgetCorsHeaders() }
      );
    }

    const sessionId =
      typeof body.sessionId === 'string' ? body.sessionId.trim() : '';
    const visitorEmail =
      typeof body.visitorEmail === 'string' ? body.visitorEmail.trim() : '';
    const hostParam = sanitizePlain(body.host, 253);

    if (!SESSION_ID_RE.test(sessionId)) {
      return NextResponse.json(
        { error: 'Invalid conversation session.' },
        { status: 400, headers: widgetCorsHeaders() }
      );
    }

    if (!isValidEmailAddress(visitorEmail)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address.' },
        { status: 400, headers: widgetCorsHeaders() }
      );
    }

    const rawMessages = Array.isArray(body.messages) ? body.messages : [];
    const messages: Array<{
      speaker: 'user' | 'assistant' | 'system';
      content: string;
    }> = [];

    for (const item of rawMessages) {
      if (!item || typeof item !== 'object') continue;
      const content =
        typeof item.content === 'string' ? item.content.trim().slice(0, 4000) : '';
      if (!content) continue;
      const speaker: 'user' | 'assistant' | 'system' =
        item.speaker === 'user'
          ? 'user'
          : item.speaker === 'system'
            ? 'system'
            : 'assistant';
      messages.push({ speaker, content });
      if (messages.length >= MAX_MESSAGES) break;
    }

    if (messages.length === 0) {
      return NextResponse.json(
        { error: 'There are no messages to email yet.' },
        { status: 400, headers: widgetCorsHeaders() }
      );
    }

    const widget = await fetchPublicWidgetConfig(agentId);
    if (!widget) {
      return NextResponse.json(
        { error: 'Chatbot not found.' },
        { status: 404, headers: widgetCorsHeaders() }
      );
    }
    if (widget.status !== 'Active') {
      return NextResponse.json(
        { error: 'This voice chatbot is inactive.' },
        { status: 403, headers: widgetCorsHeaders() }
      );
    }
    if (!widget.widgetConfig?.emailConversationToVisitor) {
      return NextResponse.json(
        { error: 'Emailing conversation transcripts is disabled for this chatbot.' },
        { status: 403, headers: widgetCorsHeaders() }
      );
    }

    const originHeader = req.headers.get('origin') || req.headers.get('referer');
    const appHost = req.headers.get('host');
    if (!isDomainAllowed(widget.allowedDomains, hostParam, originHeader, appHost)) {
      return NextResponse.json(
        { error: 'Origin domain not permitted for this chatbot.' },
        { status: 403, headers: widgetCorsHeaders() }
      );
    }

    const now = Date.now();
    pruneSessionStore(now);
    const sessionKey = `${agentId}:${sessionId}`;
    const existing = sessionSendCounts.get(sessionKey);
    const currentCount =
      existing && now - existing.updatedAt <= SESSION_TTL_MS ? existing.count : 0;

    if (currentCount >= MAX_SENDS_PER_SESSION) {
      return NextResponse.json(
        {
          error: 'You can email a conversation up to 3 times per session.',
          remainingSends: 0,
        },
        { status: 429, headers: widgetCorsHeaders() }
      );
    }

    const nextCount = currentCount + 1;
    sessionSendCounts.set(sessionKey, { count: nextCount, updatedAt: now });

    const result = await sendTranscriptToVisitorEmail({
      to: visitorEmail.toLowerCase(),
      agentName: sanitizePlain(widget.name, 120) || 'Voice Chatbot',
      messages,
      replyTo: widget.widgetConfig?.supportEmail,
    });

    if (!result.sent) {
      if (currentCount === 0) {
        sessionSendCounts.delete(sessionKey);
      } else {
        sessionSendCounts.set(sessionKey, { count: currentCount, updatedAt: now });
      }
      return NextResponse.json(
        {
          error: result.error || 'Email delivery is currently unavailable.',
        },
        { status: 503, headers: widgetCorsHeaders() }
      );
    }

    return NextResponse.json(
      {
        success: true,
        emailSent: true,
        remainingSends: Math.max(0, MAX_SENDS_PER_SESSION - nextCount),
      },
      { headers: widgetCorsHeaders() }
    );
  } catch (err) {
    console.error('Widget email-transcript API error:', err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Unable to email conversation transcript.',
      },
      { status: 500, headers: widgetCorsHeaders() }
    );
  }
}
