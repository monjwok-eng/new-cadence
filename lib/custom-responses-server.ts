import {
  ActiveCustomResponseEntry,
  findDeterministicCustomResponseMatch,
} from '@/lib/custom-responses';
import { OPENROUTER_CHAT_URL, OPENROUTER_MODEL_ID } from '@/lib/openrouter-server';

export interface MatchedCustomResponseResult {
  entry: ActiveCustomResponseEntry;
  matchType: 'deterministic' | 'semantic';
  confidence: number;
}

function buildSemanticMatchPrompt(
  userMessage: string,
  entries: ActiveCustomResponseEntry[],
  conversationHistory?: { speaker: string; content: string }[]
): string {
  const recentContext = Array.isArray(conversationHistory)
    ? conversationHistory
        .slice(-4)
        .filter((m) => m && typeof m.content === 'string' && m.content.trim())
        .map(
          (m) =>
            `${m.speaker === 'user' ? 'Visitor' : 'Assistant'}: ${m.content
              .trim()
              .slice(0, 300)}`
        )
        .join('\n')
    : '';

  const catalog = entries
    .slice(0, 60)
    .map((e) => {
      const variantsText =
        e.variants.length > 0
          ? ` | Variants: ${e.variants.join(' ; ')}`
          : '';
      return `[${e.id}] Question: ${e.question}${variantsText}`;
    })
    .join('\n');

  return `You are a strict intent router for Custom Responses.
Determine whether the visitor's latest message is asking for the SAME question/intent as one of the predefined Custom Responses below (even if rephrased, casual, abbreviated, or in another language).

RULES:
- ONLY select a matchedId when that Custom Response directly and accurately answers the visitor's latest message.
- If the visitor is asking a different sub-question, a broader/unrelated question, or a bare greeting (unless a Custom Response explicitly handles greetings), return matchedId: "" and confidence: 0.
- Confidence must be 0.0 to 1.0. Only return a matchedId if confidence >= 0.78.

${recentContext ? `Recent conversation:\n${recentContext}\n\n` : ''}Visitor's latest message:
"${userMessage.trim().slice(0, 1000)}"

Predefined Custom Responses:
${catalog}`;
}

async function classifyWithOpenRouter(
  prompt: string
): Promise<{ matchedId: string; confidence: number } | null> {
  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!openRouterKey) return null;

  const headers = {
    Authorization: `Bearer ${openRouterKey}`,
    'Content-Type': 'application/json',
  };

  const messages = [
    {
      role: 'system',
      content:
        'Return strictly JSON: {"matchedId": "<id or empty string>", "confidence": <number 0..1>}. No extra prose.',
    },
    { role: 'user', content: prompt },
  ];

  try {
    let res = await fetch(OPENROUTER_CHAT_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: OPENROUTER_MODEL_ID,
        messages,
        max_tokens: 512,
        reasoning: { effort: 'minimal', exclude: true },
        response_format: {
          type: 'json_schema',
          json_schema: {
            name: 'custom_response_match',
            strict: true,
            schema: {
              type: 'object',
              properties: {
                matchedId: { type: 'string' },
                confidence: { type: 'number' },
              },
              required: ['matchedId', 'confidence'],
              additionalProperties: false,
            },
          },
        },
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (res.status === 400) {
      res = await fetch(OPENROUTER_CHAT_URL, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: OPENROUTER_MODEL_ID,
          messages,
          max_tokens: 512,
        }),
        signal: AbortSignal.timeout(8000),
      });
    }

    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = (data.choices?.[0]?.message?.content || '').trim();
    const start = raw.indexOf('{');
    const end = raw.lastIndexOf('}');
    if (start === -1 || end <= start) return null;
    const parsed = JSON.parse(raw.slice(start, end + 1)) as {
      matchedId?: unknown;
      confidence?: unknown;
    };
    return {
      matchedId: typeof parsed.matchedId === 'string' ? parsed.matchedId.trim() : '',
      confidence:
        typeof parsed.confidence === 'number' && Number.isFinite(parsed.confidence)
          ? parsed.confidence
          : 0,
    };
  } catch {
    return null;
  }
}

export async function matchCustomResponseServer(params: {
  userMessage: string;
  entries: ActiveCustomResponseEntry[];
  conversationHistory?: { speaker: string; content: string }[];
}): Promise<MatchedCustomResponseResult | null> {
  const { userMessage, entries, conversationHistory } = params;
  if (!userMessage.trim() || entries.length === 0) return null;

  const deterministic = findDeterministicCustomResponseMatch(userMessage, entries);
  if (deterministic) {
    return {
      entry: deterministic.entry,
      matchType: 'deterministic',
      confidence: deterministic.confidence,
    };
  }

  // Skip LLM semantic routing for ultra-short non-word inputs
  if (userMessage.replace(/[^a-zA-Z0-9]/g, '').length < 2) {
    return null;
  }

  const prompt = buildSemanticMatchPrompt(
    userMessage,
    entries,
    conversationHistory
  );

  const verdict = await classifyWithOpenRouter(prompt);

  if (!verdict || !verdict.matchedId || verdict.confidence < 0.78) {
    return null;
  }

  const matched = entries.find((e) => e.id === verdict.matchedId);
  if (!matched) return null;

  return {
    entry: matched,
    matchType: 'semantic',
    confidence: verdict.confidence,
  };
}
