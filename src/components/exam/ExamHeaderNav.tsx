"use client";

import type { BookletWindow } from "@/hooks/useBookletTimeline";

function formatTime(seconds: number) {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins.toString().padStart(2, "0")}:${secs
    .toString()
    .padStart(2, "0")}`;
}

type LessonNavProps = {
  mode: "lesson";
  lessons: string[];
  selectedLesson: string | null;
  onSelectLesson: (lesson: string) => void;
};

type BookletNavProps = {
  mode: "booklet";
  windows: BookletWindow[];
  bookletRemainingSeconds: number;
  bookletProgress: number;
};

export type ExamHeaderNavProps = LessonNavProps | BookletNavProps;

export default function ExamHeaderNav(props: ExamHeaderNavProps) {
  if (props.mode === "lesson") {
    if (props.lessons.length === 0) return null;

    return (
      <div className="flex gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {props.lessons.map((lesson) => {
          const active = props.selectedLesson === lesson;
          return (
            <button
              key={lesson}
              type="button"
              onClick={() => props.onSelectLesson(lesson)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                active
                  ? "bg-primary text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {lesson}
            </button>
          );
        })}
      </div>
    );
  }

  if (props.windows.length === 0) return null;

  return (
    <div className="flex gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {props.windows.map((window) => {
        if (window.isExpired) {
          return (
            <div
              key={window.uuid}
              className="shrink-0 rounded-lg border border-slate-100 bg-slate-50 px-3 py-1.5 opacity-45"
              aria-disabled
            >
              <span className="text-xs font-medium text-slate-400 line-through">
                {window.title}
              </span>
            </div>
          );
        }

        if (window.isCurrent) {
          const urgent =
            props.bookletRemainingSeconds > 0 &&
            props.bookletRemainingSeconds <= 60;
          const critical =
            props.bookletRemainingSeconds > 0 &&
            props.bookletRemainingSeconds <= 120;

          return (
            <div
              key={window.uuid}
              className="min-w-[140px] shrink-0 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-bold text-emerald-700">
                  {window.title}
                </span>
                <span
                  className={`font-mono text-[11px] font-bold tabular-nums ${
                    urgent
                      ? "animate-pulse text-red-600"
                      : critical
                        ? "text-amber-600"
                        : "text-emerald-700"
                  }`}
                >
                  {formatTime(props.bookletRemainingSeconds)}
                </span>
              </div>
              <div
                className="mt-1 h-1 w-full overflow-hidden rounded-full bg-emerald-100"
                dir="ltr"
              >
                <div
                  className={`h-full max-w-full rounded-full transition-[width] duration-1000 ease-linear ${
                    urgent
                      ? "bg-red-500"
                      : critical
                        ? "bg-amber-500"
                        : "bg-emerald-500"
                  }`}
                  style={{ width: `${props.bookletProgress}%` }}
                />
              </div>
            </div>
          );
        }

        return (
          <div
            key={window.uuid}
            className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5"
            aria-disabled
          >
            <span className="text-xs font-medium text-slate-500">
              {window.title}
            </span>
          </div>
        );
      })}
    </div>
  );
}
