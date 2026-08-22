"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAppSelector, useAppDispatch } from "@/hooks/useRedux";
import {
  Exam,
  setExams,
  deleteExam as removeExamFromStore,
} from "@/store/slices/examsSlice";
import {
  deleteExam,
  getExams,
  mapExamDtoToExam,
} from "@/lib/api/exams";
import {
  getExamLifecycleLabel,
  getExamLifecycleStyles,
  isExamLocked,
  resolveExamLifecyclePhase,
} from "@/lib/exam/lifecycle";
import { useConfirmDialog } from "@/components/ui/ConfirmDialog";
import toast from "react-hot-toast";
import EditIcon from "@/components/icons/edit/EditIcon";
import TrashIcon from "@/components/icons/trash/TrashIcon";
import DocumentIcon from "@/components/icons/document/DocumentIcon";
import PlusIcon from "@/components/icons/plus/PlusIcon";
import CalendarIcon from "@/components/icons/calendar/CalendarIcon";
import ClockIcon from "@/components/icons/clock/ClockIcon";

const SHAMSI_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

export default function ExamsPage() {
  const exams = useAppSelector((state) => state.exams.exams);
  const dispatch = useAppDispatch();
  const [loadingExams, setLoadingExams] = useState(true);
  const { showConfirm, ConfirmDialogComponent } = useConfirmDialog();

  useEffect(() => {
    const fetchExams = async () => {
      try {
        setLoadingExams(true);
        const examDtos = await getExams();
        dispatch(setExams(examDtos.map(mapExamDtoToExam)));
      } catch {
        toast.error("دریافت آزمون‌ها ناموفق بود");
      } finally {
        setLoadingExams(false);
      }
    };

    fetchExams();
  }, [dispatch]);

  const handleDeleteExam = (exam: Exam) => {
    if (
      isExamLocked({
        startDateUTC: exam.startDateUTC,
        endDateUTC: exam.endDateUTC,
      }, exam.status)
    ) {
      toast.error("آزمون قفل شده و قابل حذف نیست");
      return;
    }

    showConfirm(
      `آیا مطمئن هستید که می‌خواهید آزمون "${exam.name}" را حذف کنید؟`,
      async () => {
        try {
          await deleteExam({ uuid: exam.id });
          dispatch(removeExamFromStore(exam.id));
          toast.success("آزمون با موفقیت حذف شد");
        } catch {
          toast.error("حذف آزمون ناموفق بود");
        }
      },
    );
  };

  const formatDate = (date: Exam["startDate"]) => {
    if (!date) return null;

    if (typeof date === "string") {
      const parts = date.split("/");
      if (parts.length === 3) {
        const year = Number(parts[0]);
        const month = Number(parts[1]);
        const day = Number(parts[2]);
        if (year && month && day) {
          return `${day} ${SHAMSI_MONTHS[month - 1]} ${year}`;
        }
      }
      return date;
    }

    if (date.year && date.month && date.day) {
      return `${date.day} ${SHAMSI_MONTHS[date.month - 1]} ${date.year}`;
    }

    return null;
  };

  const getDaysRemainingLabel = (exam: Exam) => {
    if (!exam.startDateUTC) return null;

    const target = new Date(exam.startDateUTC);
    if (Number.isNaN(target.getTime())) return null;

    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const startOfTarget = new Date(
      target.getFullYear(),
      target.getMonth(),
      target.getDate(),
    );
    const days = Math.round(
      (startOfTarget.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24),
    );

    if (days > 0) return `${days.toLocaleString("fa-IR")} روز مانده`;
    if (days === 0) return "امروز";
    return `${Math.abs(days).toLocaleString("fa-IR")} روز گذشته`;
  };

  const getAudienceLabel = (exam: Exam) => {
    const level = exam.academicLevel?.trim();
    const field = exam.educationalGroup?.trim();
    if (level && field) return `آزمون برای ${level} ${field}`;
    if (level) return `آزمون برای ${level}`;
    if (field) return `آزمون برای ${field}`;
    return "پایه و رشته تعیین نشده";
  };

  const getTarazBadge = (exam: Exam) => {
    switch (exam.tarazStatus) {
      case "finalized":
        return {
          label: "تراز نهایی",
          className: "bg-emerald-50 text-emerald-700 ring-emerald-200",
        };
      case "preview":
        return {
          label: "پیش‌نمایش تراز",
          className: "bg-indigo-50 text-indigo-700 ring-indigo-200",
        };
      case "processing":
        return {
          label: "در حال محاسبه تراز",
          className: "bg-amber-50 text-amber-700 ring-amber-200",
        };
      case "failed":
        return {
          label: "خطای تراز",
          className: "bg-red-50 text-red-700 ring-red-200",
        };
      default:
        return null;
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8 gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">صفحه آزمون‌ها</h1>
          <p className="mt-1 text-sm text-gray-500">
            مدیریت و پیگیری آزمون‌های تعریف‌شده
          </p>
        </div>
        <Link href="/examdashboard/exams/new">
          <button className="inline-flex items-center gap-2 px-5 py-3 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors font-semibold cursor-pointer shadow-sm shadow-primary/20">
            <PlusIcon width={18} height={18} fill="currentColor" />
            ایجاد آزمون جدید
          </button>
        </Link>
      </div>

      <div className="mb-6">
        <h2 className="text-xl font-semibold text-gray-700 mb-3">آزمون‌ها</h2>
        <div className="h-1 w-20 bg-primary rounded-full" />
      </div>

      <div className="grid gap-4">
        {loadingExams ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
            <p className="text-gray-500">در حال دریافت آزمون‌ها...</p>
          </div>
        ) : exams.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-200">
            <p className="text-gray-500">
              هیچ آزمونی وجود ندارد. برای شروع، یک آزمون جدید ایجاد کنید.
            </p>
          </div>
        ) : (
          exams.map((exam) => {
            const dateLabel = formatDate(exam.startDate);
            const daysLabel = getDaysRemainingLabel(exam);
            const lifecyclePhase = resolveExamLifecyclePhase(
              {
                startDateUTC: exam.startDateUTC,
                endDateUTC: exam.endDateUTC,
              },
              exam.status,
            );
            const locked = isExamLocked(
              {
                startDateUTC: exam.startDateUTC,
                endDateUTC: exam.endDateUTC,
              },
              exam.status,
            );
            const tarazBadge = getTarazBadge(exam);

            return (
              <article
                key={exam.id}
                className="group relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-5 sm:p-6 shadow-sm transition-all duration-200 hover:border-primary/20 hover:shadow-md"
              >
                <div className="pointer-events-none absolute inset-y-0 right-0 w-1 bg-gradient-to-b from-primary via-primary/60 to-secondary opacity-80" />

                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${getExamLifecycleStyles(
                          lifecyclePhase,
                        )}`}
                      >
                        {getExamLifecycleLabel(lifecyclePhase)}
                      </span>
                      {locked && (
                        <span className="inline-flex items-center rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600 ring-1 ring-inset ring-gray-200">
                          قفل شده
                        </span>
                      )}
                      {tarazBadge && (
                        <span
                          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${tarazBadge.className}`}
                        >
                          {tarazBadge.label}
                        </span>
                      )}
                      {daysLabel && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary/10 px-3 py-1 text-xs font-semibold text-secondary">
                          <ClockIcon width={14} height={14} fill="currentColor" />
                          {daysLabel}
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-xl font-bold text-gray-900 truncate">
                        {exam.name}
                      </h3>
                      <p className="mt-1 text-sm font-medium text-gray-600">
                        {getAudienceLabel(exam)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-500">
                      {dateLabel && (
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarIcon
                            width={15}
                            height={15}
                            fill="currentColor"
                          />
                          {dateLabel}
                          {exam.startTime ? (
                            <span className="text-gray-400">
                              · ساعت {exam.startTime}
                            </span>
                          ) : null}
                        </span>
                      )}
                      {exam.duration && (
                        <span className="inline-flex items-center gap-1.5">
                          <ClockIcon
                            width={15}
                            height={15}
                            fill="currentColor"
                          />
                          {exam.duration} دقیقه
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5">
                        <DocumentIcon
                          width={15}
                          height={15}
                          fill="currentColor"
                        />
                        {exam.questions.length.toLocaleString("fa-IR")} سوال
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link href={`/examdashboard/exams/${exam.id}/tech`}>
                      <button className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-50 text-slate-700 rounded-xl hover:bg-slate-100 transition-colors font-medium cursor-pointer">
                        فنی
                      </button>
                    </Link>
                    <Link href={`/examdashboard/exams/${exam.id}/edit`}>
                      <button className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary/10 text-primary rounded-xl hover:bg-primary/20 transition-colors font-medium cursor-pointer">
                        <EditIcon width={16} height={16} fill="currentColor" />
                        {locked ? "مشخصات آزمون" : "ویرایش"}
                      </button>
                    </Link>
                    <Link href={`/examdashboard/exams/${exam.id}/questions`}>
                      <button className="inline-flex items-center gap-2 px-4 py-2.5 bg-secondary/10 text-secondary rounded-xl hover:bg-secondary/20 transition-colors font-medium cursor-pointer">
                        <DocumentIcon
                          width={16}
                          height={16}
                          fill="currentColor"
                        />
                        {locked ? "مشاهده سوالات" : "طراحی سوالات"}
                      </button>
                    </Link>
                    {!locked && (
                      <button
                        type="button"
                        onClick={() => handleDeleteExam(exam)}
                        title="حذف آزمون"
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-colors font-medium cursor-pointer"
                      >
                        <TrashIcon width={16} height={16} fill="currentColor" />
                        حذف
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
      {ConfirmDialogComponent}
    </div>
  );
}
