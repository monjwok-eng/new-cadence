import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  ActiveCustomResponseEntry,
  findDeterministicCustomResponseMatch,
} from '@/lib/custom-responses';

export interface MatchedCustomResponseResult {
  entry: ActiveCustomResponseEntry;
  matchType: 'deterministic' | 'semantic';
  confidence: number;
}

function getConfiguredGeminiApiKey(): string {
  return (
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    process.env.GOOGLE_GENAI_API_KEY?.trim() ||
    ''
  );
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = getConfiguredGeminiApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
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

async function classifyWithGemini(
  prompt: string
): Promise<{ matchedId: string; confidence: number } | null> {
  const ai = getGeminiClient();
  if (!ai) return null;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            matchedId: {
              type: Type.STRING,
              description:
                'The exact id (e.g. cr_0) of the matching Custom Response, or empty string if none match.',
            },
            confidence: {
              type: Type.NUMBER,
              description: 'Confidence score between 0 and 1.',
            },
          },
          required: ['matchedId', 'confidence'],
        },
      },
    });

    const raw = (response.text || '').trim();
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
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

async function classifyWithOpenAiOrOpenRouter(
  prompt: string
): Promise<{ matchedId: string; confidence: number } | null> {
  const openAiKey = process.env.OPENAI_API_KEY?.trim();
  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  const useOpenRouter = Boolean(openRouterKey);

  const url = useOpenRouter
    ? 'https://openrouter.ai/api/v1/chat/completions'
    : 'https://api.openai.com/v1/chat/completions';
  const apiKey = useOpenRouter ? openRouterKey : openAiKey;
  if (!apiKey) return null;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: useOpenRouter ? 'openrouter/free' : 'gpt-4.1-mini',
        messages: [
          {
            role: 'system',
            content:
              'Return strictly JSON: {"matchedId": "<id or empty string>", "confidence": <number 0..1>}. No extra prose.',
          },
          { role: 'user', content: prompt },
        ],
        max_tokens: 120,
      }),
      signal: AbortSignal.timeout(8000),
    });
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

  const geminiResult = await classifyWithGemini(prompt);
  const verdict = geminiResult ?? (await classifyWithOpenAiOrOpenRouter(prompt));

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
