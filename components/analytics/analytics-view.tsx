'use client';

import React, { useState } from 'react';
import { Check, Lock, Sparkles, Star, Zap } from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';

export function AnalyticsView() {
  const { pushToast } = useApp();
  const [cycle, setCycle] = useState<'monthly' | 'yearly'>('yearly');

  const handleSelectPlan = (planName: string) => {
    pushToast({
      title: `${planName} Plan Selected`,
      description: `Redirecting to checkout for ${cycle} billing...`,
      variant: 'success',
    });
  };

  return (
    <div className="mx-auto w-full max-w-5xl py-6 px-4 space-y-12">
      {/* Header & Billing Cycle Toggle */}
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-950 sm:text-3xl">Plans</h1>
          <p className="text-sm text-gray-500 mt-1">Upgrade your workspace to unlock advanced features and higher limits.</p>
        </div>

        <div className="inline-flex items-center rounded-lg border border-gray-200 bg-gray-100 p-1 w-fit">
          <button
            type="button"
            onClick={() => setCycle('monthly')}
            className={`rounded-md px-4 py-2 text-sm font-medium transition-all ${
              cycle === 'monthly'
                ? 'bg-white text-gray-950 shadow-xs'
                : 'text-gray-600 hover:text-gray-950'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setCycle('yearly')}
            className={`rounded-md px-4 py-2 text-sm font-medium transition-all flex items-center gap-1.5 ${
              cycle === 'yearly'
                ? 'bg-white text-gray-950 shadow-xs'
                : 'text-gray-600 hover:text-gray-950'
            }`}
          >
            Yearly
            <span className="rounded-full bg-red-100 text-red-600 text-[10px] font-semibold px-2 py-0.5">
              20% off
            </span>
          </button>
        </div>
      </div>

      {/* Pricing Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
        {/* Hobby Plan */}
        <div className="rounded-3xl border border-gray-200 bg-white p-8 flex flex-col justify-between shadow-xs hover:shadow-md transition-all">
          <div className="space-y-6">
            <div className="flex items-center gap-2.5">
              <Star className="h-5 w-5 text-blue-600 shrink-0 fill-blue-600" />
              <h3 className="font-semibold text-lg text-gray-950">Hobby</h3>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex flex-row items-center gap-3 overflow-hidden">
                <span className="flex items-baseline font-normal text-4xl tabular-nums leading-none tracking-[-0.15rem]">
                  ${cycle === 'yearly' ? '32' : '40'}
                </span>
                {cycle === 'yearly' && (
                  <div className="flex items-center">
                    <span className="inline-flex w-fit shrink-0 items-center justify-center overflow-hidden border text-xs transition-[color,box-shadow] border-transparent bg-primary gap-0 select-none whitespace-pre rounded-3xl border-none bg-linear-to-r from-[#FA4941] to-[#FA7FA1] px-2 py-1 font-medium text-white shadow-xs">
                      20% off
                    </span>
                  </div>
                )}
              </div>
              <p className="text-xs font-medium text-gray-500 tabular-nums">
                per month{cycle === 'yearly' ? ', $384 billed annually' : ''}
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleSelectPlan('Hobby')}
              className="w-full rounded-xl bg-gray-900 text-white font-medium py-3 hover:bg-gray-800 transition-all text-sm shadow-sm"
            >
              Start 7-day trial
            </button>

            <hr className="border-gray-100 my-6" />

            <ul className="space-y-3.5 text-sm text-gray-700">
              <li className="flex items-start gap-3">
                <Check className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                <span>Access to advanced models</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                <span>700 message credits / month</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                <span>5 enabled AI Actions per AI agent</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                <span>2 enabled Procedures per AI agent</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                <span>40 MB per AI agent</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                <span>2 team members</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                <span>Basic Integrations &amp; analytics</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Basic Plan (Popular) */}
        <div className="rounded-3xl border-2 border-blue-600 bg-white p-8 flex flex-col justify-between shadow-lg relative">
          <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-xs font-semibold px-4 py-1.5 rounded-full uppercase tracking-wider">
            Most Popular
          </div>

          <div className="space-y-6 pt-2">
            <div className="flex items-center gap-2.5">
              <Zap className="h-5 w-5 text-blue-600 shrink-0 fill-blue-600" />
              <h3 className="font-semibold text-lg text-gray-950">Basic</h3>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex flex-row items-center gap-3 overflow-hidden">
                <span className="flex items-baseline font-normal text-4xl tabular-nums leading-none tracking-[-0.15rem]">
                  ${cycle === 'yearly' ? '120' : '150'}
                </span>
                {cycle === 'yearly' && (
                  <div className="flex items-center">
                    <span className="inline-flex w-fit shrink-0 items-center justify-center overflow-hidden border text-xs transition-[color,box-shadow] border-transparent bg-primary gap-0 select-none whitespace-pre rounded-3xl border-none bg-linear-to-r from-[#FA4941] to-[#FA7FA1] px-2 py-1 font-medium text-white shadow-xs">
                      20% off
                    </span>
                  </div>
                )}
              </div>
              <p className="text-xs font-medium text-gray-500 tabular-nums">
                per month{cycle === 'yearly' ? ', $1,440 billed annually' : ''}
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleSelectPlan('Basic')}
              className="w-full rounded-xl bg-blue-600 text-white font-medium py-3 hover:bg-blue-500 transition-all text-sm shadow-md"
            >
              Start 7-day trial
            </button>

            <hr className="border-gray-100 my-6" />

            <div className="space-y-4">
              <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide">Everything in Hobby +</p>
              <ul className="space-y-3.5 text-sm text-gray-700">
                <li className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                  <span>Access to frontier models</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                  <span>4,000 message credits / month</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                  <span>8 enabled AI Actions per AI agent</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                  <span>Unlimited members, no seat fees</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                  <span>Advanced integrations &amp; MCP</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                  <span>Voice &amp; Helpdesk inbox</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Business Plan */}
        <div className="rounded-3xl border border-gray-200 bg-white p-8 flex flex-col justify-between shadow-xs hover:shadow-md transition-all">
          <div className="space-y-6">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-5 w-5 text-purple-600 shrink-0 fill-purple-600" />
              <h3 className="font-semibold text-lg text-gray-950">Business</h3>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex flex-row items-center gap-3 overflow-hidden">
                <span className="flex items-baseline font-normal text-4xl tabular-nums leading-none tracking-[-0.15rem]">
                  ${cycle === 'yearly' ? '400' : '500'}
                </span>
                {cycle === 'yearly' && (
                  <div className="flex items-center">
                    <span className="inline-flex w-fit shrink-0 items-center justify-center overflow-hidden border text-xs transition-[color,box-shadow] border-transparent bg-primary gap-0 select-none whitespace-pre rounded-3xl border-none bg-linear-to-r from-[#FA4941] to-[#FA7FA1] px-2 py-1 font-medium text-white shadow-xs">
                      20% off
                    </span>
                  </div>
                )}
              </div>
              <p className="text-xs font-medium text-gray-500 tabular-nums">
                per month{cycle === 'yearly' ? ', $4,800 billed annually' : ''}
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleSelectPlan('Business')}
              className="w-full rounded-xl bg-gray-900 text-white font-medium py-3 hover:bg-gray-800 transition-all text-sm shadow-sm"
            >
              Start 7-day trial
            </button>

            <hr className="border-gray-100 my-6" />

            <div className="space-y-4">
              <p className="text-xs font-semibold text-purple-600 uppercase tracking-wide">Everything in Basic +</p>
              <ul className="space-y-3.5 text-sm text-gray-700">
                <li className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                  <span>15,000 message credits / month</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                  <span>12 enabled AI Actions per AI agent</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                  <span>Advanced analytics &amp; suggestions</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                  <span>Zendesk macros &amp; tickets as sources</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Enterprise Banner */}
      <div className="rounded-3xl border border-gray-200 bg-white p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xs">
        <div>
          <h3 className="font-semibold text-xl text-gray-950">Enterprise</h3>
          <p className="text-sm text-gray-500 mt-1">Higher limits, dedicated CSM, HIPAA-eligible SLAs, SSO &amp; custom roles.</p>
        </div>
        <button
          type="button"
          onClick={() => pushToast({ title: 'Contacting Enterprise Sales', description: 'Our team will reach out shortly.', variant: 'success' })}
          className="rounded-xl bg-gray-900 text-white px-6 py-3 font-medium text-sm hover:bg-gray-800 transition-all shrink-0"
        >
          Contact us
        </button>
      </div>

      {/* Add-ons Section */}
      <div className="space-y-6 pt-6">
        <h2 className="text-2xl font-bold tracking-tight text-gray-950">Add-ons</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Add-on 1 */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 relative flex flex-col justify-between shadow-xs">
            <div className="absolute top-4 right-4 flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1 text-amber-700 text-xs font-medium">
              <Lock className="h-3 w-3" />
              Requires a paid plan
            </div>
            <div className="space-y-3 pt-6 md:pt-0">
              <h3 className="font-semibold text-lg text-gray-950">Auto recharge credits</h3>
              <p className="text-base font-semibold text-gray-900">$40 per 1000 message credits</p>
              <p className="text-sm text-gray-500">When your credits fall below the threshold you set, we&apos;ll automatically add credits that don&apos;t expire to your account.</p>
            </div>
            <div className="mt-6 flex items-center gap-3 opacity-50 cursor-not-allowed">
              <div className="h-5 w-9 rounded-full bg-gray-200 p-0.5 flex items-center">
                <div className="h-4 w-4 rounded-full bg-white shadow-xs" />
              </div>
              <span className="text-sm font-medium text-gray-600">Disabled</span>
            </div>
          </div>

          {/* Add-on 2 */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 relative flex flex-col justify-between shadow-xs">
            <div className="absolute top-4 right-4 flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1 text-amber-700 text-xs font-medium">
              <Lock className="h-3 w-3" />
              Requires a paid plan
            </div>
            <div className="space-y-3 pt-6 md:pt-0">
              <h3 className="font-semibold text-lg text-gray-950">Remove &apos;Powered By Chatbase&apos;</h3>
              <p className="text-base font-semibold text-gray-900">$1188 / year</p>
              <p className="text-sm text-gray-500">Remove the branding badge from your deployed agents and widgets.</p>
            </div>
            <div className="mt-6 flex items-center gap-3 opacity-50 cursor-not-allowed">
              <div className="h-5 w-9 rounded-full bg-gray-200 p-0.5 flex items-center">
                <div className="h-4 w-4 rounded-full bg-white shadow-xs" />
              </div>
              <span className="text-sm font-medium text-gray-600">Disabled</span>
            </div>
          </div>

          {/* Add-on 3 */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 relative flex flex-col justify-between shadow-xs">
            <div className="absolute top-4 right-4 flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1 text-amber-700 text-xs font-medium">
              <Lock className="h-3 w-3" />
              Requires a paid plan
            </div>
            <div className="space-y-3 pt-6 md:pt-0">
              <h3 className="font-semibold text-lg text-gray-950">Extra agents</h3>
              <p className="text-base font-semibold text-gray-900">$300 per AI agent / year</p>
              <p className="text-sm text-gray-500">Add extra agents to your workspace beyond your plan limit.</p>
            </div>
            <div className="mt-6 flex items-center gap-3 opacity-50 cursor-not-allowed">
              <div className="h-5 w-9 rounded-full bg-gray-200 p-0.5 flex items-center">
                <div className="h-4 w-4 rounded-full bg-white shadow-xs" />
              </div>
              <span className="text-sm font-medium text-gray-600">Disabled</span>
            </div>
          </div>

          {/* Add-on 4 */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 relative flex flex-col justify-between shadow-xs">
            <div className="absolute top-4 right-4 flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1 text-amber-700 text-xs font-medium">
              <Lock className="h-3 w-3" />
              Requires a paid plan
            </div>
            <div className="space-y-3 pt-6 md:pt-0">
              <h3 className="font-semibold text-lg text-gray-950">Extra storage</h3>
              <p className="text-base font-semibold text-gray-900">$300 per 10 MB / year</p>
              <p className="text-sm text-gray-500">Add extra document storage to your knowledge base and agents.</p>
            </div>
            <div className="mt-6 flex items-center gap-3 opacity-50 cursor-not-allowed">
              <div className="h-5 w-9 rounded-full bg-gray-200 p-0.5 flex items-center">
                <div className="h-4 w-4 rounded-full bg-white shadow-xs" />
              </div>
              <span className="text-sm font-medium text-gray-600">Disabled</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
