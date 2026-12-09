import { NextRequest, NextResponse } from 'next/server';
import { getCalendlyAgentRecord } from '@/lib/calendly-agent-store';
import {
  BOOKING_QUERY_RE,
  buildChatBookingCard,
  fetchPublicWidgetConfig,
  fetchPublicWidgetKnowledge,
  fetchPublicWidgetTools,
  generateGroundedVoiceReply,
  generateGroundedVoiceReplyStream,
  normalizeSafeBookingUrl,
  retrieveTopSnippets,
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
    const agent = agentConfig?.name
      ? {
          name: String(agentConfig.name),
          businessName: String(agentConfig.businessName || 'Business'),
          personality: String(agentConfig.personality || 'Professional'),
          customInstructions: String(agentConfig.customInstructions || ''),
          personaId:
            typeof agentConfig?.personaId === 'string' && agentConfig.personaId.trim()
              ? agentConfig.personaId.trim()
              : publicWidget?.widgetConfig?.personaId,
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
            language: publicWidget.language,
            websiteUrl: publicWidget.websiteUrl,
            fallbackMessage: publicWidget.widgetConfig?.fallbackMessage,
            promptId: publicWidget.widgetConfig?.promptId,
            humanSupportEnabled: Boolean(
              publicWidget.widgetConfig?.humanSupportEnabled ||
                publicWidget.widgetConfig?.humanSupport?.showEscalationButtons
            ),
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

    const topSnippets = retrieveTopSnippets(items, userMessage, 5);
    const configuredModel =
      typeof agentConfig?.gptModel === 'string' && agentConfig.gptModel.trim()
        ? agentConfig.gptModel
        : publicWidget?.widgetConfig?.gptModel;

    const cleanHost = (
      extractHostname(typeof host === 'string' ? host : '') ||
      extractHostname(req.headers.get('origin') || req.headers.get('referer')) ||
      'website'
    ).slice(0, 253);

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

      const calendlyRecord = getCalendlyAgentRecord(String(agentId));
      const configuredBookingUrl =
        'bookingEnabled' in agent && agent.bookingEnabled
          ? normalizeSafeBookingUrl(
              ('bookingLink' in agent ? agent.bookingLink : undefined) ||
                calendlyRecord?.schedulingUrl
            )
          : '';
      const shouldAttachBookingUrl =
        Boolean(configuredBookingUrl) &&
        (BOOKING_QUERY_RE.test(userMessage) ||
          result.responseText.includes(configuredBookingUrl));
      const bookingCard = shouldAttachBookingUrl
        ? buildChatBookingCard({
            schedulingUrl: configuredBookingUrl,
            eventTypeName:
              (typeof agentConfig?.calendlyEventTypeName === 'string' &&
              agentConfig.calendlyEventTypeName.trim()
                ? agentConfig.calendlyEventTypeName.trim()
                : undefined) ||
              calendlyRecord?.eventTypeName ||
              publicWidget?.widgetConfig?.leadCollection?.calendlyEventTypeName,
            eventTypeDuration:
              (typeof agentConfig?.calendlyEventTypeDuration === 'number' &&
              agentConfig.calendlyEventTypeDuration > 0
                ? agentConfig.calendlyEventTypeDuration
                : undefined) ||
              calendlyRecord?.eventTypeDuration ||
              publicWidget?.widgetConfig?.leadCollection?.calendlyEventTypeDuration,
            liveSlotsEnabled: Boolean(
              calendlyRecord?.sealedToken && calendlyRecord?.eventTypeUri
            ),
            calendlyConnected: Boolean(
              agentConfig?.calendlyConnected ||
                publicWidget?.widgetConfig?.leadCollection?.calendlyConnected ||
                calendlyRecord?.sealedToken
            ),
          })
        : null;

      return {
        success: true,
        responseText: result.responseText,
        sourcesUsed: result.sourcesUsed,
        followUpQuestions: result.followUpQuestions,
        ...(shouldAttachBookingUrl ? { bookingUrl: configuredBookingUrl } : {}),
        ...(bookingCard ? { bookingCard } : {}),
        ...(result.widgetAttachment
          ? { widgetAttachment: result.widgetAttachment }
          : {}),
        ...(supportNotice.triggered ? { supportNotice } : {}),
      };
    };

    const replyParams = {
      agent,
      model: configuredModel,
      snippets: topSnippets,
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
