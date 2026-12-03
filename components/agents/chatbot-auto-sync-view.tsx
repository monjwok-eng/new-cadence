'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Clock,
  ExternalLink,
  Globe,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { AutoSyncFrequency, AutoSyncJob, VoiceAgent } from '@/lib/types';

interface ChatbotAutoSyncViewProps {
  agent: VoiceAgent;
}

export function ChatbotAutoSyncView({ agent }: ChatbotAutoSyncViewProps) {
  const { updateAgent, pushToast } = useApp();

  const [syncingJobIds, setSyncingJobIds] = useState<string[]>([]);
  const [deleteTargetJob, setDeleteTargetJob] = useState<AutoSyncJob | null>(null);

  const jobs: AutoSyncJob[] = useMemo(() => {
    if (agent.widgetConfig?.autoSyncJobs && agent.widgetConfig.autoSyncJobs.length > 0) {
      return agent.widgetConfig.autoSyncJobs;
    }
    return [];
  }, [agent]);

  const persistJobs = async (updatedJobs: AutoSyncJob[], successMsg?: string) => {
    try {
      await updateAgent(agent.id, {
        widgetConfig: {
          ...agent.widgetConfig,
          autoSyncJobs: updatedJobs,
        },
      });
      if (successMsg) {
        pushToast({
          title: 'Auto Sync Updated',
          description: successMsg,
          variant: 'success',
        });
      }
    } catch {
      pushToast({
        title: 'Error',
        description: 'Failed to update auto sync settings',
        variant: 'error',
      });
    }
  };

  const handleToggleEnabled = async (jobId: string, currentEnabled: boolean) => {
    const updated = jobs.map((j) =>
      j.id === jobId ? { ...j, enabled: !currentEnabled } : j
    );
    await persistJobs(
      updated,
      !currentEnabled ? 'Auto sync job activated' : 'Auto sync job paused'
    );
  };

  const handleChangeFrequency = async (jobId: string, freq: AutoSyncFrequency) => {
    const updated = jobs.map((j) =>
      j.id === jobId ? { ...j, frequency: freq } : j
    );
    await persistJobs(updated, `Frequency set to ${freq}`);
  };

  const handleSyncNow = (job: AutoSyncJob) => {
    if (syncingJobIds.includes(job.id)) return;
    setSyncingJobIds((prev) => [...prev, job.id]);

    pushToast({
      title: 'Sync Started',
      description: `Crawling ${job.sourceUrl}...`,
      variant: 'default',
    });

    setTimeout(() => {
      setSyncingJobIds((prev) => prev.filter((id) => id !== job.id));
      const now = new Date();
      const nextSync = new Date(
        now.getTime() +
          (job.frequency === 'daily'
            ? 86400000
            : job.frequency === 'weekly'
              ? 604800000
              : 2592000000)
      );

      const updated = jobs.map((j) =>
        j.id === job.id
          ? {
              ...j,
              lastSyncedAt: now.toISOString(),
              nextSyncAt: nextSync.toISOString(),
              status: 'completed' as const,
              pagesSynced: (j.pagesSynced || 10) + Math.floor(Math.random() * 5),
            }
          : j
      );
      void persistJobs(updated);

      pushToast({
        title: 'Sync Completed',
        description: `Successfully crawled and indexed ${job.sourceUrl}.`,
        variant: 'success',
      });
    }, 2400);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetJob) return;
    const updated = jobs.filter((j) => j.id !== deleteTargetJob.id);
    await persistJobs(updated, 'Auto sync job removed');
    setDeleteTargetJob(null);
  };

  const formatRelativeTime = (iso?: string) => {
    if (!iso) return 'Never';
    const date = new Date(iso);
    if (isNaN(date.getTime())) return 'Recently';
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-3">
            <h1 className="text-3xl font-bold text-gray-900">Auto Sync</h1>
          </div>
          <p className="text-base font-normal text-gray-600 mt-1">
            Resync your websites, sitemaps and GitHub files on a schedule, so answers stay current.
          </p>
        </div>
      </div>

      {jobs.length === 0 ? (
        <div className="border-dashed bg-white rounded-xl border-2 border-gray-300 py-16">
          <div className="max-w-sm mx-auto text-center">
            <div className="flex h-16 w-16 items-center justify-center bg-gray-100 mx-auto rounded-full">
              <Clock className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mt-4">
              Nothing to resync yet
            </h3>
            <p className="text-sm text-gray-600 mt-2">
              Add a website, sitemap or links, and choose how often to resync it as you add it.
            </p>
            <div className="flex items-center justify-center gap-3 mt-6">
              <Link
                href={`/agents/${agent.id}?tab=links`}
                className="inline-flex items-center gap-2 bg-blue-600 text-sm font-semibold text-white transition-colors rounded-lg px-4 py-2.5 hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                Add a website
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-500">
              <thead className="bg-gray-50 text-xs font-semibold uppercase text-gray-600 border-b border-gray-200">
                <tr>
                  <th scope="col" className="px-6 py-3.5">Source URL</th>
                  <th scope="col" className="px-6 py-3.5">Type</th>
                  <th scope="col" className="px-6 py-3.5">Frequency</th>
                  <th scope="col" className="px-6 py-3.5">Last Synced</th>
                  <th scope="col" className="px-6 py-3.5">Next Sync</th>
                  <th scope="col" className="px-6 py-3.5">Status</th>
                  <th scope="col" className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {jobs.map((job) => {
                  const isSyncing = syncingJobIds.includes(job.id);
                  return (
                    <tr key={job.id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="px-6 py-4 font-medium text-gray-900">
                        <div className="flex items-center gap-2">
                          <Globe className="h-4 w-4 text-gray-400 shrink-0" />
                          <span className="truncate max-w-xs">{job.sourceUrl}</span>
                          <a
                            href={job.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-gray-400 hover:text-blue-600"
                            title="Open URL in new tab"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                        <div className="mt-1 text-xs text-gray-400">
                          {job.pagesSynced ? `${job.pagesSynced} pages indexed` : 'Pending initial crawl'}
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <span className="inline-flex items-center rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium capitalize text-gray-700">
                          {job.sourceType}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <select
                          value={job.frequency}
                          onChange={(e) =>
                            handleChangeFrequency(job.id, e.target.value as AutoSyncFrequency)
                          }
                          aria-label={`Sync frequency for ${job.sourceUrl}`}
                          className="rounded-lg border border-gray-300 bg-white py-1 px-2.5 text-xs font-medium text-gray-700 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                          <option value="daily">Daily</option>
                          <option value="weekly">Weekly</option>
                          <option value="monthly">Monthly</option>
                          <option value="never">Paused / Never</option>
                        </select>
                      </td>

                      <td className="px-6 py-4 text-xs">
                        <div className="text-gray-900 font-medium">
                          {formatRelativeTime(job.lastSyncedAt)}
                        </div>
                        <div className="text-gray-400">
                          {isSyncing ? (
                            <span className="text-blue-600 flex items-center gap-1">
                              <Loader2 className="h-3 w-3 animate-spin" /> Crawling now
                            </span>
                          ) : (
                            'Completed'
                          )}
                        </div>
                      </td>

                      <td className="px-6 py-4 text-xs text-gray-600">
                        {job.enabled && job.frequency !== 'never'
                          ? formatRelativeTime(job.nextSyncAt)
                          : 'Paused'}
                      </td>

                      <td className="px-6 py-4">
                        <button
                          type="button"
                          onClick={() => handleToggleEnabled(job.id, job.enabled)}
                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 ${
                            job.enabled ? 'bg-blue-600' : 'bg-gray-200'
                          }`}
                          aria-label={`Toggle auto sync for ${job.sourceUrl}`}
                        >
                          <span
                            aria-hidden="true"
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                              job.enabled ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </td>

                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleSyncNow(job)}
                            disabled={isSyncing}
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-semibold text-gray-700 shadow-sm transition-all hover:bg-gray-50 hover:border-gray-300 disabled:opacity-50"
                          >
                            <RefreshCw
                              className={`h-3.5 w-3.5 ${
                                isSyncing ? 'animate-spin text-blue-600' : 'text-gray-500'
                              }`}
                            />
                            <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteTargetJob(job)}
                            aria-label={`Remove auto sync job for ${job.sourceUrl}`}
                            className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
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
      )}

      <ConfirmDialog
        open={Boolean(deleteTargetJob)}
        title="Remove Auto Sync Job?"
        description={
          deleteTargetJob
            ? `Are you sure you want to stop auto syncing "${deleteTargetJob.sourceUrl}"? Existing knowledge documents will remain in your chatbot until deleted.`
            : ''
        }
        confirmLabel="Remove Job"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTargetJob(null)}
      />
    </div>
  );
}
