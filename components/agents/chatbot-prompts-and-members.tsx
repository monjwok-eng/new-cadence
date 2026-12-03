'use client';

import React, { useState } from 'react';
import { ChevronDown, ExternalLink, Globe, LifeBuoy, PlayCircle, User, X } from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { PromptButtonItem, VoiceAgent } from '@/lib/types';

function normalizePromptItems(
  structured: PromptButtonItem[] | undefined,
  legacy: string[] | undefined,
  prefix: string
): PromptButtonItem[] {
  if (Array.isArray(structured) && structured.length > 0) {
    return structured.filter((item) => item && item.label && item.label.trim().length > 0);
  }
  if (Array.isArray(legacy) && legacy.length > 0) {
    return legacy
      .filter((p) => typeof p === 'string' && p.trim().length > 0)
      .map((label, idx) => ({
        id: `${prefix}_${idx}_${label.slice(0, 12).replace(/[^a-zA-Z0-9]/g, '')}`,
        label: label.trim(),
        actionType: 'message' as const,
        value: label.trim(),
      }));
  }
  return [];
}

export function ChatbotPromptsView({
  agent,
  mode,
}: {
  agent: VoiceAgent;
  mode: 'followup' | 'starters';
}) {
  const { updateAgent, pushToast } = useApp();
  const cfg = agent.widgetConfig;
  const isFollowup = mode === 'followup';
  const headingTitle = isFollowup ? 'Conversation Followups' : 'Conversation Starters';

  const savedItems = normalizePromptItems(
    isFollowup ? cfg?.followupButtons : cfg?.starterButtons,
    isFollowup ? cfg?.customFollowUpPrompts : cfg?.quickPrompts,
    isFollowup ? 'fu' : 'st'
  );
  const savedKey = `${agent.id}:${mode}:${JSON.stringify(savedItems)}`;

  const [optimistic, setOptimistic] = useState<{
    key: string;
    items: PromptButtonItem[];
  } | null>(null);

  const items =
    optimistic && optimistic.key === savedKey ? optimistic.items : savedItems;

  const [actionType, setActionType] = useState<'message' | 'link' | 'escalate'>(
    'message'
  );
  const [buttonLabel, setButtonLabel] = useState('');
  const [messageText, setMessageText] = useState('');
  const [pagePaths, setPagePaths] = useState<string[]>([]);
  const [showOnPages, setShowOnPages] = useState('');
  const [saving, setSaving] = useState(false);

  // Edit modal state
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editActionType, setEditActionType] = useState<'message' | 'link' | 'escalate'>('message');
  const [editLabel, setEditLabel] = useState('');
  const [editValue, setEditValue] = useState('');
  const [editPages, setEditPages] = useState<string[]>([]);
  const [editPagesDraft, setEditPagesDraft] = useState('');

  const persistItems = async (nextItems: PromptButtonItem[], toastTitle: string, toastDesc: string) => {
    const trimmed = nextItems.slice(0, 12);
    setOptimistic({ key: savedKey, items: trimmed });
    setSaving(true);
    try {
      const legacyStrings = trimmed.map((item) => item.label);
      await updateAgent(agent.id, {
        widgetConfig: {
          ...cfg,
          ...(isFollowup
            ? {
                followupButtons: trimmed,
                customFollowUpPrompts: legacyStrings,
              }
            : {
                starterButtons: trimmed,
                quickPrompts: legacyStrings,
              }),
        },
      });
      setOptimistic(null);
      pushToast({
        title: toastTitle,
        description: toastDesc,
        variant: 'success',
      });
    } catch (err) {
      setOptimistic(null);
      pushToast({
        title: 'Save failed',
        description: err instanceof Error ? err.message : 'Unable to save item.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const commitPageDraft = (raw: string, current: string[]): string[] => {
    const parts = raw
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length === 0) return current;
    const next = [...current];
    for (const part of parts) {
      const normalized = part.startsWith('/') ? part : `/${part}`;
      if (!next.includes(normalized) && next.length < 8) {
        next.push(normalized);
      }
    }
    return next;
  };

  const handleAddPrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const label = buttonLabel.trim();
    const rawValue = messageText.trim();
    if (!label && !rawValue) return;

    const finalLabel = (label || rawValue).slice(0, 80);
    const finalValue =
      actionType === 'escalate'
        ? rawValue ||
          'We have escalated the conversation to human support. Please share any additional details you want to include in the support request.'
        : rawValue || finalLabel;
    const finalPages = !isFollowup
      ? commitPageDraft(showOnPages, pagePaths)
      : undefined;

    const newItem: PromptButtonItem = {
      id: `${isFollowup ? 'fu' : 'st'}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      label: finalLabel,
      actionType,
      value: finalValue.slice(0, 300),
      ...(finalPages && finalPages.length > 0 ? { pages: finalPages } : {}),
    };

    const nextItems = [...items, newItem].slice(0, 12);
    setButtonLabel('');
    setMessageText('');
    setPagePaths([]);
    setShowOnPages('');

    await persistItems(
      nextItems,
      `${headingTitle} button added`,
      `Added "${finalLabel}" for ${agent.name}.`
    );
  };

  const handleDeletePrompt = async (idToRemove: string, label: string) => {
    if (saving) return;
    const nextItems = items.filter((item) => item.id !== idToRemove);
    await persistItems(
      nextItems,
      `${headingTitle} button removed`,
      `Removed "${label}" from ${agent.name}.`
    );
  };

  const openEditModal = (item: PromptButtonItem) => {
    setEditingItemId(item.id);
    setEditActionType(item.actionType);
    setEditLabel(item.label);
    setEditValue(item.value || item.label);
    setEditPages(item.pages || []);
    setEditPagesDraft('');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItemId || saving) return;
    const label = editLabel.trim();
    const rawValue = editValue.trim();
    if (!label && !rawValue) return;

    const finalLabel = (label || rawValue).slice(0, 80);
    const finalValue =
      editActionType === 'escalate'
        ? rawValue ||
          'We have escalated the conversation to human support. Please share any additional details you want to include in the support request.'
        : rawValue || finalLabel;
    const finalPages = !isFollowup
      ? commitPageDraft(editPagesDraft, editPages)
      : undefined;

    const nextItems = items.map((item) => {
      if (item.id !== editingItemId) return item;
      const updated: PromptButtonItem = {
        id: item.id,
        label: finalLabel,
        actionType: editActionType,
        value: finalValue.slice(0, 300),
      };
      if (finalPages && finalPages.length > 0) {
        updated.pages = finalPages;
      }
      return updated;
    });

    setEditingItemId(null);
    await persistItems(
      nextItems,
      `${headingTitle} button updated`,
      `Updated "${finalLabel}" for ${agent.name}.`
    );
  };

  return (
    <main className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden bg-white border-l border-gray-200">
      <div className="px-4 py-6 sm:px-6 sm:py-8">
        <div className="space-y-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <div className="inline-flex items-center gap-3">
                <h1 className="text-3xl font-bold text-gray-900">{headingTitle}</h1>
                <button
                  type="button"
                  onClick={() =>
                    pushToast({
                      title: 'Video Tutorial',
                      description: `Opening ${headingTitle.toLowerCase()} tutorial video...`,
                      variant: 'success',
                    })
                  }
                  className="inline-flex items-center justify-center gap-1.5 bg-blue-50 text-sm font-semibold text-blue-700 ring-1 ring-inset ring-blue-200 transition-all duration-150 rounded-lg px-2.5 py-1.5 hover:bg-blue-700 hover:text-white hover:ring-blue-700 cursor-pointer"
                >
                  <svg
                    aria-hidden="true"
                    className="h-5 w-5 -ml-0.5"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="currentColor"
                    viewBox="0 0 256 256"
                  >
                    <path d="M128,24A104,104,0,1,0,232,128,104.13,104.13,0,0,0,128,24Zm36.44,110.66-48,32A8.05,8.05,0,0,1,112,168a8,8,0,0,1-8-8V96a8,8,0,0,1,12.44-6.66l48,32a8,8,0,0,1,0,13.32Z"></path>
                  </svg>
                  Watch Video Tutorial
                </button>
              </div>
            </div>
          </div>

          <hr className="border-gray-200" />

          <div className="flex flex-col gap-12 xl:flex-row xl:items-start">
            <div className="min-w-0 flex-1">
              <div className="space-y-4">
                {items.length > 0 ? (
                  items.map((item) => (
                    <div
                      key={item.id}
                      className="bg-white shadow-sm transition-all duration-150 rounded-xl border border-gray-200 hover:shadow-md"
                    >
                      <div className="p-6">
                        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="bg-blue-50 text-sm font-medium text-blue-600 ring-1 ring-inset ring-blue-600/20 rounded-full px-2 py-1">
                                {item.label}
                              </span>
                              {item.actionType === 'link' && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-1 text-xs font-medium text-sky-700 ring-1 ring-inset ring-sky-200">
                                  <ExternalLink className="h-3 w-3" />
                                  Open Link
                                </span>
                              )}
                              {item.actionType === 'escalate' && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
                                  <LifeBuoy className="h-3 w-3" />
                                  Escalate
                                </span>
                              )}
                            </div>
                            <p className="text-sm font-normal text-gray-900 mt-3 break-words">
                              {item.value || item.label}
                            </p>
                            {!isFollowup && item.pages && item.pages.length > 0 && (
                              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                                <Globe className="h-3.5 w-3.5 text-gray-400" />
                                {item.pages.map((p) => (
                                  <span
                                    key={p}
                                    className="rounded-md bg-gray-50 px-2 py-0.5 text-xs font-mono text-gray-600 ring-1 ring-inset ring-gray-200"
                                  >
                                    {p}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-6 md:justify-end">
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="cursor-pointer text-sm font-semibold leading-6 text-gray-600 transition-all duration-150 hover:text-gray-900"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => void handleDeletePrompt(item.id, item.label)}
                              className="cursor-pointer text-sm font-semibold leading-6 text-red-600 transition-all duration-150 hover:text-red-500 disabled:opacity-40"
                            >
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/50 p-6 text-center">
                    <p className="text-sm font-medium text-gray-700">
                      No {isFollowup ? 'custom followup buttons' : 'conversation starters'} added yet
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {isFollowup
                        ? 'Add custom followup buttons on the right, or rely on smart AI follow-up questions generated after each answer.'
                        : 'Use the form on the right to add quick-tap prompts visitors see when opening the widget.'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="w-full xl:max-w-sm 2xl:max-w-md">
              <h2 className="text-xl font-bold text-gray-900">Add Button</h2>
              <form onSubmit={handleAddPrompt} className="mt-8 space-y-5">
                <input
                  type="hidden"
                  name="isEscalationPrompt"
                  value={actionType === 'escalate' ? 'true' : 'false'}
                />
                <input
                  type="hidden"
                  name="promptType"
                  value={actionType === 'escalate' ? 'ESCALATION' : 'PROMPT'}
                />
                <div>
                  <div className="flex justify-between">
                    <p className="block text-sm font-medium leading-6 text-gray-900 after:text-red-500 after:content-['*'] after:ml-0.5">
                      Button Action
                    </p>
                  </div>
                  <div className="flex items-center bg-gray-100 mt-2 rounded-xl p-1">
                    <button
                      type="button"
                      onClick={() => setActionType('message')}
                      className={`w-full flex-1 text-sm font-medium ring-1 ring-inset transition-all duration-150 rounded-md p-1 text-center cursor-pointer ${
                        actionType === 'message'
                          ? 'bg-white text-gray-900 shadow ring-gray-200'
                          : 'text-gray-500 ring-transparent hover:text-gray-900'
                      }`}
                    >
                      Send Message
                    </button>
                    <button
                      type="button"
                      onClick={() => setActionType('link')}
                      className={`w-full flex-1 text-sm font-medium ring-1 ring-inset transition-all duration-150 rounded-md p-1 text-center cursor-pointer ${
                        actionType === 'link'
                          ? 'bg-white text-gray-900 shadow ring-gray-200'
                          : 'text-gray-500 ring-transparent hover:text-gray-900'
                      }`}
                    >
                      Open Link
                    </button>
                    {isFollowup && (
                      <button
                        type="button"
                        onClick={() => setActionType('escalate')}
                        className={`w-full flex-1 text-sm font-medium ring-1 ring-inset transition-all duration-150 rounded-md p-1 text-center cursor-pointer ${
                          actionType === 'escalate'
                            ? 'bg-white text-gray-900 shadow ring-gray-200'
                            : 'text-gray-500 ring-transparent hover:text-gray-900'
                        }`}
                      >
                        Escalate
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between">
                    <label
                      htmlFor="title"
                      className="block text-sm font-medium leading-6 text-gray-900 after:text-red-500 after:content-['*'] after:ml-0.5"
                    >
                      Button Label
                    </label>
                  </div>
                  <div className="mt-2">
                    <div className="relative">
                      <input
                        className="disabled:cursor-not-allowed disabled:opacity-50 block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                        name="title"
                        id="title"
                        aria-label="Button Label"
                        required
                        type="text"
                        placeholder={
                          actionType === 'escalate'
                            ? 'Escalate to human support'
                            : actionType === 'link'
                              ? 'View pricing'
                              : isFollowup
                                ? 'Learn more'
                                : 'Pricing'
                        }
                        value={buttonLabel}
                        onChange={(e) => setButtonLabel(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between">
                    <label
                      htmlFor="description"
                      className="block text-sm font-medium leading-6 text-gray-900 after:text-red-500 after:content-['*'] after:ml-0.5"
                    >
                      {actionType === 'escalate'
                        ? 'Escalation Confirmation Message'
                        : actionType === 'link'
                          ? 'Destination URL'
                          : 'Message Text'}
                    </label>
                  </div>
                  <div className="mt-2">
                    <textarea
                      className="block w-full resize-y text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
                      name="description"
                      id="description"
                      aria-label={
                        actionType === 'escalate'
                          ? 'Escalation Confirmation Message'
                          : actionType === 'link'
                            ? 'Destination URL'
                            : 'Message Text'
                      }
                      required
                      placeholder={
                        actionType === 'escalate'
                          ? 'We have escalated the conversation to human support. Please share any additional details you want to include in the support request.'
                          : actionType === 'link'
                            ? 'https://yourcompany.com/pricing'
                            : 'What is the pricing of Cadence?'
                      }
                      rows={3}
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                    />
                  </div>
                </div>

                {!isFollowup && (
                  <div>
                    <label
                      htmlFor="paths-entry"
                      className="block text-sm font-medium leading-6 text-gray-900"
                    >
                      Show on pages
                    </label>
                    <div className="flex flex-wrap items-center gap-1.5 bg-white text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 mt-2 rounded-xl px-2 py-1.5 focus-within:ring-2 focus-within:ring-inset sm:text-sm focus-within:ring-blue-600">
                      {pagePaths.map((path) => (
                        <span
                          key={path}
                          className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-xs font-mono text-blue-700 ring-1 ring-inset ring-blue-200"
                        >
                          {path}
                          <button
                            type="button"
                            onClick={() =>
                              setPagePaths((prev) => prev.filter((item) => item !== path))
                            }
                            aria-label={`Remove path ${path}`}
                            className="text-blue-500 hover:text-blue-800 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                      <input
                        id="paths-entry"
                        type="text"
                        placeholder="/pricing or /docs/*"
                        aria-label="Add a path to Show on pages"
                        className="min-w-32 flex-1 bg-transparent text-gray-900 border-0 p-1 placeholder:text-gray-400 focus:outline-none focus:ring-0 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm sm:leading-6"
                        value={showOnPages}
                        onChange={(e) => setShowOnPages(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ',') {
                            e.preventDefault();
                            const next = commitPageDraft(showOnPages, pagePaths);
                            setPagePaths(next);
                            setShowOnPages('');
                          }
                        }}
                      />
                    </div>
                    <p className="text-sm leading-6 text-gray-600 mt-2">
                      Leave empty to show on every page. The widget matches the visitor&apos;s page path; non-web channels always show every starter. The dashboard preview has its own page path, so check scoped starters on your site.
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex w-full items-center justify-center gap-2 bg-blue-600 text-sm font-semibold text-white shadow-sm transition-all duration-150 rounded-xl px-3 py-2.5 hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto cursor-pointer"
                >
                  <span>{saving ? 'Saving...' : 'Add Button'}</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Prompt Button Modal */}
      {editingItemId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/45 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingItemId(null)}
        >
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-6 shadow-xl sm:p-8 space-y-5"
          >
            <button
              type="button"
              onClick={() => setEditingItemId(null)}
              aria-label="Close edit dialog"
              className="absolute right-5 top-5 cursor-pointer rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            >
              <X className="h-5 w-5" />
            </button>

            <div>
              <h2 className="text-lg font-bold text-gray-900">Edit Button</h2>
            </div>

            <div>
              <p className="block text-sm font-medium leading-6 text-gray-900 after:text-red-500 after:content-['*'] after:ml-0.5">
                Button Action
              </p>
              <div className="flex items-center bg-gray-100 mt-2 rounded-xl p-1">
                <button
                  type="button"
                  onClick={() => setEditActionType('message')}
                  className={`w-full flex-1 text-sm font-medium ring-1 ring-inset transition-all duration-150 rounded-md p-1 text-center cursor-pointer ${
                    editActionType === 'message'
                      ? 'bg-white text-gray-900 shadow ring-gray-200'
                      : 'text-gray-500 ring-transparent hover:text-gray-900'
                  }`}
                >
                  Send Message
                </button>
                <button
                  type="button"
                  onClick={() => setEditActionType('link')}
                  className={`w-full flex-1 text-sm font-medium ring-1 ring-inset transition-all duration-150 rounded-md p-1 text-center cursor-pointer ${
                    editActionType === 'link'
                      ? 'bg-white text-gray-900 shadow ring-gray-200'
                      : 'text-gray-500 ring-transparent hover:text-gray-900'
                  }`}
                >
                  Open Link
                </button>
                {isFollowup && (
                  <button
                    type="button"
                    onClick={() => setEditActionType('escalate')}
                    className={`w-full flex-1 text-sm font-medium ring-1 ring-inset transition-all duration-150 rounded-md p-1 text-center cursor-pointer ${
                      editActionType === 'escalate'
                        ? 'bg-white text-gray-900 shadow ring-gray-200'
                        : 'text-gray-500 ring-transparent hover:text-gray-900'
                    }`}
                  >
                    Escalate
                  </button>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="edit-button-label"
                className="block text-sm font-medium leading-6 text-gray-900 after:text-red-500 after:content-['*'] after:ml-0.5"
              >
                Button Label
              </label>
              <input
                id="edit-button-label"
                type="text"
                required
                value={editLabel}
                onChange={(e) => setEditLabel(e.target.value)}
                className="mt-2 block w-full text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="edit-button-value"
                className="block text-sm font-medium leading-6 text-gray-900 after:text-red-500 after:content-['*'] after:ml-0.5"
              >
                {editActionType === 'escalate'
                  ? 'Escalation Confirmation Message'
                  : editActionType === 'link'
                    ? 'Destination URL'
                    : 'Message Text'}
              </label>
              <textarea
                id="edit-button-value"
                rows={3}
                required
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                className="mt-2 block w-full resize-y text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 rounded-xl border-0 px-3 py-2 placeholder:text-gray-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 caret-blue-600 focus:ring-blue-600"
              />
            </div>

            {!isFollowup && (
              <div>
                <label
                  htmlFor="edit-paths-entry"
                  className="block text-sm font-medium leading-6 text-gray-900"
                >
                  Show on pages
                </label>
                <div className="flex flex-wrap items-center gap-1.5 bg-white text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 transition-all duration-150 mt-2 rounded-xl px-2 py-1.5 focus-within:ring-2 focus-within:ring-inset sm:text-sm focus-within:ring-blue-600">
                  {editPages.map((path) => (
                    <span
                      key={path}
                      className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-xs font-mono text-blue-700 ring-1 ring-inset ring-blue-200"
                    >
                      {path}
                      <button
                        type="button"
                        onClick={() =>
                          setEditPages((prev) => prev.filter((item) => item !== path))
                        }
                        aria-label={`Remove path ${path}`}
                        className="text-blue-500 hover:text-blue-800 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                  <input
                    id="edit-paths-entry"
                    type="text"
                    placeholder="/pricing or /docs/*"
                    value={editPagesDraft}
                    onChange={(e) => setEditPagesDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ',') {
                        e.preventDefault();
                        const next = commitPageDraft(editPagesDraft, editPages);
                        setEditPages(next);
                        setEditPagesDraft('');
                      }
                    }}
                    className="min-w-32 flex-1 bg-transparent text-gray-900 border-0 p-1 placeholder:text-gray-400 focus:outline-none focus:ring-0 sm:text-sm sm:leading-6"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingItemId(null)}
                className="cursor-pointer rounded-xl bg-white px-4 py-2 text-sm font-semibold text-gray-700 ring-1 ring-inset ring-gray-300 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="cursor-pointer rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}

type MemberRoleChoice = 'AGENT' | 'MANAGER' | 'ADMIN' | 'SUPER_ADMIN';

const MEMBER_ROLE_OPTIONS: {
  id: MemberRoleChoice;
  label: string;
  description: string;
  workspaceRole: 'admin' | 'member';
}[] = [
  {
    id: 'AGENT',
    label: 'Agent',
    description:
      'Can view and make changes to the entire chat history. Cannot invite other agents.',
    workspaceRole: 'member',
  },
  {
    id: 'MANAGER',
    label: 'Manager',
    description:
      'Can invite agents and can edit/manage everything inside the chatbot. Cannot invite other managers.',
    workspaceRole: 'member',
  },
  {
    id: 'ADMIN',
    label: 'Admin',
    description:
      'Can invite and remove other admins and managers. Cannot invite others as super admin.',
    workspaceRole: 'admin',
  },
  {
    id: 'SUPER_ADMIN',
    label: 'Super Admin',
    description: 'Full access to everything including deleting the chatbot.',
    workspaceRole: 'admin',
  },
];

export function ChatbotMembersView() {
  const {
    user,
    firebaseUser,
    teamMembers,
    activeRole,
    inviteTeamMember,
    removeTeamMember,
    pushToast,
  } = useApp();

  const [inviteEmail, setInviteEmail] = useState('');
  const [selectedRole, setSelectedRole] = useState<MemberRoleChoice>('AGENT');
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);

  const canAdmin = activeRole === 'owner' || activeRole === 'admin';
  const currentRoleMeta =
    MEMBER_ROLE_OPTIONS.find((r) => r.id === selectedRole) || MEMBER_ROLE_OPTIONS[0];

  const activeMembers = teamMembers.filter((m) => m.status !== 'Pending Invite');
  const pendingInvites = teamMembers.filter((m) => m.status === 'Pending Invite');

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim() || !canAdmin || inviting) return;
    setInviting(true);
    try {
      await inviteTeamMember(inviteEmail.trim(), currentRoleMeta.workspaceRole);
      setInviteEmail('');
      pushToast({
        title: 'Invitation sent',
        description: `Invited ${inviteEmail.trim()} as ${currentRoleMeta.label}.`,
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Invite failed',
        description: err instanceof Error ? err.message : 'Unable to invite member.',
        variant: 'error',
      });
    } finally {
      setInviting(false);
    }
  };

  const formatRoleBadge = (role: string) => {
    if (role === 'owner') return 'Super Admin';
    if (role === 'admin') return 'Admin';
    return 'Agent';
  };

  const displaySelfEmail = user?.email || firebaseUser?.email || '';

  return (
    <>
      <div className="max-w-3xl mx-auto">
        <div>
          <div className="inline-flex items-center gap-3">
            <h1 className="text-3xl font-bold text-gray-900">Members</h1>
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
        <p className="text-sm font-normal text-gray-500 mt-1">
          Manage members and set their access level in your chatbot.
        </p>
      </div>

      <div className="max-w-3xl mx-auto mt-8 space-y-8">
        <form
          onSubmit={handleInvite}
          className="flex flex-col gap-4 sm:flex-row sm:items-end"
        >
          <input type="hidden" name="role" value={selectedRole} />
          <div className="flex-1">
            <label
              htmlFor="email"
              className="block text-sm font-medium leading-6 text-gray-900 after:text-red-500 after:content-['*'] after:ml-0.5 focus:ring-0 sm:text-sm sm:leading-6"
            >
              Email address
            </label>
            <div className="relative flex items-center justify-between shadow-sm ring-1 ring-gray-300 mt-1.5 rounded-lg focus-within:ring-2 focus-within:ring-blue-600">
              <input
                type="email"
                id="email"
                name="email"
                aria-label="email"
                placeholder="Enter an email address..."
                className="block w-full bg-transparent text-gray-900 border-0 py-2 px-3 placeholder:text-gray-400 focus:outline-none focus:ring-0 sm:text-sm sm:leading-6"
                required
                autoComplete="email"
                disabled={!canAdmin}
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
              />
              <div className="flex items-center pr-1">
                <div className="relative">
                  <button
                    type="button"
                    id="menu-button"
                    aria-expanded={roleMenuOpen}
                    aria-haspopup="listbox"
                    disabled={!canAdmin}
                    onClick={() => setRoleMenuOpen((prev) => !prev)}
                    className="group inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap text-sm font-medium text-gray-600 transition-all duration-150 rounded-md px-2 py-1.5 hover:bg-gray-100 hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span>{currentRoleMeta.label}</span>
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  </button>

                  {roleMenuOpen && (
                    <div className="absolute z-20 w-80 bg-white shadow-xl right-0 top-9 mt-1 rounded-lg border border-gray-200">
                      <div className="space-y-1 p-2" role="listbox">
                        {MEMBER_ROLE_OPTIONS.map((option) => {
                          const isSelected = option.id === selectedRole;
                          return (
                            <button
                              key={option.id}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => {
                                setSelectedRole(option.id);
                                setRoleMenuOpen(false);
                              }}
                              className={`flex w-full flex-col gap-1 text-xs font-normal transition-all duration-150 rounded-lg p-3 ${
                                isSelected
                                  ? 'bg-blue-50 text-blue-600'
                                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                              }`}
                            >
                              <span className="text-sm font-semibold">{option.label}</span>
                              <span className="text-left">{option.description}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={!canAdmin || inviting}
            className="inline-flex w-full items-center justify-center gap-2 bg-blue-600 text-sm font-semibold text-white shadow-sm transition-all duration-150 rounded-lg px-3 py-2.5 hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            <span>{inviting ? 'Sending...' : 'Send Invite'}</span>
          </button>
        </form>

        <hr className="border-gray-200" />

        <div className="flow-root">
          <div className="overflow-x-auto -mx-4 -my-2 sm:-mx-6 lg:-mx-8">
            <div className="inline-block min-w-full align-middle py-2 sm:px-6 lg:px-8">
              <table className="min-w-full">
                <tbody>
                  {activeMembers.map((member) => {
                    const isSelf =
                      Boolean(displaySelfEmail) &&
                      member.email.toLowerCase() === displaySelfEmail.toLowerCase();
                    const isOwner = member.role === 'owner';
                    return (
                      <tr key={member.id}>
                        <td className="whitespace-nowrap py-4 pl-4 pr-3 sm:pl-0">
                          <div className="flex items-center gap-4">
                            <span className="inline-flex h-12 w-12 items-center justify-center overflow-hidden bg-gray-100 rounded-full">
                              <User className="h-7 w-7 text-gray-300" aria-hidden="true" />
                            </span>
                            <div>
                              <p className="text-base font-medium text-gray-900">
                                {member.fullName}
                                {isSelf ? ' (You)' : ''}
                              </p>
                              <p className="text-sm font-normal text-gray-600 mt-px">
                                {member.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap text-sm font-medium text-gray-900 px-3 py-4 text-right">
                          <span className="inline-flex items-center bg-gray-50 text-xs font-medium text-gray-600 ring-1 ring-inset ring-gray-500/10 rounded-md px-2 py-1">
                            {formatRoleBadge(member.role)}
                          </span>
                        </td>
                        <td className="relative whitespace-nowrap text-sm font-medium py-4 pl-3 pr-4 text-right sm:pr-0">
                          <button
                            type="button"
                            disabled={isOwner || !canAdmin}
                            onClick={async () => {
                              if (isOwner || !canAdmin) return;
                              try {
                                await removeTeamMember(member.id);
                                pushToast({
                                  title: 'Team member removed',
                                  variant: 'success',
                                });
                              } catch (err) {
                                pushToast({
                                  title: 'Remove failed',
                                  description:
                                    err instanceof Error
                                      ? err.message
                                      : 'Check permissions.',
                                  variant: 'error',
                                });
                              }
                            }}
                            className="inline-flex cursor-pointer items-center justify-center text-sm font-semibold text-red-600 ring-1 ring-transparent transition-all duration-150 rounded-lg px-2.5 py-1.5 hover:bg-gray-50 hover:ring-gray-200 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <span>{isSelf || isOwner ? 'Leave' : 'Remove'}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <hr className="border-gray-200" />

        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-500">Pending Invitations</p>
          <div className="flow-root">
            <div className="overflow-x-auto -mx-4 -my-2 sm:-mx-6 lg:-mx-8">
              <div className="inline-block min-w-full align-middle py-2 sm:px-6 lg:px-8">
                <table className="min-w-full">
                  <tbody>
                    {pendingInvites.map((member) => (
                      <tr key={member.id}>
                        <td className="whitespace-nowrap py-4 pl-4 pr-3 sm:pl-0">
                          <div className="flex items-center gap-4">
                            <span className="inline-flex h-12 w-12 items-center justify-center overflow-hidden bg-gray-100 rounded-full">
                              <User className="h-7 w-7 text-gray-300" aria-hidden="true" />
                            </span>
                            <div>
                              <p className="text-base font-medium text-gray-900">
                                {member.fullName}
                              </p>
                              <p className="text-sm font-normal text-gray-600 mt-px">
                                {member.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap text-sm font-medium text-gray-900 px-3 py-4 text-right">
                          <span className="inline-flex items-center bg-gray-50 text-xs font-medium text-gray-600 ring-1 ring-inset ring-gray-500/10 rounded-md px-2 py-1">
                            {formatRoleBadge(member.role)}
                          </span>
                        </td>
                        <td className="relative whitespace-nowrap text-sm font-medium py-4 pl-3 pr-4 text-right sm:pr-0">
                          {canAdmin && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await removeTeamMember(member.id);
                                  pushToast({
                                    title: 'Invitation revoked',
                                    variant: 'success',
                                  });
                                } catch (err) {
                                  pushToast({
                                    title: 'Action failed',
                                    description:
                                      err instanceof Error
                                        ? err.message
                                        : 'Check permissions.',
                                    variant: 'error',
                                  });
                                }
                              }}
                              className="inline-flex cursor-pointer items-center justify-center text-sm font-semibold text-red-600 ring-1 ring-transparent transition-all duration-150 rounded-lg px-2.5 py-1.5 hover:bg-gray-50 hover:ring-gray-200"
                            >
                              <span>Revoke</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      {tutorialOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/45 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setTutorialOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl border border-gray-200 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <h2 className="text-lg font-bold text-gray-900">
                Managing Chatbot Members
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
                    Enter your teammate&apos;s email address and choose their role
                    (Agent, Manager, Admin, or Super Admin).
                  </li>
                  <li>
                    Click <strong>Send Invite</strong> to add them to your chatbot team.
                  </li>
                  <li>
                    Track pending invitations and remove members at any time from the
                    tables below.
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
    </>
  );
}
