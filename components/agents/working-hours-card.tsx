'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { WorkingDayKey, WorkingHoursConfig } from '@/lib/types';
import {
  formatTimeInTimezone,
  formatTimezoneOptionLabel,
  isWithinWorkingHoursNow,
  TIMEZONE_OPTIONS,
  WORKING_DAYS,
} from '@/lib/working-hours';

export function WorkingHoursCard({
  value,
  onChange,
  variant = 'schedule',
}: {
  value: WorkingHoursConfig;
  onChange: (next: WorkingHoursConfig) => void;
  variant?: 'schedule' | 'choice';
}) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(interval);
  }, []);

  const currentZoneTime = formatTimeInTimezone(value.timezone, now);
  const inWorkingHours = isWithinWorkingHoursNow(value, now);

  const handleToggleDay = (dayKey: WorkingDayKey, checked: boolean) => {
    onChange({
      ...value,
      days: {
        ...value.days,
        [dayKey]: checked ? [{ start: '09:00', end: '17:00' }] : [],
      },
    });
  };

  const handleSlotChange = (
    dayKey: WorkingDayKey,
    index: number,
    field: 'start' | 'end',
    nextVal: string
  ) => {
    const existing = value.days[dayKey] || [];
    const updated = existing.map((slot, idx) =>
      idx === index ? { ...slot, [field]: nextVal } : slot
    );
    onChange({
      ...value,
      days: {
        ...value.days,
        [dayKey]: updated,
      },
    });
  };

  const handleAddSlot = (dayKey: WorkingDayKey) => {
    const existing = value.days[dayKey] || [];
    if (existing.length >= 4) return;
    const last = existing[existing.length - 1];
    const nextStart = last?.end && last.end < '22:00' ? last.end : '18:00';
    const nextEnd = nextStart < '21:00' ? '21:00' : '23:00';
    onChange({
      ...value,
      days: {
        ...value.days,
        [dayKey]: [...existing, { start: nextStart, end: nextEnd }],
      },
    });
  };

  const handleRemoveSlot = (dayKey: WorkingDayKey, index: number) => {
    const existing = value.days[dayKey] || [];
    onChange({
      ...value,
      days: {
        ...value.days,
        [dayKey]: existing.filter((_, idx) => idx !== index),
      },
    });
  };

  let statusDotColor = 'bg-green-500';
  let statusText =
    variant === 'choice'
      ? 'Right now, visitors who ask for a person wait for your team.'
      : 'Right now, a new conversation starts with your team.';

  if (!inWorkingHours) {
    if (variant === 'choice') {
      statusDotColor = 'bg-amber-500';
      statusText =
        'Right now, visitors who ask for a person leave a message for your team.';
    } else if (value.outsideHours === 'AI') {
      statusDotColor = 'bg-gray-400';
      statusText = 'Right now, a new conversation starts with the AI.';
    } else {
      statusDotColor = 'bg-amber-500';
      statusText =
        'Right now, a new conversation starts in Human mode with your away message.';
    }
  }

  return (
    <div className="bg-white mt-4 space-y-6 rounded-lg border border-gray-200 p-4 sm:p-5">
      {/* Time zone */}
      <div>
        <label
          htmlFor="working-hours-timezone"
          className="block text-sm font-medium text-gray-900"
        >
          Time zone
        </label>
        <select
          id="working-hours-timezone"
          value={value.timezone}
          onChange={(e) => onChange({ ...value, timezone: e.target.value })}
          className="block rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 sm:text-sm disabled:cursor-not-allowed disabled:bg-gray-50 w-full mt-1.5 sm:max-w-xs"
        >
          {!TIMEZONE_OPTIONS.includes(value.timezone) && (
            <option value={value.timezone}>
              {formatTimezoneOptionLabel(value.timezone)}
            </option>
          )}
          {TIMEZONE_OPTIONS.map((tz) => (
            <option key={tz} value={tz}>
              {formatTimezoneOptionLabel(tz)}
            </option>
          ))}
        </select>
        <p className="text-sm text-gray-500 mt-1.5" suppressHydrationWarning>
          It is {currentZoneTime} there now.
        </p>
      </div>

      {/* Working hours */}
      <div>
        <p className="text-sm font-medium text-gray-900">Working hours</p>
        <ul className="divide-gray-100 mt-2 divide-y">
          {WORKING_DAYS.map(({ key, label }) => {
            const slots = value.days[key] || [];
            const isOpen = slots.length > 0;
            return (
              <li
                key={key}
                className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-start"
              >
                <label className="flex w-36 shrink-0 items-center gap-2.5 text-sm text-gray-900 pt-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isOpen}
                    onChange={(e) => handleToggleDay(key, e.target.checked)}
                    className="h-4 w-4 text-blue-600 accent-blue-600 rounded border-gray-300 focus:ring-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                  {label}
                </label>

                {!isOpen ? (
                  <p className="text-sm text-gray-500 pt-1.5">Closed</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {slots.map((slot, idx) => (
                      <div
                        key={`${key}-${idx}`}
                        className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 sm:flex sm:flex-wrap"
                      >
                        <input
                          type="time"
                          aria-label={`${label} start`}
                          value={slot.start}
                          onChange={(e) =>
                            handleSlotChange(key, idx, 'start', e.target.value)
                          }
                          className="block rounded-md border border-gray-300 bg-white py-2 px-2.5 text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 sm:text-sm disabled:cursor-not-allowed disabled:bg-gray-50 w-full min-w-0 !text-sm sm:w-36 max-sm:[&::-webkit-calendar-picker-indicator]:hidden"
                        />
                        <span className="text-sm text-gray-500">to</span>
                        <input
                          type="time"
                          aria-label={`${label} end`}
                          value={slot.end}
                          onChange={(e) =>
                            handleSlotChange(key, idx, 'end', e.target.value)
                          }
                          className="block rounded-md border border-gray-300 bg-white py-2 px-2.5 text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 sm:text-sm disabled:cursor-not-allowed disabled:bg-gray-50 w-full min-w-0 !text-sm sm:w-36 max-sm:[&::-webkit-calendar-picker-indicator]:hidden"
                        />
                        <div className="flex items-center">
                          {idx === 0 ? (
                            <button
                              type="button"
                              onClick={() => handleAddSlot(key)}
                              disabled={slots.length >= 4}
                              aria-label={`Add more ${label} hours`}
                              title={`Add more ${label} hours`}
                              className="text-gray-400 rounded-md p-1 hover:bg-gray-100 hover:text-gray-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50 sm:p-1.5"
                            >
                              <Plus className="h-4 w-4" aria-hidden="true" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleRemoveSlot(key, idx)}
                              aria-label={`Remove ${label} hours`}
                              title={`Remove ${label} hours`}
                              className="text-gray-400 rounded-md p-1 hover:bg-gray-100 hover:text-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50 sm:p-1.5"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {/* Live message */}
      <div>
        <label
          htmlFor="working-hours-live"
          className="block text-sm font-medium text-gray-900"
        >
          When a visitor asks for a person during these hours
        </label>
        <textarea
          id="working-hours-live"
          rows={2}
          maxLength={2000}
          value={value.liveMessage ?? ''}
          onChange={(e) =>
            onChange({
              ...value,
              liveMessage: e.target.value ? e.target.value : null,
            })
          }
          className="block rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 placeholder:text-gray-400 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 sm:text-sm disabled:cursor-not-allowed disabled:bg-gray-50 w-full mt-1.5"
          placeholder="Thanks! Someone from our team will reply here shortly."
        />
        <p className="text-xs text-gray-500 mt-1.5">
          Your team is notified and the visitor waits in the chat. The website chat skips
          the talk-to-a-person confirmation and does not ask for an email. Leave it empty
          to use the text shown.
        </p>
      </div>

      {/* Outside working hours */}
      <fieldset>
        {variant === 'schedule' && (
          <>
            <legend className="text-sm font-medium text-gray-900">
              Outside working hours
            </legend>
            <div className="mt-2 space-y-3">
              <label className="flex items-start gap-3 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="working-hours-outside"
                  checked={value.outsideHours === 'AI'}
                  onChange={() => onChange({ ...value, outsideHours: 'AI' })}
                  className="h-4 w-4 text-blue-600 accent-blue-600 mt-0.5 border-gray-300 focus:ring-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                />
                <span>
                  <span className="font-medium text-gray-900">The AI answers</span>
                  <span className="block text-gray-500">
                    New conversations start in AI mode.
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-3 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="working-hours-outside"
                  checked={value.outsideHours === 'AGENT'}
                  onChange={() => onChange({ ...value, outsideHours: 'AGENT' })}
                  className="h-4 w-4 text-blue-600 accent-blue-600 mt-0.5 border-gray-300 focus:ring-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                />
                <span>
                  <span className="font-medium text-gray-900">
                    Your team answers later
                  </span>
                  <span className="block text-gray-500">
                    New conversations start in Human mode. The visitor gets your away
                    message once.
                  </span>
                </span>
              </label>
            </div>
          </>
        )}

        <div className={variant === 'schedule' ? 'mt-4' : ''}>
          <label
            htmlFor="working-hours-away"
            className="block text-sm font-medium text-gray-900"
          >
            Away message
          </label>
          <textarea
            id="working-hours-away"
            rows={3}
            maxLength={2000}
            value={value.awayMessage ?? ''}
            onChange={(e) =>
              onChange({
                ...value,
                awayMessage: e.target.value ? e.target.value : null,
              })
            }
            className="block rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 placeholder:text-gray-400 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 sm:text-sm disabled:cursor-not-allowed disabled:bg-gray-50 w-full mt-1.5"
            placeholder="Thanks for your message. Our team is offline right now and will get back to you during our working hours."
          />
          <p className="text-xs text-gray-500 mt-1.5">
            Sent when a new conversation starts outside your hours and your team answers
            later, and on WhatsApp and Messenger whenever a visitor asks for a person
            outside your hours. Your team cannot reply to Google Chat visitors in Google
            Chat, so do not promise a reply in the chat.
          </p>
        </div>
      </fieldset>

      <p className="flex items-center gap-2 text-sm text-gray-600" suppressHydrationWarning>
        <span
          aria-hidden="true"
          className={`h-2 w-2 shrink-0 rounded-full ${statusDotColor}`}
        />
        {statusText}
      </p>
    </div>
  );
}
