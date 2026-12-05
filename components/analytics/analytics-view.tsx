'use client';

import React, { useMemo, useState } from 'react';
import { useApp } from '@/components/providers/app-provider';
import { CallRecord } from '@/lib/types';
import { Download, MessageSquare, TrendingUp, Users, ShieldAlert, CheckCircle2 } from 'lucide-react';

export function AnalyticsView() {
  const { agents, calls, leads, pushToast } = useApp();

  const [analyticsRange, setAnalyticsRange] = useState<7 | 30 | 90>(30);
  const [analyticsChartMetric, setAnalyticsChartMetric] = useState<
    | 'widgetOpens'
    | 'conversations'
    | 'aiReplies'
    | 'visitors'
    | 'leads'
    | 'escalations'
    | 'unanswered'
  >('conversations');
  const [hoveredAnalyticsBarIdx, setHoveredAnalyticsBarIdx] = useState<number | null>(null);

  const analyticsNowDayStart = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, []);

  const analyticsData = useMemo(() => {
    const dayMs = 86400000;
    const windowStart = analyticsNowDayStart - (analyticsRange - 1) * dayMs;
    const windowEnd = analyticsNowDayStart + dayMs;
    const prevStart = windowStart - analyticsRange * dayMs;

    const toDayStart = (raw?: string): number => {
      if (!raw) return analyticsNowDayStart;
      const lower = raw.trim().toLowerCase();
      if (lower.includes('just now') || lower === 'today') {
        return analyticsNowDayStart;
      }
      if (lower === 'yesterday') {
        return analyticsNowDayStart - dayMs;
      }
      const parsed = Date.parse(raw);
      if (Number.isFinite(parsed)) {
        const d = new Date(parsed);
        d.setHours(0, 0, 0, 0);
        return d.getTime();
      }
      return analyticsNowDayStart;
    };

    const countAiReplies = (transcript: string) => {
      if (!transcript.trim()) return 0;
      const matches = transcript.match(/(?:^|\n)\s*(?:Agent|Assistant|AI|Bot)\s*:/gi);
      return matches && matches.length > 0 ? matches.length : 1;
    };

    const isEscalation = (call: CallRecord) =>
      Boolean(call.isEscalated) ||
      call.callStatus === 'missed' ||
      /escalat|human support|human agent/i.test(call.transcript || '');

    const isUnanswered = (call: CallRecord) =>
      call.callStatus === 'voicemail' ||
      /don't know|could not answer|unable to find/i.test(call.transcript || '');

    const periodCalls = calls.filter((c) => {
      const ds = toDayStart(c.timestamp);
      return ds >= windowStart && ds < windowEnd;
    });
    const prevCalls = calls.filter((c) => {
      const ds = toDayStart(c.timestamp);
      return ds >= prevStart && ds < windowStart;
    });

    const periodLeads = leads.filter((l) => {
      const ds = toDayStart(l.createdAt);
      return ds >= windowStart && ds < windowEnd;
    });
    const prevLeads = leads.filter((l) => {
      const ds = toDayStart(l.createdAt);
      return ds >= prevStart && ds < windowStart;
    });

    const days = Array.from({ length: analyticsRange }, (_, idx) => {
      const dayStart = windowStart + idx * dayMs;
      const d = new Date(dayStart);
      const label = d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
      const fullDate = d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });

      const dayCalls = periodCalls.filter((c) => toDayStart(c.timestamp) === dayStart);
      const dayLeads = periodLeads.filter((l) => toDayStart(l.createdAt) === dayStart);
      const uniqueVisitors = new Set(
        dayCalls.map((c) => c.callerName || c.sourceDomain || c.id)
      ).size;

      return {
        dayStart,
        label,
        fullDate,
        widgetOpens: dayCalls.length * 2,
        conversations: dayCalls.length,
        aiReplies: dayCalls.reduce(
          (sum, c) => sum + countAiReplies(c.transcript || ''),
          0
        ),
        visitors: uniqueVisitors || dayCalls.length,
        leads: dayLeads.length,
        escalations: dayCalls.filter(isEscalation).length,
        unanswered: dayCalls.filter(isUnanswered).length,
      };
    });

    const totalConversations = periodCalls.length;
    const totalAiReplies = days.reduce((s, d) => s + d.aiReplies, 0);
    const totalVisitors = days.reduce((s, d) => s + d.visitors, 0);
    const totalLeads = periodLeads.length;
    const totalEscalations = days.reduce((s, d) => s + d.escalations, 0);
    const totalWidgetOpens = days.reduce((s, d) => s + d.widgetOpens, 0);

    const prevConversations = prevCalls.length;
    const convVsPrevPct =
      prevConversations > 0
        ? Math.round((totalConversations / prevConversations) * 100)
        : 0;
    const prevLeadsCount = prevLeads.length;
    const leadsVsPrevPct =
      prevLeadsCount > 0 ? Math.round((totalLeads / prevLeadsCount) * 100) : 0;

    const maxMetricValue = Math.max(
      1,
      ...days.map((d) => d[analyticsChartMetric])
    );

    return {
      days,
      maxMetricValue,
      totalConversations,
      totalAiReplies,
      totalVisitors,
      totalLeads,
      totalEscalations,
      totalWidgetOpens,
      convVsPrevPct,
      leadsVsPrevPct,
    };
  }, [analyticsNowDayStart, analyticsRange, analyticsChartMetric, calls, leads]);

  const handleExportAnalyticsCsv = () => {
    const rows = [
      [
        'Date',
        'Widget opens',
        'Conversations',
        'AI replies',
        'Visitors',
        'Leads',
        'Escalations',
        'Unanswered',
      ].join(','),
      ...analyticsData.days.map((d) =>
        [
          `"${d.fullDate}"`,
          d.widgetOpens,
          d.conversations,
          d.aiReplies,
          d.visitors,
          d.leads,
          d.escalations,
          d.unanswered,
        ].join(',')
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `workspace-analytics-${analyticsRange}d.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    pushToast({
      title: 'Workspace analytics CSV exported',
      variant: 'success',
    });
  };

  const metricOptions = [
    { key: 'widgetOpens' as const, label: 'Widget opens', heading: 'Daily widget opens' },
    { key: 'conversations' as const, label: 'Conversations', heading: 'Daily conversations' },
    { key: 'aiReplies' as const, label: 'AI replies', heading: 'Daily AI replies' },
    { key: 'visitors' as const, label: 'Visitors', heading: 'Daily visitors' },
    { key: 'leads' as const, label: 'Leads', heading: 'Daily leads' },
    { key: 'escalations' as const, label: 'Escalations', heading: 'Daily escalations' },
    { key: 'unanswered' as const, label: 'Unanswered', heading: 'Daily unanswered' },
  ];

  const activeOption =
    metricOptions.find((m) => m.key === analyticsChartMetric) || metricOptions[1];
  const labelStep = analyticsRange === 7 ? 1 : analyticsRange === 30 ? 3 : 10;

  return (
    <div className="mx-auto w-full max-w-6xl py-6 px-4 sm:px-6 space-y-8">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Workspace Analytics</h1>
          <p className="text-sm text-gray-500 mt-1">
            Real-time performance metrics across all {agents.length} voice and chat agents in your workspace.
          </p>
        </div>
        <div className="flex items-center gap-3 self-start">
          <button
            type="button"
            onClick={handleExportAnalyticsCsv}
            className="inline-flex items-center gap-2 bg-white text-sm font-semibold text-gray-700 shadow-sm rounded-xl border border-gray-200 px-3.5 py-2 hover:bg-gray-50 transition-all"
          >
            <Download className="h-4 w-4 text-gray-500" />
            Export CSV
          </button>
          <div className="inline-flex bg-white shadow-sm rounded-xl border border-gray-200 p-1">
            {(
              [
                { days: 7, label: 'Last 7 days' },
                { days: 30, label: 'Last 30 days' },
                { days: 90, label: 'Last 90 days' },
              ] as const
            ).map((opt) => {
              const active = analyticsRange === opt.days;
              return (
                <button
                  key={opt.days}
                  type="button"
                  onClick={() => {
                    setAnalyticsRange(opt.days);
                    setHoveredAnalyticsBarIdx(null);
                  }}
                  className={
                    active
                      ? 'rounded-lg px-3 py-1.5 text-sm font-semibold bg-blue-600 text-white shadow-sm transition-all'
                      : 'rounded-lg px-3 py-1.5 text-sm font-semibold text-gray-600 hover:text-gray-900 transition-all'
                  }
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 6 Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3">
        <div className="bg-white shadow-sm rounded-2xl border border-gray-200 p-6 transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-600">Conversations</p>
            <MessageSquare className="h-5 w-5 text-blue-600" />
          </div>
          <p className="text-3xl font-bold text-gray-900 mt-3 tabular-nums">
            {analyticsData.totalConversations}
          </p>
          <p className="text-xs text-emerald-600 font-medium mt-1">
            {analyticsData.convVsPrevPct}% vs previous period
          </p>
        </div>

        <div className="bg-white shadow-sm rounded-2xl border border-gray-200 p-6 transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-600">AI Replies</p>
            <TrendingUp className="h-5 w-5 text-indigo-600" />
          </div>
          <p className="text-3xl font-bold text-gray-900 mt-3 tabular-nums">
            {analyticsData.totalAiReplies}
          </p>
          <p className="text-xs text-gray-500 font-medium mt-1">Generated by agents</p>
        </div>

        <div className="bg-white shadow-sm rounded-2xl border border-gray-200 p-6 transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-600">Unique Visitors</p>
            <Users className="h-5 w-5 text-purple-600" />
          </div>
          <p className="text-3xl font-bold text-gray-900 mt-3 tabular-nums">
            {analyticsData.totalVisitors}
          </p>
          <p className="text-xs text-gray-500 font-medium mt-1">Active callers &amp; visitors</p>
        </div>

        <div className="bg-white shadow-sm rounded-2xl border border-gray-200 p-6 transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-600">Leads Captured</p>
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="text-3xl font-bold text-gray-900 mt-3 tabular-nums">
            {analyticsData.totalLeads}
          </p>
          <p className="text-xs text-emerald-600 font-medium mt-1">
            {analyticsData.leadsVsPrevPct}% vs previous period
          </p>
        </div>

        <div className="bg-white shadow-sm rounded-2xl border border-gray-200 p-6 transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-600">Escalations</p>
            <ShieldAlert className="h-5 w-5 text-amber-600" />
          </div>
          <p className="text-3xl font-bold text-gray-900 mt-3 tabular-nums">
            {analyticsData.totalEscalations}
          </p>
          <p className="text-xs text-gray-500 font-medium mt-1">Handed off to human support</p>
        </div>

        <div className="bg-white shadow-sm rounded-2xl border border-gray-200 p-6 transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-600">Active Agents</p>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
              Online
            </span>
          </div>
          <p className="text-3xl font-bold text-gray-900 mt-3 tabular-nums">
            {agents.filter((a) => a.status === 'Active').length} / {agents.length}
          </p>
          <p className="text-xs text-gray-500 font-medium mt-1">Deployed across channels</p>
        </div>
      </div>

      {/* Daily Chart Card */}
      <div className="bg-white shadow-sm rounded-2xl border border-gray-200">
        <div className="flex flex-col gap-4 border-b border-gray-200 p-6 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold text-gray-950">{activeOption.heading}</h2>
          <div className="flex flex-wrap gap-1 bg-gray-100 p-1 rounded-xl">
            {metricOptions.map((opt) => {
              const isActive = analyticsChartMetric === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setAnalyticsChartMetric(opt.key)}
                  className={
                    isActive
                      ? 'rounded-lg px-3 py-1.5 text-xs font-semibold bg-white text-blue-700 shadow-sm transition-all'
                      : 'rounded-lg px-3 py-1.5 text-xs font-semibold text-gray-600 hover:text-gray-950 transition-all'
                  }
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative p-6 pt-4">
          <div
            className="relative flex h-[320px] flex-col pt-6"
            onMouseLeave={() => setHoveredAnalyticsBarIdx(null)}
          >
            <div className="flex min-h-0 flex-1 gap-3">
              {/* Y-Axis */}
              <div className="flex w-7 shrink-0 flex-col justify-between pb-6 text-right text-xs text-gray-400 tabular-nums">
                <span>{analyticsData.maxMetricValue}</span>
                <span>0</span>
              </div>

              {/* Plot Area */}
              <div className="relative flex min-w-0 flex-1 flex-col">
                <div className="relative flex flex-1 items-end border-t border-b border-gray-100">
                  <div
                    className="grid h-full w-full items-end gap-1 px-1"
                    style={{
                      gridTemplateColumns: `repeat(${analyticsData.days.length}, minmax(0, 1fr))`,
                    }}
                  >
                    {analyticsData.days.map((day, idx) => {
                      const val = day[analyticsChartMetric];
                      const pct = Math.max(
                        0,
                        Math.min(
                          100,
                          (val / analyticsData.maxMetricValue) * 100
                        )
                      );
                      const isHovered = hoveredAnalyticsBarIdx === idx;
                      return (
                        <div
                          key={day.dayStart}
                          onMouseEnter={() => setHoveredAnalyticsBarIdx(idx)}
                          className="relative flex h-full items-end justify-center group"
                        >
                          {isHovered && (
                            <div className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 -translate-x-1/2 whitespace-nowrap rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs shadow-xl">
                              <p className="font-semibold text-gray-900">{day.fullDate}</p>
                              <p className="mt-0.5 flex items-center gap-1.5 text-gray-600">
                                <span className="inline-block h-2 w-2 rounded-full bg-blue-600" />
                                {activeOption.label}:{' '}
                                <span className="font-semibold text-gray-900 tabular-nums">
                                  {val}
                                </span>
                              </p>
                            </div>
                          )}
                          {isHovered && (
                            <div className="pointer-events-none absolute inset-y-0 w-3/4 bg-blue-50/50" />
                          )}
                          <div
                            className={`relative z-10 w-3/4 max-w-[14px] rounded-t-md transition-all duration-200 ${
                              val > 0
                                ? isHovered
                                  ? 'bg-blue-600'
                                  : 'bg-blue-500'
                                : 'bg-transparent'
                            }`}
                            style={{
                              height: val > 0 ? `${pct}%` : '0%',
                            }}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* X-Axis */}
                <div
                  className="grid h-6 items-center gap-1 px-1 pt-1.5 text-center text-xs text-gray-500"
                  style={{
                    gridTemplateColumns: `repeat(${analyticsData.days.length}, minmax(0, 1fr))`,
                  }}
                >
                  {analyticsData.days.map((day, idx) => (
                    <span key={day.dayStart} className="truncate" title={day.label}>
                      {idx % labelStep === 0 ? day.label : ''}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
