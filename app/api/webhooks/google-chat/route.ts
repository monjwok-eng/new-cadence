import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { verifyGoogleChatBearerToken } from '@/lib/google-chat-auth';
import { prepareCalendlyChatContext } from '@/lib/calendly-chat';
import { isSafeHttpsUrl } from '@/lib/product-knowledge';
import { ProductImageAttachment } from '@/lib/types';
import {
  fetchPublicWidgetConfig,
  fetchPublicWidgetKnowledge,
  fetchPublicWidgetTools,
  generateGroundedVoiceReply,
  resolveCustomResponseAndSnippets,
} from '@/lib/rag-server';

export const runtime = 'nodejs';

interface GoogleChatMessageObj {
  name?: string;
  text?: string;
  argumentText?: string;
  thread?: {
    name?: string;
  };
  sender?: {
    name?: string;
    displayName?: string;
    type?: string;
  };
  space?: {
    name?: string;
    type?: string;
    spaceType?: string;
  };
}

interface GoogleChatSpaceObj {
  name?: string;
  type?: string;
  spaceType?: string;
  displayName?: string;
}

interface GoogleChatEventSlice {
  messagePayload?: {
    message?: GoogleChatMessageObj;
    space?: GoogleChatSpaceObj;
  };
  addedToSpacePayload?: {
    space?: GoogleChatSpaceObj;
  };
  removedFromSpacePayload?: {
    space?: GoogleChatSpaceObj;
  };
  appCommandPayload?: {
    message?: GoogleChatMessageObj;
    space?: GoogleChatSpaceObj;
    appCommandMetadata?: {
      appCommandId?: number | string;
      appCommandType?: string;
    };
  };
  appHome?: Record<string, unknown>;
  appHomePayload?: Record<string, unknown>;
}

interface GoogleChatWebhookPayload extends GoogleChatEventSlice {
  type?: string;
  message?: GoogleChatMessageObj;
  space?: GoogleChatSpaceObj;
  authorizationEventObject?: {
    systemIdToken?: string;
    userIdToken?: string;
  };
  commonEventObject?: {
    hostApp?: string;
    invokedFunction?: string;
    [key: string]: unknown;
  };
  chat?: GoogleChatEventSlice & {
    user?: Record<string, unknown>;
    eventTime?: string;
  };
}

interface GoogleChatCardWidget {
  image?: {
    imageUrl: string;
    altText?: string;
    onClick?: {
      openLink: {
        url: string;
      };
    };
  };
  textParagraph?: {
    text: string;
  };
}

interface GoogleChatCardV2 {
  cardId: string;
  card: {
    header?: {
      title: string;
      subtitle?: string;
    };
    sections: {
      widgets: GoogleChatCardWidget[];
    }[];
  };
}

const MAX_RECENT_CHAT_SESSIONS = 400;
const recentGoogleChatHistory = new Map<
  string,
  { speaker: 'user' | 'agent'; content: string }[]
>();

function getRecentGoogleChatHistory(
  key: string
): { speaker: 'user' | 'agent'; content: string }[] {
  return recentGoogleChatHistory.get(key) || [];
}

function appendGoogleChatHistory(
  key: string,
  userMessage: string,
  assistantReply: string
) {
  if (!recentGoogleChatHistory.has(key) && recentGoogleChatHistory.size >= MAX_RECENT_CHAT_SESSIONS) {
    const oldestKey = recentGoogleChatHistory.keys().next().value;
    if (oldestKey) recentGoogleChatHistory.delete(oldestKey);
  }
  const prev = recentGoogleChatHistory.get(key) || [];
  const next = [
    ...prev,
    { speaker: 'user' as const, content: userMessage.slice(0, 600) },
    { speaker: 'agent' as const, content: assistantReply.slice(0, 600) },
  ].slice(-6);
  recentGoogleChatHistory.set(key, next);
}

function buildGoogleChatProductImageCards(
  productImages?: ProductImageAttachment[]
): GoogleChatCardV2[] {
  if (!Array.isArray(productImages) || productImages.length === 0) return [];
  const cards: GoogleChatCardV2[] = [];

  for (let idx = 0; idx < productImages.length && cards.length < 4; idx++) {
    const img = productImages[idx];
    const url = (img?.imageUrl || '').trim();
    if (!img?.name || !isSafeHttpsUrl(url)) continue;

    const subtitleParts = [
      img.priceText?.trim() || '',
      typeof img.inStock === 'boolean'
        ? img.inStock
          ? 'In Stock'
          : 'Out of Stock'
        : '',
    ].filter(Boolean);
    const subtitle = subtitleParts.join(' · ').slice(0, 80);

    const detailParts = [
      img.sku?.trim() ? `SKU: ${img.sku.trim()}` : '',
      img.description?.trim() ? img.description.trim().slice(0, 180) : '',
    ].filter(Boolean);

    const widgets: GoogleChatCardWidget[] = [
      {
        image: {
          imageUrl: url,
          altText: img.name.slice(0, 120),
          onClick: {
            openLink: {
              url,
            },
          },
        },
      },
    ];

    if (detailParts.length > 0) {
      widgets.push({
        textParagraph: {
          text: detailParts.join(' — ').slice(0, 260),
        },
      });
    }

    cards.push({
      cardId: `cadence_product_img_${cards.length}`,
      card: {
        header: {
          title: img.name.slice(0, 80),
          ...(subtitle ? { subtitle } : {}),
        },
        sections: [{ widgets }],
      },
    });
  }

  return cards;
}

function cleanGoogleChatReplyText(
  text: string,
  cardImageUrls: Set<string>
): string {
  let cleaned = text
    .replace(/!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)/gi, (_m, alt: string, url: string) => {
      const cleanAlt = (alt || '').trim();
      if (cardImageUrls.has(url.trim())) {
        return cleanAlt;
      }
      return cleanAlt ? `${cleanAlt}: ${url}` : url;
    })
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/gi, (full, label: string, url: string) => {
      if (cardImageUrls.has(url.trim())) {
        return label.trim();
      }
      return full;
    });

  for (const imgUrl of cardImageUrls) {
    const escaped = imgUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    cleaned = cleaned.replace(
      new RegExp(`(?:Image(?:\\s+URL)?:\\s*)?${escaped}[.,!?;:]*`, 'gi'),
      ''
    );
  }

  return cleaned
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function formatGoogleChatResponse(
  text: string,
  _isAddonFormat: boolean,
  cardsV2?: GoogleChatCardV2[]
) {
  const safeText = text.trim().slice(0, 4000);
  const validCards =
    Array.isArray(cardsV2) && cardsV2.length > 0 ? cardsV2 : undefined;

  return {
    text: safeText,
    ...(validCards ? { cardsV2: validCards } : {}),
  };
}

function sanitizeFirestoreSessionId(raw: string): string {
  const cleaned = `gchat_${raw.replace(/[^a-zA-Z0-9_-]/g, '_')}`
    .replace(/_+/g, '_')
    .slice(0, 128);
  return /^[a-zA-Z0-9_-]{1,128}$/.test(cleaned)
    ? cleaned
    : `gchat_${Date.now()}`;
}

export async function POST(req: NextRequest) {
  try {
    const queryAgentId = req.nextUrl.searchParams.get('agentId')?.trim() || '';
    const body = (await req.json().catch(() => null)) as GoogleChatWebhookPayload | null;

    const expectedHosts = [
      req.headers.get('x-forwarded-host') || '',
      req.headers.get('host') || '',
      req.nextUrl.hostname || '',
    ].filter(Boolean);

    const verification = await verifyGoogleChatBearerToken({
      authHeader: req.headers.get('authorization'),
      systemIdToken: body?.authorizationEventObject?.systemIdToken || null,
      expectedHosts,
      expectedAgentId: queryAgentId || undefined,
    });

    if (!verification.valid) {
      console.warn('Google Chat webhook auth rejected:', verification.reason);
      return NextResponse.json(
        { error: verification.reason },
        { status: 401 }
      );
    }

    const projectNumber = verification.projectNumber || '';
    let mappedAgentId = '';

    if (projectNumber) {
      try {
        const appSnap = await getDoc(
          doc(db, 'public_google_chat_apps', projectNumber)
        );
        if (appSnap.exists()) {
          const appData = appSnap.data();
          if (appData.status !== 'connected') {
            return NextResponse.json(
              {
                error:
                  'Google Chat integration is disconnected for this chatbot.',
              },
              { status: 403 }
            );
          }
          mappedAgentId =
            typeof appData.agentId === 'string' ? appData.agentId.trim() : '';
          if (queryAgentId && queryAgentId !== mappedAgentId) {
            return NextResponse.json(
              {
                error:
                  'Chatbot ID does not match the linked Google Cloud project.',
              },
              { status: 403 }
            );
          }
        }
      } catch {
        // Fallback to public_widgets verification below when ?agentId= is supplied
      }
    }

    const targetAgentId = mappedAgentId || queryAgentId;
    if (!targetAgentId || !/^[a-zA-Z0-9_-]{1,128}$/.test(targetAgentId)) {
      return NextResponse.json(
        {
          error:
            'No Cadence chatbot is linked to this Google Cloud project number.',
        },
        { status: 403 }
      );
    }

    const widget = await fetchPublicWidgetConfig(targetAgentId);
    if (!widget) {
      return NextResponse.json({ error: 'Chatbot not found.' }, { status: 404 });
    }

    const configuredProjectNumber =
      widget.widgetConfig?.googleChatProjectNumber?.trim() || '';

    if (projectNumber) {
      if (!mappedAgentId && configuredProjectNumber !== projectNumber) {
        console.warn('Google Chat project number mismatch:', {
          agentId: targetAgentId,
          tokenProjectNumber: projectNumber,
          configuredProjectNumber,
        });
        return NextResponse.json(
          {
            error:
              'Google Cloud project number does not match this chatbot configuration.',
          },
          { status: 403 }
        );
      }
    } else if (!configuredProjectNumber) {
      return NextResponse.json(
        {
          error:
            'Google Chat is not connected for this chatbot yet.',
        },
        { status: 403 }
      );
    }

    if (widget.status !== 'Active') {
      return NextResponse.json(
        { error: 'This chatbot is currently inactive.' },
        { status: 403 }
      );
    }

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'Invalid Google Chat webhook payload.' },
        { status: 400 }
      );
    }

    const isAddonFormat =
      !body.type &&
      Boolean(
        body.chat ||
          body.commonEventObject ||
          body.authorizationEventObject ||
          body.messagePayload ||
          body.addedToSpacePayload ||
          body.removedFromSpacePayload ||
          body.appCommandPayload ||
          body.appHome ||
          body.appHomePayload
      );

    const chatSlice: GoogleChatEventSlice = body.chat || body;

    if (
      body.type === 'REMOVED_FROM_SPACE' ||
      Boolean(chatSlice.removedFromSpacePayload)
    ) {
      return NextResponse.json({});
    }

    if (
      body.type === 'ADDED_TO_SPACE' ||
      Boolean(chatSlice.addedToSpacePayload)
    ) {
      const greeting =
        widget.welcomeMessage?.trim() ||
        `Hi! I'm ${widget.name}. Ask me anything about ${widget.businessName}.`;
      return NextResponse.json(formatGoogleChatResponse(greeting, isAddonFormat));
    }

    const isExplicitAppHome =
      body.type === 'APP_HOME' ||
      chatSlice.appHome !== undefined ||
      chatSlice.appHomePayload !== undefined;

    const isImplicitAddonAppHome =
      isAddonFormat &&
      !chatSlice.messagePayload &&
      !chatSlice.addedToSpacePayload &&
      !chatSlice.removedFromSpacePayload &&
      !chatSlice.appCommandPayload &&
      (body.commonEventObject?.hostApp === 'CHAT' || Boolean(body.chat));

    if (isExplicitAppHome || isImplicitAddonAppHome) {
      const homeCard = {
        header: {
          title: (widget.name || 'Cadence').slice(0, 80),
          subtitle: (widget.businessName || 'AI Assistant').slice(0, 80),
        },
        sections: [
          {
            widgets: [
              {
                textParagraph: {
                  text: (
                    widget.welcomeMessage?.trim() ||
                    `Hi! Open the Chat tab to ask ${widget.name} anything about ${widget.businessName}.`
                  ).slice(0, 500),
                },
              },
            ],
          },
        ],
      };
      if (isAddonFormat) {
        return NextResponse.json({
          renderActions: {
            action: {
              navigations: [{ pushCard: homeCard }],
            },
          },
        });
      }
      return NextResponse.json({
        action: {
          navigations: [{ pushCard: homeCard }],
        },
      });
    }

    const isAppCommand =
      body.type === 'APP_COMMAND' || Boolean(chatSlice.appCommandPayload);
    const isMessageEvent =
      body.type === 'MESSAGE' || Boolean(chatSlice.messagePayload) || isAppCommand;

    if (!isMessageEvent) {
      return NextResponse.json({});
    }

    const messageObj = isAppCommand
      ? chatSlice.appCommandPayload?.message || body.message
      : isAddonFormat
        ? chatSlice.messagePayload?.message
        : body.message;
    const spaceObj = isAppCommand
      ? chatSlice.appCommandPayload?.space || body.space || messageObj?.space
      : isAddonFormat
        ? chatSlice.messagePayload?.space || messageObj?.space
        : body.space || messageObj?.space;

    const rawText =
      (typeof messageObj?.argumentText === 'string' &&
      messageObj.argumentText.trim()
        ? messageObj.argumentText
        : typeof messageObj?.text === 'string'
          ? messageObj.text
          : ''
      ).trim();

    if (!rawText) {
      const prompt =
        widget.welcomeMessage?.trim() ||
        `Hi! Send me your question about ${widget.businessName} and I'll be happy to help.`;
      return NextResponse.json(formatGoogleChatResponse(prompt, isAddonFormat));
    }

    const userMessage = rawText.slice(0, 2000);
    const extractedSpaceName =
      (typeof spaceObj?.name === 'string' && spaceObj.name.trim()) ||
      (typeof messageObj?.thread?.name === 'string' &&
        messageObj.thread.name.match(/^(spaces\/[^/]+)/)?.[1]) ||
      (typeof messageObj?.name === 'string' &&
        messageObj.name.match(/^(spaces\/[^/]+)/)?.[1]) ||
      '';
    const senderFallback =
      (typeof messageObj?.sender?.name === 'string' &&
        messageObj.sender.name.trim()) ||
      (typeof body.chat?.user?.name === 'string' &&
        body.chat.user.name.trim()) ||
      '';
    const conversationKey = extractedSpaceName
      ? `${extractedSpaceName}_${widget.id.slice(-12)}`
      : senderFallback
        ? `${senderFallback}_${widget.id.slice(-12)}`
        : messageObj?.thread?.name || `dm_${Date.now()}`;
    const sessionId = sanitizeFirestoreSessionId(conversationKey);

    const bookingEnabled = Boolean(
      widget.widgetConfig?.leadCollection?.bookingEnabled
    );

    const historyKey = `${widget.id}::${sessionId}`;
    const recentHistory = getRecentGoogleChatHistory(historyKey);

    const [knowledgeItems, toolsBundle, calendlyCtx] = await Promise.all([
      fetchPublicWidgetKnowledge(widget.id),
      fetchPublicWidgetTools(widget.id),
      prepareCalendlyChatContext({
        agentId: widget.id,
        userMessage,
        conversationHistory: recentHistory,
        bookingEnabled,
        bookingLink: widget.widgetConfig?.leadCollection?.bookingLink,
        visitorHost: 'chat.google.com',
      }),
    ]);

    const { customMatch, snippets: topSnippets } =
      await resolveCustomResponseAndSnippets({
        items: knowledgeItems,
        userMessage,
        conversationHistory: recentHistory,
        topK: 5,
      });

    const { responseText, productImages } = await generateGroundedVoiceReply({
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
      conversationHistory: recentHistory,
      followUpCount: 0,
      actions: toolsBundle.actions,
      widgets: toolsBundle.widgets,
    });

    const imageCards = buildGoogleChatProductImageCards(productImages);
    const cardImageUrls = new Set(
      imageCards
        .map((c) => c.card.sections[0]?.widgets[0]?.image?.imageUrl || '')
        .filter(Boolean)
    );
    const cleanedReply = cleanGoogleChatReplyText(responseText, cardImageUrls);
    const safeReply =
      cleanedReply.slice(0, 4000) ||
      (imageCards.length > 0
        ? `Here is the product image${imageCards.length > 1 ? 's' : ''} you requested.`
        : widget.widgetConfig?.fallbackMessage?.trim() ||
          "I'm sorry, I couldn't generate a response right now.");

    appendGoogleChatHistory(historyKey, userMessage, safeReply);

    const turnId = `gchat_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    try {
      await setDoc(doc(db, 'public_widget_turns', turnId), {
        id: turnId,
        sessionId,
        workspaceId: widget.workspaceId,
        workspaceOwnerId: widget.workspaceOwnerId,
        agentId: widget.id,
        agentName: widget.name.slice(0, 120),
        hostDomain: 'chat.google.com',
        userMessage,
        assistantReply: safeReply,
        createdAt: serverTimestamp(),
      });
    } catch (logErr) {
      console.warn('Google Chat turn logging notice:', logErr);
    }

    return NextResponse.json(
      formatGoogleChatResponse(safeReply, isAddonFormat, imageCards)
    );
  } catch (err) {
    console.error('Google Chat webhook error:', err);
    return NextResponse.json(
      { error: 'Unable to process Google Chat event.' },
      { status: 500 }
    );
  }
}
