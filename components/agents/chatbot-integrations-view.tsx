'use client';

import React, { useId, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowLeftRight,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  PlayCircle,
  Plus,
  X,
} from 'lucide-react';
import { PiEnvelopeFill } from 'react-icons/pi';
import { useApp } from '@/components/providers/app-provider';
import { BrandMark } from '@/components/ui/brand-loader';
import { VoiceAgent } from '@/lib/types';

function GoogleChatLogoSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#FFFFFF" />
      <g transform="translate(8.64 8) scale(0.32)">
        <path
          d="M21.76 53.94V21.44H7.56C3.38 21.44 0 24.84 0 29.02V96.2C0 99.58 4.08 101.26 6.46 98.88L22.08 83.26H66.56C70.74 83.26 74.12 79.88 74.12 75.7V61.5H29.34C25.16 61.5 21.76 58.12 21.76 53.94Z"
          fill="#00AC47"
        />
        <path
          d="M88.32 0H29.34C25.16 0 21.78 3.38 21.78 7.56V21.44H66.56C70.74 21.44 74.12 24.82 74.12 29V61.48H88.32C92.5 61.48 95.88 58.1 95.88 53.92V7.56C95.88 3.38 92.5 0 88.32 0Z"
          fill="#5BB974"
        />
        <path
          d="M66.56 21.44H21.76V53.92C21.76 58.1 25.14 61.48 29.32 61.48H74.1V29.02C74.12 24.84 70.74 21.44 66.56 21.44Z"
          fill="#00832D"
        />
      </g>
    </svg>
  );
}

function MessengerLogoSvg({ className }: { className?: string }) {
  const gradId = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="2" y1="22" x2="22" y2="2" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0099FF" />
          <stop offset="60%" stopColor="#A033FF" />
          <stop offset="100%" stopColor="#FF5280" />
        </linearGradient>
      </defs>
      <g transform="translate(4 4.6) scale(1.6667)">
        <circle cx="12" cy="11.64" r="8.2" fill="#FFFFFF" />
        <path
          fill={`url(#${gradId})`}
          d="M12 0C5.24 0 0 4.952 0 11.64c0 3.499 1.434 6.521 3.769 8.61a.96.96 0 0 1 .323.683l.065 2.135a.96.96 0 0 0 1.347.85l2.381-1.053a.96.96 0 0 1 .641-.046A13 13 0 0 0 12 23.28c6.76 0 12-4.952 12-11.64S18.76 0 12 0m6.806 7.44c.522-.03.971.567.63 1.094l-4.178 6.457a.707.707 0 0 1-.977.208l-3.87-2.504a.44.44 0 0 0-.49.007l-4.363 3.01c-.637.438-1.415-.317-.995-.966l4.179-6.457a.706.706 0 0 1 .977-.21l3.87 2.505c.15.097.344.094.491-.007l4.362-3.008a.7.7 0 0 1 .364-.13"
        />
      </g>
    </svg>
  );
}

function WhatsappLogoSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <g transform="translate(4 4) scale(1.6667)">
        <path
          fill="#25D366"
          d="M12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0 0 20.463 3.488 11.815 11.815 0 0 0 12.05 0Z"
        />
        <g transform="translate(-1.44 -1.44) scale(1.12)">
          <path
            fill="#FFFFFF"
            d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347Z"
          />
        </g>
      </g>
    </svg>
  );
}

function CrispLogoSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#1972F5" />
      <g transform="rotate(-5.5 24 24)">
        <rect x="12" y="15.5" width="24" height="14" rx="0.8" fill="#FFFFFF" />
        <path d="M20.2 29.2L24.5 34.4L28.8 29.2H20.2Z" fill="#FFFFFF" />
      </g>
    </svg>
  );
}

function SlackLogoSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#FFFFFF" />
      <g transform="translate(9.66 7.6) scale(0.064)">
        <path
          fill="#E01E5A"
          d="M94.12 315.1c0 25.9-21.16 47.06-47.06 47.06S0 341 0 315.1c0-25.9 21.16-47.06 47.06-47.06h47.06v47.06zm23.72 0c0-25.9 21.16-47.06 47.06-47.06s47.06 21.16 47.06 47.06v117.84c0 25.9-21.16 47.06-47.06 47.06s-47.06-21.16-47.06-47.06V315.1z"
        />
        <path
          fill="#36C5F0"
          d="M164.9 126.12c-25.9 0-47.06-21.16-47.06-47.06S139 32 164.9 32s47.06 21.16 47.06 47.06v47.06H164.9zm0 23.72c25.9 0 47.06 21.16 47.06 47.06s-21.16 47.06-47.06 47.06H47.06C21.16 243.96 0 222.8 0 196.9s21.16-47.06 47.06-47.06H164.9z"
        />
        <path
          fill="#2EB67D"
          d="M353.88 196.9c0-25.9 21.16-47.06 47.06-47.06 25.9 0 47.06 21.16 47.06 47.06s-21.16 47.06-47.06 47.06h-47.06V196.9zm-23.72 0c0 25.9-21.16 47.06-47.06 47.06-25.9 0-47.06-21.16-47.06-47.06V79.06c0-25.9 21.16-47.06 47.06-47.06 25.9 0 47.06 21.16 47.06 47.06V196.9z"
        />
        <path
          fill="#ECB22E"
          d="M283.1 385.88c25.9 0 47.06 21.16 47.06 47.06 0 25.9-21.16 47.06-47.06 47.06-25.9 0-47.06-21.16-47.06-47.06v-47.06h47.06zm0-23.72c-25.9 0-47.06-21.16-47.06-47.06 0-25.9 21.16-47.06 47.06-47.06h117.84c25.9 0 47.06 21.16 47.06 47.06 0 25.9-21.16 47.06-47.06 47.06H283.1z"
        />
      </g>
    </svg>
  );
}

function FreshdeskLogoSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#FFFFFF" />
      <path
        d="M24 9.5C15.99 9.5 9.5 15.99 9.5 24C9.5 32.01 15.99 38.5 24 38.5C32.01 38.5 38.5 32.01 38.5 24V12.5C38.5 10.84 37.16 9.5 35.5 9.5H24Z"
        fill="#1FC16B"
      />
      <path
        d="M17.8 25V22.5C17.8 19.08 20.58 16.3 24 16.3C27.42 16.3 30.2 19.08 30.2 22.5V25"
        stroke="#FFFFFF"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <rect x="16" y="23.4" width="3.8" height="6" rx="1.2" fill="#FFFFFF" />
      <rect x="28.2" y="23.4" width="3.8" height="6" rx="1.2" fill="#FFFFFF" />
      <path
        d="M30.1 29.3C30.1 31.3 28.4 32.6 25.5 32.6H24.2"
        stroke="#FFFFFF"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ZendeskLogoSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#03363D" />
      <g transform="translate(10 10) scale(1.1667)">
        <path
          fill="#FFFFFF"
          d="M12.914 2.904V16.29L24 2.905H12.914zM0 2.906C0 5.966 2.483 8.45 5.543 8.45s5.542-2.484 5.543-5.544H0zm11.086 4.807L0 21.096h11.086V7.713zm7.37 7.84c-3.063 0-5.542 2.48-5.542 5.543H24c0-3.06-2.48-5.543-5.543-5.543z"
        />
      </g>
    </svg>
  );
}

function ZohoSalesIqLogoSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#C9242B" />
      {/* Cube 1: Z */}
      <g transform="translate(12.2 23.6) rotate(-7)">
        <polygon points="-4,-5.5 -2.2,-7.3 4.8,-7.3 3,-5.5" fill="#FDE8E8" />
        <polygon points="3,-5.5 4.8,-7.3 4.8,2.5 3,4.3" fill="#FCA5A5" />
        <rect x="-4" y="-5.5" width="7" height="9.8" fill="#FFFFFF" />
        <path
          d="M-2.2 -3.3H1.2L-2.2 2.2H1.3"
          stroke="#C9242B"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      {/* Cube 2: O */}
      <g transform="translate(20.1 22.8) rotate(12)">
        <polygon points="-3.6,-5.5 -1.8,-7.1 5,-7.1 3.4,-5.5" fill="#FDE8E8" />
        <polygon points="-3.6,-5.5 -1.8,-7.1 -1.8,2.5 -3.6,4.1" fill="#FCA5A5" />
        <rect x="-3.6" y="-5.5" width="7" height="9.6" fill="#FFFFFF" />
        <ellipse cx="-0.1" cy="-0.7" rx="2.1" ry="2.8" stroke="#C9242B" strokeWidth="1.4" />
      </g>
      {/* Cube 3: H */}
      <g transform="translate(27.7 23.8) rotate(-5)">
        <polygon points="-3.6,-5.3 -2,-6.9 4.8,-6.9 3.4,-5.3" fill="#FDE8E8" />
        <polygon points="3.4,-5.3 4.8,-6.9 4.8,2.5 3.4,4.1" fill="#FCA5A5" />
        <rect x="-3.6" y="-5.3" width="7" height="9.4" fill="#FFFFFF" />
        <path
          d="M-1.7 -3.1V2.1M1.5 -3.1V2.1M-1.7 -0.5H1.5"
          stroke="#C9242B"
          strokeWidth="1.45"
          strokeLinecap="round"
        />
      </g>
      {/* Cube 4: O */}
      <g transform="translate(35.3 23.6)">
        <polygon points="-3.6,-5.4 -1.8,-7 5,-7 3.4,-5.4" fill="#FDE8E8" />
        <polygon points="3.4,-5.4 5,-7 5,2.6 3.4,4.2" fill="#FCA5A5" />
        <rect x="-3.6" y="-5.4" width="7" height="9.6" fill="#FFFFFF" />
        <ellipse cx="-0.1" cy="-0.6" rx="2.1" ry="2.8" stroke="#C9242B" strokeWidth="1.4" />
      </g>
    </svg>
  );
}

interface IntegrationDefinition {
  id: string;
  name: string;
  subtitle?: string;
  domainLabel?: string;
  externalUrl?: string;
  description: string;
  showPlusOnAction: boolean;
  iconBgClass?: string;
  iconTextClass?: string;
  Icon?: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  LogoSvg?: React.ComponentType<{ className?: string }>;
  hasLightTileRing?: boolean;
  fieldLabel: string;
  fieldPlaceholder: string;
  inputType?: 'text' | 'url' | 'email';
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  helperText: string;
  docsHref: string;
  tutorialSteps: string[];
  billingHref?: string;
}

const INTEGRATIONS: IntegrationDefinition[] = [
  {
    id: 'email',
    name: 'Email',
    subtitle: 'AI email support',
    description:
      "Give your chatbot an email address. JWOKTA answers your customers' emails, or drafts replies for your team to approve.",
    showPlusOnAction: false,
    iconBgClass: 'bg-blue-50 ring-1 ring-inset ring-blue-100',
    iconTextClass: 'text-blue-600',
    Icon: PiEnvelopeFill,
    fieldLabel: 'Support Forwarding Address',
    fieldPlaceholder: 'support@yourcompany.com',
    inputType: 'email',
    inputMode: 'email',
    helperText:
      'Forward inbound support emails to your JWOKTA routing address or configure auto-draft mode.',
    docsHref: '/docs/introduction/quickstart',
    tutorialSteps: [
      'Enter the support email address where customer inquiries arrive.',
      'Set up mail forwarding from your inbox provider to route new threads through JWOKTA.',
      'Review drafted responses or switch to automated replies anytime from your workspace.',
    ],
    billingHref: '/pricing',
  },
  {
    id: 'google-chat',
    name: 'Google Chat',
    domainLabel: 'google.com',
    externalUrl: 'https://google.com/chat',
    description:
      'Connect Google Chat with JWOKTA and chat with your bot directly from Google Chat.',
    showPlusOnAction: true,
    LogoSvg: GoogleChatLogoSvg,
    hasLightTileRing: true,
    fieldLabel: 'Google Cloud project number',
    fieldPlaceholder: '123456789012',
    inputType: 'text',
    inputMode: 'numeric',
    helperText:
      'The number of the Google Cloud project your Chat app belongs to: Google Cloud console -> Project settings. JWOKTA verifies every incoming Google Chat request against this project number.',
    docsHref: '/docs/guides/embed-sdk',
    tutorialSteps: [
      'Open Google Cloud Console, enable the Google Chat API, and open its Configuration tab.',
      'Copy your numeric Project Number from Project Settings, paste it into the field below, and click Connect.',
      'Copy the HTTP endpoint URL that appears after connecting, paste it under Connection settings → HTTP endpoint URL in Google Cloud Console, and select "Use a common HTTP endpoint URL for all triggers".',
    ],
  },
  {
    id: 'messenger',
    name: 'Messenger',
    domainLabel: 'messenger.com',
    externalUrl: 'https://messenger.com',
    description:
      'Connect Messenger with JWOKTA and chat with your bot directly from Messenger.',
    showPlusOnAction: true,
    LogoSvg: MessengerLogoSvg,
    fieldLabel: 'Facebook Page ID',
    fieldPlaceholder: '109482736451829',
    inputType: 'text',
    inputMode: 'numeric',
    helperText:
      'Connect your Facebook Page ID and verify the webhook token inside Meta Developer Settings.',
    docsHref: '/docs/guides/embed-sdk',
    tutorialSteps: [
      'Locate your Facebook Page ID under Page Settings -> About.',
      'Paste the Page ID above and link your Messenger app webhook inside Meta for Developers.',
      'Send a test message to your Facebook Page to confirm JWOKTA replies automatically.',
    ],
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp Business',
    domainLabel: 'whatsapp.com',
    externalUrl: 'https://whatsapp.com',
    description:
      'Connect WhatsApp Business with JWOKTA and chat with your customers directly via WhatsApp.',
    showPlusOnAction: true,
    LogoSvg: WhatsappLogoSvg,
    fieldLabel: 'WhatsApp Phone Number ID',
    fieldPlaceholder: '102938475610293',
    inputType: 'text',
    inputMode: 'numeric',
    helperText:
      'Enter your Meta WhatsApp Business API Phone Number ID and Access Token to route inbound WhatsApp chats.',
    docsHref: '/docs/guides/embed-sdk',
    tutorialSteps: [
      'Open Meta Business Suite -> WhatsApp -> Getting Started to copy your Phone Number ID.',
      'Paste your Phone Number ID above and configure your webhook callback URL in Meta.',
      'Send a test message from WhatsApp to verify instant AI replies.',
    ],
  },
  {
    id: 'crisp',
    name: 'Crisp',
    domainLabel: 'crisp.chat',
    externalUrl: 'https://crisp.chat',
    description:
      'Connect Crisp Chat with JWOKTA and chat with your bot directly from Crisp Chat.',
    showPlusOnAction: true,
    LogoSvg: CrispLogoSvg,
    fieldLabel: 'Crisp Website ID',
    fieldPlaceholder: '8b9c2f10-3d4a-4e82-9a1b-xxxxxxxxxxxx',
    inputType: 'text',
    helperText:
      'Enter your Crisp Website ID from Crisp Settings -> Website Settings -> Setup Instructions.',
    docsHref: '/docs/guides/embed-sdk',
    tutorialSteps: [
      'Open Crisp Dashboard -> Settings -> Website Settings and copy your Website ID.',
      'Paste the Website ID above and save your connection.',
      'Enable the JWOKTA responder in Crisp so live chat inquiries receive instant knowledge-grounded answers.',
    ],
  },
  {
    id: 'slack',
    name: 'Slack',
    domainLabel: 'slack.com',
    externalUrl: 'https://slack.com',
    description:
      'Connect Slack Chat with JWOKTA and chat with your bot directly from Slack.',
    showPlusOnAction: true,
    LogoSvg: SlackLogoSvg,
    hasLightTileRing: true,
    fieldLabel: 'Slack Channel or Bot Token',
    fieldPlaceholder: '#customer-support',
    inputType: 'text',
    helperText:
      'Mention @JWOKTA in any linked Slack channel to answer team or customer questions automatically.',
    docsHref: '/docs/introduction/quickstart',
    tutorialSteps: [
      'Choose the Slack channel or paste your Slack App Bot Token to authorize workspace access.',
      'Invite @JWOKTA to the channels where your team wants instant answers.',
      'Mention @JWOKTA in any thread to query your synced knowledge base.',
    ],
  },
  {
    id: 'freshdesk',
    name: 'Freshdesk',
    domainLabel: 'freshdesk.com',
    externalUrl: 'https://freshdesk.com/freshdesk',
    description:
      'Connect Freshdesk Chat with JWOKTA and chat with your bot directly from Freshdesk.',
    showPlusOnAction: true,
    LogoSvg: FreshdeskLogoSvg,
    hasLightTileRing: true,
    fieldLabel: 'Freshdesk Domain',
    fieldPlaceholder: 'yourcompany.freshdesk.com',
    inputType: 'text',
    helperText:
      'Link your Freshdesk helpdesk portal so JWOKTA can respond inside Freshchat and ticket threads.',
    docsHref: '/docs/guides/knowledge-sync',
    tutorialSteps: [
      'Enter your Freshdesk portal domain (e.g., yourcompany.freshdesk.com).',
      'Add your Chatbot ID inside Freshdesk Automation rules to route incoming tickets.',
      'Test a sample support ticket to verify AI reply drafts appear inside the thread.',
    ],
  },
  {
    id: 'zendesk-marketplace',
    name: 'Zendesk Messaging',
    domainLabel: 'zendesk.com',
    externalUrl: 'https://zendesk.com',
    description:
      'Install JWOKTA as a Zendesk AI Agent. One-click setup, no API keys needed.',
    showPlusOnAction: true,
    LogoSvg: ZendeskLogoSvg,
    fieldLabel: 'Zendesk Subdomain',
    fieldPlaceholder: 'yourcompany.zendesk.com',
    inputType: 'text',
    helperText:
      'Install the JWOKTA Zendesk app and paste your Chatbot ID below to authorize your subdomain.',
    docsHref: '/docs/guides/embed-sdk',
    tutorialSteps: [
      'Enter your Zendesk subdomain (e.g., yourcompany.zendesk.com).',
      'Copy the Chatbot ID shown below and paste it into your Zendesk Messaging app settings.',
      'Publish Zendesk Messaging to start deflecting repetitive support conversations.',
    ],
  },
  {
    id: 'zoho-chat',
    name: 'Zoho SalesIQ',
    domainLabel: 'www.zoho.com',
    externalUrl: 'https://www.zoho.com/salesiq',
    description:
      'Connect Zoho SalesIQ Chat with JWOKTA and chat with your bot directly from Zoho SalesIQ.',
    showPlusOnAction: true,
    LogoSvg: ZohoSalesIqLogoSvg,
    fieldLabel: 'Zoho SalesIQ Screen Name',
    fieldPlaceholder: 'salesiq_portal_id',
    inputType: 'text',
    helperText:
      'Connect your Zoho SalesIQ bot webhook with your Chatbot ID to handle incoming live chats.',
    docsHref: '/docs/guides/embed-sdk',
    tutorialSteps: [
      'Open Zoho SalesIQ -> Settings -> Bot -> Zobot and copy your portal screen name.',
      'Paste the screen name above and connect your Chatbot ID to the SalesIQ webhook handler.',
      'Start a preview chat in Zoho SalesIQ to confirm responses flow from your knowledge base.',
    ],
  },
];

type SavedIntegrationMap = Record<string, { value: string; connectedAt: string }>;

const integrationListeners = new Set<() => void>();

function subscribeIntegrations(listener: () => void) {
  integrationListeners.add(listener);
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', listener);
  }
  return () => {
    integrationListeners.delete(listener);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', listener);
    }
  };
}

function readRawIntegrations(storageKey: string): string {
  if (typeof window === 'undefined') return '{}';
  try {
    return window.localStorage.getItem(storageKey) || '{}';
  } catch {
    return '{}';
  }
}

export function ChatbotIntegrationsView({ agent }: { agent: VoiceAgent }) {
  const {
    pushToast,
    updateAgent,
    integrations,
    upsertAgentIntegration,
    deleteAgentIntegration,
  } = useApp();
  const storageKey = `cadence_integrations_${agent.id}`;

  const rawConnected = useSyncExternalStore(
    subscribeIntegrations,
    () => readRawIntegrations(storageKey),
    () => '{}'
  );

  const connectedMap = useMemo<SavedIntegrationMap>(() => {
    try {
      const parsed = JSON.parse(rawConnected) as SavedIntegrationMap;
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }, [rawConnected]);

  const googleChatDoc = useMemo(
    () =>
      integrations.find(
        (item) => item.agentId === agent.id && item.provider === 'google-chat'
      ),
    [integrations, agent.id]
  );

  const googleChatEndpointUrl = useMemo(() => {
    const appOrigin =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') ||
      'https://jwokta.vercel.app';
    return `${appOrigin}/api/webhooks/google-chat?agentId=${encodeURIComponent(agent.id)}`;
  }, [agent.id]);

  const [activeIntegration, setActiveIntegration] =
    useState<IntegrationDefinition | null>(null);
  const [configValue, setConfigValue] = useState('');
  const [showTutorial, setShowTutorial] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [copiedGoogleEndpoint, setCopiedGoogleEndpoint] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isIntegrationConnected = (integration: IntegrationDefinition): boolean => {
    if (integration.id === 'google-chat') {
      return Boolean(
        agent.widgetConfig?.googleChatProjectNumber?.trim() ||
          (googleChatDoc?.status === 'connected' && googleChatDoc.configValue?.trim())
      );
    }
    return Boolean(connectedMap[integration.id]);
  };

  const getIntegrationValue = (integration: IntegrationDefinition): string => {
    if (integration.id === 'google-chat') {
      return (
        agent.widgetConfig?.googleChatProjectNumber?.trim() ||
        googleChatDoc?.configValue?.trim() ||
        ''
      );
    }
    return connectedMap[integration.id]?.value || '';
  };

  const persistConnections = (next: SavedIntegrationMap) => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      integrationListeners.forEach((listener) => listener());
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleOpenModal = (integration: IntegrationDefinition) => {
    setActiveIntegration(integration);
    setConfigValue(getIntegrationValue(integration));
    setShowTutorial(false);
    setFormError(null);
    setCopiedGoogleEndpoint(false);
  };

  const handleSaveIntegration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeIntegration || isSaving) return;
    const trimmed = configValue.trim();
    if (!trimmed) return;

    setFormError(null);
    const finalValue = trimmed;

    if (activeIntegration.id === 'google-chat' && !/^\d{6,20}$/.test(finalValue)) {
      const msg = 'Enter a valid numeric Google Cloud project number (6–20 digits).';
      setFormError(msg);
      pushToast({
        title: 'Invalid Google Cloud project number',
        description: msg,
        variant: 'error',
      });
      return;
    }

    setIsSaving(true);
    try {
      if (activeIntegration.id === 'google-chat') {
        await updateAgent(agent.id, {
          widgetConfig: {
            ...(agent.widgetConfig || {}),
            googleChatProjectNumber: finalValue,
          },
        });
        await upsertAgentIntegration({
          agentId: agent.id,
          provider: 'google-chat',
          status: 'connected',
          configValue: finalValue,
        });
      }

      const next: SavedIntegrationMap = {
        ...connectedMap,
        [activeIntegration.id]: {
          value: finalValue,
          connectedAt: new Date().toISOString(),
        },
      };
      persistConnections(next);
      pushToast({
        title: `${activeIntegration.name} connected`,
        description:
          activeIntegration.id === 'google-chat'
            ? `${agent.name} is ready to reply in Google Chat for project ${finalValue}.`
            : `${agent.name} is now linked to ${finalValue}.`,
        variant: 'success',
      });
      if (activeIntegration.id !== 'google-chat') {
        setActiveIntegration(null);
      }
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('Google Cloud project number')
          ? err.message
          : 'Please check your input and try again.';
      setFormError(msg);
      pushToast({
        title: `Failed to connect ${activeIntegration.name}`,
        description: msg,
        variant: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDisconnectIntegration = async () => {
    if (!activeIntegration || isSaving) return;
    setIsSaving(true);
    setFormError(null);
    try {
      if (activeIntegration.id === 'google-chat') {
        const nextWidgetConfig = { ...(agent.widgetConfig || {}) };
        delete nextWidgetConfig.googleChatProjectNumber;
        await updateAgent(agent.id, {
          widgetConfig: nextWidgetConfig,
        });
        if (googleChatDoc?.id) {
          await deleteAgentIntegration(googleChatDoc.id);
        }
      }

      const next = { ...connectedMap };
      delete next[activeIntegration.id];
      persistConnections(next);
      pushToast({
        title: `${activeIntegration.name} disconnected`,
      });
      setActiveIntegration(null);
    } catch {
      pushToast({
        title: `Failed to disconnect ${activeIntegration.name}`,
        variant: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopyGoogleEndpoint = async () => {
    try {
      await navigator.clipboard.writeText(googleChatEndpointUrl);
      setCopiedGoogleEndpoint(true);
      setTimeout(() => setCopiedGoogleEndpoint(false), 1800);
    } catch {
      pushToast({
        title: 'Unable to copy',
        description: 'Copy the HTTP endpoint URL manually.',
        variant: 'error',
      });
    }
  };

  const activeConnected = activeIntegration
    ? isIntegrationConnected(activeIntegration)
    : false;

  return (
    <div className="px-4 py-6 sm:px-6 sm:py-8">
      <div className="space-y-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
              Integrations
            </h1>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3">
          {INTEGRATIONS.map((item) => {
            const Icon = item.Icon;
            const LogoSvg = item.LogoSvg;
            const connected = isIntegrationConnected(item);

            return (
              <div
                key={item.id}
                className="relative divide-y divide-gray-200 rounded-xl bg-white shadow-sm ring-1 ring-gray-200 transition-all duration-150 hover:shadow-md"
              >
                <div className="px-4 py-5 sm:p-6">
                  <div className="flex items-center gap-4">
                    {LogoSvg ? (
                      <div
                        className={`h-12 w-12 shrink-0 overflow-hidden rounded-lg ${
                          item.hasLightTileRing ? 'ring-1 ring-inset ring-gray-200' : ''
                        }`}
                      >
                        <LogoSvg className="h-full w-full" />
                      </div>
                    ) : (
                      Icon && (
                        <div
                          className={`grid h-12 w-12 shrink-0 place-items-center rounded-lg ${item.iconBgClass || ''} ${item.iconTextClass || ''}`}
                        >
                          <Icon className="h-6 w-6" aria-hidden={true} />
                        </div>
                      )
                    )}
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-lg font-semibold leading-6 text-gray-900">
                        {item.name}
                      </h2>
                      {item.subtitle ? (
                        <p className="text-sm font-medium leading-6 text-gray-600">
                          {item.subtitle}
                        </p>
                      ) : (
                        item.externalUrl && (
                          <a
                            target="_blank"
                            rel="noopener noreferrer"
                            href={item.externalUrl}
                            className="inline-flex items-center gap-1.5 text-sm font-medium leading-6 text-gray-600 hover:text-gray-900"
                          >
                            {item.domainLabel}
                            <ExternalLink className="h-4 w-4" aria-hidden={true} />
                          </a>
                        )
                      )}
                    </div>
                  </div>

                  <p className="mt-4 text-sm font-normal text-gray-600">
                    {item.description}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-6 p-4 sm:px-6">
                  <button
                    type="button"
                    onClick={() => handleOpenModal(item)}
                    className="inline-flex items-center gap-2 text-sm font-semibold leading-6 text-blue-600 transition-all duration-150 hover:text-blue-700"
                  >
                    {connected ? (
                      <>
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden={true} />
                        <span>Manage Connection</span>
                      </>
                    ) : (
                      <>
                        {item.showPlusOnAction && (
                          <Plus className="h-5 w-5" strokeWidth={2.2} aria-hidden={true} />
                        )}
                        <span>Get Started</span>
                      </>
                    )}
                  </button>

                  {connected && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                      Connected
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Integration Setup Modal */}
      {activeIntegration && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-neutral-950/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="integration-modal-title"
          onClick={() => setActiveIntegration(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative mx-auto w-full max-w-lg overflow-hidden rounded-xl bg-white shadow-xl md:rounded-2xl"
          >
            <div className="absolute right-0 top-0 pr-5 pt-5">
              <button
                type="button"
                onClick={() => setActiveIntegration(null)}
                className="rounded-lg bg-white p-1 text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
              >
                <span className="sr-only">Close</span>
                <X className="h-5 w-5" aria-hidden={true} />
              </button>
            </div>

            <div className="max-h-[92vh] space-y-6 overflow-y-auto p-6 sm:p-8">
              <div className="text-center">
                <div className="flex items-center justify-center gap-4">
                  <div
                    className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-gray-900 text-white shadow-xs"
                    aria-label="JWOKTA"
                  >
                    <BrandMark className="h-8 w-9" />
                  </div>
                  <ArrowLeftRight
                    className="h-6 w-6 text-gray-400"
                    aria-hidden={true}
                  />
                  {activeIntegration.LogoSvg ? (
                    <div
                      className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl shadow-xs ${
                        activeIntegration.hasLightTileRing
                          ? 'ring-1 ring-inset ring-gray-200'
                          : ''
                      }`}
                    >
                      <activeIntegration.LogoSvg className="h-full w-full" />
                    </div>
                  ) : (
                    activeIntegration.Icon && (
                      <div
                        className={`grid h-16 w-16 shrink-0 place-items-center rounded-xl ${activeIntegration.iconBgClass || ''} ${activeIntegration.iconTextClass || ''}`}
                      >
                        <activeIntegration.Icon
                          className="h-8 w-8"
                          aria-hidden={true}
                        />
                      </div>
                    )
                  )}
                </div>

                <p
                  id="integration-modal-title"
                  className="mt-6 text-lg font-bold text-gray-900"
                >
                  Connecting {activeIntegration.name} to JWOKTA
                </p>

                <Link
                  href={activeIntegration.docsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`Connect ${activeIntegration.name}`}
                  className="group mt-1 inline-flex items-center gap-2.5 text-sm font-medium text-gray-500 transition-all duration-150 hover:text-gray-900"
                >
                  <BookOpen className="h-5 w-5 shrink-0" aria-hidden={true} />
                  <span className="inline-flex items-center gap-1">
                    Read the guide
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden={true} />
                    <span className="sr-only">
                      : Connect {activeIntegration.name} (opens in a new tab)
                    </span>
                  </span>
                </Link>

                <p className="mt-1 text-sm font-normal text-gray-600">
                  {activeIntegration.description}
                </p>
              </div>

              <form onSubmit={handleSaveIntegration} className="space-y-5">
                  {formError && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                      {formError}
                    </div>
                  )}

                  {activeIntegration.id === 'google-chat' && activeConnected ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 text-left">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-gray-800">
                          HTTP endpoint URL
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyGoogleEndpoint}
                          className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-700 ring-1 ring-gray-200 hover:bg-gray-50"
                        >
                          {copiedGoogleEndpoint ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>Copy URL</span>
                            </>
                          )}
                        </button>
                      </div>
                      <p className="mt-1.5 break-all rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 font-mono text-[11px] text-gray-800">
                        {googleChatEndpointUrl}
                      </p>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-gray-600">
                        Paste this into Google Cloud Console under Connection settings → HTTP endpoint URL (and use a common HTTP endpoint URL for all triggers).
                      </p>
                    </div>
                  ) : (
                    <>
                      <div>
                        <label
                          htmlFor="integration-config-input"
                          className="mb-1.5 block text-sm font-medium text-gray-700"
                        >
                          {activeIntegration.fieldLabel}
                          <span className="ml-1 text-red-500">*</span>
                        </label>
                        <input
                          id="integration-config-input"
                          type={activeIntegration.inputType || 'text'}
                          inputMode={activeIntegration.inputMode}
                          required
                          value={configValue}
                          onChange={(e) => {
                            setConfigValue(e.target.value);
                            if (formError) setFormError(null);
                          }}
                          placeholder={activeIntegration.fieldPlaceholder}
                          className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition-colors focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                        />
                        <p className="mt-1.5 text-xs leading-relaxed text-gray-500">
                          {activeIntegration.helperText}
                        </p>
                      </div>

                      <button
                        type="submit"
                        disabled={isSaving}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-600 ring-1 ring-inset ring-emerald-200 transition-all duration-150 hover:bg-emerald-600 hover:text-white hover:ring-emerald-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {activeConnected ? (
                          <CheckCircle2 className="h-4 w-4" aria-hidden={true} />
                        ) : (
                          <Plus className="h-4 w-4" aria-hidden={true} />
                        )}
                        <span>
                          {isSaving
                            ? 'Saving...'
                            : activeConnected
                              ? 'Save Changes'
                              : 'Connect'}
                        </span>
                      </button>
                    </>
                  )}

                  {(activeConnected || activeIntegration.billingHref) && (
                    <div className="flex items-center justify-between gap-3 pt-0.5">
                      {activeConnected ? (
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={handleDisconnectIntegration}
                          className="text-xs font-medium text-red-600 hover:text-red-700 hover:underline disabled:opacity-60"
                        >
                          Disconnect {activeIntegration.name}
                        </button>
                      ) : (
                        <span />
                      )}

                      {activeIntegration.id === 'google-chat' && activeConnected ? (
                        <button
                          type="button"
                          onClick={() => setActiveIntegration(null)}
                          className="rounded-lg bg-gray-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-gray-800"
                        >
                          Done
                        </button>
                      ) : (
                        activeIntegration.billingHref && (
                          <Link
                            href={activeIntegration.billingHref}
                            className="text-xs font-medium text-blue-600 hover:underline"
                          >
                            View plan options
                          </Link>
                        )
                      )}
                    </div>
                  )}
                </form>

              <hr className="border-gray-200" />

              <div className="space-y-4">
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => setShowTutorial((prev) => !prev)}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    <PlayCircle className="h-4 w-4 shrink-0" aria-hidden={true} />
                    <span>
                      {showTutorial ? 'Hide Video Tutorial' : 'Watch Video Tutorial'}
                    </span>
                  </button>
                </div>

                {showTutorial && (
                  <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4 text-left">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-gray-900">
                        {activeIntegration.name} Setup Walkthrough
                      </p>
                      <Link
                        href={activeIntegration.docsHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                      >
                        Full docs
                        <ArrowUpRight className="h-3 w-3" aria-hidden={true} />
                      </Link>
                    </div>
                    <ol className="mt-3 space-y-2 text-xs leading-relaxed text-gray-600">
                      {activeIntegration.tutorialSteps.map((step, index) => (
                        <li key={step} className="flex gap-2">
                          <span className="font-mono font-semibold text-blue-700 tabular-nums">
                            0{index + 1}.
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
