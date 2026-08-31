import { EXAM_STATUSES, type ExamStoredStatus } from "@/lib/exam/statuses";

export { EXAM_STATUSES, type ExamStoredStatus };

export type ExamLifecyclePhase =
  | "draft"
  | "not-held"
  | "in-progress"
  | "held";

export type ExamTimeBounds = {
  startDateUTC?: string | null;
  endDateUTC?: string | null;
};

function toValidDate(value?: string | null): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * وضعیت نمایشی آزمون بر اساس مهلت ورود (start/end UTC).
 * اگر تاریخ‌ها موجود نباشند، وضعیت ذخیره‌شده استفاده می‌شود.
 */
export function resolveExamLifecyclePhase(
  bounds: ExamTimeBounds,
  storedStatus?: string | null,
  now: Date = new Date(),
): ExamLifecyclePhase {
  const start = toValidDate(bounds.startDateUTC);
  const end = toValidDate(bounds.endDateUTC);
  const nowMs = now.getTime();

  if (end && nowMs >= end.getTime()) {
    return "held";
  }

  if (start && nowMs >= start.getTime() && (!end || nowMs < end.getTime())) {
    return "in-progress";
  }

  const normalized = (storedStatus || "").trim();
  if (
    normalized === "held" ||
    normalized === "برگزار شده"
  ) {
    return "held";
  }
  if (
    normalized === "draft" ||
    normalized === "پیش نویس" ||
    normalized === "پیش‌نویس"
  ) {
    return "draft";
  }
  if (
    normalized === "in-progress" ||
    normalized === "در حال برگزاری"
  ) {
    return "in-progress";
  }

  return "not-held";
}

/** فعلاً برای تست false — قبل از production به true تغییر دهید. */
const EXAM_LOCK_ENABLED = false;

/** فقط آزمون منقضی‌شده (برگزار شده) قفل است؛ در حال برگزاری قابل ویرایش می‌ماند. */
export function isExamLocked(
  bounds: ExamTimeBounds,
  storedStatus?: string | null,
  now: Date = new Date(),
): boolean {
  if (!EXAM_LOCK_ENABLED) return false;
  const phase = resolveExamLifecyclePhase(bounds, storedStatus, now);
  return phase === "held";
}

export function getExamLifecycleLabel(phase: ExamLifecyclePhase): string {
  switch (phase) {
    case "in-progress":
      return "در حال برگزاری";
    case "held":
      return "برگزار شده";
    case "not-held":
      return "در انتظار برگزاری";
    case "draft":
      return "پیش نویس";
    default:
      return "";
  }
}

/** وضعیت قابل انتخاب در فرم ویرایش — از فاز چرخه عمر یا مقدار ذخیره‌شده */
export function resolveEditableExamStatus(
  bounds: ExamTimeBounds,
  storedStatus?: string | null,
  now: Date = new Date(),
): ExamStoredStatus {
  const phase = resolveExamLifecyclePhase(bounds, storedStatus, now);
  const label = getExamLifecycleLabel(phase);

  if ((EXAM_STATUSES as readonly string[]).includes(label)) {
    return label as ExamStoredStatus;
  }

  if (
    storedStatus &&
    (EXAM_STATUSES as readonly string[]).includes(storedStatus)
  ) {
    return storedStatus as ExamStoredStatus;
  }

  return "پیش نویس";
}

export function getExamLifecycleStyles(phase: ExamLifecyclePhase): string {
  switch (phase) {
    case "in-progress":
      return "bg-sky-50 text-sky-700 ring-sky-200";
    case "held":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
    case "not-held":
      return "bg-amber-50 text-amber-700 ring-amber-200";
    case "draft":
      return "bg-slate-100 text-slate-600 ring-slate-200";
    default:
      return "bg-slate-100 text-slate-600 ring-slate-200";
  }
}
