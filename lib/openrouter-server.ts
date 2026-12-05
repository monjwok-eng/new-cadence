const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';

interface OpenRouterChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface OpenRouterReplyResult {
  responseText: string;
  followUpQuestions: string[];
}

export type OpenRouterCallOutcome =
  | { ok: true; result: OpenRouterReplyResult }
  | { ok: false; status: number; error: string };

export function hasOpenRouterApiKey(): boolean {
  return Boolean(process.env.OPENROUTER_API_KEY?.trim());
}

function getAppReferer(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.APP_URL?.trim() ||
    'https://new-cadence-gamma.vercel.app'
  );
}

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}

function formatOpenRouterError(status: number, message?: string): string {
  const detail = message?.trim();
  switch (status) {
    case 401:
      return 'OpenRouter API key is invalid or missing. Check OPENROUTER_API_KEY in Settings -> Secrets.';
    case 402:
      return detail || 'OpenRouter account has insufficient credits for this model.';
    case 403:
      return detail || 'OpenRouter spend limit reached or key disabled.';
    case 404:
      return detail || 'The selected OpenRouter model is currently unavailable.';
    case 429:
      return 'OpenRouter rate limit reached (429). Please retry in a moment.';
    case 502:
      return 'OpenRouter upstream model error (502). Please retry in a moment.';
    default:
      return detail || `OpenRouter API error (${status})`;
  }
}

export async function generateOpenRouterChatReply(params: {
  openRouterModel: string;
  systemInstruction: string;
  conversationHistory?: { speaker: string; content: string }[];
  userMessage: string;
  businessName: string;
  followUpCount?: number;
}): Promise<OpenRouterCallOutcome | null> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }

  const targetFollowUps = Math.max(
    0,
    Math.min(5, Math.round(params.followUpCount ?? 0))
  );

  const systemContent =
    targetFollowUps > 0
      ? `${params.systemInstruction}\n\nRespond ONLY with valid JSON matching: {"responseText": "<concise plain-text answer>", "followUpQuestions": ["<question 1>", ...]} with up to ${targetFollowUps} short follow-up questions.`
      : params.systemInstruction;

  const messages: OpenRouterChatMessage[] = [
    { role: 'system', content: systemContent },
  ];

  if (Array.isArray(params.conversationHistory)) {
    for (const msg of params.conversationHistory.slice(-10)) {
      if (!msg || typeof msg.content !== 'string' || !msg.content.trim()) {
        continue;
      }
      messages.push({
        role: msg.speaker === 'user' ? 'user' : 'assistant',
        content: msg.content.trim().slice(0, 2000),
      });
    }
  }

  messages.push({
    role: 'user',
    content: params.userMessage.trim().slice(0, 2000),
  });

  const buildBody = (withSchema: boolean): Record<string, unknown> => {
    const body: Record<string, unknown> = {
      model: params.openRouterModel,
      messages,
      max_tokens: targetFollowUps > 0 ? 480 : 300,
    };

    if (withSchema && targetFollowUps > 0) {
      body.response_format = {
        type: 'json_schema',
        json_schema: {
          name: 'chatbot_reply',
          strict: true,
          schema: {
            type: 'object',
            properties: {
              responseText: {
                type: 'string',
                description:
                  'Concise plain-text conversational answer with no markdown formatting.',
              },
              followUpQuestions: {
                type: 'array',
                items: { type: 'string' },
                description: `Up to ${targetFollowUps} concise follow-up questions from the visitor perspective.`,
              },
            },
            required: ['responseText', 'followUpQuestions'],
            additionalProperties: false,
          },
        },
      };
    }

    return body;
  };

  const headers = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
    'HTTP-Referer': getAppReferer(),
    'X-Title': 'Cadence',
  };

  try {
    let res = await fetch(OPENROUTER_CHAT_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify(buildBody(true)),
      signal: AbortSignal.timeout(25000),
    });

    if (res.status === 400 && targetFollowUps > 0) {
      res = await fetch(OPENROUTER_CHAT_URL, {
        method: 'POST',
        headers,
        body: JSON.stringify(buildBody(false)),
        signal: AbortSignal.timeout(25000),
      });
    }

    if (!res.ok) {
      const errJson = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      const errMessage = formatOpenRouterError(
        res.status,
        errJson?.error?.message
      );
      console.warn(
        `OpenRouter chat request failed (${res.status}):`,
        errMessage
      );
      return { ok: false, status: res.status, error: errMessage };
    }

    const data = (await res.json()) as {
      choices?: Array<{
        message?: { content?: string | null };
      }>;
    };

    const raw = data.choices?.[0]?.message?.content?.trim() || '';
    const fallbackText = `Thanks for reaching out to ${params.businessName}. How else can I assist you today?`;

    if (targetFollowUps > 0) {
      try {
        const parsed = JSON.parse(stripCodeFences(raw)) as {
          responseText?: string;
          followUpQuestions?: unknown;
        };
        const responseText =
          typeof parsed.responseText === 'string' && parsed.responseText.trim()
            ? parsed.responseText.trim()
            : fallbackText;
        const followUpQuestions = Array.isArray(parsed.followUpQuestions)
          ? parsed.followUpQuestions
              .filter(
                (q): q is string => typeof q === 'string' && q.trim().length > 0
              )
              .map((q) => q.trim().slice(0, 80))
              .slice(0, targetFollowUps)
          : [];
        return { ok: true, result: { responseText, followUpQuestions } };
      } catch {
        return {
          ok: true,
          result: {
            responseText: raw || fallbackText,
            followUpQuestions: [],
          },
        };
      }
    }

    return {
      ok: true,
      result: {
        responseText: raw || fallbackText,
        followUpQuestions: [],
      },
    };
  } catch (err) {
    const errMessage =
      err instanceof Error ? err.message : 'Unable to reach OpenRouter API.';
    console.warn('OpenRouter chat request error:', errMessage);
    return { ok: false, status: 502, error: errMessage };
  }
}

const FOLLOWUP_MARKER = '<<<FOLLOW_UPS>>>';

function parseFollowUpsTail(rawTail: string, maxCount: number): string[] {
  const start = rawTail.indexOf('[');
  const end = rawTail.lastIndexOf(']');
  if (start === -1 || end === -1 || end <= start) return [];
  try {
    const parsed = JSON.parse(rawTail.slice(start, end + 1));
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
      .map((q) => q.trim().slice(0, 80))
      .slice(0, maxCount);
  } catch {
    return [];
  }
}

export async function streamOpenRouterChatReply(params: {
  openRouterModel: string;
  systemInstruction: string;
  conversationHistory?: { speaker: string; content: string }[];
  userMessage: string;
  businessName: string;
  followUpCount?: number;
  onDelta: (chunk: string) => void;
}): Promise<OpenRouterCallOutcome | null> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }

  const targetFollowUps = Math.max(
    0,
    Math.min(5, Math.round(params.followUpCount ?? 0))
  );

  const systemContent =
    targetFollowUps > 0
      ? `${params.systemInstruction}\n\nRespond first with your plain-text conversational reply (no JSON wrapper). Then at the very end on a new line output ${FOLLOWUP_MARKER} followed immediately by a JSON array of up to ${targetFollowUps} short follow-up questions.`
      : params.systemInstruction;

  const messages: OpenRouterChatMessage[] = [
    { role: 'system', content: systemContent },
  ];

  if (Array.isArray(params.conversationHistory)) {
    for (const msg of params.conversationHistory.slice(-10)) {
      if (!msg || typeof msg.content !== 'string' || !msg.content.trim()) {
        continue;
      }
      messages.push({
        role: msg.speaker === 'user' ? 'user' : 'assistant',
        content: msg.content.trim().slice(0, 2000),
      });
    }
  }

  messages.push({
    role: 'user',
    content: params.userMessage.trim().slice(0, 2000),
  });

  try {
    const res = await fetch(OPENROUTER_CHAT_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': getAppReferer(),
        'X-Title': 'Cadence',
      },
      body: JSON.stringify({
        model: params.openRouterModel,
        messages,
        max_tokens: targetFollowUps > 0 ? 520 : 320,
        stream: true,
      }),
      signal: AbortSignal.timeout(30000),
    });

    if (!res.ok) {
      const errJson = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      return {
        ok: false,
        status: res.status,
        error: formatOpenRouterError(res.status, errJson?.error?.message),
      };
    }

    if (!res.body) {
      return generateOpenRouterChatReply(params);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let sseBuffer = '';
    let pendingVisible = '';
    let emittedReply = '';
    let markerFound = false;
    let followUpRaw = '';

    const pushToken = (token: string) => {
      if (!token) return;
      if (markerFound) {
        followUpRaw += token;
        return;
      }
      pendingVisible += token;
      if (targetFollowUps > 0) {
        const markerIdx = pendingVisible.indexOf(FOLLOWUP_MARKER);
        if (markerIdx !== -1) {
          const before = pendingVisible.slice(0, markerIdx).replace(/\s+$/, '');
          if (before) {
            emittedReply += before;
            params.onDelta(before);
          }
          followUpRaw = pendingVisible.slice(markerIdx + FOLLOWUP_MARKER.length);
          pendingVisible = '';
          markerFound = true;
          return;
        }
        const safeCut = pendingVisible.length - (FOLLOWUP_MARKER.length + 1);
        if (safeCut > 0) {
          const emitChunk = pendingVisible.slice(0, safeCut);
          pendingVisible = pendingVisible.slice(safeCut);
          emittedReply += emitChunk;
          params.onDelta(emitChunk);
        }
      } else {
        emittedReply += pendingVisible;
        params.onDelta(pendingVisible);
        pendingVisible = '';
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      sseBuffer += decoder.decode(value, { stream: true });
      const lines = sseBuffer.split(/\r?\n/);
      sseBuffer = lines.pop() ?? '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || line.startsWith(':') || !line.startsWith('data:')) continue;
        const payload = line.slice(5).trim();
        if (payload === '[DONE]') continue;
        try {
          const parsed = JSON.parse(payload) as {
            choices?: Array<{ delta?: { content?: string | null } }>;
          };
          const delta = parsed.choices?.[0]?.delta?.content;
          if (typeof delta === 'string' && delta.length > 0) {
            pushToken(delta);
          }
        } catch {
          // Ignore partial SSE comment/metadata frames
        }
      }
    }

    if (!markerFound && pendingVisible) {
      emittedReply += pendingVisible;
      params.onDelta(pendingVisible);
      pendingVisible = '';
    }

    const fallbackText = `Thanks for reaching out to ${params.businessName}. How else can I assist you today?`;
    const finalReply = emittedReply.trim() || fallbackText;
    if (!emittedReply.trim()) {
      params.onDelta(finalReply);
    }

    const followUpQuestions =
      targetFollowUps > 0 && markerFound
        ? parseFollowUpsTail(followUpRaw, targetFollowUps)
        : [];

    return {
      ok: true,
      result: {
        responseText: finalReply,
        followUpQuestions,
      },
    };
  } catch (err) {
    const errMessage =
      err instanceof Error ? err.message : 'Unable to reach OpenRouter API.';
    console.warn('OpenRouter stream request error:', errMessage);
    return { ok: false, status: 502, error: errMessage };
  }
}
