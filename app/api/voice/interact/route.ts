import { NextRequest, NextResponse } from 'next/server';
import { prepareCalendlyChatContext } from '@/lib/calendly-chat';
import {
  fetchPublicWidgetConfig,
  fetchPublicWidgetKnowledge,
  fetchPublicWidgetTools,
  generateGroundedVoiceReply,
  generateGroundedVoiceReplyStream,
  GroundedAgentInput,
  resolveCustomResponseAndSnippets,
} from '@/lib/rag-server';
import { maybeDispatchChatSupportNotice } from '@/lib/support-notice-server';
import { extractHostname } from '@/lib/widget-domain';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      agentId,
      userMessage,
      conversationHistory,
      agentConfig,
      knowledgeItems,
      actions: passedActions,
      widgets: passedWidgets,
      followUpCount,
      sessionId,
      host,
      pageUrl,
      timezone,
      fallbackRecipientEmails,
      workspaceMeta,
      stream,
    } = body;

    if (!agentId || !userMessage || typeof userMessage !== 'string') {
      return NextResponse.json(
        { error: 'Missing agentId or userMessage' },
        { status: 400 }
      );
    }

    const publicWidget = await fetchPublicWidgetConfig(String(agentId)).catch(
      () => null
    );
    const resolvedCustomPersona =
      agentConfig?.customPersona && typeof agentConfig.customPersona === 'object'
        ? {
            name:
              typeof agentConfig.customPersona.name === 'string'
                ? agentConfig.customPersona.name
                : undefined,
            tone:
              typeof agentConfig.customPersona.tone === 'string'
                ? agentConfig.customPersona.tone
                : undefined,
            instructions:
              typeof agentConfig.customPersona.instructions === 'string'
                ? agentConfig.customPersona.instructions
                : undefined,
          }
        : publicWidget?.widgetConfig?.customPersona;

    const agent: GroundedAgentInput = agentConfig?.name
      ? {
          name: String(agentConfig.name),
          businessName: String(agentConfig.businessName || 'Business'),
          personality: String(agentConfig.personality || 'Professional'),
          customInstructions: String(agentConfig.customInstructions || ''),
          personaId:
            typeof agentConfig?.personaId === 'string' && agentConfig.personaId.trim()
              ? agentConfig.personaId.trim()
              : publicWidget?.widgetConfig?.personaId,
          customPersona: resolvedCustomPersona,
          language: String(agentConfig.language || 'English (US)'),
          websiteUrl: String(agentConfig.websiteUrl || ''),
          fallbackMessage:
            typeof agentConfig.fallbackMessage === 'string' &&
            agentConfig.fallbackMessage.trim()
              ? agentConfig.fallbackMessage.trim()
              : publicWidget?.widgetConfig?.fallbackMessage,
          promptId:
            typeof agentConfig.promptId === 'string' && agentConfig.promptId.trim()
              ? agentConfig.promptId.trim()
              : publicWidget?.widgetConfig?.promptId,
          humanSupportEnabled:
            typeof agentConfig.humanSupportEnabled === 'boolean'
              ? agentConfig.humanSupportEnabled
              : Boolean(publicWidget?.widgetConfig?.humanSupportEnabled),
          escalationPolicy:
            typeof agentConfig.escalationPolicy === 'string'
              ? agentConfig.escalationPolicy
              : publicWidget?.widgetConfig?.humanSupport?.escalationPolicy,
          leadCaptureEnabled:
            typeof agentConfig.leadCaptureEnabled === 'boolean'
              ? agentConfig.leadCaptureEnabled
              : publicWidget?.leadCaptureEnabled,
          bookingEnabled:
            typeof agentConfig.bookingEnabled === 'boolean'
              ? agentConfig.bookingEnabled
              : Boolean(publicWidget?.widgetConfig?.leadCollection?.bookingEnabled),
          bookingLink:
            typeof agentConfig.bookingLink === 'string' && agentConfig.bookingLink.trim()
              ? agentConfig.bookingLink.trim()
              : publicWidget?.widgetConfig?.leadCollection?.bookingLink,
        }
      : publicWidget
        ? {
            name: publicWidget.name,
            businessName: publicWidget.businessName,
            personality: publicWidget.personality,
            customInstructions: publicWidget.customInstructions,
            personaId: publicWidget.widgetConfig?.personaId,
            customPersona: resolvedCustomPersona,
            language: publicWidget.language,
            websiteUrl: publicWidget.websiteUrl,
            fallbackMessage: publicWidget.widgetConfig?.fallbackMessage,
            promptId: publicWidget.widgetConfig?.promptId,
            humanSupportEnabled: Boolean(
              publicWidget.widgetConfig?.humanSupportEnabled ||
                publicWidget.widgetConfig?.humanSupport?.showEscalationButtons
            ),
            escalationPolicy: publicWidget.widgetConfig?.humanSupport?.escalationPolicy,
            leadCaptureEnabled: publicWidget.leadCaptureEnabled,
            bookingEnabled: Boolean(
              publicWidget.widgetConfig?.leadCollection?.bookingEnabled
            ),
            bookingLink: publicWidget.widgetConfig?.leadCollection?.bookingLink,
          }
        : {
            name: 'AI Voice Chatbot',
            businessName: 'Business',
            personality: 'Professional',
            customInstructions: '',
            personaId: 'default',
            language: 'English (US)',
            websiteUrl: '',
          };

    const items = Array.isArray(knowledgeItems)
      ? knowledgeItems
      : await fetchPublicWidgetKnowledge(String(agentId));

    const hasPassedTools =
      Array.isArray(passedActions) && Array.isArray(passedWidgets);
    const toolsBundle = hasPassedTools
      ? { actions: passedActions, widgets: passedWidgets }
      : await fetchPublicWidgetTools(String(agentId));

    const resolvedFollowUpCount =
      typeof followUpCount === 'number' && Number.isFinite(followUpCount)
        ? Math.max(0, Math.min(5, Math.round(followUpCount)))
        : publicWidget?.widgetConfig?.disableSmartFollowUpPrompts
          ? 0
          : Math.max(
              1,
              Math.min(5, publicWidget?.widgetConfig?.smartFollowUpPromptsCount ?? 3)
            );

    const { customMatch, snippets: topSnippets } =
      await resolveCustomResponseAndSnippets({
        items,
        userMessage,
        conversationHistory: Array.isArray(conversationHistory)
          ? conversationHistory
          : [],
        topK: 5,
      });
    const configuredModel =
      typeof agentConfig?.gptModel === 'string' && agentConfig.gptModel.trim()
        ? agentConfig.gptModel
        : publicWidget?.widgetConfig?.gptModel;

    const cleanHost = (
      extractHostname(typeof host === 'string' ? host : '') ||
      extractHostname(req.headers.get('origin') || req.headers.get('referer')) ||
      'website'
    ).slice(0, 253);

    const calendlyCtx = await prepareCalendlyChatContext({
      agentId: String(agentId),
      userMessage,
      conversationHistory: Array.isArray(conversationHistory)
        ? conversationHistory
        : [],
      bookingEnabled: Boolean(agent.bookingEnabled),
      bookingLink: agent.bookingLink,
      calendlyContext:
        agentConfig?.calendlyContext && typeof agentConfig.calendlyContext === 'object'
          ? {
              sealedToken:
                typeof agentConfig.calendlyContext.sealedToken === 'string'
                  ? agentConfig.calendlyContext.sealedToken
                  : undefined,
              eventTypeUri:
                typeof agentConfig.calendlyContext.eventTypeUri === 'string'
                  ? agentConfig.calendlyContext.eventTypeUri
                  : undefined,
              eventTypeName:
                typeof agentConfig.calendlyContext.eventTypeName === 'string'
                  ? agentConfig.calendlyContext.eventTypeName
                  : undefined,
              eventTypeDuration:
                typeof agentConfig.calendlyContext.eventTypeDuration === 'number'
                  ? agentConfig.calendlyContext.eventTypeDuration
                  : undefined,
              schedulingUrl:
                typeof agentConfig.calendlyContext.schedulingUrl === 'string'
                  ? agentConfig.calendlyContext.schedulingUrl
                  : undefined,
            }
          : undefined,
      visitorTimezone: typeof timezone === 'string' ? timezone.trim() : undefined,
      visitorHost: cleanHost,
    });

    if (calendlyCtx.promptAddendum) {
      agent.calendlyPromptAddendum = calendlyCtx.promptAddendum;
    }
    if (calendlyCtx.bookingUrl && !agent.bookingLink) {
      agent.bookingLink = calendlyCtx.bookingUrl;
    }

    const recipientFallbacks: string[] = [
      ...(Array.isArray(fallbackRecipientEmails)
        ? fallbackRecipientEmails.filter(
            (v: unknown): v is string => typeof v === 'string'
          )
        : []),
      ...(Array.isArray(agentConfig?.notificationEmails)
        ? agentConfig.notificationEmails.filter(
            (v: unknown): v is string => typeof v === 'string'
          )
        : []),
    ];

    const finalizeResponse = async (
      result: Awaited<ReturnType<typeof generateGroundedVoiceReply>>
    ) => {
      const supportNotice = await maybeDispatchChatSupportNotice({
        agentId: String(agentId),
        agentName: agent.name,
        sessionId: typeof sessionId === 'string' ? sessionId : undefined,
        userMessage,
        assistantReply: result.responseText,
        conversationHistory: Array.isArray(conversationHistory)
          ? conversationHistory
          : [],
        widget: publicWidget,
        workspaceMeta:
          workspaceMeta && typeof workspaceMeta === 'object'
            ? {
                workspaceId:
                  typeof workspaceMeta.workspaceId === 'string'
                    ? workspaceMeta.workspaceId
                    : undefined,
                workspaceOwnerId:
                  typeof workspaceMeta.workspaceOwnerId === 'string'
                    ? workspaceMeta.workspaceOwnerId
                    : undefined,
                agentName:
                  typeof workspaceMeta.agentName === 'string'
                    ? workspaceMeta.agentName
                    : agent.name,
              }
            : undefined,
        fallbackRecipientEmails: recipientFallbacks,
        sourcePageUrl:
          typeof pageUrl === 'string' && pageUrl.trim()
            ? pageUrl
            : typeof host === 'string'
              ? host
              : '',
        hostDomain: cleanHost,
      }).catch((noticeErr) => {
        console.warn('Voice interact support notice error:', noticeErr);
        return {
          triggered: false,
          sent: false,
          leadSaved: false,
          recipientsCount: 0,
        };
      });

      return {
        success: true,
        responseText: result.responseText,
        sourcesUsed: result.sourcesUsed,
        followUpQuestions: result.followUpQuestions,
        ...(result.shouldEscalate ? { shouldEscalate: true } : {}),
        ...(customMatch
          ? {
              customResponseMatched: {
                question: customMatch.entry.question,
                mode: customMatch.entry.mode,
                matchType: customMatch.matchType,
                confidence: customMatch.confidence,
              },
            }
          : {}),
        ...(calendlyCtx.bookingUrl ? { bookingUrl: calendlyCtx.bookingUrl } : {}),
        ...(calendlyCtx.bookingConfirmation
          ? { bookingConfirmation: calendlyCtx.bookingConfirmation }
          : {}),
        ...(result.widgetAttachment
          ? { widgetAttachment: result.widgetAttachment }
          : {}),
        ...(result.productImages?.length
          ? { productImages: result.productImages }
          : {}),
        ...(supportNotice.triggered ? { supportNotice } : {}),
      };
    };

    const replyParams = {
      agent,
      model: configuredModel,
      items,
      snippets: topSnippets,
      customMatch,
      totalKnowledgeCount: items.length,
      userMessage,
      conversationHistory,
      followUpCount: resolvedFollowUpCount,
      actions: toolsBundle.actions,
      widgets: toolsBundle.widgets,
    };

    if (stream === true) {
      const encoder = new TextEncoder();
      const readable = new ReadableStream<Uint8Array>({
        async start(controller) {
          const sendEvent = (eventName: string, data: unknown) => {
            controller.enqueue(
              encoder.encode(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`)
            );
          };

          try {
            const result = await generateGroundedVoiceReplyStream({
              ...replyParams,
              onDelta: (text) => {
                if (text) {
                  sendEvent('delta', { text });
                }
              },
            });
            const payload = await finalizeResponse(result);
            sendEvent('done', payload);
          } catch (streamErr) {
            console.error('Voice interact stream error:', streamErr);
            sendEvent('error', {
              error:
                streamErr instanceof Error
                  ? streamErr.message
                  : String(streamErr),
            });
          } finally {
            controller.close();
          }
        },
      });

      return new Response(readable, {
        status: 200,
        headers: {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
        },
      });
    }

    const result = await generateGroundedVoiceReply(replyParams);
    const payload = await finalizeResponse(result);

    return NextResponse.json(payload);
  } catch (err) {
    console.error('Voice interact error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
