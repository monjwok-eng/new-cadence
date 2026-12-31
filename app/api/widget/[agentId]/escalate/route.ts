import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc, serverTimestamp, setDoc, Timestamp, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  filterValidEmails,
  sendEscalationNotificationEmail,
} from '@/lib/email-server';
import { fetchPublicWidgetConfig } from '@/lib/rag-server';
import { HumanChatMessage } from '@/lib/types';
import {
  extractHostname,
  isDomainAllowed,
  widgetCorsHeaders,
  widgetOptionsResponse,
} from '@/lib/widget-domain';

const SESSION_ID_RE = /^[a-zA-Z0-9_-]{16,128}$/;
const AGENT_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const MAX_MESSAGES_JSON_LEN = 48000;

function sanitizePlain(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

function parseMessagesJson(raw: unknown): HumanChatMessage[] {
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
        senderName: sanitizePlain(m.senderName || '', 80) || (m.sender === 'visitor' ? 'Visitor' : m.sender === 'agent' ? 'Support' : 'System'),
        text: m.text.slice(0, 4000),
        createdAtMs: typeof m.createdAtMs === 'number' && Number.isFinite(m.createdAtMs) ? m.createdAtMs : Date.now(),
      }));
  } catch {
    return [];
  }
}

const CONVERSATION_META_MSG_ID = '__meta__';

function isConversationLockedFromMessages(messages: HumanChatMessage[]): boolean {
  const metaMsg = messages.find((m) => m.id === CONVERSATION_META_MSG_ID);
  if (!metaMsg?.text) return false;
  try {
    const parsed = JSON.parse(metaMsg.text);
    return Boolean(parsed && typeof parsed === 'object' && parsed.locked);
  } catch {
    return false;
  }
}

function stripMetaMessage(messages: HumanChatMessage[]): HumanChatMessage[] {
  return messages.filter(
    (m) => m.id !== CONVERSATION_META_MSG_ID && !m.id.startsWith('block_')
  );
}

function serializeBoundedMessages(messages: HumanChatMessage[]): string {
  const metaItem = messages.find((m) => m.id === CONVERSATION_META_MSG_ID);
  const rest = messages.filter((m) => m.id !== CONVERSATION_META_MSG_ID);
  const buildList = () => (metaItem ? [metaItem, ...rest] : [...rest]);
  while (rest.length > 1 && JSON.stringify(buildList()).length > MAX_MESSAGES_JSON_LEN) {
    rest.shift();
  }
  const serialized = JSON.stringify(buildList());
  if (serialized.length <= MAX_MESSAGES_JSON_LEN) {
    return serialized;
  }
  const last = rest[rest.length - 1];
  return JSON.stringify([
    ...(metaItem ? [metaItem] : []),
    ...(last ? [{ ...last, text: last.text.slice(0, 1800) }] : []),
  ]);
}

export async function OPTIONS() {
  return widgetOptionsResponse();
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ agentId: string }> }
) {
  try {
    const { agentId } = await context.params;
    const sessionId = req.nextUrl.searchParams.get('sessionId') || '';

    if (!AGENT_ID_RE.test(agentId) || !SESSION_ID_RE.test(sessionId)) {
      return NextResponse.json(
        { error: 'Invalid agentId or sessionId.' },
        { status: 400, headers: widgetCorsHeaders() }
      );
    }

    const clientIp =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip')?.trim() ||
      '';
    const [widget, snap] = await Promise.all([
      fetchPublicWidgetConfig(agentId),
      getDoc(doc(db, 'public_widget_escalations', sessionId)),
    ]);
    const blockedList = Array.isArray(widget?.widgetConfig?.blockedIps)
      ? widget.widgetConfig.blockedIps
      : [];
    const isBlocked = Boolean(
      blockedList.includes(sessionId) ||
        blockedList.includes(`session:${sessionId}`) ||
        (clientIp && blockedList.includes(clientIp))
    );

    if (!snap.exists()) {
      return NextResponse.json(
        {
          success: true,
          found: false,
          status: 'none',
          isLocked: false,
          isBlocked,
          messages: [],
        },
        { headers: widgetCorsHeaders() }
      );
    }

    const data = snap.data();
    if (String(data.agentId || '') !== agentId) {
      return NextResponse.json(
        { error: 'Session does not belong to this chatbot.' },
        { status: 403, headers: widgetCorsHeaders() }
      );
    }

    const rawMessages = parseMessagesJson(data.messagesJson);
    const isLocked = isConversationLockedFromMessages(rawMessages);
    const messages = stripMetaMessage(rawMessages);
    const updatedAtMs =
      data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : Date.now();

    return NextResponse.json(
      {
        success: true,
        found: true,
        status: String(data.status || 'open'),
        isLocked,
        isBlocked,
        updatedAtMs,
        messages,
      },
      { headers: widgetCorsHeaders() }
    );
  } catch (err) {
    console.error('Widget escalate GET error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to fetch escalation status.' },
      { status: 500, headers: widgetCorsHeaders() }
    );
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ agentId: string }> }
) {
  try {
    const { agentId } = await context.params;
    if (!AGENT_ID_RE.test(agentId)) {
      return NextResponse.json(
        { error: 'Invalid chatbot ID.' },
        { status: 400, headers: widgetCorsHeaders() }
      );
    }

    const body = await req.json();
    const action = sanitizePlain(body?.action, 40) || 'escalate';
    const sessionId = typeof body?.sessionId === 'string' ? body.sessionId.trim() : '';

    if (!SESSION_ID_RE.test(sessionId)) {
      return NextResponse.json(
        { error: 'Invalid session identifier.' },
        { status: 400, headers: widgetCorsHeaders() }
      );
    }

    const widget = await fetchPublicWidgetConfig(agentId);
    const hostParam = sanitizePlain(body?.host, 253);
    const pageUrl = sanitizePlain(body?.pageUrl, 1000);
    const originHeader = req.headers.get('origin') || req.headers.get('referer');
    const appHost = req.headers.get('host');

    if (widget) {
      if (!isDomainAllowed(widget.allowedDomains, hostParam || pageUrl, originHeader, appHost)) {
        return NextResponse.json(
          { error: 'Origin domain not permitted for this chatbot.' },
          { status: 403, headers: widgetCorsHeaders() }
        );
      }
      const clientIp =
        req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
        req.headers.get('x-real-ip')?.trim() ||
        '';
      const blockedList = Array.isArray(widget.widgetConfig?.blockedIps)
        ? widget.widgetConfig.blockedIps
        : [];
      if (
        blockedList.includes(sessionId) ||
        blockedList.includes(`session:${sessionId}`) ||
        (clientIp && blockedList.includes(clientIp))
      ) {
        return NextResponse.json(
          { error: 'Access denied. Your IP address has been blocked from this chat.' },
          { status: 403, headers: widgetCorsHeaders() }
        );
      }
    }

    const docRef = doc(db, 'public_widget_escalations', sessionId);
    const existingSnap = await getDoc(docRef);

    if (action === 'escalate') {
      const triggerLabel =
        sanitizePlain(body?.triggerLabel, 120) || 'Connect to an agent';
      const escalatedBannerText =
        sanitizePlain(body?.escalatedBannerText, 240) ||
        'Conversation changed to human mode';
      const confirmationMessage =
        sanitizePlain(body?.confirmationMessage, 2000) ||
        'We have escalated the conversation to human support. Please share any additional details you want to include in the support request.';
      const cleanHost = (
        extractHostname(hostParam) ||
        extractHostname(pageUrl) ||
        extractHostname(originHeader) ||
        'website'
      ).slice(0, 253);

      const nowMs = Date.now();

      if (existingSnap.exists()) {
        const existingData = existingSnap.data();
        if (String(existingData.agentId || '') !== agentId) {
          return NextResponse.json(
            { error: 'Session does not match this chatbot.' },
            { status: 403, headers: widgetCorsHeaders() }
          );
        }
        const currentMessages = parseMessagesJson(existingData.messagesJson);
        const appended: HumanChatMessage[] = [
          ...currentMessages,
          {
            id: `v_${nowMs}_1`,
            sender: 'visitor',
            senderName: 'Visitor',
            text: triggerLabel,
            createdAtMs: nowMs,
          },
          {
            id: `sys_${nowMs}_2`,
            sender: 'system',
            senderName: 'System',
            text: escalatedBannerText,
            createdAtMs: nowMs + 1,
          },
          {
            id: `a_${nowMs}_3`,
            sender: 'agent',
            senderName: String(existingData.agentName || 'Support').slice(0, 80),
            text: confirmationMessage,
            createdAtMs: nowMs + 2,
          },
        ];

        await updateDoc(docRef, {
          status: 'open',
          lastMessage: confirmationMessage.slice(0, 2000),
          unreadByAgent: true,
          messagesJson: serializeBoundedMessages(appended),
          updatedAt: serverTimestamp(),
        });

        if (widget?.widgetConfig?.humanSupport?.escalationNotificationsEnabled) {
          const configured = filterValidEmails(
            widget.widgetConfig.humanSupport.escalationEmails
          );
          const recipients =
            configured.length > 0
              ? configured
              : filterValidEmails([widget.widgetConfig.supportEmail]);
          if (recipients.length > 0) {
            await sendEscalationNotificationEmail({
              to: recipients,
              agentId,
              agentName: String(existingData.agentName || widget.name || 'Support'),
              sessionId,
              hostDomain: cleanHost,
              triggerLabel,
              replyTo: widget.widgetConfig.supportEmail,
            }).catch((err) =>
              console.warn('Escalation notification email error:', err)
            );
          }
        }

        return NextResponse.json(
          {
            success: true,
            sessionId,
            status: 'open',
            messages: appended,
          },
          { headers: widgetCorsHeaders() }
        );
      }

      const fallbackMeta = body?.workspaceMeta;
      const workspaceId =
        widget?.workspaceId || sanitizePlain(fallbackMeta?.workspaceId, 128);
      const workspaceOwnerId =
        widget?.workspaceOwnerId || sanitizePlain(fallbackMeta?.workspaceOwnerId, 128);
      const agentName =
        sanitizePlain(widget?.name || fallbackMeta?.agentName, 120) || 'Support Bot';

      if (!workspaceId || !workspaceOwnerId) {
        return NextResponse.json(
          { error: 'Chatbot workspace configuration is unavailable.' },
          { status: 404, headers: widgetCorsHeaders() }
        );
      }

      const historyMessages: HumanChatMessage[] = [];
      if (Array.isArray(body?.conversationHistory)) {
        body.conversationHistory.slice(-24).forEach((item: unknown, idx: number) => {
          if (!item || typeof item !== 'object') return;
          const rec = item as { speaker?: unknown; content?: unknown };
          const text = sanitizePlain(rec.content, 2000);
          if (!text) return;
          const speaker = rec.speaker === 'user' ? 'visitor' : rec.speaker === 'system' ? 'system' : 'agent';
          historyMessages.push({
            id: `hist_${nowMs}_${idx}`,
            sender: speaker,
            senderName: speaker === 'visitor' ? 'Visitor' : speaker === 'system' ? 'System' : agentName,
            text,
            createdAtMs: nowMs - (30 - idx) * 1000,
          });
        });
      }

      const initialMessages: HumanChatMessage[] = [
        ...historyMessages,
        {
          id: `v_${nowMs}_1`,
          sender: 'visitor',
          senderName: 'Visitor',
          text: triggerLabel,
          createdAtMs: nowMs,
        },
        {
          id: `sys_${nowMs}_2`,
          sender: 'system',
          senderName: 'System',
          text: escalatedBannerText,
          createdAtMs: nowMs + 1,
        },
        {
          id: `a_${nowMs}_3`,
          sender: 'agent',
          senderName: agentName,
          text: confirmationMessage,
          createdAtMs: nowMs + 2,
        },
      ];

      const now = serverTimestamp();
      await setDoc(docRef, {
        id: sessionId,
        sessionId,
        workspaceId,
        workspaceOwnerId,
        agentId,
        agentName,
        hostDomain: cleanHost,
        status: 'open',
        escalationTrigger: triggerLabel,
        lastMessage: confirmationMessage.slice(0, 2000),
        unreadByAgent: true,
        messagesJson: serializeBoundedMessages(initialMessages),
        createdAt: now,
        updatedAt: now,
      });

      if (widget?.widgetConfig?.humanSupport?.escalationNotificationsEnabled) {
        const configured = filterValidEmails(
          widget.widgetConfig.humanSupport.escalationEmails
        );
        const recipients =
          configured.length > 0
            ? configured
            : filterValidEmails([widget.widgetConfig.supportEmail]);
        if (recipients.length > 0) {
          await sendEscalationNotificationEmail({
            to: recipients,
            agentId,
            agentName,
            sessionId,
            hostDomain: cleanHost,
            triggerLabel,
            replyTo: widget.widgetConfig.supportEmail,
          }).catch((err) =>
            console.warn('Escalation notification email error:', err)
          );
        }
      }

      return NextResponse.json(
        {
          success: true,
          sessionId,
          status: 'open',
          messages: initialMessages,
        },
        { headers: widgetCorsHeaders() }
      );
    }

    if (action === 'visitor_message') {
      const message = sanitizePlain(body?.message, 2000);
      if (!message) {
        return NextResponse.json(
          { error: 'Please enter a message.' },
          { status: 400, headers: widgetCorsHeaders() }
        );
      }

      if (!existingSnap.exists()) {
        return NextResponse.json(
          { error: 'Escalated session not found.' },
          { status: 404, headers: widgetCorsHeaders() }
        );
      }
      const existingData = existingSnap.data();
      if (String(existingData.agentId || '') !== agentId) {
        return NextResponse.json(
          { error: 'Session does not belong to this chatbot.' },
          { status: 403, headers: widgetCorsHeaders() }
        );
      }

      const nowMs = Date.now();
      const currentMessages = parseMessagesJson(existingData.messagesJson);
      const nextMessages: HumanChatMessage[] = [
        ...currentMessages,
        {
          id: `v_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
          sender: 'visitor',
          senderName: 'Visitor',
          text: message,
          createdAtMs: nowMs,
        },
      ];

      await updateDoc(docRef, {
        status: 'open',
        lastMessage: message,
        unreadByAgent: true,
        messagesJson: serializeBoundedMessages(nextMessages),
        updatedAt: serverTimestamp(),
      });

      return NextResponse.json(
        {
          success: true,
          sessionId,
          status: 'open',
          messages: nextMessages,
        },
        { headers: widgetCorsHeaders() }
      );
    }

    if (action === 'resume_ai') {
      if (!existingSnap.exists()) {
        return NextResponse.json(
          { success: true, sessionId, status: 'ai_resumed', messages: [] },
          { headers: widgetCorsHeaders() }
        );
      }
      const existingData = existingSnap.data();
      if (String(existingData.agentId || '') !== agentId) {
        return NextResponse.json(
          { error: 'Session does not belong to this chatbot.' },
          { status: 403, headers: widgetCorsHeaders() }
        );
      }

      const currentMessages = parseMessagesJson(existingData.messagesJson);
      if (isConversationLockedFromMessages(currentMessages)) {
        return NextResponse.json(
          { error: 'This conversation is locked by support. You cannot switch back to AI.' },
          { status: 403, headers: widgetCorsHeaders() }
        );
      }

      const systemBanner =
        sanitizePlain(body?.systemBanner, 240) ||
        'Conversation switched back to AI mode';
      const nowMs = Date.now();
      const nextMessages: HumanChatMessage[] = [
        ...currentMessages,
        {
          id: `sys_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
          sender: 'system',
          senderName: 'System',
          text: systemBanner,
          createdAtMs: nowMs,
        },
      ];

      await updateDoc(docRef, {
        status: 'ai_resumed',
        lastMessage: systemBanner,
        unreadByAgent: false,
        messagesJson: serializeBoundedMessages(nextMessages),
        updatedAt: serverTimestamp(),
      });

      return NextResponse.json(
        {
          success: true,
          sessionId,
          status: 'ai_resumed',
          messages: stripMetaMessage(nextMessages),
        },
        { headers: widgetCorsHeaders() }
      );
    }

    return NextResponse.json(
      { error: 'Unsupported escalation action.' },
      { status: 400, headers: widgetCorsHeaders() }
    );
  } catch (err) {
    console.error('Widget escalate POST error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to process support escalation.' },
      { status: 500, headers: widgetCorsHeaders() }
    );
  }
}
