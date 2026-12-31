'use client';

import React, { useMemo, useState } from 'react';
import { useApp } from '@/components/providers/app-provider';
import {
  AnalyticsMetricKey,
  AnalyticsRange,
  computeAnalytics,
  computeFeedbackStats,
  startOfLocalDay,
} from '@/lib/analytics';
import {
  CheckCircle2,
  Download,
  MessageSquare,
  ShieldAlert,
  ThumbsUp,
  TrendingUp,
  Users,
} from 'lucide-react';

export function AnalyticsView() {
  const { agents, calls, leads, publicWidgetFeedback, pushToast } = useApp();

  const [analyticsRange, setAnalyticsRange] = useState<AnalyticsRange>(30);
  const [analyticsChartMetric, setAnalyticsChartMetric] =
    useState<AnalyticsMetricKey>('conversations');
  const [selectedBarIdx, setSelectedBarIdx] = useState<number | null>(null);
  const [analyticsNowDayStart] = useState<number>(() =>
    startOfLocalDay(Date.now())
  );

  const analyticsData = useMemo(
    () =>
      computeAnalytics({
        calls,
        leads,
        feedbackList: publicWidgetFeedback,
        nowDayStart: analyticsNowDayStart,
        range: analyticsRange,
        metric: analyticsChartMetric,
      }),
    [
      calls,
      leads,
      publicWidgetFeedback,
      analyticsNowDayStart,
      analyticsRange,
      analyticsChartMetric,
    ]
  );

  const feedbackStats = useMemo(
    () => computeFeedbackStats(publicWidgetFeedback),
    [publicWidgetFeedback]
  );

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

  const metricOptions: {
    key: AnalyticsMetricKey;
    label: string;
    heading: string;
  }[] = [
    { key: 'widgetOpens', label: 'Widget opens', heading: 'Daily widget opens' },
    { key: 'conversations', label: 'Conversations', heading: 'Daily conversations' },
    { key: 'aiReplies', label: 'AI replies', heading: 'Daily AI replies' },
    { key: 'visitors', label: 'Visitors', heading: 'Daily visitors' },
    { key: 'leads', label: 'Leads', heading: 'Daily leads' },
    { key: 'escalations', label: 'Escalations', heading: 'Daily escalations' },
    { key: 'unanswered', label: 'Unanswered', heading: 'Daily unanswered' },
  ];

  const activeOption =
    metricOptions.find((m) => m.key === analyticsChartMetric) || metricOptions[1];
  const desktopLabelStep =
    analyticsRange === 7 ? 1 : analyticsRange === 30 ? 3 : 10;
  const mobileLabelStep =
    analyticsRange === 7 ? 2 : analyticsRange === 30 ? 7 : 22;

  const formatPeriodDelta = (current: number, previous: number, pct: number) => {
    if (previous === 0) {
      return current > 0 ? 'New in this period' : 'No prior period activity';
    }
    return `${pct}% of previous period`;
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-5 sm:space-y-8 sm:px-6 sm:py-6">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 sm:gap-6 lg:flex-row lg:items-center">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
            Workspace Analytics
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Real-time performance metrics across all {agents.length}{' '}
            {agents.length === 1 ? 'agent' : 'agents'} in your workspace.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
          <div className="grid w-full grid-cols-3 rounded-xl border border-gray-200 bg-white p-1 shadow-sm sm:inline-flex sm:w-auto">
            {(
              [
                { days: 7 as const, label: 'Last 7 days', shortLabel: '7d' },
                { days: 30 as const, label: 'Last 30 days', shortLabel: '30d' },
                { days: 90 as const, label: 'Last 90 days', shortLabel: '90d' },
              ] as const
            ).map((opt) => {
              const active = analyticsRange === opt.days;
              return (
                <button
                  key={opt.days}
                  type="button"
                  onClick={() => {
                    setAnalyticsRange(opt.days);
                    setSelectedBarIdx(null);
                  }}
                  className={
                    active
                      ? 'whitespace-nowrap rounded-lg bg-blue-600 px-2.5 py-1.5 text-center text-xs font-semibold text-white shadow-sm transition-all sm:px-3 sm:text-sm'
                      : 'whitespace-nowrap rounded-lg px-2.5 py-1.5 text-center text-xs font-semibold text-gray-600 transition-all hover:text-gray-900 sm:px-3 sm:text-sm'
                  }
                >
                  <span className="sm:hidden">{opt.shortLabel}</span>
                  <span className="hidden sm:inline">{opt.label}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={handleExportAnalyticsCsv}
            className="inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm font-semibold text-gray-700 shadow-sm transition-all hover:bg-gray-50 sm:w-auto"
          >
            <Download className="h-4 w-4 text-gray-500" />
            Export CSV
          </button>
        </div>
      </div>

      {/* 6 Metric Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition-all hover:shadow-md sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-gray-600 sm:text-sm">
              Conversations
            </p>
            <MessageSquare className="h-4 w-4 shrink-0 text-blue-600 sm:h-5 sm:w-5" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-gray-900 tabular-nums sm:mt-3 sm:text-3xl">
            {analyticsData.totalConversations}
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-600">
            {formatPeriodDelta(
              analyticsData.totalConversations,
              analyticsData.prevConversations,
              analyticsData.convVsPrevPct
            )}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition-all hover:shadow-md sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-gray-600 sm:text-sm">
              AI Replies
            </p>
            <TrendingUp className="h-4 w-4 shrink-0 text-indigo-600 sm:h-5 sm:w-5" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-gray-900 tabular-nums sm:mt-3 sm:text-3xl">
            {analyticsData.totalAiReplies}
          </p>
          <p className="mt-1 text-xs font-medium text-gray-500">
            Generated by agents
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition-all hover:shadow-md sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-gray-600 sm:text-sm">
              Unique Visitors
            </p>
            <Users className="h-4 w-4 shrink-0 text-purple-600 sm:h-5 sm:w-5" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-gray-900 tabular-nums sm:mt-3 sm:text-3xl">
            {analyticsData.totalVisitors}
          </p>
          <p className="mt-1 text-xs font-medium text-gray-500">
            Active callers &amp; visitors
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition-all hover:shadow-md sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-gray-600 sm:text-sm">
              Leads Captured
            </p>
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 sm:h-5 sm:w-5" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-gray-900 tabular-nums sm:mt-3 sm:text-3xl">
            {analyticsData.totalLeads}
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-600">
            {formatPeriodDelta(
              analyticsData.totalLeads,
              analyticsData.prevLeadsCount,
              analyticsData.leadsVsPrevPct
            )}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition-all hover:shadow-md sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-gray-600 sm:text-sm">
              Escalations
            </p>
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 sm:h-5 sm:w-5" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-gray-900 tabular-nums sm:mt-3 sm:text-3xl">
            {analyticsData.totalEscalations}
          </p>
          <p className="mt-1 text-xs font-medium text-gray-500">
            Handed off to human support
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition-all hover:shadow-md sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-gray-600 sm:text-sm">
              Positive Feedback
            </p>
            <ThumbsUp className="h-4 w-4 shrink-0 text-blue-600 sm:h-5 sm:w-5" />
          </div>
          {feedbackStats.totalRated > 0 ? (
            <>
              <p className="mt-2.5 text-2xl font-bold text-gray-900 tabular-nums sm:mt-3 sm:text-3xl">
                {feedbackStats.positivePct}%
              </p>
              <p className="mt-1 text-xs font-medium text-gray-500 tabular-nums">
                {feedbackStats.positiveCount} of {feedbackStats.totalRated} rated
              </p>
            </>
          ) : (
            <>
              <p className="mt-2.5 text-2xl font-bold text-gray-900 tabular-nums sm:mt-3 sm:text-3xl">
                {agents.filter((a) => a.status === 'Active').length} /{' '}
                {agents.length}
              </p>
              <p className="mt-1 text-xs font-medium text-gray-500">
                Active agents online
              </p>
            </>
          )}
        </div>
      </div>

      {/* Daily Chart Card */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-200 p-4 sm:gap-4 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="text-base font-semibold text-gray-950 sm:text-lg">
            {activeOption.heading}
          </h2>
          <div className="-mx-1 flex gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1 sm:mx-0 sm:flex-wrap">
            {metricOptions.map((opt) => {
              const isActive = analyticsChartMetric === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    setAnalyticsChartMetric(opt.key);
                    setSelectedBarIdx(null);
                  }}
                  className={
                    isActive
                      ? 'shrink-0 whitespace-nowrap rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-blue-700 shadow-sm transition-all sm:px-3'
                      : 'shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold text-gray-600 transition-all hover:text-gray-950 sm:px-3'
                  }
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative p-4 pt-3 sm:p-6 sm:pt-4">
          <div
            className="relative flex h-[260px] flex-col pt-6 sm:h-[320px]"
            onMouseLeave={() => setSelectedBarIdx(null)}
          >
            <div className="flex min-h-0 flex-1 gap-2 sm:gap-3">
              {/* Y-Axis */}
              <div className="flex w-7 shrink-0 flex-col justify-between pb-6 text-right text-[11px] text-gray-400 tabular-nums sm:text-xs">
                <span>{analyticsData.maxMetricValue}</span>
                <span>0</span>
              </div>

              {/* Plot Area */}
              <div className="relative flex min-w-0 flex-1 flex-col">
                <div className="relative flex flex-1 items-end border-t border-b border-gray-100">
                  <div
                    className="grid h-full w-full items-end gap-[2px] px-0.5 sm:gap-1 sm:px-1"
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
                      const isHovered = selectedBarIdx === idx;
                      const tooltipPosClass =
                        idx < 3
                          ? 'left-0'
                          : idx > analyticsData.days.length - 4
                            ? 'right-0'
                            : 'left-1/2 -translate-x-1/2';
                      return (
                        <button
                          key={day.dayStart}
                          type="button"
                          onMouseEnter={() => setSelectedBarIdx(idx)}
                          onClick={() =>
                            setSelectedBarIdx((prev) =>
                              prev === idx ? null : idx
                            )
                          }
                          aria-label={`${day.fullDate}: ${val} ${activeOption.label}`}
                          className="group relative flex h-full w-full cursor-pointer items-end justify-center focus:outline-none"
                        >
                          {isHovered && (
                            <div
                              className={`pointer-events-none absolute bottom-full z-20 mb-2 whitespace-nowrap rounded-xl border border-gray-200 bg-white px-3 py-2 text-left text-xs shadow-xl ${tooltipPosClass}`}
                            >
                              <p className="font-semibold text-gray-900">
                                {day.fullDate}
                              </p>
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
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* X-Axis */}
                <div
                  className="grid h-6 items-center gap-[2px] px-0.5 pt-1.5 text-center text-[10px] text-gray-500 sm:gap-1 sm:px-1 sm:text-xs"
                  style={{
                    gridTemplateColumns: `repeat(${analyticsData.days.length}, minmax(0, 1fr))`,
                  }}
                >
                  {analyticsData.days.map((day, idx) => (
                    <span
                      key={day.dayStart}
                      className="overflow-visible whitespace-nowrap"
                      title={day.label}
                    >
                      {idx % mobileLabelStep === 0 ? (
                        <span className="sm:hidden">{day.label}</span>
                      ) : null}
                      {idx % desktopLabelStep === 0 ? (
                        <span className="hidden sm:inline">{day.label}</span>
                      ) : null}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Insights Grid */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-2">
        {/* Top Topics */}
        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 p-4 sm:p-6">
            <h2 className="text-base font-semibold text-gray-900 sm:text-lg">
              Top topics
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Automatically detected from conversations in this period.
            </p>
          </div>
          {analyticsData.topicCounts.length === 0 ? (
            <p className="p-4 text-sm font-medium text-gray-400 sm:p-6">
              No conversations in this period yet. Topics will appear as visitors chat with your agents.
            </p>
          ) : (
            <div className="divide-y divide-gray-100 p-4 sm:p-6">
              {analyticsData.topicCounts.map((item) => {
                const widthPct = Math.min(
                  100,
                  Math.round(
                    (item.count / Math.max(1, analyticsData.totalConversations)) *
                      100
                  )
                );
                return (
                  <div key={item.topic} className="space-y-1.5 py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="font-medium text-gray-900">
                        {item.topic}
                      </span>
                      <span className="shrink-0 text-gray-500 tabular-nums">
                        {item.count}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-gray-100">
                      <div
                        className="h-1.5 rounded-full bg-blue-500 transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Outcomes + Funnel */}
        <div className="flex flex-col gap-4 sm:gap-6">
          <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-200 p-4 sm:p-6">
              <h2 className="text-base font-semibold text-gray-900 sm:text-lg">
                Conversation outcomes
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Share of conversations in this period.
              </p>
            </div>
            <dl className="grid grid-cols-3 gap-3 p-4 sm:gap-4 sm:p-6">
              <div>
                <dt className="text-xs font-semibold text-gray-600 sm:text-sm">
                  Resolved by AI
                </dt>
                <dd className="mt-1.5 text-2xl font-bold text-gray-900 tabular-nums sm:mt-2 sm:text-3xl">
                  {analyticsData.resolvedPct !== null
                    ? `${analyticsData.resolvedPct}%`
                    : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-gray-600 sm:text-sm">
                  Handed off
                </dt>
                <dd className="mt-1.5 text-2xl font-bold text-gray-900 tabular-nums sm:mt-2 sm:text-3xl">
                  {analyticsData.handedOffPct !== null
                    ? `${analyticsData.handedOffPct}%`
                    : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-gray-600 sm:text-sm">
                  Negative
                </dt>
                <dd className="mt-1.5 text-2xl font-bold text-gray-900 tabular-nums sm:mt-2 sm:text-3xl">
                  {analyticsData.negativePct !== null
                    ? `${analyticsData.negativePct}%`
                    : '—'}
                </dd>
              </div>
            </dl>
            <p className="border-t border-gray-100 px-4 py-3 text-xs text-gray-400 sm:px-6">
              Based on {analyticsData.classifiedCount} conversations in the selected range.
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-200 p-4 sm:p-6">
              <h2 className="text-base font-semibold text-gray-900 sm:text-lg">
                Engagement funnel
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Active visitor sessions progressing to conversations and leads.
              </p>
            </div>
            <ol className="space-y-4 p-4 sm:p-6">
              <li>
                <div className="flex items-baseline justify-between gap-4">
                  <p className="text-sm font-semibold text-gray-700">
                    Active sessions
                  </p>
                  <p className="text-sm text-gray-500 tabular-nums">
                    {analyticsData.totalWidgetOpens}
                  </p>
                </div>
                <div className="mt-1.5 h-2.5 rounded-full bg-gray-100 sm:h-3">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{
                      width: `${analyticsData.totalWidgetOpens > 0 ? 100 : 0}%`,
                    }}
                  />
                </div>
              </li>
              <li>
                <div className="flex items-baseline justify-between gap-4">
                  <p className="text-sm font-semibold text-gray-700">
                    Conversations
                  </p>
                  <p className="text-sm text-gray-500 tabular-nums">
                    {analyticsData.totalConversations}
                  </p>
                </div>
                <div className="mt-1.5 h-2.5 rounded-full bg-gray-100 sm:h-3">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{
                      width: `${
                        analyticsData.totalWidgetOpens > 0
                          ? Math.min(
                              100,
                              Math.round(
                                (analyticsData.totalConversations /
                                  analyticsData.totalWidgetOpens) *
                                  100
                              )
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </li>
              <li>
                <div className="flex items-baseline justify-between gap-4">
                  <p className="text-sm font-semibold text-gray-700">Leads</p>
                  <p className="text-sm text-gray-500 tabular-nums">
                    {analyticsData.totalLeads}
                  </p>
                </div>
                <div className="mt-1.5 h-2.5 rounded-full bg-gray-100 sm:h-3">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{
                      width: `${
                        analyticsData.totalConversations > 0
                          ? Math.min(
                              100,
                              Math.round(
                                (analyticsData.totalLeads /
                                  analyticsData.totalConversations) *
                                  100
                              )
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </li>
            </ol>
          </div>
        </div>
      </div>

      {/* Frequently Asked & Unanswered */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 p-4 sm:p-6">
            <h2 className="text-base font-semibold text-gray-900 sm:text-lg">
              Frequently asked questions
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Opening questions visitors ask most often in this period.
            </p>
          </div>
          {analyticsData.faqGroups.length === 0 ? (
            <p className="p-4 text-sm font-medium text-gray-400 sm:p-6">
              No question groups in this period yet.
            </p>
          ) : (
            <ul className="divide-y divide-gray-100 p-4 sm:p-6">
              {analyticsData.faqGroups.map((faq) => (
                <li
                  key={faq.question}
                  className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0 text-sm"
                >
                  <span className="min-w-0 break-words text-gray-900">
                    {faq.question}
                  </span>
                  <span className="shrink-0 font-medium text-gray-500 tabular-nums">
                    {faq.count}x
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 p-4 sm:p-6">
            <h2 className="text-base font-semibold text-gray-900 sm:text-lg">
              Unanswered questions
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Questions your agents could not answer from their knowledge base.
            </p>
          </div>
          {analyticsData.unansweredQuestions.length === 0 ? (
            <p className="p-4 text-sm font-medium text-gray-400 sm:p-6">
              No unanswered questions here. Your knowledge base is keeping up.
            </p>
          ) : (
            <ul className="divide-y divide-gray-100 p-4 sm:p-6">
              {analyticsData.unansweredQuestions.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0 text-sm"
                >
                  <span className="min-w-0 break-words text-gray-900">
                    {item.question}
                  </span>
                  <span className="shrink-0 text-xs text-gray-400">
                    {item.timestamp}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
