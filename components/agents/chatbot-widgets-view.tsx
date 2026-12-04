'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Code2,
  Copy,
  Database,
  Eye,
  LayoutTemplate,
  Moon,
  Plus,
  Save,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import {
  InlineWidgetRenderer,
  WidgetActionEvent,
} from '@/components/widgets/inline-widget-renderer';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { parseWidgetDsl } from '@/lib/widget-dsl';
import { WIDGET_STARTER_TEMPLATES, WidgetStarterTemplate } from '@/lib/widget-templates';
import {
  AgentWidget,
  VoiceAgent,
  WidgetNamedExample,
  WidgetSchemaField,
  WidgetSchemaFieldType,
} from '@/lib/types';

type StudioTab = 'code' | 'schema' | 'examples';

const COMPONENT_SNIPPETS: { label: string; snippet: string }[] = [
  { label: 'Title', snippet: '\n  <Title value="{{title}}" size="md" />' },
  { label: 'Text', snippet: '\n  <Text size="sm" muted>{{subtitle}}</Text>' },
  { label: 'Markdown', snippet: '\n  <Markdown content="{{markdown}}" />' },
  { label: 'Badge', snippet: '\n  <Badge label="{{status}}" variant="info" />' },
  { label: 'Divider', snippet: '\n  <Divider />' },
  { label: 'Row', snippet: '\n  <Row justify="between" align="center">\n    <Text>Left</Text>\n    <Text>Right</Text>\n  </Row>' },
  { label: 'Table', snippet: '\n  <Table columns="Item,Qty,Price" rows="{{items}}" />' },
  { label: 'Input', snippet: '\n    <Input name="email" label="Email" type="email" placeholder="you@company.com" required />' },
  { label: 'Select', snippet: '\n    <Select name="topic" label="Topic" defaultValue="general">\n      <Option value="general" label="General" />\n      <Option value="billing" label="Billing" />\n    </Select>' },
  { label: 'Checkbox', snippet: '\n    <Checkbox name="urgent" label="Mark as high priority" />' },
  { label: 'DatePicker', snippet: '\n    <DatePicker name="date" label="Preferred Date" />' },
  { label: 'Button', snippet: '\n  <Button label="Continue" variant="primary" action="send_message" message="Confirmed" />' },
];

export function ChatbotWidgetsView({
  agent,
  onNavigateTab,
}: {
  agent: VoiceAgent;
  onNavigateTab?: (tab: 'actions') => void;
}) {
  const { widgets, actions, addWidget, updateWidget, deleteWidget, pushToast } = useApp();

  const agentWidgets = useMemo(
    () => widgets.filter((w) => w.agentId === agent.id),
    [widgets, agent.id]
  );

  const [editingWidgetId, setEditingWidgetId] = useState<string | null>(null);
  const [studioTab, setStudioTab] = useState<StudioTab>('code');
  const [previewTheme, setPreviewTheme] = useState<'light' | 'dark'>(
    agent.widgetTheme === 'dark' ? 'dark' : 'light'
  );
  const [selectedExampleId, setSelectedExampleId] = useState<string>('default');
  const [previewEvents, setPreviewEvents] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AgentWidget | null>(null);

  // Draft editor state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [code, setCode] = useState('');
  const [schemaFields, setSchemaFields] = useState<WidgetSchemaField[]>([]);
  const [defaultExampleText, setDefaultExampleText] = useState('{}');
  const [namedExamples, setNamedExamples] = useState<
    Array<{ id: string; name: string; jsonText: string }>
  >([]);
  const [dirty, setDirty] = useState(false);

  const activeWidget = useMemo(
    () => agentWidgets.find((w) => w.id === editingWidgetId) || null,
    [agentWidgets, editingWidgetId]
  );

  const openEditor = (w: AgentWidget) => {
    setEditingWidgetId(w.id);
    setName(w.name);
    setDescription(w.description || '');
    setCode(w.code);
    setSchemaFields(w.schemaFields || []);
    setDefaultExampleText(JSON.stringify(w.defaultExample || {}, null, 2));
    setNamedExamples(
      (w.namedExamples || []).map((ex) => ({
        id: ex.id,
        name: ex.name,
        jsonText: JSON.stringify(ex.data || {}, null, 2),
      }))
    );
    setSelectedExampleId('default');
    setPreviewEvents([]);
    setStudioTab('code');
    setDirty(false);
  };

  const handleCreateBlank = async () => {
    setSaving(true);
    try {
      const id = await addWidget({
        agentId: agent.id,
        name: `Custom Card ${agentWidgets.length + 1}`,
        description: 'Interactive response card for assistant replies',
        code: `<Card>\n  <Row justify="between" align="center">\n    <Title value="{{title}}" size="md" />\n    <Badge label="{{tag}}" variant="info" />\n  </Row>\n  <Text size="sm" muted>{{summary}}</Text>\n  <Button label="Ask follow-up" variant="primary" action="send_message" message="Tell me more about {{title}}" />\n</Card>`,
        schemaFields: [
          { key: 'title', type: 'string', description: 'Card heading', required: true },
          { key: 'tag', type: 'string', description: 'Status badge', required: false },
          { key: 'summary', type: 'string', description: 'Short card description', required: false },
        ],
        defaultExample: {
          title: 'Account Summary',
          tag: 'Active',
          summary: 'Everything on your workspace subscription is active and up to date.',
        },
        namedExamples: [],
      });
      pushToast({ title: 'Widget created', variant: 'success' });
      setEditingWidgetId(id);
      setName(`Custom Card ${agentWidgets.length + 1}`);
      setDescription('Interactive response card for assistant replies');
      setCode(`<Card>\n  <Row justify="between" align="center">\n    <Title value="{{title}}" size="md" />\n    <Badge label="{{tag}}" variant="info" />\n  </Row>\n  <Text size="sm" muted>{{summary}}</Text>\n  <Button label="Ask follow-up" variant="primary" action="send_message" message="Tell me more about {{title}}" />\n</Card>`);
      setSchemaFields([
        { key: 'title', type: 'string', description: 'Card heading', required: true },
        { key: 'tag', type: 'string', description: 'Status badge', required: false },
        { key: 'summary', type: 'string', description: 'Short card description', required: false },
      ]);
      setDefaultExampleText(
        JSON.stringify(
          {
            title: 'Account Summary',
            tag: 'Active',
            summary: 'Everything on your workspace subscription is active and up to date.',
          },
          null,
          2
        )
      );
      setNamedExamples([]);
      setSelectedExampleId('default');
      setDirty(false);
    } catch (err) {
      pushToast({
        title: 'Unable to create widget',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCreateFromTemplate = async (tpl: WidgetStarterTemplate) => {
    setSaving(true);
    try {
      const id = await addWidget({
        agentId: agent.id,
        name: tpl.name,
        description: tpl.description,
        code: tpl.code,
        schemaFields: tpl.schemaFields,
        defaultExample: tpl.defaultExample,
        namedExamples: tpl.namedExamples,
      });
      pushToast({
        title: `Created "${tpl.name}"`,
        description: 'Open in Studio to customize markup and examples.',
        variant: 'success',
      });
      setEditingWidgetId(id);
      setName(tpl.name);
      setDescription(tpl.description);
      setCode(tpl.code);
      setSchemaFields(tpl.schemaFields);
      setDefaultExampleText(JSON.stringify(tpl.defaultExample, null, 2));
      setNamedExamples(
        tpl.namedExamples.map((ex) => ({
          id: ex.id,
          name: ex.name,
          jsonText: JSON.stringify(ex.data, null, 2),
        }))
      );
      setSelectedExampleId('default');
      setDirty(false);
    } catch (err) {
      pushToast({
        title: 'Unable to create widget from template',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const parsedDsl = useMemo(() => parseWidgetDsl(code), [code]);

  const parsedDefaultExample = useMemo<{
    data: Record<string, unknown>;
    error: string | null;
  }>(() => {
    try {
      const obj = JSON.parse(defaultExampleText || '{}');
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
        return { data: {}, error: 'Default example must be a JSON object.' };
      }
      return { data: obj as Record<string, unknown>, error: null };
    } catch (err) {
      return {
        data: {},
        error: err instanceof Error ? err.message : 'Invalid JSON syntax.',
      };
    }
  }, [defaultExampleText]);

  const activePreviewExample = useMemo<{
    data: Record<string, unknown>;
    error: string | null;
  }>(() => {
    if (selectedExampleId === 'default') return parsedDefaultExample;
    const found = namedExamples.find((ex) => ex.id === selectedExampleId);
    if (!found) return parsedDefaultExample;
    try {
      const obj = JSON.parse(found.jsonText || '{}');
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
        return { data: {}, error: 'Example must be a JSON object.' };
      }
      return { data: obj as Record<string, unknown>, error: null };
    } catch (err) {
      return {
        data: {},
        error: err instanceof Error ? err.message : 'Invalid JSON syntax.',
      };
    }
  }, [selectedExampleId, parsedDefaultExample, namedExamples]);

  const handleSave = async () => {
    if (!editingWidgetId) return;
    if (parsedDefaultExample.error) {
      pushToast({
        title: 'Fix Default Example JSON before saving',
        description: parsedDefaultExample.error,
        variant: 'error',
      });
      setStudioTab('examples');
      return;
    }

    const cleanNamedExamples: WidgetNamedExample[] = [];
    for (const item of namedExamples) {
      try {
        const parsed = JSON.parse(item.jsonText || '{}');
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error(`Example "${item.name}" must be a JSON object.`);
        }
        cleanNamedExamples.push({
          id: item.id,
          name: item.name.trim() || 'Example',
          data: parsed as Record<string, unknown>,
        });
      } catch (err) {
        pushToast({
          title: `Invalid JSON in "${item.name}"`,
          description: err instanceof Error ? err.message : undefined,
          variant: 'error',
        });
        setStudioTab('examples');
        return;
      }
    }

    setSaving(true);
    try {
      await updateWidget(editingWidgetId, {
        name: name.trim() || 'Untitled Widget',
        description: description.trim(),
        code,
        schemaFields,
        defaultExample: parsedDefaultExample.data,
        namedExamples: cleanNamedExamples,
      });
      setDirty(false);
      pushToast({ title: 'Widget saved', variant: 'success' });
    } catch (err) {
      pushToast({
        title: 'Failed to save widget',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddSchemaField = () => {
    setSchemaFields((prev) => [
      ...prev,
      {
        key: `field_${prev.length + 1}`,
        type: 'string',
        description: '',
        required: false,
      },
    ]);
    setDirty(true);
  };

  const handleUpdateSchemaField = (
    idx: number,
    patch: Partial<WidgetSchemaField>
  ) => {
    setSchemaFields((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
    setDirty(true);
  };

  const handleRemoveSchemaField = (idx: number) => {
    setSchemaFields((prev) => prev.filter((_, i) => i !== idx));
    setDirty(true);
  };

  const handleSyncSchemaToDefaultExample = () => {
    const base = { ...parsedDefaultExample.data };
    for (const f of schemaFields) {
      if (!f.key || Object.prototype.hasOwnProperty.call(base, f.key)) continue;
      if (f.type === 'number') base[f.key] = 0;
      else if (f.type === 'boolean') base[f.key] = false;
      else if (f.type === 'array') base[f.key] = [];
      else if (f.type === 'object') base[f.key] = {};
      else base[f.key] = `Sample ${f.key}`;
    }
    setDefaultExampleText(JSON.stringify(base, null, 2));
    setSelectedExampleId('default');
    setDirty(true);
  };

  const handleInsertSnippet = (snippet: string) => {
    const closingIdx = code.lastIndexOf('</Card>');
    if (closingIdx !== -1) {
      const updated = `${code.slice(0, closingIdx)}${snippet}\n${code.slice(closingIdx)}`;
      setCode(updated);
    } else {
      setCode((prev) => `${prev}${snippet}`);
    }
    setDirty(true);
  };

  const handleDuplicate = async (w: AgentWidget) => {
    try {
      await addWidget({
        agentId: agent.id,
        name: `${w.name} (Copy)`,
        description: w.description,
        code: w.code,
        schemaFields: w.schemaFields,
        defaultExample: w.defaultExample,
        namedExamples: w.namedExamples,
      });
      pushToast({ title: 'Widget duplicated', variant: 'success' });
    } catch (err) {
      pushToast({
        title: 'Unable to duplicate widget',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  // Studio Split-Pane View
  if (editingWidgetId) {
    return (
      <div className="space-y-5">
        {/* Studio Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-gray-200 rounded-xl p-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setEditingWidgetId(null)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Widgets</span>
            </button>
            <div className="min-w-0 flex-1">
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setDirty(true);
                }}
                placeholder="Widget name"
                className="w-full max-w-sm text-base font-semibold text-gray-900 bg-transparent border-b border-transparent hover:border-gray-200 focus:border-blue-600 focus:outline-none px-1 py-0.5"
              />
              <input
                type="text"
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setDirty(true);
                }}
                placeholder="Short description of what this widget shows..."
                className="w-full text-xs text-gray-500 bg-transparent border-b border-transparent hover:border-gray-200 focus:border-blue-600 focus:outline-none px-1 py-0.5 mt-0.5"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium border ${
                parsedDsl.error
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  parsedDsl.error ? 'bg-red-500' : 'bg-emerald-500'
                }`}
              />
              {parsedDsl.error ? 'Syntax issue' : 'Valid markup'}
            </span>

            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab('actions')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                <span>Attach in Actions</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50 transition-colors shadow-xs"
            >
              {saving ? (
                <span>Saving...</span>
              ) : dirty ? (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Widget</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Saved</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Split-Pane Studio */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left Editor Pane */}
          <div className="xl:col-span-7 bg-white border border-gray-200 rounded-xl overflow-hidden shadow-xs">
            <div className="flex items-center justify-between border-b border-gray-200 px-4 bg-gray-50/60">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setStudioTab('code')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-3 text-xs font-semibold border-b-2 transition-colors ${
                    studioTab === 'code'
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-800'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Code</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStudioTab('schema')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-3 text-xs font-semibold border-b-2 transition-colors ${
                    studioTab === 'schema'
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-800'
                  }`}
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>Schema ({schemaFields.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStudioTab('examples')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-3 text-xs font-semibold border-b-2 transition-colors ${
                    studioTab === 'examples'
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-800'
                  }`}
                >
                  <LayoutTemplate className="w-3.5 h-3.5" />
                  <span>Examples ({1 + namedExamples.length})</span>
                </button>
              </div>
              {activeWidget && (
                <span className="text-[11px] text-gray-400 font-mono hidden sm:inline">
                  {activeWidget.id}
                </span>
              )}
            </div>

            {studioTab === 'code' && (
              <div className="p-4 space-y-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-2">
                    Insert Component
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {COMPONENT_SNIPPETS.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => handleInsertSnippet(item.snippet)}
                        className="px-2.5 py-1 rounded-md border border-gray-200 bg-gray-50 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-700 text-[11px] font-medium text-gray-700 transition-colors"
                      >
                        + {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {schemaFields.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                      Schema Variables (click to insert)
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {schemaFields.map((f) => (
                        <button
                          key={f.key}
                          type="button"
                          onClick={() => {
                            setCode((prev) => `${prev}{{${f.key}}}`);
                            setDirty(true);
                          }}
                          className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200/70 font-mono text-[11px] hover:bg-blue-100 transition-colors"
                        >
                          {`{{${f.key}}}`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <textarea
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    setDirty(true);
                  }}
                  spellCheck={false}
                  rows={18}
                  className="w-full rounded-xl border border-gray-200 bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed p-4 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
                {parsedDsl.error && (
                  <p className="text-xs text-red-600 font-medium">{parsedDsl.error}</p>
                )}
              </div>
            )}

            {studioTab === 'schema' && (
              <div className="p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900">Widget Data Schema</h3>
                    <p className="text-xs text-gray-500">
                      Define the dynamic variables this widget expects from Actions or API responses.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddSchemaField}
                    className="inline-flex items-center gap-1 rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-gray-800 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Field</span>
                  </button>
                </div>

                {schemaFields.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-gray-200 p-6 text-center text-xs text-gray-500">
                    No schema fields yet. Add fields like <span className="font-mono">orderNumber</span> or{' '}
                    <span className="font-mono">statusLabel</span> to bind dynamic data with{' '}
                    <span className="font-mono">{'{{key}}'}</span>.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {schemaFields.map((field, idx) => (
                      <div
                        key={`schema_${idx}`}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-xl border border-gray-200 p-2.5 bg-gray-50/50"
                      >
                        <input
                          type="text"
                          value={field.key}
                          onChange={(e) =>
                            handleUpdateSchemaField(idx, {
                              key: e.target.value.replace(/[^a-zA-Z0-9_.-]/g, ''),
                            })
                          }
                          placeholder="keyName"
                          className="sm:col-span-3 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-mono text-gray-900 focus:outline-none focus:border-blue-500"
                        />
                        <select
                          value={field.type}
                          onChange={(e) =>
                            handleUpdateSchemaField(idx, {
                              type: e.target.value as WidgetSchemaFieldType,
                            })
                          }
                          className="sm:col-span-2 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-800 focus:outline-none focus:border-blue-500"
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
                            handleUpdateSchemaField(idx, { description: e.target.value })
                          }
                          placeholder="Description for AI action mapping"
                          className="sm:col-span-5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-700 focus:outline-none focus:border-blue-500"
                        />
                        <label className="sm:col-span-1 flex items-center justify-center gap-1 text-[11px] text-gray-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={field.required}
                            onChange={(e) =>
                              handleUpdateSchemaField(idx, { required: e.target.checked })
                            }
                            className="rounded border-gray-300 text-blue-600"
                          />
                          <span className="sm:hidden">Req</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => handleRemoveSchemaField(idx)}
                          aria-label="Remove field"
                          className="sm:col-span-1 inline-flex items-center justify-center p-1.5 text-gray-400 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {studioTab === 'examples' && (
              <div className="p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedExampleId('default')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        selectedExampleId === 'default'
                          ? 'bg-blue-50 border-blue-200 text-blue-700'
                          : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      Default Example
                    </button>
                    {namedExamples.map((ex) => (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => setSelectedExampleId(ex.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                          selectedExampleId === ex.id
                            ? 'bg-blue-50 border-blue-200 text-blue-700'
                            : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        {ex.name}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        const newId = `ex_${Date.now()}`;
                        setNamedExamples((prev) => [
                          ...prev,
                          {
                            id: newId,
                            name: `Scenario ${prev.length + 1}`,
                            jsonText: defaultExampleText || '{}',
                          },
                        ]);
                        setSelectedExampleId(newId);
                        setDirty(true);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-dashed border-gray-300 text-gray-600 hover:border-gray-400 hover:text-gray-900"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Named Example</span>
                    </button>
                  </div>

                  {selectedExampleId === 'default' && (
                    <button
                      type="button"
                      onClick={handleSyncSchemaToDefaultExample}
                      className="text-xs font-medium text-blue-600 hover:text-blue-700"
                    >
                      Populate missing schema keys
                    </button>
                  )}
                </div>

                {selectedExampleId === 'default' ? (
                  <div className="space-y-2">
                    <textarea
                      value={defaultExampleText}
                      onChange={(e) => {
                        setDefaultExampleText(e.target.value);
                        setDirty(true);
                      }}
                      spellCheck={false}
                      rows={15}
                      className="w-full rounded-xl border border-gray-200 bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed p-4 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                    {parsedDefaultExample.error && (
                      <p className="text-xs text-red-600 font-medium">
                        {parsedDefaultExample.error}
                      </p>
                    )}
                  </div>
                ) : (
                  (() => {
                    const currentEx = namedExamples.find(
                      (ex) => ex.id === selectedExampleId
                    );
                    if (!currentEx) return null;
                    return (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <input
                            type="text"
                            value={currentEx.name}
                            onChange={(e) => {
                              setNamedExamples((prev) =>
                                prev.map((ex) =>
                                  ex.id === currentEx.id
                                    ? { ...ex, name: e.target.value }
                                    : ex
                                )
                              );
                              setDirty(true);
                            }}
                            placeholder="Scenario name (e.g. Delayed Order)"
                            className="flex-1 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-900 focus:outline-none focus:border-blue-500"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setNamedExamples((prev) =>
                                prev.filter((ex) => ex.id !== currentEx.id)
                              );
                              setSelectedExampleId('default');
                              setDirty(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                        <textarea
                          value={currentEx.jsonText}
                          onChange={(e) => {
                            setNamedExamples((prev) =>
                              prev.map((ex) =>
                                ex.id === currentEx.id
                                  ? { ...ex, jsonText: e.target.value }
                                  : ex
                              )
                            );
                            setDirty(true);
                          }}
                          spellCheck={false}
                          rows={14}
                          className="w-full rounded-xl border border-gray-200 bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed p-4 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                        />
                        {activePreviewExample.error && (
                          <p className="text-xs text-red-600 font-medium">
                            {activePreviewExample.error}
                          </p>
                        )}
                      </div>
                    );
                  })()
                )}
              </div>
            )}
          </div>

          {/* Right Live Preview Pane */}
          <div className="xl:col-span-5 bg-white border border-gray-200 rounded-xl overflow-hidden shadow-xs xl:sticky xl:top-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 px-4 py-3 bg-gray-50/60">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-gray-500" />
                <span className="text-xs font-semibold text-gray-800">
                  Live Chat Preview
                </span>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={selectedExampleId}
                  onChange={(e) => setSelectedExampleId(e.target.value)}
                  aria-label="Preview dataset"
                  className="rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 focus:outline-none"
                >
                  <option value="default">Default Example</option>
                  {namedExamples.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    setPreviewTheme((t) => (t === 'light' ? 'dark' : 'light'))
                  }
                  aria-label="Toggle preview theme"
                  className="rounded-lg border border-gray-200 bg-white p-1.5 text-gray-600 hover:bg-gray-50"
                >
                  {previewTheme === 'dark' ? (
                    <Sun className="w-3.5 h-3.5" />
                  ) : (
                    <Moon className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div
              className={`p-5 min-h-[340px] flex flex-col justify-between gap-4 transition-colors ${
                previewTheme === 'dark' ? 'bg-zinc-950' : 'bg-slate-50/70'
              }`}
            >
              <div className="space-y-3">
                <div
                  className={`inline-block rounded-2xl px-3.5 py-2 text-xs ${
                    previewTheme === 'dark'
                      ? 'bg-zinc-800 text-zinc-200'
                      : 'bg-white border border-slate-200/80 text-slate-700'
                  }`}
                >
                  Here are the details you asked for:
                </div>

                <InlineWidgetRenderer
                  code={code}
                  data={activePreviewExample.data}
                  theme={previewTheme}
                  accentColor={agent.accentColor || '#2563eb'}
                  onAction={(ev: WidgetActionEvent) => {
                    const summary =
                      ev.type === 'open_url'
                        ? `Opened link: ${ev.url}`
                        : `Sent message: "${ev.message || ''}"`;
                    setPreviewEvents((prev) => [summary, ...prev].slice(0, 4));
                  }}
                />
              </div>

              {previewEvents.length > 0 && (
                <div
                  className={`rounded-xl border p-3 text-[11px] space-y-1 ${
                    previewTheme === 'dark'
                      ? 'bg-zinc-900 border-zinc-800 text-zinc-300'
                      : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Simulated Interaction Events</span>
                    <button
                      type="button"
                      onClick={() => setPreviewEvents([])}
                      className="text-[10px] underline opacity-70 hover:opacity-100"
                    >
                      Clear
                    </button>
                  </div>
                  {previewEvents.map((ev, idx) => (
                    <p key={idx} className="truncate font-mono text-[10.5px]">
                      {ev}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Widgets Library + Templates List View
  return (
    <div className="space-y-8">
      <div className="bg-white border border-gray-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Inline Chat Widgets</h2>
          <p className="text-sm text-gray-500 mt-1">
            Build interactive cards, forms, and tables that your AI agent renders directly inside chat replies.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCreateBlank}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50 transition-colors shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>New Blank Widget</span>
        </button>
      </div>

      {/* Saved Widgets */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500">
            Your Chatbot Widgets ({agentWidgets.length})
          </h3>
        </div>

        {agentWidgets.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-xl p-6">
            <EmptyState
              icon={LayoutTemplate}
              title="No widgets created yet"
              description="Start from one of the ready-made templates below or create a blank widget in the Studio."
              actionLabel="New Blank Widget"
              onAction={handleCreateBlank}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {agentWidgets.map((w) => {
              const attachedCount = actions.filter(
                (a) => a.agentId === agent.id && a.widgetId === w.id
              ).length;
              return (
                <div
                  key={w.id}
                  className="bg-white border border-gray-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-gray-300 transition-colors shadow-2xs"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-base font-semibold text-gray-900 truncate">
                        {w.name}
                      </h4>
                      <span className="shrink-0 rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-medium text-gray-600">
                        {w.schemaFields.length} fields
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 line-clamp-2 min-h-[32px]">
                      {w.description || 'Declarative inline widget template.'}
                    </p>
                    <p className="text-[11px] text-gray-400">
                      Used by {attachedCount} action{attachedCount === 1 ? '' : 's'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => openEditor(w)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-gray-900 px-3 py-2 text-xs font-semibold text-white hover:bg-gray-800 transition-colors"
                    >
                      <Code2 className="w-3.5 h-3.5" />
                      <span>Open Studio</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(w)}
                      title="Duplicate widget"
                      className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(w)}
                      title="Delete widget"
                      className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:text-red-600 hover:border-red-200 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Starter Templates */}
      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500">
            Starter Templates
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            One-click interactive cards and forms pre-configured with schemas and sample data.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {WIDGET_STARTER_TEMPLATES.map((tpl) => (
            <div
              key={tpl.id}
              className="bg-white border border-gray-200 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-block rounded-full bg-blue-50 text-blue-700 px-2.5 py-0.5 text-[10.5px] font-semibold mb-1.5">
                      {tpl.category}
                    </span>
                    <h4 className="text-base font-semibold text-gray-900">
                      {tpl.name}
                    </h4>
                    <p className="text-xs text-gray-500 mt-0.5">{tpl.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCreateFromTemplate(tpl)}
                    disabled={saving}
                    className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Use Template</span>
                  </button>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                  <InlineWidgetRenderer
                    code={tpl.code}
                    data={tpl.defaultExample}
                    theme="light"
                    accentColor={agent.accentColor || '#2563eb'}
                    interactive={false}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Widget"
        description={`Are you sure you want to delete "${deleteTarget?.name || 'this widget'}"? Actions attached to it will stop displaying the card until re-linked.`}
        confirmLabel="Delete Widget"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await deleteWidget(deleteTarget.id);
            pushToast({ title: 'Widget deleted', variant: 'success' });
          } catch (err) {
            pushToast({
              title: 'Unable to delete widget',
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
