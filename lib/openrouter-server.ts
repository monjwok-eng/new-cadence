import { DEFAULT_CHATBOT_MODEL_ID } from '@/lib/chatbot-models';
import { InlineWidgetAttachment } from '@/lib/types';

export const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';
export const OPENROUTER_MODEL_ID = DEFAULT_CHATBOT_MODEL_ID;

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
  shouldEscalate?: boolean;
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
    'https://jwokta.vercel.app'
  );
}

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}

function extractTextContent(content: unknown): string {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part;
        if (part && typeof part === 'object') {
          const maybeText = (part as { text?: unknown }).text;
          if (typeof maybeText === 'string') return maybeText;
        }
        return '';
      })
      .join('');
  }
  return '';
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
      return detail || `Model ${OPENROUTER_MODEL_ID} is currently unavailable on OpenRouter.`;
    case 429:
      return 'OpenRouter rate limit reached (429). Please retry in a moment.';
    case 502:
      return detail || 'OpenRouter upstream model error (502). Please retry in a moment.';
    default:
      return detail || `OpenRouter API error (${code ?? status})`;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchOpenRouterWithBackoff(
  headers: Record<string, string>,
  body: Record<string, unknown>,
  timeoutMs: number
): Promise<Response> {
  const maxRetries = 2;
  let lastResponse: Response | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const res = await fetch(OPENROUTER_CHAT_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (res.status !== 429 && res.status !== 502) {
      return res;
    }

    lastResponse = res;
    if (attempt < maxRetries) {
      const retryAfterHeader = res.headers.get('retry-after');
      const retryAfterSec = retryAfterHeader ? Number(retryAfterHeader) : NaN;
      const backoffMs =
        Number.isFinite(retryAfterSec) && retryAfterSec > 0 && retryAfterSec <= 5
          ? retryAfterSec * 1000
          : 600 * Math.pow(2, attempt);
      await sleep(backoffMs);
    }
  }

  return lastResponse!;
}

function sanitizeFollowUps(items: unknown[], maxCount: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    if (typeof item !== 'string') continue;
    const cleaned = item
      .replace(/^[\s\-*•\d.)]+/, '')
      .replace(/^["'`]+|["'`]+$/g, '')
      .trim()
      .slice(0, 80);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
    if (out.length >= maxCount) break;
  }
  return out;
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
  const stripped = stripCodeFences(raw);
  const candidates: string[] = [stripped];
  const firstBrace = stripped.indexOf('{');
  const lastBrace = stripped.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    const sliced = stripped.slice(firstBrace, lastBrace + 1);
    if (sliced !== stripped) candidates.push(sliced);
  }
  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate) as {
        responseText?: string;
        followUpQuestions?: unknown;
      };
      const responseText =
        typeof parsed.responseText === 'string' && parsed.responseText.trim()
          ? parsed.responseText.trim()
          : fallbackText;
      const followUpQuestions = Array.isArray(parsed.followUpQuestions)
        ? sanitizeFollowUps(parsed.followUpQuestions, targetFollowUps)
        : [];
      return { responseText, followUpQuestions };
    } catch {
      // Try next candidate
    }
  }
  return {
    responseText: raw || fallbackText,
    followUpQuestions: [],
  };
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
            description: `Up to ${targetFollowUps} concise follow-up questions from the visitor perspective strictly grounded in topics explicitly covered by the provided Knowledge Base sources. Return [] if the Knowledge Base does not support any relevant follow-up questions.`,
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
  openRouterModel?: string;
  systemInstruction: string;
  conversationHistory?: { speaker: string; content: string }[];
  userMessage: string;
  businessName: string;
  followUpCount?: number;
  knowledgeContext?: string;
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

  const systemContent =
    targetFollowUps > 0 && !hasTools
      ? `${params.systemInstruction}\n\nRespond ONLY with valid JSON matching: {"responseText": "<concise plain-text answer>", "followUpQuestions": ["<question 1>", ...]} with up to ${targetFollowUps} short follow-up questions grounded strictly in the provided Knowledge Base sources (return [] if none match the Knowledge Base).`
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
    withReasoning?: boolean;
    customMessages?: OpenRouterChatMessage[];
  }): Record<string, unknown> => {
    const body: Record<string, unknown> = {
      model: opts.modelOverride || OPENROUTER_MODEL_ID,
      messages: opts.customMessages || standardMessages,
    };

    if (opts.withMaxTokens !== false) {
      body.max_tokens = 8192;
    }

    if (opts.withReasoning !== false) {
      body.reasoning = { effort: 'minimal', exclude: true };
    }

    if (opts.withTools && hasTools) {
      body.tools = params.tools;
      body.tool_choice = params.toolChoice ?? 'auto';
    } else if (opts.withSchema && targetFollowUps > 0) {
      body.response_format = buildFollowUpResponseFormat(targetFollowUps);
    }

    return body;
  };

  const headers = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
    'HTTP-Referer': getAppReferer(),
    'X-Title': 'JWOKTA',
  };

  try {
    let activeModel: string = OPENROUTER_MODEL_ID;
    let res = await fetchOpenRouterWithBackoff(
      headers,
      buildBody({
        modelOverride: activeModel,
        withSchema: !hasTools && targetFollowUps > 0,
        withTools: hasTools,
      }),
      45000
    );

    if (res.status === 404) {
      activeModel =
        activeModel === 'meta/muse-ember-1.1:free'
          ? 'meta/muse-ember-1.1'
          : 'meta/muse-ember-1.1:free';
      res = await fetchOpenRouterWithBackoff(
        headers,
        buildBody({
          modelOverride: activeModel,
          withSchema: !hasTools && targetFollowUps > 0,
          withTools: hasTools,
        }),
        45000
      );
    }

    // Retry without optional parameters / system role if rejected with 400
    if (res.status === 400) {
      res = await fetchOpenRouterWithBackoff(
        headers,
        buildBody({
          modelOverride: activeModel,
          withSchema: false,
          withTools: false,
          withMaxTokens: false,
          withReasoning: true,
          customMessages: mergedSystemMessages,
        }),
        45000
      );
      if (res.status === 400) {
        res = await fetchOpenRouterWithBackoff(
          headers,
          buildBody({
            modelOverride: activeModel,
            withSchema: false,
            withTools: false,
            withMaxTokens: false,
            withReasoning: false,
            customMessages: mergedSystemMessages,
          }),
          45000
        );
      }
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
        `OpenRouter chat request failed (${res.status}) for ${OPENROUTER_MODEL_ID}:`,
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

        let res2 = await fetchOpenRouterWithBackoff(
          headers,
          buildBody({
            withSchema: targetFollowUps > 0,
            withTools: false,
            customMessages: turn2Messages,
          }),
          25000
        );

        if (res2.status === 400 && targetFollowUps > 0) {
          res2 = await fetchOpenRouterWithBackoff(
            headers,
            buildBody({
              withSchema: false,
              withTools: false,
              withMaxTokens: false,
              customMessages: turn2Messages,
            }),
            25000
          );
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
          let followUps2 = parsed2.followUpQuestions;
          if (targetFollowUps > 0 && followUps2.length === 0 && parsed2.responseText.trim()) {
            followUps2 = await generateFallbackFollowUps({
              headers,
              modelOverride: activeModel,
              userMessage: params.userMessage,
              responseText: parsed2.responseText,
              businessName: params.businessName,
              targetFollowUps,
              knowledgeContext: params.knowledgeContext,
            });
          }
          return {
            ok: true,
            result: {
              responseText: parsed2.responseText,
              followUpQuestions: followUps2,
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

    let raw = extractTextContent(assistantMsg?.content).trim();
    if (!raw && !hasTools) {
      // Retry cleanly without response_format / max_tokens cap in case reasoning exhausted tokens
      const retryRes = await fetchOpenRouterWithBackoff(
        headers,
        buildBody({
          modelOverride: activeModel,
          withSchema: false,
          withTools: false,
          withMaxTokens: false,
          withReasoning: true,
        }),
        45000
      );
      if (retryRes.ok) {
        const retryData = (await retryRes.json()) as {
          choices?: Array<{ message?: { content?: unknown } }>;
        };
        raw = extractTextContent(retryData.choices?.[0]?.message?.content).trim();
      }
    }
    if (!raw) {
      return {
        ok: false,
        status: 502,
        error: `Model ${OPENROUTER_MODEL_ID} returned an empty response.`,
      };
    }

    const parsed = parseJsonReplyWithFollowUps(
      raw,
      fallbackText,
      hasTools ? 0 : targetFollowUps
    );
    const esc = extractEscalateMarker(parsed.responseText);

    let followUpQuestions = parsed.followUpQuestions;
    if (targetFollowUps > 0 && followUpQuestions.length === 0 && esc.cleanText.trim()) {
      followUpQuestions = await generateFallbackFollowUps({
        headers,
        modelOverride: activeModel,
        userMessage: params.userMessage,
        responseText: esc.cleanText,
        businessName: params.businessName,
        targetFollowUps,
        knowledgeContext: params.knowledgeContext,
      });
    }

    return {
      ok: true,
      result: {
        responseText: esc.cleanText,
        followUpQuestions,
        ...(esc.shouldEscalate ? { shouldEscalate: true } : {}),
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
const ESCALATE_MARKER = '<<<ESCALATE>>>';

function extractEscalateMarker(text: string): {
  cleanText: string;
  shouldEscalate: boolean;
} {
  if (!text) return { cleanText: '', shouldEscalate: false };
  const regex = /<<<\s*ESCALATE\s*>>>/gi;
  const shouldEscalate = regex.test(text);
  if (!shouldEscalate) {
    return { cleanText: text, shouldEscalate: false };
  }
  const cleanText = text.replace(/<<<\s*ESCALATE\s*>>>/gi, '').replace(/\s+$/, '');
  return { cleanText, shouldEscalate: true };
}

function parseFollowUpsTail(rawTail: string, maxCount: number): string[] {
  const cleaned = stripCodeFences(rawTail);
  const start = cleaned.indexOf('[');
  const end = cleaned.lastIndexOf(']');
  if (start !== -1 && end > start) {
    try {
      const parsed = JSON.parse(cleaned.slice(start, end + 1));
      if (Array.isArray(parsed)) {
        const sanitized = sanitizeFollowUps(parsed, maxCount);
        if (sanitized.length > 0) return sanitized;
      }
    } catch {
      // Fall through to line-based parsing
    }
  }
  const lineItems = cleaned
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length >= 4 && line.length <= 120);
  return sanitizeFollowUps(lineItems, maxCount);
}

async function generateFallbackFollowUps(params: {
  headers: Record<string, string>;
  modelOverride?: string;
  userMessage: string;
  responseText: string;
  businessName: string;
  targetFollowUps: number;
  knowledgeContext?: string;
}): Promise<string[]> {
  const kbContext = params.knowledgeContext?.trim();
  if (params.targetFollowUps <= 0 || !params.responseText.trim() || !kbContext) {
    return [];
  }
  try {
    const res = await fetchOpenRouterWithBackoff(
      params.headers,
      {
        model: params.modelOverride || OPENROUTER_MODEL_ID,
        messages: [
          {
            role: 'system',
            content: `Return ONLY a JSON array of up to ${params.targetFollowUps} short follow-up questions (each under 55 characters) that a visitor chatting with ${params.businessName || 'this assistant'} might naturally ask next. Every question MUST be directly answerable using ONLY the KNOWLEDGE BASE SOURCES provided below. Do NOT invent topics or ask generic questions not covered in those sources. Return [] if nothing in the Knowledge Base supports a relevant follow-up. No prose, no markdown.`,
          },
          {
            role: 'user',
            content: `KNOWLEDGE BASE SOURCES:\n${kbContext.slice(0, 3500)}\n\nVisitor asked: ${params.userMessage.slice(0, 500)}\nAssistant replied: ${params.responseText.slice(0, 800)}`,
          },
        ],
        max_tokens: 200,
        reasoning: { effort: 'minimal', exclude: true },
      },
      7000
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: unknown } }>;
    };
    const raw = extractTextContent(data.choices?.[0]?.message?.content).trim();
    if (!raw) return [];
    return parseFollowUpsTail(raw, params.targetFollowUps);
  } catch {
    return [];
  }
}

export async function streamOpenRouterChatReply(params: {
  openRouterModel?: string;
  systemInstruction: string;
  conversationHistory?: { speaker: string; content: string }[];
  userMessage: string;
  businessName: string;
  followUpCount?: number;
  knowledgeContext?: string;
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
      ? `${params.systemInstruction}\n\nRespond first with your plain-text conversational reply (no JSON wrapper). Then at the very end on a new line output ${FOLLOWUP_MARKER} followed immediately by a JSON array of up to ${targetFollowUps} short follow-up questions grounded strictly in the provided Knowledge Base sources (return [] if none match the Knowledge Base).`
      : params.systemInstruction;

  const messages = buildConversationMessages({
    systemContent,
    conversationHistory: params.conversationHistory,
    userMessage: params.userMessage,
  });

  const headers = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
    'HTTP-Referer': getAppReferer(),
    'X-Title': 'JWOKTA',
  };

  try {
    const requestPayload: Record<string, unknown> = {
      model: OPENROUTER_MODEL_ID,
      messages,
      stream: true,
      max_tokens: 8192,
      reasoning: { effort: 'minimal', exclude: true },
    };

    const res = await fetchOpenRouterWithBackoff(headers, requestPayload, 45000);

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
        `OpenRouter stream request failed (${res.status}) for ${OPENROUTER_MODEL_ID}:`,
        errMessage,
        errJson?.error?.metadata ?? ''
      );

      // Retry non-streaming if stream request returned 400/502 etc.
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
    let escalateDetected = false;
    let followUpRaw = '';
    let latestUsage: OpenRouterUsage | undefined;
    let streamErrorOutcome: OpenRouterCallOutcome | null = null;
    const markerGuardLen =
      Math.max(FOLLOWUP_MARKER.length, ESCALATE_MARKER.length) + 2;

    const pushToken = (token: string) => {
      if (!token) return;
      if (markerFound) {
        followUpRaw += token;
        return;
      }
      pendingVisible += token;

      const escCheck = extractEscalateMarker(pendingVisible);
      if (escCheck.shouldEscalate) {
        escalateDetected = true;
        pendingVisible = escCheck.cleanText;
      }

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
      }

      const safeCut = pendingVisible.length - markerGuardLen;
      if (safeCut > 0) {
        const emitChunk = pendingVisible.slice(0, safeCut);
        pendingVisible = pendingVisible.slice(safeCut);
        emittedReply += emitChunk;
        params.onDelta(emitChunk);
      }
    };

    const processSseLine = async (rawLine: string): Promise<boolean> => {
      const line = rawLine.trim();
      if (!line || line.startsWith(':') || !line.startsWith('data:')) return true;
      const payload = line.slice(5).trim();
      if (payload === '[DONE]') return true;
      try {
        const parsed = JSON.parse(payload) as {
          choices?: Array<{
            delta?: { content?: unknown };
            message?: { content?: unknown };
          }>;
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
            streamErrorOutcome = nonStreamFallback;
            return false;
          }
          streamErrorOutcome = {
            ok: false,
            status: statusNum,
            error: errMessage,
          };
          return false;
        }
        if (parsed.usage) {
          latestUsage = parsed.usage;
        }
        const deltaText = extractTextContent(parsed.choices?.[0]?.delta?.content);
        if (deltaText.length > 0) {
          pushToken(deltaText);
        } else if (!emittedReply && !pendingVisible) {
          const msgText = extractTextContent(parsed.choices?.[0]?.message?.content);
          if (msgText.length > 0) {
            pushToken(msgText);
          }
        }
      } catch {
        // Ignore partial SSE comment/metadata frames
      }
      return true;
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      sseBuffer += decoder.decode(value, { stream: true });
      const lines = sseBuffer.split(/\r?\n/);
      sseBuffer = lines.pop() ?? '';

      for (const rawLine of lines) {
        const shouldContinue = await processSseLine(rawLine);
        if (!shouldContinue && streamErrorOutcome) {
          return streamErrorOutcome;
        }
      }
    }

    sseBuffer += decoder.decode();
    if (sseBuffer.trim()) {
      for (const rawLine of sseBuffer.split(/\r?\n/)) {
        const shouldContinue = await processSseLine(rawLine);
        if (!shouldContinue && streamErrorOutcome) {
          return streamErrorOutcome;
        }
      }
    }

    if (!markerFound && pendingVisible) {
      const escTail = extractEscalateMarker(pendingVisible);
      if (escTail.shouldEscalate) {
        escalateDetected = true;
        pendingVisible = escTail.cleanText;
      }
      if (targetFollowUps > 0) {
        const markerIdx = pendingVisible.indexOf(FOLLOWUP_MARKER);
        if (markerIdx !== -1) {
          const before = pendingVisible.slice(0, markerIdx).replace(/\s+$/, '');
          if (before) {
            emittedReply += before;
            params.onDelta(before);
          }
          followUpRaw = pendingVisible.slice(markerIdx + FOLLOWUP_MARKER.length);
          markerFound = true;
          pendingVisible = '';
        }
      }
      if (!markerFound && pendingVisible) {
        emittedReply += pendingVisible;
        params.onDelta(pendingVisible);
        pendingVisible = '';
      }
    }

    if (!emittedReply.trim()) {
      const nonStreamFallback = await generateOpenRouterChatReply(params);
      if (nonStreamFallback?.ok) {
        if (nonStreamFallback.result.responseText) {
          params.onDelta(nonStreamFallback.result.responseText);
        }
        return nonStreamFallback;
      }
      return (
        nonStreamFallback || {
          ok: false,
          status: 502,
          error: `Model ${OPENROUTER_MODEL_ID} returned an empty stream response.`,
        }
      );
    }

    const finalEscCheck = extractEscalateMarker(emittedReply);
    if (finalEscCheck.shouldEscalate) {
      escalateDetected = true;
    }
    const finalResponseText = finalEscCheck.cleanText.trim();
    let followUpQuestions =
      targetFollowUps > 0 && markerFound
        ? parseFollowUpsTail(followUpRaw, targetFollowUps)
        : [];

    if (targetFollowUps > 0 && followUpQuestions.length === 0 && finalResponseText) {
      followUpQuestions = await generateFallbackFollowUps({
        headers,
        modelOverride: OPENROUTER_MODEL_ID,
        userMessage: params.userMessage,
        responseText: finalResponseText,
        businessName: params.businessName,
        targetFollowUps,
        knowledgeContext: params.knowledgeContext,
      });
    }

    return {
      ok: true,
      result: {
        responseText: finalResponseText,
        followUpQuestions,
        ...(escalateDetected ? { shouldEscalate: true } : {}),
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
