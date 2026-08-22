"use client";

import { useMemo, useRef } from "react";

/**
 * ساعت مرجع آزمون.
 *
 * زمان از روی serverTime سرور تنظیم می‌شود و بین دو همگام‌سازی با ساعت
 * یکنواخت (performance.now) جلو می‌رود، نه با Date.now. به این ترتیب تغییر
 * ساعت سیستم، خواب/بیدارشدن سیستم یا اختلاف ساعت مرورگر با سرور باعث نمی‌شود
 * تایمر ناگهان بپرد و آزمون بی‌دلیل «تمام‌شده» اعلام شود.
 */
export type ServerClock = {
  /** با serverTime پاسخ سرور همگام می‌شود */
  sync: (serverTime?: string | null) => void;
  /** زمان فعلی سرور بر حسب میلی‌ثانیه */
  now: () => number;
  /** آیا حداقل یک‌بار با سرور همگام شده است */
  isSynced: () => boolean;
};

function monotonicNow() {
  if (typeof performance !== "undefined" && typeof performance.now === "function") {
    return performance.now();
  }
  return Date.now();
}

export function useServerClock(): ServerClock {
  const serverMsAtSyncRef = useRef<number | null>(null);
  const monotonicAtSyncRef = useRef(0);

  // آبجکت برگشتی باید بین رندرها پایدار بماند؛ در غیر این صورت هر dependencyای
  // که به clock وابسته است در هر رندر عوض می‌شود و useEffectها وارد حلقه می‌شوند.
  return useMemo<ServerClock>(
    () => ({
      sync(serverTime?: string | null) {
        if (!serverTime) return;
        const serverMs = new Date(serverTime).getTime();
        if (Number.isNaN(serverMs)) return;
        serverMsAtSyncRef.current = serverMs;
        monotonicAtSyncRef.current = monotonicNow();
      },
      now() {
        const base = serverMsAtSyncRef.current;
        if (base === null) return Date.now();
        return base + (monotonicNow() - monotonicAtSyncRef.current);
      },
      isSynced() {
        return serverMsAtSyncRef.current !== null;
      },
    }),
    [],
  );
}

export function remainingSecondsUntil(
  deadlineAt: string | null | undefined,
  nowMs: number,
): number | null {
  if (!deadlineAt) return null;
  const deadlineMs = new Date(deadlineAt).getTime();
  if (Number.isNaN(deadlineMs)) return null;
  return Math.max(0, Math.floor((deadlineMs - nowMs) / 1000));
}

/**
 * اگر serverTime در پاسخ نبود، از deadline و remainingSeconds سرور
 * زمان مرجع را بازسازی می‌کند تا ساعت محلی نتواند تایمر را صفر کند.
 */
export function inferServerTimeIso(
  deadlineAt: string | null | undefined,
  remainingSeconds: number | null | undefined,
): string | null {
  if (!deadlineAt || typeof remainingSeconds !== "number") return null;
  const deadlineMs = new Date(deadlineAt).getTime();
  if (Number.isNaN(deadlineMs)) return null;
  return new Date(deadlineMs - Math.max(0, remainingSeconds) * 1000).toISOString();
}
