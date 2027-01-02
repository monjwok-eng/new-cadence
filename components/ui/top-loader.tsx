'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

export function TopLoader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);

  const activeRef = useRef(false);
  const startedAtRef = useRef<number | null>(null);
  const rafOuterRef = useRef<number | null>(null);
  const rafInnerRef = useRef<number | null>(null);
  const trickleTimerRef = useRef<number | null>(null);
  const minFinishTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (rafOuterRef.current !== null) {
      window.cancelAnimationFrame(rafOuterRef.current);
      rafOuterRef.current = null;
    }
    if (rafInnerRef.current !== null) {
      window.cancelAnimationFrame(rafInnerRef.current);
      rafInnerRef.current = null;
    }
    if (trickleTimerRef.current !== null) {
      window.clearInterval(trickleTimerRef.current);
      trickleTimerRef.current = null;
    }
    if (minFinishTimerRef.current !== null) {
      window.clearTimeout(minFinishTimerRef.current);
      minFinishTimerRef.current = null;
    }
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, []);

  const finishNow = useCallback(() => {
    activeRef.current = false;
    startedAtRef.current = null;
    clearTimers();
    setProgress(100);
    fadeTimerRef.current = window.setTimeout(() => {
      setFading(true);
    }, 240);
    hideTimerRef.current = window.setTimeout(() => {
      setVisible(false);
      setFading(false);
      setProgress(0);
    }, 460);
  }, [clearTimers]);

  const done = useCallback(() => {
    if (!activeRef.current) return;
    if (minFinishTimerRef.current !== null) return;
    const minVisibleMs = 460;
    const elapsed =
      startedAtRef.current !== null ? Date.now() - startedAtRef.current : minVisibleMs;
    const remaining = Math.max(0, minVisibleMs - elapsed);
    if (remaining === 0) {
      finishNow();
      return;
    }
    minFinishTimerRef.current = window.setTimeout(() => {
      minFinishTimerRef.current = null;
      finishNow();
    }, remaining);
  }, [finishNow]);

  const start = useCallback(() => {
    clearTimers();
    activeRef.current = true;
    startedAtRef.current = Date.now();
    setFading(false);
    setVisible(true);
    setProgress(0);

    rafOuterRef.current = window.requestAnimationFrame(() => {
      rafOuterRef.current = null;
      rafInnerRef.current = window.requestAnimationFrame(() => {
        rafInnerRef.current = null;
        if (!activeRef.current) return;
        setProgress(26);
      });
    });

    trickleTimerRef.current = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) return prev;
        const step = prev < 50 ? 12 : prev < 75 ? 7 : 3;
        return Math.min(90, prev + step);
      });
    }, 240);

    safetyTimerRef.current = window.setTimeout(() => {
      finishNow();
    }, 8000);
  }, [clearTimers, finishNow]);

  const routeKey = `${pathname}?${searchParams?.toString() ?? ''}`;
  const prevRouteRef = useRef(routeKey);

  useEffect(() => {
    if (prevRouteRef.current !== routeKey) {
      prevRouteRef.current = routeKey;
      done();
    }
  }, [routeKey, done]);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== '_self') return;
      if (anchor.hasAttribute('download')) return;

      const rawHref = anchor.getAttribute('href');
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
        return;
      }

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (url.origin !== window.location.origin) return;

      const nextKey = `${url.pathname}${url.search}`;
      const currentKey = `${window.location.pathname}${window.location.search}`;
      if (nextKey === currentKey) return;

      start();
    };

    const handlePopState = () => {
      start();
    };

    document.addEventListener('click', handleClick, true);
    window.addEventListener('popstate', handlePopState);
    return () => {
      document.removeEventListener('click', handleClick, true);
      window.removeEventListener('popstate', handlePopState);
      clearTimers();
    };
  }, [start, clearTimers]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[9999] h-[3px]"
    >
      <div
        className="h-full bg-blue-600 shadow-[0_0_8px_rgba(37,99,235,0.65)]"
        style={{
          width: `${progress}%`,
          opacity: fading ? 0 : 1,
          transition: fading
            ? 'width 200ms ease-out, opacity 220ms ease-out'
            : progress === 0
              ? 'none'
              : progress === 100
                ? 'width 240ms cubic-bezier(0.22, 1, 0.36, 1)'
                : 'width 320ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
    </div>
  );
}
