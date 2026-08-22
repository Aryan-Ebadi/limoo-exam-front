"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import type { ExamBookletWindow } from "@/store/slices/examSlice";

const WARNING_THRESHOLDS = [300, 120, 60] as const;

export type BookletWindow = {
  index: number;
  uuid: string;
  title: string;
  duration: number;
  startsAtMs: number;
  endsAtMs: number;
  remainingSeconds: number;
  durationSeconds: number;
  isExpired: boolean;
  isCurrent: boolean;
  isUpcoming: boolean;
};

export type BookletTimelineState = {
  currentIndex: number;
  current: BookletWindow | null;
  windows: BookletWindow[];
  bookletRemainingSeconds: number;
  bookletProgress: number;
};

const EMPTY_TIMELINE: BookletTimelineState = {
  currentIndex: 0,
  current: null,
  windows: [],
  bookletRemainingSeconds: 0,
  bookletProgress: 0,
};

function buildTimeline(
  serverWindows: ExamBookletWindow[],
  nowMs: number,
): BookletTimelineState {
  const raw = [...serverWindows]
    .sort((a, b) => (a.order || 0) - (b.order || 0))
    .map((window, index) => {
      const startsAtMs = new Date(window.startsAt).getTime();
      const endsAtMs = new Date(window.endsAt).getTime();
      const durationSeconds =
        window.durationSeconds > 0
          ? window.durationSeconds
          : Math.max(0, Math.round((endsAtMs - startsAtMs) / 1000));

      return {
        index,
        uuid: window.uuid,
        title: window.title || `دفترچه ${index + 1}`,
        duration: Math.round(durationSeconds / 60),
        startsAtMs,
        endsAtMs,
        durationSeconds,
        remainingSeconds: Math.max(0, Math.floor((endsAtMs - nowMs) / 1000)),
      };
    })
    .filter((w) => !Number.isNaN(w.startsAtMs) && !Number.isNaN(w.endsAtMs));

  if (!raw.length) return EMPTY_TIMELINE;

  let currentIndex = raw.findIndex((w) => nowMs < w.endsAtMs);
  if (currentIndex < 0) currentIndex = raw.length - 1;

  const windows: BookletWindow[] = raw.map((w, i) => ({
    ...w,
    isExpired: i < currentIndex,
    isCurrent: i === currentIndex,
    isUpcoming: i > currentIndex,
  }));

  const current = windows[currentIndex] || null;
  const bookletRemainingSeconds = current?.remainingSeconds ?? 0;
  const bookletProgress =
    current && current.durationSeconds > 0
      ? Math.min(
          100,
          Math.max(0, (bookletRemainingSeconds / current.durationSeconds) * 100),
        )
      : 0;

  return {
    currentIndex,
    current,
    windows,
    bookletRemainingSeconds,
    bookletProgress,
  };
}

/**
 * پنجره‌های دفترچه را سرور تعیین می‌کند (از روی برنامهٔ منجمدشدهٔ همان attempt)
 * و اینجا فقط شمارش معکوس آن‌ها نمایش داده می‌شود.
 */
export function useBookletTimeline({
  enabled,
  windows,
  getServerNowMs,
}: {
  enabled: boolean;
  windows: ExamBookletWindow[];
  getServerNowMs: () => number;
}): BookletTimelineState {
  const [tick, setTick] = useState(0);
  const warnedRef = useRef<Record<string, Set<number>>>({});
  const prevIndexRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled || windows.length === 0) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [enabled, windows.length]);

  const timeline = useMemo((): BookletTimelineState => {
    if (!enabled || windows.length === 0) return EMPTY_TIMELINE;
    void tick;
    return buildTimeline(windows, getServerNowMs());
  }, [enabled, windows, getServerNowMs, tick]);

  useEffect(() => {
    if (!enabled || !timeline.current) return;

    const { current, currentIndex, bookletRemainingSeconds } = timeline;
    const key = current.uuid;

    if (!warnedRef.current[key]) {
      warnedRef.current[key] = new Set();
    }

    for (const threshold of WARNING_THRESHOLDS) {
      if (
        bookletRemainingSeconds > 0 &&
        bookletRemainingSeconds <= threshold &&
        !warnedRef.current[key].has(threshold)
      ) {
        warnedRef.current[key].add(threshold);
        const minutes = threshold / 60;
        toast(
          `تنها ${minutes} دقیقه تا پایان دفترچه «${current.title}» باقی مانده است`,
          { icon: "⚠️", duration: 4000 },
        );
      }
    }

    if (prevIndexRef.current !== null && currentIndex > prevIndexRef.current) {
      toast.success(`ورود به دفترچه بعدی: ${current.title}`, {
        duration: 4000,
      });
    }

    prevIndexRef.current = currentIndex;
  }, [enabled, timeline]);

  return timeline;
}
