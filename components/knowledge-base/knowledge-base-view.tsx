'use client';

import React, { useState } from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { KnowledgeSource, KnowledgeSourceType } from '@/lib/types';
import { AddFilesModal } from './add-files-modal';
import { KnowledgePlayground } from './knowledge-playground';

type MainTab = 'sources' | 'playground';
type StatusFilter = 'all' | 'trained' | 'pending' | 'failed';

function sourceDetailText(src: KnowledgeSource): string {
  if (src.sourceType === 'website') {
    return src.sourceUrl || src.sourceName;
  }
  if (src.sourceType === 'document') {
    const bytes = src.fileSizeBytes || 0;
    const sizeLabel =
      bytes > 1024 * 1024
        ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(bytes / 1024))} KB`;
    const ext = src.sourceName.split('.').pop()?.toUpperCase() || 'FILE';
    return `${ext} · ${sizeLabel}`;
  }
  const charLen = src.content?.length || 0;
  return `Custom text (${charLen.toLocaleString()} chars)`;
}

function sourceTypeLabel(type: KnowledgeSourceType): string {
  if (type === 'website') return 'Website';
  if (type === 'document') return 'Document';
  return 'Text';
}

export function KnowledgeBaseView({
  scopedAgentId,
  initialSourceType,
  embedded = false,
}: {
  scopedAgentId?: string;
  initialSourceType?: KnowledgeSourceType;
  embedded?: boolean;
} = {}) {
  const {
    activeWorkspace,
    agents,
    knowledgeSources,
    updateKnowledgeSource,
    uploadKnowledgeFile,
    deleteKnowledgeSource,
    pushToast,
  } = useApp();

  const [mainTab] = useState<MainTab>('sources');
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

  // Processing action state
  const [processingId, setProcessingId] = useState<string | null>(null);

  const [sourceToDelete, setSourceToDelete] = useState<KnowledgeSource | null>(null);
  const [deleting, setDeleting] = useState(false);

  const effectiveAgentFilter = scopedAgentId || null;
  const scopedKnowledgeSources = effectiveAgentFilter
    ? knowledgeSources.filter(
        (src) => src.agentId === effectiveAgentFilter || src.agentId === 'all' || !src.agentId
      )
    : knowledgeSources;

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
    const matchesType = typeFilter === 'all' || src.sourceType === typeFilter;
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
    const detail = sourceDetailText(src).toLowerCase();
    const matchesQuery =
      !q || src.sourceName.toLowerCase().includes(q) || detail.includes(q);
    return matchesType && matchesStatus && matchesQuery;
  });

  const getAgentName = (id: string) => {
    if (id === 'all') return 'All Workspace Agents';
    return agents.find((a) => a.id === id)?.name || 'Unassigned Agent';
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
        {/* Top Header & Actions */}
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-3">
              <h1 className="text-3xl font-bold text-gray-900">Files &amp; Data Sources</h1>
            </div>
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

          {mainTab === 'playground' ? (
            <KnowledgePlayground scopedAgentId={scopedAgentId} />
          ) : (
            <>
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
                          <dt className="text-sm font-medium text-gray-500">Failed</dt>
                          <dd className="text-lg font-medium text-gray-900">{failedCount}</dd>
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
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm text-gray-700">
                    Showing <span className="font-medium">{filteredSources.length}</span> of <span className="font-medium">{scopedKnowledgeSources.length}</span> files
                  </p>
                </div>

                <div className="overflow-x-auto -mx-4 -my-2 sm:-mx-6 lg:-mx-8">
                  <div className="inline-block min-w-full align-middle py-2 sm:px-6 lg:px-8">
                    <table className="min-w-full divide-gray-200 divide-y">
                      <thead>
                        <tr>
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
                            return (
                              <tr key={src.id} className="transition-colors hover:bg-gray-50">
                                <td className="py-3.5 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-0">
                                  <div className="truncate max-w-xs" title={src.sourceName}>{src.sourceName}</div>
                                  <div className="text-xs text-gray-500 font-normal">{sourceDetailText(src)}</div>
                                </td>
                                <td className="p-3 text-sm text-gray-500">
                                  {sourceTypeLabel(src.sourceType)} · {getAgentName(src.agentId)}
                                </td>
                                <td className="whitespace-nowrap p-3 text-sm">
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
                                  )}
                                </td>
                                <td className="whitespace-nowrap p-3 text-sm text-gray-500">{src.addedAt}</td>
                                <td className="whitespace-nowrap p-3 text-sm text-gray-500">{src.addedAt}</td>
                                <td className="relative whitespace-nowrap py-3 pl-3 pr-4 text-right text-sm font-medium sm:pr-0">
                                  <div className="flex items-center justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => triggerProcessingPipeline(src.id, src.sourceType, src.sourceUrl, src.content)}
                                      disabled={isProcessing}
                                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                                    >
                                      <RefreshCw className={`h-3.5 w-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
                                      Reprocess
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setSourceToDelete(src)}
                                      aria-label={`Remove ${src.sourceName}`}
                                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                      Remove
                                    </button>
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
          existingFilesCount={scopedKnowledgeSources.filter((s) => s.sourceType === 'document').length}
          selectedAgentId={selectedAgentId}
          fallbackAgentId={agents[0]?.id || ''}
          activeWorkspaceId={activeWorkspace?.id}
          uploadKnowledgeFile={uploadKnowledgeFile}
          updateKnowledgeSource={updateKnowledgeSource}
          pushToast={pushToast}
        />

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
