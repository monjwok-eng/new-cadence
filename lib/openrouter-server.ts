import { InlineWidgetAttachment } from '@/lib/types';

const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';
const OPENROUTER_MODELS_URL = 'https://openrouter.ai/api/v1/models';

const DEFAULT_FREE_CONVERSATIONAL_MODELS = [
  'openrouter/free',
  'stealth/tinsel-alpha',
  'nvidia/nemotron-3.5-lightning:free',
  'baidu/ernie-5.5-flash-preview:free',
  'google/gemma-4-26b-a4b-it:free',
];

let cachedFreeModels: { ids: string[]; fetchedAt: number } | null = null;
const FREE_MODELS_CACHE_TTL_MS = 15 * 60 * 1000;

export async function getLiveOpenRouterFreeModels(): Promise<string[]> {
  if (
    cachedFreeModels &&
    Date.now() - cachedFreeModels.fetchedAt < FREE_MODELS_CACHE_TTL_MS &&
    cachedFreeModels.ids.length > 0
  ) {
    return cachedFreeModels.ids;
  }

  try {
    const res = await fetch(OPENROUTER_MODELS_URL, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      return DEFAULT_FREE_CONVERSATIONAL_MODELS;
    }
    const data = (await res.json()) as {
      data?: Array<{
        id?: string;
        pricing?: { prompt?: string; completion?: string };
        architecture?: { modality?: string; output_modalities?: string[] };
      }>;
    };
    const discovered = (data.data || [])
      .filter((m) => {
        const id = m.id?.trim() || '';
        if (!id || id.startsWith('~')) return false;
        if (id.startsWith('scaledown/')) return false;
        if (id.includes('lyria')) return false;
        const outputMods = m.architecture?.output_modalities;
        if (Array.isArray(outputMods) && !outputMods.includes('text')) {
          return false;
        }
        const isFree =
          id === 'openrouter/free' ||
          id.endsWith(':free') ||
          (m.pricing?.prompt === '0' && m.pricing?.completion === '0');
        return isFree;
      })
      .map((m) => m.id!.trim());

    const merged = Array.from(
      new Set([
        'openrouter/free',
        ...DEFAULT_FREE_CONVERSATIONAL_MODELS.filter((id) =>
          discovered.includes(id)
        ),
        ...discovered,
      ])
    );

    if (merged.length > 0) {
      cachedFreeModels = { ids: merged, fetchedAt: Date.now() };
      return merged;
    }
  } catch {
    // Fall back to curated live list if OpenRouter catalog fetch fails
  }
  return DEFAULT_FREE_CONVERSATIONAL_MODELS;
}

export interface OpenRouterToolFunction {
  name: string;
  description?: string;
  parameters?: Record<string, unknown>;
}

export interface OpenRouterToolDefinition {
  type: 'function';
  function: OpenRouterToolFunction;
}

export type OpenRouterToolChoice =
  | 'none'
  | 'auto'
  | 'required'
  | { type: 'function'; function: { name: string } };

export interface OpenRouterToolCall {
  id: string;
  type?: 'function';
  function: {
    name: string;
    arguments?: string;
  };
}

export interface OpenRouterUsage {
  prompt_tokens?: number;
  completion_tokens?: number;
  total_tokens?: number;
  cost?: number;
}

interface OpenRouterChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | null;
  tool_calls?: OpenRouterToolCall[];
  tool_call_id?: string;
  name?: string;
}

export interface OpenRouterToolExecutionOutcome {
  toolOutput: Record<string, unknown>;
  widgetAttachment?: InlineWidgetAttachment;
  turn2Instruction?: string;
}

export interface OpenRouterReplyResult {
  responseText: string;
  followUpQuestions: string[];
  widgetAttachment?: InlineWidgetAttachment;
  toolCalls?: OpenRouterToolCall[];
  usage?: OpenRouterUsage;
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

function formatOpenRouterError(
  status: number,
  message?: string,
  code?: number | string
): string {
  const detail = message?.trim();
  switch (status) {
    case 400:
      return detail || 'Invalid OpenRouter chat request parameters (400).';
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
      return detail || 'OpenRouter upstream model error (502). Please retry in a moment.';
    default:
      return detail || `OpenRouter API error (${code ?? status})`;
  }
}

function isScaleDownModel(modelSlug: string): boolean {
  return (
    modelSlug === 'scaledown/toolcall' ||
    modelSlug === 'scaledown/toolcall:free'
  );
}

function parseJsonReplyWithFollowUps(
  raw: string,
  fallbackText: string,
  targetFollowUps: number
): { responseText: string; followUpQuestions: string[] } {
  if (targetFollowUps <= 0) {
    return {
      responseText: raw || fallbackText,
      followUpQuestions: [],
    };
  }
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
    return { responseText, followUpQuestions };
  } catch {
    return {
      responseText: raw || fallbackText,
      followUpQuestions: [],
    };
  }
}

function buildFollowUpResponseFormat(targetFollowUps: number) {
  return {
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

function buildConversationMessages(params: {
  systemContent: string;
  conversationHistory?: { speaker: string; content: string }[];
  userMessage: string;
  mergeSystemIntoUser?: boolean;
}): OpenRouterChatMessage[] {
  const messages: OpenRouterChatMessage[] = [];

  if (!params.mergeSystemIntoUser && params.systemContent.trim()) {
    messages.push({ role: 'system', content: params.systemContent });
  }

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

  const trimmedUser = params.userMessage.trim().slice(0, 2000);
  if (params.mergeSystemIntoUser && params.systemContent.trim()) {
    const firstUserIdx = messages.findIndex((m) => m.role === 'user');
    const prefix = `Instructions:\n${params.systemContent}\n\n`;
    if (firstUserIdx !== -1 && messages[firstUserIdx].content) {
      messages[firstUserIdx] = {
        ...messages[firstUserIdx],
        content: `${prefix}${messages[firstUserIdx].content}`,
      };
      messages.push({ role: 'user', content: trimmedUser });
    } else {
      messages.push({
        role: 'user',
        content: `${prefix}Visitor message: ${trimmedUser}`,
      });
    }
  } else {
    messages.push({ role: 'user', content: trimmedUser });
  }

  return messages;
}

export async function generateOpenRouterChatReply(params: {
  openRouterModel: string;
  turn2Model?: string;
  systemInstruction: string;
  conversationHistory?: { speaker: string; content: string }[];
  userMessage: string;
  businessName: string;
  followUpCount?: number;
  tools?: OpenRouterToolDefinition[];
  toolChoice?: OpenRouterToolChoice;
  onToolCall?: (
    toolCall: OpenRouterToolCall
  ) => Promise<OpenRouterToolExecutionOutcome | null>;
}): Promise<OpenRouterCallOutcome | null> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }

  const targetFollowUps = Math.max(
    0,
    Math.min(5, Math.round(params.followUpCount ?? 0))
  );
  const hasTools = Array.isArray(params.tools) && params.tools.length > 0;
  const isScaleDownToolcall = isScaleDownModel(params.openRouterModel);

  const systemContent =
    targetFollowUps > 0 && !hasTools && !isScaleDownToolcall
      ? `${params.systemInstruction}\n\nRespond ONLY with valid JSON matching: {"responseText": "<concise plain-text answer>", "followUpQuestions": ["<question 1>", ...]} with up to ${targetFollowUps} short follow-up questions.`
      : params.systemInstruction;

  const standardMessages = buildConversationMessages({
    systemContent,
    conversationHistory: params.conversationHistory,
    userMessage: params.userMessage,
  });

  const mergedSystemMessages = buildConversationMessages({
    systemContent,
    conversationHistory: params.conversationHistory,
    userMessage: params.userMessage,
    mergeSystemIntoUser: true,
  });

  const buildBody = (opts: {
    modelOverride?: string;
    withSchema: boolean;
    withTools: boolean;
    withMaxTokens?: boolean;
    customMessages?: OpenRouterChatMessage[];
  }): Record<string, unknown> => {
    const targetModel = opts.modelOverride || params.openRouterModel;
    const body: Record<string, unknown> = {
      model: targetModel,
      messages: opts.customMessages || standardMessages,
    };

    if (opts.withMaxTokens !== false && !isScaleDownModel(targetModel)) {
      body.max_tokens = targetFollowUps > 0 ? 1024 : 768;
    }

    if (opts.withTools && hasTools) {
      body.tools = params.tools;
      body.tool_choice = params.toolChoice ?? 'auto';
    } else if (
      opts.withSchema &&
      targetFollowUps > 0 &&
      !isScaleDownModel(targetModel)
    ) {
      body.response_format = buildFollowUpResponseFormat(targetFollowUps);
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
    let activeModel = params.openRouterModel;
    let res = await fetch(OPENROUTER_CHAT_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify(
        buildBody({
          modelOverride: activeModel,
          withSchema: !hasTools && targetFollowUps > 0,
          withTools: hasTools,
          withMaxTokens: !isScaleDownToolcall,
        })
      ),
      signal: AbortSignal.timeout(25000),
    });

    if (res.status === 404 && activeModel === 'scaledown/toolcall') {
      activeModel = 'scaledown/toolcall:free';
      res = await fetch(OPENROUTER_CHAT_URL, {
        method: 'POST',
        headers,
        body: JSON.stringify(
          buildBody({
            modelOverride: activeModel,
            withSchema: false,
            withTools: hasTools,
            withMaxTokens: false,
          })
        ),
        signal: AbortSignal.timeout(25000),
      });
    }

    // Retry without optional parameters / system role if provider rejected them with 400
    if (res.status === 400) {
      res = await fetch(OPENROUTER_CHAT_URL, {
        method: 'POST',
        headers,
        body: JSON.stringify(
          buildBody({
            modelOverride: activeModel,
            withSchema: false,
            withTools: hasTools && isScaleDownToolcall,
            withMaxTokens: false,
            customMessages: mergedSystemMessages,
          })
        ),
        signal: AbortSignal.timeout(25000),
      });
    }

    if (!res.ok) {
      const errJson = (await res.json().catch(() => null)) as {
        error?: { code?: number | string; message?: string; metadata?: unknown };
      } | null;
      const errMessage = formatOpenRouterError(
        res.status,
        errJson?.error?.message,
        errJson?.error?.code
      );
      console.warn(
        `OpenRouter chat request failed (${res.status}) for ${activeModel}:`,
        errMessage,
        errJson?.error?.metadata ?? ''
      );
      return { ok: false, status: res.status, error: errMessage };
    }

    const data = (await res.json()) as {
      choices?: Array<{
        message?: {
          content?: string | null;
          tool_calls?: OpenRouterToolCall[];
        };
      }>;
      usage?: OpenRouterUsage;
    };

    const assistantMsg = data.choices?.[0]?.message;
    const toolCalls = Array.isArray(assistantMsg?.tool_calls)
      ? assistantMsg.tool_calls
      : [];
    const fallbackText =
      "I'm sorry, I don't have enough information in my knowledge base to answer that question.";

    if (toolCalls.length > 0 && params.onToolCall) {
      const firstToolCall = toolCalls[0];
      const toolOutcome = await params.onToolCall(firstToolCall);

      if (toolOutcome) {
        const turn2SystemBase =
          toolOutcome.turn2Instruction || params.systemInstruction;
        const turn2SystemContent =
          targetFollowUps > 0
            ? `${turn2SystemBase}\n\nRespond ONLY with valid JSON matching: {"responseText": "<concise plain-text answer>", "followUpQuestions": ["<question 1>", ...]} with up to ${targetFollowUps} short follow-up questions.`
            : turn2SystemBase;

        const turn2Messages: OpenRouterChatMessage[] = [
          { role: 'system', content: turn2SystemContent },
          ...standardMessages.slice(1),
          {
            role: 'assistant',
            content: assistantMsg?.content ?? null,
            tool_calls: toolCalls,
          },
          {
            role: 'tool',
            tool_call_id: firstToolCall.id,
            name: firstToolCall.function.name,
            content: JSON.stringify(toolOutcome.toolOutput),
          },
        ];

        const turn2TargetModel =
          params.turn2Model ||
          (isScaleDownToolcall ? 'openrouter/free' : activeModel);

        let res2 = await fetch(OPENROUTER_CHAT_URL, {
          method: 'POST',
          headers,
          body: JSON.stringify(
            buildBody({
              modelOverride: turn2TargetModel,
              withSchema: targetFollowUps > 0,
              withTools: false,
              customMessages: turn2Messages,
            })
          ),
          signal: AbortSignal.timeout(25000),
        });

        if (res2.status === 400 && targetFollowUps > 0) {
          res2 = await fetch(OPENROUTER_CHAT_URL, {
            method: 'POST',
            headers,
            body: JSON.stringify(
              buildBody({
                modelOverride: turn2TargetModel,
                withSchema: false,
                withTools: false,
                withMaxTokens: false,
                customMessages: turn2Messages,
              })
            ),
            signal: AbortSignal.timeout(25000),
          });
        }

        if (res2.ok) {
          const data2 = (await res2.json()) as {
            choices?: Array<{
              message?: { content?: string | null };
            }>;
            usage?: OpenRouterUsage;
          };
          const raw2 = data2.choices?.[0]?.message?.content?.trim() || '';
          const parsed2 = parseJsonReplyWithFollowUps(
            raw2,
            toolOutcome.widgetAttachment
              ? `Here is ${toolOutcome.widgetAttachment.widgetName}:`
              : fallbackText,
            targetFollowUps
          );
          return {
            ok: true,
            result: {
              responseText: parsed2.responseText,
              followUpQuestions: parsed2.followUpQuestions,
              widgetAttachment: toolOutcome.widgetAttachment,
              toolCalls,
              usage: data2.usage ?? data.usage,
            },
          };
        }

        if (toolOutcome.widgetAttachment) {
          return {
            ok: true,
            result: {
              responseText: `Here is ${toolOutcome.widgetAttachment.widgetName}:`,
              followUpQuestions: [],
              widgetAttachment: toolOutcome.widgetAttachment,
              toolCalls,
              usage: data.usage,
            },
          };
        }
      }
    }

    const raw = assistantMsg?.content?.trim() || '';
    if (!raw && !isScaleDownToolcall) {
      return {
        ok: false,
        status: 502,
        error: `Model ${activeModel} returned an empty response.`,
      };
    }

    const parsed = parseJsonReplyWithFollowUps(
      raw,
      fallbackText,
      hasTools ? 0 : targetFollowUps
    );

    return {
      ok: true,
      result: {
        responseText: parsed.responseText,
        followUpQuestions: parsed.followUpQuestions,
        ...(toolCalls.length > 0 ? { toolCalls } : {}),
        ...(data.usage ? { usage: data.usage } : {}),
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
  turn2Model?: string;
  systemInstruction: string;
  conversationHistory?: { speaker: string; content: string }[];
  userMessage: string;
  businessName: string;
  followUpCount?: number;
  tools?: OpenRouterToolDefinition[];
  toolChoice?: OpenRouterToolChoice;
  onToolCall?: (
    toolCall: OpenRouterToolCall
  ) => Promise<OpenRouterToolExecutionOutcome | null>;
  onDelta: (chunk: string) => void;
}): Promise<OpenRouterCallOutcome | null> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }

  // Tool-calling conversations execute a non-streamed tool turn first, then emit the final reply cleanly.
  if (Array.isArray(params.tools) && params.tools.length > 0 && params.onToolCall) {
    const toolOutcome = await generateOpenRouterChatReply(params);
    if (toolOutcome?.ok && toolOutcome.result.responseText) {
      params.onDelta(toolOutcome.result.responseText);
    }
    return toolOutcome;
  }

  const targetFollowUps = Math.max(
    0,
    Math.min(5, Math.round(params.followUpCount ?? 0))
  );

  const systemContent =
    targetFollowUps > 0
      ? `${params.systemInstruction}\n\nRespond first with your plain-text conversational reply (no JSON wrapper). Then at the very end on a new line output ${FOLLOWUP_MARKER} followed immediately by a JSON array of up to ${targetFollowUps} short follow-up questions.`
      : params.systemInstruction;

  const messages = buildConversationMessages({
    systemContent,
    conversationHistory: params.conversationHistory,
    userMessage: params.userMessage,
  });

  try {
    const requestPayload: Record<string, unknown> = {
      model: params.openRouterModel,
      messages,
      stream: true,
    };
    if (!isScaleDownModel(params.openRouterModel)) {
      requestPayload.max_tokens = targetFollowUps > 0 ? 1024 : 768;
    }

    const res = await fetch(OPENROUTER_CHAT_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': getAppReferer(),
        'X-Title': 'Cadence',
      },
      body: JSON.stringify(requestPayload),
      signal: AbortSignal.timeout(30000),
    });

    if (!res.ok) {
      const errJson = (await res.json().catch(() => null)) as {
        error?: { code?: number | string; message?: string; metadata?: unknown };
      } | null;
      const errMessage = formatOpenRouterError(
        res.status,
        errJson?.error?.message,
        errJson?.error?.code
      );
      console.warn(
        `OpenRouter stream request failed (${res.status}) for ${params.openRouterModel}:`,
        errMessage,
        errJson?.error?.metadata ?? ''
      );

      // Retry non-streaming (handles system-role-restricted or stream-incompatible providers).
      if (res.status !== 401 && res.status !== 403) {
        const nonStreamFallback = await generateOpenRouterChatReply(params);
        if (nonStreamFallback?.ok) {
          if (nonStreamFallback.result.responseText) {
            params.onDelta(nonStreamFallback.result.responseText);
          }
          return nonStreamFallback;
        }
      }

      return {
        ok: false,
        status: res.status,
        error: errMessage,
      };
    }

    if (!res.body) {
      const nonStream = await generateOpenRouterChatReply(params);
      if (nonStream?.ok && nonStream.result.responseText) {
        params.onDelta(nonStream.result.responseText);
      }
      return nonStream;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let sseBuffer = '';
    let pendingVisible = '';
    let emittedReply = '';
    let markerFound = false;
    let followUpRaw = '';
    let latestUsage: OpenRouterUsage | undefined;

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
            usage?: OpenRouterUsage;
            error?: { code?: number | string; message?: string };
          };
          if (parsed.error && !emittedReply.trim()) {
            const statusNum =
              typeof parsed.error.code === 'number' ? parsed.error.code : 502;
            const errMessage = formatOpenRouterError(
              statusNum,
              parsed.error.message,
              parsed.error.code
            );
            const nonStreamFallback = await generateOpenRouterChatReply(params);
            if (nonStreamFallback?.ok) {
              if (nonStreamFallback.result.responseText) {
                params.onDelta(nonStreamFallback.result.responseText);
              }
              return nonStreamFallback;
            }
            return {
              ok: false,
              status: statusNum,
              error: errMessage,
            };
          }
          if (parsed.usage) {
            latestUsage = parsed.usage;
          }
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

    if (!emittedReply.trim()) {
      return {
        ok: false,
        status: 502,
        error: `Model ${params.openRouterModel} returned an empty stream response.`,
      };
    }

    const followUpQuestions =
      targetFollowUps > 0 && markerFound
        ? parseFollowUpsTail(followUpRaw, targetFollowUps)
        : [];

    return {
      ok: true,
      result: {
        responseText: emittedReply.trim(),
        followUpQuestions,
        ...(latestUsage ? { usage: latestUsage } : {}),
      },
    };
  } catch (err) {
    const errMessage =
      err instanceof Error ? err.message : 'Unable to reach OpenRouter API.';
    console.warn('OpenRouter stream request error:', errMessage);
    return { ok: false, status: 502, error: errMessage };
  }
}
