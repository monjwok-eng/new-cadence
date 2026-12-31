import { NextRequest, NextResponse } from 'next/server';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { prepareCalendlyChatContext } from '@/lib/calendly-chat';
import {
  filterValidEmails,
  sendNewConversationNotificationEmail,
} from '@/lib/email-server';
import {
  fetchPublicWidgetConfig,
  fetchPublicWidgetKnowledge,
  fetchPublicWidgetTools,
  generateGroundedVoiceReply,
  resolveCustomResponseAndSnippets,
} from '@/lib/rag-server';
import {
  extractHostname,
  isDomainAllowed,
  widgetCorsHeaders,
  widgetOptionsResponse,
} from '@/lib/widget-domain';

export async function OPTIONS() {
  return widgetOptionsResponse();
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ agentId: string }> }
) {
  try {
    const { agentId } = await context.params;
    const body = await req.json();
    const userMessage =
      typeof body?.userMessage === 'string' ? body.userMessage.trim() : '';
    const sessionId =
      typeof body?.sessionId === 'string' && /^[a-zA-Z0-9_-]{4,128}$/.test(body.sessionId)
        ? body.sessionId
        : `wsess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const hostParam = typeof body?.host === 'string' ? body.host : '';
    const pageUrlParam = typeof body?.pageUrl === 'string' ? body.pageUrl : '';
    const visitorTimezone =
      typeof body?.timezone === 'string' ? body.timezone.trim() : undefined;
    const conversationHistory = Array.isArray(body?.conversationHistory)
      ? body.conversationHistory
      : [];

    if (!userMessage || userMessage.length > 2000) {
      return NextResponse.json(
        { error: 'Please provide a valid message (1-2000 characters).' },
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
        { error: 'This voice chatbot is currently inactive.' },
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

    const cleanHost = (
      extractHostname(hostParam) ||
      extractHostname(originHeader) ||
      'website'
    ).slice(0, 253);

    const bookingEnabled = Boolean(widget.widgetConfig?.leadCollection?.bookingEnabled);

    const [knowledgeItems, toolsBundle, calendlyCtx] = await Promise.all([
      fetchPublicWidgetKnowledge(agentId),
      fetchPublicWidgetTools(agentId),
      prepareCalendlyChatContext({
        agentId,
        userMessage,
        conversationHistory,
        bookingEnabled,
        bookingLink: widget.widgetConfig?.leadCollection?.bookingLink,
        visitorTimezone,
        visitorHost: cleanHost,
      }),
    ]);
    const { customMatch, snippets: topSnippets } =
      await resolveCustomResponseAndSnippets({
        items: knowledgeItems,
        userMessage,
        conversationHistory,
        topK: 5,
      });

    const followUpCount = widget.widgetConfig?.disableSmartFollowUpPrompts
      ? 0
      : Math.max(
          1,
          Math.min(5, widget.widgetConfig?.smartFollowUpPromptsCount ?? 3)
        );

    const {
      responseText,
      sourcesUsed,
      followUpQuestions,
      shouldEscalate,
      widgetAttachment,
      productImages,
    } = await generateGroundedVoiceReply({
      agent: {
        name: widget.name,
        businessName: widget.businessName,
        personality: widget.personality,
        customInstructions: widget.customInstructions,
        personaId: widget.widgetConfig?.personaId,
        customPersona: widget.widgetConfig?.customPersona,
        language: widget.language,
        websiteUrl: widget.websiteUrl,
        fallbackMessage: widget.widgetConfig?.fallbackMessage,
        promptId: widget.widgetConfig?.promptId,
        humanSupportEnabled: Boolean(
          widget.widgetConfig?.humanSupportEnabled ||
            widget.widgetConfig?.humanSupport?.showEscalationButtons
        ),
        escalationPolicy: widget.widgetConfig?.humanSupport?.escalationPolicy,
        leadCaptureEnabled: widget.leadCaptureEnabled,
        bookingEnabled,
        bookingLink:
          calendlyCtx.bookingUrl ||
          widget.widgetConfig?.leadCollection?.bookingLink,
        calendlyPromptAddendum: calendlyCtx.promptAddendum || undefined,
      },
      model: widget.widgetConfig?.gptModel,
      items: knowledgeItems,
      snippets: topSnippets,
      customMatch,
      totalKnowledgeCount: knowledgeItems.length,
      userMessage,
      conversationHistory,
      followUpCount,
      actions: toolsBundle.actions,
      widgets: toolsBundle.widgets,
    });

    const turnId = `turn_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    try {
      await setDoc(doc(db, 'public_widget_turns', turnId), {
        id: turnId,
        sessionId,
        workspaceId: widget.workspaceId,
        workspaceOwnerId: widget.workspaceOwnerId,
        agentId: widget.id,
        agentName: widget.name.slice(0, 120),
        hostDomain: cleanHost,
        userMessage: userMessage.slice(0, 2000),
        assistantReply: responseText.slice(0, 4000),
        createdAt: serverTimestamp(),
      });
    } catch (logErr) {
      console.warn('Turn logging notice:', logErr);
    }

    if (
      calendlyCtx.bookingConfirmation?.visitorEmail &&
      widget.leadCaptureEnabled
    ) {
      try {
        const leadId = `wlead_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const nowTs = serverTimestamp();
        const visitorName = (
          calendlyCtx.bookingConfirmation.visitorName || 'Calendly Visitor'
        ).slice(0, 120);
        const visitorEmail =
          calendlyCtx.bookingConfirmation.visitorEmail.slice(0, 200);
        const summary = `Booked ${calendlyCtx.bookingConfirmation.eventTypeName} for ${calendlyCtx.bookingConfirmation.friendlyTime} via chat.`.slice(
          0,
          2000
        );
        const leadPayload: Record<string, unknown> = {
          id: leadId,
          workspaceId: widget.workspaceId,
          workspaceOwnerId: widget.workspaceOwnerId,
          agentId: widget.id,
          agentName: widget.name.slice(0, 120) || 'Voice Chatbot',
          visitorName,
          visitorEmail,
          inquirySummary: summary,
          status: 'New',
          starred: false,
          archived: false,
          createdAt: nowTs,
          updatedAt: nowTs,
        };
        if (pageUrlParam) {
          leadPayload.sourcePageUrl = pageUrlParam.slice(0, 1000);
        }
        if (/^[a-zA-Z0-9_-]{4,128}$/.test(sessionId)) {
          leadPayload.sessionId = sessionId;
        }
        await setDoc(doc(db, 'public_widget_leads', leadId), leadPayload);
      } catch (leadErr) {
        console.warn('Calendly booking lead logging notice:', leadErr);
      }
    }

    if (
      conversationHistory.length === 0 &&
      widget.widgetConfig?.humanSupport?.newConversationNotificationsEnabled
    ) {
      const configured = filterValidEmails(
        widget.widgetConfig.humanSupport.newConversationNotificationEmails
      );
      const recipients =
        configured.length > 0
          ? configured
          : filterValidEmails([widget.widgetConfig.supportEmail]);
      if (recipients.length > 0) {
        await sendNewConversationNotificationEmail({
          to: recipients,
          agentId: widget.id,
          agentName: widget.name,
          sessionId,
          hostDomain: cleanHost,
          replyTo: widget.widgetConfig.supportEmail,
        }).catch((err) =>
          console.warn('New conversation notification email error:', err)
        );
      }
    }

    return NextResponse.json(
      {
        success: true,
        sessionId,
        turnId,
        responseText,
        sourcesUsed,
        followUpQuestions,
        ...(shouldEscalate ? { shouldEscalate: true } : {}),
        ...(calendlyCtx.bookingUrl ? { bookingUrl: calendlyCtx.bookingUrl } : {}),
        ...(calendlyCtx.bookingConfirmation
          ? { bookingConfirmation: calendlyCtx.bookingConfirmation }
          : {}),
        ...(widgetAttachment ? { widgetAttachment } : {}),
        ...(productImages?.length ? { productImages } : {}),
      },
      { headers: widgetCorsHeaders() }
    );
  } catch (err) {
    console.error('Widget chat API error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to process voice chat.' },
      { status: 500, headers: widgetCorsHeaders() }
    );
  }
}
