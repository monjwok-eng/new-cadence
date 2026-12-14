export const DEFAULT_CHATBOT_MODEL_ID = 'meta/muse-ember-1.1:free' as const;

export interface ChatbotModelOption {
  id: string;
  label: string;
  provider: string;
  badge?: string;
  description: string;
  openRouterModel: string;
  supportsTools: boolean;
}

export const CHATBOT_MODEL_OPTIONS: ChatbotModelOption[] = [
  {
    id: 'meta/muse-ember-1.1:free',
    label: 'Meta: Muse Ember 1.1',
    provider: 'OpenRouter',
    badge: 'Free',
    description:
      'Conversational and tool-calling model served via OpenRouter (meta/muse-ember-1.1:free).',
    openRouterModel: 'meta/muse-ember-1.1:free',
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

export function getModelDisplayLabel(_modelId?: string | null): string {
  return CHATBOT_MODEL_OPTIONS[0].label;
}

export function resolveOpenRouterModel(_modelId?: string | null): string {
  return DEFAULT_CHATBOT_MODEL_ID;
}

export function supportsOpenRouterTools(_modelId?: string | null): boolean {
  return true;
}
