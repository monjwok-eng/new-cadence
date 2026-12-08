export type RuntimeGeminiModel = 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite';
export type RuntimeOpenAiModel = 'gpt-4.1' | 'gpt-4.1-mini' | 'gpt-4o';

export interface ChatbotModelOption {
  id: string;
  label: string;
  provider: string;
  badge?: string;
  description: string;
  runtimeModel: RuntimeGeminiModel;
  openAiModel?: RuntimeOpenAiModel;
  openRouterModel?: string;
  supportsTools?: boolean;
}

export const CHATBOT_MODEL_OPTIONS: ChatbotModelOption[] = [
  {
    id: 'openrouter/free',
    label: 'OpenRouter Free',
    provider: 'OpenRouter',
    badge: 'Free',
    description:
      'Automatically routes to an available free conversational and tool-calling model on OpenRouter (openrouter/free).',
    runtimeModel: 'gemini-4-hydrogen',
    openRouterModel: 'openrouter/free',
    supportsTools: true,
  },
  {
    id: 'scaledown/toolcall',
    label: 'ScaleDown: Toolcall',
    provider: 'OpenRouter',
    badge: 'Free • Tools',
    description:
      'Fast free tool-calling router (scaledown/toolcall) paired with OpenRouter Free for conversational replies.',
    runtimeModel: 'gemini-4-hydrogen',
    openRouterModel: 'scaledown/toolcall',
    supportsTools: true,
  },
  {
    id: 'stealth/tinsel-alpha',
    label: 'Tinsel Alpha',
    provider: 'OpenRouter',
    badge: 'Free',
    description:
      'Conversational model served via OpenRouter (stealth/tinsel-alpha) with automatic free fallback.',
    runtimeModel: 'gemini-4-hydrogen',
    openRouterModel: 'stealth/tinsel-alpha',
  },
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Flash',
    provider: 'Google',
    badge: 'Recommended',
    description:
      'Fast, balanced accuracy for everyday customer support and knowledge Q&A.',
    runtimeModel: 'gemini-4-hydrogen',
    openRouterModel: 'google/gemini-2.5-flash',
    supportsTools: true,
  },
  {
    id: 'gemini-3.1-flash-lite',
    label: 'Gemini 3.1 Flash Lite',
    provider: 'Google',
    badge: 'Fastest',
    description:
      'Ultra-low latency responses for quick replies and high-volume chat.',
    runtimeModel: 'gemini-3.1-flash-lite',
    openRouterModel: 'google/gemini-2.5-flash-lite',
    supportsTools: true,
  },
  {
    id: 'gpt-4',
    label: 'GPT-4.1',
    provider: 'OpenAI',
    description:
      'High-precision reasoning for detailed product, policy, and technical questions.',
    runtimeModel: 'gemini-4-hydrogen',
    openAiModel: 'gpt-4.1',
    openRouterModel: 'openai/gpt-4.1',
    supportsTools: true,
  },
  {
    id: 'gpt-3.5-turbo',
    label: 'GPT-4.1 Mini',
    provider: 'OpenAI',
    description:
      'Lightweight, concise responses optimized for fast customer answers.',
    runtimeModel: 'gemini-3.1-flash-lite',
    openAiModel: 'gpt-4.1-mini',
    openRouterModel: 'openai/gpt-4.1-mini',
    supportsTools: true,
  },
  {
    id: 'gpt-4o',
    label: 'GPT-4o',
    provider: 'OpenAI',
    description:
      'Balanced conversational fluency and well-structured responses.',
    runtimeModel: 'gemini-4-hydrogen',
    openAiModel: 'gpt-4o',
    openRouterModel: 'openai/gpt-4o',
    supportsTools: true,
  },
  {
    id: 'claude-3-7-sonnet',
    label: 'Claude 3.7 Sonnet',
    provider: 'Anthropic',
    description:
      'Natural, nuanced tone for consultative and brand-sensitive replies.',
    runtimeModel: 'gemini-4-hydrogen',
    openRouterModel: 'anthropic/claude-3.7-sonnet',
    supportsTools: true,
  },
];

export function getModelOption(modelId?: string | null): ChatbotModelOption {
  const normalized = typeof modelId === 'string' ? modelId.trim() : '';
  return (
    CHATBOT_MODEL_OPTIONS.find((m) => m.id === normalized) ||
    CHATBOT_MODEL_OPTIONS[0]
  );
}

export function getModelDisplayLabel(modelId?: string | null): string {
  if (!modelId || !modelId.trim()) return CHATBOT_MODEL_OPTIONS[0].label;
  const match = CHATBOT_MODEL_OPTIONS.find((m) => m.id === modelId.trim());
  return match ? match.label : modelId.trim();
}

export function resolveRuntimeGeminiModel(
  modelId?: string | null
): RuntimeGeminiModel {
  const normalized = typeof modelId === 'string' ? modelId.trim() : '';
  const match = CHATBOT_MODEL_OPTIONS.find((m) => m.id === normalized);
  return match ? match.runtimeModel : 'gemini-4-hydrogen';
}

export function resolveOpenAiModel(
  modelId?: string | null
): RuntimeOpenAiModel | null {
  const normalized = typeof modelId === 'string' ? modelId.trim() : '';
  const match = CHATBOT_MODEL_OPTIONS.find((m) => m.id === normalized);
  return match?.openAiModel ?? null;
}

export function resolveOpenRouterModel(
  modelId?: string | null
): string | null {
  const normalized = typeof modelId === 'string' ? modelId.trim() : '';
  if (!normalized) return 'openrouter/free';
  const match = CHATBOT_MODEL_OPTIONS.find((m) => m.id === normalized);
  return match?.openRouterModel ?? normalized;
}

export function supportsOpenRouterTools(modelId?: string | null): boolean {
  const normalized = typeof modelId === 'string' ? modelId.trim() : '';
  if (!normalized) return true;
  const match = CHATBOT_MODEL_OPTIONS.find(
    (m) => m.id === normalized || m.openRouterModel === normalized
  );
  return match ? Boolean(match.supportsTools) : false;
}
