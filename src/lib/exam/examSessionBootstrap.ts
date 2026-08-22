import type { StudentExamQuestionsResponse } from "@/lib/api/studentExam";

const STORAGE_PREFIX = "limoo-exam-bootstrap:";

/**
 * پاسخ /start برای نمایش فوری صفحهٔ آزمون (optimistic UI).
 * مرجع قطعی زمان/سوالات همیشه درخواست تازهٔ /questions است؛
 * bootstrap فقط برای پر کردن اولیه تا جواب شبکه برسد استفاده می‌شود.
 */
const DEFAULT_MAX_AGE_MS = 60_000;

const memoryBootstrap = new Map<string, ExamBootstrapPayload>();

export type ExamBootstrapPayload = StudentExamQuestionsResponse & {
  alreadyStarted?: boolean;
  savedAt: number;
};

function storageKey(examUUID: string) {
  return `${STORAGE_PREFIX}${examUUID}`;
}

function isUsable(
  payload: ExamBootstrapPayload | null | undefined,
  maxAgeMs: number,
): payload is ExamBootstrapPayload {
  if (!payload) return false;
  if (!payload.exam || !payload.attempt) return false;
  if (!Array.isArray(payload.questions)) return false;
  if (!payload.attempt.uuid || !payload.attempt.deadlineAt) return false;
  if (typeof payload.savedAt !== "number") return false;
  return Date.now() - payload.savedAt <= maxAgeMs;
}

function readPayload(examUUID: string): ExamBootstrapPayload | null {
  let payload: ExamBootstrapPayload | null =
    memoryBootstrap.get(examUUID) || null;

  if (!payload && typeof window !== "undefined") {
    try {
      const raw = sessionStorage.getItem(storageKey(examUUID));
      payload = raw ? (JSON.parse(raw) as ExamBootstrapPayload) : null;
      if (payload) memoryBootstrap.set(examUUID, payload);
    } catch {
      payload = null;
    }
  }

  return payload;
}

export function saveExamBootstrap(
  examUUID: string,
  payload: StudentExamQuestionsResponse & { alreadyStarted?: boolean },
) {
  if (!examUUID) return;
  if (!payload?.exam || !payload?.attempt?.uuid) return;

  const data: ExamBootstrapPayload = { ...payload, savedAt: Date.now() };
  memoryBootstrap.set(examUUID, data);
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(storageKey(examUUID), JSON.stringify(data));
  } catch {
    // ignore quota / private mode
  }
}

/** فقط می‌خواند؛ پاک نمی‌کند (برای Strict Mode و optimistic UI) */
export function peekExamBootstrap(
  examUUID: string,
  options?: { attemptUUID?: string | null; maxAgeMs?: number },
): ExamBootstrapPayload | null {
  if (!examUUID) return null;
  const maxAgeMs = options?.maxAgeMs ?? DEFAULT_MAX_AGE_MS;
  const payload = readPayload(examUUID);
  if (!isUsable(payload, maxAgeMs)) {
    memoryBootstrap.delete(examUUID);
    return null;
  }
  if (options?.attemptUUID && payload.attempt?.uuid !== options.attemptUUID) {
    return null;
  }
  return payload;
}

/** @deprecated از peekExamBootstrap استفاده کنید؛ برای سازگاری نگه داشته شده */
export function takeExamBootstrap(
  examUUID: string,
  options?: { attemptUUID?: string | null; maxAgeMs?: number },
): ExamBootstrapPayload | null {
  return peekExamBootstrap(examUUID, options);
}

export function clearExamBootstrap(examUUID: string) {
  if (!examUUID) return;
  memoryBootstrap.delete(examUUID);
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(storageKey(examUUID));
  } catch {
    // ignore
  }
}
