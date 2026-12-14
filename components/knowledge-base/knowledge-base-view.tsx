'use client';

import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { X } from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { KnowledgeSource, KnowledgeSourceType } from '@/lib/types';
import { AddFilesModal } from './add-files-modal';
import { KnowledgePlayground } from './knowledge-playground';
import { ProductsInventoryView } from './products-inventory-view';

type MainTab = 'sources' | 'products' | 'playground';
type StatusFilter = 'all' | 'trained' | 'pending' | 'failed';

function formatKbSize(src: KnowledgeSource): string {
  const bytes = src.fileSizeBytes ?? (src.content ? new Blob([src.content]).size : 0);
  if (!bytes || bytes <= 0) return '1 kB';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} kB`;
}

function calculatePages(src: KnowledgeSource): number {
  const charLen = src.content?.trim().length || 0;
  return Math.max(1, Math.ceil(charLen / 2500));
}

function sourceOriginLabel(src: KnowledgeSource): string {
  if (src.sourceType === 'website') return 'Website';
  if (src.sourceType === 'text') return 'Text';
  const prefixes = ['Notion:', 'Google Drive:', 'Dropbox:', 'OneDrive:', 'Box:', 'GitHub:'];
  const matched = prefixes.find((p) => src.sourceName.startsWith(p));
  if (matched) return matched.replace(':', '');
  return 'Local files';
}

export function KnowledgeBaseView({
  scopedAgentId,
  initialSourceType,
}: {
  scopedAgentId?: string;
  initialSourceType?: KnowledgeSourceType;
  embedded?: boolean;
} = {}) {
  const {
    activeWorkspace,
    agents,
    knowledgeSources,
    products,
    updateKnowledgeSource,
    uploadKnowledgeFile,
    deleteKnowledgeSource,
    pushToast,
  } = useApp();

  const searchParams = useSearchParams();
  const subtabParam = searchParams.get('subtab') || searchParams.get('section');
  const [mainTab, setMainTab] = useState<MainTab>(
    subtabParam === 'products' ? 'products' : 'sources'
  );
  const [prevSubtabParam, setPrevSubtabParam] = useState(subtabParam);
  if (subtabParam !== prevSubtabParam) {
    setPrevSubtabParam(subtabParam);
    if (subtabParam === 'products') {
      setMainTab('products');
    }
  }
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter] = useState<'all' | KnowledgeSourceType>(
    initialSourceType || 'all'
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedAgentId] = useState<string>(scopedAgentId || 'all');
  const [showUploadModal, setShowUploadModal] = useState(false);

  const closeUploadModal = () => {
    setShowUploadModal(false);
  };

  // Processing / Preview / Edit / Selection state
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [viewContentSource, setViewContentSource] = useState<KnowledgeSource | null>(null);
  const [editContentSource, setEditContentSource] = useState<KnowledgeSource | null>(null);
  const [editNameDraft, setEditNameDraft] = useState('');
  const [editBodyDraft, setEditBodyDraft] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [sourceToDelete, setSourceToDelete] = useState<KnowledgeSource | null>(null);
  const [deleting, setDeleting] = useState(false);

  const effectiveAgentFilter = scopedAgentId || null;
  const scopedKnowledgeSources = useMemo(() => {
    return knowledgeSources.filter((src) => {
      const matchesAgent =
        !effectiveAgentFilter ||
        src.agentId === effectiveAgentFilter;
      const matchesType = typeFilter === 'all' || src.sourceType === typeFilter;
      return matchesAgent && matchesType;
    });
  }, [knowledgeSources, effectiveAgentFilter, typeFilter]);

  const totalPagesUsed = useMemo(
    () => scopedKnowledgeSources.reduce((sum, src) => sum + calculatePages(src), 0),
    [scopedKnowledgeSources]
  );

  const trainedCount = scopedKnowledgeSources.filter((s) => s.processingStatus === 'ready').length;
  const pendingCount = scopedKnowledgeSources.filter(
    (s) =>
      !s.processingStatus ||
      s.processingStatus === 'queued' ||
      s.processingStatus === 'crawling' ||
      s.processingStatus === 'processing' ||
      s.processingStatus === 'pending_milestone_3'
  ).length;
  const failedCount = scopedKnowledgeSources.filter((s) => s.processingStatus === 'failed').length;

  const filteredSources = scopedKnowledgeSources.filter((src) => {
    const isTrained = src.processingStatus === 'ready';
    const isPending =
      !src.processingStatus ||
      src.processingStatus === 'queued' ||
      src.processingStatus === 'crawling' ||
      src.processingStatus === 'processing' ||
      src.processingStatus === 'pending_milestone_3';
    const isFailed = src.processingStatus === 'failed';

    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'trained' && isTrained) ||
      (statusFilter === 'pending' && isPending) ||
      (statusFilter === 'failed' && isFailed);

    const q = searchQuery.trim().toLowerCase();
    const origin = sourceOriginLabel(src).toLowerCase();
    const matchesQuery =
      !q || src.sourceName.toLowerCase().includes(q) || origin.includes(q);
    return matchesStatus && matchesQuery;
  });

  const visibleSelectedIds = selectedIds.filter((id) =>
    filteredSources.some((src) => src.id === id)
  );
  const allFilteredSelected =
    filteredSources.length > 0 && visibleSelectedIds.length === filteredSources.length;

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredSources.map((s) => s.id));
    }
  };

  const toggleRowSelection = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const openEditModal = (src: KnowledgeSource) => {
    setEditContentSource(src);
    setEditNameDraft(src.sourceName);
    setEditBodyDraft(src.content || '');
  };

  const handleSaveEditedContent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editContentSource || savingEdit) return;
    const cleanName = editNameDraft.trim();
    const cleanBody = editBodyDraft.trim();
    if (!cleanName) {
      pushToast({ title: 'File name is required', variant: 'error' });
      return;
    }
    setSavingEdit(true);
    try {
      await updateKnowledgeSource(editContentSource.id, {
        sourceName: cleanName.slice(0, 200),
        content: cleanBody.slice(0, 19500),
        processingStatus: 'ready',
      });
      setEditContentSource(null);
      pushToast({
        title: 'Content updated',
        description: `"${cleanName}" has been updated and re-indexed.`,
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Unable to save file changes.',
        variant: 'error',
      });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleExportCsv = () => {
    if (scopedKnowledgeSources.length === 0) {
      pushToast({ title: 'No knowledge sources to export', variant: 'error' });
      return;
    }
    const headers = ['ID', 'Name', 'Type', 'URL/Detail', 'Status', 'Added On'];
    const rows = scopedKnowledgeSources.map((s) => [
      s.id,
      `"${s.sourceName.replace(/"/g, '""')}"`,
      s.sourceType,
      `"${(s.sourceUrl || '').replace(/"/g, '""')}"`,
      s.processingStatus || 'pending',
      s.addedAt,
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'knowledge_sources.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    pushToast({ title: 'Exported knowledge sources to CSV successfully', variant: 'success' });
  };

  const triggerProcessingPipeline = async (
    sourceId: string,
    sourceType: KnowledgeSourceType,
    sourceUrl?: string,
    content?: string
  ) => {
    if (!activeWorkspace) return;
    try {
      setProcessingId(sourceId);
      await updateKnowledgeSource(sourceId, {
        processingStatus: sourceType === 'website' ? 'crawling' : 'processing',
      });
      const res = await fetch('/api/kb/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: activeWorkspace.id,
          sourceId,
          action: sourceType === 'website' ? 'crawl' : 'process',
          sourceUrl,
          textContent: content,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        await updateKnowledgeSource(sourceId, { processingStatus: 'failed' });
        throw new Error(data.error || 'Processing failed');
      }
      await updateKnowledgeSource(sourceId, {
        content: data.extractedText || content || '',
        processingStatus: 'ready',
      });
      pushToast({
        title: 'Source trained successfully',
        description: data.pageTitle
          ? `Indexed "${data.pageTitle}" via WebCrawlerAPI (${data.indexedChunksCount || 1} segments).`
          : `Indexed ${data.indexedChunksCount || 1} knowledge segments for live voice answers.`,
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Indexing error',
        description: err instanceof Error ? err.message : 'Failed to process source.',
        variant: 'error',
      });
    } finally {
      setProcessingId(null);
    }
  };



  const handleConfirmDelete = async () => {
    if (!sourceToDelete || deleting) return;
    const target = sourceToDelete;
    setDeleting(true);
    try {
      await deleteKnowledgeSource(target);
      pushToast({ title: 'Knowledge source removed' });
      setSourceToDelete(null);
    } catch (err) {
      pushToast({
        title: 'Failed to remove source',
        description: err instanceof Error ? err.message : 'Try again.',
        variant: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  const [resyncingCategory, setResyncingCategory] = useState<string | null>(null);

  const handleResyncCategory = async (cat: 'all' | 'trained' | 'pending' | 'failed') => {
    let targets: KnowledgeSource[] = [];
    if (cat === 'all') targets = scopedKnowledgeSources;
    else if (cat === 'trained') targets = scopedKnowledgeSources.filter((s) => s.processingStatus === 'ready');
    else if (cat === 'pending')
      targets = scopedKnowledgeSources.filter(
        (s) =>
          !s.processingStatus ||
          s.processingStatus === 'queued' ||
          s.processingStatus === 'crawling' ||
          s.processingStatus === 'processing' ||
          s.processingStatus === 'pending_milestone_3'
      );
    else if (cat === 'failed') targets = scopedKnowledgeSources.filter((s) => s.processingStatus === 'failed');

    if (targets.length === 0) return;
    setResyncingCategory(cat);
    pushToast({
      title: 'Resyncing files',
      description: `Re-indexing ${targets.length} file${targets.length === 1 ? '' : 's'}...`,
      variant: 'default',
    });
    for (const src of targets) {
      await triggerProcessingPipeline(src.id, src.sourceType, src.sourceUrl, src.content);
    }
    setResyncingCategory(null);
  };

  const handleDeleteCategory = async (cat: 'all' | 'trained' | 'pending' | 'failed') => {
    let targets: KnowledgeSource[] = [];
    if (cat === 'all') targets = scopedKnowledgeSources;
    else if (cat === 'trained') targets = scopedKnowledgeSources.filter((s) => s.processingStatus === 'ready');
    else if (cat === 'pending')
      targets = scopedKnowledgeSources.filter(
        (s) =>
          !s.processingStatus ||
          s.processingStatus === 'queued' ||
          s.processingStatus === 'crawling' ||
          s.processingStatus === 'processing' ||
          s.processingStatus === 'pending_milestone_3'
      );
    else if (cat === 'failed') targets = scopedKnowledgeSources.filter((s) => s.processingStatus === 'failed');

    if (targets.length === 0) return;
    for (const src of targets) {
      await deleteKnowledgeSource(src);
    }
    pushToast({
      title: 'Files deleted',
      description: `Deleted ${targets.length} file${targets.length === 1 ? '' : 's'}.`,
      variant: 'success',
    });
  };

  return (
    <div className="px-4 py-6 sm:px-6 sm:py-8">
      <div className="space-y-6">
        {/* Navigation Tabs Bar */}
        <div className="flex flex-col gap-4 border-b border-gray-200 pb-4">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Files &amp; Data Sources</h1>
              <p className="mt-1 text-sm text-gray-500">
                Train your AI assistant with files, web URLs, and full product inventory catalog.
              </p>
            </div>

            {/* Sub-tab Navigation Switcher */}
            <div className="inline-flex rounded-xl bg-gray-100 p-1 text-sm font-semibold shadow-inner">
              <button
                type="button"
                onClick={() => setMainTab('sources')}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 transition ${
                  mainTab === 'sources'
                    ? 'bg-white text-gray-900 shadow-sm font-bold'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <svg className="h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span>Files &amp; Documents</span>
                <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs text-gray-700">
                  {scopedKnowledgeSources.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setMainTab('products')}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 transition ${
                  mainTab === 'products'
                    ? 'bg-white text-blue-700 shadow-sm font-bold ring-1 ring-blue-100'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <img
                  src="https://cdn-icons-png.flaticon.com/512/10951/10951869.png"
                  alt="Products"
                  width={256}
                  height={256}
                  className="h-5 w-5 object-contain shrink-0"
                />
                <span>Products &amp; Inventory</span>
                <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-700">
                  {products.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setMainTab('playground')}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 transition ${
                  mainTab === 'playground'
                    ? 'bg-white text-indigo-700 shadow-sm font-bold ring-1 ring-indigo-100'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <svg className="h-4 w-4 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                <span>Playground</span>
              </button>
            </div>
          </div>
        </div>

        {mainTab === 'products' ? (
          /* PRODUCTS SECTION */
          <ProductsInventoryView scopedAgentId={scopedAgentId} />
        ) : mainTab === 'playground' ? (
          <KnowledgePlayground scopedAgentId={scopedAgentId} />
        ) : (
          <>
            {/* Products Quick-Access Banner inside Files View */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-blue-200 bg-gradient-to-r from-blue-50/90 via-indigo-50/40 to-white p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white p-2 shadow-sm ring-1 ring-blue-100">
                  <img
                    src="https://cdn-icons-png.flaticon.com/512/10951/10951869.png"
                    alt="Products"
                    width={256}
                    height={256}
                    className="h-7 w-7 object-contain"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-gray-900">
                      Product Catalog &amp; Inventory Management
                    </p>
                    <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
                      {products.length} Products
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 mt-0.5">
                    Add products with prices, SKU, and photos. AI chatbots use this to quote prices and share product images in chat.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMainTab('products')}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-500 transition sm:shrink-0"
              >
                <span>Open Products Section</span>
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>

            {/* Files Top Actions (Search & Add Files) */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Knowledge Files &amp; Links</h2>
              </div>
              <div className="flex flex-row items-center space-x-4">
                <div className="group relative z-10 flex items-center">
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="inline-flex items-center justify-center text-gray-500 transition-all duration-150 -m-1.5 rounded-lg p-1.5 hover:bg-gray-100 hover:text-blue-600 focus:bg-gray-100 focus:text-blue-600"
                  >
                    <span className="sr-only">Export to CSV</span>
                    <svg aria-hidden="true" className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256"><path d="M224,152v56a16,16,0,0,1-16,16H48a16,16,0,0,1-16-16V152a8,8,0,0,1,16,0v56H208V152a8,8,0,0,1,16,0Zm-101.66,5.66a8,8,0,0,0,11.32,0l40-40a8,8,0,0,0-11.32-11.32L136,132.69V40a8,8,0,0,0-16,0v92.69L93.66,106.34a8,8,0,0,0-11.32,11.32Z"></path></svg>
                  </button>
                  <span className="absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -bottom-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">Export to CSV</span>
                </div>
                <div className="relative flex-1">
                  <form onSubmit={(e) => e.preventDefault()}>
                    <div className="relative">
                      <label htmlFor="search-input" className="sr-only">Search files</label>
                      <input
                        id="search-input"
                        type="text"
                        name="search"
                        aria-label="Search files"
                        placeholder="Search files..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="block w-full bg-white text-sm shadow-sm rounded-md border border-gray-300 px-3 py-2 pl-10 placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:w-64"
                      />
                      <div className="pointer-events-none absolute flex items-center inset-y-0 left-0 pl-3">
                        <svg className="h-4 w-4 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                      </div>
                    </div>
                  </form>
                </div>

                <button
                  type="button"
                  onClick={() => setShowUploadModal(true)}
                  className="inline-flex w-full items-center justify-center gap-2 bg-blue-600 text-sm font-semibold text-white shadow-sm transition-all duration-150 rounded-xl px-3 py-2.5 hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 max-sm:hidden sm:w-auto"
                >
                  <svg aria-hidden="true" className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256"><path d="M228,128a12,12,0,0,1-12,12H140v76a12,12,0,0,1-24,0V140H40a12,12,0,0,1,0-24h76V40a12,12,0,0,1,24,0v76h76A12,12,0,0,1,228,128Z"></path></svg>
                  <span className="max-md:hidden">Add Files</span>
                  <span className="md:hidden">Add</span>
                </button>
              </div>
            </div>

            {/* Mobile Add Files Link */}
            <a
              href="#add-files"
              onClick={(e) => {
                e.preventDefault();
                setShowUploadModal(true);
              }}
              className="inline-flex w-full items-center justify-center gap-2 bg-blue-600 text-sm font-semibold text-white shadow-sm transition-all duration-150 rounded-xl px-3 py-2 hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:hidden"
            >
              <svg aria-hidden="true" className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256"><path d="M228,128a12,12,0,0,1-12,12H140v76a12,12,0,0,1-24,0V140H40a12,12,0,0,1,0-24h76V40a12,12,0,0,1,24,0v76h76A12,12,0,0,1,228,128Z"></path></svg>
              Add Files
            </a>

            {/* Stat Cards Grid */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {/* Total Card */}
                <div
                  className={`relative transition-all duration-200 rounded-lg hover:bg-gray-50 hover:shadow-md ${
                    statusFilter === 'all'
                      ? 'bg-blue-50 shadow-md ring-2 ring-blue-500'
                      : 'bg-white shadow ring-1 ring-gray-200'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setStatusFilter('all')}
                    className="absolute z-[1] inset-0 w-full h-full text-left opacity-0 cursor-pointer focus:outline-none"
                  >
                    <span className="sr-only">Filter to total</span>
                  </button>
                  <div className="relative p-5">
                    <div className="flex items-center">
                      <div className="shrink-0">
                        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-500">
                          <svg className="h-5 w-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                          </svg>
                        </div>
                      </div>
                      <div className="w-0 flex-1 ml-5 pr-8">
                        <dl>
                          <dt className="text-sm font-medium text-gray-500">Total</dt>
                          <dd className="text-lg font-medium text-gray-900">{scopedKnowledgeSources.length}</dd>
                        </dl>
                      </div>
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-b-lg border-t border-gray-100 px-4 py-2">
                    <div className="flex items-center">
                      <div className="flex flex-1 justify-center">
                        <div className="group relative z-10 flex items-center">
                          <button
                            type="button"
                            onClick={() => setStatusFilter('all')}
                            className="flex h-8 w-8 items-center justify-center text-gray-400 transition-colors rounded hover:bg-gray-100 hover:text-gray-600"
                          >
                            <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256">
                              <path d="M230.6,49.53A15.81,15.81,0,0,0,216,40H40A16,16,0,0,0,28.19,66.76l.08.09L96,139.17V216a16,16,0,0,0,24.87,13.32l32-21.34A16,16,0,0,0,160,194.66V139.17l67.74-72.32.08-.09A15.8,15.8,0,0,0,230.6,49.53ZM40,56h0Zm106.18,74.58A8,8,0,0,0,144,136v58.66L112,216V136a8,8,0,0,0-2.16-5.47L40,56H216Z" />
                            </svg>
                          </button>
                          <span className="absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -top-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                            Filter all files
                          </span>
                        </div>
                      </div>
                      <div className="h-6 w-px bg-gray-300" />
                      <div className="flex flex-1 justify-center">
                        <div className="group relative z-10 flex items-center">
                          <button
                            type="button"
                            onClick={() => handleResyncCategory('all')}
                            disabled={scopedKnowledgeSources.length === 0 || resyncingCategory === 'all'}
                            className={`flex h-8 w-8 items-center justify-center text-blue-500 transition-colors rounded hover:bg-blue-100 hover:text-blue-600 ${
                              scopedKnowledgeSources.length === 0 ? 'cursor-not-allowed opacity-50' : ''
                            }`}
                          >
                            <svg className={`h-5 w-5 ${resyncingCategory === 'all' ? 'animate-spin' : ''}`} xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256">
                              <path d="M224,48V96a8,8,0,0,1-8,8H168a8,8,0,0,1,0-16h28.69L182.06,73.37a79.56,79.56,0,0,0-56.13-23.43h-.45A79.52,79.52,0,0,0,69.59,72.71A8,8,0,0,1,58.41,61.27a96,96,0,0,1,135,.79L208,76.69V48a8,8,0,0,1,16,0ZM186.41,183.29a80,80,0,0,1-112.47-.66L59.31,168H88a8,8,0,0,0,0-16H40a8,8,0,0,0-8,8v48a8,8,0,0,0,16,0V179.31l14.63,14.63A95.43,95.43,0,0,0,130,222.06h.53a95.36,95.36,0,0,0,67.07-27.33,8,8,0,0,0-11.18-11.44Z" />
                            </svg>
                          </button>
                          <span className="absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -top-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                            Resync all files
                          </span>
                        </div>
                      </div>
                      <div className="h-6 w-px bg-gray-300" />
                      <div className="flex flex-1 justify-center">
                        <div className="group relative z-10 flex items-center">
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory('all')}
                            disabled={scopedKnowledgeSources.length === 0}
                            className={`flex h-8 w-8 items-center justify-center text-red-500 transition-colors rounded hover:bg-red-100 hover:text-red-600 ${
                              scopedKnowledgeSources.length === 0 ? 'cursor-not-allowed opacity-50' : ''
                            }`}
                          >
                            <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256">
                              <path d="M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM96,40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96Zm96,168H64V64H192ZM112,104v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Z" />
                            </svg>
                          </button>
                          <span className="absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -top-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                            Delete all files
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Trained Card */}
                <div
                  className={`relative transition-all duration-200 rounded-lg hover:bg-gray-50 hover:shadow-md ${
                    statusFilter === 'trained'
                      ? 'bg-green-50 shadow-md ring-2 ring-green-500'
                      : 'bg-white shadow ring-1 ring-gray-200'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setStatusFilter('trained')}
                    className="absolute z-[1] inset-0 w-full h-full text-left opacity-0 cursor-pointer focus:outline-none"
                  >
                    <span className="sr-only">Filter to trained</span>
                  </button>
                  <div className="relative p-5">
                    <div className="flex items-center">
                      <div className="shrink-0">
                        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-green-500">
                          <svg className="h-5 w-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        </div>
                      </div>
                      <div className="w-0 flex-1 ml-5 pr-8">
                        <dl>
                          <dt className="text-sm font-medium text-gray-500">Trained</dt>
                          <dd className="text-lg font-medium text-gray-900">{trainedCount}</dd>
                        </dl>
                      </div>
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-b-lg border-t border-gray-100 px-4 py-2">
                    <div className="flex items-center">
                      <div className="flex flex-1 justify-center">
                        <div className="group relative z-10 flex items-center">
                          <button
                            type="button"
                            onClick={() => setStatusFilter('trained')}
                            className="flex h-8 w-8 items-center justify-center text-gray-400 transition-colors rounded hover:bg-gray-100 hover:text-gray-600"
                          >
                            <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256">
                              <path d="M230.6,49.53A15.81,15.81,0,0,0,216,40H40A16,16,0,0,0,28.19,66.76l.08.09L96,139.17V216a16,16,0,0,0,24.87,13.32l32-21.34A16,16,0,0,0,160,194.66V139.17l67.74-72.32.08-.09A15.8,15.8,0,0,0,230.6,49.53ZM40,56h0Zm106.18,74.58A8,8,0,0,0,144,136v58.66L112,216V136a8,8,0,0,0-2.16-5.47L40,56H216Z" />
                            </svg>
                          </button>
                          <span className="absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -top-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                            Filter trained files
                          </span>
                        </div>
                      </div>
                      <div className="h-6 w-px bg-gray-300" />
                      <div className="flex flex-1 justify-center">
                        <div className="group relative z-10 flex items-center">
                          <button
                            type="button"
                            onClick={() => handleResyncCategory('trained')}
                            disabled={trainedCount === 0 || resyncingCategory === 'trained'}
                            className={`flex h-8 w-8 items-center justify-center text-blue-500 transition-colors rounded hover:bg-blue-100 hover:text-blue-600 ${
                              trainedCount === 0 ? 'cursor-not-allowed opacity-50' : ''
                            }`}
                          >
                            <svg className={`h-5 w-5 ${resyncingCategory === 'trained' ? 'animate-spin' : ''}`} xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256">
                              <path d="M224,48V96a8,8,0,0,1-8,8H168a8,8,0,0,1,0-16h28.69L182.06,73.37a79.56,79.56,0,0,0-56.13-23.43h-.45A79.52,79.52,0,0,0,69.59,72.71A8,8,0,0,1,58.41,61.27a96,96,0,0,1,135,.79L208,76.69V48a8,8,0,0,1,16,0ZM186.41,183.29a80,80,0,0,1-112.47-.66L59.31,168H88a8,8,0,0,0,0-16H40a8,8,0,0,0-8,8v48a8,8,0,0,0,16,0V179.31l14.63,14.63A95.43,95.43,0,0,0,130,222.06h.53a95.36,95.36,0,0,0,67.07-27.33,8,8,0,0,0-11.18-11.44Z" />
                            </svg>
                          </button>
                          <span className="absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -top-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                            Resync trained files
                          </span>
                        </div>
                      </div>
                      <div className="h-6 w-px bg-gray-300" />
                      <div className="flex flex-1 justify-center">
                        <div className="group relative z-10 flex items-center">
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory('trained')}
                            disabled={trainedCount === 0}
                            className={`flex h-8 w-8 items-center justify-center text-red-500 transition-colors rounded hover:bg-red-100 hover:text-red-600 ${
                              trainedCount === 0 ? 'cursor-not-allowed opacity-50' : ''
                            }`}
                          >
                            <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256">
                              <path d="M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM96,40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96Zm96,168H64V64H192ZM112,104v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Z" />
                            </svg>
                          </button>
                          <span className="absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -top-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                            Delete trained files
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Pending Card */}
                <div
                  className={`relative transition-all duration-200 rounded-lg hover:bg-gray-50 hover:shadow-md ${
                    statusFilter === 'pending'
                      ? 'bg-yellow-50 shadow-md ring-2 ring-yellow-500'
                      : 'bg-white shadow ring-1 ring-gray-200'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setStatusFilter('pending')}
                    className="absolute z-[1] inset-0 w-full h-full text-left opacity-0 cursor-pointer focus:outline-none"
                  >
                    <span className="sr-only">Filter to pending</span>
                  </button>
                  <div className="relative p-5">
                    <div className="flex items-center">
                      <div className="shrink-0">
                        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-yellow-500">
                          <svg className="h-5 w-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                          </svg>
                        </div>
                      </div>
                      <div className="w-0 flex-1 ml-5 pr-8">
                        <dl>
                          <dt className="text-sm font-medium text-gray-500">Pending</dt>
                          <dd className="text-lg font-medium text-gray-900">{pendingCount}</dd>
                        </dl>
                      </div>
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-b-lg border-t border-gray-100 px-4 py-2">
                    <div className="flex items-center">
                      <div className="flex flex-1 justify-center">
                        <div className="group relative z-10 flex items-center">
                          <button
                            type="button"
                            onClick={() => setStatusFilter('pending')}
                            className="flex h-8 w-8 items-center justify-center text-gray-400 transition-colors rounded hover:bg-gray-100 hover:text-gray-600"
                          >
                            <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256">
                              <path d="M230.6,49.53A15.81,15.81,0,0,0,216,40H40A16,16,0,0,0,28.19,66.76l.08.09L96,139.17V216a16,16,0,0,0,24.87,13.32l32-21.34A16,16,0,0,0,160,194.66V139.17l67.74-72.32.08-.09A15.8,15.8,0,0,0,230.6,49.53ZM40,56h0Zm106.18,74.58A8,8,0,0,0,144,136v58.66L112,216V136a8,8,0,0,0-2.16-5.47L40,56H216Z" />
                            </svg>
                          </button>
                          <span className="absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -top-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                            Filter pending files
                          </span>
                        </div>
                      </div>
                      <div className="h-6 w-px bg-gray-300" />
                      <div className="flex flex-1 justify-center">
                        <div className="group relative z-10 flex items-center">
                          <button
                            type="button"
                            onClick={() => handleResyncCategory('pending')}
                            disabled={pendingCount === 0 || resyncingCategory === 'pending'}
                            className={`flex h-8 w-8 items-center justify-center text-blue-500 transition-colors rounded hover:bg-blue-100 hover:text-blue-600 ${
                              pendingCount === 0 ? 'cursor-not-allowed opacity-50' : ''
                            }`}
                          >
                            <svg className={`h-5 w-5 ${resyncingCategory === 'pending' ? 'animate-spin' : ''}`} xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256">
                              <path d="M224,48V96a8,8,0,0,1-8,8H168a8,8,0,0,1,0-16h28.69L182.06,73.37a79.56,79.56,0,0,0-56.13-23.43h-.45A79.52,79.52,0,0,0,69.59,72.71A8,8,0,0,1,58.41,61.27a96,96,0,0,1,135,.79L208,76.69V48a8,8,0,0,1,16,0ZM186.41,183.29a80,80,0,0,1-112.47-.66L59.31,168H88a8,8,0,0,0,0-16H40a8,8,0,0,0-8,8v48a8,8,0,0,0,16,0V179.31l14.63,14.63A95.43,95.43,0,0,0,130,222.06h.53a95.36,95.36,0,0,0,67.07-27.33,8,8,0,0,0-11.18-11.44Z" />
                            </svg>
                          </button>
                          <span className="absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -top-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                            Resync pending files
                          </span>
                        </div>
                      </div>
                      <div className="h-6 w-px bg-gray-300" />
                      <div className="flex flex-1 justify-center">
                        <div className="group relative z-10 flex items-center">
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory('pending')}
                            disabled={pendingCount === 0}
                            className={`flex h-8 w-8 items-center justify-center text-red-500 transition-colors rounded hover:bg-red-100 hover:text-red-600 ${
                              pendingCount === 0 ? 'cursor-not-allowed opacity-50' : ''
                            }`}
                          >
                            <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256">
                              <path d="M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM96,40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96Zm96,168H64V64H192ZM112,104v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Z" />
                            </svg>
                          </button>
                          <span className="absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -top-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                            Delete pending files
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Failed Card */}
                <div
                  className={`relative transition-all duration-200 rounded-lg hover:bg-gray-50 hover:shadow-md ${
                    statusFilter === 'failed'
                      ? 'bg-red-50 shadow-md ring-2 ring-red-500'
                      : 'bg-white shadow ring-1 ring-gray-200'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setStatusFilter('failed')}
                    className="absolute z-[1] inset-0 w-full h-full text-left opacity-0 cursor-pointer focus:outline-none"
                  >
                    <span className="sr-only">Filter to failed</span>
                  </button>
                  <div className="relative p-5">
                    <div className="flex items-center">
                      <div className="shrink-0">
                        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-red-500">
                          <svg className="h-5 w-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                          </svg>
                        </div>
                      </div>
                      <div className="w-0 flex-1 ml-5 pr-8">
                        <dl>
                          <dt className="text-sm font-medium text-gray-500">Not trained</dt>
                          <dd className="text-lg font-medium text-gray-900 tabular-nums">{failedCount}</dd>
                        </dl>
                      </div>
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-b-lg border-t border-gray-100 px-4 py-2">
                    <div className="flex items-center">
                      <div className="flex flex-1 justify-center">
                        <div className="group relative z-10 flex items-center">
                          <button
                            type="button"
                            onClick={() => setStatusFilter('failed')}
                            className="flex h-8 w-8 items-center justify-center text-gray-400 transition-colors rounded hover:bg-gray-100 hover:text-gray-600"
                          >
                            <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256">
                              <path d="M230.6,49.53A15.81,15.81,0,0,0,216,40H40A16,16,0,0,0,28.19,66.76l.08.09L96,139.17V216a16,16,0,0,0,24.87,13.32l32-21.34A16,16,0,0,0,160,194.66V139.17l67.74-72.32.08-.09A15.8,15.8,0,0,0,230.6,49.53ZM40,56h0Zm106.18,74.58A8,8,0,0,0,144,136v58.66L112,216V136a8,8,0,0,0-2.16-5.47L40,56H216Z" />
                            </svg>
                          </button>
                          <span className="absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -top-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                            Filter failed files
                          </span>
                        </div>
                      </div>
                      <div className="h-6 w-px bg-gray-300" />
                      <div className="flex flex-1 justify-center">
                        <div className="group relative z-10 flex items-center">
                          <button
                            type="button"
                            onClick={() => handleResyncCategory('failed')}
                            disabled={failedCount === 0 || resyncingCategory === 'failed'}
                            className={`flex h-8 w-8 items-center justify-center text-blue-500 transition-colors rounded hover:bg-blue-100 hover:text-blue-600 ${
                              failedCount === 0 ? 'cursor-not-allowed opacity-50' : ''
                            }`}
                          >
                            <svg className={`h-5 w-5 ${resyncingCategory === 'failed' ? 'animate-spin' : ''}`} xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256">
                              <path d="M224,48V96a8,8,0,0,1-8,8H168a8,8,0,0,1,0-16h28.69L182.06,73.37a79.56,79.56,0,0,0-56.13-23.43h-.45A79.52,79.52,0,0,0,69.59,72.71A8,8,0,0,1,58.41,61.27a96,96,0,0,1,135,.79L208,76.69V48a8,8,0,0,1,16,0ZM186.41,183.29a80,80,0,0,1-112.47-.66L59.31,168H88a8,8,0,0,0,0-16H40a8,8,0,0,0-8,8v48a8,8,0,0,0,16,0V179.31l14.63,14.63A95.43,95.43,0,0,0,130,222.06h.53a95.36,95.36,0,0,0,67.07-27.33,8,8,0,0,0-11.18-11.44Z" />
                            </svg>
                          </button>
                          <span className="absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -top-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                            Resync failed files
                          </span>
                        </div>
                      </div>
                      <div className="h-6 w-px bg-gray-300" />
                      <div className="flex flex-1 justify-center">
                        <div className="group relative z-10 flex items-center">
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory('failed')}
                            disabled={failedCount === 0}
                            className={`flex h-8 w-8 items-center justify-center text-red-500 transition-colors rounded hover:bg-red-100 hover:text-red-600 ${
                              failedCount === 0 ? 'cursor-not-allowed opacity-50' : ''
                            }`}
                          >
                            <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256">
                              <path d="M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM96,40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96Zm96,168H64V64H192ZM112,104v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Z" />
                            </svg>
                          </button>
                          <span className="absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -top-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                            Delete failed files
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>



              {/* Table Section */}
              <div className="flow-root">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <p className="text-sm text-gray-700 tabular-nums">
                    Showing <span className="font-medium">{filteredSources.length}</span> of <span className="font-medium">{scopedKnowledgeSources.length}</span> {scopedKnowledgeSources.length === 1 ? 'file' : 'files'}
                  </p>
                  {visibleSelectedIds.length > 0 && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-gray-600 tabular-nums">
                        {visibleSelectedIds.length} selected
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          const targets = filteredSources.filter((s) =>
                            visibleSelectedIds.includes(s.id)
                          );
                          for (const src of targets) {
                            await triggerProcessingPipeline(
                              src.id,
                              src.sourceType,
                              src.sourceUrl,
                              src.content
                            );
                          }
                        }}
                        className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                      >
                        Resync Selected
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const targets = filteredSources.filter((s) =>
                            visibleSelectedIds.includes(s.id)
                          );
                          for (const src of targets) {
                            await deleteKnowledgeSource(src);
                          }
                          setSelectedIds([]);
                          pushToast({
                            title: `Deleted ${targets.length} selected ${targets.length === 1 ? 'file' : 'files'}`,
                            variant: 'success',
                          });
                        }}
                        className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                      >
                        Delete Selected
                      </button>
                    </div>
                  )}
                </div>

                <div className="overflow-x-auto -mx-4 -my-2 sm:-mx-6 lg:-mx-8">
                  <div className="inline-block min-w-full align-middle py-2 sm:px-6 lg:px-8">
                    <table className="min-w-full divide-gray-200 divide-y">
                        <thead>
                          <tr>
                            <th scope="col" className="relative w-12 px-4 sm:w-8">
                              <input
                                type="checkbox"
                                checked={allFilteredSelected}
                                onChange={toggleSelectAll}
                                className="absolute h-4 w-4 text-blue-600 left-4 top-1/2 -mt-2 rounded border-gray-300 focus:ring-blue-500 disabled:opacity-50 sm:left-0"
                                aria-label="Select all"
                              />
                            </th>
                            <th scope="col" className="text-xs font-medium uppercase tracking-wide text-gray-500 py-3 pl-4 pr-3 text-left sm:pl-0">File</th>
                            <th scope="col" className="text-xs font-medium uppercase tracking-wide text-gray-500 p-3 text-left">Source</th>
                            <th scope="col" className="whitespace-nowrap text-xs font-medium uppercase tracking-wide text-gray-500 p-3 text-left">Status</th>
                            <th scope="col" className="whitespace-nowrap text-xs font-medium uppercase tracking-wide text-gray-500 p-3 text-left">Added On</th>
                            <th scope="col" className="whitespace-nowrap text-xs font-medium uppercase tracking-wide text-gray-500 p-3 text-left">Last Synced At</th>
                            <th scope="col" className="relative w-40 py-3 pl-3 pr-4 sm:pr-0"><span className="sr-only">Actions</span></th>
                          </tr>
                        </thead>
                        <tbody className="divide-gray-200 bg-white divide-y">
                          {filteredSources.map((src) => {
                            const isProcessing = processingId === src.id;
                            const isChecked = visibleSelectedIds.includes(src.id);
                            const pageCount = calculatePages(src);
                            return (
                              <tr key={src.id} className="transition-colors hover:bg-gray-50">
                                <td className="relative w-12 px-4 sm:w-8">
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => toggleRowSelection(src.id)}
                                    className="absolute h-4 w-4 text-blue-600 left-4 top-1/2 -mt-2 rounded border-gray-300 focus:ring-blue-500 disabled:opacity-50 sm:left-0"
                                    aria-label={`Select ${src.sourceName}`}
                                  />
                                </td>
                                <td className="text-sm font-medium text-gray-900 py-4 pl-4 pr-3 sm:pl-0">
                                  <div className="flex items-center gap-3 min-w-[16rem] max-w-[28rem]">
                                    <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center bg-blue-100 text-blue-600 rounded-full">
                                      <svg
                                        aria-hidden="true"
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="currentColor"
                                        viewBox="0 0 16 16"
                                        className="size-5 shrink-0"
                                      >
                                        <path
                                          fillRule="evenodd"
                                          d="M14 4.5V14a2 2 0 0 1-2 2h-2v-1h2a1 1 0 0 0 1-1V4.5h-2A1.5 1.5 0 0 1 9.5 3V1H4a1 1 0 0 0-1 1v9H2V2a2 2 0 0 1 2-2h5.5zM1.928 15.849v-3.337h1.136v-.662H0v.662h1.134v3.337zm4.689-3.999h-.894L4.9 13.289h-.035l-.832-1.439h-.932l1.228 1.983-1.24 2.016h.862l.853-1.415h.035l.85 1.415h.907l-1.253-1.992zm1.93.662v3.337h-.794v-3.337H6.619v-.662h3.064v.662H8.546Z"
                                        />
                                      </svg>
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <button
                                        type="button"
                                        onClick={() => setViewContentSource(src)}
                                        className="block break-all text-sm font-medium text-gray-900 text-left hover:underline"
                                      >
                                        <span title={src.sourceName}>{src.sourceName}</span>
                                      </button>
                                      <p className="text-sm font-normal text-gray-600 tabular-nums">
                                        {formatKbSize(src)} •{' '}
                                        <span
                                          className="inline-flex items-center gap-1"
                                          title="A page represents 2,500 cleaned characters of content from your sources"
                                        >
                                          {pageCount} {pageCount === 1 ? 'page' : 'pages'}
                                          <svg
                                            aria-hidden="true"
                                            className="h-3.5 w-3.5 text-gray-400"
                                            xmlns="http://www.w3.org/2000/svg"
                                            fill="currentColor"
                                            viewBox="0 0 256 256"
                                          >
                                            <path d="M108,84a16,16,0,1,1,16,16A16,16,0,0,1,108,84Zm128,44A108,108,0,1,1,128,20,108.12,108.12,0,0,1,236,128Zm-24,0a84,84,0,1,0-84,84A84.09,84.09,0,0,0,212,128Zm-72,36.68V132a20,20,0,0,0-20-20,12,12,0,0,0-4,23.32V168a20,20,0,0,0,20,20,12,12,0,0,0,4-23.32Z" />
                                          </svg>
                                        </span>
                                      </p>
                                    </div>
                                  </div>
                                </td>
                                <td className="whitespace-nowrap text-sm text-gray-900 px-3 py-4">
                                  {sourceOriginLabel(src)}
                                </td>
                                <td className="whitespace-nowrap text-sm text-gray-900 px-3 py-4">
                                  {isProcessing || src.processingStatus === 'crawling' || src.processingStatus === 'queued' || src.processingStatus === 'processing' ? (
                                    <span className="inline-flex items-center bg-orange-50 text-xs font-medium text-orange-600 ring-1 ring-inset ring-orange-600/20 rounded-full px-2 py-1">
                                      <svg
                                        className="animate-spin -ml-0.5 mr-1.5 h-3 w-3 text-orange-600"
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                      >
                                        <circle
                                          className="opacity-25"
                                          cx="12"
                                          cy="12"
                                          r="10"
                                          stroke="currentColor"
                                          strokeWidth="4"
                                        />
                                        <path
                                          className="opacity-75"
                                          fill="currentColor"
                                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                        />
                                      </svg>
                                      <span>Processing</span>
                                    </span>
                                  ) : src.processingStatus === 'ready' ? (
                                    <span className="inline-flex items-center bg-green-50 text-xs font-medium text-green-600 ring-1 ring-inset ring-green-600/20 rounded-full px-2 py-1">
                                      <svg
                                        aria-hidden="true"
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="currentColor"
                                        viewBox="0 0 24 24"
                                        className="size-3 shrink-0 mr-1"
                                      >
                                        <path
                                          fillRule="evenodd"
                                          clipRule="evenodd"
                                          d="M1.25 12C1.25 17.937 6.063 22.75 12 22.75C17.937 22.75 22.75 17.937 22.75 12C22.75 6.063 17.937 1.25 12 1.25C6.063 1.25 1.25 6.063 1.25 12ZM16.676 8.26299C17.083 8.63599 17.11 9.26898 16.737 9.67598L11.237 15.676C11.053 15.877 10.794 15.994 10.522 16C10.249 16.006 9.98599 15.9 9.79299 15.707L7.29299 13.207C6.90199 12.817 6.90199 12.183 7.29299 11.793C7.68299 11.402 8.31701 11.402 8.70701 11.793L10.469 13.554L15.263 8.32402C15.636 7.91702 16.269 7.88999 16.676 8.26299Z"
                                        />
                                      </svg>
                                      <span>Success</span>
                                    </span>
                                  ) : src.processingStatus === 'failed' ? (
                                    <span className="inline-flex items-center bg-red-50 text-xs font-medium text-red-600 ring-1 ring-inset ring-red-600/20 rounded-full px-2 py-1">
                                      Failed
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center bg-orange-50 text-xs font-medium text-orange-600 ring-1 ring-inset ring-orange-600/20 rounded-full px-2 py-1">
                                      <span>Pending</span>
                                    </span>
                                  )}
                                </td>
                                <td className="whitespace-nowrap text-sm text-gray-900 px-3 py-4 tabular-nums">
                                  {src.addedAt}
                                </td>
                                <td className="whitespace-nowrap text-sm text-gray-900 px-3 py-4 tabular-nums">
                                  {src.updatedAt || src.addedAt}
                                </td>
                                <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right sm:pr-0">
                                  <div className="flex items-center justify-end gap-6">
                                    <div className="group relative z-10 flex items-center">
                                      <button
                                        type="button"
                                        onClick={() => setViewContentSource(src)}
                                        className="inline-flex items-center justify-center text-gray-600 transition-all duration-150 -m-1.5 rounded-lg p-1.5 hover:bg-gray-100 hover:text-gray-500 focus:bg-gray-100 focus:text-gray-500"
                                      >
                                        <span className="sr-only">See Content</span>
                                        <svg aria-hidden="true" className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256">
                                          <path d="M247.31,124.76c-.35-.79-8.82-19.58-27.65-38.41C194.57,61.26,162.88,48,128,48S61.43,61.26,36.34,86.35C17.51,105.18,9,124,8.69,124.76a8,8,0,0,0,0,6.5c.35.79,8.82,19.57,27.65,38.4C61.43,194.74,93.12,208,128,208s66.57-13.26,91.66-38.34c18.83-18.83,27.3-37.61,27.65-38.4A8,8,0,0,0,247.31,124.76ZM128,192c-30.78,0-57.67-11.19-79.93-33.25A133.47,133.47,0,0,1,25,128,133.33,133.33,0,0,1,48.07,97.25C70.33,75.19,97.22,64,128,64s57.67,11.19,79.93,33.25A133.46,133.46,0,0,1,231.05,128C223.84,141.46,192.43,192,128,192Zm0-112a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,80Zm0,80a32,32,0,1,1,32-32A32,32,0,0,1,128,160Z" />
                                        </svg>
                                      </button>
                                      <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -bottom-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                                        See Content
                                      </span>
                                    </div>
                                    <div className="group relative z-10 flex items-center">
                                      <button
                                        type="button"
                                        onClick={() => openEditModal(src)}
                                        className="inline-flex items-center justify-center text-indigo-600 transition-all duration-150 -m-1.5 rounded-lg p-1.5 hover:bg-indigo-100 hover:text-indigo-500 focus:bg-indigo-100 focus:text-indigo-500"
                                      >
                                        <span className="sr-only">Update Content</span>
                                        <svg aria-hidden="true" className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256">
                                          <path d="M227.31,73.37,182.63,28.69a16,16,0,0,0-22.63,0L36.69,152A15.86,15.86,0,0,0,32,163.31V208a16,16,0,0,0,16,16H92.69A15.86,15.86,0,0,0,104,219.31L227.31,96a16,16,0,0,0,0-22.63ZM92.69,208H48V163.31l88-88L180.69,120ZM192,108.69,147.31,64l24-24L216,84.69Z" />
                                        </svg>
                                      </button>
                                      <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -bottom-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                                        Update Content
                                      </span>
                                    </div>
                                    <div className="group relative z-10 flex items-center">
                                      <button
                                        type="button"
                                        onClick={() => triggerProcessingPipeline(src.id, src.sourceType, src.sourceUrl, src.content)}
                                        disabled={isProcessing}
                                        className="inline-flex items-center justify-center text-blue-600 transition-all duration-150 -m-1.5 rounded-lg p-1.5 hover:bg-blue-100 hover:text-blue-500 focus:bg-blue-100 focus:text-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                                      >
                                        <span className="sr-only">Resync</span>
                                        <svg aria-hidden="true" className={`h-5 w-5 ${isProcessing ? 'animate-spin' : ''}`} xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256">
                                          <path d="M224,48V96a8,8,0,0,1-8,8H168a8,8,0,0,1,0-16h28.69L182.06,73.37a79.56,79.56,0,0,0-56.13-23.43h-.45A79.52,79.52,0,0,0,69.59,72.71,8,8,0,0,1,58.41,61.27a96,96,0,0,1,135,.79L208,76.69V48a8,8,0,0,1,16,0ZM186.41,183.29a80,80,0,0,1-112.47-.66L59.31,168H88a8,8,0,0,0,0-16H40a8,8,0,0,0-8,8v48a8,8,0,0,0,16,0V179.31l14.63,14.63A95.43,95.43,0,0,0,130,222.06h.53a95.36,95.36,0,0,0,67.07-27.33,8,8,0,0,0-11.18-11.44Z" />
                                        </svg>
                                      </button>
                                      <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -bottom-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                                        Resync
                                      </span>
                                    </div>
                                    <div className="group relative z-10 flex items-center">
                                      <button
                                        type="button"
                                        onClick={() => setSourceToDelete(src)}
                                        aria-label={`Delete ${src.sourceName}`}
                                        className="inline-flex items-center justify-center text-red-600 transition-all duration-150 -m-1.5 rounded-lg p-1.5 hover:bg-red-100 hover:text-red-500 focus:bg-red-100 focus:text-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                                      >
                                        <span className="sr-only">Delete</span>
                                        <svg aria-hidden="true" className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 256 256">
                                          <path d="M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM96,40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96Zm96,168H64V64H192ZM112,104v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Z" />
                                        </svg>
                                      </button>
                                      <span className="pointer-events-none absolute -translate-x-1/2 scale-0 whitespace-nowrap bg-gray-900 text-xs font-semibold text-white transition-all duration-200 -bottom-10 left-1/2 rounded-md px-3 py-2 group-hover:scale-100">
                                        Delete
                                      </span>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
              </div>
            </>
          )}
        </div>

        <AddFilesModal
          open={showUploadModal}
          onClose={closeUploadModal}
          existingFilesCount={scopedKnowledgeSources.length}
          existingPagesUsed={totalPagesUsed}
          selectedAgentId={selectedAgentId}
          fallbackAgentId={agents[0]?.id || ''}
          activeWorkspaceId={activeWorkspace?.id}
          uploadKnowledgeFile={uploadKnowledgeFile}
          updateKnowledgeSource={updateKnowledgeSource}
          pushToast={pushToast}
        />

        {/* See Content Modal */}
        {viewContentSource && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-gray-950/40 p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="relative overflow-hidden bg-white shadow-xl transition-all rounded-2xl text-left sm:w-full sm:max-w-2xl sm:my-8">
              <div className="flex items-start justify-between border-b border-gray-200 px-6 py-5">
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-semibold text-gray-950 sm:text-lg">
                    Content Preview
                  </h3>
                  <p className="mt-1 break-all text-xs text-gray-500 font-mono">
                    {viewContentSource.sourceName}
                  </p>
                  <div className="mt-2 flex items-center gap-2 text-xs text-gray-600 tabular-nums">
                    <span>{sourceOriginLabel(viewContentSource)}</span>
                    <span>·</span>
                    <span>{formatKbSize(viewContentSource)}</span>
                    <span>·</span>
                    <span>{calculatePages(viewContentSource)} pages</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setViewContentSource(null)}
                  className="text-gray-500 hover:text-gray-800 p-1.5 rounded-lg hover:bg-gray-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="max-h-[60vh] overflow-y-auto p-6 bg-gray-50">
                <div className="rounded-xl border border-gray-200 bg-white p-4 font-mono text-xs leading-relaxed text-gray-800 whitespace-pre-wrap">
                  {viewContentSource.content || 'No extracted content available for this file.'}
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-gray-200 bg-white px-6 py-4">
                <button
                  type="button"
                  onClick={() => {
                    if (viewContentSource.content) {
                      navigator.clipboard?.writeText(viewContentSource.content);
                      pushToast({
                        title: 'Copied to clipboard',
                        description: 'File content copied successfully.',
                        variant: 'success',
                      });
                    }
                  }}
                  className="rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Copy Content
                </button>
                <button
                  type="button"
                  onClick={() => setViewContentSource(null)}
                  className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-gray-800"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Update Content Modal */}
        {editContentSource && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-gray-950/40 p-4"
            role="dialog"
            aria-modal="true"
          >
            <form
              onSubmit={handleSaveEditedContent}
              className="relative overflow-hidden bg-white shadow-xl transition-all rounded-2xl text-left sm:w-full sm:max-w-2xl sm:my-8"
            >
              <div className="flex items-start justify-between border-b border-gray-200 px-6 py-5">
                <div>
                  <h3 className="text-base font-semibold text-gray-950 sm:text-lg">
                    Update File Content
                  </h3>
                  <p className="mt-1 text-xs text-gray-500">
                    Edit the file title or extracted training text used by your chatbot.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditContentSource(null)}
                  className="text-gray-500 hover:text-gray-800 p-1.5 rounded-lg hover:bg-gray-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-4 p-6">
                <div>
                  <label htmlFor="edit-file-name" className="block text-sm font-medium text-gray-900">
                    File Name
                  </label>
                  <input
                    id="edit-file-name"
                    type="text"
                    value={editNameDraft}
                    onChange={(e) => setEditNameDraft(e.target.value)}
                    maxLength={200}
                    className="mt-1.5 block w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="edit-file-body" className="block text-sm font-medium text-gray-900">
                    Extracted Content
                  </label>
                  <textarea
                    id="edit-file-body"
                    rows={12}
                    value={editBodyDraft}
                    onChange={(e) => setEditBodyDraft(e.target.value)}
                    maxLength={19500}
                    className="mt-1.5 block w-full rounded-xl border border-gray-300 px-3 py-2 font-mono text-xs leading-relaxed text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-3 border-t border-gray-200 bg-gray-50 px-6 py-4">
                <button
                  type="button"
                  onClick={() => setEditContentSource(null)}
                  className="rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-500 disabled:opacity-50"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        )}

        <ConfirmDialog
          open={Boolean(sourceToDelete)}
          title="Remove file / knowledge source?"
          description={
            sourceToDelete
              ? `Remove "${sourceToDelete.sourceName}" and its vector embeddings from your workspace?`
              : ''
          }
          confirmLabel={deleting ? 'Removing...' : 'Remove'}
          destructive
          onConfirm={handleConfirmDelete}
          onCancel={() => setSourceToDelete(null)}
        />
      </div>
  );
}
