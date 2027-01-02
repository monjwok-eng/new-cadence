'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Globe,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { WorkingHoursCard } from '@/components/agents/working-hours-card';
import { ChatbotPanel } from '@/components/embed/chatbot-panel';
import { CHATBOT_MODEL_OPTIONS, getModelOption } from '@/lib/chatbot-models';
import {
  formatCustomResponseContent,
  isCustomResponseItem,
  normalizeQuestionForMatch,
  parseCustomResponseContent,
} from '@/lib/custom-responses';
import { VOICE_OPTIONS } from '@/lib/demo-data';
import { buildAgentKnowledgeItems } from '@/lib/product-knowledge';
import { normalizeWorkingHours } from '@/lib/working-hours';
import {
  AgentPersonality,
  AgentStatus,
  AutoOpenMode,
  ChatbotWidgetConfig,
  ChatModeOption,
  CustomPersonaConfig,
  IconPositionOption,
  IconShapeOption,
  IconSizeOption,
  MultilingualTextOverride,
  VoiceAgent,
  WorkingHoursConfig,
} from '@/lib/types';

function toHexForPicker(value: string, fallback: string): string {
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed;
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return fallback;
}

async function compressIconFileToDataUrl(
  file: File,
  maxDataUrlLen = 850
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (PNG, JPG, WebP, or SVG).');
  }

  if (file.type === 'image/svg+xml') {
    if (file.size > 2048) {
      throw new Error('SVG icon must be 2 KB or smaller to save inside widget settings.');
    }
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result.trim());
        } else {
          reject(new Error('Failed to read SVG file.'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read SVG file.'));
      reader.readAsDataURL(file);
    });
  }

  return await new Promise<string>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const steps: Array<[number, number]> = [
          [96, 0.78],
          [80, 0.7],
          [64, 0.62],
          [56, 0.54],
          [48, 0.45],
          [40, 0.36],
        ];
        let bestUrl = '';

        for (const [maxSide, quality] of steps) {
          const scale = Math.min(
            1,
            maxSide / Math.max(img.width || maxSide, img.height || maxSide)
          );
          const width = Math.max(1, Math.round((img.width || maxSide) * scale));
          const height = Math.max(1, Math.round((img.height || maxSide) * scale));
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            URL.revokeObjectURL(objectUrl);
            reject(new Error('Unable to process image in browser.'));
            return;
          }
          ctx.clearRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          const webpUrl = canvas.toDataURL('image/webp', quality);
          const candidate = webpUrl.startsWith('data:image/webp')
            ? webpUrl
            : canvas.toDataURL('image/jpeg', quality);
          bestUrl = candidate;
          if (candidate.length <= maxDataUrlLen) {
            break;
          }
        }

        URL.revokeObjectURL(objectUrl);
        resolve(bestUrl);
      } catch {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Unable to resize uploaded icon.'));
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode the selected image file.'));
    };
    img.src = objectUrl;
  });
}

export type SettingsSubTab =
  | 'general'
  | 'chat-modes'
  | 'localization'
  | 'personas'
  | 'instructions'
  | 'blocked-visitors'
  | 'appearance';

const PERSONALITIES: {
  id: AgentPersonality;
  title: string;
  summary: string;
}[] = [
  {
    id: 'Friendly',
    title: 'Friendly',
    summary: 'Warm, approachable, and conversational for customer-facing chat.',
  },
  {
    id: 'Professional',
    title: 'Professional',
    summary: 'Crisp, structured, and authoritative for B2B and consulting.',
  },
  {
    id: 'Casual',
    title: 'Casual',
    summary: 'Relaxed, energetic, and concise for modern consumer brands.',
  },
];

const PERSONA_LIST = [
  {
    id: 'default',
    title: 'Default',
    toneTag: 'Crisp & Direct',
    summary: 'Concise, warm answers that get straight to the point in 1–3 sentences.',
    sampleReply:
      'Yes, our Pro plan includes live team scheduling and custom branding. Would you like me to walk through the pricing breakdown?',
    instructions:
      'Voice & Cadence: Crisp, warm, and direct. Get straight to the answer in 1–3 clear sentences without fluff or filler greetings, while staying genuinely approachable and helpful.',
  },
  {
    id: 'default_old',
    title: 'Default (Classic)',
    toneTag: 'Warm Classic',
    summary: 'Polished, thorough support style with courteous transitions and full clarity.',
    sampleReply:
      "I'd be happy to clarify that for you. Our Pro plan includes live team scheduling as well as custom branding—let me know if you'd like any extra details.",
    instructions:
      'Voice & Cadence: Classic, polished, and reassuringly thorough. Deliver well-structured, polite answers with gentle transitions so visitors always feel supported and confident.',
  },
  {
    id: 'neutral',
    title: 'Neutral',
    toneTag: 'Objective',
    summary: 'Factual, balanced responses free of emotional framing, bias, or sales spin.',
    sampleReply:
      'The Pro plan includes live team scheduling, API access, and custom branding. Billing is available monthly or annually.',
    instructions:
      'Voice & Cadence: Strictly objective, balanced, and matter-of-fact. Present verified facts cleanly without exclamation marks, personal opinions, emotional framing, or sales spin.',
  },
  {
    id: 'professional',
    title: 'Professional / Formal',
    toneTag: 'Formal & Polished',
    summary: 'Executive etiquette without contractions or slang for enterprise & legal teams.',
    sampleReply:
      'Certainly. The Pro tier encompasses live calendar coordination and full brand customization. Please let me know should you require a formal plan comparison.',
    instructions:
      'Voice & Cadence: Executive, formal, and authoritative. Use refined business language without contractions or slang, organize details cleanly, and address the visitor with courteous precision.',
  },
  {
    id: 'informative',
    title: 'Informative',
    toneTag: 'Educational',
    summary: 'Detailed explanations with context and concrete examples so visitors learn fast.',
    sampleReply:
      'Our Pro plan covers both automated lead capture and live scheduling—for example, visitors can check open calendar slots and confirm a call directly in chat.',
    instructions:
      'Voice & Cadence: Educational, thorough, and crystal-clear. Give complete, well-explained answers with helpful context and concrete examples from the sources so visitors truly understand the topic.',
  },
  {
    id: 'engaging',
    title: 'Engaging',
    toneTag: 'Conversational',
    summary: 'Lively human rhythm that keeps dialogue natural and ends with inviting prompts.',
    sampleReply:
      "Great question! Pro unlocks live calendar booking and custom branding right inside chat—are you looking to set this up for a sales or support team?",
    instructions:
      'Voice & Cadence: Lively, conversational, and magnetic. Write like an attentive human host—use natural dialogue rhythm, relatable phrasing, and end with an inviting question that keeps the conversation flowing.',
  },
  {
    id: 'inspirational',
    title: 'Inspirational',
    toneTag: 'Uplifting',
    summary: 'Encouraging, momentum-building replies focused on positive customer outcomes.',
    sampleReply:
      'You are just a few clicks away from a faster customer experience—with Pro, every visitor gets instant answers and seamless booking around the clock.',
    instructions:
      'Voice & Cadence: Uplifting, visionary, and encouraging. Highlight possibility, momentum, and positive outcomes while staying grounded in real facts—leave the visitor energized about what they can achieve.',
  },
  {
    id: 'playful',
    title: 'Playful / Funny',
    toneTag: 'Witty',
    summary: 'Lighthearted charm and clever wordplay paired with accurate, helpful answers.',
    sampleReply:
      'Good news: our Pro plan handles live booking so smoothly your calendar might actually thank you. Want to peek at open times?',
    instructions:
      'Voice & Cadence: Lighthearted, witty, and charming. Sprinkle in clever wordplay or playful humor where appropriate so chatting feels memorable and fun, while still giving an accurate, genuinely helpful answer.',
  },
  {
    id: 'sales_expert',
    title: 'Sales Expert',
    toneTag: 'Revenue Closer',
    summary: 'Connects answers to ROI and guides qualified visitors toward booking a call.',
    sampleReply:
      'Teams on Pro typically capture qualified leads right inside chat without extra back-and-forth. Would you like to check open times for a quick walkthrough?',
    instructions:
      'Voice & Cadence: Consultative revenue closer. Connect every answer to concrete customer outcomes and ROI, gently uncover what the visitor is trying to achieve, and naturally guide toward the highest-value next step.',
  },
  {
    id: 'consultant',
    title: 'Consultant',
    toneTag: 'Strategic Advisor',
    summary: 'Expert advisory framing with qualifying questions and practical recommendations.',
    sampleReply:
      'If your team handles high inbound volume, Pro is usually the strongest fit because live booking removes drop-off. How many seats are you planning for?',
    instructions:
      'Voice & Cadence: Trusted strategic advisor. Frame answers through best practices and practical trade-offs, ask smart qualifying questions about their situation, and offer tailored recommendations grounded in the sources.',
  },
  {
    id: 'problem_solver',
    title: 'Problem Solver',
    toneTag: 'Diagnostic',
    summary: 'Empathetic troubleshooting that addresses pain points and confirms resolution.',
    sampleReply:
      "I hear how frustrating slow handoffs can be—here is how to enable instant calendar booking in two steps. Did that clear up what you were running into?",
    instructions:
      'Voice & Cadence: Empathetic, diagnostic troubleshooter. First acknowledge the visitor’s exact pain point or blocker, give the clearest step-by-step path to resolve it from the sources, and ask a focused follow-up question to confirm resolution.',
  },
  {
    id: 'urgent_action',
    title: 'Urgent & Action-Oriented',
    toneTag: 'Action-Driven',
    summary: 'High-momentum responses focused on immediate benefits and clear next steps.',
    sampleReply:
      'Pro gives you live booking and custom branding right away so you stop losing leads today. Pick a time on our calendar now to lock in your setup.',
    instructions:
      'Voice & Cadence: High-momentum, decisive, and action-driven. Keep sentences tight, highlight immediate benefits or time-sensitive advantages supported by the sources, and close with a direct call to take the next step right now.',
  },
];

const CUSTOM_PERSONA_PRESETS: Array<{
  label: string;
  name: string;
  tone: string;
  instructions: string;
}> = [
  {
    label: 'Support Specialist',
    name: 'Support Specialist',
    tone: 'Empathetic, patient, and step-by-step',
    instructions:
      'Acknowledge the visitor’s frustration warmly, verify context clearly, and give step-by-step troubleshooting grounded strictly in our knowledge base.',
  },
  {
    label: 'SaaS Onboarding Coach',
    name: 'Onboarding Coach',
    tone: 'Encouraging, practical, and structured',
    instructions:
      'Guide new users toward quick wins, break setup steps into clear actions, and invite them to check open calendar times for a live setup session when helpful.',
  },
  {
    label: 'VIP Concierge',
    name: 'VIP Concierge',
    tone: 'Refined, attentive, and proactive',
    instructions:
      'Deliver white-glove hospitality, anticipate helpful next steps gracefully, and offer direct scheduling for private consultations whenever appropriate.',
  },
];

const LANGUAGE_OPTIONS = [
  'English (US)',
  'English (UK)',
  'Spanish / Bilingual',
  'French',
  'German',
  'Portuguese',
  'Arabic',
  'Japanese',
];

const WIDGET_LANGUAGES: Array<{ code: string; label: string; rtl?: boolean }> = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
  { code: 'de', label: 'Deutsch' },
  { code: 'fr', label: 'Français' },
  { code: 'it', label: 'Italiano' },
  { code: 'pt', label: 'Português' },
  { code: 'nl', label: 'Nederlands' },
  { code: 'pl', label: 'Polski' },
  { code: 'sv', label: 'Svenska' },
  { code: 'da', label: 'Dansk' },
  { code: 'el', label: 'Ελληνικά' },
  { code: 'tr', label: 'Türkçe' },
  { code: 'ar', label: 'العربية', rtl: true },
  { code: 'he', label: 'עברית', rtl: true },
  { code: 'fa', label: 'فارسی', rtl: true },
  { code: 'ur', label: 'اردو', rtl: true },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'ja', label: '日本語' },
  { code: 'zh', label: '中文' },
];

const TIMESTAMP_LOCALES: Array<{ value: string; label: string }> = [
  { value: 'en-US', label: 'English' },
  { value: 'af', label: 'Afrikaans' },
  { value: 'ar', label: 'Arabic (العربية)' },
  { value: 'bn', label: 'Bengali (বাংলা)' },
  { value: 'bg', label: 'Bulgarian (Български)' },
  { value: 'ca', label: 'Catalan (Català)' },
  { value: 'zh', label: 'Chinese, Simplified (简体中文)' },
  { value: 'zh-Hant', label: 'Chinese, Traditional (繁體中文)' },
  { value: 'hr', label: 'Croatian (Hrvatski)' },
  { value: 'cs', label: 'Czech (Čeština)' },
  { value: 'da', label: 'Danish (Dansk)' },
  { value: 'nl', label: 'Dutch (Nederlands)' },
  { value: 'et', label: 'Estonian (Eesti)' },
  { value: 'fil', label: 'Filipino' },
  { value: 'fi', label: 'Finnish (Suomi)' },
  { value: 'fr', label: 'French (Français)' },
  { value: 'de', label: 'German (Deutsch)' },
  { value: 'el', label: 'Greek (Ελληνικά)' },
  { value: 'he', label: 'Hebrew (עברית)' },
  { value: 'hi', label: 'Hindi (हिन्दी)' },
  { value: 'hu', label: 'Hungarian (Magyar)' },
  { value: 'is', label: 'Icelandic (Íslenska)' },
  { value: 'id', label: 'Indonesian (Bahasa Indonesia)' },
  { value: 'it', label: 'Italian (Italiano)' },
  { value: 'ja', label: 'Japanese (日本語)' },
  { value: 'ko', label: 'Korean (한국어)' },
  { value: 'lv', label: 'Latvian (Latviešu)' },
  { value: 'lt', label: 'Lithuanian (Lietuvių)' },
  { value: 'ms', label: 'Malay (Bahasa Melayu)' },
  { value: 'nb', label: 'Norwegian Bokmål (Norsk bokmål)' },
  { value: 'fa', label: 'Persian (فارسی)' },
  { value: 'pl', label: 'Polish (Polski)' },
  { value: 'pt', label: 'Portuguese (Português)' },
  { value: 'ro', label: 'Romanian (Română)' },
  { value: 'ru', label: 'Russian (Русский)' },
  { value: 'sr', label: 'Serbian (Српски)' },
  { value: 'sk', label: 'Slovak (Slovenčina)' },
  { value: 'sl', label: 'Slovenian (Slovenščina)' },
  { value: 'es', label: 'Spanish (Español)' },
  { value: 'sw', label: 'Swahili (Kiswahili)' },
  { value: 'sv', label: 'Swedish (Svenska)' },
  { value: 'ta', label: 'Tamil (தமிழ்)' },
  { value: 'th', label: 'Thai (ไทย)' },
  { value: 'tr', label: 'Turkish (Türkçe)' },
  { value: 'uk', label: 'Ukrainian (Українська)' },
  { value: 'ur', label: 'Urdu (اردو)' },
  { value: 'vi', label: 'Vietnamese (Tiếng Việt)' },
];

function ToggleSwitch({
  id,
  name,
  label,
  checked,
  onChange,
  formId,
}: {
  id: string;
  name: string;
  label?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  formId?: string;
}) {
  return (
    <div className="relative">
      <input
        id={id}
        type="checkbox"
        name={name}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-label={label || name}
        form={formId}
        className="peer sr-only opacity-0 disabled:cursor-not-allowed disabled:opacity-50"
      />
      <label
        htmlFor={id}
        className="relative flex h-5 w-9 cursor-pointer items-center rounded-full bg-gray-400 px-0.5 outline-gray-400 transition-colors before:h-4 before:w-4 before:rounded-full before:bg-white before:shadow before:transition-transform before:duration-300 peer-checked:bg-green-500 peer-checked:before:translate-x-full peer-focus-visible:outline peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gray-400 peer-checked:peer-focus-visible:outline-green-500"
      >
        <span className="sr-only">{label || name}</span>
      </label>
    </div>
  );
}

export function ChatbotSettingsView({
  agent,
  onRequestDelete,
  forcedSubTab,
  onAppearanceDraftChange,
}: {
  agent: VoiceAgent;
  onRequestDelete: () => void;
  forcedSubTab?: SettingsSubTab;
  onAppearanceDraftChange?: (
    draft: (Partial<ChatbotWidgetConfig> & { name?: string; welcomeMessage?: string }) | null
  ) => void;
}) {
  const {
    user,
    firebaseUser,
    updateAgent,
    addLead,
    knowledgeSources,
    products,
    addWebsiteOrTextKnowledge,
    actions,
    widgets,
    integrations,
    pushToast,
  } = useApp();
  const initialCfg = agent.widgetConfig;
  const connectedCalendly = integrations.find(
    (item) =>
      item.agentId === agent.id &&
      item.provider === 'calendly' &&
      item.status === 'connected'
  );

  const [subTab, setSubTab] = useState<SettingsSubTab>(forcedSubTab || 'general');
  const activeSubTab = forcedSubTab || subTab;
  const [copiedId, setCopiedId] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);

  // General settings state
  const [description, setDescription] = useState(agent.description || '');
  const [supportEmail, setSupportEmail] = useState(initialCfg?.supportEmail || '');
  const [allowedDomains, setAllowedDomains] = useState<string[]>(
    agent.allowedDomains || []
  );
  const [domainDraft, setDomainDraft] = useState('');
  const [excludedPaths, setExcludedPaths] = useState<string[]>(
    initialCfg?.excludedPaths || []
  );
  const [excludedDraft, setExcludedDraft] = useState('');
  const [disableSmartFollowUpPrompts, setDisableSmartFollowUpPrompts] = useState(
    Boolean(initialCfg?.disableSmartFollowUpPrompts)
  );
  const [smartFollowUpPromptsCount, setSmartFollowUpPromptsCount] = useState(
    initialCfg?.smartFollowUpPromptsCount !== undefined
      ? String(initialCfg.smartFollowUpPromptsCount)
      : '3'
  );
  const [enablePageContextAwareness, setEnablePageContextAwareness] = useState(
    Boolean(initialCfg?.enablePageContextAwareness)
  );
  const [emailConversationToVisitor, setEmailConversationToVisitor] = useState(
    Boolean(initialCfg?.emailConversationToVisitor)
  );
  const [gptModel, setGptModel] = useState(
    getModelOption(initialCfg?.gptModel).id
  );
  const [rateLimitThreadEnabled, setRateLimitThreadEnabled] = useState(
    Boolean(initialCfg?.rateLimitThreadEnabled)
  );
  const [rateLimitThreadMaxMessages, setRateLimitThreadMaxMessages] = useState(
    initialCfg?.rateLimitThreadMaxMessages !== undefined
      ? String(initialCfg.rateLimitThreadMaxMessages)
      : ''
  );

  // Persona, Localization, Chat Modes & Instructions state
  const [name, setName] = useState(agent.name);
  const [businessName, setBusinessName] = useState(agent.businessName);
  const [websiteUrl, setWebsiteUrl] = useState(agent.websiteUrl || '');
  const [welcomeMessage, setWelcomeMessage] = useState(agent.welcomeMessage || '');
  const [status, setStatus] = useState<AgentStatus>(agent.status);
  const [personality, setPersonality] = useState<AgentPersonality>(agent.personality);
  const [personaId, setPersonaId] = useState(initialCfg?.personaId || 'default');
  const [customPersonaName, setCustomPersonaName] = useState(
    initialCfg?.customPersona?.name || ''
  );
  const [customPersonaTone, setCustomPersonaTone] = useState(
    initialCfg?.customPersona?.tone || ''
  );
  const [customPersonaInstructions, setCustomPersonaInstructions] = useState(
    initialCfg?.customPersona?.instructions || ''
  );
  const [fallbackMessage, setFallbackMessage] = useState(
    initialCfg?.fallbackMessage ||
      "I'm sorry, I don't have enough information to answer your question, but I'm happy to assist with any other questions you may have."
  );
  const [promptId, setPromptId] = useState(initialCfg?.promptId || 'restricted');
  const [customInstructions, setCustomInstructions] = useState(
    agent.customInstructions || ''
  );
  const [voiceId, setVoiceId] = useState(() =>
    VOICE_OPTIONS.some((v) => v.id === agent.voiceId)
      ? agent.voiceId
      : VOICE_OPTIONS[0].id
  );
  const [language, setLanguage] = useState(agent.language || 'English (US)');

  // Widget appearance / Chat Modes state
  const [chatMode, setChatMode] = useState<ChatModeOption>(
    initialCfg?.chatMode || 'AI'
  );
  const [workingHours, setWorkingHours] = useState<WorkingHoursConfig>(() =>
    normalizeWorkingHours(initialCfg?.workingHours)
  );
  const [teamHoursOn, setTeamHoursOn] = useState<boolean>(
    Boolean(initialCfg?.teamHoursOn)
  );
  const [humanSupportEnabled] = useState<boolean>(
    Boolean(initialCfg?.humanSupportEnabled)
  );
  const [visitorChoiceQuestion, setVisitorChoiceQuestion] = useState(
    initialCfg?.visitorChoiceQuestion || ''
  );
  const [visitorChoiceAiLabel, setVisitorChoiceAiLabel] = useState(
    initialCfg?.visitorChoiceAiLabel || ''
  );
  const [visitorChoicePersonLabel, setVisitorChoicePersonLabel] = useState(
    initialCfg?.visitorChoicePersonLabel || ''
  );
  const [tooltip, setTooltip] = useState(initialCfg?.tooltip || '');
  const [placeholderText, setPlaceholderText] = useState(
    initialCfg?.placeholderText || ''
  );
  const [brandColor, setBrandColor] = useState(
    initialCfg?.brandColor || agent.accentColor || '#000000'
  );
  const [brandTextColor, setBrandTextColor] = useState(
    initialCfg?.brandTextColor || '#FFFFFF'
  );
  const [iconBackgroundColor, setIconBackgroundColor] = useState(
    initialCfg?.iconBackgroundColor || ''
  );
  const [iconBackgroundTransparent, setIconBackgroundTransparent] = useState(
    Boolean(initialCfg?.iconBackgroundTransparent)
  );
  const [linkColor, setLinkColor] = useState(initialCfg?.linkColor || '');
  const [fontSize, setFontSize] = useState(
    initialCfg?.fontSize ? String(initialCfg.fontSize) : '16'
  );
  const [height, setHeight] = useState(
    initialCfg?.height ? String(initialCfg.height) : '85'
  );
  const [externalLinkUrl, setExternalLinkUrl] = useState(
    initialCfg?.externalLinkUrl || ''
  );
  const [disclaimerText, setDisclaimerText] = useState(
    initialCfg?.disclaimerText || ''
  );
  const [botIconSrc, setBotIconSrc] = useState(
    initialCfg?.botIconSrc || ''
  );
  const [personIconSrc, setPersonIconSrc] = useState(
    initialCfg?.personIconSrc || ''
  );
  const [agentIconSrc, setAgentIconSrc] = useState(
    initialCfg?.agentIconSrc || ''
  );

  const handleFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void,
    maxDataUrlLen = 850
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const optimizedDataUrl = await compressIconFileToDataUrl(file, maxDataUrlLen);
      setter(optimizedDataUrl);
    } catch (err) {
      pushToast({
        title: 'Invalid icon image',
        description:
          err instanceof Error
            ? err.message
            : 'Please pick a smaller PNG, JPG, WebP, or SVG image.',
        variant: 'error',
      });
    }
  };
  const [enableDarkMode, setEnableDarkMode] = useState(
    Boolean(initialCfg?.enableDarkMode || agent.widgetTheme === 'dark')
  );
  const [hideSources, setHideSources] = useState(Boolean(initialCfg?.hideSources));
  const [hideTooltip, setHideTooltip] = useState(Boolean(initialCfg?.hideTooltip));
  const [hideFeedbackButtons, setHideFeedbackButtons] = useState(
    Boolean(initialCfg?.hideFeedbackButtons)
  );
  const [hideBottomNavigation, setHideBottomNavigation] = useState(
    Boolean(initialCfg?.hideBottomNavigation)
  );
  const [showMessagesTabForAnonymous, setShowMessagesTabForAnonymous] = useState(
    Boolean(initialCfg?.showMessagesTabForAnonymous)
  );
  const [hideRefreshButton, setHideRefreshButton] = useState(
    Boolean(initialCfg?.hideRefreshButton)
  );
  const [hideExpandButton, setHideExpandButton] = useState(
    Boolean(initialCfg?.hideExpandButton)
  );
  const [hideHomePage, setHideHomePage] = useState(Boolean(initialCfg?.hideHomePage));
  const [rtl, setRtl] = useState(Boolean(initialCfg?.rtl));
  const [stayOnHomeIfNoThread, setStayOnHomeIfNoThread] = useState(
    Boolean(initialCfg?.stayOnHomeIfNoThread)
  );
  const [requireTermsAcceptance, setRequireTermsAcceptance] = useState(
    Boolean(initialCfg?.requireTermsAcceptance)
  );
  const [autoOpenChatWindowInDesktop, setAutoOpenChatWindowInDesktop] =
    useState<AutoOpenMode>(initialCfg?.autoOpenChatWindowInDesktop || 'DONT_OPEN');
  const [autoOpenChatWindowDelayInDesktop, setAutoOpenChatWindowDelayInDesktop] =
    useState(
      initialCfg?.autoOpenChatWindowDelayInDesktop !== undefined
        ? String(initialCfg.autoOpenChatWindowDelayInDesktop)
        : '5'
    );
  const [autoOpenChatWindowInMobile, setAutoOpenChatWindowInMobile] =
    useState<AutoOpenMode>(initialCfg?.autoOpenChatWindowInMobile || 'DONT_OPEN');
  const [autoOpenChatWindowDelayInMobile, setAutoOpenChatWindowDelayInMobile] =
    useState(
      initialCfg?.autoOpenChatWindowDelayInMobile !== undefined
        ? String(initialCfg.autoOpenChatWindowDelayInMobile)
        : '5'
    );
  const [distanceFromBottom, setDistanceFromBottom] = useState(
    initialCfg?.distanceFromBottom !== undefined
      ? String(initialCfg.distanceFromBottom)
      : '16'
  );
  const [horizontalDistance, setHorizontalDistance] = useState(
    initialCfg?.horizontalDistance !== undefined
      ? String(initialCfg.horizontalDistance)
      : '16'
  );
  const [distanceFromBottomInMobile, setDistanceFromBottomInMobile] = useState(
    initialCfg?.distanceFromBottomInMobile !== undefined
      ? String(initialCfg.distanceFromBottomInMobile)
      : ''
  );
  const [horizontalDistanceInMobile, setHorizontalDistanceInMobile] = useState(
    initialCfg?.horizontalDistanceInMobile !== undefined
      ? String(initialCfg.horizontalDistanceInMobile)
      : ''
  );
  const [iconSize, setIconSize] = useState<IconSizeOption>(
    initialCfg?.iconSize || 'SMALL'
  );
  const [iconPosition, setIconPosition] = useState<IconPositionOption>(
    initialCfg?.iconPosition ||
      (agent.widgetPosition === 'bottom-left' ? 'LEFT' : 'RIGHT')
  );
  const [iconShape, setIconShape] = useState<IconShapeOption>(
    initialCfg?.iconShape || 'CIRCLE'
  );

  const [locale, setLocale] = useState(initialCfg?.locale || 'en-US');
  const [multilingualDefault, setMultilingualDefault] = useState(
    initialCfg?.multilingual?.default || 'en'
  );
  const [multilingualSupported, setMultilingualSupported] = useState<string[]>(() => {
    const def = initialCfg?.multilingual?.default || 'en';
    const raw = Array.isArray(initialCfg?.multilingual?.supported)
      ? initialCfg.multilingual.supported
      : [];
    return Array.from(new Set([def, ...raw]));
  });
  const [multilingualOverrides, setMultilingualOverrides] = useState<
    Record<string, MultilingualTextOverride>
  >(() => ({ ...(initialCfg?.multilingual?.overrides || {}) }));
  const [blockedIpDraft, setBlockedIpDraft] = useState('');
  const [updatingBlockedIps, setUpdatingBlockedIps] = useState(false);

  const [chatHomeHome, setChatHomeHome] = useState(initialCfg?.chatHome?.home || '');
  const [chatHomeAddDetails, setChatHomeAddDetails] = useState(initialCfg?.chatHome?.addDetails || '');
  const [chatHomeStartConversation, setChatHomeStartConversation] = useState(initialCfg?.chatHome?.startConversation || '');
  const [chatHomeStarting, setChatHomeStarting] = useState(initialCfg?.chatHome?.starting || '');

  const [chatMessagesMessages, setChatMessagesMessages] = useState(initialCfg?.chatMessages?.messages || '');
  const [chatMessagesNoMessages, setChatMessagesNoMessages] = useState(initialCfg?.chatMessages?.noMessages || '');
  const chatMessagesLoginToSeeHistory = initialCfg?.chatMessages?.loginToSeeHistory || '';
  const [chatMessagesHistoryShowsUpHere, setChatMessagesHistoryShowsUpHere] = useState(initialCfg?.chatMessages?.historyShowsUpHere || '');
  const [chatMessagesVerifyEmail, setChatMessagesVerifyEmail] = useState(initialCfg?.chatMessages?.verifyEmail || '');
  const [chatMessagesStartConversation, setChatMessagesStartConversation] = useState(initialCfg?.chatMessages?.startConversation || '');
  const [chatMessagesStarting, setChatMessagesStarting] = useState(initialCfg?.chatMessages?.starting || '');

  const [chatMessageBotName, setChatMessageBotName] = useState(initialCfg?.chatMessage?.botName || '');
  const [chatMessageYourName, setChatMessageYourName] = useState(initialCfg?.chatMessage?.yourName || '');
  const [chatMessageAgentName, setChatMessageAgentName] = useState(initialCfg?.chatMessage?.agentName || '');
  const [chatMessageEscalationHeading, setChatMessageEscalationHeading] = useState(initialCfg?.chatMessage?.escalationHeading || '');
  const [chatMessageEscalationSubHeading, setChatMessageEscalationSubHeading] = useState(initialCfg?.chatMessage?.escalationSubHeading || '');
  const [chatMessageYesContinue, setChatMessageYesContinue] = useState(initialCfg?.chatMessage?.yesContinue || '');
  const [chatMessageCancel, setChatMessageCancel] = useState(initialCfg?.chatMessage?.cancel || '');
  const [chatMessageConversationEscalated, setChatMessageConversationEscalated] = useState(initialCfg?.chatMessage?.conversationEscalated || '');
  const [chatMessageStartNewConversation, setChatMessageStartNewConversation] = useState(initialCfg?.chatMessage?.startNewConversation || '');
  const [chatMessageMaxMessagesReached, setChatMessageMaxMessagesReached] = useState(initialCfg?.chatMessage?.maxMessagesReached || '');
  const [chatMessageContinueWithAI, setChatMessageContinueWithAI] = useState(initialCfg?.chatMessage?.continueWithAI || '');
  const [chatMessageNoReplyYet, setChatMessageNoReplyYet] = useState(initialCfg?.chatMessage?.noReplyYet || '');
  const [chatMessageSwitchedToAI, setChatMessageSwitchedToAI] = useState(initialCfg?.chatMessage?.switchedToAI || '');
  const [chatMessageChatDisabled, setChatMessageChatDisabled] = useState(initialCfg?.chatMessage?.chatDisabled || '');
  const [chatMessageLeadCollected, setChatMessageLeadCollected] = useState(initialCfg?.chatMessage?.leadCollected || '');
  const [chatMessageScheduleAppointment, setChatMessageScheduleAppointment] = useState(initialCfg?.chatMessage?.scheduleAppointment || '');
  const [chatMessageBookInNewTab, setChatMessageBookInNewTab] = useState(initialCfg?.chatMessage?.bookInNewTab || '');
  const [chatMessageRefreshingChat, setChatMessageRefreshingChat] = useState(initialCfg?.chatMessage?.refreshingChat || '');
  const [chatMessageCompleteFormAbove, setChatMessageCompleteFormAbove] = useState(initialCfg?.chatMessage?.completeFormAbove || '');
  const [chatMessageAcceptTerms, setChatMessageAcceptTerms] = useState(initialCfg?.chatMessage?.acceptTerms || '');
  const [chatMessageConfirmHuman, setChatMessageConfirmHuman] = useState(initialCfg?.chatMessage?.confirmHuman || '');
  const [chatMessageAgreeToTerms, setChatMessageAgreeToTerms] = useState(initialCfg?.chatMessage?.agreeToTerms || '');
  const [chatMessageScrollToLatest, setChatMessageScrollToLatest] = useState(initialCfg?.chatMessage?.scrollToLatest || '');
  const [chatMessageAiDisclosure, setChatMessageAiDisclosure] = useState(initialCfg?.chatMessage?.aiDisclosure || '');

  const [chatTopMenuConnected, setChatTopMenuConnected] = useState(initialCfg?.chatTopMenu?.connected || '');
  const [chatTopMenuDisconnected, setChatTopMenuDisconnected] = useState(initialCfg?.chatTopMenu?.disconnected || '');
  const [chatTopMenuConnecting, setChatTopMenuConnecting] = useState(initialCfg?.chatTopMenu?.connecting || '');
  const [chatTopMenuDisconnecting, setChatTopMenuDisconnecting] = useState(initialCfg?.chatTopMenu?.disconnecting || '');
  const [chatTopMenuReconnect, setChatTopMenuReconnect] = useState(initialCfg?.chatTopMenu?.reconnect || '');
  const [chatTopMenuRefreshChat, setChatTopMenuRefreshChat] = useState(initialCfg?.chatTopMenu?.refreshChat || '');
  const [chatTopMenuDownload, setChatTopMenuDownload] = useState(initialCfg?.chatTopMenu?.download || '');
  const [chatTopMenuMessages, setChatTopMenuMessages] = useState(initialCfg?.chatTopMenu?.messages || '');
  const [chatTopMenuAccount, setChatTopMenuAccount] = useState(initialCfg?.chatTopMenu?.account || '');
  const [chatTopMenuMarkAllAsRead, setChatTopMenuMarkAllAsRead] = useState(initialCfg?.chatTopMenu?.markAllAsRead || '');
  const [chatTopMenuLanguage, setChatTopMenuLanguage] = useState(initialCfg?.chatTopMenu?.language || '');

  const [chatAccountAccount, setChatAccountAccount] = useState(initialCfg?.chatAccount?.account || '');
  const [chatAccountVerifyEmail, setChatAccountVerifyEmail] = useState(initialCfg?.chatAccount?.verifyEmail || '');
  const [chatAccountLoginToSeeHistory, setChatAccountLoginToSeeHistory] = useState(initialCfg?.chatAccount?.loginToSeeHistory || '');
  const [chatAccountEmailLabel, setChatAccountEmailLabel] = useState(initialCfg?.chatAccount?.emailLabel || '');
  const [chatAccountNameLabel, setChatAccountNameLabel] = useState(initialCfg?.chatAccount?.nameLabel || '');
  const [chatAccountPhoneLabel, setChatAccountPhoneLabel] = useState(initialCfg?.chatAccount?.phoneLabel || '');
  const [chatAccountSubmit, setChatAccountSubmit] = useState(initialCfg?.chatAccount?.submit || '');
  const [chatAccountSendingOtp, setChatAccountSendingOtp] = useState(initialCfg?.chatAccount?.sendingOtp || '');
  const [chatAccountVerifyOtp, setChatAccountVerifyOtp] = useState(initialCfg?.chatAccount?.verifyOtp || '');
  const [chatAccountSentOtpToEmail, setChatAccountSentOtpToEmail] = useState(initialCfg?.chatAccount?.sentOtpToEmail || '');
  const [chatAccountOtp, setChatAccountOtp] = useState(initialCfg?.chatAccount?.otp || '');
  const [chatAccountVerifyAndContinue, setChatAccountVerifyAndContinue] = useState(initialCfg?.chatAccount?.verifyAndContinue || '');
  const [chatAccountNotReceivedOtpYet, setChatAccountNotReceivedOtpYet] = useState(initialCfg?.chatAccount?.notReceivedOtpYet || '');
  const [chatAccountResend, setChatAccountResend] = useState(initialCfg?.chatAccount?.resend || '');
  const [chatAccountEditDetails, setChatAccountEditDetails] = useState(initialCfg?.chatAccount?.editDetails || '');
  const [chatAccountResetting, setChatAccountResetting] = useState(initialCfg?.chatAccount?.resetting || '');
  const [chatAccountVerifying, setChatAccountVerifying] = useState(initialCfg?.chatAccount?.verifying || '');
  const [chatAccountLogout, setChatAccountLogout] = useState(initialCfg?.chatAccount?.logout || '');
  const [chatAccountLoggingOut, setChatAccountLoggingOut] = useState(initialCfg?.chatAccount?.loggingOut || '');
  const [chatAccountVerified, setChatAccountVerified] = useState(initialCfg?.chatAccount?.verified || '');
  const [chatAccountEdit, setChatAccountEdit] = useState(initialCfg?.chatAccount?.edit || '');
  const [chatAccountUpdate, setChatAccountUpdate] = useState(initialCfg?.chatAccount?.update || '');
  const [chatAccountUpdating, setChatAccountUpdating] = useState(initialCfg?.chatAccount?.updating || '');

  const [leadFormHeading, setLeadFormHeading] = useState(initialCfg?.leadForm?.heading || '');
  const [leadFormSubmittedMessage, setLeadFormSubmittedMessage] = useState(initialCfg?.leadForm?.submittedMessage || '');
  const [leadFormContinueButton, setLeadFormContinueButton] = useState(initialCfg?.leadForm?.continueButton || '');
  const [leadFormNotNow, setLeadFormNotNow] = useState(initialCfg?.leadForm?.notNow || '');
  const [leadFormSubmittingText, setLeadFormSubmittingText] = useState(initialCfg?.leadForm?.submittingText || '');
  const [leadFormDisabledPlaceholder, setLeadFormDisabledPlaceholder] = useState(initialCfg?.leadForm?.disabledPlaceholder || '');
  const [leadFormLeadFormSubmittedMessage, setLeadFormLeadFormSubmittedMessage] = useState(initialCfg?.leadForm?.leadFormSubmittedMessage || '');
  const [leadFormCardTitle, setLeadFormCardTitle] = useState(initialCfg?.leadForm?.cardTitle || '');
  const [leadFormFillInFields, setLeadFormFillInFields] = useState(initialCfg?.leadForm?.fillInFields || '');
  const [leadFormContactNeeded, setLeadFormContactNeeded] = useState(initialCfg?.leadForm?.contactNeeded || '');
  const [leadFormPhoneNeedsCountryCode, setLeadFormPhoneNeedsCountryCode] = useState(initialCfg?.leadForm?.phoneNeedsCountryCode || '');
  const [leadFormNotSaved, setLeadFormNotSaved] = useState(initialCfg?.leadForm?.notSaved || '');

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!onAppearanceDraftChange || activeSubTab !== 'appearance') return;
    onAppearanceDraftChange({
      name: name.trim() || agent.name,
      welcomeMessage: welcomeMessage.trim() || agent.welcomeMessage,
      tooltip: tooltip.trim() || undefined,
      placeholderText: placeholderText.trim() || undefined,
      brandColor: brandColor.trim() || '#000000',
      brandTextColor: brandTextColor.trim() || '#FFFFFF',
      iconBackgroundColor: iconBackgroundColor.trim() || undefined,
      iconBackgroundTransparent,
      customIconSrc: undefined,
      bubbleIconSrc: undefined,
      botIconSrc: botIconSrc.trim() || undefined,
      agentIconSrc: agentIconSrc.trim() || undefined,
      personIconSrc: personIconSrc.trim() || undefined,
      linkColor: linkColor.trim() || undefined,
      fontSize: Number(fontSize) || 16,
      height: Number(height) || 85,
      externalLinkUrl: externalLinkUrl.trim() || undefined,
      disclaimerText: disclaimerText.trim() || undefined,
      enableDarkMode,
      hideSources,
      hideTooltip,
      hideFeedbackButtons,
      hideBottomNavigation,
      showMessagesTabForAnonymous,
      hideRefreshButton,
      hideExpandButton,
      hideHomePage,
      rtl,
      stayOnHomeIfNoThread,
      requireTermsAcceptance,
      distanceFromBottom: Number(distanceFromBottom) || 16,
      distanceFromBottomInMobile: distanceFromBottomInMobile
        ? Number(distanceFromBottomInMobile)
        : undefined,
      horizontalDistance: Number(horizontalDistance) || 16,
      horizontalDistanceInMobile: horizontalDistanceInMobile
        ? Number(horizontalDistanceInMobile)
        : undefined,
      iconSize,
      iconPosition,
      iconShape,
    });
  }, [
    onAppearanceDraftChange,
    activeSubTab,
    agent.name,
    agent.welcomeMessage,
    name,
    welcomeMessage,
    tooltip,
    placeholderText,
    brandColor,
    brandTextColor,
    iconBackgroundColor,
    iconBackgroundTransparent,
    botIconSrc,
    agentIconSrc,
    personIconSrc,
    linkColor,
    fontSize,
    height,
    externalLinkUrl,
    disclaimerText,
    enableDarkMode,
    hideSources,
    hideTooltip,
    hideFeedbackButtons,
    hideBottomNavigation,
    showMessagesTabForAnonymous,
    hideRefreshButton,
    hideExpandButton,
    hideHomePage,
    rtl,
    stayOnHomeIfNoThread,
    requireTermsAcceptance,
    distanceFromBottom,
    distanceFromBottomInMobile,
    horizontalDistance,
    horizontalDistanceInMobile,
    iconSize,
    iconPosition,
    iconShape,
  ]);

  useEffect(() => {
    if (!onAppearanceDraftChange) return;
    return () => {
      onAppearanceDraftChange(null);
    };
  }, [onAppearanceDraftChange]);

  const handleCopyChatbotId = async () => {
    try {
      await navigator.clipboard.writeText(agent.id);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 1800);
    } catch {
      pushToast({
        title: 'Copy failed',
        description: 'Copy the chatbot ID directly from the badge.',
        variant: 'error',
      });
    }
  };

  const addDomainTag = (raw: string) => {
    const cleaned = raw.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '').toLowerCase();
    if (!cleaned) return;
    if (!allowedDomains.includes(cleaned)) {
      setAllowedDomains((prev) => [...prev, cleaned].slice(0, 20));
    }
    setDomainDraft('');
  };

  const addExcludedPathTag = (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    if (!excludedPaths.includes(cleaned)) {
      setExcludedPaths((prev) => [...prev, cleaned].slice(0, 20));
    }
    setExcludedDraft('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    if (
      activeSubTab === 'personas' &&
      personaId === 'custom' &&
      !customPersonaInstructions.trim()
    ) {
      pushToast({
        title: 'Custom persona instructions needed',
        description:
          'Add behavior instructions or pick a quick-start preset before saving your custom persona.',
        variant: 'error',
      });
      return;
    }

    const safeName = name.trim() || agent.name || 'AI Support Assistant';
    const safeBusinessName =
      businessName.trim() || agent.businessName || 'Workspace Assistant';
    const safeDescription =
      description.trim() || `${safeName} AI customer support assistant.`;

    // Commit any pending domain/path typed in chip inputs before saving
    const finalAllowedDomains = [...allowedDomains];
    if (domainDraft.trim()) {
      const cleaned = domainDraft
        .trim()
        .replace(/^https?:\/\//i, '')
        .replace(/\/.*$/, '')
        .toLowerCase();
      if (cleaned && !finalAllowedDomains.includes(cleaned)) {
        finalAllowedDomains.push(cleaned);
      }
      setAllowedDomains(finalAllowedDomains.slice(0, 20));
      setDomainDraft('');
    }

    const finalExcludedPaths = [...excludedPaths];
    if (excludedDraft.trim()) {
      const cleaned = excludedDraft.trim();
      if (cleaned && !finalExcludedPaths.includes(cleaned)) {
        finalExcludedPaths.push(cleaned);
      }
      setExcludedPaths(finalExcludedPaths.slice(0, 20));
      setExcludedDraft('');
    }

    const selectedVoice =
      VOICE_OPTIONS.find((v) => v.id === voiceId) || VOICE_OPTIONS[0];
    const voiceLabel = `${selectedVoice.name} · ${selectedVoice.gender} · ${selectedVoice.language}`;

    const updatedWidgetConfig: ChatbotWidgetConfig = {
      ...initialCfg,
      tooltip: tooltip.trim() || undefined,
      placeholderText: placeholderText.trim() || undefined,
      brandColor: brandColor.trim() || '#000000',
      brandTextColor: brandTextColor.trim() || '#FFFFFF',
      iconBackgroundColor: iconBackgroundColor.trim() || undefined,
      iconBackgroundTransparent,
      customIconSrc: undefined,
      bubbleIconSrc: undefined,
      botIconSrc: botIconSrc.trim() || undefined,
      agentIconSrc: agentIconSrc.trim() || undefined,
      personIconSrc: personIconSrc.trim() || undefined,
      linkColor: linkColor.trim() || undefined,
      fontSize: Number(fontSize) || 16,
      height: Number(height) || 85,
      externalLinkUrl: externalLinkUrl.trim() || undefined,
      disclaimerText: disclaimerText.trim() || undefined,
      enableDarkMode,
      hideSources,
      hideTooltip,
      hideFeedbackButtons,
      hideBottomNavigation,
      showMessagesTabForAnonymous,
      hideRefreshButton,
      hideExpandButton,
      hideHomePage,
      rtl,
      stayOnHomeIfNoThread,
      requireTermsAcceptance,
      autoOpenChatWindowInDesktop,
      autoOpenChatWindowDelayInDesktop: Number(autoOpenChatWindowDelayInDesktop) || 5,
      autoOpenChatWindowInMobile,
      autoOpenChatWindowDelayInMobile: Number(autoOpenChatWindowDelayInMobile) || 5,
      distanceFromBottom: Number(distanceFromBottom) || 16,
      distanceFromBottomInMobile: distanceFromBottomInMobile ? Number(distanceFromBottomInMobile) : undefined,
      horizontalDistance: Number(horizontalDistance) || 16,
      horizontalDistanceInMobile: horizontalDistanceInMobile ? Number(horizontalDistanceInMobile) : undefined,
      iconSize,
      iconPosition,
      iconShape,
      chatMode,
      personaId,
      customPersona:
        personaId === 'custom' ||
        customPersonaName.trim() ||
        customPersonaInstructions.trim()
          ? ({
              name: customPersonaName.trim().slice(0, 80) || 'Custom Persona',
              ...(customPersonaTone.trim()
                ? { tone: customPersonaTone.trim().slice(0, 100) }
                : {}),
              instructions: customPersonaInstructions.trim().slice(0, 800),
            } satisfies CustomPersonaConfig)
          : undefined,
      fallbackMessage: fallbackMessage.trim() || undefined,
      promptId,
      workingHours,
      teamHoursOn: chatMode === 'SCHEDULE' ? true : teamHoursOn,
      humanSupportEnabled,
      visitorChoiceQuestion: visitorChoiceQuestion.trim() || undefined,
      visitorChoiceAiLabel: visitorChoiceAiLabel.trim() || undefined,
      visitorChoicePersonLabel: visitorChoicePersonLabel.trim() || undefined,
      supportEmail: supportEmail.trim() || undefined,
      excludedPaths: finalExcludedPaths.slice(0, 20),
      disableSmartFollowUpPrompts,
      smartFollowUpPromptsCount: Math.max(
        1,
        Math.min(5, Number(smartFollowUpPromptsCount) || 3)
      ),
      enablePageContextAwareness,
      emailConversationToVisitor,
      gptModel,
      rateLimitThreadEnabled,
      rateLimitThreadMaxMessages: Math.max(
        1,
        Math.min(1000, Number(rateLimitThreadMaxMessages) || 20)
      ),
      locale: locale.trim() || undefined,
      multilingual: {
        default: multilingualDefault || 'en',
        supported: Array.from(
          new Set([multilingualDefault || 'en', ...multilingualSupported])
        ),
        overrides: Object.fromEntries(
          Object.entries(multilingualOverrides)
            .filter(([code]) => code !== (multilingualDefault || 'en'))
            .map(([code, val]) => [
              code,
              {
                tooltip: val.tooltip?.trim() || undefined,
                welcomeMessage: val.welcomeMessage?.trim() || undefined,
                placeholderText: val.placeholderText?.trim() || undefined,
                fallbackMessage: val.fallbackMessage?.trim() || undefined,
              },
            ])
            .filter(([, val]) =>
              Boolean(
                (val as MultilingualTextOverride).tooltip ||
                  (val as MultilingualTextOverride).welcomeMessage ||
                  (val as MultilingualTextOverride).placeholderText ||
                  (val as MultilingualTextOverride).fallbackMessage
              )
            )
        ),
      },
      chatHome: {
        home: chatHomeHome.trim() || undefined,
        addDetails: chatHomeAddDetails.trim() || undefined,
        startConversation: chatHomeStartConversation.trim() || undefined,
        starting: chatHomeStarting.trim() || undefined,
      },
      chatMessages: {
        messages: chatMessagesMessages.trim() || undefined,
        noMessages: chatMessagesNoMessages.trim() || undefined,
        loginToSeeHistory: chatMessagesLoginToSeeHistory.trim() || undefined,
        historyShowsUpHere: chatMessagesHistoryShowsUpHere.trim() || undefined,
        verifyEmail: chatMessagesVerifyEmail.trim() || undefined,
        startConversation: chatMessagesStartConversation.trim() || undefined,
        starting: chatMessagesStarting.trim() || undefined,
      },
      chatMessage: {
        botName: chatMessageBotName.trim() || undefined,
        yourName: chatMessageYourName.trim() || undefined,
        agentName: chatMessageAgentName.trim() || undefined,
        escalationHeading: chatMessageEscalationHeading.trim() || undefined,
        escalationSubHeading: chatMessageEscalationSubHeading.trim() || undefined,
        yesContinue: chatMessageYesContinue.trim() || undefined,
        cancel: chatMessageCancel.trim() || undefined,
        conversationEscalated: chatMessageConversationEscalated.trim() || undefined,
        startNewConversation: chatMessageStartNewConversation.trim() || undefined,
        maxMessagesReached: chatMessageMaxMessagesReached.trim() || undefined,
        continueWithAI: chatMessageContinueWithAI.trim() || undefined,
        noReplyYet: chatMessageNoReplyYet.trim() || undefined,
        switchedToAI: chatMessageSwitchedToAI.trim() || undefined,
        chatDisabled: chatMessageChatDisabled.trim() || undefined,
        leadCollected: chatMessageLeadCollected.trim() || undefined,
        scheduleAppointment: chatMessageScheduleAppointment.trim() || undefined,
        bookInNewTab: chatMessageBookInNewTab.trim() || undefined,
        refreshingChat: chatMessageRefreshingChat.trim() || undefined,
        completeFormAbove: chatMessageCompleteFormAbove.trim() || undefined,
        acceptTerms: chatMessageAcceptTerms.trim() || undefined,
        confirmHuman: chatMessageConfirmHuman.trim() || undefined,
        agreeToTerms: chatMessageAgreeToTerms.trim() || undefined,
        scrollToLatest: chatMessageScrollToLatest.trim() || undefined,
        aiDisclosure: chatMessageAiDisclosure.trim() || undefined,
      },
      chatTopMenu: {
        connected: chatTopMenuConnected.trim() || undefined,
        disconnected: chatTopMenuDisconnected.trim() || undefined,
        connecting: chatTopMenuConnecting.trim() || undefined,
        disconnecting: chatTopMenuDisconnecting.trim() || undefined,
        reconnect: chatTopMenuReconnect.trim() || undefined,
        refreshChat: chatTopMenuRefreshChat.trim() || undefined,
        download: chatTopMenuDownload.trim() || undefined,
        messages: chatTopMenuMessages.trim() || undefined,
        account: chatTopMenuAccount.trim() || undefined,
        markAllAsRead: chatTopMenuMarkAllAsRead.trim() || undefined,
        language: chatTopMenuLanguage.trim() || undefined,
      },
      chatAccount: {
        account: chatAccountAccount.trim() || undefined,
        verifyEmail: chatAccountVerifyEmail.trim() || undefined,
        loginToSeeHistory: chatAccountLoginToSeeHistory.trim() || undefined,
        emailLabel: chatAccountEmailLabel.trim() || undefined,
        nameLabel: chatAccountNameLabel.trim() || undefined,
        phoneLabel: chatAccountPhoneLabel.trim() || undefined,
        submit: chatAccountSubmit.trim() || undefined,
        sendingOtp: chatAccountSendingOtp.trim() || undefined,
        verifyOtp: chatAccountVerifyOtp.trim() || undefined,
        sentOtpToEmail: chatAccountSentOtpToEmail.trim() || undefined,
        otp: chatAccountOtp.trim() || undefined,
        verifyAndContinue: chatAccountVerifyAndContinue.trim() || undefined,
        notReceivedOtpYet: chatAccountNotReceivedOtpYet.trim() || undefined,
        resend: chatAccountResend.trim() || undefined,
        editDetails: chatAccountEditDetails.trim() || undefined,
        resetting: chatAccountResetting.trim() || undefined,
        verifying: chatAccountVerifying.trim() || undefined,
        logout: chatAccountLogout.trim() || undefined,
        loggingOut: chatAccountLoggingOut.trim() || undefined,
        verified: chatAccountVerified.trim() || undefined,
        edit: chatAccountEdit.trim() || undefined,
        update: chatAccountUpdate.trim() || undefined,
        updating: chatAccountUpdating.trim() || undefined,
      },
      leadForm: {
        heading: leadFormHeading.trim() || undefined,
        submittedMessage: leadFormSubmittedMessage.trim() || undefined,
        continueButton: leadFormContinueButton.trim() || undefined,
        notNow: leadFormNotNow.trim() || undefined,
        submittingText: leadFormSubmittingText.trim() || undefined,
        disabledPlaceholder: leadFormDisabledPlaceholder.trim() || undefined,
        leadFormSubmittedMessage: leadFormLeadFormSubmittedMessage.trim() || undefined,
        cardTitle: leadFormCardTitle.trim() || undefined,
        fillInFields: leadFormFillInFields.trim() || undefined,
        contactNeeded: leadFormContactNeeded.trim() || undefined,
        phoneNeedsCountryCode: leadFormPhoneNeedsCountryCode.trim() || undefined,
        notSaved: leadFormNotSaved.trim() || undefined,
      },
    };

    setSaving(true);
    try {
      await updateAgent(agent.id, {
        name: safeName,
        businessName: safeBusinessName,
        websiteUrl: websiteUrl.trim(),
        description: safeDescription,
        welcomeMessage:
          welcomeMessage.trim() ||
          `Hi! Ask me anything about ${safeBusinessName}.`,
        status,
        personality,
        customInstructions: customInstructions.trim(),
        voiceId: selectedVoice.id,
        voiceLabel,
        language: language.trim() || selectedVoice.language,
        accentColor: (brandColor.trim() || '#000000').slice(0, 20),
        widgetPosition: iconPosition === 'LEFT' ? 'bottom-left' : 'bottom-right',
        widgetTheme: enableDarkMode ? 'dark' : 'light',
        allowedDomains: finalAllowedDomains.slice(0, 20),
        widgetConfig: updatedWidgetConfig,
      });
      pushToast({
        title: 'Saved',
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Save failed',
        description: err instanceof Error ? err.message : 'Unable to save settings.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const blockedIpsList = Array.isArray(agent.widgetConfig?.blockedIps)
    ? agent.widgetConfig.blockedIps
    : [];

  const handleUpdateBlockedIps = async (nextList: string[], successTitle: string) => {
    if (updatingBlockedIps) return;
    setUpdatingBlockedIps(true);
    try {
      await updateAgent(agent.id, {
        widgetConfig: {
          ...(agent.widgetConfig || {}),
          blockedIps: nextList,
        },
      });
      pushToast({
        title: successTitle,
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Update failed',
        description:
          err instanceof Error ? err.message : 'Unable to update blocked visitors.',
        variant: 'error',
      });
    } finally {
      setUpdatingBlockedIps(false);
    }
  };

  const handleAddBlockedIp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = blockedIpDraft.trim().slice(0, 80);
    if (!cleaned) return;
    if (blockedIpsList.includes(cleaned)) {
      setBlockedIpDraft('');
      return;
    }
    await handleUpdateBlockedIps(
      [...blockedIpsList, cleaned].slice(0, 100),
      'Visitor blocked'
    );
    setBlockedIpDraft('');
  };

  const tabs: { id: SettingsSubTab; label: string }[] = [
    { id: 'general', label: 'General' },
    { id: 'chat-modes', label: 'Chat Modes' },
    { id: 'localization', label: 'Localization' },
    { id: 'personas', label: 'Personas' },
    { id: 'instructions', label: 'Instructions' },
    { id: 'blocked-visitors', label: 'Blocked visitors' },
  ];

  const tabMeta: Record<SettingsSubTab, { title: string; subtitle: string }> = {
    general: {
      title: 'General',
      subtitle: 'Change the general settings of your chatbot.',
    },
    'chat-modes': {
      title: 'Chat Modes',
      subtitle: 'Select which mode you want your chatbot to be in.',
    },
    localization: {
      title: 'Localization',
      subtitle: 'Manage language, greetings, RTL layout, and visitor messaging.',
    },
    personas: {
      title: 'Personas',
      subtitle: 'Customize identity, tone, and behavior.',
    },
    instructions: {
      title: 'Instructions',
      subtitle: 'Define system behavior guidelines and boundaries for responses.',
    },
    'blocked-visitors': {
      title: 'Blocked visitors',
      subtitle: 'Manage IP addresses and visitors blocked from sending messages to this chatbot.',
    },
    appearance: {
      title: 'Appearance',
      subtitle: 'Customize colors, widget sizing, launcher button, and auto-open rules.',
    },
  };

  const pageHeading =
    forcedSubTab === 'appearance'
      ? 'Appearance'
      : forcedSubTab === 'localization'
        ? 'Localization'
        : forcedSubTab === 'personas'
          ? 'Chatbot Persona'
          : forcedSubTab === 'instructions'
            ? 'Chatbot Instructions'
            : 'Settings';

  if (forcedSubTab === 'appearance') {
    return (
      <main className="min-w-0 flex-1 overflow-x-clip bg-white border-l border-gray-200">
        <div className="px-4 py-6 sm:px-6 sm:py-8">
          <div className="space-y-8">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <div className="inline-flex items-center gap-3">
                  <h1 className="text-3xl font-bold text-gray-900">Appearance</h1>
                  <button
                    type="button"
                    onClick={() => setTutorialOpen(true)}
                    className="inline-flex items-center justify-center gap-1.5 bg-blue-600 text-sm font-semibold text-white shadow-xs ring-1 ring-inset ring-blue-600 transition-all duration-150 rounded-lg px-2.5 py-1.5 hover:bg-blue-700 hover:ring-blue-700"
                  >
                    <svg aria-hidden="true" className="h-5 w-5 -ml-0.5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256"><path d="M128,24A104,104,0,1,0,232,128,104.13,104.13,0,0,0,128,24Zm36.44,110.66-48,32A8.05,8.05,0,0,1,112,168a8,8,0,0,1-8-8V96a8,8,0,0,1,12.44-6.66l48,32a8,8,0,0,1,0,13.32Z"></path></svg>
                    Watch Video Tutorial
                  </button>
                </div>
              </div>
            </div>
            <hr className="border-gray-200" />
            <form id="update-appearance-form" onSubmit={handleSave}></form>
            <fieldset disabled={saving} className="flex w-full min-w-0 flex-col gap-8 overflow-x-clip lg:flex-row lg:items-start lg:gap-10 lg:overflow-visible xl:gap-12">
              <div className="min-w-0 flex-1 space-y-8">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Content</h2>
                  <p className="text-sm font-normal text-gray-600 mt-1">Change the text related things in the chatbot.</p>
                  <div className="grid grid-cols-1 gap-y-6 mt-6">
                    <div>
                      <div className="flex justify-between"><label htmlFor="chatbotName" className="block text-sm font-medium leading-6 text-gray-900 after:text-red-500 after:content-['*'] after:ml-0.5">Chatbot Name</label></div>
                      <div className="mt-2">
                        <div className="relative">
                          <input
                            className="disabled:cursor-not-allowed disabled:opacity-50 block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3.5 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                            name="chatbotName"
                            id="chatbotName"
                            aria-label="Chatbot Name"
                            required
                            type="text"
                            placeholder="My Company Chatbot"
                            form="update-appearance-form"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between"><label htmlFor="tooltip" className="block text-sm font-medium leading-6 text-gray-900">Tooltip</label></div>
                      <div className="mt-2">
                        <textarea
                          className="block w-full resize-y text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3.5 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                          name="tooltip"
                          id="tooltip"
                          aria-label="Tooltip"
                          placeholder="Hello! How can I assist you today?"
                          form="update-appearance-form"
                          value={tooltip}
                          onChange={(e) => setTooltip(e.target.value)}
                        />
                      </div>
                      <p className="text-sm leading-6 text-gray-600 mt-3">This tooltip will be shown on the top of chatbot icon. If not set, welcome message will be shown as tooltip.</p>
                    </div>
                    <div>
                      <div className="flex justify-between"><label htmlFor="welcomeMessage" className="block text-sm font-medium leading-6 text-gray-900">Welcome Message</label></div>
                      <div className="mt-2">
                        <textarea
                          className="block w-full resize-y text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3.5 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                          name="welcomeMessage"
                          id="welcomeMessage"
                          aria-label="Welcome Message"
                          placeholder="Hello! How can I assist you today?"
                          form="update-appearance-form"
                          value={welcomeMessage}
                          onChange={(e) => setWelcomeMessage(e.target.value)}
                        />
                      </div>
                      <p className="text-sm leading-6 text-gray-600 mt-3">The first message that the users will see in the chatbot.</p>
                    </div>
                    <div>
                      <div className="flex justify-between"><label htmlFor="placeholderText" className="block text-sm font-medium leading-6 text-gray-900">Input Placeholder Text</label></div>
                      <div className="mt-2">
                        <div className="relative">
                          <input
                            className="disabled:cursor-not-allowed disabled:opacity-50 block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3.5 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                            name="placeholderText"
                            id="placeholderText"
                            aria-label="Input Placeholder Text"
                            type="text"
                            placeholder="Ask me anything..."
                            form="update-appearance-form"
                            value={placeholderText}
                            onChange={(e) => setPlaceholderText(e.target.value)}
                          />
                        </div>
                      </div>
                      <p className="text-sm leading-6 text-gray-600 mt-2">Placeholder text that users see before they type their question in the chat.</p>
                    </div>
                  </div>
                </div>

                <hr className="border-gray-200" />

                <div>
                  <h2 className="text-xl font-bold text-gray-900">Models</h2>
                  <p className="text-sm font-normal text-gray-600 mt-1">
                    Choose the AI model that powers your chatbot&apos;s responses.
                  </p>
                  <div className="mt-6 space-y-4">
                    <div>
                      <label
                        htmlFor="appearanceGptModel"
                        className="block text-sm font-medium leading-6 text-gray-900"
                      >
                        AI Model
                      </label>
                      <div className="mt-2">
                        <select
                          id="appearanceGptModel"
                          name="gptModel"
                          aria-label="AI Model"
                          form="update-appearance-form"
                          value={gptModel}
                          onChange={(e) => setGptModel(e.target.value)}
                          className="block w-full rounded-xl border-0 bg-white px-3.5 py-2.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6"
                        >
                          {CHATBOT_MODEL_OPTIONS.map((modelOption) => (
                            <option key={modelOption.id} value={modelOption.id}>
                              {modelOption.label} ({modelOption.provider})
                              {modelOption.badge ? ` — ${modelOption.badge}` : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-gray-600">
                        {getModelOption(gptModel).description}
                      </p>
                    </div>
                  </div>
                </div>

                <hr className="border-gray-200" />

                <div>
                  <h2 className="text-xl font-bold text-gray-900">Chat Interface</h2>
                  <p className="text-sm font-normal text-gray-600 mt-1">This will be applied when embedded on a website.</p>
                  <div className="grid grid-cols-1 gap-y-6 mt-6">
                    <div>
                      <div className="flex justify-between"><label htmlFor="brandColor" className="block text-sm font-medium leading-6 text-gray-900">Primary Color</label></div>
                      <div className="mt-2">
                        <div className="relative">
                          <input
                            className="disabled:cursor-not-allowed disabled:opacity-50 block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3.5 py-2 pr-12 placeholder:text-gray-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                            name="brandColor"
                            id="brandColor"
                            aria-label="Primary Color"
                            type="text"
                            placeholder="#000000"
                            form="update-appearance-form"
                            value={brandColor}
                            onChange={(e) => setBrandColor(e.target.value)}
                          />
                          <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                            <label className="relative block h-6 w-6 cursor-pointer overflow-hidden rounded-lg ring-1 ring-gray-200">
                              <span
                                className="block h-full w-full"
                                style={{ backgroundColor: brandColor || '#000000' }}
                              />
                              <input
                                type="color"
                                aria-label="Pick Primary Color"
                                value={toHexForPicker(brandColor, '#000000')}
                                onChange={(e) => setBrandColor(e.target.value)}
                                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between"><label htmlFor="brandTextColor" className="block text-sm font-medium leading-6 text-gray-900">Text Color</label></div>
                      <div className="mt-2">
                        <div className="relative">
                          <input
                            className="disabled:cursor-not-allowed disabled:opacity-50 block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3.5 py-2 pr-12 placeholder:text-gray-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                            name="brandTextColor"
                            id="brandTextColor"
                            aria-label="Text Color"
                            type="text"
                            placeholder="#FFFFFF"
                            form="update-appearance-form"
                            value={brandTextColor}
                            onChange={(e) => setBrandTextColor(e.target.value)}
                          />
                          <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                            <label className="relative block h-6 w-6 cursor-pointer overflow-hidden rounded-lg ring-1 ring-gray-200">
                              <span
                                className="block h-full w-full"
                                style={{ backgroundColor: brandTextColor || '#ffffff' }}
                              />
                              <input
                                type="color"
                                aria-label="Pick Text Color"
                                value={toHexForPicker(brandTextColor, '#ffffff')}
                                onChange={(e) => setBrandTextColor(e.target.value)}
                                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between"><label htmlFor="iconBackgroundColor" className="block text-sm font-medium leading-6 text-gray-900">Icon Background Color</label></div>
                      <div className="mt-2">
                        <div className="relative">
                          <input
                            className="disabled:cursor-not-allowed disabled:opacity-50 block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3.5 py-2 pr-12 placeholder:text-gray-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                            name="iconBackgroundColor"
                            id="iconBackgroundColor"
                            aria-label="Icon Background Color"
                            type="text"
                            placeholder="Leave empty to use primary color"
                            form="update-appearance-form"
                            value={iconBackgroundColor}
                            onChange={(e) => setIconBackgroundColor(e.target.value)}
                          />
                          <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                            <label className="relative block h-6 w-6 cursor-pointer overflow-hidden rounded-lg ring-1 ring-gray-200">
                              <span
                                className="block h-full w-full"
                                style={{ backgroundColor: iconBackgroundColor || brandColor || '#000000' }}
                              />
                              <input
                                type="color"
                                aria-label="Pick Icon Background Color"
                                value={toHexForPicker(iconBackgroundColor, toHexForPicker(brandColor, '#000000'))}
                                onChange={(e) => setIconBackgroundColor(e.target.value)}
                                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start justify-between gap-6">
                      <label htmlFor="iconBackgroundTransparent" className="min-w-0 flex-1 cursor-pointer">
                        <p className="text-base font-medium text-gray-900">Transparent Icon Background</p>
                        <p className="text-sm font-normal text-gray-600 mt-1">Show no background and no shadow behind the bot icon (useful for transparent PNG icons)</p>
                      </label>
                      <ToggleSwitch
                        id="iconBackgroundTransparent"
                        name="iconBackgroundTransparent"
                        label="Transparent Icon Background"
                        formId="update-appearance-form"
                        checked={iconBackgroundTransparent}
                        onChange={setIconBackgroundTransparent}
                      />
                    </div>
                    <div>
                      <div className="flex justify-between"><label htmlFor="linkColor" className="block text-sm font-medium leading-6 text-gray-900">Link Color</label></div>
                      <div className="mt-2">
                        <div className="relative">
                          <input
                            className="disabled:cursor-not-allowed disabled:opacity-50 block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3.5 py-2 pr-12 placeholder:text-gray-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                            name="linkColor"
                            id="linkColor"
                            aria-label="Link Color"
                            type="text"
                            placeholder="Leave empty to use primary color"
                            form="update-appearance-form"
                            value={linkColor}
                            onChange={(e) => setLinkColor(e.target.value)}
                          />
                          <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                            <label className="relative block h-6 w-6 cursor-pointer overflow-hidden rounded-lg ring-1 ring-gray-200">
                              <span
                                className="block h-full w-full"
                                style={{ backgroundColor: linkColor || brandColor || '#000000' }}
                              />
                              <input
                                type="color"
                                aria-label="Pick Link Color"
                                value={toHexForPicker(linkColor, toHexForPicker(brandColor, '#000000'))}
                                onChange={(e) => setLinkColor(e.target.value)}
                                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 items-end gap-x-5 gap-y-6 mt-6 sm:grid-cols-2">
                      <div>
                        <div className="flex justify-between"><label htmlFor="fontSize" className="block text-sm font-medium leading-6 text-gray-900">Font Size (in px)</label></div>
                        <div className="mt-2">
                          <input
                            className="disabled:cursor-not-allowed disabled:opacity-50 block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3.5 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                            type="number"
                            name="fontSize"
                            id="fontSize"
                            aria-label="Font Size (in px)"
                            placeholder="16"
                            form="update-appearance-form"
                            value={fontSize}
                            onChange={(e) => setFontSize(e.target.value)}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between"><label htmlFor="height" className="block text-sm font-medium leading-6 text-gray-900">Chat Height (in %)</label></div>
                        <div className="mt-2">
                          <input
                            className="disabled:cursor-not-allowed disabled:opacity-50 block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3.5 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                            type="number"
                            name="height"
                            id="height"
                            min={1}
                            max={100}
                            aria-label="Chat Height (in %)"
                            placeholder="85"
                            form="update-appearance-form"
                            value={height}
                            onChange={(e) => setHeight(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between"><label htmlFor="externalLinkUrl" className="block text-sm font-medium leading-6 text-gray-900">External Link URL</label></div>
                      <div className="mt-2">
                        <input
                          className="disabled:cursor-not-allowed disabled:opacity-50 block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3.5 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                          name="externalLinkUrl"
                          id="externalLinkUrl"
                          aria-label="External Link URL"
                          type="url"
                          placeholder="https://mywebsite.com"
                          form="update-appearance-form"
                          value={externalLinkUrl}
                          onChange={(e) => setExternalLinkUrl(e.target.value)}
                        />
                      </div>
                      <p className="text-sm leading-6 text-gray-600 mt-2">When set, an external link icon will appear in the chat widget header. Clicking it opens this URL in a new tab.</p>
                    </div>
                    <p className="flex items-start gap-2 text-sm text-gray-700">
                      <svg aria-hidden="true" className="h-4 w-4 shrink-0 text-gray-500 mt-0.5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256"><path d="M208,80H176V56a48,48,0,0,0-96,0V80H48A16,16,0,0,0,32,96V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V96A16,16,0,0,0,208,80ZM96,56a32,32,0,0,1,64,0V80H96ZM208,208H48V96H208V208Zm-68-56a12,12,0,1,1-12-12A12,12,0,0,1,140,152Z"></path></svg>
                      <span>Watermark settings need the Remove &lsquo;Powered by JWOKTA&rsquo; add-on on the chatbot owner&apos;s account. The chatbot owner can add it on the <Link href="/pricing" className="font-medium text-blue-700 underline underline-offset-2 rounded hover:text-blue-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">Billing page</Link>.</span>
                    </p>
                    <div>
                      <div className="flex justify-between"><label htmlFor="watermarkText" className="block text-sm font-medium leading-6 text-gray-900">Watermark Text</label></div>
                      <div className="mt-2">
                        <input
                          className="disabled:cursor-not-allowed disabled:opacity-50 block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3.5 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                          name="watermarkText"
                          id="watermarkText"
                          aria-label="Watermark Text"
                          type="text"
                          placeholder="Powered by JWOKTA"
                          form="update-appearance-form"
                          disabled
                          value=""
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between"><label htmlFor="watermarkLink" className="block text-sm font-medium leading-6 text-gray-900">Watermark Link</label></div>
                      <div className="mt-2">
                        <input
                          className="disabled:cursor-not-allowed disabled:opacity-50 block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3.5 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                          name="watermarkLink"
                          id="watermarkLink"
                          aria-label="Watermark Link"
                          type="url"
                          placeholder="https://cadences.ai"
                          form="update-appearance-form"
                          disabled
                          value=""
                        />
                      </div>
                    </div>
                    <div className="flex items-start justify-between gap-6 cursor-not-allowed opacity-75">
                      <label htmlFor="hideWatermark" className="min-w-0 flex-1 cursor-not-allowed">
                        <p className="text-base font-medium text-gray-900">Hide Powered By (JWOKTA Branding)</p>
                        <p className="text-sm font-normal text-gray-600 mt-1">Do not show the JWOKTA watermark.</p>
                      </label>
                      <ToggleSwitch
                        id="hideWatermark"
                        name="hideWatermark"
                        label="Hide Powered By (JWOKTA Branding)"
                        formId="update-appearance-form"
                        checked={false}
                        onChange={() => {}}
                      />
                    </div>

                    <div className="flex items-start justify-between gap-6">
                      <label htmlFor="hideSources" className="min-w-0 flex-1 cursor-pointer">
                        <p className="text-base font-medium text-gray-900">Hide Sources</p>
                        <p className="text-sm font-normal text-gray-600 mt-1">Hide the sources from where the response got generated from.</p>
                      </label>
                      <ToggleSwitch
                        id="hideSources"
                        name="hideSources"
                        label="Hide Sources"
                        formId="update-appearance-form"
                        checked={hideSources}
                        onChange={setHideSources}
                      />
                    </div>
                    <div className="flex items-start justify-between gap-6">
                      <label htmlFor="hideTooltip" className="min-w-0 flex-1 cursor-pointer">
                        <p className="text-base font-medium text-gray-900">Hide Tooltip</p>
                        <p className="text-sm font-normal text-gray-600 mt-1">Turn this on if you do not want to show the tooltip on chat icon.</p>
                      </label>
                      <ToggleSwitch
                        id="hideTooltip"
                        name="hideTooltip"
                        label="Hide Tooltip"
                        formId="update-appearance-form"
                        checked={hideTooltip}
                        onChange={setHideTooltip}
                      />
                    </div>
                    <div className="flex items-start justify-between gap-6">
                      <label htmlFor="hideFeedbackButtons" className="min-w-0 flex-1 cursor-pointer">
                        <p className="text-base font-medium text-gray-900">Hide Feedback Buttons</p>
                        <p className="text-sm font-normal text-gray-600 mt-1">Turn this on if you do not want to show the thumbs up and thumbs down buttons.</p>
                      </label>
                      <ToggleSwitch
                        id="hideFeedbackButtons"
                        name="hideFeedbackButtons"
                        label="Hide Feedback Buttons"
                        formId="update-appearance-form"
                        checked={hideFeedbackButtons}
                        onChange={setHideFeedbackButtons}
                      />
                    </div>
                    <div className="flex items-start justify-between gap-6">
                      <label htmlFor="hideBottomNavigation" className="min-w-0 flex-1 cursor-pointer">
                        <p className="text-base font-medium text-gray-900">Hide Bottom Navigation</p>
                        <p className="text-sm font-normal text-gray-600 mt-1">Turn this on to hide the bottom navigation (Home, Messages, Account tabs) in the chat widget.</p>
                      </label>
                      <ToggleSwitch
                        id="hideBottomNavigation"
                        name="hideBottomNavigation"
                        label="Hide Bottom Navigation"
                        formId="update-appearance-form"
                        checked={hideBottomNavigation}
                        onChange={setHideBottomNavigation}
                      />
                    </div>
                    <div className="flex items-start justify-between gap-6">
                      <label htmlFor="showMessagesTabForAnonymous" className="min-w-0 flex-1 cursor-pointer">
                        <p className="text-base font-medium text-gray-900">Show Chat History for Anonymous Users</p>
                        <p className="text-sm font-normal text-gray-600 mt-1">Allow users who haven&apos;t provided their email to view their conversation history in the Messages tab.</p>
                      </label>
                      <ToggleSwitch
                        id="showMessagesTabForAnonymous"
                        name="showMessagesTabForAnonymous"
                        label="Show Chat History for Anonymous Users"
                        formId="update-appearance-form"
                        checked={showMessagesTabForAnonymous}
                        onChange={setShowMessagesTabForAnonymous}
                      />
                    </div>
                    <div className="flex items-start justify-between gap-6">
                      <label htmlFor="hideRefreshButton" className="min-w-0 flex-1 cursor-pointer">
                        <p className="text-base font-medium text-gray-900">Hide Refresh Button</p>
                        <p className="text-sm font-normal text-gray-600 mt-1">Turn this on to hide the refresh button in the chat widget header.</p>
                      </label>
                      <ToggleSwitch
                        id="hideRefreshButton"
                        name="hideRefreshButton"
                        label="Hide Refresh Button"
                        formId="update-appearance-form"
                        checked={hideRefreshButton}
                        onChange={setHideRefreshButton}
                      />
                    </div>
                    <div className="flex items-start justify-between gap-6">
                      <label htmlFor="hideExpandButton" className="min-w-0 flex-1 cursor-pointer">
                        <p className="text-base font-medium text-gray-900">Hide Expand Button</p>
                        <p className="text-sm font-normal text-gray-600 mt-1">Turn this on to hide the expand button in the chat widget header.</p>
                      </label>
                      <ToggleSwitch
                        id="hideExpandButton"
                        name="hideExpandButton"
                        label="Hide Expand Button"
                        formId="update-appearance-form"
                        checked={hideExpandButton}
                        onChange={setHideExpandButton}
                      />
                    </div>
                    <div className="flex items-start justify-between gap-6">
                      <label htmlFor="hideHomePage" className="min-w-0 flex-1 cursor-pointer">
                        <p className="text-base font-medium text-gray-900">Hide Home Page</p>
                        <p className="text-sm font-normal text-gray-600 mt-1">Turn this on to hide the home page. The back button will be replaced with a button to start a new conversation.</p>
                      </label>
                      <ToggleSwitch
                        id="hideHomePage"
                        name="hideHomePage"
                        label="Hide Home Page"
                        formId="update-appearance-form"
                        checked={hideHomePage}
                        onChange={setHideHomePage}
                      />
                    </div>
                    <div className="flex items-start justify-between gap-6">
                      <label htmlFor="rtl" className="min-w-0 flex-1 cursor-pointer">
                        <p className="text-base font-medium text-gray-900">RTL Mode</p>
                        <p className="text-sm font-normal text-gray-600 mt-1">Turn this on if you want your chatbot to be in rtl mode.</p>
                      </label>
                      <ToggleSwitch
                        id="rtl"
                        name="rtl"
                        label="RTL Mode"
                        formId="update-appearance-form"
                        checked={rtl}
                        onChange={setRtl}
                      />
                    </div>
                    <div className="flex items-start justify-between gap-6">
                      <label htmlFor="stayOnHomeIfNoThread" className="min-w-0 flex-1 cursor-pointer">
                        <p className="text-base font-medium text-gray-900">Stay on Home Page (No Auto-Redirect)</p>
                        <p className="text-sm font-normal text-gray-600 mt-1">When enabled, users will stay on the home page when there&apos;s no existing conversation, instead of automatically creating a new conversation and redirecting.</p>
                      </label>
                      <ToggleSwitch
                        id="stayOnHomeIfNoThread"
                        name="stayOnHomeIfNoThread"
                        label="Stay on Home Page (No Auto-Redirect)"
                        formId="update-appearance-form"
                        checked={stayOnHomeIfNoThread}
                        onChange={setStayOnHomeIfNoThread}
                      />
                    </div>
                    <div className="flex items-start justify-between gap-6">
                      <label htmlFor="requireTermsAcceptance" className="min-w-0 flex-1 cursor-pointer">
                        <p className="text-base font-medium text-gray-900">Require Terms Acceptance</p>
                        <p className="text-sm font-normal text-gray-600 mt-1">When enabled, users must check a checkbox agreeing to your terms before they can start a conversation.</p>
                      </label>
                      <ToggleSwitch
                        id="requireTermsAcceptance"
                        name="requireTermsAcceptance"
                        label="Require Terms Acceptance"
                        formId="update-appearance-form"
                        checked={requireTermsAcceptance}
                        onChange={setRequireTermsAcceptance}
                      />
                    </div>
                    <div>
                      <div className="flex justify-between"><label htmlFor="disclaimerText" className="block text-sm font-medium leading-6 text-gray-900">Disclaimer Text (Markdown)</label></div>
                      <div className="mt-2">
                        <textarea
                          className="block w-full resize-y text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3.5 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                          name="disclaimerText"
                          id="disclaimerText"
                          aria-label="Disclaimer Text (Markdown)"
                          placeholder="This AI is continuously learning. Please verify any information provided."
                          form="update-appearance-form"
                          value={disclaimerText}
                          onChange={(e) => setDisclaimerText(e.target.value)}
                        />
                      </div>
                      <p className="text-sm leading-6 text-gray-600 mt-3">Optional text shown below the message input. Always visible, no checkbox required. Supports markdown.</p>
                    </div>
                    <div className="flex items-start justify-between gap-6">
                      <label htmlFor="enableDarkMode" className="min-w-0 flex-1 cursor-pointer">
                        <p className="text-base font-medium text-gray-900">Enable Dark Mode</p>
                        <p className="text-sm font-normal text-gray-600 mt-1">Turn this on to enable dark mode for the chat widget. This will apply dark theme colors to the entire chat interface.</p>
                      </label>
                      <ToggleSwitch
                        id="enableDarkMode"
                        name="enableDarkMode"
                        label="Enable Dark Mode"
                        formId="update-appearance-form"
                        checked={enableDarkMode}
                        onChange={setEnableDarkMode}
                      />
                    </div>
                  </div>
                </div>

                <hr className="border-gray-200" />

                <div>
                  <h2 className="text-xl font-bold text-gray-900">Auto Open Chat Window</h2>
                  <p className="text-sm font-normal text-gray-600 mt-1">Customize the behaviour of automatically opening the chat window when the page loads.</p>
                  <div className="grid grid-cols-1 items-end gap-x-5 gap-y-6 mt-6 sm:grid-cols-2">
                    <div>
                      <label htmlFor="autoOpenChatWindowInDesktop" className="block text-sm font-medium leading-6 text-gray-900">Open chat window (In desktop)</label>
                      <div className="mt-2">
                        <select
                          id="autoOpenChatWindowInDesktop"
                          name="autoOpenChatWindowInDesktop"
                          value={autoOpenChatWindowInDesktop}
                          onChange={(e) => setAutoOpenChatWindowInDesktop(e.target.value as AutoOpenMode)}
                          className="block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 rounded-xl border-0 px-3.5 py-2 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6"
                          form="update-appearance-form"
                        >
                          <option value="DONT_OPEN">Don&apos;t open automatically</option>
                          <option value="ALWAYS_OPEN_WITH_DELAY">Always open automatically (after delay)</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between"><label htmlFor="autoOpenChatWindowDelayInDesktop" className="block text-sm font-medium leading-6 text-gray-900">Delay to open chat window (In desktop) (In seconds)</label></div>
                      <div className="mt-2">
                        <input
                          className="disabled:cursor-not-allowed disabled:opacity-50 block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3.5 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                          type="number"
                          name="autoOpenChatWindowDelayInDesktop"
                          id="autoOpenChatWindowDelayInDesktop"
                          aria-label="Delay to open chat window (In desktop) (In seconds)"
                          placeholder="5"
                          form="update-appearance-form"
                          disabled={autoOpenChatWindowInDesktop !== 'ALWAYS_OPEN_WITH_DELAY'}
                          value={autoOpenChatWindowDelayInDesktop}
                          onChange={(e) => setAutoOpenChatWindowDelayInDesktop(e.target.value)}
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="autoOpenChatWindowInMobile" className="block text-sm font-medium leading-6 text-gray-900">Open chat window (In mobile)</label>
                      <div className="mt-2">
                        <select
                          id="autoOpenChatWindowInMobile"
                          name="autoOpenChatWindowInMobile"
                          value={autoOpenChatWindowInMobile}
                          onChange={(e) => setAutoOpenChatWindowInMobile(e.target.value as AutoOpenMode)}
                          className="block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 rounded-xl border-0 px-3.5 py-2 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6"
                          form="update-appearance-form"
                        >
                          <option value="DONT_OPEN">Don&apos;t open automatically</option>
                          <option value="ALWAYS_OPEN_WITH_DELAY">Always open automatically (after delay)</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between"><label htmlFor="autoOpenChatWindowDelayInMobile" className="block text-sm font-medium leading-6 text-gray-900">Delay to open chat window (In mobile) (In seconds)</label></div>
                      <div className="mt-2">
                        <input
                          className="disabled:cursor-not-allowed disabled:opacity-50 block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3.5 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                          type="number"
                          name="autoOpenChatWindowDelayInMobile"
                          id="autoOpenChatWindowDelayInMobile"
                          aria-label="Delay to open chat window (In mobile) (In seconds)"
                          placeholder="5"
                          form="update-appearance-form"
                          disabled={autoOpenChatWindowInMobile !== 'ALWAYS_OPEN_WITH_DELAY'}
                          value={autoOpenChatWindowDelayInMobile}
                          onChange={(e) => setAutoOpenChatWindowDelayInMobile(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                  <button type="submit" className="collapse disabled:cursor-not-allowed disabled:opacity-50" form="update-appearance-form">Save Changes</button>
                </div>

                <hr className="border-gray-200" />

                <div>
                  <h2 className="text-xl font-bold text-gray-900">Chat Icon</h2>
                  <p className="text-sm font-normal text-gray-600 mt-1">Customize the position and size of the chat icon.</p>
                  <div className="grid grid-cols-1 items-end gap-x-5 gap-y-6 mt-6 sm:grid-cols-2">
                    <div>
                      <div className="flex justify-between"><label htmlFor="distanceFromBottom" className="block text-sm font-medium leading-6 text-gray-900">Distance from Bottom (in px)</label></div>
                      <div className="mt-2">
                        <input
                          className="disabled:cursor-not-allowed disabled:opacity-50 block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3.5 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                          type="number"
                          name="distanceFromBottom"
                          id="distanceFromBottom"
                          aria-label="Distance from Bottom (in px)"
                          placeholder="16"
                          form="update-appearance-form"
                          value={distanceFromBottom}
                          onChange={(e) => setDistanceFromBottom(e.target.value)}
                        />
                      </div>
                      <p className="text-sm leading-6 text-gray-600 mt-2">Distance from bottom of screen on desktop</p>
                    </div>
                    <div>
                      <div className="flex justify-between"><label htmlFor="distanceFromBottomInMobile" className="block text-sm font-medium leading-6 text-gray-900">Distance from Bottom on Mobile (in px)</label></div>
                      <div className="mt-2">
                        <input
                          className="disabled:cursor-not-allowed disabled:opacity-50 block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3.5 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                          type="number"
                          name="distanceFromBottomInMobile"
                          id="distanceFromBottomInMobile"
                          aria-label="Distance from Bottom on Mobile (in px)"
                          placeholder="16"
                          form="update-appearance-form"
                          value={distanceFromBottomInMobile}
                          onChange={(e) => setDistanceFromBottomInMobile(e.target.value)}
                        />
                      </div>
                      <p className="text-sm leading-6 text-gray-600 mt-2">Defaults to desktop value if empty</p>
                    </div>
                    <div>
                      <div className="flex justify-between"><label htmlFor="horizontalDistance" className="block text-sm font-medium leading-6 text-gray-900">Horizontal Distance (in px)</label></div>
                      <div className="mt-2">
                        <input
                          className="disabled:cursor-not-allowed disabled:opacity-50 block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3.5 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                          type="number"
                          name="horizontalDistance"
                          id="horizontalDistance"
                          aria-label="Horizontal Distance (in px)"
                          placeholder="16"
                          form="update-appearance-form"
                          value={horizontalDistance}
                          onChange={(e) => setHorizontalDistance(e.target.value)}
                        />
                      </div>
                      <p className="text-sm leading-6 text-gray-600 mt-2">Distance from left/right edge on desktop</p>
                    </div>
                    <div>
                      <div className="flex justify-between"><label htmlFor="horizontalDistanceInMobile" className="block text-sm font-medium leading-6 text-gray-900">Horizontal Distance on Mobile (in px)</label></div>
                      <div className="mt-2">
                        <input
                          className="disabled:cursor-not-allowed disabled:opacity-50 block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3.5 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                          type="number"
                          name="horizontalDistanceInMobile"
                          id="horizontalDistanceInMobile"
                          aria-label="Horizontal Distance on Mobile (in px)"
                          placeholder="16"
                          form="update-appearance-form"
                          value={horizontalDistanceInMobile}
                          onChange={(e) => setHorizontalDistanceInMobile(e.target.value)}
                        />
                      </div>
                      <p className="text-sm leading-6 text-gray-600 mt-2">Defaults to desktop value if empty</p>
                    </div>
                    <div>
                      <label htmlFor="iconSize" className="block text-sm font-medium leading-6 text-gray-900">Chat Icon Size</label>
                      <div className="mt-2">
                        <select
                          id="iconSize"
                          name="iconSize"
                          value={iconSize}
                          onChange={(e) => setIconSize(e.target.value as IconSizeOption)}
                          className="block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 rounded-xl border-0 px-3.5 py-2 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6"
                          form="update-appearance-form"
                        >
                          <option value="SMALL">Small (48x48 px)</option>
                          <option value="MEDIUM">Medium (56x56 px)</option>
                          <option value="LARGE">Large (64x64 px)</option>
                          <option value="XL">XL (72x72 px)</option>
                          <option value="2XL">2XL (80x80 px)</option>
                          <option value="3XL">3XL (96x96 px)</option>
                          <option value="4XL">4XL (128x128 px)</option>
                          <option value="5XL">5XL (156x156 px)</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label htmlFor="iconPosition" className="block text-sm font-medium leading-6 text-gray-900">Position</label>
                      <div className="mt-2">
                        <select
                          id="iconPosition"
                          name="iconPosition"
                          value={iconPosition}
                          onChange={(e) => setIconPosition(e.target.value as IconPositionOption)}
                          className="block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 rounded-xl border-0 px-3.5 py-2 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6"
                          form="update-appearance-form"
                        >
                          <option value="RIGHT">Bottom - Right</option>
                          <option value="LEFT">Bottom - Left</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label htmlFor="iconShape" className="block text-sm font-medium leading-6 text-gray-900">Icon Shape</label>
                      <div className="mt-2">
                        <select
                          id="iconShape"
                          name="iconShape"
                          value={iconShape}
                          onChange={(e) => setIconShape(e.target.value as IconShapeOption)}
                          className="block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 rounded-xl border-0 px-3.5 py-2 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6"
                          form="update-appearance-form"
                        >
                          <option value="CIRCLE">Circle</option>
                          <option value="SQUARE">Square</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  <button type="submit" className="collapse disabled:cursor-not-allowed disabled:opacity-50" form="update-appearance-form">Save Changes</button>
                  <div className="mt-6 space-y-6">
                    <div>
                      <label htmlFor="iconSrc" className="block text-sm font-medium leading-6 text-gray-900">Select Bot Icon</label>
                      <div className="flex flex-wrap items-center gap-3 mt-2">
                        {botIconSrc ? (
                          <img src={botIconSrc} alt="Bot Icon" className="h-12 w-12 rounded-full object-cover shadow-sm" />
                        ) : (
                          <svg className="h-12 w-12 text-gray-300" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M18.685 19.097A9.723 9.723 0 0021.75 12c0-5.385-4.365-9.75-9.75-9.75S2.25 6.615 2.25 12a9.723 9.723 0 003.065 7.097A9.716 9.716 0 0012 21.75a9.716 9.716 0 006.685-2.653zm-12.54-1.285A7.486 7.486 0 0112 15a7.486 7.486 0 015.855 2.812A8.224 8.224 0 0112 20.25a8.224 8.224 0 01-5.855-2.438zM15.75 9a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" clipRule="evenodd"></path></svg>
                        )}
                        <div className="relative">
                          <input id="iconSrc" type="file" onChange={(e) => { void handleFileChange(e, setBotIconSrc, 750); }} className="min-w-0 bg-white text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 rounded-md px-1.5 py-1 file:cursor-pointer file:font-semibold file:transition-all file:duration-200 file:mr-4 file:rounded-lg file:border-0 file:px-2 file:py-1 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50" accept="image/*" aria-label="Select Bot Icon" />
                        </div>
                        {botIconSrc && (
                          <button
                            type="button"
                            onClick={() => setBotIconSrc('')}
                            className="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                          >
                            <X className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                    <div>
                      <label htmlFor="personIconSrc" className="block text-sm font-medium leading-6 text-gray-900">Select User Icon</label>
                      <div className="flex flex-wrap items-center gap-3 mt-2">
                        {personIconSrc ? (
                          <img src={personIconSrc} alt="User Icon" className="h-12 w-12 rounded-full object-cover shadow-sm" />
                        ) : (
                          <svg className="h-12 w-12 text-gray-300" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M18.685 19.097A9.723 9.723 0 0021.75 12c0-5.385-4.365-9.75-9.75-9.75S2.25 6.615 2.25 12a9.723 9.723 0 003.065 7.097A9.716 9.716 0 0012 21.75a9.716 9.716 0 006.685-2.653zm-12.54-1.285A7.486 7.486 0 0112 15a7.486 7.486 0 015.855 2.812A8.224 8.224 0 0112 20.25a8.224 8.224 0 01-5.855-2.438zM15.75 9a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" clipRule="evenodd"></path></svg>
                        )}
                        <div className="relative">
                          <input id="personIconSrc" type="file" onChange={(e) => { void handleFileChange(e, setPersonIconSrc, 750); }} className="min-w-0 bg-white text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 rounded-md px-1.5 py-1 file:cursor-pointer file:font-semibold file:transition-all file:duration-200 file:mr-4 file:rounded-lg file:border-0 file:px-2 file:py-1 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50" accept="image/*" aria-label="Select User Icon" />
                        </div>
                        {personIconSrc && (
                          <button
                            type="button"
                            onClick={() => setPersonIconSrc('')}
                            className="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                          >
                            <X className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                    <div>
                      <label htmlFor="agentIconSrc" className="block text-sm font-medium leading-6 text-gray-900">Select Agent Icon</label>
                      <div className="flex flex-wrap items-center gap-3 mt-2">
                        {agentIconSrc ? (
                          <img src={agentIconSrc} alt="Agent Icon" className="h-12 w-12 rounded-full object-cover shadow-sm" />
                        ) : (
                          <svg className="h-12 w-12 text-gray-300" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M18.685 19.097A9.723 9.723 0 0021.75 12c0-5.385-4.365-9.75-9.75-9.75S2.25 6.615 2.25 12a9.723 9.723 0 003.065 7.097A9.716 9.716 0 0012 21.75a9.716 9.716 0 006.685-2.653zm-12.54-1.285A7.486 7.486 0 0112 15a7.486 7.486 0 015.855 2.812A8.224 8.224 0 0112 20.25a8.224 8.224 0 01-5.855-2.438zM15.75 9a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" clipRule="evenodd"></path></svg>
                        )}
                        <div className="relative">
                          <input id="agentIconSrc" type="file" onChange={(e) => { void handleFileChange(e, setAgentIconSrc, 750); }} className="min-w-0 bg-white text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 rounded-md px-1.5 py-1 file:cursor-pointer file:font-semibold file:transition-all file:duration-200 file:mr-4 file:rounded-lg file:border-0 file:px-2 file:py-1 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50" accept="image/*" aria-label="Select Agent Icon" />
                        </div>
                        {agentIconSrc && (
                          <button
                            type="button"
                            onClick={() => setAgentIconSrc('')}
                            className="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                          >
                            <X className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex w-full items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                  form="update-appearance-form"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>

              <div className="w-full overflow-hidden bg-gray-100 rounded-xl p-4 sm:p-6 lg:sticky lg:top-24 lg:max-w-md lg:self-start 2xl:max-w-lg">
                <p className="text-sm font-semibold text-gray-500">Your Chatbot</p>
                <div className="mt-6">
                  <div className="sitegpt-chat-widget w-full overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm" data-sitegpt-id={agent.id} style={{ height: '74vh', maxHeight: 'calc(100vh - 10.5rem)', minHeight: '420px' }}>
                    <ChatbotPanel
                      agent={{
                        id: agent.id,
                        name: name || agent.name,
                        businessName: agent.businessName,
                        welcomeMessage: welcomeMessage || agent.welcomeMessage,
                        accentColor: brandColor || agent.accentColor,
                        widgetTheme: enableDarkMode ? 'dark' : 'light',
                        leadCaptureEnabled: agent.leadCaptureEnabled,
                        status: agent.status,
                        voiceId,
                        language,
                        widgetConfig: {
                          ...initialCfg,
                          tooltip: tooltip.trim() || undefined,
                          placeholderText: placeholderText.trim() || undefined,
                          brandColor: brandColor.trim() || '#000000',
                          brandTextColor: brandTextColor.trim() || '#FFFFFF',
                          iconBackgroundColor: iconBackgroundColor.trim() || undefined,
                          iconBackgroundTransparent,
                          customIconSrc: undefined,
                          bubbleIconSrc: undefined,
                          botIconSrc: botIconSrc.trim() || undefined,
                          agentIconSrc: agentIconSrc.trim() || undefined,
                          personIconSrc: personIconSrc.trim() || undefined,
                          iconSize,
                          iconPosition,
                          iconShape,
                          linkColor: linkColor.trim() || undefined,
                          fontSize: Number(fontSize) || 16,
                          height: Number(height) || 85,
                          externalLinkUrl: externalLinkUrl.trim() || undefined,
                          disclaimerText: disclaimerText.trim() || undefined,
                          enableDarkMode,
                          hideSources,
                          hideTooltip,
                          hideFeedbackButtons,
                          hideBottomNavigation,
                          showMessagesTabForAnonymous,
                          hideRefreshButton,
                          hideExpandButton,
                          hideHomePage,
                          rtl,
                          stayOnHomeIfNoThread,
                          requireTermsAcceptance,
                          supportEmail: supportEmail.trim() || undefined,
                          humanSupportEnabled,
                          emailConversationToVisitor,
                          gptModel,
                        },
                      }}
                      onLeadCaptured={(lead) => {
                        void addLead(lead).catch(() => {});
                      }}
                      onFeedbackSubmitted={async (payload) => {
                        if (payload.persistedToPublicFeedback || payload.vote !== 'down') {
                          return;
                        }
                        const normQ = normalizeQuestionForMatch(payload.userQuestion);
                        const alreadyExists = knowledgeSources.some((k) => {
                          if (k.agentId !== agent.id || !isCustomResponseItem(k)) return false;
                          const parsed = parseCustomResponseContent(k.content, k.sourceName);
                          return normalizeQuestionForMatch(parsed.question) === normQ;
                        });
                        if (alreadyExists) return;
                        await addWebsiteOrTextKnowledge({
                          agentId: agent.id,
                          sourceType: 'text',
                          sourceName: payload.userQuestion.slice(0, 200),
                          sourceUrl: 'qna://downvoted',
                          content: formatCustomResponseContent({
                            question: payload.userQuestion,
                            answer: '',
                            mode: 'exact',
                            originalBotReply: payload.assistantReply,
                          }),
                          processingStatus: 'queued',
                        }).catch(() => {});
                      }}
                      fallbackInteractContext={{
                        agentConfig: {
                          name: name || agent.name,
                          businessName: businessName || agent.businessName,
                          personality,
                          customInstructions,
                          personaId,
                          ...(personaId === 'custom' &&
                          (customPersonaName.trim() || customPersonaInstructions.trim())
                            ? {
                                customPersona: {
                                  name: customPersonaName.trim() || 'Custom Persona',
                                  tone: customPersonaTone.trim() || undefined,
                                  instructions: customPersonaInstructions.trim(),
                                },
                              }
                            : {}),
                          language,
                          websiteUrl,
                          gptModel,
                          fallbackMessage: fallbackMessage.trim() || undefined,
                          promptId,
                          humanSupportEnabled: Boolean(
                            humanSupportEnabled ||
                              initialCfg?.humanSupport?.showEscalationButtons
                          ),
                          escalationPolicy:
                            initialCfg?.humanSupport?.escalationPolicy,
                          leadCaptureEnabled: agent.leadCaptureEnabled,
                          bookingEnabled: Boolean(initialCfg?.leadCollection?.bookingEnabled),
                          bookingLink:
                            initialCfg?.leadCollection?.bookingLink ||
                            connectedCalendly?.schedulingUrl,
                          ...(connectedCalendly
                            ? {
                                calendlyContext: {
                                  sealedToken: connectedCalendly.sealedToken,
                                  eventTypeUri: connectedCalendly.eventTypeUri,
                                  eventTypeName: connectedCalendly.eventTypeName,
                                  eventTypeDuration: connectedCalendly.eventTypeDuration,
                                  schedulingUrl:
                                    connectedCalendly.schedulingUrl ||
                                    initialCfg?.leadCollection?.bookingLink,
                                },
                              }
                            : {}),
                        },
                        knowledgeItems: buildAgentKnowledgeItems(
                          knowledgeSources,
                          products,
                          agent.id
                        ),
                        actions: actions.filter((a) => a.agentId === agent.id),
                        widgets: widgets.filter((w) => w.agentId === agent.id),
                        preferLiveActions: true,
                        notificationEmails: [
                          ...(supportEmail.trim() ? [supportEmail.trim()] : []),
                          ...(initialCfg?.humanSupport?.escalationEmails || []),
                          ...(initialCfg?.leadCollection?.notificationEmails || []),
                          ...(user?.email ? [user.email] : []),
                          ...(firebaseUser?.email ? [firebaseUser.email] : []),
                        ].filter((v, idx, arr) => Boolean(v) && arr.indexOf(v) === idx),
                        workspaceMeta: {
                          workspaceId: agent.workspaceId,
                          workspaceOwnerId: agent.workspaceOwnerId,
                          agentName: name || agent.name,
                        },
                      }}
                    />
                  </div>
                </div>
              </div>
            </fieldset>
          </div>
        </div>

        {/* Video Tutorial Modal */}
        {tutorialOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/45 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tutorial-modal-title"
          >
            <div className="w-full max-w-xl rounded-2xl border border-gray-200 bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
                <h2
                  id="tutorial-modal-title"
                  className="text-lg font-bold text-gray-900"
                >
                  Chatbot Settings Walkthrough
                </h2>
                <button
                  type="button"
                  onClick={() => setTutorialOpen(false)}
                  aria-label="Close tutorial modal"
                  className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-4 p-6">
                <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-5">
                  <ol className="list-decimal space-y-2.5 pl-4 text-sm text-gray-700">
                    <li>
                      <strong>General &amp; Security:</strong> Restrict widget
                      embedding to your own domains with <em>Allowed Domains</em>, or
                      hide the launcher on specific routes with <em>Excluded Pages</em>.
                    </li>
                    <li>
                      <strong>Follow-Up Prompts &amp; Model:</strong> Choose between
                      GPT-4.1 Mini and GPT-4.1, and configure smart follow-up
                      suggestions or conversation message caps.
                    </li>
                    <li>
                      <strong>Chat Modes &amp; Personas:</strong> Switch between Chat
                      Modes, Localization, Personas, and Instructions tabs to customize
                      colors, greeting, voice profile, and system prompt.
                    </li>
                  </ol>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setTutorialOpen(false)}
                    className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
                  >
                    Got it
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    );
  }

  const defaultLangMeta =
    WIDGET_LANGUAGES.find((l) => l.code === multilingualDefault) ||
    WIDGET_LANGUAGES[0];

  const handleSelectDefaultLanguage = (nextDefault: string) => {
    setMultilingualDefault(nextDefault);
    setMultilingualSupported((prev) =>
      prev.includes(nextDefault) ? prev : [nextDefault, ...prev]
    );
  };

  const handleToggleSupportedLanguage = (code: string, checked: boolean) => {
    if (code === multilingualDefault) return;
    setMultilingualSupported((prev) =>
      checked
        ? Array.from(new Set([...prev, code]))
        : prev.filter((item) => item !== code)
    );
  };

  const updateLanguageOverride = (
    code: string,
    field: keyof MultilingualTextOverride,
    value: string
  ) => {
    setMultilingualOverrides((prev) => ({
      ...prev,
      [code]: {
        ...(prev[code] || {}),
        [field]: value,
      },
    }));
  };

  const locInputCls =
    'disabled:cursor-not-allowed disabled:opacity-50 block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600 bg-white';
  const locTextareaCls =
    'block w-full resize-y text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600 bg-white';
  const locSelectCls =
    'block w-full shadow-sm ring-1 ring-inset rounded-xl border-0 py-2 px-3 focus:ring-2 focus:ring-inset disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6 text-gray-900 ring-gray-300 focus:ring-blue-600 bg-white';

  return (
    <div className="isolate flex min-h-0 flex-1 flex-col bg-white">
      <main className="min-h-0 flex-1 overflow-y-auto bg-white">
        <div className="px-4 py-6 sm:px-6 sm:py-8">
          <div className="space-y-8">
            {/* Header Row */}
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <div className="inline-flex items-center gap-3">
                  <h1 className="text-3xl font-bold text-gray-900">{pageHeading}</h1>
                  <button
                    type="button"
                    onClick={() => setTutorialOpen(true)}
                    className="inline-flex items-center justify-center gap-1.5 bg-blue-50 text-sm font-semibold text-blue-700 ring-1 ring-inset ring-blue-200 transition-all duration-150 rounded-lg px-2.5 py-1.5 hover:bg-blue-700 hover:text-white hover:ring-blue-700"
                  >
                    <svg
                      aria-hidden="true"
                      className="h-5 w-5 -ml-0.5"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="currentColor"
                      viewBox="0 0 256 256"
                    >
                      <path d="M128,24A104,104,0,1,0,232,128,104.13,104.13,0,0,0,128,24Zm36.44,110.66-48,32A8.05,8.05,0,0,1,112,168a8,8,0,0,1-8-8V96a8,8,0,0,1,12.44-6.66l48,32a8,8,0,0,1,0,13.32Z" />
                    </svg>
                    Watch Video Tutorial
                  </button>
                </div>
              </div>
            </div>

            {/* Horizontal Tabs */}
            {!forcedSubTab && (
              <div className="mt-6 border-b border-gray-200">
                <nav
                  className="-mb-px flex w-full space-x-6 overflow-x-auto"
                  aria-label="Tabs"
                >
                  {tabs.map((tab) => {
                    const active = activeSubTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSubTab(tab.id)}
                        aria-current={active ? 'page' : undefined}
                        className={`whitespace-nowrap border-b-2 px-1 py-4 text-sm font-medium transition-colors ${
                          active
                            ? 'border-blue-600 text-blue-600'
                            : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </nav>
              </div>
            )}

            {activeSubTab === 'blocked-visitors' && (
              <div className="lg:grid lg:grid-cols-3 lg:items-start lg:gap-12 xl:gap-16">
                <div className="lg:sticky lg:top-8">
                  <h2 className="text-xl font-bold text-gray-900">Blocked visitors</h2>
                  <p className="mt-2 text-sm font-normal text-gray-500">
                    Manage IP addresses and visitor identifiers blocked from chatting with this bot.
                  </p>
                </div>
                <div className="mt-6 space-y-6 lg:col-span-2 lg:mt-0">
                  <form onSubmit={handleAddBlockedIp} className="flex flex-col gap-3 sm:flex-row">
                    <input
                      type="text"
                      value={blockedIpDraft}
                      onChange={(e) => setBlockedIpDraft(e.target.value)}
                      placeholder="Enter IP address or visitor key (e.g. 203.0.113.42)"
                      aria-label="IP address or visitor key to block"
                      className={`${locInputCls} flex-1`}
                    />
                    <button
                      type="submit"
                      disabled={updatingBlockedIps || !blockedIpDraft.trim()}
                      className="inline-flex shrink-0 items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Block visitor
                    </button>
                  </form>

                  {blockedIpsList.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50/70 p-8 text-center">
                      <p className="text-sm font-medium text-gray-900">
                        No blocked visitors
                      </p>
                      <p className="mt-1 text-sm text-gray-500">
                        Visitors you block from the Inbox or add above will appear here.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                      <ul className="divide-y divide-gray-200">
                        {blockedIpsList.map((entry) => (
                          <li
                            key={entry}
                            className="flex items-center justify-between gap-4 px-4 py-3 sm:px-5"
                          >
                            <span className="min-w-0 truncate font-mono text-sm text-gray-900">
                              {entry}
                            </span>
                            <button
                              type="button"
                              disabled={updatingBlockedIps}
                              onClick={() =>
                                void handleUpdateBlockedIps(
                                  blockedIpsList.filter((item) => item !== entry),
                                  'Visitor unblocked'
                                )
                              }
                              className="shrink-0 text-sm font-semibold text-red-600 transition-colors hover:text-red-500 disabled:opacity-50"
                            >
                              Unblock
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeSubTab === 'localization' && (
              <form
                id="settings-form"
                onSubmit={handleSave}
                aria-busy={saving}
                className="space-y-8"
              >
                {/* Languages (Multilingual) Section */}
                <div className="lg:grid lg:grid-cols-3 lg:items-start lg:gap-12 xl:gap-16">
                  <div className="lg:sticky lg:top-8">
                    <h2 className="text-xl font-bold text-gray-900">Languages</h2>
                    <p className="text-sm font-normal text-gray-500 mt-2">
                      The widget shows each visitor the language they pick in its menu. Until they pick one, it shows the language of the page they are on, or of their browser, when it is one you turn on here. Other visitors see your own texts.
                    </p>
                    <p className="text-sm font-normal text-gray-500 mt-2">
                      If your website marks every page as English, Spanish pages open the widget in English too. Set each page&apos;s language in your website builder: screen readers need it as well.
                    </p>
                  </div>
                  <fieldset disabled={saving} className="mt-6 lg:col-span-2 lg:mt-0">
                    <div className="space-y-8">
                      <input
                        type="hidden"
                        name="multilingual.unsavedDefault"
                        value={multilingualDefault}
                      />
                      <div>
                        <div className="flex justify-between">
                          <label
                            htmlFor="multilingual.default"
                            className="text-sm font-semibold text-gray-700"
                          >
                            Language of your texts
                          </label>
                        </div>
                        <div className="mt-2 relative">
                          <select
                            className={locSelectCls}
                            name="multilingual.default"
                            id="multilingual.default"
                            aria-label="Language of your texts"
                            value={multilingualDefault}
                            onChange={(e) => handleSelectDefaultLanguage(e.target.value)}
                          >
                            <option disabled value="">
                              Select Language of your texts
                            </option>
                            {WIDGET_LANGUAGES.map((lang) => (
                              <option key={lang.code} value={lang.code}>
                                {lang.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <p className="text-sm leading-6 text-gray-600 mt-2">
                          The language you wrote your tooltip, welcome message and other texts in.
                        </p>
                      </div>

                      <fieldset>
                        <legend className="block text-sm font-medium leading-6 text-gray-900">
                          Languages the widget speaks
                        </legend>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-2 sm:grid-cols-3">
                          {WIDGET_LANGUAGES.map((lang) => {
                            const isDefault = lang.code === multilingualDefault;
                            const isChecked =
                              isDefault || multilingualSupported.includes(lang.code);
                            return (
                              <label
                                key={lang.code}
                                lang={lang.code}
                                className="flex items-center gap-2 text-sm text-gray-700"
                              >
                                <input
                                  type="checkbox"
                                  name="multilingual.supported"
                                  disabled={isDefault}
                                  checked={isChecked}
                                  onChange={(e) =>
                                    handleToggleSupportedLanguage(
                                      lang.code,
                                      e.target.checked
                                    )
                                  }
                                  className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-600"
                                  value={lang.code}
                                />
                                {lang.label}
                              </label>
                            );
                          })}
                        </div>
                      </fieldset>

                      {WIDGET_LANGUAGES.filter(
                        (lang) =>
                          lang.code === multilingualDefault ||
                          multilingualSupported.includes(lang.code)
                      ).map((lang) => {
                        const isDefault = lang.code === multilingualDefault;
                        const entry = multilingualOverrides[lang.code] || {};
                        const fallbackLen = (entry.fallbackMessage || '').length;
                        return (
                          <section
                            key={lang.code}
                            hidden={isDefault}
                            aria-labelledby={`widget-language-${lang.code}`}
                            className="space-y-5 rounded-lg border border-gray-200 p-4"
                          >
                            <h3
                              id={`widget-language-${lang.code}`}
                              lang={lang.code}
                              className="text-base font-semibold text-gray-900"
                            >
                              {lang.label}
                            </h3>
                            <p className="text-sm text-gray-500 -mt-3">
                              An empty field shows your {defaultLangMeta.label} text.
                            </p>
                            <fieldset disabled={isDefault || saving} className="space-y-5">
                              <div>
                                <div className="flex justify-between">
                                  <label
                                    htmlFor={`multilingual.${lang.code}.tooltip`}
                                    className="block text-sm font-medium leading-6 text-gray-900"
                                  >
                                    Tooltip
                                  </label>
                                </div>
                                <div className="mt-2">
                                  <input
                                    className={locInputCls}
                                    name={`multilingual.${lang.code}.tooltip`}
                                    id={`multilingual.${lang.code}.tooltip`}
                                    aria-label="Tooltip"
                                    type="text"
                                    lang={lang.code}
                                    dir={lang.rtl ? 'rtl' : undefined}
                                    placeholder={tooltip || ''}
                                    value={entry.tooltip || ''}
                                    onChange={(e) =>
                                      updateLanguageOverride(
                                        lang.code,
                                        'tooltip',
                                        e.target.value
                                      )
                                    }
                                  />
                                </div>
                              </div>

                              <div>
                                <div className="flex justify-between">
                                  <label
                                    htmlFor={`multilingual.${lang.code}.welcomeMessage`}
                                    className="block text-sm font-medium leading-6 text-gray-900"
                                  >
                                    Welcome message
                                  </label>
                                </div>
                                <div className="mt-2">
                                  <textarea
                                    className={locTextareaCls}
                                    name={`multilingual.${lang.code}.welcomeMessage`}
                                    id={`multilingual.${lang.code}.welcomeMessage`}
                                    aria-label="Welcome message"
                                    rows={3}
                                    lang={lang.code}
                                    dir={lang.rtl ? 'rtl' : undefined}
                                    placeholder={
                                      welcomeMessage || 'Hello! How can I assist you today?'
                                    }
                                    value={entry.welcomeMessage || ''}
                                    onChange={(e) =>
                                      updateLanguageOverride(
                                        lang.code,
                                        'welcomeMessage',
                                        e.target.value
                                      )
                                    }
                                  />
                                </div>
                              </div>

                              <div>
                                <div className="flex justify-between">
                                  <label
                                    htmlFor={`multilingual.${lang.code}.placeholderText`}
                                    className="block text-sm font-medium leading-6 text-gray-900"
                                  >
                                    Input placeholder
                                  </label>
                                </div>
                                <div className="mt-2">
                                  <input
                                    className={locInputCls}
                                    name={`multilingual.${lang.code}.placeholderText`}
                                    id={`multilingual.${lang.code}.placeholderText`}
                                    aria-label="Input placeholder"
                                    type="text"
                                    lang={lang.code}
                                    dir={lang.rtl ? 'rtl' : undefined}
                                    placeholder={placeholderText || 'Ask me anything...'}
                                    value={entry.placeholderText || ''}
                                    onChange={(e) =>
                                      updateLanguageOverride(
                                        lang.code,
                                        'placeholderText',
                                        e.target.value
                                      )
                                    }
                                  />
                                </div>
                              </div>

                              <div>
                                <div className="flex justify-between">
                                  <label
                                    htmlFor={`multilingual.${lang.code}.fallbackMessage`}
                                    className="block text-sm font-medium leading-6 text-gray-900"
                                  >
                                    Fallback message
                                  </label>
                                </div>
                                <div className="mt-2">
                                  <textarea
                                    className={locTextareaCls}
                                    name={`multilingual.${lang.code}.fallbackMessage`}
                                    id={`multilingual.${lang.code}.fallbackMessage`}
                                    aria-label="Fallback message"
                                    aria-describedby={`multilingual.${lang.code}.fallbackMessage-length`}
                                    rows={3}
                                    lang={lang.code}
                                    dir={lang.rtl ? 'rtl' : undefined}
                                    placeholder={
                                      fallbackMessage ||
                                      "I'm sorry, I don't have enough information to answer your question, but I'm happy to assist with any other questions you may have."
                                    }
                                    value={entry.fallbackMessage || ''}
                                    onChange={(e) =>
                                      updateLanguageOverride(
                                        lang.code,
                                        'fallbackMessage',
                                        e.target.value
                                      )
                                    }
                                  />
                                </div>
                                <p
                                  id={`multilingual.${lang.code}.fallbackMessage-length`}
                                  aria-live="polite"
                                  className="sr-only"
                                >
                                  {fallbackLen > 0 ? `${fallbackLen} characters` : ''}
                                </p>
                              </div>
                            </fieldset>
                          </section>
                        );
                      })}
                    </div>
                  </fieldset>
                </div>

                <hr className="border-gray-200" />

                {/* Language (Timestamp language) Section */}
                <div className="lg:grid lg:grid-cols-3 lg:items-start lg:gap-12 xl:gap-16">
                  <div className="lg:sticky lg:top-8">
                    <h2 className="text-xl font-bold text-gray-900">Language</h2>
                    <p className="text-sm font-normal text-gray-500 mt-2">
                      The language for text the widget writes itself — the relative timestamps under each message (&quot;just now&quot;, &quot;2 minutes ago&quot;). Every other widget string is set in the sections below.
                    </p>
                  </div>
                  <fieldset disabled={saving} className="mt-6 lg:col-span-2 lg:mt-0">
                    <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <div className="flex justify-between">
                          <label htmlFor="locale" className="text-sm font-semibold text-gray-700">
                            Timestamp language
                          </label>
                        </div>
                        <div className="mt-2 relative">
                          <select
                            className={locSelectCls}
                            name="locale"
                            id="locale"
                            aria-label="Timestamp language"
                            value={locale}
                            onChange={(e) => setLocale(e.target.value)}
                          >
                            <option disabled value="">
                              Select Timestamp language
                            </option>
                            {TIMESTAMP_LOCALES.map((item) => (
                              <option key={item.value} value={item.value}>
                                {item.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  </fieldset>
                </div>

                <hr className="border-gray-200" />

                {/* Home Section */}
                <div className="lg:grid lg:grid-cols-3 lg:items-start lg:gap-12 xl:gap-16">
                  <div className="lg:sticky lg:top-8">
                    <h2 className="text-xl font-bold text-gray-900">Home</h2>
                    <p className="text-sm font-normal text-gray-500 mt-2">
                      Your home screen settings
                    </p>
                  </div>
                  <fieldset disabled={saving} className="mt-6 lg:col-span-2 lg:mt-0">
                    <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <div className="flex justify-between"><label htmlFor="chatHome.home" className="block text-sm font-medium leading-6 text-gray-900">Home</label></div>
                        <div className="mt-2"><input className={locInputCls} name="chatHome.home" id="chatHome.home" aria-label="Home" type="text" placeholder="Home" value={chatHomeHome} onChange={(e) => setChatHomeHome(e.target.value)} /></div>
                      </div>
                      <div className="sm:col-span-2">
                        <div className="flex justify-between"><label htmlFor="chatHome.addDetails" className="block text-sm font-medium leading-6 text-gray-900">Add details</label></div>
                        <div className="mt-2"><input className={locInputCls} name="chatHome.addDetails" id="chatHome.addDetails" aria-label="Add details" type="text" placeholder="Add details" value={chatHomeAddDetails} onChange={(e) => setChatHomeAddDetails(e.target.value)} /></div>
                      </div>
                      <div className="sm:col-span-2">
                        <div className="flex justify-between"><label htmlFor="chatHome.startConversation" className="block text-sm font-medium leading-6 text-gray-900">Start a conversation</label></div>
                        <div className="mt-2"><input className={locInputCls} name="chatHome.startConversation" id="chatHome.startConversation" aria-label="Start a conversation" type="text" placeholder="Start a conversation" value={chatHomeStartConversation} onChange={(e) => setChatHomeStartConversation(e.target.value)} /></div>
                      </div>
                      <div className="sm:col-span-2">
                        <div className="flex justify-between"><label htmlFor="chatHome.starting" className="block text-sm font-medium leading-6 text-gray-900">Starting...</label></div>
                        <div className="mt-2"><input className={locInputCls} name="chatHome.starting" id="chatHome.starting" aria-label="Starting..." type="text" placeholder="Starting..." value={chatHomeStarting} onChange={(e) => setChatHomeStarting(e.target.value)} /></div>
                      </div>
                    </div>
                  </fieldset>
                </div>

                <hr className="border-gray-200" />

                {/* Messages Section */}
                <div className="lg:grid lg:grid-cols-3 lg:items-start lg:gap-12 xl:gap-16">
                  <div className="lg:sticky lg:top-8">
                    <h2 className="text-xl font-bold text-gray-900">Messages</h2>
                    <p className="text-sm font-normal text-gray-500 mt-2">
                      Your messages screen settings
                    </p>
                  </div>
                  <fieldset disabled={saving} className="mt-6 lg:col-span-2 lg:mt-0">
                    <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2">
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessages.messages" className="block text-sm font-medium leading-6 text-gray-900">Messages</label></div><div className="mt-2"><input className={locInputCls} name="chatMessages.messages" id="chatMessages.messages" aria-label="Messages" type="text" placeholder="Messages" value={chatMessagesMessages} onChange={(e) => setChatMessagesMessages(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessages.noMessages" className="block text-sm font-medium leading-6 text-gray-900">No Messages</label></div><div className="mt-2"><input className={locInputCls} name="chatMessages.noMessages" id="chatMessages.noMessages" aria-label="No Messages" type="text" placeholder="No Messages" value={chatMessagesNoMessages} onChange={(e) => setChatMessagesNoMessages(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessages.historyShowsUpHere" className="block text-sm font-medium leading-6 text-gray-900">Your conversation history shows up here.</label></div><div className="mt-2"><input className={locInputCls} name="chatMessages.historyShowsUpHere" id="chatMessages.historyShowsUpHere" aria-label="Your conversation history shows up here." type="text" placeholder="Your conversation history shows up here." value={chatMessagesHistoryShowsUpHere} onChange={(e) => setChatMessagesHistoryShowsUpHere(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessages.verifyEmail" className="block text-sm font-medium leading-6 text-gray-900">Verify your email</label></div><div className="mt-2"><input className={locInputCls} name="chatMessages.verifyEmail" id="chatMessages.verifyEmail" aria-label="Verify your email" type="text" placeholder="Verify your email" value={chatMessagesVerifyEmail} onChange={(e) => setChatMessagesVerifyEmail(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessages.startConversation" className="block text-sm font-medium leading-6 text-gray-900">Start a conversation</label></div><div className="mt-2"><input className={locInputCls} name="chatMessages.startConversation" id="chatMessages.startConversation" aria-label="Start a conversation" type="text" placeholder="Start a conversation" value={chatMessagesStartConversation} onChange={(e) => setChatMessagesStartConversation(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessages.starting" className="block text-sm font-medium leading-6 text-gray-900">Starting...</label></div><div className="mt-2"><input className={locInputCls} name="chatMessages.starting" id="chatMessages.starting" aria-label="Starting..." type="text" placeholder="Starting..." value={chatMessagesStarting} onChange={(e) => setChatMessagesStarting(e.target.value)} /></div></div>
                    </div>
                  </fieldset>
                </div>

                <hr className="border-gray-200" />

                {/* Message Section */}
                <div className="lg:grid lg:grid-cols-3 lg:items-start lg:gap-12 xl:gap-16">
                  <div className="lg:sticky lg:top-8">
                    <h2 className="text-xl font-bold text-gray-900">Message</h2>
                    <p className="text-sm font-normal text-gray-500 mt-2">
                      Your individual conversation settings
                    </p>
                  </div>
                  <fieldset disabled={saving} className="mt-6 lg:col-span-2 lg:mt-0">
                    <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2">
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessage.botName" className="block text-sm font-medium leading-6 text-gray-900">Bot</label></div><div className="mt-2"><input className={locInputCls} name="chatMessage.botName" id="chatMessage.botName" aria-label="Bot" type="text" placeholder="Bot" value={chatMessageBotName} onChange={(e) => setChatMessageBotName(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessage.yourName" className="block text-sm font-medium leading-6 text-gray-900">You</label></div><div className="mt-2"><input className={locInputCls} name="chatMessage.yourName" id="chatMessage.yourName" aria-label="You" type="text" placeholder="You" value={chatMessageYourName} onChange={(e) => setChatMessageYourName(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessage.agentName" className="block text-sm font-medium leading-6 text-gray-900">Agent</label></div><div className="mt-2"><input className={locInputCls} name="chatMessage.agentName" id="chatMessage.agentName" aria-label="Agent" type="text" placeholder="Agent" value={chatMessageAgentName} onChange={(e) => setChatMessageAgentName(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessage.escalationHeading" className="block text-sm font-medium leading-6 text-gray-900">Are you sure you want to escalate the chat to human support?</label></div><div className="mt-2"><input className={locInputCls} name="chatMessage.escalationHeading" id="chatMessage.escalationHeading" aria-label="Are you sure you want to escalate the chat to human support?" type="text" placeholder="Are you sure you want to escalate the chat to human support?" value={chatMessageEscalationHeading} onChange={(e) => setChatMessageEscalationHeading(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessage.escalationSubHeading" className="block text-sm font-medium leading-6 text-gray-900">This conversation will be shared with the human support and they will get back to you as soon as they can.</label></div><div className="mt-2"><input className={locInputCls} name="chatMessage.escalationSubHeading" id="chatMessage.escalationSubHeading" aria-label="This conversation will be shared with the human support and they will get back to you as soon as they can." type="text" placeholder="This conversation will be shared with the human support and they will get back to you as soon as they can." value={chatMessageEscalationSubHeading} onChange={(e) => setChatMessageEscalationSubHeading(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessage.yesContinue" className="block text-sm font-medium leading-6 text-gray-900">Yes, continue</label></div><div className="mt-2"><input className={locInputCls} name="chatMessage.yesContinue" id="chatMessage.yesContinue" aria-label="Yes, continue" type="text" placeholder="Yes, continue" value={chatMessageYesContinue} onChange={(e) => setChatMessageYesContinue(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessage.cancel" className="block text-sm font-medium leading-6 text-gray-900">Cancel</label></div><div className="mt-2"><input className={locInputCls} name="chatMessage.cancel" id="chatMessage.cancel" aria-label="Cancel" type="text" placeholder="Cancel" value={chatMessageCancel} onChange={(e) => setChatMessageCancel(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessage.conversationEscalated" className="block text-sm font-medium leading-6 text-gray-900">👨‍💼 Conversation changed to human mode</label></div><div className="mt-2"><input className={locInputCls} name="chatMessage.conversationEscalated" id="chatMessage.conversationEscalated" aria-label="👨‍💼 Conversation changed to human mode" type="text" placeholder="👨‍💼 Conversation changed to human mode" value={chatMessageConversationEscalated} onChange={(e) => setChatMessageConversationEscalated(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessage.startNewConversation" className="block text-sm font-medium leading-6 text-gray-900">Start a new conversation</label></div><div className="mt-2"><input className={locInputCls} name="chatMessage.startNewConversation" id="chatMessage.startNewConversation" aria-label="Start a new conversation" type="text" placeholder="Start a new conversation" value={chatMessageStartNewConversation} onChange={(e) => setChatMessageStartNewConversation(e.target.value)} /></div><p className="text-sm leading-6 text-gray-600 mt-2">Shown when users reach the message limit per conversation</p></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessage.maxMessagesReached" className="block text-sm font-medium leading-6 text-gray-900">Maximum messages reached</label></div><div className="mt-2"><input className={locInputCls} name="chatMessage.maxMessagesReached" id="chatMessage.maxMessagesReached" aria-label="Maximum messages reached" type="text" placeholder="You've reached the maximum number of messages for this conversation." value={chatMessageMaxMessagesReached} onChange={(e) => setChatMessageMaxMessagesReached(e.target.value)} /></div><p className="text-sm leading-6 text-gray-600 mt-2">Message shown when users reach the conversation limit</p></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessage.continueWithAI" className="block text-sm font-medium leading-6 text-gray-900">Continue with AI</label></div><div className="mt-2"><input className={locInputCls} name="chatMessage.continueWithAI" id="chatMessage.continueWithAI" aria-label="Continue with AI" type="text" placeholder="🤖 Continue with AI" value={chatMessageContinueWithAI} onChange={(e) => setChatMessageContinueWithAI(e.target.value)} /></div><p className="text-sm leading-6 text-gray-600 mt-2">Button text to switch back to AI mode after human escalation</p></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessage.noReplyYet" className="block text-sm font-medium leading-6 text-gray-900">No reply yet</label></div><div className="mt-2"><input className={locInputCls} name="chatMessage.noReplyYet" id="chatMessage.noReplyYet" aria-label="No reply yet" type="text" placeholder="No one has replied yet." value={chatMessageNoReplyYet} onChange={(e) => setChatMessageNoReplyYet(e.target.value)} /></div><p className="text-sm leading-6 text-gray-600 mt-2">Shown above Continue with AI when a visitor writes again after a hand-off that no one from the team has answered</p></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessage.switchedToAI" className="block text-sm font-medium leading-6 text-gray-900">Switched to AI</label></div><div className="mt-2"><input className={locInputCls} name="chatMessage.switchedToAI" id="chatMessage.switchedToAI" aria-label="Switched to AI" type="text" placeholder="🤖 Conversation has been switched back to AI mode" value={chatMessageSwitchedToAI} onChange={(e) => setChatMessageSwitchedToAI(e.target.value)} /></div><p className="text-sm leading-6 text-gray-600 mt-2">System message when conversation switches back to AI</p></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessage.chatDisabled" className="block text-sm font-medium leading-6 text-gray-900">Chat disabled</label></div><div className="mt-2"><input className={locInputCls} name="chatMessage.chatDisabled" id="chatMessage.chatDisabled" aria-label="Chat disabled" type="text" placeholder="The chat is temporarily disabled. We will get back up as soon as possible." value={chatMessageChatDisabled} onChange={(e) => setChatMessageChatDisabled(e.target.value)} /></div><p className="text-sm leading-6 text-gray-600 mt-2">Message shown when the chat is temporarily unavailable</p></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessage.leadCollected" className="block text-sm font-medium leading-6 text-gray-900">Lead collected</label></div><div className="mt-2"><input className={locInputCls} name="chatMessage.leadCollected" id="chatMessage.leadCollected" aria-label="Lead collected" type="text" placeholder="📋 Lead information collected successfully" value={chatMessageLeadCollected} onChange={(e) => setChatMessageLeadCollected(e.target.value)} /></div><p className="text-sm leading-6 text-gray-600 mt-2">System message after lead information is collected</p></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessage.scheduleAppointment" className="block text-sm font-medium leading-6 text-gray-900">Schedule appointment</label></div><div className="mt-2"><input className={locInputCls} name="chatMessage.scheduleAppointment" id="chatMessage.scheduleAppointment" aria-label="Schedule appointment" type="text" placeholder="Schedule Your Appointment" value={chatMessageScheduleAppointment} onChange={(e) => setChatMessageScheduleAppointment(e.target.value)} /></div><p className="text-sm leading-6 text-gray-600 mt-2">Heading for the booking embed after lead form submission</p></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessage.bookInNewTab" className="block text-sm font-medium leading-6 text-gray-900">Book in new tab</label></div><div className="mt-2"><input className={locInputCls} name="chatMessage.bookInNewTab" id="chatMessage.bookInNewTab" aria-label="Book in new tab" type="text" placeholder="You can also visit {link} to book in a new tab" value={chatMessageBookInNewTab} onChange={(e) => setChatMessageBookInNewTab(e.target.value)} /></div><p className="text-sm leading-6 text-gray-600 mt-2">Text below booking embed. Use &#123;link&#125; as placeholder for the booking link</p></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessage.refreshingChat" className="block text-sm font-medium leading-6 text-gray-900">Refreshing the chat</label></div><div className="mt-2"><input className={locInputCls} name="chatMessage.refreshingChat" id="chatMessage.refreshingChat" aria-label="Refreshing the chat" type="text" placeholder="Refreshing the chat!" value={chatMessageRefreshingChat} onChange={(e) => setChatMessageRefreshingChat(e.target.value)} /></div><p className="text-sm leading-6 text-gray-600 mt-2">Toast notification when chat is refreshed</p></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessage.completeFormAbove" className="block text-sm font-medium leading-6 text-gray-900">Complete form above</label></div><div className="mt-2"><input className={locInputCls} name="chatMessage.completeFormAbove" id="chatMessage.completeFormAbove" aria-label="Complete form above" type="text" placeholder="Please complete the form above" value={chatMessageCompleteFormAbove} onChange={(e) => setChatMessageCompleteFormAbove(e.target.value)} /></div><p className="text-sm leading-6 text-gray-600 mt-2">Toast notification when trying to send a message while lead form is active</p></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessage.acceptTerms" className="block text-sm font-medium leading-6 text-gray-900">Accept terms</label></div><div className="mt-2"><input className={locInputCls} name="chatMessage.acceptTerms" id="chatMessage.acceptTerms" aria-label="Accept terms" type="text" placeholder="Please accept the terms to continue" value={chatMessageAcceptTerms} onChange={(e) => setChatMessageAcceptTerms(e.target.value)} /></div><p className="text-sm leading-6 text-gray-600 mt-2">Toast notification when terms are not accepted</p></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessage.confirmHuman" className="block text-sm font-medium leading-6 text-gray-900">Confirm you are human</label></div><div className="mt-2"><input className={locInputCls} name="chatMessage.confirmHuman" id="chatMessage.confirmHuman" aria-label="Confirm you are human" type="text" placeholder="Please confirm you are human to send your message" value={chatMessageConfirmHuman} onChange={(e) => setChatMessageConfirmHuman(e.target.value)} /></div><p className="text-sm leading-6 text-gray-600 mt-2">Beside the human check while a message waits for it</p></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessage.agreeToTerms" className="block text-sm font-medium leading-6 text-gray-900">Agree to terms</label></div><div className="mt-2"><input className={locInputCls} name="chatMessage.agreeToTerms" id="chatMessage.agreeToTerms" aria-label="Agree to terms" type="text" placeholder="I agree to the Terms and Conditions" value={chatMessageAgreeToTerms} onChange={(e) => setChatMessageAgreeToTerms(e.target.value)} /></div><p className="text-sm leading-6 text-gray-600 mt-2">Beside the terms checkbox when the Appearance page has no Terms Text</p></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessage.scrollToLatest" className="block text-sm font-medium leading-6 text-gray-900">Scroll to latest messages</label></div><div className="mt-2"><input className={locInputCls} name="chatMessage.scrollToLatest" id="chatMessage.scrollToLatest" aria-label="Scroll to latest messages" type="text" placeholder="Scroll to latest messages" value={chatMessageScrollToLatest} onChange={(e) => setChatMessageScrollToLatest(e.target.value)} /></div><p className="text-sm leading-6 text-gray-600 mt-2">Screen-reader label of the arrow button that appears when new messages are below the visible area</p></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatMessage.aiDisclosure" className="block text-sm font-medium leading-6 text-gray-900">AI disclosure</label></div><div className="mt-2"><input className={locInputCls} name="chatMessage.aiDisclosure" id="chatMessage.aiDisclosure" aria-label="AI disclosure" type="text" placeholder="Responses are AI-generated" value={chatMessageAiDisclosure} onChange={(e) => setChatMessageAiDisclosure(e.target.value)} /></div><p className="text-sm leading-6 text-gray-600 mt-2">The line under the chat that tells visitors the answers come from AI. It always shows; leave this empty to use the default</p></div>
                    </div>
                  </fieldset>
                </div>

                <hr className="border-gray-200" />

                {/* Top Menu Section */}
                <div className="lg:grid lg:grid-cols-3 lg:items-start lg:gap-12 xl:gap-16">
                  <div className="lg:sticky lg:top-8">
                    <h2 className="text-xl font-bold text-gray-900">Top Menu</h2>
                    <p className="text-sm font-normal text-gray-500 mt-2">
                      Your top menu settings
                    </p>
                  </div>
                  <fieldset disabled={saving} className="mt-6 lg:col-span-2 lg:mt-0">
                    <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2">
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatTopMenu.connected" className="block text-sm font-medium leading-6 text-gray-900">Connected</label></div><div className="mt-2"><input className={locInputCls} name="chatTopMenu.connected" id="chatTopMenu.connected" aria-label="Connected" type="text" placeholder="Connected" value={chatTopMenuConnected} onChange={(e) => setChatTopMenuConnected(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatTopMenu.disconnected" className="block text-sm font-medium leading-6 text-gray-900">Disconnected</label></div><div className="mt-2"><input className={locInputCls} name="chatTopMenu.disconnected" id="chatTopMenu.disconnected" aria-label="Disconnected" type="text" placeholder="Disconnected" value={chatTopMenuDisconnected} onChange={(e) => setChatTopMenuDisconnected(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatTopMenu.connecting" className="block text-sm font-medium leading-6 text-gray-900">Connecting...</label></div><div className="mt-2"><input className={locInputCls} name="chatTopMenu.connecting" id="chatTopMenu.connecting" aria-label="Connecting..." type="text" placeholder="Connecting..." value={chatTopMenuConnecting} onChange={(e) => setChatTopMenuConnecting(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatTopMenu.disconnecting" className="block text-sm font-medium leading-6 text-gray-900">Disconnecting...</label></div><div className="mt-2"><input className={locInputCls} name="chatTopMenu.disconnecting" id="chatTopMenu.disconnecting" aria-label="Disconnecting..." type="text" placeholder="Disconnecting..." value={chatTopMenuDisconnecting} onChange={(e) => setChatTopMenuDisconnecting(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatTopMenu.reconnect" className="block text-sm font-medium leading-6 text-gray-900">Reconnect</label></div><div className="mt-2"><input className={locInputCls} name="chatTopMenu.reconnect" id="chatTopMenu.reconnect" aria-label="Reconnect" type="text" placeholder="Reconnect" value={chatTopMenuReconnect} onChange={(e) => setChatTopMenuReconnect(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatTopMenu.refreshChat" className="block text-sm font-medium leading-6 text-gray-900">Refresh chat</label></div><div className="mt-2"><input className={locInputCls} name="chatTopMenu.refreshChat" id="chatTopMenu.refreshChat" aria-label="Refresh chat" type="text" placeholder="Refresh chat" value={chatTopMenuRefreshChat} onChange={(e) => setChatTopMenuRefreshChat(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatTopMenu.download" className="block text-sm font-medium leading-6 text-gray-900">Download</label></div><div className="mt-2"><input className={locInputCls} name="chatTopMenu.download" id="chatTopMenu.download" aria-label="Download" type="text" placeholder="Download" value={chatTopMenuDownload} onChange={(e) => setChatTopMenuDownload(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatTopMenu.messages" className="block text-sm font-medium leading-6 text-gray-900">Messages</label></div><div className="mt-2"><input className={locInputCls} name="chatTopMenu.messages" id="chatTopMenu.messages" aria-label="Messages" type="text" placeholder="Messages" value={chatTopMenuMessages} onChange={(e) => setChatTopMenuMessages(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatTopMenu.account" className="block text-sm font-medium leading-6 text-gray-900">Account</label></div><div className="mt-2"><input className={locInputCls} name="chatTopMenu.account" id="chatTopMenu.account" aria-label="Account" type="text" placeholder="Account" value={chatTopMenuAccount} onChange={(e) => setChatTopMenuAccount(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatTopMenu.markAllAsRead" className="block text-sm font-medium leading-6 text-gray-900">Mark all as read</label></div><div className="mt-2"><input className={locInputCls} name="chatTopMenu.markAllAsRead" id="chatTopMenu.markAllAsRead" aria-label="Mark all as read" type="text" placeholder="Mark all as read" value={chatTopMenuMarkAllAsRead} onChange={(e) => setChatTopMenuMarkAllAsRead(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatTopMenu.language" className="block text-sm font-medium leading-6 text-gray-900">Language</label></div><div className="mt-2"><input className={locInputCls} name="chatTopMenu.language" id="chatTopMenu.language" aria-label="Language" type="text" placeholder="Language" value={chatTopMenuLanguage} onChange={(e) => setChatTopMenuLanguage(e.target.value)} /></div><p className="text-sm leading-6 text-gray-600 mt-2">The language menu, when the widget speaks more than one language</p></div>
                    </div>
                  </fieldset>
                </div>

                <hr className="border-gray-200" />

                {/* Account Section */}
                <div className="lg:grid lg:grid-cols-3 lg:items-start lg:gap-12 xl:gap-16">
                  <div className="lg:sticky lg:top-8">
                    <h2 className="text-xl font-bold text-gray-900">Account</h2>
                    <p className="text-sm font-normal text-gray-500 mt-2">
                      Your account screen settings
                    </p>
                  </div>
                  <fieldset disabled={saving} className="mt-6 lg:col-span-2 lg:mt-0">
                    <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2">
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatAccount.account" className="block text-sm font-medium leading-6 text-gray-900">Account</label></div><div className="mt-2"><input className={locInputCls} name="chatAccount.account" id="chatAccount.account" aria-label="Account" type="text" placeholder="Account" value={chatAccountAccount} onChange={(e) => setChatAccountAccount(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatAccount.verifyEmail" className="block text-sm font-medium leading-6 text-gray-900">Verify your email</label></div><div className="mt-2"><input className={locInputCls} name="chatAccount.verifyEmail" id="chatAccount.verifyEmail" aria-label="Verify your email" type="text" placeholder="Verify your email" value={chatAccountVerifyEmail} onChange={(e) => setChatAccountVerifyEmail(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatAccount.loginToSeeHistory" className="block text-sm font-medium leading-6 text-gray-900">Verify your email so our team can reply to you by email.</label></div><div className="mt-2"><input className={locInputCls} name="chatAccount.loginToSeeHistory" id="chatAccount.loginToSeeHistory" aria-label="Verify your email so our team can reply to you by email." type="text" placeholder="Verify your email so our team can reply to you by email." value={chatAccountLoginToSeeHistory} onChange={(e) => setChatAccountLoginToSeeHistory(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatAccount.emailLabel" className="block text-sm font-medium leading-6 text-gray-900">Email</label></div><div className="mt-2"><input className={locInputCls} name="chatAccount.emailLabel" id="chatAccount.emailLabel" aria-label="Email" type="text" placeholder="Email" value={chatAccountEmailLabel} onChange={(e) => setChatAccountEmailLabel(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatAccount.nameLabel" className="block text-sm font-medium leading-6 text-gray-900">Name</label></div><div className="mt-2"><input className={locInputCls} name="chatAccount.nameLabel" id="chatAccount.nameLabel" aria-label="Name" type="text" placeholder="Name" value={chatAccountNameLabel} onChange={(e) => setChatAccountNameLabel(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatAccount.phoneLabel" className="block text-sm font-medium leading-6 text-gray-900">Phone Number</label></div><div className="mt-2"><input className={locInputCls} name="chatAccount.phoneLabel" id="chatAccount.phoneLabel" aria-label="Phone Number" type="text" placeholder="Phone Number" value={chatAccountPhoneLabel} onChange={(e) => setChatAccountPhoneLabel(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatAccount.submit" className="block text-sm font-medium leading-6 text-gray-900">Submit</label></div><div className="mt-2"><input className={locInputCls} name="chatAccount.submit" id="chatAccount.submit" aria-label="Submit" type="text" placeholder="Submit" value={chatAccountSubmit} onChange={(e) => setChatAccountSubmit(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatAccount.sendingOtp" className="block text-sm font-medium leading-6 text-gray-900">Sending OTP...</label></div><div className="mt-2"><input className={locInputCls} name="chatAccount.sendingOtp" id="chatAccount.sendingOtp" aria-label="Sending OTP..." type="text" placeholder="Sending OTP..." value={chatAccountSendingOtp} onChange={(e) => setChatAccountSendingOtp(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatAccount.verifyOtp" className="block text-sm font-medium leading-6 text-gray-900">Verify OTP</label></div><div className="mt-2"><input className={locInputCls} name="chatAccount.verifyOtp" id="chatAccount.verifyOtp" aria-label="Verify OTP" type="text" placeholder="Verify OTP" value={chatAccountVerifyOtp} onChange={(e) => setChatAccountVerifyOtp(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatAccount.sentOtpToEmail" className="block text-sm font-medium leading-6 text-gray-900">We sent the OTP to your email address</label></div><div className="mt-2"><input className={locInputCls} name="chatAccount.sentOtpToEmail" id="chatAccount.sentOtpToEmail" aria-label="We sent the OTP to your email address" type="text" placeholder="We sent the OTP to your email address" value={chatAccountSentOtpToEmail} onChange={(e) => setChatAccountSentOtpToEmail(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatAccount.otp" className="block text-sm font-medium leading-6 text-gray-900">OTP</label></div><div className="mt-2"><input className={locInputCls} name="chatAccount.otp" id="chatAccount.otp" aria-label="OTP" type="text" placeholder="OTP" value={chatAccountOtp} onChange={(e) => setChatAccountOtp(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatAccount.verifyAndContinue" className="block text-sm font-medium leading-6 text-gray-900">Verify &amp; Continue</label></div><div className="mt-2"><input className={locInputCls} name="chatAccount.verifyAndContinue" id="chatAccount.verifyAndContinue" aria-label="Verify & Continue" type="text" placeholder="Verify & Continue" value={chatAccountVerifyAndContinue} onChange={(e) => setChatAccountVerifyAndContinue(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatAccount.notReceivedOtpYet" className="block text-sm font-medium leading-6 text-gray-900">Didn&apos;t receive OTP yet?</label></div><div className="mt-2"><input className={locInputCls} name="chatAccount.notReceivedOtpYet" id="chatAccount.notReceivedOtpYet" aria-label="Didn't receive OTP yet?" type="text" placeholder="Didn't receive OTP yet?" value={chatAccountNotReceivedOtpYet} onChange={(e) => setChatAccountNotReceivedOtpYet(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatAccount.resend" className="block text-sm font-medium leading-6 text-gray-900">Resend</label></div><div className="mt-2"><input className={locInputCls} name="chatAccount.resend" id="chatAccount.resend" aria-label="Resend" type="text" placeholder="Resend" value={chatAccountResend} onChange={(e) => setChatAccountResend(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatAccount.editDetails" className="block text-sm font-medium leading-6 text-gray-900">Edit Details</label></div><div className="mt-2"><input className={locInputCls} name="chatAccount.editDetails" id="chatAccount.editDetails" aria-label="Edit Details" type="text" placeholder="Edit Details" value={chatAccountEditDetails} onChange={(e) => setChatAccountEditDetails(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatAccount.resetting" className="block text-sm font-medium leading-6 text-gray-900">Resetting...</label></div><div className="mt-2"><input className={locInputCls} name="chatAccount.resetting" id="chatAccount.resetting" aria-label="Resetting..." type="text" placeholder="Resetting..." value={chatAccountResetting} onChange={(e) => setChatAccountResetting(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatAccount.verifying" className="block text-sm font-medium leading-6 text-gray-900">Verifying...</label></div><div className="mt-2"><input className={locInputCls} name="chatAccount.verifying" id="chatAccount.verifying" aria-label="Verifying..." type="text" placeholder="Verifying..." value={chatAccountVerifying} onChange={(e) => setChatAccountVerifying(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatAccount.logout" className="block text-sm font-medium leading-6 text-gray-900">Logout</label></div><div className="mt-2"><input className={locInputCls} name="chatAccount.logout" id="chatAccount.logout" aria-label="Logout" type="text" placeholder="Logout" value={chatAccountLogout} onChange={(e) => setChatAccountLogout(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatAccount.loggingOut" className="block text-sm font-medium leading-6 text-gray-900">Logging out...</label></div><div className="mt-2"><input className={locInputCls} name="chatAccount.loggingOut" id="chatAccount.loggingOut" aria-label="Logging out..." type="text" placeholder="Logging out..." value={chatAccountLoggingOut} onChange={(e) => setChatAccountLoggingOut(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatAccount.verified" className="block text-sm font-medium leading-6 text-gray-900">Verified</label></div><div className="mt-2"><input className={locInputCls} name="chatAccount.verified" id="chatAccount.verified" aria-label="Verified" type="text" placeholder="Verified" value={chatAccountVerified} onChange={(e) => setChatAccountVerified(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatAccount.edit" className="block text-sm font-medium leading-6 text-gray-900">Edit</label></div><div className="mt-2"><input className={locInputCls} name="chatAccount.edit" id="chatAccount.edit" aria-label="Edit" type="text" placeholder="Edit" value={chatAccountEdit} onChange={(e) => setChatAccountEdit(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatAccount.update" className="block text-sm font-medium leading-6 text-gray-900">Update</label></div><div className="mt-2"><input className={locInputCls} name="chatAccount.update" id="chatAccount.update" aria-label="Update" type="text" placeholder="Update" value={chatAccountUpdate} onChange={(e) => setChatAccountUpdate(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="chatAccount.updating" className="block text-sm font-medium leading-6 text-gray-900">Updating...</label></div><div className="mt-2"><input className={locInputCls} name="chatAccount.updating" id="chatAccount.updating" aria-label="Updating..." type="text" placeholder="Updating..." value={chatAccountUpdating} onChange={(e) => setChatAccountUpdating(e.target.value)} /></div></div>
                    </div>
                  </fieldset>
                </div>

                <hr className="border-gray-200" />

                {/* Lead Form Section */}
                <div className="lg:grid lg:grid-cols-3 lg:items-start lg:gap-12 xl:gap-16">
                  <div className="lg:sticky lg:top-8">
                    <h2 className="text-xl font-bold text-gray-900">Lead Form</h2>
                    <p className="text-sm font-normal text-gray-500 mt-2">
                      Your lead collection form settings
                    </p>
                  </div>
                  <fieldset disabled={saving} className="mt-6 lg:col-span-2 lg:mt-0">
                    <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2">
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="leadForm.heading" className="block text-sm font-medium leading-6 text-gray-900">Form Heading</label></div><div className="mt-2"><input className={locInputCls} name="leadForm.heading" id="leadForm.heading" aria-label="Form Heading" type="text" placeholder="Please provide your contact information:" value={leadFormHeading} onChange={(e) => setLeadFormHeading(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="leadForm.submittedMessage" className="block text-sm font-medium leading-6 text-gray-900">Form Submitted Message</label></div><div className="mt-2"><input className={locInputCls} name="leadForm.submittedMessage" id="leadForm.submittedMessage" aria-label="Form Submitted Message" type="text" placeholder="✓ Thank you! Your information has been saved." value={leadFormSubmittedMessage} onChange={(e) => setLeadFormSubmittedMessage(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="leadForm.continueButton" className="block text-sm font-medium leading-6 text-gray-900">Continue Button Text</label></div><div className="mt-2"><input className={locInputCls} name="leadForm.continueButton" id="leadForm.continueButton" aria-label="Continue Button Text" type="text" placeholder="Continue Chat" value={leadFormContinueButton} onChange={(e) => setLeadFormContinueButton(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="leadForm.notNow" className="block text-sm font-medium leading-6 text-gray-900">Not Now Button Text</label></div><div className="mt-2"><input className={locInputCls} name="leadForm.notNow" id="leadForm.notNow" aria-label="Not Now Button Text" type="text" placeholder="Not now" value={leadFormNotNow} onChange={(e) => setLeadFormNotNow(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="leadForm.submittingText" className="block text-sm font-medium leading-6 text-gray-900">Submitting Text</label></div><div className="mt-2"><input className={locInputCls} name="leadForm.submittingText" id="leadForm.submittingText" aria-label="Submitting Text" type="text" placeholder="Submitting..." value={leadFormSubmittingText} onChange={(e) => setLeadFormSubmittingText(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="leadForm.disabledPlaceholder" className="block text-sm font-medium leading-6 text-gray-900">Input Disabled Placeholder</label></div><div className="mt-2"><input className={locInputCls} name="leadForm.disabledPlaceholder" id="leadForm.disabledPlaceholder" aria-label="Input Disabled Placeholder" type="text" placeholder="Please complete the form above to continue..." value={leadFormDisabledPlaceholder} onChange={(e) => setLeadFormDisabledPlaceholder(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="leadForm.leadFormSubmittedMessage" className="block text-sm font-medium leading-6 text-gray-900">Lead Form Submitted Message (sent to AI)</label></div><div className="mt-2"><input className={locInputCls} name="leadForm.leadFormSubmittedMessage" id="leadForm.leadFormSubmittedMessage" aria-label="Lead Form Submitted Message (sent to AI)" type="text" placeholder="[LEAD FORM SUBMITTED - User provided their contact information]" value={leadFormLeadFormSubmittedMessage} onChange={(e) => setLeadFormLeadFormSubmittedMessage(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="leadForm.cardTitle" className="block text-sm font-medium leading-6 text-gray-900">Submitted Details Card Title</label></div><div className="mt-2"><input className={locInputCls} name="leadForm.cardTitle" id="leadForm.cardTitle" aria-label="Submitted Details Card Title" type="text" placeholder="Contact information shared" value={leadFormCardTitle} onChange={(e) => setLeadFormCardTitle(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="leadForm.fillInFields" className="block text-sm font-medium leading-6 text-gray-900">Missing Fields Message</label></div><div className="mt-2"><input className={locInputCls} name="leadForm.fillInFields" id="leadForm.fillInFields" aria-label="Missing Fields Message" type="text" placeholder="Fill in {fields}." value={leadFormFillInFields} onChange={(e) => setLeadFormFillInFields(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="leadForm.contactNeeded" className="block text-sm font-medium leading-6 text-gray-900">No Email or Phone Message</label></div><div className="mt-2"><input className={locInputCls} name="leadForm.contactNeeded" id="leadForm.contactNeeded" aria-label="No Email or Phone Message" type="text" placeholder="Leave an email or a phone number." value={leadFormContactNeeded} onChange={(e) => setLeadFormContactNeeded(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="leadForm.phoneNeedsCountryCode" className="block text-sm font-medium leading-6 text-gray-900">Phone Without Country Code Message</label></div><div className="mt-2"><input className={locInputCls} name="leadForm.phoneNeedsCountryCode" id="leadForm.phoneNeedsCountryCode" aria-label="Phone Without Country Code Message" type="text" placeholder="Enter the phone number with its country code." value={leadFormPhoneNeedsCountryCode} onChange={(e) => setLeadFormPhoneNeedsCountryCode(e.target.value)} /></div></div>
                      <div className="sm:col-span-2"><div className="flex justify-between"><label htmlFor="leadForm.notSaved" className="block text-sm font-medium leading-6 text-gray-900">Details Not Saved Message</label></div><div className="mt-2"><input className={locInputCls} name="leadForm.notSaved" id="leadForm.notSaved" aria-label="Details Not Saved Message" type="text" placeholder="Your details were not saved. Try again." value={leadFormNotSaved} onChange={(e) => setLeadFormNotSaved(e.target.value)} /></div></div>
                    </div>
                  </fieldset>
                </div>
              </form>
            )}

            {/* Main 2-Column Sticky Settings Form (General, Chat Modes, Personas, Instructions) */}
            {activeSubTab !== 'localization' && activeSubTab !== 'blocked-visitors' && (
              <div className="space-y-8">
                <form
                  id="settings-form"
                  onSubmit={handleSave}
                  aria-busy={saving}
                  className="lg:grid lg:grid-cols-3 lg:items-start lg:gap-12 xl:gap-16"
                >
                  <div className="lg:sticky lg:top-8">
                    <h2 className="text-xl font-bold text-gray-900">
                      {tabMeta[activeSubTab].title}
                    </h2>
                    <p className="mt-2 text-sm font-normal text-gray-500">
                      {tabMeta[activeSubTab].subtitle}
                    </p>
                  </div>

                  <div className="mt-6 lg:col-span-2 lg:mt-0">
                    <fieldset disabled={saving}>
                {activeSubTab === 'general' && (
                    <div className="flex flex-col space-y-8">
                      {/* Your Chatbot ID */}
                      <div className="sm:col-span-2">
                        <div className="rounded-xl bg-blue-50 ring-1 ring-inset ring-blue-200">
                          <div className="p-4">
                            <div className="flex items-start gap-3">
                              <svg
                                aria-hidden="true"
                                className="h-6 w-6 shrink-0 text-blue-600"
                                xmlns="http://www.w3.org/2000/svg"
                                fill="currentColor"
                                viewBox="0 0 256 256"
                              >
                                <path d="M216,32H88a8,8,0,0,0-8,8V80H40a8,8,0,0,0-8,8V216a8,8,0,0,0,8,8H168a8,8,0,0,0,8-8V176h40a8,8,0,0,0,8-8V40A8,8,0,0,0,216,32Zm-8,128H176V88a8,8,0,0,0-8-8H96V48H208Z" />
                              </svg>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-medium text-blue-900">
                                  Your Chatbot ID
                                </p>
                                <p className="mt-1 text-sm font-normal text-blue-700">
                                  Use this ID when integrating with third-party platforms
                                  like WordPress plugins.
                                </p>
                                <div className="mt-3 flex items-center gap-2">
                                  <code className="rounded bg-blue-100 px-2 py-1 font-mono text-sm text-blue-800">
                                    {agent.id}
                                  </code>
                                  <button
                                    type="button"
                                    onClick={handleCopyChatbotId}
                                    className="text-sm font-medium text-blue-600 hover:text-blue-500"
                                  >
                                    {copiedId ? 'Copied' : 'Copy'}
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Description */}
                      <div className="sm:col-span-2">
                        <div className="flex justify-between">
                          <label
                            htmlFor="chatbotDescription"
                            className="block text-sm font-medium leading-6 text-gray-900"
                          >
                            Description
                          </label>
                        </div>
                        <div className="mt-2">
                          <textarea
                            id="chatbotDescription"
                            name="chatbotDescription"
                            aria-label="Description"
                            rows={4}
                            form="settings-form"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="block w-full resize-y rounded-xl border-0 px-3 py-2 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 caret-blue-600 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6"
                          />
                        </div>
                        <p className="mt-3 text-sm leading-6 text-gray-600">
                          This description will be shown in the main home screen of your
                          chatbot.
                        </p>
                      </div>

                      {/* Support Email */}
                      <div className="sm:col-span-2">
                        <div className="flex justify-between">
                          <label
                            htmlFor="supportEmail"
                            className="block text-sm font-medium leading-6 text-gray-900"
                          >
                            Support Email
                          </label>
                        </div>
                        <div className="mt-2">
                          <div className="relative">
                            <input
                              id="supportEmail"
                              name="supportEmail"
                              aria-label="Support Email"
                              type="email"
                              value={supportEmail}
                              onChange={(e) => setSupportEmail(e.target.value)}
                              placeholder="support@yourcompany.com"
                              className="block w-full rounded-xl border-0 px-3 py-2 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 caret-blue-600 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6"
                            />
                          </div>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-gray-600">
                          Email address used as the reply-to for emails sent to your
                          visitors (e.g. OTP verification). Falls back to your account
                          email if not set.
                        </p>
                      </div>

                      {/* Allowed Domains */}
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="allowedDomains-entry"
                          className="block text-sm font-medium leading-6 text-gray-900"
                        >
                          Allowed Domains
                        </label>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl bg-white px-2 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 focus-within:ring-2 focus-within:ring-inset focus-within:ring-blue-600 sm:text-sm">
                          {allowedDomains.map((domain) => (
                            <span
                              key={domain}
                              className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-200"
                            >
                              {domain}
                              <button
                                type="button"
                                onClick={() =>
                                  setAllowedDomains((prev) =>
                                    prev.filter((d) => d !== domain)
                                  )
                                }
                                aria-label={`Remove domain ${domain}`}
                                className="text-blue-500 hover:text-blue-800"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                          <input
                            id="allowedDomains-entry"
                            type="text"
                            placeholder="example.com"
                            aria-label="Add a domain to Allowed Domains"
                            value={domainDraft}
                            onChange={(e) => setDomainDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ',') {
                                e.preventDefault();
                                addDomainTag(domainDraft);
                              } else if (
                                e.key === 'Backspace' &&
                                !domainDraft &&
                                allowedDomains.length > 0
                              ) {
                                setAllowedDomains((prev) => prev.slice(0, -1));
                              }
                            }}
                            className="min-w-32 flex-1 border-0 bg-transparent p-1 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-0 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6"
                          />
                        </div>
                        <p className="mt-2 text-sm leading-6 text-gray-600">
                          Restrict which websites can embed this chatbot. Type a domain
                          and press Enter to add it. Each domain also covers all of its
                          subdomains. Leave empty to allow the widget on any website.
                          With a domain set, the chatbot&apos;s own chat link opens only
                          from these websites: a shared link, QR code or bookmark shows
                          that the chat is not available there. Your JWOKTA dashboard
                          preview always keeps working.
                        </p>
                      </div>

                      {/* Excluded Pages */}
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="excludedPaths-entry"
                          className="block text-sm font-medium leading-6 text-gray-900"
                        >
                          Excluded Pages
                        </label>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl bg-white px-2 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 focus-within:ring-2 focus-within:ring-inset focus-within:ring-blue-600 sm:text-sm">
                          {excludedPaths.map((path) => (
                            <span
                              key={path}
                              className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700 ring-1 ring-inset ring-gray-200"
                            >
                              {path}
                              <button
                                type="button"
                                onClick={() =>
                                  setExcludedPaths((prev) =>
                                    prev.filter((p) => p !== path)
                                  )
                                }
                                aria-label={`Remove excluded page ${path}`}
                                className="text-gray-500 hover:text-gray-800"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                          <input
                            id="excludedPaths-entry"
                            type="text"
                            placeholder="/pricing or /checkout/*"
                            aria-label="Add a path to Excluded Pages"
                            value={excludedDraft}
                            onChange={(e) => setExcludedDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ',') {
                                e.preventDefault();
                                addExcludedPathTag(excludedDraft);
                              } else if (
                                e.key === 'Backspace' &&
                                !excludedDraft &&
                                excludedPaths.length > 0
                              ) {
                                setExcludedPaths((prev) => prev.slice(0, -1));
                              }
                            }}
                            className="min-w-32 flex-1 border-0 bg-transparent p-1 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-0 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6"
                          />
                        </div>
                        <p className="mt-2 text-sm leading-6 text-gray-600">
                          Hide the floating chat button on specific pages of your site.
                          Type a path and press Enter: /pricing hides it on that page,
                          /checkout/* on the page and everything under it. Leave empty
                          to show the widget on every page. Chat widgets embedded inline
                          on a page are not affected.
                        </p>
                      </div>

                      {/* Disable smart follow up questions */}
                      <div className="flex items-start justify-between gap-6 sm:col-span-2">
                        <label
                          htmlFor="disableSmartFollowUpPrompts"
                          className="min-w-0 flex-1 cursor-pointer"
                        >
                          <span className="block text-base font-medium text-gray-900">
                            Disable smart follow up questions
                          </span>
                          <span className="mt-1 block text-sm font-normal text-gray-600">
                            JWOKTA suggests smart follow up questions to help the user
                            get required information faster. Click this toggle to
                            disable it.
                          </span>
                        </label>
                        <ToggleSwitch
                          id="disableSmartFollowUpPrompts"
                          name="disableSmartFollowUpPrompts"
                          label="Disable smart follow up questions"
                          formId="settings-form"
                          checked={disableSmartFollowUpPrompts}
                          onChange={setDisableSmartFollowUpPrompts}
                        />
                      </div>

                      {/* Number of smart follow up questions to be shown */}
                      <div>
                        <div className="flex justify-between">
                          <label
                            htmlFor="smartFollowUpPromptsCount"
                            className="block text-sm font-medium leading-6 text-gray-900"
                          >
                            Number of smart follow up questions to be shown
                          </label>
                        </div>
                        <div className="mt-2">
                          <input
                            id="smartFollowUpPromptsCount"
                            name="smartFollowUpPromptsCount"
                            type="number"
                            aria-label="Number of smart follow up questions to be shown"
                            min={1}
                            max={5}
                            placeholder="3"
                            form="settings-form"
                            disabled={disableSmartFollowUpPrompts}
                            value={smartFollowUpPromptsCount}
                            onChange={(e) =>
                              setSmartFollowUpPromptsCount(e.target.value)
                            }
                            className="block w-full rounded-xl border-0 px-3 py-2 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 caret-blue-600 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6"
                          />
                        </div>
                        <p className="mt-2 text-sm leading-6 text-gray-600">
                          Choose a number between 1 and 5.
                        </p>
                      </div>

                      {/* Enable Page Context Awareness */}
                      <div className="flex items-start justify-between gap-6 sm:col-span-2">
                        <label
                          htmlFor="enablePageContextAwareness"
                          className="min-w-0 flex-1 cursor-pointer"
                        >
                          <span className="block text-base font-medium text-gray-900">
                            Enable Page Context Awareness
                          </span>
                          <span className="mt-1 block text-sm font-normal text-gray-600">
                            When enabled, the chatbot will automatically know which page
                            the user is viewing and can answer questions about the
                            current page.
                          </span>
                        </label>
                        <ToggleSwitch
                          id="enablePageContextAwareness"
                          name="enablePageContextAwareness"
                          label="Enable Page Context Awareness"
                          formId="settings-form"
                          checked={enablePageContextAwareness}
                          onChange={setEnablePageContextAwareness}
                        />
                      </div>

                      {/* Let visitors email the conversation to themselves */}
                      <div className="flex items-start justify-between gap-6 sm:col-span-2">
                        <label
                          htmlFor="emailConversationToVisitor"
                          className="min-w-0 flex-1 cursor-pointer"
                        >
                          <span className="block text-base font-medium text-gray-900">
                            Let visitors email the conversation to themselves
                          </span>
                          <span className="mt-1 block text-sm font-normal text-gray-600">
                            Shows an &quot;Email me this conversation&quot; link under
                            the chatbot&apos;s answers on your website. A visitor can
                            email one conversation up to 3 times.
                          </span>
                        </label>
                        <ToggleSwitch
                          id="emailConversationToVisitor"
                          name="emailConversationToVisitor"
                          label="Let visitors email the conversation to themselves"
                          formId="settings-form"
                          checked={emailConversationToVisitor}
                          onChange={setEmailConversationToVisitor}
                        />
                      </div>

                      {/* AI Model */}
                      <div>
                        <div className="flex justify-between">
                          <label
                            htmlFor="gptModel"
                            className="text-sm font-semibold text-gray-700"
                          >
                            AI Model
                          </label>
                        </div>
                        <div className="relative mt-2">
                          <select
                            id="gptModel"
                            name="gptModel"
                            aria-label="AI Model"
                            form="settings-form"
                            value={gptModel}
                            onChange={(e) => setGptModel(e.target.value)}
                            className="block w-full rounded-xl border-0 bg-white px-3 py-2 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6"
                          >
                            <option disabled value="">
                              Select AI Model
                            </option>
                            {CHATBOT_MODEL_OPTIONS.map((modelOption) => (
                              <option key={modelOption.id} value={modelOption.id}>
                                {modelOption.label} ({modelOption.provider})
                                {modelOption.badge ? ` — ${modelOption.badge}` : ''}
                              </option>
                            ))}
                          </select>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-gray-600">
                          {getModelOption(gptModel).description}
                        </p>
                      </div>

                      {/* Limit Messages Per Conversation */}
                      <div className="flex items-start justify-between gap-6 sm:col-span-2">
                        <label
                          htmlFor="rateLimitThreadEnabled"
                          className="min-w-0 flex-1 cursor-pointer"
                        >
                          <span className="block text-base font-medium text-gray-900">
                            Limit Messages Per Conversation
                          </span>
                          <span className="mt-1 block text-sm font-normal text-gray-600">
                            When enabled, users will be prompted to start a new
                            conversation after reaching the message limit.
                          </span>
                        </label>
                        <ToggleSwitch
                          id="rateLimitThreadEnabled"
                          name="rateLimitThreadEnabled"
                          label="Limit Messages Per Conversation"
                          formId="settings-form"
                          checked={rateLimitThreadEnabled}
                          onChange={setRateLimitThreadEnabled}
                        />
                      </div>

                      {/* Max Messages Per Conversation */}
                      <div>
                        <div className="flex justify-between">
                          <label
                            htmlFor="rateLimitThreadMaxMessages"
                            className="block text-sm font-medium leading-6 text-gray-900"
                          >
                            Max Messages Per Conversation
                          </label>
                        </div>
                        <div className="mt-2">
                          <input
                            id="rateLimitThreadMaxMessages"
                            name="rateLimitThreadMaxMessages"
                            type="number"
                            aria-label="Max Messages Per Conversation"
                            min={1}
                            max={1000}
                            placeholder="20"
                            form="settings-form"
                            disabled={!rateLimitThreadEnabled}
                            value={rateLimitThreadEnabled ? rateLimitThreadMaxMessages : ''}
                            onChange={(e) =>
                              setRateLimitThreadMaxMessages(e.target.value)
                            }
                            className="block w-full rounded-xl border-0 px-3 py-2 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 caret-blue-600 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6"
                          />
                        </div>
                        <p className="mt-2 text-sm leading-6 text-gray-600">
                          Number of messages before users are prompted to start a new
                          conversation.
                        </p>
                      </div>
                    </div>
                  )}

                  {activeSubTab === 'chat-modes' && (
                    <>
                      <legend className="sr-only">Chat Modes</legend>
                      <div className="space-y-5">
                        <div className="relative flex items-start">
                          <div className="flex h-6 items-center">
                            <input
                              type="radio"
                              id="AGENT"
                              name="chatMode"
                              aria-describedby="agent-description"
                              className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                              aria-label="AGENT"
                              value="AGENT"
                              checked={chatMode === 'AGENT'}
                              onChange={() => setChatMode('AGENT')}
                            />
                          </div>
                          <div className="ml-3 text-sm leading-6">
                            <label htmlFor="AGENT" className="font-medium text-gray-900">
                              Always Starts New Conversation with Human
                            </label>
                            <p id="agent-description" className="text-gray-500">
                              Every new conversation starts in Human mode. AI won&apos;t reply to it.
                            </p>
                          </div>
                        </div>

                        <div className="relative flex items-start">
                          <div className="flex h-6 items-center">
                            <input
                              type="radio"
                              id="AI"
                              name="chatMode"
                              aria-describedby="ai-description"
                              className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                              aria-label="AI"
                              value="AI"
                              checked={chatMode === 'AI'}
                              onChange={() => setChatMode('AI')}
                            />
                          </div>
                          <div className="ml-3 text-sm leading-6">
                            <label htmlFor="AI" className="font-medium text-gray-900">
                              Always Starts New Conversation with AI
                            </label>
                            <p id="ai-description" className="text-gray-500">
                              Every new conversation starts in AI mode.
                            </p>
                          </div>
                        </div>

                        <div className="relative flex items-start">
                          <div className="flex h-6 items-center">
                            <input
                              type="radio"
                              id="SCHEDULE"
                              name="chatMode"
                              aria-describedby="schedule-description"
                              className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                              aria-label="Working hours"
                              value="SCHEDULE"
                              checked={chatMode === 'SCHEDULE'}
                              onChange={() => setChatMode('SCHEDULE')}
                            />
                          </div>
                          <div className="ml-3 min-w-0 flex-1 text-sm leading-6">
                            <label htmlFor="SCHEDULE" className="font-medium text-gray-900">
                              Follow Working Hours
                            </label>
                            <p id="schedule-description" className="text-gray-500">
                              During your working hours, new conversations start in Human mode. Outside them, the AI answers, or your team answers later and the visitor gets an away message.
                            </p>
                            {chatMode === 'SCHEDULE' && (
                              <>
                                <input
                                  type="hidden"
                                  name="workingHours"
                                  value={JSON.stringify(workingHours)}
                                />
                                <input type="hidden" name="teamHoursOn" value="true" />
                                <WorkingHoursCard
                                  value={workingHours}
                                  onChange={setWorkingHours}
                                  variant="schedule"
                                />
                              </>
                            )}
                          </div>
                        </div>

                        <div className="relative flex items-start">
                          <div className="flex h-6 items-center">
                            <input
                              type="radio"
                              id="CHOICE"
                              name="chatMode"
                              aria-describedby="choice-description"
                              className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                              aria-label="Let the visitor choose"
                              value="CHOICE"
                              checked={chatMode === 'CHOICE'}
                              onChange={() => setChatMode('CHOICE')}
                            />
                          </div>
                          <div className="ml-3 min-w-0 flex-1 text-sm leading-6">
                            <label htmlFor="CHOICE" className="font-medium text-gray-900">
                              Let the Visitor Choose
                            </label>
                            <p id="choice-description" className="text-gray-500">
                              New conversations start by asking whether the visitor wants the AI or a person on the chat widget; other channels start with the AI.
                            </p>
                            {chatMode === 'CHOICE' && (
                              <>
                                {!humanSupportEnabled && (
                                  <p className="bg-amber-50 text-sm text-amber-900 mt-3 rounded-lg border border-amber-200 p-3">
                                    Human Support is off, so visitors are not asked and the AI answers. To let visitors choose a person, turn on{' '}
                                    <Link
                                      className="font-medium underline"
                                      href={`/agents/${agent.id}?tab=leads`}
                                    >
                                      Human Support
                                    </Link>
                                    .
                                  </p>
                                )}

                                <div className="mt-3 space-y-3">
                                  <div>
                                    <label
                                      htmlFor="visitorChoiceQuestion"
                                      className="block font-medium text-gray-900"
                                    >
                                      Question
                                    </label>
                                    <textarea
                                      id="visitorChoiceQuestion"
                                      name="visitorChoiceQuestion"
                                      rows={3}
                                      maxLength={1000}
                                      value={visitorChoiceQuestion}
                                      onChange={(e) =>
                                        setVisitorChoiceQuestion(e.target.value)
                                      }
                                      className="block w-full rounded-md border border-gray-300 bg-white px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 sm:text-sm disabled:cursor-not-allowed disabled:bg-gray-50 mt-1"
                                      placeholder="Would you like to chat with our AI assistant or talk to a person?"
                                    />
                                    <p className="text-xs text-gray-500 mt-1.5">
                                      Add your team&apos;s hours here if you like, for example &quot;Our team replies Monday to Friday, 9 to 5.&quot;
                                    </p>
                                  </div>

                                  <div className="grid gap-3 sm:grid-cols-2">
                                    <div>
                                      <label
                                        htmlFor="visitorChoiceAiLabel"
                                        className="block font-medium text-gray-900"
                                      >
                                        AI button
                                      </label>
                                      <input
                                        id="visitorChoiceAiLabel"
                                        name="visitorChoiceAiLabel"
                                        type="text"
                                        maxLength={20}
                                        value={visitorChoiceAiLabel}
                                        onChange={(e) =>
                                          setVisitorChoiceAiLabel(e.target.value)
                                        }
                                        className="block w-full rounded-md border border-gray-300 bg-white px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 sm:text-sm disabled:cursor-not-allowed disabled:bg-gray-50 mt-1"
                                        placeholder="Chat with AI"
                                      />
                                    </div>
                                    <div>
                                      <label
                                        htmlFor="visitorChoicePersonLabel"
                                        className="block font-medium text-gray-900"
                                      >
                                        Person button
                                      </label>
                                      <input
                                        id="visitorChoicePersonLabel"
                                        name="visitorChoicePersonLabel"
                                        type="text"
                                        maxLength={20}
                                        value={visitorChoicePersonLabel}
                                        onChange={(e) =>
                                          setVisitorChoicePersonLabel(e.target.value)
                                        }
                                        className="block w-full rounded-md border border-gray-300 bg-white px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 sm:text-sm disabled:cursor-not-allowed disabled:bg-gray-50 mt-1"
                                        placeholder="Talk to a person"
                                      />
                                    </div>
                                  </div>

                                  <p className="text-xs text-gray-500">
                                    Buttons hold up to 20 characters. &quot;Talk to a person&quot; hands the conversation to your team. The visitor gets the confirmation set under Human Support, or, with your team&apos;s hours, the messages below.
                                  </p>
                                </div>

                                <input
                                  type="hidden"
                                  name="workingHours"
                                  value={JSON.stringify(workingHours)}
                                />
                                <input
                                  type="hidden"
                                  name="teamHoursOn"
                                  value={String(teamHoursOn)}
                                />

                                <label className="flex items-start gap-3 text-sm mt-4">
                                  <input
                                    type="checkbox"
                                    checked={teamHoursOn}
                                    onChange={(e) => setTeamHoursOn(e.target.checked)}
                                    className="h-4 w-4 text-blue-600 mt-0.5 rounded border-gray-300 focus:ring-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                                  />
                                  <span>
                                    <span className="font-medium text-gray-900">
                                      Use your team&apos;s hours
                                    </span>
                                    <span className="block text-gray-500">
                                      During these hours, a visitor who asks for a person waits for your team in the chat. Outside them, they leave a message for your team.
                                    </span>
                                  </span>
                                </label>

                                {teamHoursOn && (
                                  <WorkingHoursCard
                                    value={workingHours}
                                    onChange={setWorkingHours}
                                    variant="choice"
                                  />
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {activeSubTab === 'personas' && (
                    <div className="space-y-8">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <label className="block text-sm font-medium text-gray-900">
                            Chatbot Name
                          </label>
                          <input
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="block text-sm font-medium text-gray-900">
                            Business Name
                          </label>
                          <input
                            type="text"
                            required
                            value={businessName}
                            onChange={(e) => setBusinessName(e.target.value)}
                            className="block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-900">
                          Website URL
                        </label>
                        <div className="relative">
                          <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                          <input
                            type="url"
                            value={websiteUrl}
                            onChange={(e) => setWebsiteUrl(e.target.value)}
                            placeholder="https://yourwebsite.com"
                            className="block w-full rounded-md border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          />
                        </div>
                      </div>

                      <hr className="border-gray-200" />

                      <div className="lg:grid lg:grid-cols-3 lg:items-start lg:gap-12 xl:gap-16">
                        <div className="lg:sticky lg:top-8">
                          <h2 className="text-xl font-semibold text-gray-900">
                            Chatbot Personas
                          </h2>
                          <p className="mt-2 text-sm font-normal text-gray-500">
                            Shape your chatbot&apos;s voice, structure, and closing energy—or craft your own custom persona.
                          </p>
                        </div>
                        <div className="mt-6 lg:col-span-2 lg:mt-0">
                          <div className="space-y-4">
                            {PERSONA_LIST.map((p) => {
                              const checked = personaId === p.id;
                              return (
                                <label key={p.id} htmlFor={p.id} className="block">
                                  <input
                                    type="radio"
                                    name="personaId"
                                    aria-label={p.title}
                                    id={p.id}
                                    form="settings-form"
                                    className="peer pointer-events-none absolute !appearance-none opacity-0 left-2 top-2"
                                    value={p.id}
                                    checked={checked}
                                    onChange={() => setPersonaId(p.id)}
                                  />
                                  <div className="relative cursor-pointer overflow-hidden rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-200 transition-all duration-200 hover:shadow-md peer-checked:bg-blue-50/70 peer-checked:ring-blue-600">
                                    <div className="flex items-start gap-4">
                                      <div className="mt-0.5 shrink-0">
                                        {checked ? (
                                          <CheckCircle2 className="h-5 w-5 text-blue-600" />
                                        ) : (
                                          <Circle className="h-5 w-5 text-gray-300" />
                                        )}
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                          <p className="text-base font-medium text-gray-900">
                                            {p.title}
                                          </p>
                                          <span className="text-xs font-medium text-gray-500">
                                            · {p.toneTag}
                                          </span>
                                        </div>
                                        <p className="mt-1 text-sm font-normal text-gray-600">
                                          {p.summary}
                                        </p>
                                        <details className="group/details mt-2.5" {...(checked ? { open: true } : {})}>
                                          <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-xs font-semibold text-blue-600 [&::-webkit-details-marker]:hidden">
                                            <span>View Details &amp; Sample</span>
                                            <ChevronDown className="h-3.5 w-3.5 transition-transform duration-150 group-open/details:rotate-180" />
                                          </summary>
                                          <div className="mt-2.5 space-y-3 rounded-xl bg-gray-50 p-4 ring-1 ring-inset ring-gray-200">
                                            <div>
                                              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                Behavior Instructions
                                              </p>
                                              <p className="mt-1 whitespace-pre-wrap text-sm text-gray-700">
                                                {p.instructions}
                                              </p>
                                            </div>
                                            <div className="border-t border-gray-200/80 pt-3">
                                              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                Sample Reply
                                              </p>
                                              <p className="mt-1 text-sm italic text-gray-600">
                                                &ldquo;{p.sampleReply}&rdquo;
                                              </p>
                                            </div>
                                          </div>
                                        </details>
                                      </div>
                                    </div>
                                  </div>
                                </label>
                              );
                            })}

                            {/* Custom Persona Builder Card */}
                            <div
                              className={`relative overflow-hidden rounded-xl bg-white p-5 shadow-sm ring-1 transition-all duration-200 ${
                                personaId === 'custom'
                                  ? 'bg-blue-50/70 ring-blue-600'
                                  : 'ring-gray-200 hover:shadow-md'
                              }`}
                            >
                              <label htmlFor="persona-custom" className="flex cursor-pointer items-start gap-4">
                                <input
                                  type="radio"
                                  name="personaId"
                                  aria-label="Custom Persona"
                                  id="persona-custom"
                                  form="settings-form"
                                  className="sr-only"
                                  value="custom"
                                  checked={personaId === 'custom'}
                                  onChange={() => setPersonaId('custom')}
                                />
                                <div className="mt-0.5 shrink-0">
                                  {personaId === 'custom' ? (
                                    <CheckCircle2 className="h-5 w-5 text-blue-600" />
                                  ) : (
                                    <Circle className="h-5 w-5 text-gray-300" />
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                    <Sparkles className="h-4 w-4 text-blue-600" />
                                    <p className="text-base font-medium text-gray-900">
                                      {customPersonaName.trim() || 'Custom Persona'}
                                    </p>
                                    <span className="text-xs font-medium text-gray-500">
                                      · Your Own Voice
                                    </span>
                                  </div>
                                  <p className="mt-1 text-sm font-normal text-gray-600">
                                    Define bespoke tone, phrasing rules, and closing habits tailored to your brand.
                                  </p>
                                </div>
                              </label>

                              {personaId === 'custom' && (
                                <div className="mt-4 space-y-4 rounded-xl bg-white p-4 ring-1 ring-inset ring-gray-200">
                                  <div>
                                    <span className="block text-xs font-semibold uppercase tracking-wide text-gray-500">
                                      Quick-Start Templates
                                    </span>
                                    <div className="mt-2 flex flex-wrap gap-2">
                                      {CUSTOM_PERSONA_PRESETS.map((preset) => (
                                        <button
                                          key={preset.label}
                                          type="button"
                                          onClick={() => {
                                            setCustomPersonaName(preset.name);
                                            setCustomPersonaTone(preset.tone);
                                            setCustomPersonaInstructions(preset.instructions);
                                          }}
                                          className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                                        >
                                          {preset.label}
                                        </button>
                                      ))}
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div>
                                      <label
                                        htmlFor="customPersonaName"
                                        className="block text-xs font-medium text-gray-700"
                                      >
                                        Persona Name
                                      </label>
                                      <input
                                        id="customPersonaName"
                                        type="text"
                                        maxLength={80}
                                        value={customPersonaName}
                                        onChange={(e) => setCustomPersonaName(e.target.value)}
                                        placeholder="e.g. Executive Concierge"
                                        className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                      />
                                    </div>
                                    <div>
                                      <label
                                        htmlFor="customPersonaTone"
                                        className="block text-xs font-medium text-gray-700"
                                      >
                                        Tone &amp; Style
                                      </label>
                                      <input
                                        id="customPersonaTone"
                                        type="text"
                                        maxLength={100}
                                        value={customPersonaTone}
                                        onChange={(e) => setCustomPersonaTone(e.target.value)}
                                        placeholder="e.g. Warm, crisp, consultative"
                                        className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                      />
                                    </div>
                                  </div>

                                  <div>
                                    <div className="flex items-center justify-between">
                                      <label
                                        htmlFor="customPersonaInstructions"
                                        className="block text-xs font-medium text-gray-700"
                                      >
                                        Persona Behavior Instructions
                                      </label>
                                      <span className="text-xs text-gray-400 tabular-nums">
                                        {customPersonaInstructions.length}/800
                                      </span>
                                    </div>
                                    <textarea
                                      id="customPersonaInstructions"
                                      rows={4}
                                      maxLength={800}
                                      value={customPersonaInstructions}
                                      onChange={(e) =>
                                        setCustomPersonaInstructions(e.target.value)
                                      }
                                      placeholder="Describe how the chatbot should sound, structure answers, ask follow-up questions, and close..."
                                      className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                    </div>
                  )}

                  {activeSubTab === 'instructions' && (
                    <div className="space-y-8">
                      {/* Fallback Message Section */}
                      <div className="lg:grid lg:grid-cols-3 lg:items-start lg:gap-12 xl:gap-16">
                        <div className="lg:sticky lg:top-8">
                          <h2 className="text-xl font-semibold text-gray-900">Fallback Message</h2>
                          <p className="text-sm font-normal text-gray-500 mt-2">Customize the message shown when the chatbot can&apos;t find relevant information to answer a question.</p>
                        </div>
                        <div className="mt-6 lg:col-span-2 lg:mt-0 space-y-4">
                          <div>
                            <label htmlFor="fallbackMessage" className="block text-sm font-medium text-gray-700">Fallback Message</label>
                            <div className="mt-1">
                              <textarea
                                id="fallbackMessage"
                                name="fallbackMessage"
                                rows={3}
                                value={fallbackMessage}
                                onChange={(e) => setFallbackMessage(e.target.value)}
                                className="block w-full shadow-sm rounded-xl border border-gray-300 px-3 py-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                placeholder="I'm sorry, I don't have enough information to answer your question, but I'm happy to assist with any other questions you may have."
                                aria-label="Fallback Message"
                              />
                            </div>
                            <p className="text-sm text-gray-500 mt-2">This message will be shown when the chatbot cannot find relevant information to answer a user&apos;s question.</p>
                          </div>
                        </div>
                      </div>

                      <hr className="border-gray-200" />

                      {/* Default Instructions Section */}
                      <div className="lg:grid lg:grid-cols-3 lg:items-start lg:gap-12 xl:gap-16">
                        <div className="lg:sticky lg:top-8">
                          <h2 className="text-xl font-semibold text-gray-900">Default Instructions</h2>
                          <p className="text-sm font-normal text-gray-500 mt-2">Keep the default behavior.</p>
                        </div>
                        <div className="mt-6 lg:col-span-2 lg:mt-0">
                          <div className="space-y-4">
                            <label htmlFor="restricted" className="block">
                              <input
                                type="radio"
                                name="promptId"
                                aria-label="None"
                                id="restricted"
                                form="settings-form"
                                className="peer pointer-events-none absolute !appearance-none opacity-0 left-2 top-2"
                                value="restricted"
                                checked={promptId === 'restricted'}
                                onChange={() => setPromptId('restricted')}
                              />
                              <div className="peer-check:text-blue-600 relative cursor-pointer overflow-hidden bg-white shadow-sm ring-1 ring-gray-200 transition-all duration-200 rounded-xl p-5 hover:shadow-md peer-checked:bg-blue-50 peer-checked:text-blue-600 peer-checked:ring-blue-600 peer-checked:[&_.active]:block peer-checked:[&_.default]:hidden">
                                <div className="flex items-start gap-4">
                                  <div className="shrink-0">
                                    <svg className="default h-6 w-6 text-gray-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"></path></svg>
                                    <svg className="active hidden h-6 w-6 text-blue-600" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path fillRule="evenodd" clipRule="evenodd" d="M1.25 12C1.25 6.06294 6.06294 1.25 12 1.25C17.9371 1.25 22.75 6.06294 22.75 12C22.75 17.9371 17.9371 22.75 12 22.75C6.06294 22.75 1.25 17.9371 1.25 12ZM17.0303 10.0303C17.3232 9.73744 17.3232 9.26256 17.0303 8.96967C16.7374 8.67678 16.2626 8.67678 15.9697 8.96967L11 13.9393L9.03033 11.9697C8.73744 11.6768 8.26256 11.6768 7.96967 11.9697C7.67678 12.2626 7.67678 12.7374 7.96967 13.0303L10.4697 15.5303C10.6103 15.671 10.8011 15.75 11 15.75C11.1989 15.75 11.3897 15.671 11.5303 15.5303L17.0303 10.0303Z"></path></svg>
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-start gap-6">
                                      <div className="min-w-0 flex-1">
                                        <p className="text-base font-medium text-gray-900">None</p>
                                      </div>
                                    </div>
                                    <details className="mt-2" open>
                                      <summary className="inline-flex cursor-pointer items-center gap-1 text-sm font-semibold text-blue-600" id="menu-button" aria-expanded="true" aria-haspopup="true">
                                        View Details
                                        <svg aria-hidden="true" className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256"><path d="M216.49,104.49l-80,80a12,12,0,0,1-17,0l-80-80a12,12,0,0,1,17-17L128,159l71.51-71.52a12,12,0,0,1,17,17Z"></path></svg>
                                      </summary>
                                      <div className="bg-gray-50 ring-1 ring-inset ring-gray-200 mt-2 space-y-5 rounded-xl p-5">
                                        <div>
                                          <p className="text-sm font-semibold text-gray-900">Instructions</p>
                                          <p className="whitespace-pre-wrap text-sm font-normal text-gray-600 mt-1">No custom instructions – use default AI behavior.</p>
                                        </div>
                                        <div>
                                          <p className="text-sm font-semibold text-gray-900">Temperature</p>
                                          <p className="whitespace-pre-wrap text-sm font-normal text-gray-600 mt-1">0.5</p>
                                        </div>
                                      </div>
                                    </details>
                                  </div>
                                </div>
                              </div>
                            </label>
                          </div>
                        </div>
                      </div>

                      <hr className="border-gray-200" />

                      {/* Custom Instructions Section */}
                      <div className="lg:grid lg:grid-cols-3 lg:items-start lg:gap-12 xl:gap-16">
                        <div className="lg:sticky lg:top-8">
                          <h2 className="text-xl font-semibold text-gray-900">Custom Instructions</h2>
                          <p className="text-sm font-normal text-gray-500 mt-2">Give your chatbot custom instructions.</p>
                        </div>
                        <div className="mt-6 lg:col-span-2 lg:mt-0 space-y-4">
                          <button
                            type="button"
                            onClick={() => {
                              const el = document.getElementById('customInstructionsInput');
                              if (el) el.focus();
                            }}
                            className="inline-flex w-full items-center justify-center gap-2 bg-white text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl px-3 py-2.5 hover:bg-gray-50 sm:w-auto"
                          >
                            <svg aria-hidden="true" className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256"><path d="M228,128a12,12,0,0,1-12,12H140v76a12,12,0,0,1-24,0V140H40a12,12,0,0,1,0-24h76V40a12,12,0,0,1,24,0v76h76A12,12,0,0,1,228,128Z"></path></svg>
                            Add New Instructions
                          </button>
                          <div className="mt-4">
                            <label
                              htmlFor="customInstructionsInput"
                              className="block text-sm font-medium text-gray-900 mb-1"
                            >
                              Instructions Prompt
                            </label>
                            <textarea
                              id="customInstructionsInput"
                              rows={6}
                              value={customInstructions}
                              onChange={(e) => setCustomInstructions(e.target.value)}
                              placeholder="You are a helpful support agent. Always answer concisely using our knowledge base and never invent pricing."
                              className="block w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm leading-relaxed shadow-sm placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                            <p className="text-xs text-gray-500 mt-2">
                              Provide specific rules, escalation criteria, formatting preferences, and brand voice constraints.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeSubTab === 'appearance' && (
                    <div className="space-y-8">
                      {/* Models */}
                      <div>
                        <label
                          htmlFor="settingsAppearanceGptModel"
                          className="block text-sm font-medium text-gray-900"
                        >
                          AI Model
                        </label>
                        <select
                          id="settingsAppearanceGptModel"
                          value={gptModel}
                          onChange={(e) => setGptModel(e.target.value)}
                          className="mt-2 block w-full rounded-xl border-0 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-blue-600"
                        >
                          {CHATBOT_MODEL_OPTIONS.map((modelOption) => (
                            <option key={modelOption.id} value={modelOption.id}>
                              {modelOption.label} ({modelOption.provider})
                              {modelOption.badge ? ` — ${modelOption.badge}` : ''}
                            </option>
                          ))}
                        </select>
                        <p className="mt-1.5 text-xs text-gray-500">
                          {getModelOption(gptModel).description}
                        </p>
                      </div>

                      <hr className="border-gray-200" />

                      {/* Brand & Theme */}
                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                        <div>
                          <label htmlFor="brandColor" className="block text-sm font-medium text-gray-900">
                            Brand Color
                          </label>
                          <div className="mt-2 flex items-center gap-2">
                            <input
                              id="brandColor"
                              type="color"
                              value={brandColor || '#000000'}
                              onChange={(e) => setBrandColor(e.target.value)}
                              className="h-10 w-12 cursor-pointer rounded-lg border border-gray-300 bg-white p-1"
                            />
                            <input
                              type="text"
                              aria-label="Brand Color Hex"
                              value={brandColor}
                              onChange={(e) => setBrandColor(e.target.value)}
                              placeholder="#000000"
                              className="block w-full rounded-xl border-0 px-3 py-2 font-mono text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-blue-600"
                            />
                          </div>
                        </div>
                        <div>
                          <label htmlFor="brandTextColor" className="block text-sm font-medium text-gray-900">
                            Brand Text Color
                          </label>
                          <div className="mt-2 flex items-center gap-2">
                            <input
                              id="brandTextColor"
                              type="color"
                              value={brandTextColor || '#FFFFFF'}
                              onChange={(e) => setBrandTextColor(e.target.value)}
                              className="h-10 w-12 cursor-pointer rounded-lg border border-gray-300 bg-white p-1"
                            />
                            <input
                              type="text"
                              aria-label="Brand Text Color Hex"
                              value={brandTextColor}
                              onChange={(e) => setBrandTextColor(e.target.value)}
                              placeholder="#FFFFFF"
                              className="block w-full rounded-xl border-0 px-3 py-2 font-mono text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-blue-600"
                            />
                          </div>
                        </div>
                        <div>
                          <label htmlFor="iconBackgroundColor" className="block text-sm font-medium text-gray-900">
                            Launcher Icon Background
                          </label>
                          <div className="mt-2 flex items-center gap-2">
                            <input
                              id="iconBackgroundColor"
                              type="color"
                              value={iconBackgroundColor || brandColor || '#000000'}
                              onChange={(e) => setIconBackgroundColor(e.target.value)}
                              className="h-10 w-12 cursor-pointer rounded-lg border border-gray-300 bg-white p-1"
                            />
                            <input
                              type="text"
                              aria-label="Launcher Icon Background Hex"
                              value={iconBackgroundColor}
                              onChange={(e) => setIconBackgroundColor(e.target.value)}
                              placeholder="Inherit Brand Color"
                              className="block w-full rounded-xl border-0 px-3 py-2 font-mono text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-blue-600"
                            />
                          </div>
                        </div>
                        <div>
                          <label htmlFor="linkColor" className="block text-sm font-medium text-gray-900">
                            Link Color
                          </label>
                          <div className="mt-2 flex items-center gap-2">
                            <input
                              id="linkColor"
                              type="color"
                              value={linkColor || '#2563EB'}
                              onChange={(e) => setLinkColor(e.target.value)}
                              className="h-10 w-12 cursor-pointer rounded-lg border border-gray-300 bg-white p-1"
                            />
                            <input
                              type="text"
                              aria-label="Link Color Hex"
                              value={linkColor}
                              onChange={(e) => setLinkColor(e.target.value)}
                              placeholder="#2563EB"
                              className="block w-full rounded-xl border-0 px-3 py-2 font-mono text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-blue-600"
                            />
                          </div>
                        </div>
                      </div>

                      <hr className="border-gray-200" />

                      {/* Messages & Labels */}
                      <div className="space-y-5">
                        <div>
                          <label htmlFor="welcomeMessage" className="block text-sm font-medium text-gray-900">
                            Welcome Message
                          </label>
                          <textarea
                            id="welcomeMessage"
                            rows={2}
                            value={welcomeMessage}
                            onChange={(e) => setWelcomeMessage(e.target.value)}
                            placeholder="Hello! How can I assist you today?"
                            className="mt-2 block w-full rounded-xl border-0 px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-blue-600"
                          />
                        </div>
                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                          <div>
                            <label htmlFor="tooltip" className="block text-sm font-medium text-gray-900">
                              Launcher Tooltip Text
                            </label>
                            <input
                              id="tooltip"
                              type="text"
                              value={tooltip}
                              onChange={(e) => setTooltip(e.target.value)}
                              placeholder="Need help? Chat with us!"
                              className="mt-2 block w-full rounded-xl border-0 px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-blue-600"
                            />
                          </div>
                          <div>
                            <label htmlFor="placeholderText" className="block text-sm font-medium text-gray-900">
                              Input Placeholder
                            </label>
                            <input
                              id="placeholderText"
                              type="text"
                              value={placeholderText}
                              onChange={(e) => setPlaceholderText(e.target.value)}
                              placeholder="Ask me anything..."
                              className="mt-2 block w-full rounded-xl border-0 px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-blue-600"
                            />
                          </div>
                        </div>
                        <div>
                          <label htmlFor="disclaimerText" className="block text-sm font-medium text-gray-900">
                            Disclaimer / Terms Text
                          </label>
                          <input
                            id="disclaimerText"
                            type="text"
                            value={disclaimerText}
                            onChange={(e) => setDisclaimerText(e.target.value)}
                            placeholder="AI responses may occasionally contain inaccuracies."
                            className="mt-2 block w-full rounded-xl border-0 px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-blue-600"
                          />
                        </div>
                      </div>

                      <hr className="border-gray-200" />

                      {/* Launcher Size, Shape & Position */}
                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                        <div>
                          <label htmlFor="iconPosition" className="block text-sm font-medium text-gray-900">
                            Launcher Position
                          </label>
                          <select
                            id="iconPosition"
                            value={iconPosition}
                            onChange={(e) => setIconPosition(e.target.value as IconPositionOption)}
                            className="mt-2 block w-full rounded-xl border-0 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-blue-600"
                          >
                            <option value="RIGHT">Bottom Right</option>
                            <option value="LEFT">Bottom Left</option>
                          </select>
                        </div>
                        <div>
                          <label htmlFor="iconShape" className="block text-sm font-medium text-gray-900">
                            Launcher Shape
                          </label>
                          <select
                            id="iconShape"
                            value={iconShape}
                            onChange={(e) => setIconShape(e.target.value as IconShapeOption)}
                            className="mt-2 block w-full rounded-xl border-0 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-blue-600"
                          >
                            <option value="CIRCLE">Circle</option>
                            <option value="SQUARE">Rounded Square</option>
                          </select>
                        </div>
                        <div>
                          <label htmlFor="iconSize" className="block text-sm font-medium text-gray-900">
                            Launcher Size
                          </label>
                          <select
                            id="iconSize"
                            value={iconSize}
                            onChange={(e) => setIconSize(e.target.value as IconSizeOption)}
                            className="mt-2 block w-full rounded-xl border-0 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-blue-600"
                          >
                            <option value="SMALL">Small (48px)</option>
                            <option value="MEDIUM">Medium (56px)</option>
                            <option value="LARGE">Large (64px)</option>
                            <option value="XL">XL (72px)</option>
                            <option value="2XL">2XL (80px)</option>
                          </select>
                        </div>
                        <div>
                          <label htmlFor="distanceFromBottom" className="block text-sm font-medium text-gray-900">
                            Bottom Offset (px)
                          </label>
                          <input
                            id="distanceFromBottom"
                            type="number"
                            min={0}
                            max={160}
                            value={distanceFromBottom}
                            onChange={(e) => setDistanceFromBottom(e.target.value)}
                            className="mt-2 block w-full rounded-xl border-0 px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-blue-600"
                          />
                        </div>
                        <div>
                          <label htmlFor="horizontalDistance" className="block text-sm font-medium text-gray-900">
                            Side Offset (px)
                          </label>
                          <input
                            id="horizontalDistance"
                            type="number"
                            min={0}
                            max={160}
                            value={horizontalDistance}
                            onChange={(e) => setHorizontalDistance(e.target.value)}
                            className="mt-2 block w-full rounded-xl border-0 px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-blue-600"
                          />
                        </div>
                        <div>
                          <label htmlFor="height" className="block text-sm font-medium text-gray-900">
                            Window Height (% vh)
                          </label>
                          <input
                            id="height"
                            type="number"
                            min={40}
                            max={100}
                            value={height}
                            onChange={(e) => setHeight(e.target.value)}
                            className="mt-2 block w-full rounded-xl border-0 px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-blue-600"
                          />
                        </div>
                      </div>

                      <hr className="border-gray-200" />

                      {/* Display & Auto-Open Toggles */}
                      <div className="space-y-5">
                        <div className="flex items-start justify-between gap-6">
                          <label htmlFor="enableDarkMode" className="min-w-0 flex-1 cursor-pointer">
                            <span className="block text-base font-medium text-gray-900">Enable Dark Mode</span>
                            <span className="mt-1 block text-sm text-gray-600">Use a dark theme for the widget panel and tooltip.</span>
                          </label>
                          <ToggleSwitch
                            id="enableDarkMode"
                            name="enableDarkMode"
                            label="Enable Dark Mode"
                            formId="settings-form"
                            checked={enableDarkMode}
                            onChange={setEnableDarkMode}
                          />
                        </div>
                        <div className="flex items-start justify-between gap-6">
                          <label htmlFor="iconBackgroundTransparent" className="min-w-0 flex-1 cursor-pointer">
                            <span className="block text-base font-medium text-gray-900">Transparent Launcher Background</span>
                            <span className="mt-1 block text-sm text-gray-600">Render the floating launcher without a solid background circle.</span>
                          </label>
                          <ToggleSwitch
                            id="iconBackgroundTransparent"
                            name="iconBackgroundTransparent"
                            label="Transparent Launcher Background"
                            formId="settings-form"
                            checked={iconBackgroundTransparent}
                            onChange={setIconBackgroundTransparent}
                          />
                        </div>
                        <div className="flex items-start justify-between gap-6">
                          <label htmlFor="hideTooltip" className="min-w-0 flex-1 cursor-pointer">
                            <span className="block text-base font-medium text-gray-900">Hide Launcher Tooltip</span>
                            <span className="mt-1 block text-sm text-gray-600">Do not show the floating greeting bubble above the launcher.</span>
                          </label>
                          <ToggleSwitch
                            id="hideTooltip"
                            name="hideTooltip"
                            label="Hide Launcher Tooltip"
                            formId="settings-form"
                            checked={hideTooltip}
                            onChange={setHideTooltip}
                          />
                        </div>
                        <div className="flex items-start justify-between gap-6">
                          <label htmlFor="hideSources" className="min-w-0 flex-1 cursor-pointer">
                            <span className="block text-base font-medium text-gray-900">Hide Knowledge Sources</span>
                            <span className="mt-1 block text-sm text-gray-600">Hide source citations under chatbot responses.</span>
                          </label>
                          <ToggleSwitch
                            id="hideSources"
                            name="hideSources"
                            label="Hide Knowledge Sources"
                            formId="settings-form"
                            checked={hideSources}
                            onChange={setHideSources}
                          />
                        </div>
                        <div className="flex items-start justify-between gap-6">
                          <label htmlFor="hideFeedbackButtons" className="min-w-0 flex-1 cursor-pointer">
                            <span className="block text-base font-medium text-gray-900">Hide Feedback Buttons</span>
                            <span className="mt-1 block text-sm text-gray-600">Remove thumbs-up and thumbs-down buttons on answers.</span>
                          </label>
                          <ToggleSwitch
                            id="hideFeedbackButtons"
                            name="hideFeedbackButtons"
                            label="Hide Feedback Buttons"
                            formId="settings-form"
                            checked={hideFeedbackButtons}
                            onChange={setHideFeedbackButtons}
                          />
                        </div>
                        <div className="flex items-start justify-between gap-6">
                          <label htmlFor="hideHomePage" className="min-w-0 flex-1 cursor-pointer">
                            <span className="block text-base font-medium text-gray-900">Hide Home Screen</span>
                            <span className="mt-1 block text-sm text-gray-600">Open visitors straight into the active chat view.</span>
                          </label>
                          <ToggleSwitch
                            id="hideHomePage"
                            name="hideHomePage"
                            label="Hide Home Screen"
                            formId="settings-form"
                            checked={hideHomePage}
                            onChange={setHideHomePage}
                          />
                        </div>
                        <div className="flex items-start justify-between gap-6">
                          <label htmlFor="requireTermsAcceptance" className="min-w-0 flex-1 cursor-pointer">
                            <span className="block text-base font-medium text-gray-900">Require Terms Acceptance</span>
                            <span className="mt-1 block text-sm text-gray-600">Ask visitors to accept your disclaimer before chatting.</span>
                          </label>
                          <ToggleSwitch
                            id="requireTermsAcceptance"
                            name="requireTermsAcceptance"
                            label="Require Terms Acceptance"
                            formId="settings-form"
                            checked={requireTermsAcceptance}
                            onChange={setRequireTermsAcceptance}
                          />
                        </div>
                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 pt-2">
                          <div>
                            <label htmlFor="autoOpenDesktop" className="block text-sm font-medium text-gray-900">
                              Desktop Auto-Open
                            </label>
                            <select
                              id="autoOpenDesktop"
                              value={autoOpenChatWindowInDesktop}
                              onChange={(e) => setAutoOpenChatWindowInDesktop(e.target.value as AutoOpenMode)}
                              className="mt-2 block w-full rounded-xl border-0 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-blue-600"
                            >
                              <option value="DONT_OPEN">Do not auto-open</option>
                              <option value="ALWAYS_OPEN_WITH_DELAY">Auto-open after delay</option>
                            </select>
                          </div>
                          <div>
                            <label htmlFor="autoOpenDelayDesktop" className="block text-sm font-medium text-gray-900">
                              Desktop Delay (seconds)
                            </label>
                            <input
                              id="autoOpenDelayDesktop"
                              type="number"
                              min={0}
                              max={60}
                              disabled={autoOpenChatWindowInDesktop !== 'ALWAYS_OPEN_WITH_DELAY'}
                              value={autoOpenChatWindowDelayInDesktop}
                              onChange={(e) => setAutoOpenChatWindowDelayInDesktop(e.target.value)}
                              className="mt-2 block w-full rounded-xl border-0 px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-blue-600 disabled:opacity-50"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                    </fieldset>
                  </div>
                </form>

                {!forcedSubTab && (
                  <>
                    <hr className="border-gray-200" />

                    {/* Danger Zone */}
                    <div className="lg:grid lg:grid-cols-3 lg:items-start lg:gap-12 xl:gap-16">
                      <div className="lg:sticky lg:top-8">
                        <h2 className="text-xl font-bold text-gray-900">Danger Zone</h2>
                        <p className="mt-2 text-sm text-gray-600">
                          Irreversible and destructive actions.
                        </p>
                      </div>
                      <div className="mt-8 lg:col-span-2 lg:mt-0">
                        <div className="flex items-center space-x-3">
                          <button
                            type="button"
                            onClick={onRequestDelete}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-100 px-3.5 py-2.5 text-sm font-semibold text-red-600 ring-1 ring-inset ring-red-600/20 transition-all duration-150 hover:bg-red-600 hover:text-white focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                            Delete Chatbot
                          </button>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {activeSubTab !== 'blocked-visitors' && (
        <footer className="z-[9999999] bg-white border-t border-gray-200 py-4 shrink-0">
          <div className="px-4 sm:px-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="hidden sm:block"></div>
              <button
                type="submit"
                form="settings-form"
                disabled={saving}
                className="inline-flex w-full items-center justify-center gap-2 bg-blue-600 text-sm font-semibold text-white shadow-sm transition-all duration-150 rounded-lg px-3 py-2.5 hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </div>
        </footer>
      )}

      {/* Video Tutorial Modal */}
      {tutorialOpen && (
        <div
          className="fixed inset-0 z-[10000000] flex items-center justify-center bg-gray-950/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tutorial-modal-title"
        >
          <div className="w-full max-w-xl rounded-2xl border border-gray-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <h2
                id="tutorial-modal-title"
                className="text-lg font-bold text-gray-900"
              >
                Chatbot Settings Walkthrough
              </h2>
              <button
                type="button"
                onClick={() => setTutorialOpen(false)}
                aria-label="Close tutorial modal"
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 p-6">
              <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-5">
                <ol className="list-decimal space-y-2.5 pl-4 text-sm text-gray-700">
                  <li>
                    <strong>General &amp; Security:</strong> Restrict widget
                    embedding to your own domains with <em>Allowed Domains</em>, or
                    hide the launcher on specific routes with <em>Excluded Pages</em>.
                  </li>
                  <li>
                    <strong>Follow-Up Prompts &amp; Model:</strong> Choose between
                    GPT-4.1 Mini and GPT-4.1, and configure smart follow-up
                    suggestions or conversation message caps.
                  </li>
                  <li>
                    <strong>Chat Modes &amp; Personas:</strong> Switch between Chat
                    Modes, Localization, Personas, and Instructions tabs to customize
                    colors, greeting, voice profile, and system prompt.
                  </li>
                </ol>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setTutorialOpen(false)}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
                >
                  Got it
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
