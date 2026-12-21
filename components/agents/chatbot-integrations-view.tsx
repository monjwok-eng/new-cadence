'use client';

import React, { useCallback, useEffect, useId, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowLeftRight,
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  PlayCircle,
  Plus,
  RefreshCw,
  Webhook,
  X,
} from 'lucide-react';
import { PiEnvelopeFill } from 'react-icons/pi';
import { useApp } from '@/components/providers/app-provider';
import { BrandMark } from '@/components/ui/brand-loader';
import { VoiceAgent } from '@/lib/types';

function CalendlyLogoSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#FFFFFF" />
      <g transform="translate(9 9) scale(1.25)">
        <path
          fill="#006BFF"
          d="M19.655 14.262c.281 0 .557.023.828.064 0 .005-.005.01-.005.014-.105.267-.234.534-.381.786l-1.219 2.106c-1.112 1.936-3.177 3.127-5.411 3.127h-2.432c-2.23 0-4.294-1.191-5.412-3.127l-1.218-2.106a6.251 6.251 0 0 1 0-6.252l1.218-2.106C6.736 4.832 8.8 3.641 11.035 3.641h2.432c2.23 0 4.294 1.191 5.411 3.127l1.219 2.106c.147.252.271.519.381.786 0 .004.005.009.005.014-.267.041-.543.064-.828.064-1.816 0-2.501-.607-3.291-1.306-.764-.676-1.711-1.517-3.44-1.517h-1.029c-1.251 0-2.387.455-3.2 1.278-.796.805-1.233 1.904-1.233 3.099v1.411c0 1.196.437 2.295 1.233 3.099.813.823 1.949 1.278 3.2 1.278h1.034c1.729 0 2.676-.841 3.439-1.517.791-.703 1.471-1.306 3.287-1.301Zm.005-3.237c.399 0 .794-.036 1.179-.11-.002-.004-.002-.01-.002-.014-.073-.414-.193-.823-.349-1.218.731-.12 1.407-.396 1.986-.819 0-.004-.005-.013-.005-.018-.331-1.085-.832-2.101-1.489-3.03-.649-.915-1.435-1.719-2.331-2.395-1.867-1.398-4.088-2.138-6.428-2.138-1.448 0-2.855.28-4.175.841-1.273.543-2.423 1.315-3.407 2.299S2.878 6.552 2.341 7.83c-.557 1.324-.842 2.726-.842 4.175 0 1.448.281 2.855.842 4.174.542 1.274 1.314 2.423 2.298 3.407s2.129 1.761 3.407 2.299c1.324.556 2.727.841 4.175.841 2.34 0 4.561-.74 6.428-2.137a10.815 10.815 0 0 0 2.331-2.396c.652-.929 1.158-1.949 1.489-3.03 0-.004.005-.014.005-.018-.579-.423-1.255-.699-1.986-.819.161-.395.276-.804.349-1.218.005-.009.005-.014.005-.023.869.166 1.692.506 2.404 1.035.685.505.552 1.075.446 1.416C22.184 20.437 17.619 24 12.221 24c-6.625 0-12-5.375-12-12s5.37-12 12-12c5.398 0 9.963 3.563 11.471 8.464.106.341.239.915-.446 1.421-.717.529-1.535.873-2.404 1.034.128.716.128 1.45 0 2.166-.387-.074-.782-.11-1.182-.11-4.184 0-3.968 2.823-6.736 2.823h-1.029c-1.899 0-3.15-1.357-3.15-3.095v-1.411c0-1.738 1.251-3.094 3.15-3.094h1.034c2.768 0 2.552 2.823 6.731 2.827Z"
        />
      </g>
    </svg>
  );
}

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

interface CalendlyEventTypeItem {
  uri: string;
  name: string;
  slug: string;
  scheduling_url: string;
  duration: number;
  active: boolean;
  kind?: string;
}

interface CalendlySlotItem {
  start_time: string;
  scheduling_url: string;
  invitees_remaining?: number;
}

const INTEGRATIONS: IntegrationDefinition[] = [
  {
    id: 'email',
    name: 'Email',
    subtitle: 'AI email support',
    description:
      "Give your chatbot an email address. Cadence answers your customers' emails, or drafts replies for your team to approve.",
    showPlusOnAction: false,
    iconBgClass: 'bg-blue-50 ring-1 ring-inset ring-blue-100',
    iconTextClass: 'text-blue-600',
    Icon: PiEnvelopeFill,
    fieldLabel: 'Support Forwarding Address',
    fieldPlaceholder: 'support@yourcompany.com',
    inputType: 'email',
    inputMode: 'email',
    helperText:
      'Forward inbound support emails to your Cadence routing address or configure auto-draft mode.',
    docsHref: '/docs/introduction/quickstart',
    tutorialSteps: [
      'Enter the support email address where customer inquiries arrive.',
      'Set up mail forwarding from your inbox provider to route new threads through Cadence.',
      'Review drafted responses or switch to automated replies anytime from your workspace.',
    ],
    billingHref: '/pricing',
  },
  {
    id: 'calendly',
    name: 'Calendly',
    domainLabel: 'calendly.com',
    externalUrl: 'https://calendly.com',
    description:
      'Connect Calendly with Cadence so visitors can schedule appointments directly inside chat and lead forms.',
    showPlusOnAction: true,
    LogoSvg: CalendlyLogoSvg,
    hasLightTileRing: true,
    fieldLabel: 'Calendly Scheduling URL',
    fieldPlaceholder: 'https://calendly.com/your-team/30min',
    inputType: 'url',
    inputMode: 'url',
    helperText:
      'Authorize with Calendly OAuth to sync your event types, check live availability, generate single-use booking links, and capture booked invitees automatically.',
    docsHref: '/docs/guides/voice-agents',
    tutorialSteps: [
      'Click Connect to open Calendly authorization and approve access for your workspace.',
      'Choose which Calendly Event Type your chatbot should offer visitors.',
      'Optionally enable the Calendly booking webhook so scheduled meetings automatically appear in Leads.',
    ],
  },
  {
    id: 'google-chat',
    name: 'Google Chat',
    domainLabel: 'google.com',
    externalUrl: 'https://google.com/chat',
    description:
      'Connect Google Chat with Cadence and chat with your bot directly from Google Chat.',
    showPlusOnAction: true,
    LogoSvg: GoogleChatLogoSvg,
    hasLightTileRing: true,
    fieldLabel: 'Google Cloud project number',
    fieldPlaceholder: '123456789012',
    inputType: 'text',
    inputMode: 'numeric',
    helperText:
      'The number of the Google Cloud project your Chat app belongs to: Google Cloud console -> Project settings. Cadence verifies every incoming Google Chat request against this project number.',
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
      'Connect Messenger with Cadence and chat with your bot directly from Messenger.',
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
      'Send a test message to your Facebook Page to confirm Cadence replies automatically.',
    ],
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp Business',
    domainLabel: 'whatsapp.com',
    externalUrl: 'https://whatsapp.com',
    description:
      'Connect WhatsApp Business with Cadence and chat with your customers directly via WhatsApp.',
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
      'Connect Crisp Chat with Cadence and chat with your bot directly from Crisp Chat.',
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
      'Enable the Cadence responder in Crisp so live chat inquiries receive instant knowledge-grounded answers.',
    ],
  },
  {
    id: 'slack',
    name: 'Slack',
    domainLabel: 'slack.com',
    externalUrl: 'https://slack.com',
    description:
      'Connect Slack Chat with Cadence and chat with your bot directly from Slack.',
    showPlusOnAction: true,
    LogoSvg: SlackLogoSvg,
    hasLightTileRing: true,
    fieldLabel: 'Slack Channel or Bot Token',
    fieldPlaceholder: '#customer-support',
    inputType: 'text',
    helperText:
      'Mention @Cadence in any linked Slack channel to answer team or customer questions automatically.',
    docsHref: '/docs/introduction/quickstart',
    tutorialSteps: [
      'Choose the Slack channel or paste your Slack App Bot Token to authorize workspace access.',
      'Invite @Cadence to the channels where your team wants instant answers.',
      'Mention @Cadence in any thread to query your synced knowledge base.',
    ],
  },
  {
    id: 'freshdesk',
    name: 'Freshdesk',
    domainLabel: 'freshdesk.com',
    externalUrl: 'https://freshdesk.com/freshdesk',
    description:
      'Connect Freshdesk Chat with Cadence and chat with your bot directly from Freshdesk.',
    showPlusOnAction: true,
    LogoSvg: FreshdeskLogoSvg,
    hasLightTileRing: true,
    fieldLabel: 'Freshdesk Domain',
    fieldPlaceholder: 'yourcompany.freshdesk.com',
    inputType: 'text',
    helperText:
      'Link your Freshdesk helpdesk portal so Cadence can respond inside Freshchat and ticket threads.',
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
      'Install Cadence as a Zendesk AI Agent. One-click setup, no API keys needed.',
    showPlusOnAction: true,
    LogoSvg: ZendeskLogoSvg,
    fieldLabel: 'Zendesk Subdomain',
    fieldPlaceholder: 'yourcompany.zendesk.com',
    inputType: 'text',
    helperText:
      'Install the Cadence Zendesk app and paste your Chatbot ID below to authorize your subdomain.',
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
      'Connect Zoho SalesIQ Chat with Cadence and chat with your bot directly from Zoho SalesIQ.',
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

function normalizeBookingUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function formatSlotTime(iso: string): string {
  try {
    const dt = new Date(iso);
    return dt.toLocaleString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function ChatbotIntegrationsView({ agent }: { agent: VoiceAgent }) {
  const {
    firebaseUser,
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

  const calendlyDoc = useMemo(
    () =>
      integrations.find(
        (item) => item.agentId === agent.id && item.provider === 'calendly'
      ),
    [integrations, agent.id]
  );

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
      'https://new-cadence-abvmp85aw-monjwok-engs-projects.vercel.app';
    return `${appOrigin}/api/webhooks/google-chat?agentId=${encodeURIComponent(agent.id)}`;
  }, [agent.id]);

  const [activeIntegration, setActiveIntegration] =
    useState<IntegrationDefinition | null>(null);
  const [configValue, setConfigValue] = useState('');
  const [showTutorial, setShowTutorial] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [copiedGoogleEndpoint, setCopiedGoogleEndpoint] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Calendly OAuth & live API states
  const [oauthPending, setOauthPending] = useState(false);
  const [oauthError, setOauthError] = useState<string | null>(null);
  const [blockedAuthUrl, setBlockedAuthUrl] = useState<string | null>(null);
  const [calendlySetupNotice, setCalendlySetupNotice] = useState<{
    callbackUrl: string;
    requiredEnvVars: string[];
    dashboardUrl?: string;
  } | null>(null);
  const [showManualCalendly, setShowManualCalendly] = useState(false);
  const [calendlyEventTypes, setCalendlyEventTypes] = useState<CalendlyEventTypeItem[]>([]);
  const [loadingEventTypes, setLoadingEventTypes] = useState(false);
  const [availabilitySlots, setAvailabilitySlots] = useState<CalendlySlotItem[]>([]);
  const [loadingAvailability, setLoadingAvailability] = useState(false);
  const [singleUseUrl, setSingleUseUrl] = useState<string | null>(null);
  const [creatingSingleUse, setCreatingSingleUse] = useState(false);
  const [copiedSingleUse, setCopiedSingleUse] = useState(false);
  const [subscribingWebhook, setSubscribingWebhook] = useState(false);

  const registerCalendlyOnServer = useCallback(
    async (params: {
      sealedToken: string;
      eventTypeUri?: string;
      eventTypeName?: string;
      eventTypeDuration?: number;
      schedulingUrl: string;
    }) => {
      if (!firebaseUser || !params.sealedToken || !params.schedulingUrl) return;
      try {
        const idToken = await firebaseUser.getIdToken();
        if (!idToken) return;
        await fetch('/api/integrations/calendly/register-agent', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            agentId: agent.id,
            sealedToken: params.sealedToken,
            eventTypeUri: params.eventTypeUri || '',
            eventTypeName: params.eventTypeName || '',
            eventTypeDuration: params.eventTypeDuration || 30,
            schedulingUrl: params.schedulingUrl,
          }),
        });
      } catch {
        // Non-blocking; AppProvider background effect also keeps it synced
      }
    },
    [agent.id, firebaseUser]
  );

  const syncAgentBookingLink = useCallback(
    async (
      enabled: boolean,
      bookingLink: string,
      meta?: {
        calendlyConnected?: boolean;
        calendlyEventTypeName?: string;
        calendlyEventTypeDuration?: number;
      }
    ) => {
      const nextLeadCollection = {
        ...(agent.widgetConfig?.leadCollection || {}),
        bookingEnabled: enabled,
        bookingLink,
      };
      if (enabled && meta) {
        if (typeof meta.calendlyConnected === 'boolean') {
          nextLeadCollection.calendlyConnected = meta.calendlyConnected;
        }
        if (meta.calendlyEventTypeName) {
          nextLeadCollection.calendlyEventTypeName = meta.calendlyEventTypeName;
        }
        if (meta.calendlyEventTypeDuration) {
          nextLeadCollection.calendlyEventTypeDuration = meta.calendlyEventTypeDuration;
        }
      } else if (!enabled) {
        nextLeadCollection.calendlyConnected = false;
        delete nextLeadCollection.calendlyEventTypeName;
        delete nextLeadCollection.calendlyEventTypeDuration;
      }
      await updateAgent(agent.id, {
        widgetConfig: {
          ...(agent.widgetConfig || {}),
          leadCollection: nextLeadCollection,
        },
      });
    },
    [agent.id, agent.widgetConfig, updateAgent]
  );

  const loadCalendlyEventTypes = useCallback(
    async (sealedSession: string) => {
      if (!sealedSession) return;
      setLoadingEventTypes(true);
      setOauthError(null);
      try {
        const res = await fetch('/api/integrations/calendly/event-types', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sealedSession }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || 'Unable to load Calendly event types.');
        }
        const list = Array.isArray(data.eventTypes)
          ? (data.eventTypes as CalendlyEventTypeItem[])
          : [];
        setCalendlyEventTypes(list);

        if (typeof data.refreshedSealedSession === 'string' && data.refreshedSealedSession) {
          await upsertAgentIntegration({
            agentId: agent.id,
            provider: 'calendly',
            status: 'connected',
            sealedToken: data.refreshedSealedSession,
          });
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to refresh Calendly event types.';
        setOauthError(message);
      } finally {
        setLoadingEventTypes(false);
      }
    },
    [agent.id, upsertAgentIntegration]
  );

  // Listen for OAuth completion from popup callback
  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      const trustedOrigin =
        event.origin === window.location.origin ||
        event.origin === 'https://new-cadence-abvmp85aw-monjwok-engs-projects.vercel.app' ||
        event.origin.endsWith('.europe-west1.run.app') ||
        event.origin.startsWith('http://localhost:') ||
        event.origin.startsWith('http://127.0.0.1:');

      if (!trustedOrigin) return;
      const data = event.data;
      if (!data || typeof data !== 'object' || data.provider !== 'calendly') return;

      if (data.type === 'CADENCE_OAUTH_ERROR') {
        setOauthPending(false);
        const msg =
          typeof data.error === 'string' && data.error
            ? data.error
            : 'Calendly authorization did not complete.';
        setOauthError(msg);
        pushToast({
          title: 'Calendly connection failed',
          description: msg,
          variant: 'error',
        });
        return;
      }

      if (data.type === 'CADENCE_OAUTH_SUCCESS') {
        setOauthPending(false);
        setBlockedAuthUrl(null);
        setCalendlySetupNotice(null);
        setOauthError(null);

        const incomingEvents = Array.isArray(data.eventTypes)
          ? (data.eventTypes as CalendlyEventTypeItem[])
          : [];
        setCalendlyEventTypes(incomingEvents);

        const existingMatch = incomingEvents.find(
          (et) => et.uri === calendlyDoc?.eventTypeUri
        );
        const preferredEvent =
          existingMatch ||
          incomingEvents.find((et) => et.active) ||
          incomingEvents[0];

        const chosenUrl =
          preferredEvent?.scheduling_url ||
          (typeof data.schedulingUrl === 'string' ? data.schedulingUrl : '') ||
          '';

        setIsSaving(true);
        try {
          await upsertAgentIntegration({
            agentId: agent.id,
            provider: 'calendly',
            status: 'connected',
            accountName:
              typeof data.accountName === 'string'
                ? data.accountName
                : typeof data.accountLabel === 'string'
                  ? data.accountLabel
                  : 'Calendly Account',
            accountEmail:
              typeof data.accountEmail === 'string' ? data.accountEmail : '',
            accountUri: typeof data.userUri === 'string' ? data.userUri : '',
            organizationUri:
              typeof data.organizationUri === 'string' ? data.organizationUri : '',
            schedulingUrl: chosenUrl,
            eventTypeUri: preferredEvent?.uri || '',
            eventTypeName: preferredEvent?.name || '',
            eventTypeDuration:
              typeof preferredEvent?.duration === 'number' && preferredEvent.duration > 0
                ? preferredEvent.duration
                : undefined,
            sealedToken:
              typeof data.sealedSession === 'string' ? data.sealedSession : '',
            configValue: chosenUrl,
          });

          const sealedStr =
            typeof data.sealedSession === 'string' ? data.sealedSession : '';
          if (chosenUrl) {
            await syncAgentBookingLink(true, chosenUrl, {
              calendlyConnected: Boolean(sealedStr),
              calendlyEventTypeName: preferredEvent?.name || undefined,
              calendlyEventTypeDuration:
                typeof preferredEvent?.duration === 'number' &&
                preferredEvent.duration > 0
                  ? preferredEvent.duration
                  : undefined,
            });
            if (sealedStr) {
              await registerCalendlyOnServer({
                sealedToken: sealedStr,
                eventTypeUri: preferredEvent?.uri || '',
                eventTypeName: preferredEvent?.name || '',
                eventTypeDuration:
                  typeof preferredEvent?.duration === 'number' &&
                  preferredEvent.duration > 0
                    ? preferredEvent.duration
                    : 30,
                schedulingUrl: chosenUrl,
              });
            }
            setConfigValue(chosenUrl);
          }

          setAvailabilitySlots([]);
          setSingleUseUrl(null);
          pushToast({
            title: 'Calendly connected',
            description: preferredEvent
              ? `Synced "${preferredEvent.name}" for ${agent.name}.`
              : `Connected Calendly account for ${agent.name}.`,
            variant: 'success',
          });
        } catch (err) {
          const message =
            err instanceof Error ? err.message : 'Unable to save Calendly connection.';
          setOauthError(message);
          pushToast({
            title: 'Failed to save Calendly connection',
            description: message,
            variant: 'error',
          });
        } finally {
          setIsSaving(false);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [
    agent.id,
    agent.name,
    calendlyDoc?.eventTypeUri,
    pushToast,
    registerCalendlyOnServer,
    syncAgentBookingLink,
    upsertAgentIntegration,
  ]);

  const isIntegrationConnected = (integration: IntegrationDefinition): boolean => {
    if (integration.id === 'calendly') {
      const hasOAuthDoc =
        calendlyDoc?.status === 'connected' &&
        Boolean(calendlyDoc.sealedToken || calendlyDoc.schedulingUrl);
      const hasWidgetBooking = Boolean(
        agent.widgetConfig?.leadCollection?.bookingEnabled &&
          agent.widgetConfig?.leadCollection?.bookingLink?.trim()
      );
      return hasOAuthDoc || hasWidgetBooking;
    }
    if (integration.id === 'google-chat') {
      return Boolean(
        agent.widgetConfig?.googleChatProjectNumber?.trim() ||
          (googleChatDoc?.status === 'connected' && googleChatDoc.configValue?.trim())
      );
    }
    return Boolean(connectedMap[integration.id]);
  };

  const getIntegrationValue = (integration: IntegrationDefinition): string => {
    if (integration.id === 'calendly') {
      return (
        calendlyDoc?.schedulingUrl?.trim() ||
        agent.widgetConfig?.leadCollection?.bookingLink?.trim() ||
        connectedMap['calendly']?.value ||
        ''
      );
    }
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
    setOauthPending(false);
    setOauthError(null);
    setFormError(null);
    setCopiedGoogleEndpoint(false);
    setBlockedAuthUrl(null);
    setCalendlySetupNotice(null);
    setShowManualCalendly(false);
    setAvailabilitySlots([]);
    setSingleUseUrl(null);
    setCopiedSingleUse(false);

    if (
      integration.id === 'calendly' &&
      calendlyDoc?.status === 'connected' &&
      calendlyDoc.sealedToken
    ) {
      void loadCalendlyEventTypes(calendlyDoc.sealedToken);
    } else {
      setCalendlyEventTypes([]);
    }
  };

  const handleStartCalendlyOAuth = async () => {
    if (oauthPending || isSaving) return;
    setOauthError(null);
    setBlockedAuthUrl(null);
    setCalendlySetupNotice(null);
    setOauthPending(true);

    try {
      const origin = encodeURIComponent(window.location.origin);
      const res = await fetch(`/api/integrations/calendly/auth-url?origin=${origin}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.error || 'Unable to start Calendly authorization.');
      }

      if (!data.configured) {
        setOauthPending(false);
        setCalendlySetupNotice({
          callbackUrl: String(data.callbackUrl || ''),
          requiredEnvVars: Array.isArray(data.requiredEnvVars)
            ? data.requiredEnvVars
            : ['CALENDLY_CLIENT_ID', 'CALENDLY_CLIENT_SECRET'],
          dashboardUrl:
            typeof data.dashboardUrl === 'string' ? data.dashboardUrl : undefined,
        });
        return;
      }

      if (typeof data.url !== 'string' || !data.url) {
        throw new Error('Calendly authorization URL was missing.');
      }

      const popup = window.open(
        data.url,
        'cadence_oauth_calendly',
        'width=620,height=740,resizable=yes,scrollbars=yes'
      );

      if (!popup || popup.closed) {
        setOauthPending(false);
        setBlockedAuthUrl(data.url);
        pushToast({
          title: 'Popup blocked',
          description: 'Allow popups or use the authorization link inside the dialog.',
          variant: 'error',
        });
      }
    } catch (err) {
      setOauthPending(false);
      const msg =
        err instanceof Error ? err.message : 'Unable to start Calendly OAuth.';
      setOauthError(msg);
      pushToast({
        title: 'Calendly connection error',
        description: msg,
        variant: 'error',
      });
    }
  };

  const handleSelectCalendlyEventType = async (eventUri: string) => {
    const selected = calendlyEventTypes.find((et) => et.uri === eventUri);
    if (!selected || isSaving) return;

    setIsSaving(true);
    setOauthError(null);
    setAvailabilitySlots([]);
    setSingleUseUrl(null);
    try {
      await upsertAgentIntegration({
        agentId: agent.id,
        provider: 'calendly',
        status: 'connected',
        schedulingUrl: selected.scheduling_url,
        eventTypeUri: selected.uri,
        eventTypeName: selected.name,
        eventTypeDuration:
          typeof selected.duration === 'number' && selected.duration > 0
            ? selected.duration
            : undefined,
        configValue: selected.scheduling_url,
      });
      await syncAgentBookingLink(true, selected.scheduling_url, {
        calendlyConnected: Boolean(calendlyDoc?.sealedToken),
        calendlyEventTypeName: selected.name,
        calendlyEventTypeDuration:
          typeof selected.duration === 'number' && selected.duration > 0
            ? selected.duration
            : undefined,
      });
      if (calendlyDoc?.sealedToken) {
        await registerCalendlyOnServer({
          sealedToken: calendlyDoc.sealedToken,
          eventTypeUri: selected.uri,
          eventTypeName: selected.name,
          eventTypeDuration:
            typeof selected.duration === 'number' && selected.duration > 0
              ? selected.duration
              : 30,
          schedulingUrl: selected.scheduling_url,
        });
      }
      setConfigValue(selected.scheduling_url);
      pushToast({
        title: 'Event type updated',
        description: `${agent.name} now shares "${selected.name}".`,
        variant: 'success',
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to update event type.';
      setOauthError(msg);
      pushToast({
        title: 'Failed to update event type',
        description: msg,
        variant: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCheckAvailability = async () => {
    const sealed = calendlyDoc?.sealedToken;
    const eventUri = calendlyDoc?.eventTypeUri || calendlyEventTypes[0]?.uri;
    if (!sealed || !eventUri || loadingAvailability) return;

    setLoadingAvailability(true);
    setOauthError(null);
    try {
      const res = await fetch('/api/integrations/calendly/availability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sealedSession: sealed,
          eventTypeUri: eventUri,
          days: 5,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Unable to load availability.');
      }
      if (typeof data.refreshedSealedSession === 'string' && data.refreshedSealedSession) {
        await upsertAgentIntegration({
          agentId: agent.id,
          provider: 'calendly',
          status: 'connected',
          sealedToken: data.refreshedSealedSession,
        });
      }
      const slots = Array.isArray(data.slots) ? (data.slots as CalendlySlotItem[]) : [];
      setAvailabilitySlots(slots);
      if (slots.length === 0) {
        pushToast({
          title: 'No open slots in next 5 days',
          description: 'Check your Calendly availability hours for this event type.',
        });
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to check availability.';
      setOauthError(msg);
      pushToast({
        title: 'Availability lookup failed',
        description: msg,
        variant: 'error',
      });
    } finally {
      setLoadingAvailability(false);
    }
  };

  const handleCreateSingleUseLink = async () => {
    const sealed = calendlyDoc?.sealedToken;
    const eventUri = calendlyDoc?.eventTypeUri || calendlyEventTypes[0]?.uri;
    if (!sealed || !eventUri || creatingSingleUse) return;

    setCreatingSingleUse(true);
    setOauthError(null);
    setCopiedSingleUse(false);
    try {
      const res = await fetch('/api/integrations/calendly/scheduling-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sealedSession: sealed,
          eventTypeUri: eventUri,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.bookingUrl) {
        throw new Error(data?.error || 'Unable to generate single-use link.');
      }
      if (typeof data.refreshedSealedSession === 'string' && data.refreshedSealedSession) {
        await upsertAgentIntegration({
          agentId: agent.id,
          provider: 'calendly',
          status: 'connected',
          sealedToken: data.refreshedSealedSession,
        });
      }
      setSingleUseUrl(String(data.bookingUrl));
      pushToast({
        title: 'Single-use link ready',
        description: 'Copy or open the generated one-time booking URL below.',
        variant: 'success',
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to create single-use link.';
      setOauthError(msg);
      pushToast({
        title: 'Single-use link failed',
        description: msg,
        variant: 'error',
      });
    } finally {
      setCreatingSingleUse(false);
    }
  };

  const handleSubscribeWebhook = async () => {
    const sealed = calendlyDoc?.sealedToken;
    if (!sealed || subscribingWebhook) return;

    setSubscribingWebhook(true);
    setOauthError(null);
    try {
      const res = await fetch('/api/integrations/calendly/webhook-subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sealedSession: sealed,
          agentId: agent.id,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.webhookUri) {
        throw new Error(data?.error || 'Unable to register Calendly webhook.');
      }
      await upsertAgentIntegration({
        agentId: agent.id,
        provider: 'calendly',
        status: 'connected',
        webhookUri: String(data.webhookUri),
        ...(typeof data.refreshedSealedSession === 'string' && data.refreshedSealedSession
          ? { sealedToken: data.refreshedSealedSession }
          : {}),
      });
      pushToast({
        title: 'Booking webhook enabled',
        description: 'New Calendly bookings will be recorded in Leads automatically.',
        variant: 'success',
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to enable Calendly webhook.';
      setOauthError(msg);
      pushToast({
        title: 'Webhook setup failed',
        description: msg,
        variant: 'error',
      });
    } finally {
      setSubscribingWebhook(false);
    }
  };

  const handleSaveIntegration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeIntegration || isSaving) return;
    const trimmed = configValue.trim();
    if (!trimmed) return;

    setFormError(null);
    const finalValue =
      activeIntegration.id === 'calendly' ? normalizeBookingUrl(trimmed) : trimmed;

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
      if (activeIntegration.id === 'calendly') {
        await syncAgentBookingLink(true, finalValue);
        await upsertAgentIntegration({
          agentId: agent.id,
          provider: 'calendly',
          status: 'connected',
          schedulingUrl: finalValue,
          configValue: finalValue,
        });
      } else if (activeIntegration.id === 'google-chat') {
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
          activeIntegration.id === 'calendly'
            ? `Visitors can now book appointments with ${agent.name}.`
            : activeIntegration.id === 'google-chat'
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
      if (activeIntegration.id === 'calendly') {
        await syncAgentBookingLink(false, '');
        if (calendlyDoc?.id) {
          await deleteAgentIntegration(calendlyDoc.id);
        }
      } else if (activeIntegration.id === 'google-chat') {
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
      setCalendlyEventTypes([]);
      setAvailabilitySlots([]);
      setSingleUseUrl(null);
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

  const handleCopyUrl = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedSingleUse(true);
      setTimeout(() => setCopiedSingleUse(false), 1800);
    } catch {
      pushToast({
        title: 'Unable to copy',
        description: 'Copy the URL manually.',
        variant: 'error',
      });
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
  const isCalendlyModal = activeIntegration?.id === 'calendly';
  const hasCalendlyOAuthSession = Boolean(
    calendlyDoc?.status === 'connected' && calendlyDoc.sealedToken
  );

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
                    aria-label="Cadence"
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
                  Connecting {activeIntegration.name} to Cadence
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

              {isCalendlyModal ? (
                <div className="space-y-5">
                  {oauthError && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                      {oauthError}
                    </div>
                  )}

                  {blockedAuthUrl && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-900">
                      <p className="font-semibold">Browser blocked the popup window.</p>
                      <a
                        href={blockedAuthUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 font-semibold text-blue-700 underline"
                      >
                        Open Calendly authorization in new tab
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  )}

                  {calendlySetupNotice && (
                    <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                      <p className="font-semibold">
                        Calendly OAuth server credentials are missing.
                      </p>
                      <p>
                        Set{' '}
                        <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                          {calendlySetupNotice.requiredEnvVars.join(', ')}
                        </code>{' '}
                        and{' '}
                        <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                          CALENDLY_WEBHOOK_SIGNING_KEY
                        </code>{' '}
                        in your environment settings, with redirect URI:
                      </p>
                      <p className="break-all rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 font-mono text-[11px] text-gray-800">
                        {calendlySetupNotice.callbackUrl}
                      </p>
                    </div>
                  )}

                  {hasCalendlyOAuthSession ? (
                    <div className="space-y-4">
                      {/* Connected Account Summary */}
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                            <span>Connected via Calendly OAuth</span>
                          </div>
                          <p className="mt-0.5 truncate text-sm font-semibold text-gray-900">
                            {calendlyDoc?.accountName || 'Calendly Account'}
                          </p>
                          {calendlyDoc?.accountEmail && (
                            <p className="truncate text-xs text-gray-600">
                              {calendlyDoc.accountEmail}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={handleStartCalendlyOAuth}
                          disabled={oauthPending || isSaving}
                          className="shrink-0 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-60"
                        >
                          Reconnect
                        </button>
                      </div>

                      {/* Event Type Picker */}
                      <div>
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <label
                            htmlFor="calendly-event-type"
                            className="block text-sm font-medium text-gray-700"
                          >
                            Booking Event Type
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              calendlyDoc?.sealedToken &&
                              loadCalendlyEventTypes(calendlyDoc.sealedToken)
                            }
                            disabled={loadingEventTypes}
                            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 disabled:opacity-60"
                          >
                            <RefreshCw
                              className={`h-3.5 w-3.5 ${loadingEventTypes ? 'animate-spin' : ''}`}
                            />
                            <span>Refresh</span>
                          </button>
                        </div>

                        {calendlyEventTypes.length > 0 ? (
                          <select
                            id="calendly-event-type"
                            value={calendlyDoc?.eventTypeUri || ''}
                            onChange={(e) => handleSelectCalendlyEventType(e.target.value)}
                            disabled={isSaving}
                            className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition-colors focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                          >
                            {calendlyEventTypes.map((et) => (
                              <option key={et.uri} value={et.uri}>
                                {et.name} ({et.duration} min)
                                {!et.active ? ' — Inactive' : ''}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <div className="rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-xs text-gray-600">
                            {loadingEventTypes
                              ? 'Loading Calendly event types...'
                              : calendlyDoc?.eventTypeName
                                ? `${calendlyDoc.eventTypeName}${calendlyDoc.eventTypeDuration ? ` (${calendlyDoc.eventTypeDuration} min)` : ''}`
                                : 'Using your Calendly scheduling URL.'}
                          </div>
                        )}

                        {(calendlyDoc?.schedulingUrl ||
                          agent.widgetConfig?.leadCollection?.bookingLink) && (
                          <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-600">
                            <span className="truncate">
                              {calendlyDoc?.schedulingUrl ||
                                agent.widgetConfig?.leadCollection?.bookingLink}
                            </span>
                            <a
                              href={
                                calendlyDoc?.schedulingUrl ||
                                agent.widgetConfig?.leadCollection?.bookingLink
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex shrink-0 items-center gap-1 font-medium text-blue-600 hover:underline"
                            >
                              Open
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </a>
                          </div>
                        )}
                      </div>

                      {/* Live Calendly API Tools */}
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <button
                          type="button"
                          onClick={handleCheckAvailability}
                          disabled={
                            loadingAvailability ||
                            (!calendlyDoc?.eventTypeUri && calendlyEventTypes.length === 0)
                          }
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {loadingAvailability ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CalendarClock className="h-3.5 w-3.5 text-blue-600" />
                          )}
                          <span>Availability</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleCreateSingleUseLink}
                          disabled={
                            creatingSingleUse ||
                            (!calendlyDoc?.eventTypeUri && calendlyEventTypes.length === 0)
                          }
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {creatingSingleUse ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Link2 className="h-3.5 w-3.5 text-blue-600" />
                          )}
                          <span>1-Use Link</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleSubscribeWebhook}
                          disabled={subscribingWebhook}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${
                            calendlyDoc?.webhookUri
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          {subscribingWebhook ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Webhook className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {calendlyDoc?.webhookUri ? 'Webhook Active' : 'Enable Webhook'}
                          </span>
                        </button>
                      </div>

                      {availabilitySlots.length > 0 && (
                        <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
                          <p className="text-xs font-semibold text-gray-800">
                            Upcoming Available Times
                          </p>
                          <div className="mt-2 grid grid-cols-2 gap-1.5">
                            {availabilitySlots.slice(0, 6).map((slot) => (
                              <a
                                key={slot.start_time}
                                href={slot.scheduling_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-gray-700 hover:border-blue-300 hover:text-blue-700"
                              >
                                {formatSlotTime(slot.start_time)}
                              </a>
                            ))}
                          </div>
                        </div>
                      )}

                      {singleUseUrl && (
                        <div className="flex items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-2.5 text-xs">
                          <span className="truncate font-mono text-[11px] text-blue-900">
                            {singleUseUrl}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyUrl(singleUseUrl)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-semibold text-blue-700 ring-1 ring-blue-200 hover:bg-blue-50"
                          >
                            {copiedSingleUse ? (
                              <>
                                <Check className="h-3 w-3" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-1">
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={handleDisconnectIntegration}
                          className="text-xs font-medium text-red-600 hover:text-red-700 hover:underline disabled:opacity-60"
                        >
                          Disconnect Calendly
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveIntegration(null)}
                          className="rounded-lg bg-gray-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-gray-800"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <p className="text-xs leading-relaxed text-gray-500">
                        {activeIntegration.helperText}
                      </p>

                      <button
                        type="button"
                        onClick={handleStartCalendlyOAuth}
                        disabled={oauthPending || isSaving}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200 transition-all duration-150 hover:bg-emerald-600 hover:text-white hover:ring-emerald-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {oauthPending || isSaving ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden={true} />
                        ) : (
                          <Plus className="h-4 w-4" aria-hidden={true} />
                        )}
                        <span>
                          {oauthPending
                            ? 'Waiting for Calendly authorization...'
                            : isSaving
                              ? 'Connecting...'
                              : 'Connect'}
                        </span>
                      </button>

                      {activeConnected && (
                        <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-xs">
                          <span className="truncate text-gray-700">
                            Current link: {getIntegrationValue(activeIntegration)}
                          </span>
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={handleDisconnectIntegration}
                            className="shrink-0 font-medium text-red-600 hover:underline"
                          >
                            Disconnect
                          </button>
                        </div>
                      )}

                      <div className="pt-1 text-center">
                        <button
                          type="button"
                          onClick={() => setShowManualCalendly((prev) => !prev)}
                          className="text-xs font-medium text-gray-500 hover:text-gray-800 hover:underline"
                        >
                          {showManualCalendly
                            ? 'Hide manual scheduling URL'
                            : 'Or paste scheduling URL manually'}
                        </button>
                      </div>

                      {showManualCalendly && (
                        <form onSubmit={handleSaveIntegration} className="space-y-3 border-t border-gray-100 pt-3">
                          <div>
                            <label
                              htmlFor="integration-config-input"
                              className="mb-1.5 block text-xs font-medium text-gray-700"
                            >
                              {activeIntegration.fieldLabel}
                            </label>
                            <input
                              id="integration-config-input"
                              type="url"
                              inputMode="url"
                              required
                              value={configValue}
                              onChange={(e) => setConfigValue(e.target.value)}
                              placeholder={activeIntegration.fieldPlaceholder}
                              className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition-colors focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                            />
                          </div>
                          <button
                            type="submit"
                            disabled={isSaving}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60"
                          >
                            {isSaving ? 'Saving...' : 'Save Scheduling URL'}
                          </button>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              ) : (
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
              )}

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
