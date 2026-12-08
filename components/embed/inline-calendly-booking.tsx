'using client';

import React, { useEffect, useState, useMemo } from 'react';
import { Calendar, Check, ChevronLeft, ChevronRight, Clock, ExternalLink, Globe, User, Mail, AlertCircle } from 'lucide-react';
import { ChatBookingCard } from '@/lib/types';

interface CalendlySlot {
  status: string;
  start_time: string;
  scheduling_url: string;
}

export interface InlineCalendlyBookingProps {
  agentId: string;
  bookingCard: ChatBookingCard;
  primaryColor: string;
  textColor: string;
  isDark: boolean;
  initialName?: string;
  initialEmail?: string;
  onBooked?: (leadData: { visitorName: string; visitorEmail: string; inquirySummary: string }) => void;
  onOpenInlineEmbed: (embedUrl: string, slotLabel?: string) => void;
  sealedSession?: string;
  previewEventTypeUri?: string;
  previewEventTypeName?: string;
  previewSchedulingUrl?: string;
}

export function InlineCalendlyBooking({
  agentId,
  bookingCard,
  primaryColor,
  textColor,
  isDark,
  initialName = '',
  initialEmail = '',
  onBooked,
  onOpenInlineEmbed,
  sealedSession,
  previewEventTypeUri,
  previewEventTypeName,
  previewSchedulingUrl,
}: InlineCalendlyBookingProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [slots, setSlots] = useState<CalendlySlot[]>([]);
  const [dayOffset, setDayOffset] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState<CalendlySlot | null>(null);

  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedDetails, setConfirmedDetails] = useState<{
    startTime: string;
    cancelUrl?: string;
    rescheduleUrl?: string;
    eventTypeName?: string;
  } | null>(null);

  const eventTypeName =
    bookingCard.eventTypeName ||
    previewEventTypeName ||
    'Appointment';
  const durationMinutes = bookingCard.eventTypeDuration || 30;

  useEffect(() => {
    let cancelled = false;
    const fetchSlots = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/widget/${encodeURIComponent(agentId)}/calendly/availability`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            days: 7,
            dayOffset,
            ...(sealedSession ? { sealedSession } : {}),
            ...(previewEventTypeUri ? { previewEventTypeUri } : {}),
            ...(previewEventTypeName ? { previewEventTypeName } : {}),
            ...(previewSchedulingUrl ? { previewSchedulingUrl } : {}),
          }),
        });
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          throw new Error(data?.error || 'Unable to fetch availability.');
        }
        const fetchedSlots = Array.isArray(data.slots) ? (data.slots as CalendlySlot[]) : [];
        setSlots(fetchedSlots);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Unable to load open time slots.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void fetchSlots();
    return () => {
      cancelled = true;
    };
  }, [dayOffset, agentId, sealedSession, previewEventTypeUri, previewEventTypeName, previewSchedulingUrl]);

  // Group slots by local date string
  const groupedSlots = useMemo(() => {
    const map = new Map<string, CalendlySlot[]>();
    for (const slot of slots) {
      try {
        const dt = new Date(slot.start_time);
        if (Number.isNaN(dt.getTime())) continue;
        const dateKey = dt.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        });
        const list = map.get(dateKey) || [];
        list.push(slot);
        map.set(dateKey, list);
      } catch {
        // Skip invalid slot dates
      }
    }
    return Array.from(map.entries());
  }, [slots]);

  const [manualDateKey, setManualDateKey] = useState<string>('');

  const activeDateKey = useMemo(() => {
    if (groupedSlots.length === 0) return '';
    if (manualDateKey && groupedSlots.some(([k]) => k === manualDateKey)) {
      return manualDateKey;
    }
    return groupedSlots[0][0];
  }, [groupedSlots, manualDateKey]);

  const activeDaySlots = useMemo(() => {
    if (!activeDateKey) return slots;
    return groupedSlots.find(([k]) => k === activeDateKey)?.[1] || slots;
  }, [groupedSlots, activeDateKey, slots]);

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot || submitting) return;

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    if (!cleanName || !cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please provide a valid name and email address.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      const res = await fetch(`/api/widget/${encodeURIComponent(agentId)}/calendly/book`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          startTimeIso: selectedSlot.start_time,
          timezone,
          slotSchedulingUrl: selectedSlot.scheduling_url || bookingCard.schedulingUrl,
          ...(sealedSession ? { sealedSession } : {}),
          ...(previewEventTypeUri ? { previewEventTypeUri } : {}),
          ...(previewEventTypeName ? { previewEventTypeName } : {}),
          ...(previewSchedulingUrl ? { previewSchedulingUrl } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Unable to complete booking.');
      }

      if (data.fallbackMode === 'inline_embed' || data.embedUrl) {
        const slotLabel = formatSlotTime(selectedSlot.start_time);
        onOpenInlineEmbed(data.embedUrl, slotLabel);
        return;
      }

      if (data.booked) {
        const details = {
          startTime: String(data.startTime || selectedSlot.start_time),
          cancelUrl: typeof data.cancelUrl === 'string' ? data.cancelUrl : undefined,
          rescheduleUrl: typeof data.rescheduleUrl === 'string' ? data.rescheduleUrl : undefined,
          eventTypeName: typeof data.eventTypeName === 'string' ? data.eventTypeName : eventTypeName,
        };
        setConfirmedDetails(details);
        if (onBooked && data.leadData) {
          onBooked(data.leadData);
        }
      } else if (bookingCard.schedulingUrl) {
        onOpenInlineEmbed(bookingCard.schedulingUrl);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed. Opening calendar...');
      if (bookingCard.schedulingUrl) {
        onOpenInlineEmbed(bookingCard.schedulingUrl);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const formatSlotTime = (iso: string): string => {
    try {
      const dt = new Date(iso);
      return dt.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const formatConfirmedTime = (iso: string): string => {
    try {
      const dt = new Date(iso);
      return dt.toLocaleString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  if (confirmedDetails) {
    return (
      <div
        className={`my-2 w-full max-w-sm overflow-hidden rounded-2xl border p-4 shadow-sm transition-all ${
          isDark ? 'bg-zinc-900 border-zinc-800 text-zinc-100' : 'bg-white border-zinc-200 text-zinc-900'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className="grid size-10 shrink-0 place-items-center rounded-xl text-white shadow-sm"
            style={{ backgroundColor: primaryColor }}
          >
            <Check className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-sm font-bold leading-tight">Appointment Booked!</h4>
            <p className={`text-xs mt-0.5 ${isDark ? 'text-zinc-400' : 'text-zinc-600'}`}>
              {confirmedDetails.eventTypeName} ({durationMinutes}m)
            </p>
          </div>
        </div>

        <div
          className={`mt-3 rounded-xl p-3 text-xs leading-relaxed ${
            isDark ? 'bg-zinc-800/80 text-zinc-200' : 'bg-zinc-50 text-zinc-800'
          }`}
        >
          <div className="flex items-center gap-2 font-semibold">
            <Calendar className="size-3.5 shrink-0 opacity-75" style={{ color: primaryColor }} />
            <span>{formatConfirmedTime(confirmedDetails.startTime)}</span>
          </div>
          <div className="mt-1 flex items-center gap-2 text-[11px] opacity-80">
            <Globe className="size-3 shrink-0" />
            <span>Confirmed via Calendly & recorded in leads</span>
          </div>
        </div>

        {(confirmedDetails.rescheduleUrl || confirmedDetails.cancelUrl) && (
          <div className="mt-3 flex items-center gap-2 text-xs font-semibold">
            {confirmedDetails.rescheduleUrl && (
              <a
                href={confirmedDetails.rescheduleUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
                style={{ color: primaryColor }}
              >
                Reschedule
              </a>
            )}
            {confirmedDetails.cancelUrl && (
              <>
                <span className="opacity-40">•</span>
                <a
                  href={confirmedDetails.cancelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-red-500 hover:underline"
                >
                  Cancel
                </a>
              </>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`my-2 w-full max-w-sm overflow-hidden rounded-2xl border p-4 shadow-sm transition-all ${
        isDark ? 'bg-zinc-900 border-zinc-800 text-zinc-100' : 'bg-white border-zinc-200 text-zinc-900'
      }`}
    >
      <div className="flex items-center justify-between border-b pb-3 border-zinc-200/60 dark:border-zinc-800">
        <div className="flex items-center gap-2.5">
          <div
            className="grid size-8 shrink-0 place-items-center rounded-lg text-white shadow-sm"
            style={{ backgroundColor: primaryColor }}
          >
            <Calendar className="size-4" />
          </div>
          <div>
            <h4 className="text-sm font-semibold leading-tight">{eventTypeName}</h4>
            <div className="flex items-center gap-2 text-[11px] opacity-75 mt-0.5">
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3" />
                {durationMinutes} min
              </span>
              <span>•</span>
              <span className="font-medium">Live availability</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenInlineEmbed(bookingCard.schedulingUrl)}
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ring-1 ring-inset transition-colors ${
            isDark
              ? 'bg-zinc-800 text-zinc-300 ring-zinc-700 hover:bg-zinc-700'
              : 'bg-zinc-50 text-zinc-700 ring-zinc-200 hover:bg-zinc-100'
          }`}
          title="Open full calendar view"
        >
          <span>Full View</span>
          <ExternalLink className="size-3 opacity-70" />
        </button>
      </div>

      {selectedSlot ? (
        <form onSubmit={handleConfirmBooking} className="mt-3.5 space-y-3">
          <div
            className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold ${
              isDark ? 'bg-zinc-800 text-zinc-200' : 'bg-zinc-100 text-zinc-800'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="size-3.5" style={{ color: primaryColor }} />
              {formatConfirmedTime(selectedSlot.start_time)}
            </span>
            <button
              type="button"
              onClick={() => setSelectedSlot(null)}
              className="text-[11px] font-medium underline opacity-75 hover:opacity-100"
            >
              Change time
            </button>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-lg bg-red-50 p-2.5 text-xs text-red-600 dark:bg-red-950/50 dark:text-red-300">
              <AlertCircle className="size-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-medium mb-1 opacity-80">Your Name</label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 size-4 opacity-40" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className={`w-full rounded-xl py-2 pl-9 pr-3 text-xs ring-1 ring-inset focus:ring-2 outline-none transition-all ${
                  isDark
                    ? 'bg-zinc-800 text-zinc-100 ring-zinc-700 placeholder:text-zinc-500'
                    : 'bg-white text-zinc-900 ring-zinc-200 placeholder:text-zinc-400'
                }`}
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium mb-1 opacity-80">Your Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 size-4 opacity-40" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jane@company.com"
                className={`w-full rounded-xl py-2 pl-9 pr-3 text-xs ring-1 ring-inset focus:ring-2 outline-none transition-all ${
                  isDark
                    ? 'bg-zinc-800 text-zinc-100 ring-zinc-700 placeholder:text-zinc-500'
                    : 'bg-white text-zinc-900 ring-zinc-200 placeholder:text-zinc-400'
                }`}
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={submitting}
              style={{ backgroundColor: primaryColor, color: textColor }}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold shadow-sm transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {submitting ? 'Confirming...' : 'Confirm Booking'}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => setSelectedSlot(null)}
              className={`rounded-xl px-3 py-2.5 text-xs font-medium ring-1 ring-inset transition-colors ${
                isDark ? 'bg-zinc-800 text-zinc-300 ring-zinc-700' : 'bg-white text-zinc-700 ring-zinc-200'
              }`}
            >
              Back
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-3.5 space-y-3">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div
                className="size-6 animate-spin rounded-full border-2 border-solid border-current border-t-transparent"
                style={{ color: primaryColor }}
              />
              <p className="text-xs opacity-70 mt-2">Checking open slots...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <p className="text-xs text-red-500 mb-3">{error}</p>
              <button
                type="button"
                onClick={() => onOpenInlineEmbed(bookingCard.schedulingUrl)}
                style={{ backgroundColor: primaryColor, color: textColor }}
                className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold shadow-sm"
              >
                <span>Open Calendar View</span>
                <ExternalLink className="size-3" />
              </button>
            </div>
          ) : groupedSlots.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <p className="text-xs opacity-75 mb-3">No open time slots found in this range.</p>
              <div className="flex items-center gap-2">
                {dayOffset > 0 && (
                  <button
                    type="button"
                    onClick={() => setDayOffset((prev) => Math.max(0, prev - 7))}
                    className="rounded-lg px-2.5 py-1 text-xs font-medium ring-1 ring-inset"
                  >
                    Previous Week
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDayOffset((prev) => prev + 7)}
                  style={{ backgroundColor: primaryColor, color: textColor }}
                  className="rounded-lg px-3 py-1 text-xs font-semibold"
                >
                  Next Week
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Day selection header */}
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  disabled={dayOffset <= 0}
                  onClick={() => setDayOffset((prev) => Math.max(0, prev - 7))}
                  className={`rounded-lg p-1 text-xs ring-1 ring-inset transition-opacity disabled:opacity-30 ${
                    isDark ? 'bg-zinc-800 ring-zinc-700 text-zinc-200' : 'bg-zinc-50 ring-zinc-200 text-zinc-700'
                  }`}
                  aria-label="Previous days"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <div className="flex gap-1 overflow-x-auto px-1 py-0.5 no-scrollbar">
                  {groupedSlots.map(([dateKey]) => {
                    const isActive = activeDateKey === dateKey;
                    return (
                      <button
                        key={dateKey}
                        type="button"
                        onClick={() => setManualDateKey(dateKey)}
                        style={isActive ? { backgroundColor: primaryColor, color: textColor } : undefined}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                          isActive
                            ? ''
                            : isDark
                              ? 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
                              : 'bg-zinc-100 text-zinc-600 hover:text-zinc-900'
                        }`}
                      >
                        {dateKey}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setDayOffset((prev) => prev + 7)}
                  className={`rounded-lg p-1 text-xs ring-1 ring-inset transition-colors ${
                    isDark ? 'bg-zinc-800 ring-zinc-700 text-zinc-200' : 'bg-zinc-50 ring-zinc-200 text-zinc-700'
                  }`}
                  aria-label="Next days"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>

              {/* Slots grid */}
              <div className="max-h-48 overflow-y-auto pr-1">
                <div className="grid grid-cols-3 gap-2">
                  {activeDaySlots.map((slot) => (
                    <button
                      key={slot.start_time}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      style={{
                        borderColor: primaryColor,
                      }}
                      className={`group relative rounded-xl px-2 py-2 text-center text-xs font-semibold tabular-nums ring-1 ring-inset transition-all hover:shadow-sm ${
                        isDark
                          ? 'bg-zinc-800/80 text-zinc-200 ring-zinc-700 hover:bg-zinc-800 hover:ring-2'
                          : 'bg-zinc-50 text-zinc-800 ring-zinc-200 hover:bg-white hover:ring-2'
                      }`}
                    >
                      {formatSlotTime(slot.start_time)}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
