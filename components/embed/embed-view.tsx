'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Check,
  Code2,
  Copy,
  Monitor,
  X,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { VoiceAgent } from '@/lib/types';

type EmbedFormat = 'html' | 'nextjs' | 'react';

type PlatformKey =
  | 'general'
  | 'nextjs'
  | 'react'
  | 'wordpress'
  | 'shopify'
  | 'squarespace'
  | 'wix'
  | 'webflow'
  | 'custom-html';

const PLATFORMS: {
  key: PlatformKey;
  emoji: string;
  label: string;
  heading: string;
  tip: string;
}[] = [
  {
    key: 'general',
    emoji: '🌐',
    label: 'General',
    heading: '🌐 General Installation Instructions',
    tip: 'For specific platform instructions, click on your platform tab above (Next.js, React, WordPress, Shopify, etc.) for detailed step-by-step guidance.',
  },
  {
    key: 'nextjs',
    emoji: '▲',
    label: 'Next.js',
    heading: '▲ Next.js Installation Instructions',
    tip: 'The universal <script src="..." async></script> tag contains no inline curly braces, so it works directly inside Next.js JSX (app/layout.tsx or app/page.tsx) as well as plain HTML.',
  },
  {
    key: 'react',
    emoji: '⚛️',
    label: 'React',
    heading: '⚛️ React Installation Instructions',
    tip: 'Paste the universal <script src="..." async></script> tag into index.html (works in all React versions) or directly inside JSX in React 19+.',
  },
  {
    key: 'wordpress',
    emoji: '📝',
    label: 'WordPress',
    heading: '📝 WordPress Installation Instructions',
    tip: 'If you use a caching plugin (like WP Rocket or W3 Total Cache), clear your site cache after saving so the chatbot script appears immediately.',
  },
  {
    key: 'shopify',
    emoji: '🛒',
    label: 'Shopify',
    heading: '🛒 Shopify Installation Instructions',
    tip: 'Always duplicate your active Shopify theme before editing theme.liquid so you have an instant backup.',
  },
  {
    key: 'squarespace',
    emoji: '🎨',
    label: 'Squarespace',
    heading: '🎨 Squarespace Installation Instructions',
    tip: 'Code Injection in Squarespace requires a Business or Commerce plan. Use the Footer injection box so it loads across all pages.',
  },
  {
    key: 'wix',
    emoji: '✨',
    label: 'Wix',
    heading: '✨ Wix Installation Instructions',
    tip: 'Set "Add Code to Pages" to All Pages and place the snippet in Body - end for the fastest page load.',
  },
  {
    key: 'webflow',
    emoji: '🌊',
    label: 'Webflow',
    heading: '🌊 Webflow Installation Instructions',
    tip: 'Custom code added in Webflow Project Settings only renders on your published domain, not inside the Designer preview.',
  },
  {
    key: 'custom-html',
    emoji: '💻',
    label: 'Custom HTML',
    heading: '💻 Custom HTML Installation Instructions',
    tip: 'Using async ensures the widget script loads without blocking your page rendering or affecting Core Web Vitals.',
  },
];

export function EmbedView({
  scopedAgentId,
  embedded = false,
}: {
  scopedAgentId?: string;
  embedded?: boolean;
} = {}) {
  const router = useRouter();
  const { isLoading, agents } = useApp();
  const [selectedId, setSelectedId] = useState<string>(scopedAgentId || '');
  const [tutorialOpen, setTutorialOpen] = useState(false);

  const effectiveId = scopedAgentId || selectedId;
  const selectedAgent = useMemo(
    () => agents.find((a) => a.id === effectiveId) || agents[0] || null,
    [agents, effectiveId]
  );

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <Skeleton className="h-9 w-44" />
          <Skeleton className="h-9 w-44 rounded-lg" />
        </div>
        <div className="space-y-4 sm:space-y-6">
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-6 space-y-3">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-full max-w-md" />
            <Skeleton className="h-10 w-80 rounded-lg" />
          </div>
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-6 space-y-4">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-4 w-full max-w-lg" />
            <Skeleton className="h-36 w-full rounded-lg bg-white" />
            <Skeleton className="h-36 w-full rounded-lg bg-white" />
          </div>
        </div>
      </div>
    );
  }

  if (agents.length === 0 || !selectedAgent) {
    return (
      <div className="space-y-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="inline-flex items-center gap-3">
            <h1 className="text-3xl font-bold text-gray-900">Installation</h1>
          </div>
        </div>

        <EmptyState
          icon={Code2}
          title="No voice chatbots to install yet"
          description="Create your first website voice chatbot first, then copy its Chatbot ID and embed snippets here."
          actionLabel="Create Chatbot"
          onAction={() => router.push('/create-chatbot')}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-3">
            <h1 className="text-3xl font-bold text-gray-900">Installation</h1>
            <button
              type="button"
              onClick={() => setTutorialOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 bg-blue-600 text-sm font-semibold text-white shadow-xs ring-1 ring-inset ring-blue-600 transition-all duration-150 rounded-lg px-2.5 py-1.5 hover:bg-blue-700 hover:ring-blue-700"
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

        {!embedded && agents.length > 1 && (
          <div className="flex items-center gap-3 self-start sm:self-auto">
            <select
              id="embed-agent-select"
              aria-label="Select chatbot"
              value={selectedAgent.id}
              onChange={(e) => setSelectedId(e.target.value)}
              className="min-h-[40px] rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-900 focus:border-blue-600 focus:outline-none"
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.businessName})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <EmbedEditor
        key={selectedAgent.id}
        selectedAgent={selectedAgent}
        tutorialOpen={tutorialOpen}
        onCloseTutorial={() => setTutorialOpen(false)}
      />
    </div>
  );
}

const INSTALL_ORIGIN =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') ||
  'https://new-cadence-abvmp85aw-monjwok-engs-projects.vercel.app';

function EmbedEditor({
  selectedAgent,
  tutorialOpen,
  onCloseTutorial,
}: {
  selectedAgent: VoiceAgent;
  tutorialOpen: boolean;
  onCloseTutorial: () => void;
}) {
  const { pushToast } = useApp();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [embedFormat, setEmbedFormat] = useState<EmbedFormat>('html');
  const [activePlatform, setActivePlatform] = useState<PlatformKey>('general');
  const origin = INSTALL_ORIGIN;

  const id = selectedAgent.id || 'your_chatbot_id';

  const universalJsEmbedCode = `<script src="${origin}/widget/${id}.js" async></script>`;

  const jsEmbedCode = universalJsEmbedCode;

  const htmlIframeEmbedCode = `<iframe\n  src="${origin}/embed/widget/${id}"\n  width="400"\n  height="600"\n  frameborder="0"\n  allow="microphone; autoplay; clipboard-write"\n  referrerpolicy="strict-origin">\n</iframe>`;

  const jsxIframeEmbedCode = `<iframe\n  src="${origin}/embed/widget/${id}"\n  width={400}\n  height={600}\n  style={{ border: 'none' }}\n  allow="microphone; autoplay; clipboard-write"\n  referrerPolicy="strict-origin"\n/>`;

  const iframeEmbedCode =
    embedFormat === 'html' ? htmlIframeEmbedCode : jsxIframeEmbedCode;

  const htmlInlineEmbedCode = `<!-- Add container(s) where you want the chat -->\n<div class="cadence-chat-widget" data-chatbot-id="${id}" style="width: 100%; height: 600px;"></div>\n\n<!-- Include the universal script with ?hideBubble=true -->\n<script src="${origin}/widget/${id}.js?hideBubble=true" async></script>`;

  const jsxInlineEmbedCode = `{/* Add container(s) where you want the chat */}\n<div\n  className="cadence-chat-widget"\n  data-chatbot-id="${id}"\n  style={{ width: '100%', height: '600px' }}\n/>\n\n{/* Include the universal script with ?hideBubble=true */}\n<script src="${origin}/widget/${id}.js?hideBubble=true" async></script>`;

  const inlineEmbedCode =
    embedFormat === 'html' ? htmlInlineEmbedCode : jsxInlineEmbedCode;

  const handleCopyText = async (
    key: string,
    text: string,
    toastTitle: string,
    toastDescription: string
  ) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      pushToast({
        title: toastTitle,
        description: toastDescription,
        variant: 'success',
      });
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      pushToast({
        title: 'Copy failed',
        description: 'Select the text and copy it manually.',
        variant: 'error',
      });
    }
  };

  const selectedPlatformMeta =
    PLATFORMS.find((p) => p.key === activePlatform) || PLATFORMS[0];

  return (
    <>
      <div className="space-y-4 sm:space-y-6">
        {/* Card 1: Chatbot ID */}
        <div className="bg-blue-50 shadow-sm rounded-xl border border-blue-200">
          <div className="p-6">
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
                <h3 className="text-base font-bold text-blue-900">
                  Chatbot ID
                </h3>
                <p className="text-sm font-normal text-blue-700 mt-1">
                  This is your unique chatbot identifier. Use this ID when
                  integrating with third-party platforms like WordPress plugins.
                </p>
                <div className="flex items-center gap-2 mt-4">
                  <code className="select-all bg-blue-100 font-mono text-sm text-blue-800 rounded-lg px-3 py-2">
                    {id}
                  </code>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(
                        'chatbot-id',
                        id,
                        'Chatbot ID copied',
                        'Use this identifier for plugins and custom integrations.'
                      )
                    }
                    className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 transition-all duration-150 rounded-md px-2 py-1 hover:bg-blue-100 hover:text-blue-500"
                  >
                    {copiedKey === 'chatbot-id' ? (
                      <Check
                        className="h-4 w-4 text-green-600"
                        aria-hidden="true"
                      />
                    ) : (
                      <svg
                        aria-hidden="true"
                        className="h-4 w-4"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="currentColor"
                        viewBox="0 0 256 256"
                      >
                        <path d="M216,32H88a8,8,0,0,0-8,8V80H40a8,8,0,0,0-8,8V216a8,8,0,0,0,8,8H168a8,8,0,0,0,8-8V176h40a8,8,0,0,0,8-8V40A8,8,0,0,0,216,32Zm-8,128H176V88a8,8,0,0,0-8-8H96V48H208Z" />
                      </svg>
                    )}
                    {copiedKey === 'chatbot-id' ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Embed Options */}
        <div className="bg-blue-50 shadow-sm rounded-xl border border-blue-200">
          <div className="p-6">
            <div className="flex items-start gap-3">
              <Code2
                className="h-6 w-6 shrink-0 text-blue-600"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-blue-900">
                      Embed Options
                    </h3>
                    <p className="text-sm font-normal text-blue-700 mt-1">
                      Choose between three embedding methods and select HTML,
                      Next.js, or React.
                    </p>
                  </div>
                  <div
                    role="group"
                    aria-label="Code format"
                    className="inline-flex rounded-lg border border-blue-200 bg-white p-1"
                  >
                    {(
                      [
                        { key: 'html', label: 'HTML' },
                        { key: 'nextjs', label: 'Next.js' },
                        { key: 'react', label: 'React' },
                      ] as const
                    ).map((fmt) => {
                      const active = embedFormat === fmt.key;
                      return (
                        <button
                          key={fmt.key}
                          type="button"
                          onClick={() => setEmbedFormat(fmt.key)}
                          className={
                            active
                              ? 'rounded-md bg-blue-600 px-3 py-1 text-xs font-semibold text-white transition-colors'
                              : 'rounded-md px-3 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 transition-colors'
                          }
                        >
                          {fmt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4 space-y-4">
                  {/* Option 1: JavaScript Embed */}
                  <div className="bg-white rounded-lg border border-blue-200 p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <h4 className="text-sm font-semibold text-blue-900">
                        Universal JavaScript Embed
                      </h4>
                      <span className="inline-flex items-center bg-green-100 text-xs font-medium text-green-800 rounded px-2 py-0.5">
                        Works Everywhere
                      </span>
                    </div>
                    <p className="text-xs text-blue-700 mb-3">
                      One snippet for HTML, React, Next.js, WordPress, Shopify,
                      and any website builder. Zero inline JS so it pastes
                      cleanly into JSX too.
                    </p>
                    <div className="relative bg-blue-50 rounded-lg p-3">
                      <code className="block select-all whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-blue-800 pr-16">
                        {jsEmbedCode}
                      </code>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(
                            'javascript',
                            jsEmbedCode,
                            'Embed script copied',
                            'Paste into your HTML, React JSX, or Next.js layout to launch the floating chatbot.'
                          )
                        }
                        className="absolute inline-flex items-center gap-1 text-xs font-medium text-blue-600 transition-all duration-150 right-2 top-2 rounded-md px-2 py-1 hover:bg-blue-200 hover:text-blue-500"
                      >
                        {copiedKey === 'javascript' ? (
                          <Check
                            className="h-3 w-3 text-green-600"
                            aria-hidden="true"
                          />
                        ) : (
                          <Copy className="h-3 w-3" aria-hidden="true" />
                        )}
                        {copiedKey === 'javascript' ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>

                  {/* Option 2: iFrame Embed */}
                  <div className="bg-white rounded-lg border border-blue-200 p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <h4 className="text-sm font-semibold text-blue-900">
                        iFrame Embed
                      </h4>
                      <span className="inline-flex items-center bg-amber-100 text-xs font-medium text-amber-800 rounded px-2 py-0.5">
                        Advanced
                      </span>
                    </div>
                    <p className="text-xs text-blue-700 mb-3">
                      For specific positioning or when JavaScript is restricted.
                      You control size and placement.
                    </p>
                    <div className="relative bg-blue-50 rounded-lg p-3">
                      <code className="block select-all whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-blue-800 pr-16">
                        {iframeEmbedCode}
                      </code>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(
                            'iframe',
                            iframeEmbedCode,
                            'iFrame Embed copied',
                            'Paste into any HTML section or container.'
                          )
                        }
                        className="absolute inline-flex items-center gap-1 text-xs font-medium text-blue-600 transition-all duration-150 right-2 top-2 rounded-md px-2 py-1 hover:bg-blue-200 hover:text-blue-500"
                      >
                        {copiedKey === 'iframe' ? (
                          <Check
                            className="h-3 w-3 text-green-600"
                            aria-hidden="true"
                          />
                        ) : (
                          <Copy className="h-3 w-3" aria-hidden="true" />
                        )}
                        {copiedKey === 'iframe' ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <div className="text-xs text-blue-600 mt-2">
                      💡 You can adjust width and height values to fit your
                      design
                    </div>
                  </div>

                  {/* Option 3: Inline Container */}
                  <div className="bg-white rounded-lg border border-blue-200 p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <h4 className="text-sm font-semibold text-blue-900">
                        Inline Container
                      </h4>
                      <span className="inline-flex items-center bg-purple-100 text-xs font-medium text-purple-800 rounded px-2 py-0.5">
                        Advanced
                      </span>
                    </div>
                    <p className="text-xs text-blue-700 mb-3">
                      Embed the chat widget inside specific containers on your
                      page. Add{' '}
                      <code className="bg-blue-100 rounded px-1">
                        class=&quot;cadence-chat-widget&quot;
                      </code>{' '}
                      and{' '}
                      <code className="bg-blue-100 rounded px-1">
                        data-chatbot-id=&quot;{id}&quot;
                      </code>{' '}
                      to any div. Use{' '}
                      <code className="bg-blue-100 rounded px-1">
                        ?hideBubble=true
                      </code>{' '}
                      to hide the floating bubble.
                    </p>
                    <div className="relative bg-blue-50 rounded-lg p-3">
                      <code className="block select-all whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-blue-800 pr-16">
                        {inlineEmbedCode}
                      </code>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(
                            'inline',
                            inlineEmbedCode,
                            'Inline Container code copied',
                            'Add the container div and script wherever you want inline chat.'
                          )
                        }
                        className="absolute inline-flex items-center gap-1 text-xs font-medium text-blue-600 transition-all duration-150 right-2 top-2 rounded-md px-2 py-1 hover:bg-blue-200 hover:text-blue-500"
                      >
                        {copiedKey === 'inline' ? (
                          <Check
                            className="h-3 w-3 text-green-600"
                            aria-hidden="true"
                          />
                        ) : (
                          <Copy className="h-3 w-3" aria-hidden="true" />
                        )}
                        {copiedKey === 'inline' ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <div className="text-xs text-blue-600 mt-2">
                      💡 You can add multiple containers on the same page - the
                      widget will appear in all of them!
                    </div>
                  </div>
                </div>

                {selectedAgent.status !== 'Active' && (
                  <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
                    This chatbot is currently{' '}
                    <strong>{selectedAgent.status}</strong>. Switch its status
                    to <strong>Active</strong> in the Dashboard header so
                    external website visitors can load it.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Card 3: Platform-Specific Instructions */}
      <div className="bg-green-50 shadow-sm rounded-xl border border-green-200">
        <div className="p-6">
          <div className="flex items-start gap-3">
            <Monitor
              className="h-6 w-6 shrink-0 text-green-600"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <h3 className="text-base font-bold text-green-900">
                Platform-Specific Instructions
              </h3>
              <p className="text-sm font-normal text-green-700 mt-1">
                Choose your platform for detailed installation steps:
              </p>

              <div className="mt-4">
                <div className="flex flex-wrap gap-2 mb-4">
                  {PLATFORMS.map((platform) => {
                    const isActive = activePlatform === platform.key;
                    return (
                      <button
                        key={platform.key}
                        type="button"
                        onClick={() => setActivePlatform(platform.key)}
                        className={
                          isActive
                            ? 'inline-flex items-center gap-2 text-sm font-medium transition-all duration-150 rounded-lg border px-3 py-2 bg-green-600 text-white border-green-600'
                            : 'inline-flex items-center gap-2 text-sm font-medium transition-all duration-150 rounded-lg border px-3 py-2 bg-white text-green-700 border-green-300 hover:bg-green-100'
                        }
                      >
                        <span>{platform.emoji}</span>
                        {platform.label}
                      </button>
                    );
                  })}
                </div>

                <div className="bg-white rounded-lg border border-green-200 p-4">
                  <div className="space-y-4">
                    <h4 className="flex items-center gap-2 text-lg font-semibold text-gray-900">
                      {selectedPlatformMeta.heading}
                    </h4>

                    {activePlatform === 'general' && (
                      <ol className="list-inside list-decimal text-sm text-gray-700 space-y-3">
                        <li>
                          <strong>Copy the embed code:</strong> Click the
                          &quot;Copy&quot; button next to the embed code above
                          to copy it to your clipboard.
                        </li>
                        <li>
                          <strong>Access your website&apos;s HTML:</strong> Open
                          your website&apos;s HTML file or access your content
                          management system (WordPress, Shopify, Squarespace,
                          etc.).
                        </li>
                        <li>
                          <strong>Paste the embed code:</strong> Add the embed
                          code anywhere in your HTML - in the{' '}
                          <code className="bg-gray-100 text-xs rounded px-1 py-0.5">
                            &lt;head&gt;
                          </code>{' '}
                          section or before the closing{' '}
                          <code className="bg-gray-100 text-xs rounded px-1 py-0.5">
                            &lt;/body&gt;
                          </code>{' '}
                          tag. Both work perfectly!
                        </li>
                        <li>
                          <strong>Save and publish:</strong> Save your changes
                          and publish/update your website. The chatbot will
                          appear automatically on your site.
                        </li>
                      </ol>
                    )}

                    {activePlatform === 'nextjs' && (
                      <ol className="list-inside list-decimal text-sm text-gray-700 space-y-3">
                        <li>
                          <strong>Copy the Universal Embed:</strong> Copy the{' '}
                          <code className="bg-gray-100 text-xs rounded px-1 py-0.5">
                            &lt;script src=&quot;...&quot; async&gt;&lt;/script&gt;
                          </code>{' '}
                          snippet above.
                        </li>
                        <li>
                          <strong>Paste into your layout or page:</strong> Open{' '}
                          <code className="bg-gray-100 text-xs rounded px-1 py-0.5">
                            app/layout.tsx
                          </code>{' '}
                          or{' '}
                          <code className="bg-gray-100 text-xs rounded px-1 py-0.5">
                            app/page.tsx
                          </code>{' '}
                          and paste the snippet directly inside your JSX.
                        </li>
                        <li>
                          <strong>Save and preview:</strong> Next.js and React
                          19 automatically hoist and run the async script
                          without any extra imports.
                        </li>
                      </ol>
                    )}

                    {activePlatform === 'react' && (
                      <ol className="list-inside list-decimal text-sm text-gray-700 space-y-3">
                        <li>
                          <strong>Copy the Universal Embed:</strong> Copy the{' '}
                          <code className="bg-gray-100 text-xs rounded px-1 py-0.5">
                            &lt;script src=&quot;...&quot; async&gt;&lt;/script&gt;
                          </code>{' '}
                          snippet above.
                        </li>
                        <li>
                          <strong>Paste into React:</strong> Paste it into{' '}
                          <code className="bg-gray-100 text-xs rounded px-1 py-0.5">
                            index.html
                          </code>{' '}
                          before{' '}
                          <code className="bg-gray-100 text-xs rounded px-1 py-0.5">
                            &lt;/body&gt;
                          </code>{' '}
                          (works in every React version), or directly in JSX on
                          React 19+.
                        </li>
                        <li>
                          <strong>For inline embeds:</strong> Switch the format
                          toggle above to <strong>React</strong> for JSX-ready{' '}
                          <code className="bg-gray-100 text-xs rounded px-1 py-0.5">
                            className
                          </code>{' '}
                          and{' '}
                          <code className="bg-gray-100 text-xs rounded px-1 py-0.5">
                            style
                          </code>{' '}
                          props.
                        </li>
                      </ol>
                    )}

                    {activePlatform === 'wordpress' && (
                      <ol className="list-inside list-decimal text-sm text-gray-700 space-y-3">
                        <li>
                          <strong>Install a header/footer plugin:</strong> In
                          your WordPress admin dashboard, go to Plugins &rarr;
                          Add New and install <strong>WPCode</strong> (or Insert
                          Headers and Footers).
                        </li>
                        <li>
                          <strong>Open Code Snippets:</strong> Navigate to Code
                          Snippets &rarr; Header &amp; Footer in your WordPress
                          sidebar.
                        </li>
                        <li>
                          <strong>Paste the JavaScript Embed:</strong> Copy the
                          JavaScript Embed snippet above and paste it into the{' '}
                          <strong>Footer</strong> section.
                        </li>
                        <li>
                          <strong>Save Changes:</strong> Click Save Changes and
                          visit your live WordPress site to verify the floating
                          chatbot launcher appears.
                        </li>
                      </ol>
                    )}

                    {activePlatform === 'shopify' && (
                      <ol className="list-inside list-decimal text-sm text-gray-700 space-y-3">
                        <li>
                          <strong>Open Theme Editor:</strong> From your Shopify
                          Admin, go to Online Store &rarr; Themes, click
                          &hellip; on your current theme, and select{' '}
                          <strong>Edit code</strong>.
                        </li>
                        <li>
                          <strong>Locate theme.liquid:</strong> Under the Layout
                          folder, click{' '}
                          <code className="bg-gray-100 text-xs rounded px-1 py-0.5">
                            theme.liquid
                          </code>
                          .
                        </li>
                        <li>
                          <strong>Paste before &lt;/body&gt;:</strong> Scroll to
                          the bottom and paste your JavaScript Embed snippet
                          right before the closing{' '}
                          <code className="bg-gray-100 text-xs rounded px-1 py-0.5">
                            &lt;/body&gt;
                          </code>{' '}
                          tag.
                        </li>
                        <li>
                          <strong>Save:</strong> Click Save in the top right and
                          preview your storefront.
                        </li>
                      </ol>
                    )}

                    {activePlatform === 'squarespace' && (
                      <ol className="list-inside list-decimal text-sm text-gray-700 space-y-3">
                        <li>
                          <strong>Open Code Injection:</strong> In your
                          Squarespace dashboard, go to Website &rarr; Pages
                          &rarr; Website Tools &rarr;{' '}
                          <strong>Code Injection</strong>.
                        </li>
                        <li>
                          <strong>Paste into Footer:</strong> Copy the
                          JavaScript Embed snippet above and paste it inside the{' '}
                          <strong>Footer</strong> text area.
                        </li>
                        <li>
                          <strong>Save changes:</strong> Click Save at the top
                          left and refresh your published Squarespace site.
                        </li>
                      </ol>
                    )}

                    {activePlatform === 'wix' && (
                      <ol className="list-inside list-decimal text-sm text-gray-700 space-y-3">
                        <li>
                          <strong>Open Custom Code Settings:</strong> In your
                          Wix Dashboard, go to Settings &rarr; Advanced &rarr;{' '}
                          <strong>Custom Code</strong>.
                        </li>
                        <li>
                          <strong>Add Code to Body - end:</strong> Click + Add
                          Custom Code, paste the JavaScript Embed snippet, and
                          choose <strong>Body - end</strong>.
                        </li>
                        <li>
                          <strong>Apply to All Pages:</strong> Select Load code
                          on each new page under All Pages and click Apply.
                        </li>
                      </ol>
                    )}

                    {activePlatform === 'webflow' && (
                      <ol className="list-inside list-decimal text-sm text-gray-700 space-y-3">
                        <li>
                          <strong>Open Project Settings:</strong> In Webflow,
                          open your site&apos;s Project Settings and select the{' '}
                          <strong>Custom Code</strong> tab.
                        </li>
                        <li>
                          <strong>Paste in Footer Code:</strong> Paste the
                          JavaScript Embed snippet inside the{' '}
                          <strong>Footer Code</strong> box.
                        </li>
                        <li>
                          <strong>Save and Publish:</strong> Click Save Changes,
                          then publish your Webflow site to your domain.
                        </li>
                      </ol>
                    )}

                    {activePlatform === 'custom-html' && (
                      <ol className="list-inside list-decimal text-sm text-gray-700 space-y-3">
                        <li>
                          <strong>Copy your preferred embed:</strong> Use the
                          JavaScript Embed for a floating widget, or the Inline
                          Container / iFrame snippet for a fixed page section.
                        </li>
                        <li>
                          <strong>Insert into your template:</strong> Add the
                          snippet to your shared layout file before{' '}
                          <code className="bg-gray-100 text-xs rounded px-1 py-0.5">
                            &lt;/body&gt;
                          </code>
                          .
                        </li>
                        <li>
                          <strong>Deploy &amp; verify:</strong> Deploy your
                          build and confirm the widget initializes cleanly in
                          the browser.
                        </li>
                      </ol>
                    )}

                    <div className="bg-blue-50 rounded-lg border border-blue-200 p-4">
                      <p className="text-sm text-blue-800">
                        <strong>💡 Tip:</strong> {selectedPlatformMeta.tip}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Video Tutorial & Quick Walkthrough Modal */}
      {tutorialOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-tutorial-title"
          onClick={onCloseTutorial}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="install-tutorial-title"
                  className="font-display text-lg font-bold text-neutral-950"
                >
                  How to Install {selectedAgent.name}
                </h2>
                <p className="mt-1 text-xs text-neutral-500">
                  Go live on any website in under two minutes.
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseTutorial}
                aria-label="Close installation guide"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <ol className="mt-5 space-y-3.5 text-sm text-neutral-700">
              <li className="rounded-xl border border-blue-100 bg-blue-50 p-3.5">
                <p className="font-semibold text-blue-900">
                  1. Copy the JavaScript Embed snippet
                </p>
                <p className="mt-1 text-xs leading-relaxed text-blue-700">
                  Click Copy inside the recommended JavaScript Embed card or
                  copy your Chatbot ID for WordPress plugins.
                </p>
              </li>
              <li className="rounded-xl border border-blue-100 bg-blue-50 p-3.5">
                <p className="font-semibold text-blue-900">
                  2. Paste before &lt;/body&gt; on your website
                </p>
                <p className="mt-1 text-xs leading-relaxed text-blue-700">
                  Add the script once to your site footer template (HTML,
                  Next.js, WordPress WPCode, or Shopify theme.liquid).
                </p>
              </li>
              <li className="rounded-xl border border-blue-100 bg-blue-50 p-3.5">
                <p className="font-semibold text-blue-900">
                  3. Publish and test your floating orb
                </p>
                <p className="mt-1 text-xs leading-relaxed text-blue-700">
                  Make sure your chatbot status is Active, then click the
                  bottom-right launcher on your site to test live voice and text
                  answers.
                </p>
              </li>
            </ol>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onCloseTutorial}
                className="min-h-[40px] rounded-lg border border-neutral-200 px-4 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50 whitespace-nowrap"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  handleCopyText(
                    'javascript',
                    jsEmbedCode,
                    'JavaScript Embed copied',
                    'Paste before </body> on your website.'
                  );
                  onCloseTutorial();
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy JavaScript Embed
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
