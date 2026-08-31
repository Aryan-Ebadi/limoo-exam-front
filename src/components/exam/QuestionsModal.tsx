"use client";

import { useState } from "react";
import { useAppSelector } from "@/hooks/useRedux";
import {
  QuestionStatus,
  type Subject,
} from "@/store/slices/examSlice";
import { EXAM_ANSWER_FLAG_LABELS } from "@/lib/exam/answerLabels";

interface QuestionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onQuestionClick: (questionId: number, subjectName: string) => void;
  subjects?: Subject[];
  /** حالت پایان آزمون: همان نگاه کلی + هشدار و دکمه‌های تایید */
  mode?: "overview" | "endExam";
  onConfirmEnd?: () => Promise<void> | void;
}

export default function QuestionsModal({
  isOpen,
  onClose,
  onQuestionClick,
  subjects,
  mode = "overview",
  onConfirmEnd,
}: QuestionsModalProps) {
  const exam = useAppSelector((state) => state.exam);
  const displaySubjects = subjects ?? exam.subjects;
  const [submitting, setSubmitting] = useState(false);
  const isEndExam = mode === "endExam";

  if (!isOpen) return null;

  const getStatusColor = (status: QuestionStatus, hasAnswer: boolean) => {
    if (hasAnswer || status === "answered") {
      return "bg-green-100 border-green-300 text-green-800";
    }
    if (status === "doubtful") {
      return "bg-yellow-100 border-yellow-300 text-yellow-800";
    }
    if (status === "skipped") {
      return "bg-orange-100 border-orange-300 text-orange-600";
    }
    return "bg-white border-gray-200 text-gray-700";
  };

  const getFlagCornerClass = (status: QuestionStatus, hasAnswer: boolean) => {
    if (!hasAnswer && status !== "answered") return null;
    if (status === "doubtful") return "border-t-yellow-400";
    if (status === "skipped") return "border-t-orange-400";
    return null;
  };

  const totalQuestions = displaySubjects.reduce(
    (sum, subject) => sum + subject.questions.length,
    0,
  );

  const handleConfirm = async () => {
    if (!onConfirmEnd || submitting) return;
    setSubmitting(true);
    try {
      await onConfirmEnd();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-3 sm:p-4 backdrop-blur-[2px]"
      onClick={submitting ? undefined : onClose}
      role="presentation"
    >
      <div
        className="flex w-full max-w-2xl max-h-[min(88vh,720px)] flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xl shadow-slate-900/10"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="questions-overview-title"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h2
              id="questions-overview-title"
              className="text-base font-bold text-slate-900 sm:text-lg"
            >
              نگاه کلی به سوالات
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {totalQuestions.toLocaleString("fa-IR")} سوال · برای رفتن به سوال،
              روی شماره بزنید
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 cursor-pointer disabled:opacity-50"
            aria-label="بستن"
          >
            <span className="text-xl leading-none">×</span>
          </button>
        </div>

        <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-2.5 sm:px-5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] sm:text-xs">
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded border-2 border-green-300 bg-green-100" />
              <span className="text-green-800">{EXAM_ANSWER_FLAG_LABELS.answered}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded border-2 border-yellow-300 bg-yellow-100" />
              <span className="text-yellow-800">{EXAM_ANSWER_FLAG_LABELS.doubtful}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded border-2 border-orange-300 bg-orange-100" />
              <span className="text-orange-600">{EXAM_ANSWER_FLAG_LABELS.skipped}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded border-2 border-gray-300 bg-white" />
              <span className="text-gray-700">{EXAM_ANSWER_FLAG_LABELS.unanswered}</span>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 sm:px-5 sm:py-4">
          {displaySubjects.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              سوالی برای نمایش وجود ندارد
            </p>
          ) : (
            <div className="space-y-4">
              {displaySubjects.map((subject) => (
                <section key={subject.name}>
                  <div className="mb-2 flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-800">
                      {subject.name}
                    </h3>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                      {subject.questions.length.toLocaleString("fa-IR")}
                    </span>
                    <div className="h-px flex-1 bg-slate-100" />
                  </div>

                  <div className="grid grid-cols-10 gap-1 sm:grid-cols-12 md:grid-cols-[repeat(14,minmax(0,1fr))]">
                    {subject.questions.map((question) => {
                      const status = exam.questionStatuses[question.id] || null;
                      const hasAnswer = !!exam.answers[question.id];
                      const colorClass = getStatusColor(status, hasAnswer);
                      const flagCorner = getFlagCornerClass(status, hasAnswer);

                      return (
                        <button
                          key={question.id}
                          type="button"
                          disabled={submitting}
                          onClick={() => {
                            onQuestionClick(question.id, subject.name);
                            onClose();
                          }}
                          title={`سوال ${question.id}`}
                          className={`relative flex aspect-square w-full max-h-8 items-center justify-center overflow-hidden rounded-md border text-[10px] font-bold tabular-nums transition hover:scale-105 hover:shadow-sm cursor-pointer sm:max-h-9 sm:text-[11px] disabled:opacity-60 ${colorClass}`}
                        >
                          {flagCorner ? (
                            <span
                              aria-hidden
                              className={`pointer-events-none absolute top-0 left-0 h-0 w-0 border-t-[16px] border-r-[16px] border-r-transparent sm:border-t-[18px] sm:border-r-[18px] ${flagCorner}`}
                            />
                          ) : null}
                          {question.id}
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3 border-t border-slate-100 bg-white px-4 py-3 sm:px-5">
          {isEndExam ? (
            <>
              <p className="text-sm leading-7 text-slate-700">
                قبل از اتمام آزمون وضعیت پاسخ‌دهی به سوالات را بررسی کنید. بعد از
                پایان آزمون قادر به بازگشت به آزمون نخواهید بود.
              </p>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={submitting}
                  className="cursor-pointer rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
                >
                  {submitting ? "در حال ثبت…" : "تایید و پایان آزمون"}
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 cursor-pointer"
            >
              بستن
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
