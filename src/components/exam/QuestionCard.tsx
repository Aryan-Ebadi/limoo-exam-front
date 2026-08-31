"use client";

import { useMemo, useState } from "react";
import { Question } from "@/types/exam";
import { QuestionStatus } from "@/store/slices/examSlice";
import ClockIcon from "../icons/clock/ClockIcon";
import ExclamationMarkIcon from "../icons/exclamationMark/ExclamationMarkIcon";
import QuestionImageLightbox from "./QuestionImageLightbox";
import { EXAM_ANSWER_FLAG_LABELS } from "@/lib/exam/answerLabels";

interface QuestionCardProps {
  question: Question;
  answer: string | null;
  status: QuestionStatus;
  onAnswer: (val: string | null) => void;
  onStatusChange: (status: QuestionStatus) => void;
}

export default function QuestionCard({
  question,
  answer,
  status,
  onAnswer,
  onStatusChange,
}: QuestionCardProps) {
  const [deletedOptions, setDeletedOptions] = useState<Record<string, boolean>>(
    {}
  );
  const [imageOpen, setImageOpen] = useState(false);

  const hasAnswer = !!answer;

  const badges = useMemo(() => {
    const items: Array<{
      key: string;
      label: string;
      className: string;
    }> = [];

    if (hasAnswer || status === "answered") {
      items.push({
        key: "answered",
        label: EXAM_ANSWER_FLAG_LABELS.answered,
        className: "bg-green-100 text-green-700",
      });
    }
    if (status === "doubtful") {
      items.push({
        key: "doubtful",
        label: EXAM_ANSWER_FLAG_LABELS.doubtful,
        className: "bg-yellow-100 text-yellow-700",
      });
    }
    if (status === "skipped") {
      items.push({
        key: "skipped",
        label: EXAM_ANSWER_FLAG_LABELS.skipped,
        className: "bg-orange-100 text-orange-700",
      });
    }

    return items;
  }, [hasAnswer, status]);

  const toggleDelete = (opt: string) => {
    setDeletedOptions((prev) => {
      const updated = { ...prev, [opt]: !prev[opt] };

      if (updated[opt] && answer === opt) {
        onAnswer(null);
      }
      return updated;
    });
  };

  const handleSelect = (opt: string) => {
    if (deletedOptions[opt]) return;
    // انتخاب/لغو پاسخ فقط answer را عوض می‌کند؛ برچسب‌ها جدا می‌مانند
    if (answer === opt) {
      onAnswer(null);
    } else {
      onAnswer(opt);
    }
  };

  const toggleFlag = (flag: "doubtful" | "skipped") => {
    onStatusChange(status === flag ? null : flag);
  };

  return (
    <div
      className="mb-6 select-none rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.08)] ring-1 ring-slate-900/5 sm:mb-8 sm:p-6"
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-start md:gap-4">
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-2">
              <span className="shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700 shadow-2xl">
                سوال {question.id}
              </span>
              <p className="whitespace-pre-wrap text-xs font-semibold text-gray-800 md:text-sm xl:text-base">
                {question.text}
              </p>
            </div>
            {badges.length > 0 && (
              <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
                {badges.map((badge) => (
                  <span
                    key={badge.key}
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {question.imageUrl ? (
          <>
            <button
              type="button"
              onClick={() => setImageOpen(true)}
              className="group mx-auto block w-fit shrink-0 cursor-zoom-in overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50 p-1.5 transition hover:border-slate-300 hover:bg-slate-100/80 md:mx-0"
              aria-label={`بزرگ‌نمایی تصویر سوال ${question.id}`}
              title="برای بزرگ‌نمایی کلیک کنید"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={question.imageUrl}
                alt={`تصویر سوال ${question.id}`}
                className="max-h-[220px] max-w-[220px] object-contain transition duration-200 group-hover:opacity-95"
                draggable={false}
              />
            </button>
            <QuestionImageLightbox
              src={question.imageUrl}
              alt={`تصویر سوال ${question.id}`}
              open={imageOpen}
              onClose={() => setImageOpen(false)}
            />
          </>
        ) : null}
      </div>

      <div className="space-y-3 mb-4">
        {question.options.map((opt) => {
          const isDeleted = deletedOptions[opt];
          const isSelected = answer === opt;
          return (
            <div
              key={opt}
              className={`flex items-center gap-2 py-1.5 px-3 rounded-2xl drop-shadow-xs transition  ${
                isSelected
                  ? "border-primary bg-blue-50"
                  : "border-gray-200 bg-gray-50 hover:border-primary/20"
              } ${isDeleted ? "opacity-60" : ""}`}
            >
              <button
                type="button"
                onClick={() => handleSelect(opt)}
                className={`flex-1 text-right sm:text-sm text-xs font-medium px-2.5 py-1.5 rounded-xl transition cursor-pointer ${
                  isSelected
                    ? "bg-primary text-white"
                    : "bg-white text-gray-800 hover:bg-primary/20"
                } ${isDeleted ? "line-through" : ""}`}
                disabled={isDeleted}
              >
                {opt}
              </button>
              <button
                type="button"
                onClick={() => toggleDelete(opt)}
                className={`px-2.5 py-1.5 rounded-md text-[11px] font-medium shadow-sm cursor-pointer ${
                  isDeleted
                    ? "bg-gray-200 text-gray-700 border-gray-300"
                    : "bg-white text-red-500 border-gray-200 hover:bg-gray-100"
                }`}
              >
                حذف گزینه
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2 pt-3 border-t border-gray-200">
        <button
          type="button"
          onClick={() => toggleFlag("skipped")}
          className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors flex items-center gap-1 cursor-pointer ${
            status === "skipped"
              ? "bg-orange-200 text-orange-800"
              : "bg-orange-50 text-orange-700 hover:bg-orange-100"
          }`}
        >
          {EXAM_ANSWER_FLAG_LABELS.skipped}
          <ClockIcon height={20} width={20} fill="#ca3500" />
        </button>
        <button
          type="button"
          onClick={() => toggleFlag("doubtful")}
          className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors flex items-center cursor-pointer gap-1 ${
            status === "doubtful"
              ? "bg-yellow-200 text-yellow-800"
              : "bg-yellow-50 text-yellow-700 hover:bg-yellow-100"
          }`}
        >
          {EXAM_ANSWER_FLAG_LABELS.doubtful}
          <ExclamationMarkIcon fill="#a65f00" height={20} width={20} />
        </button>
      </div>
    </div>
  );
}
