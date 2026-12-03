'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bot,
  Check,
  Copy,
  KeyRound,
  Plug,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { ApiKeyItem, VoiceAgent } from '@/lib/types';

type AccessLevel = 'standard' | 'readonly' | 'full' | 'custom';
type ChatbotScope = 'all' | 'specific';

interface PermissionGroup {
  id: string;
  label: string;
  description: string;
}

const PERMISSION_GROUPS: PermissionGroup[] = [
  {
    id: 'chatbots',
    label: 'Chatbots',
    description: 'Read configuration, status, and widget settings',
  },
  {
    id: 'knowledge',
    label: 'Knowledge',
    description: 'Manage websites, documents, Q&A, and auto-sync jobs',
  },
  {
    id: 'conversations',
    label: 'Conversations & Leads',
    description: 'Inspect transcripts, analytics, and captured leads',
  },
  {
    id: 'settings',
    label: 'Workspace Settings',
    description: 'Read or update workspace metadata and branding',
  },
  {
    id: 'billing',
    label: 'Billing & Usage',
    description: 'View plan quotas and invoices',
  },
  {
    id: 'tokens',
    label: 'API Tokens',
    description: 'Create or revoke programmatic access tokens',
  },
];

type CustomMatrix = Record<string, { read: boolean; write: boolean }>;

const DEFAULT_CUSTOM_MATRIX: CustomMatrix = {
  chatbots: { read: true, write: false },
  knowledge: { read: true, write: true },
  conversations: { read: true, write: false },
  settings: { read: true, write: false },
  billing: { read: false, write: false },
  tokens: { read: false, write: false },
};

interface TokenMetadata {
  accessLevel: AccessLevel;
  expiresInDays: number;
  expiresAtLabel: string;
  chatbotScope: ChatbotScope;
  chatbotIds: string[];
  customMatrix?: CustomMatrix;
}

interface McpConnectionItem {
  id: string;
  appName: string;
  clientType: 'Claude Desktop' | 'Cursor' | 'Windsurf' | 'Custom MCP Client';
  scopeLabel: string;
  connectedAt: string;
  status: 'Active';
}

const TOKEN_META_STORAGE_PREFIX = 'cadence_agent_token_meta_v1_';
const MCP_CONN_STORAGE_PREFIX = 'cadence_mcp_connections_v1_';

function readTokenMetadataMap(workspaceId: string): Record<string, TokenMetadata> {
  if (typeof window === 'undefined' || !workspaceId) return {};
  try {
    const raw = window.localStorage.getItem(`${TOKEN_META_STORAGE_PREFIX}${workspaceId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, TokenMetadata>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeTokenMetadataMap(workspaceId: string, map: Record<string, TokenMetadata>) {
  if (typeof window === 'undefined' || !workspaceId) return;
  try {
    window.localStorage.setItem(`${TOKEN_META_STORAGE_PREFIX}${workspaceId}`, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

function readMcpConnections(workspaceId: string): McpConnectionItem[] {
  if (typeof window === 'undefined' || !workspaceId) return [];
  try {
    const raw = window.localStorage.getItem(`${MCP_CONN_STORAGE_PREFIX}${workspaceId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as McpConnectionItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeMcpConnections(workspaceId: string, items: McpConnectionItem[]) {
  if (typeof window === 'undefined' || !workspaceId) return;
  try {
    window.localStorage.setItem(`${MCP_CONN_STORAGE_PREFIX}${workspaceId}`, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

const ACCESS_OPTIONS: {
  value: AccessLevel;
  label: string;
  ariaLabel: string;
  description: string;
}[] = [
  {
    value: 'standard',
    label: 'Standard',
    ariaLabel: 'Standard access',
    description: 'Recommended CLI access without token, billing, or integration writes.',
  },
  {
    value: 'readonly',
    label: 'Read only',
    ariaLabel: 'Read only access',
    description: 'Every read permission, no writes. Safe for analysis and reporting agents.',
  },
  {
    value: 'full',
    label: 'Full',
    ariaLabel: 'Full access',
    description: 'All self-service permissions your dashboard role can issue.',
  },
  {
    value: 'custom',
    label: 'Custom',
    ariaLabel: 'Custom access',
    description: 'Choose specific permissions from the matrix below.',
  },
];

const CHATBOT_SCOPE_OPTIONS: {
  value: ChatbotScope;
  label: string;
  description: string;
}[] = [
  {
    value: 'all',
    label: 'All accessible chatbots',
    description: 'The token follows your account role across current and future accessible chatbots.',
  },
  {
    value: 'specific',
    label: 'Specific chatbots',
    description: 'Limit the token to the selected chatbots only.',
  },
];

function formatAccessLabel(level?: AccessLevel): string {
  switch (level) {
    case 'readonly':
      return 'Read only';
    case 'full':
      return 'Full';
    case 'custom':
      return 'Custom';
    case 'standard':
    default:
      return 'Standard';
  }
}

export function AgentsView() {
  const { activeWorkspace } = useApp();
  return <AgentsViewContent key={activeWorkspace?.id || 'default'} />;
}

function AgentsViewContent() {
  const {
    activeWorkspace,
    activeRole,
    agents,
    apiKeys,
    createApiKey,
    deleteApiKey,
    pushToast,
  } = useApp();

  const workspaceId = activeWorkspace?.id || '';
  const canAdmin = activeRole === 'owner' || activeRole === 'admin';

  const [tokenName, setTokenName] = useState('');
  const [expiresInDays, setExpiresInDays] = useState('90');
  const [accessLevel, setAccessLevel] = useState<AccessLevel>('standard');
  const [chatbotScope, setChatbotScope] = useState<ChatbotScope>('all');
  const [selectedChatbotIds, setSelectedChatbotIds] = useState<string[]>([]);
  const [customMatrix, setCustomMatrix] = useState<CustomMatrix>(DEFAULT_CUSTOM_MATRIX);
  const [creatingToken, setCreatingToken] = useState(false);

  const [tokenMetaMap, setTokenMetaMap] = useState<Record<string, TokenMetadata>>(() =>
    readTokenMetadataMap(workspaceId)
  );
  const [newlyCreatedToken, setNewlyCreatedToken] = useState<{
    name: string;
    rawToken: string;
  } | null>(null);
  const [copiedNewToken, setCopiedNewToken] = useState(false);
  const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null);
  const [keyToRevoke, setKeyToRevoke] = useState<ApiKeyItem | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const [mcpConnections, setMcpConnections] = useState<McpConnectionItem[]>(() =>
    readMcpConnections(workspaceId)
  );
  const [mcpModalOpen, setMcpModalOpen] = useState(false);
  const [mcpClientType, setMcpClientType] =
    useState<McpConnectionItem['clientType']>('Claude Desktop');
  const [mcpAppName, setMcpAppName] = useState('Claude Desktop');
  const [copiedMcpSnippet, setCopiedMcpSnippet] = useState(false);

  const agentsById = useMemo(() => {
    const map = new Map<string, VoiceAgent>();
    agents.forEach((a) => map.set(a.id, a));
    return map;
  }, [agents]);

  const toggleChatbotSelection = (agentId: string) => {
    setSelectedChatbotIds((prev) =>
      prev.includes(agentId) ? prev.filter((id) => id !== agentId) : [...prev, agentId]
    );
  };

  const toggleCustomPermission = (groupId: string, mode: 'read' | 'write') => {
    setCustomMatrix((prev) => {
      const current = prev[groupId] || { read: false, write: false };
      const nextVal = !current[mode];
      return {
        ...prev,
        [groupId]: {
          read: mode === 'write' && nextVal ? true : mode === 'read' ? nextVal : current.read,
          write: mode === 'read' && !nextVal ? false : mode === 'write' ? nextVal : current.write,
        },
      };
    });
  };

  const handleCreateToken = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = tokenName.trim();
    if (!cleanName || !canAdmin || creatingToken) return;

    if (chatbotScope === 'specific' && agents.length > 0 && selectedChatbotIds.length === 0) {
      pushToast({
        title: 'Select at least one chatbot',
        description: 'Choose specific chatbots or switch back to All accessible chatbots.',
        variant: 'error',
      });
      return;
    }

    setCreatingToken(true);
    try {
      const { id, rawPreview } = await createApiKey(cleanName);
      const daysNum = Number(expiresInDays) || 90;
      const expiryDate = new Date(Date.now() + daysNum * 24 * 60 * 60 * 1000);
      const expiresAtLabel = expiryDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });

      const nextMeta: TokenMetadata = {
        accessLevel,
        expiresInDays: daysNum,
        expiresAtLabel,
        chatbotScope,
        chatbotIds: chatbotScope === 'specific' ? [...selectedChatbotIds] : [],
        customMatrix: accessLevel === 'custom' ? customMatrix : undefined,
      };

      const nextMap = { ...tokenMetaMap, [id]: nextMeta };
      setTokenMetaMap(nextMap);
      writeTokenMetadataMap(workspaceId, nextMap);

      setNewlyCreatedToken({ name: cleanName, rawToken: rawPreview });
      setCopiedNewToken(false);
      setTokenName('');
      pushToast({
        title: 'API token created',
        description: `Copy ${cleanName} now — it won't be displayed again.`,
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Failed to create token',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setCreatingToken(false);
    }
  };

  const handleCopyText = async (value: string, onSuccess: () => void) => {
    try {
      await navigator.clipboard.writeText(value);
      onSuccess();
    } catch {
      pushToast({
        title: 'Copy failed',
        description: 'Select and copy the text manually.',
        variant: 'error',
      });
    }
  };

  const handleConfirmRevoke = async () => {
    if (!keyToRevoke) return;
    const target = keyToRevoke;
    setKeyToRevoke(null);
    setRevokingId(target.id);
    try {
      await deleteApiKey(target.id);
      if (tokenMetaMap[target.id]) {
        const nextMap = { ...tokenMetaMap };
        delete nextMap[target.id];
        setTokenMetaMap(nextMap);
        writeTokenMetadataMap(workspaceId, nextMap);
      }
      pushToast({
        title: 'API token revoked',
        description: `${target.name} has been permanently revoked.`,
      });
    } catch (err) {
      pushToast({
        title: 'Revoke failed',
        description: err instanceof Error ? err.message : 'Unable to revoke token.',
        variant: 'error',
      });
    } finally {
      setRevokingId(null);
    }
  };

  const mcpSnippet = useMemo(() => {
    const tokenHint = newlyCreatedToken?.rawToken || 'cdnc_live_your_scoped_token';
    return JSON.stringify(
      {
        mcpServers: {
          cadence: {
            command: 'npx',
            args: ['-y', '@cadence-ai/mcp-server'],
            env: {
              CADENCE_API_TOKEN: tokenHint,
            },
          },
        },
      },
      null,
      2
    );
  }, [newlyCreatedToken]);

  const handleAddMcpConnection = (e: React.FormEvent) => {
    e.preventDefault();
    const label = mcpAppName.trim() || mcpClientType;
    const newItem: McpConnectionItem = {
      id: `mcp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      appName: label,
      clientType: mcpClientType,
      scopeLabel:
        accessLevel === 'readonly'
          ? 'Read only'
          : accessLevel === 'full'
            ? 'Full access'
            : 'Standard CLI/MCP',
      connectedAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      status: 'Active',
    };
    const next = [newItem, ...mcpConnections];
    setMcpConnections(next);
    writeMcpConnections(workspaceId, next);
    setMcpModalOpen(false);
    pushToast({
      title: 'MCP connection registered',
      description: `${label} is now listed in your workspace MCP connections.`,
      variant: 'success',
    });
  };

  const handleDisconnectMcp = (id: string) => {
    const next = mcpConnections.filter((item) => item.id !== id);
    setMcpConnections(next);
    writeMcpConnections(workspaceId, next);
    pushToast({ title: 'MCP connection removed' });
  };

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Agents</h1>
          <p className="mt-1 text-sm font-normal text-gray-500">
            Manage CLI, API, and MCP access for your Cadence account.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/docs/cli/mcp-server"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-700 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 hover:bg-gray-50"
          >
            MCP docs
          </Link>
          <Link
            href="/docs/cli/use-with-ai-agents"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-700 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 hover:bg-gray-50"
          >
            Agent guide
          </Link>
          <a
            href="/api/v2/openapi.json"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-700 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 hover:bg-gray-50"
          >
            OpenAPI
          </a>
          <a
            href="/.well-known/cadence-agent.json"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-700 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 hover:bg-gray-50"
          >
            Agent manifest
          </a>
        </div>
      </div>

      {/* CLI & Skill Banner Card */}
      <section className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-inset ring-gray-200">
        <div className="grid gap-5 p-5 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="flex gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
              <Bot className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-950">
                Use Cadence CLI with AI agents
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                Give your personal AI assistant a scoped CLI profile and the Cadence skill file
                so it can manage chatbots, knowledge, settings, conversations, and account tasks
                safely.
              </p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-gray-500">
                <span>Install CLI</span>
                <span aria-hidden="true">·</span>
                <span>Create scoped profile</span>
                <span aria-hidden="true">·</span>
                <span>Share skill file</span>
                <span aria-hidden="true">·</span>
                <span>Use JSON workflows</span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 lg:justify-end">
            <Link
              href="/docs/cli/use-with-ai-agents"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-blue-500"
            >
              Read guide
            </Link>
            <a
              href="/cadence-cli-skill.md"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center rounded-md bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 hover:bg-gray-50"
            >
              Skill file
            </a>
          </div>
        </div>
      </section>

      {/* Create API Token Card */}
      <section className="rounded-xl bg-white shadow-sm ring-1 ring-inset ring-gray-200">
        <div className="border-b border-gray-200 px-5 py-4">
          <h2 className="text-lg font-semibold text-gray-950">Create API token</h2>
        </div>

        <form onSubmit={handleCreateToken} className="space-y-6 p-5">
          <div className="grid gap-5 lg:grid-cols-2">
            <label htmlFor="agent-token-name" className="block space-y-2">
              <span className="block text-sm font-medium text-gray-900">Token name</span>
              <input
                id="agent-token-name"
                required
                name="name"
                aria-label="Token name"
                placeholder="Claude Desktop"
                value={tokenName}
                onChange={(e) => setTokenName(e.target.value)}
                className="block w-full rounded-md border-0 px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600"
              />
            </label>

            <label htmlFor="agent-token-expires" className="block space-y-2">
              <span className="block text-sm font-medium text-gray-900">Expires</span>
              <select
                id="agent-token-expires"
                name="expiresInDays"
                value={expiresInDays}
                onChange={(e) => setExpiresInDays(e.target.value)}
                className="block w-full rounded-md border-0 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600"
              >
                <option value="30">30 days</option>
                <option value="90">90 days</option>
                <option value="180">180 days</option>
                <option value="365">365 days</option>
              </select>
            </label>
          </div>

          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-gray-950">Access</h3>
              <p className="mt-1 text-xs text-gray-500">
                Choose the broad access profile first. Use custom for least-privilege agent tokens.
              </p>
            </div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              {ACCESS_OPTIONS.map((option) => {
                const selected = accessLevel === option.value;
                return (
                  <label
                    key={option.value}
                    className={`cursor-pointer rounded-lg border p-4 transition-all duration-150 ${
                      selected
                        ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="accessLevel"
                      className="sr-only"
                      aria-label={option.ariaLabel}
                      value={option.value}
                      checked={selected}
                      onChange={() => setAccessLevel(option.value)}
                    />
                    <span className="block text-sm font-semibold text-gray-950">
                      {option.label}
                    </span>
                    <span className="mt-1 block text-xs text-gray-500">
                      {option.description}
                    </span>
                  </label>
                );
              })}
            </div>

            {accessLevel === 'custom' && (
              <div className="overflow-hidden rounded-lg border border-gray-200 bg-gray-50/50">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50 text-gray-500">
                      <th className="px-4 py-2.5 font-semibold">Resource</th>
                      <th className="px-4 py-2.5 text-center font-semibold">Read</th>
                      <th className="px-4 py-2.5 text-center font-semibold">Write</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {PERMISSION_GROUPS.map((group) => {
                      const perms = customMatrix[group.id] || { read: false, write: false };
                      return (
                        <tr key={group.id}>
                          <td className="px-4 py-2.5">
                            <p className="font-medium text-gray-900">{group.label}</p>
                            <p className="text-[11px] text-gray-500">{group.description}</p>
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            <input
                              type="checkbox"
                              aria-label={`${group.label} read permission`}
                              checked={perms.read}
                              onChange={() => toggleCustomPermission(group.id, 'read')}
                              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-600"
                            />
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            <input
                              type="checkbox"
                              aria-label={`${group.label} write permission`}
                              checked={perms.write}
                              onChange={() => toggleCustomPermission(group.id, 'write')}
                              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-600"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-gray-950">Chatbot access</h3>
              <p className="mt-1 text-xs text-gray-500">
                Tokens can access all chatbots your role allows, or only the specific chatbots you
                select.
              </p>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {CHATBOT_SCOPE_OPTIONS.map((option) => {
                const selected = chatbotScope === option.value;
                return (
                  <label
                    key={option.value}
                    className={`cursor-pointer rounded-lg border p-4 transition-all duration-150 ${
                      selected
                        ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="chatbotScope"
                      className="sr-only"
                      aria-label={option.label}
                      value={option.value}
                      checked={selected}
                      onChange={() => setChatbotScope(option.value)}
                    />
                    <span className="block text-sm font-semibold text-gray-950">
                      {option.label}
                    </span>
                    <span className="mt-1 block text-xs text-gray-500">
                      {option.description}
                    </span>
                  </label>
                );
              })}
            </div>

            {chatbotScope === 'specific' && (
              <div className="rounded-lg border border-gray-200 bg-gray-50/60 p-4">
                {agents.length === 0 ? (
                  <p className="text-xs text-gray-500">
                    No chatbots in this workspace yet.{' '}
                    <Link
                      href="/create-chatbot"
                      className="font-medium text-blue-600 hover:underline"
                    >
                      Create a chatbot
                    </Link>{' '}
                    first or select All accessible chatbots.
                  </p>
                ) : (
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {agents.map((agent) => {
                      const checked = selectedChatbotIds.includes(agent.id);
                      return (
                        <label
                          key={agent.id}
                          className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors ${
                            checked
                              ? 'border-blue-600 bg-blue-50 text-gray-950'
                              : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleChatbotSelection(agent.id)}
                            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-600"
                          />
                          <span className="truncate font-medium">{agent.name}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {!canAdmin && (
            <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>Workspace Owner or Admin role is required to issue API tokens.</span>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!canAdmin || creatingToken || !tokenName.trim()}
              className="inline-flex items-center justify-center rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {creatingToken ? 'Creating...' : 'Create token'}
            </button>
          </div>
        </form>
      </section>

      {/* API Tokens Section */}
      <section className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-inset ring-gray-200">
        <div className="flex flex-col gap-3 border-b border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold text-gray-950">API Tokens</h2>
        </div>

        {newlyCreatedToken && (
          <div className="border-b border-emerald-200 bg-emerald-50/70 px-5 py-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-emerald-900">
                  Save &ldquo;{newlyCreatedToken.name}&rdquo; now — it won&apos;t be shown again
                </p>
                <code className="mt-1.5 block truncate rounded-md bg-white px-3 py-1.5 font-mono text-xs text-emerald-950 ring-1 ring-inset ring-emerald-200">
                  {newlyCreatedToken.rawToken}
                </code>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText(newlyCreatedToken.rawToken, () => {
                      setCopiedNewToken(true);
                      window.setTimeout(() => setCopiedNewToken(false), 2000);
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-md bg-white px-3 py-2 text-xs font-semibold text-emerald-900 shadow-sm ring-1 ring-inset ring-emerald-300 hover:bg-emerald-50"
                >
                  {copiedNewToken ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedNewToken ? 'Copied' : 'Copy token'}
                </button>
                <button
                  type="button"
                  onClick={() => setNewlyCreatedToken(null)}
                  aria-label="Dismiss token notice"
                  className="rounded-md p-1.5 text-emerald-700 hover:bg-emerald-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {apiKeys.length === 0 ? (
          <div className="px-5 py-8 text-sm text-gray-500">No API tokens yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/70 text-xs font-medium text-gray-500">
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Token</th>
                  <th className="px-5 py-3">Access</th>
                  <th className="px-5 py-3">Chatbots</th>
                  <th className="px-5 py-3">Expires</th>
                  <th className="px-5 py-3">Created</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {apiKeys.map((item) => {
                  const meta = tokenMetaMap[item.id];
                  const chatbotLabel =
                    meta?.chatbotScope === 'specific'
                      ? meta.chatbotIds.length === 1
                        ? agentsById.get(meta.chatbotIds[0])?.name || '1 chatbot'
                        : `${meta.chatbotIds.length} chatbots`
                      : 'All accessible';

                  return (
                    <tr key={item.id} className="hover:bg-gray-50/60">
                      <td className="px-5 py-3.5 font-medium text-gray-900">
                        <div className="flex items-center gap-2">
                          <KeyRound className="h-4 w-4 text-gray-400" />
                          <span>{item.name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="inline-flex items-center gap-1.5 font-mono text-xs text-gray-600 tabular-nums">
                          <span>{item.maskedKey}</span>
                          <button
                            type="button"
                            aria-label={`Copy masked token for ${item.name}`}
                            onClick={() =>
                              handleCopyText(item.maskedKey, () => {
                                setCopiedKeyId(item.id);
                                window.setTimeout(
                                  () => setCopiedKeyId((c) => (c === item.id ? null : c)),
                                  1800
                                );
                              })
                            }
                            className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                          >
                            {copiedKeyId === item.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-medium text-gray-700">
                        {formatAccessLabel(meta?.accessLevel)}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-gray-600">{chatbotLabel}</td>
                      <td className="px-5 py-3.5 font-mono text-xs text-gray-500 tabular-nums">
                        {meta?.expiresAtLabel || '90 days'}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-gray-500 tabular-nums">
                        {item.createdAt}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {canAdmin && (
                          <button
                            type="button"
                            disabled={revokingId === item.id}
                            onClick={() => setKeyToRevoke(item)}
                            className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-60"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* MCP Connections Section */}
      <section className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-inset ring-gray-200">
        <div className="flex flex-col gap-1 border-b border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-950">MCP connections</h2>
            <p className="text-sm text-gray-500">
              Browser-approved MCP connections from Claude and other AI apps.
            </p>
          </div>
          {mcpConnections.length > 0 && (
            <button
              type="button"
              onClick={() => setMcpModalOpen(true)}
              className="inline-flex w-fit items-center justify-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-700 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 hover:bg-gray-50"
            >
              Connect an MCP app
            </button>
          )}
        </div>

        {mcpConnections.length === 0 ? (
          <div className="flex flex-col gap-3 px-5 py-8 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-gray-500">No MCP connections yet.</p>
            <button
              type="button"
              onClick={() => setMcpModalOpen(true)}
              className="inline-flex w-fit items-center justify-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-700 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 hover:bg-gray-50"
            >
              Connect an MCP app
            </button>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {mcpConnections.map((conn) => (
              <div
                key={conn.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                    <Plug className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{conn.appName}</p>
                    <p className="text-xs text-gray-500">
                      {conn.clientType} · {conn.scopeLabel} · Connected{' '}
                      <span className="font-mono tabular-nums">{conn.connectedAt}</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-medium text-emerald-700">{conn.status}</span>
                  <button
                    type="button"
                    onClick={() => handleDisconnectMcp(conn.id)}
                    className="rounded-md px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    Disconnect
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Connect MCP Modal */}
      {mcpModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mcp-connect-title"
          onClick={() => setMcpModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-xl border border-gray-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="mcp-connect-title" className="text-lg font-semibold text-gray-950">
                  Connect an MCP app
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Add the Cadence MCP server to Claude Desktop, Cursor, or any MCP client.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMcpModalOpen(false)}
                aria-label="Close MCP modal"
                className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddMcpConnection} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="block text-xs font-medium text-gray-700">AI Client</span>
                  <select
                    value={mcpClientType}
                    onChange={(e) => {
                      const nextClient = e.target.value as McpConnectionItem['clientType'];
                      setMcpClientType(nextClient);
                      setMcpAppName(nextClient);
                    }}
                    className="block w-full rounded-md border-0 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600"
                  >
                    <option value="Claude Desktop">Claude Desktop</option>
                    <option value="Cursor">Cursor</option>
                    <option value="Windsurf">Windsurf</option>
                    <option value="Custom MCP Client">Custom MCP Client</option>
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="block text-xs font-medium text-gray-700">Connection Label</span>
                  <input
                    type="text"
                    required
                    value={mcpAppName}
                    onChange={(e) => setMcpAppName(e.target.value)}
                    placeholder="Claude Desktop (Work)"
                    className="block w-full rounded-md border-0 px-3 py-2 text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600"
                  />
                </label>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-700">MCP Configuration</span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(mcpSnippet, () => {
                        setCopiedMcpSnippet(true);
                        window.setTimeout(() => setCopiedMcpSnippet(false), 1800);
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-500"
                  >
                    {copiedMcpSnippet ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedMcpSnippet ? 'Copied' : 'Copy JSON'}
                  </button>
                </div>
                <pre className="overflow-x-auto rounded-lg bg-gray-950 p-3 font-mono text-xs text-gray-100">
                  {mcpSnippet}
                </pre>
              </div>

              <div className="flex items-center justify-between border-t border-gray-200 pt-4">
                <Link
                  href="/docs/cli/mcp-server"
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-medium text-gray-500 hover:text-gray-900"
                >
                  Read MCP server docs
                </Link>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMcpModalOpen(false)}
                    className="rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-700 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500"
                  >
                    Approve &amp; save
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(keyToRevoke)}
        title="Revoke API token?"
        description={
          keyToRevoke
            ? `Any CLI profiles, scripts, or MCP clients using "${keyToRevoke.name}" will immediately lose access.`
            : ''
        }
        confirmLabel="Revoke token"
        destructive
        onConfirm={handleConfirmRevoke}
        onCancel={() => setKeyToRevoke(null)}
      />
    </div>
  );
}
