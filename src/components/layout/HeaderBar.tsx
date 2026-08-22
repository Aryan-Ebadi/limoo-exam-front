"use client";

import { useAppSelector } from "@/hooks/useRedux";
import { useMemo } from "react";
import ExamHeaderNav, {
  type ExamHeaderNavProps,
} from "@/components/exam/ExamHeaderNav";

function formatTime(seconds: number) {
  const safe = Math.max(0, seconds);
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return [hours, mins, secs]
      .map((n) => n.toString().padStart(2, "0"))
      .join(":");
  }
  return `${mins.toString().padStart(2, "0")}:${secs
    .toString()
    .padStart(2, "0")}`;
}

export default function HeaderBar({
  onShowQuestions,
  onEndExam,
  nav,
}: {
  onShowQuestions: () => void;
  onEndExam: () => void;
  nav?: ExamHeaderNavProps | null;
}) {
  const exam = useAppSelector((state) => state.exam);

  const progress = useMemo(() => {
    if (!exam.initialTime || exam.initialTime <= 0) return 0;
    return Math.min(
      100,
      Math.max(0, (exam.timeLeft / exam.initialTime) * 100),
    );
  }, [exam.initialTime, exam.timeLeft]);

  const isCritical = exam.timeLeft > 0 && exam.timeLeft <= 300;
  const isUrgent = exam.timeLeft > 0 && exam.timeLeft <= 60;

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-2 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-slate-900 sm:text-base">
              {exam.examName || "آزمون"}
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
              <span className="truncate font-medium text-slate-700">
                {exam.studentName || "—"}
              </span>
              <span className="hidden h-1 w-1 rounded-full bg-slate-300 sm:inline-block" />
              <span className="font-medium text-slate-600">{exam.examDate}</span>
            </div>
          </div>

          <div className="flex w-fit flex-col items-stretch gap-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[10px] font-medium text-slate-400">زمان</span>
              <span
                className={`font-mono text-lg font-bold tracking-wide tabular-nums sm:text-xl ${
                  isUrgent
                    ? "animate-pulse text-red-600"
                    : isCritical
                      ? "text-amber-600"
                      : "text-slate-900"
                }`}
              >
                {formatTime(exam.timeLeft)}
              </span>
            </div>
            <div
              className="h-1 w-full overflow-hidden rounded-full bg-slate-100"
              dir="ltr"
              role="progressbar"
              aria-valuenow={Math.round(progress)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="پیشرفت زمان باقی‌مانده آزمون"
            >
              <div
                className={`h-full max-w-full rounded-full transition-[width,background-color] duration-1000 ease-linear ${
                  isUrgent
                    ? "bg-red-500"
                    : isCritical
                      ? "bg-amber-500"
                      : "bg-primary"
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={onShowQuestions}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 sm:px-3 sm:text-xs cursor-pointer"
            >
              نگاه کلی به سوالات
            </button>
            <button
              type="button"
              onClick={onEndExam}
              className="rounded-lg bg-red-600 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-red-700 sm:px-3 sm:text-xs cursor-pointer"
            >
              پایان آزمون
            </button>
          </div>
        </div>

        {nav ? (
          <div className="border-t border-slate-100 pt-2">
            <ExamHeaderNav {...nav} />
          </div>
        ) : null}
      </div>
    </header>
  );
}
