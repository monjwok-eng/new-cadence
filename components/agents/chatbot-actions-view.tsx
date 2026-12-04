'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Globe,
  LayoutTemplate,
  Play,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Zap,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { InlineWidgetRenderer } from '@/components/widgets/inline-widget-renderer';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { sanitizeActionToolName } from '@/lib/services/workspace-service';
import {
  ActionHeaderEntry,
  AgentAction,
  AgentActionType,
  VoiceAgent,
  WidgetSchemaField,
  WidgetSchemaFieldType,
} from '@/lib/types';

export function ChatbotActionsView({
  agent,
  onNavigateTab,
}: {
  agent: VoiceAgent;
  onNavigateTab?: (tab: 'widgets') => void;
}) {
  const {
    actions,
    widgets,
    firebaseUser,
    addAction,
    updateAction,
    deleteAction,
    pushToast,
  } = useApp();

  const agentActions = useMemo(
    () => actions.filter((a) => a.agentId === agent.id),
    [actions, agent.id]
  );
  const agentWidgets = useMemo(
    () => widgets.filter((w) => w.agentId === agent.id),
    [widgets, agent.id]
  );

  const [editingActionId, setEditingActionId] = useState<string | 'new' | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AgentAction | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [toolName, setToolName] = useState('');
  const [description, setDescription] = useState('');
  const [actionType, setActionType] = useState<AgentActionType>('show_widget');
  const [enabled, setEnabled] = useState(true);
  const [widgetId, setWidgetId] = useState('');
  const [apiUrl, setApiUrl] = useState('');
  const [apiMethod, setApiMethod] = useState<'GET' | 'POST'>('GET');
  const [apiHeaders, setApiHeaders] = useState<ActionHeaderEntry[]>([]);
  const [syncInputsWithWidget, setSyncInputsWithWidget] = useState(false);
  const [inputFields, setInputFields] = useState<WidgetSchemaField[]>([]);

  // Live API Test state
  const [testInputJson, setTestInputJson] = useState('{}');
  const [testingApi, setTestingApi] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    status: number;
    data: Record<string, unknown>;
    error?: string;
  } | null>(null);

  const selectedWidget = useMemo(
    () => agentWidgets.find((w) => w.id === widgetId) || null,
    [agentWidgets, widgetId]
  );

  const buildSampleInputsJson = (fields: WidgetSchemaField[]) => {
    const sample: Record<string, unknown> = {};
    for (const f of fields) {
      if (!f.key) continue;
      sample[f.key] =
        f.type === 'number'
          ? 0
          : f.type === 'boolean'
            ? false
            : f.type === 'array'
              ? []
              : '';
    }
    return JSON.stringify(sample, null, 2);
  };

  const openNewAction = () => {
    const defaultWidget = agentWidgets[0];
    setEditingActionId('new');
    setName('');
    setToolName('');
    setDescription('');
    setActionType('show_widget');
    setEnabled(true);
    setWidgetId(defaultWidget?.id || '');
    setApiUrl('');
    setApiMethod('GET');
    setApiHeaders([]);
    const initialFields = defaultWidget?.schemaFields || [];
    setSyncInputsWithWidget(Boolean(defaultWidget));
    setInputFields(initialFields);
    setTestInputJson(buildSampleInputsJson(initialFields));
    setTestResult(null);
  };

  const openEditAction = (act: AgentAction) => {
    setEditingActionId(act.id);
    setName(act.name);
    setToolName(act.toolName);
    setDescription(act.description);
    setActionType(act.actionType);
    setEnabled(act.enabled);
    setWidgetId(act.widgetId);
    setApiUrl(act.apiUrl || '');
    setApiMethod(act.apiMethod === 'POST' ? 'POST' : 'GET');
    setApiHeaders(act.apiHeaders || []);
    setSyncInputsWithWidget(Boolean(act.syncInputsWithWidget));
    setInputFields(act.inputFields || []);
    setTestInputJson(buildSampleInputsJson(act.inputFields || []));
    setTestResult(null);
  };

  const handleSyncFromWidgetSchema = () => {
    if (!selectedWidget) {
      pushToast({
        title: 'Select a widget first',
        description: 'Choose an attached widget to copy its schema fields.',
        variant: 'error',
      });
      return;
    }
    setInputFields(selectedWidget.schemaFields || []);
    setSyncInputsWithWidget(true);
    setTestInputJson(buildSampleInputsJson(selectedWidget.schemaFields || []));
    pushToast({
      title: `Synced ${selectedWidget.schemaFields.length} fields from "${selectedWidget.name}"`,
      variant: 'success',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      pushToast({ title: 'Action name is required', variant: 'error' });
      return;
    }
    if (!description.trim()) {
      pushToast({
        title: 'Trigger description is required',
        description: 'Tell the AI assistant when it should invoke this action.',
        variant: 'error',
      });
      return;
    }
    if (!widgetId) {
      pushToast({
        title: 'Attach a widget',
        description: 'Select a widget to display when this action runs.',
        variant: 'error',
      });
      return;
    }
    if (actionType === 'call_api_and_show_widget' && !apiUrl.trim()) {
      pushToast({
        title: 'API URL required',
        description: 'Enter a valid https:// endpoint URL for API actions.',
        variant: 'error',
      });
      return;
    }

    const cleanTool = sanitizeActionToolName(toolName || cleanName);
    setSaving(true);
    try {
      if (editingActionId === 'new') {
        await addAction({
          agentId: agent.id,
          name: cleanName,
          toolName: cleanTool,
          description: description.trim(),
          actionType,
          enabled,
          widgetId,
          apiUrl: actionType === 'call_api_and_show_widget' ? apiUrl.trim() : '',
          apiMethod,
          apiHeaders: actionType === 'call_api_and_show_widget' ? apiHeaders : [],
          syncInputsWithWidget,
          inputFields,
        });
        pushToast({ title: 'Action created', variant: 'success' });
      } else if (editingActionId) {
        await updateAction(editingActionId, {
          name: cleanName,
          toolName: cleanTool,
          description: description.trim(),
          actionType,
          enabled,
          widgetId,
          apiUrl: actionType === 'call_api_and_show_widget' ? apiUrl.trim() : '',
          apiMethod,
          apiHeaders: actionType === 'call_api_and_show_widget' ? apiHeaders : [],
          syncInputsWithWidget,
          inputFields,
        });
        pushToast({ title: 'Action updated', variant: 'success' });
      }
      setEditingActionId(null);
    } catch (err) {
      pushToast({
        title: 'Unable to save action',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRunApiTest = async () => {
    if (!apiUrl.trim()) {
      pushToast({ title: 'Enter an API URL to test', variant: 'error' });
      return;
    }
    if (!firebaseUser) {
      pushToast({ title: 'Sign in required to test endpoints', variant: 'error' });
      return;
    }
    let parsedArgs: Record<string, unknown> = {};
    try {
      const candidate = JSON.parse(testInputJson || '{}');
      if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
        throw new Error('Test arguments must be a JSON object.');
      }
      parsedArgs = candidate as Record<string, unknown>;
    } catch (err) {
      pushToast({
        title: 'Invalid test JSON arguments',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
      return;
    }

    setTestingApi(true);
    setTestResult(null);
    try {
      const idToken = await firebaseUser.getIdToken();
      const res = await fetch('/api/actions/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          apiUrl: apiUrl.trim(),
          apiMethod,
          apiHeaders,
          inputArgs: parsedArgs,
        }),
      });
      const json = await res.json();
      setTestResult({
        ok: Boolean(json.ok),
        status: Number(json.status || res.status),
        data:
          json.data && typeof json.data === 'object'
            ? (json.data as Record<string, unknown>)
            : {},
        error: json.error ? String(json.error) : undefined,
      });
    } catch (err) {
      setTestResult({
        ok: false,
        status: 500,
        data: {},
        error: err instanceof Error ? err.message : 'Test request failed.',
      });
    } finally {
      setTestingApi(false);
    }
  };

  const handleToggleEnabled = async (act: AgentAction) => {
    try {
      await updateAction(act.id, { enabled: !act.enabled });
      pushToast({
        title: !act.enabled ? `"${act.name}" enabled` : `"${act.name}" paused`,
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Unable to update action status',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  if (editingActionId) {
    return (
      <form onSubmit={handleSave} className="space-y-6">
        {/* Header */}
        <div className="bg-white border border-gray-200 rounded-xl p-4 sm:px-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setEditingActionId(null)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Actions</span>
            </button>
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                {editingActionId === 'new' ? 'Create Custom Action' : `Edit ${name || 'Action'}`}
              </h2>
              <p className="text-xs text-gray-500">
                Connect an intent description to a widget or external API call.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="rounded border-gray-300 text-blue-600"
              />
              <span>Enabled for AI Agent</span>
            </label>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50 transition-colors shadow-xs"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Action'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Configuration */}
          <div className="xl:col-span-7 space-y-5">
            <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-semibold text-gray-900">
                1. Identity &amp; When to Trigger
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Action Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      setName(nextName);
                      if (editingActionId === 'new') {
                        setToolName(sanitizeActionToolName(nextName));
                      }
                    }}
                    placeholder="e.g. Check Order Status"
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Tool Identifier
                  </label>
                  <input
                    type="text"
                    required
                    value={toolName}
                    onChange={(e) =>
                      setToolName(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))
                    }
                    placeholder="check_order_status"
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm font-mono text-gray-800 bg-gray-50 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  When should the AI call this action?
                </label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Use this tool whenever the visitor asks to track an order, check delivery ETA, or verify shipping status. Ask for orderNumber if missing."
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-semibold text-gray-900">
                2. Execution Behavior &amp; Attached Widget
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setActionType('show_widget')}
                  className={`text-left rounded-xl border p-3.5 transition-all ${
                    actionType === 'show_widget'
                      ? 'border-blue-600 bg-blue-50/60 ring-1 ring-blue-600/20'
                      : 'border-gray-200 hover:border-gray-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-gray-900 flex items-center gap-1.5">
                      <LayoutTemplate className="w-3.5 h-3.5 text-blue-600" />
                      Show Widget Only
                    </span>
                    {actionType === 'show_widget' && (
                      <Check className="w-3.5 h-3.5 text-blue-600" />
                    )}
                  </div>
                  <p className="text-[11.5px] text-gray-500">
                    Renders the interactive form or card right away using extracted chat inputs.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActionType('call_api_and_show_widget')}
                  className={`text-left rounded-xl border p-3.5 transition-all ${
                    actionType === 'call_api_and_show_widget'
                      ? 'border-blue-600 bg-blue-50/60 ring-1 ring-blue-600/20'
                      : 'border-gray-200 hover:border-gray-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-gray-900 flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-blue-600" />
                      Call API &amp; Show Widget
                    </span>
                    {actionType === 'call_api_and_show_widget' && (
                      <Check className="w-3.5 h-3.5 text-blue-600" />
                    )}
                  </div>
                  <p className="text-[11.5px] text-gray-500">
                    Fetches live JSON data from your HTTPS endpoint, then populates the widget.
                  </p>
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-gray-700">
                    Attached Widget
                  </label>
                  {onNavigateTab && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('widgets')}
                      className="text-xs font-medium text-blue-600 hover:text-blue-700"
                    >
                      Manage Widgets →
                    </button>
                  )}
                </div>
                {agentWidgets.length === 0 ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 flex items-center justify-between gap-3">
                    <span>Create a widget first so this action has a UI card to render.</span>
                    {onNavigateTab && (
                      <button
                        type="button"
                        onClick={() => onNavigateTab('widgets')}
                        className="shrink-0 rounded-lg bg-amber-600 px-2.5 py-1 text-white font-semibold hover:bg-amber-500"
                      >
                        Go to Widgets
                      </button>
                    )}
                  </div>
                ) : (
                  <select
                    value={widgetId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setWidgetId(nextId);
                      if (syncInputsWithWidget) {
                        const target = agentWidgets.find((w) => w.id === nextId);
                        if (target) {
                          setInputFields(target.schemaFields || []);
                        }
                      }
                    }}
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:border-blue-500"
                  >
                    <option value="">Select a widget...</option>
                    {agentWidgets.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.schemaFields.length} schema fields)
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {actionType === 'call_api_and_show_widget' && (
                <div className="pt-3 border-t border-gray-100 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-3">
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Method
                      </label>
                      <select
                        value={apiMethod}
                        onChange={(e) =>
                          setApiMethod(e.target.value === 'POST' ? 'POST' : 'GET')
                        }
                        className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-900 focus:outline-none focus:border-blue-500"
                      >
                        <option value="GET">GET</option>
                        <option value="POST">POST</option>
                      </select>
                    </div>
                    <div className="sm:col-span-9">
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Endpoint URL (HTTPS)
                      </label>
                      <input
                        type="url"
                        value={apiUrl}
                        onChange={(e) => setApiUrl(e.target.value)}
                        placeholder="https://api.yourdomain.com/v1/orders/lookup"
                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm font-mono text-gray-900 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-medium text-gray-700">
                          Private Request Headers
                        </p>
                        <p className="text-[11px] text-gray-400">
                          Stored only inside your private workspace (not published in public embed bundles).
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setApiHeaders((prev) => [...prev, { key: '', value: '' }])
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add Header</span>
                      </button>
                    </div>

                    {apiHeaders.map((h, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={h.key}
                          onChange={(e) =>
                            setApiHeaders((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, key: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Authorization"
                          className="flex-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-mono text-gray-900 focus:outline-none focus:border-blue-500"
                        />
                        <input
                          type="password"
                          value={h.value}
                          onChange={(e) =>
                            setApiHeaders((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, value: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Bearer ..."
                          className="flex-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-mono text-gray-900 focus:outline-none focus:border-blue-500"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setApiHeaders((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1.5 text-gray-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">
                    3. Tool Input Parameters ({inputFields.length})
                  </h3>
                  <p className="text-xs text-gray-500">
                    Values the AI collects from the visitor before invoking the action.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSyncFromWidgetSchema}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition-colors"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Sync from Widget Schema</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setInputFields((prev) => [
                        ...prev,
                        {
                          key: `param_${prev.length + 1}`,
                          type: 'string',
                          description: '',
                          required: true,
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-gray-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-gray-800"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Input</span>
                  </button>
                </div>
              </div>

              {inputFields.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-200 p-5 text-center text-xs text-gray-500">
                  No required inputs configured. The AI can trigger this action immediately without asking for arguments, or click{' '}
                  <span className="font-semibold text-gray-700">Sync from Widget Schema</span>.
                </div>
              ) : (
                <div className="space-y-2">
                  {inputFields.map((field, idx) => (
                    <div
                      key={`in_${idx}`}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-xl border border-gray-200 p-2.5 bg-gray-50/50"
                    >
                      <input
                        type="text"
                        value={field.key}
                        onChange={(e) =>
                          setInputFields((prev) =>
                            prev.map((f, i) =>
                              i === idx
                                ? {
                                    ...f,
                                    key: e.target.value.replace(/[^a-zA-Z0-9_.-]/g, ''),
                                  }
                                : f
                            )
                          )
                        }
                        placeholder="orderNumber"
                        className="sm:col-span-3 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-mono text-gray-900"
                      />
                      <select
                        value={field.type}
                        onChange={(e) =>
                          setInputFields((prev) =>
                            prev.map((f, i) =>
                              i === idx
                                ? {
                                    ...f,
                                    type: e.target.value as WidgetSchemaFieldType,
                                  }
                                : f
                            )
                          )
                        }
                        className="sm:col-span-2 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-800"
                      >
                        <option value="string">string</option>
                        <option value="number">number</option>
                        <option value="boolean">boolean</option>
                        <option value="array">array</option>
                        <option value="object">object</option>
                      </select>
                      <input
                        type="text"
                        value={field.description}
                        onChange={(e) =>
                          setInputFields((prev) =>
                            prev.map((f, i) =>
                              i === idx ? { ...f, description: e.target.value } : f
                            )
                          )
                        }
                        placeholder="Instruction for AI extraction"
                        className="sm:col-span-5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-700"
                      />
                      <label className="sm:col-span-1 flex items-center justify-center text-xs text-gray-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={field.required}
                          onChange={(e) =>
                            setInputFields((prev) =>
                              prev.map((f, i) =>
                                i === idx ? { ...f, required: e.target.checked } : f
                              )
                            )
                          }
                          className="rounded border-gray-300 text-blue-600"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setInputFields((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="sm:col-span-1 inline-flex items-center justify-center p-1.5 text-gray-400 hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Test & Widget Preview Column */}
          <div className="xl:col-span-5 space-y-5 xl:sticky xl:top-6">
            {actionType === 'call_api_and_show_widget' && (
              <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-gray-900">
                    Test API Connection
                  </h3>
                  <button
                    type="button"
                    onClick={handleRunApiTest}
                    disabled={testingApi}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-gray-800 disabled:opacity-50"
                  >
                    <Play className="w-3 h-3" />
                    <span>{testingApi ? 'Testing...' : 'Run Test'}</span>
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-gray-500 mb-1">
                    Sample Arguments (JSON)
                  </label>
                  <textarea
                    value={testInputJson}
                    onChange={(e) => setTestInputJson(e.target.value)}
                    rows={4}
                    spellCheck={false}
                    className="w-full rounded-xl border border-gray-200 bg-slate-950 text-slate-100 font-mono text-xs p-3 focus:outline-none"
                  />
                </div>

                {testResult && (
                  <div
                    className={`rounded-xl border p-3 text-xs space-y-1.5 ${
                      testResult.ok
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                        : 'bg-red-50/70 border-red-200 text-red-900'
                    }`}
                  >
                    <div className="font-semibold flex items-center justify-between">
                      <span>
                        {testResult.ok ? 'Success' : 'Request Failed'} (HTTP{' '}
                        {testResult.status})
                      </span>
                    </div>
                    {testResult.error && <p>{testResult.error}</p>}
                    <pre className="max-h-40 overflow-auto rounded-lg bg-slate-950 text-slate-100 p-2.5 text-[11px] font-mono">
                      {JSON.stringify(testResult.data, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            )}

            <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-gray-900">
                Widget Preview
              </h3>
              {selectedWidget ? (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                  <InlineWidgetRenderer
                    code={selectedWidget.code}
                    data={{
                      ...(selectedWidget.defaultExample || {}),
                      ...(testResult?.ok ? testResult.data : {}),
                    }}
                    theme={agent.widgetTheme === 'dark' ? 'dark' : 'light'}
                    accentColor={agent.accentColor || '#2563eb'}
                    interactive={false}
                  />
                </div>
              ) : (
                <p className="text-xs text-gray-500">
                  Attach a widget on the left to preview how this action renders inside chat.
                </p>
              )}
            </div>
          </div>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Custom Actions</h2>
          <p className="text-sm text-gray-500 mt-1">
            Define AI tools that trigger live API lookups or display interactive widgets in chat.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('widgets')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <LayoutTemplate className="w-4 h-4 text-gray-500" />
              <span>Widgets ({agentWidgets.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={openNewAction}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>New Action</span>
          </button>
        </div>
      </div>

      {agentActions.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-8">
          <EmptyState
            icon={Zap}
            title="No custom actions configured"
            description="Create a widget first (or start from a template), then connect it to an action so your AI chatbot knows when to display it."
            actionLabel={agentWidgets.length === 0 && onNavigateTab ? 'Browse Widget Templates' : 'Create First Action'}
            onAction={() => {
              if (agentWidgets.length === 0 && onNavigateTab) {
                onNavigateTab('widgets');
              } else {
                openNewAction();
              }
            }}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5">
          {agentActions.map((act) => {
            const linkedWidget = agentWidgets.find((w) => w.id === act.widgetId);
            return (
              <div
                key={act.id}
                className="bg-white border border-gray-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 hover:border-gray-300 transition-colors"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-gray-900">
                      {act.name}
                    </h3>
                    <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-mono text-gray-600">
                      {act.toolName}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium border ${
                        act.actionType === 'call_api_and_show_widget'
                          ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          : 'bg-blue-50 text-blue-700 border-blue-200'
                      }`}
                    >
                      {act.actionType === 'call_api_and_show_widget'
                        ? `${act.apiMethod || 'GET'} API + Widget`
                        : 'Show Widget'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 line-clamp-2">
                    {act.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-400">
                    <span>
                      Widget:{' '}
                      <strong className="text-gray-700">
                        {linkedWidget ? linkedWidget.name : 'Not attached'}
                      </strong>
                    </span>
                    <span>•</span>
                    <span>{act.inputFields.length} input parameter(s)</span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleEnabled(act)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold border transition-colors ${
                      act.enabled
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        : 'bg-gray-100 text-gray-600 border-gray-200 hover:bg-gray-200'
                    }`}
                  >
                    {act.enabled ? 'Enabled' : 'Paused'}
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditAction(act)}
                    className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(act)}
                    aria-label="Delete action"
                    className="rounded-lg border border-gray-200 p-1.5 text-gray-400 hover:text-red-600 hover:border-red-200"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Action"
        description={`Are you sure you want to delete "${deleteTarget?.name || 'this action'}"? The AI agent will no longer be able to call it.`}
        confirmLabel="Delete Action"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await deleteAction(deleteTarget.id);
            pushToast({ title: 'Action deleted', variant: 'success' });
          } catch (err) {
            pushToast({
              title: 'Unable to delete action',
              description: err instanceof Error ? err.message : undefined,
              variant: 'error',
            });
          } finally {
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
