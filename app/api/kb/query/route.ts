import { NextRequest, NextResponse } from 'next/server';
import {
  fetchPublicWidgetConfig,
  fetchPublicWidgetKnowledge,
  generateGroundedVoiceReply,
  resolveCustomResponseAndSnippets,
} from '@/lib/rag-server';

export async function POST(req: NextRequest) {
  try {
    const { agentId, question, agentConfig, knowledgeItems } = await req.json();

    if (!question || typeof question !== 'string' || !question.trim()) {
      return NextResponse.json({ error: 'Question cannot be empty' }, { status: 400 });
    }

    const cleanQuestion = question.trim();
    const publicWidget = agentId ? await fetchPublicWidgetConfig(String(agentId)).catch(() => null) : null;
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
              : Boolean(
                  publicWidget?.widgetConfig?.humanSupportEnabled ||
                    publicWidget?.widgetConfig?.humanSupport?.showEscalationButtons
                ),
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
            bookingEnabled: Boolean(
              publicWidget.widgetConfig?.leadCollection?.bookingEnabled
            ),
            bookingLink: publicWidget.widgetConfig?.leadCollection?.bookingLink,
          }
        : {
            name: 'Voice Chatbot',
            businessName: 'Business',
            personality: 'Professional',
            customInstructions: '',
            personaId: 'default',
            language: 'English (US)',
            websiteUrl: '',
          };

    const items = Array.isArray(knowledgeItems)
      ? knowledgeItems
      : agentId && agentId !== 'all'
        ? await fetchPublicWidgetKnowledge(String(agentId))
        : [];

    const { customMatch, snippets: retrievedChunks } =
      await resolveCustomResponseAndSnippets({
        items,
        userMessage: cleanQuestion,
        topK: 5,
      });
    const configuredModel =
      typeof agentConfig?.gptModel === 'string' && agentConfig.gptModel.trim()
        ? agentConfig.gptModel
        : publicWidget?.widgetConfig?.gptModel;
    const { responseText, sourcesUsed, productImages } =
      await generateGroundedVoiceReply({
        agent,
        model: configuredModel,
        items,
        snippets: retrievedChunks,
        customMatch,
        totalKnowledgeCount: items.length,
        userMessage: cleanQuestion,
      });

    return NextResponse.json({
      answer: responseText,
      usedSources: sourcesUsed,
      ...(productImages?.length ? { productImages } : {}),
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
      retrievedChunks: retrievedChunks.map((c) => ({
        id: c.id,
        content: c.content,
        sourceName: c.sourceName,
        score: Math.round(c.score * 100) / 100,
      })),
    });
  } catch (err) {
    console.error('RAG query error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
