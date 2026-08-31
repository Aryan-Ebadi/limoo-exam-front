"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAppSelector, useAppDispatch } from "@/hooks/useRedux";
import {
  Exam,
  setExams,
} from "@/store/slices/examsSlice";
import {
  deleteExam,
  getExams,
  mapExamDtoToExam,
  toShamsiDateString,
  type ExamsPagination,
  type GetExamsParams,
} from "@/lib/api/exams";
import {
  getExamLifecycleLabel,
  getExamLifecycleStyles,
  isExamLocked,
  resolveExamLifecyclePhase,
} from "@/lib/exam/lifecycle";
import { EXAM_STATUSES } from "@/lib/exam/statuses";
import { useConfirmDialog } from "@/components/ui/ConfirmDialog";
import PersianDatePicker from "@/components/ui/PersianDatePicker";
import { useAcademicYears } from "@/hooks/useAcademicYears";
import { useExamPlans } from "@/hooks/useExamPlans";
import toast from "react-hot-toast";
import EditIcon from "@/components/icons/edit/EditIcon";
import TrashIcon from "@/components/icons/trash/TrashIcon";
import DocumentIcon from "@/components/icons/document/DocumentIcon";
import PlusIcon from "@/components/icons/plus/PlusIcon";
import CalendarIcon from "@/components/icons/calendar/CalendarIcon";
import ClockIcon from "@/components/icons/clock/ClockIcon";
import { panelRoutes } from "@/lib/routes";

const PAGE_SIZE = 40;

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

type DatePreset = "" | "7d" | "30d" | "365d" | "custom";

type FilterState = {
  examPlanUUID: string;
  status: string;
  academicYear: string;
  datePreset: DatePreset;
  fromDate: { year: number; month: number; day: number } | null;
  toDate: { year: number; month: number; day: number } | null;
};

const EMPTY_FILTERS: FilterState = {
  examPlanUUID: "",
  status: "",
  academicYear: "",
  datePreset: "",
  fromDate: null,
  toDate: null,
};

const DATE_PRESETS: { id: DatePreset; label: string }[] = [
  { id: "7d", label: "۷ روز گذشته" },
  { id: "30d", label: "ماه گذشته" },
  { id: "365d", label: "سال گذشته" },
  { id: "custom", label: "بازه سفارشی" },
];

function buildQueryParams(
  filters: FilterState,
  page: number,
): GetExamsParams {
  const params: GetExamsParams = {
    page,
    limit: PAGE_SIZE,
  };

  if (filters.examPlanUUID) params.examPlanUUID = filters.examPlanUUID;
  if (filters.status) params.status = filters.status;
  if (filters.academicYear) params.academicYear = filters.academicYear;

  if (filters.datePreset === "7d" || filters.datePreset === "30d" || filters.datePreset === "365d") {
    params.datePreset = filters.datePreset;
  } else if (filters.datePreset === "custom") {
    params.datePreset = "custom";
    const from = toShamsiDateString(filters.fromDate);
    const to = toShamsiDateString(filters.toDate);
    if (from) params.shamsiFromDate = from;
    if (to) params.shamsiToDate = to;
  }

  return params;
}

export default function ExamsPage() {
  const exams = useAppSelector((state) => state.exams.exams);
  const dispatch = useAppDispatch();
  const [loadingExams, setLoadingExams] = useState(true);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [pagination, setPagination] = useState<ExamsPagination>({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const { showConfirm, ConfirmDialogComponent } = useConfirmDialog();
  const { academicYears, loading: yearsLoading } = useAcademicYears();
  const { plans: examPlans, loading: plansLoading } = useExamPlans();

  const fetchExams = useCallback(
    async (nextFilters: FilterState, nextPage: number) => {
      try {
        setLoadingExams(true);
        const result = await getExams(buildQueryParams(nextFilters, nextPage));
        dispatch(setExams(result.exams.map(mapExamDtoToExam)));
        setPagination(result.pagination);
      } catch {
        toast.error("دریافت آزمون‌ها ناموفق بود", {
          id: "exams-page-fetch",
        });
      } finally {
        setLoadingExams(false);
      }
    },
    [dispatch],
  );

  useEffect(() => {
    fetchExams(appliedFilters, page);
  }, [appliedFilters, page, fetchExams]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (appliedFilters.examPlanUUID) count += 1;
    if (appliedFilters.status) count += 1;
    if (appliedFilters.academicYear) count += 1;
    if (appliedFilters.datePreset) count += 1;
    return count;
  }, [appliedFilters]);

  const handleApplyFilters = () => {
    if (
      filters.datePreset === "custom" &&
      !filters.fromDate &&
      !filters.toDate
    ) {
      toast.error("برای بازه سفارشی حداقل یک تاریخ انتخاب کنید");
      return;
    }
    setPage(1);
    setAppliedFilters(filters);
  };

  const handleResetFilters = () => {
    setFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setPage(1);
  };

  const handlePresetClick = (preset: DatePreset) => {
    setFilters((prev) => ({
      ...prev,
      datePreset: prev.datePreset === preset ? "" : preset,
      fromDate: preset === "custom" ? prev.fromDate : null,
      toDate: preset === "custom" ? prev.toDate : null,
    }));
  };

  const handleDeleteExam = (exam: Exam) => {
    if (
      isExamLocked(
        {
          startDateUTC: exam.startDateUTC,
          endDateUTC: exam.endDateUTC,
        },
        exam.status,
      )
    ) {
      toast.error("آزمون قفل شده و قابل حذف نیست");
      return;
    }

    showConfirm(
      `آیا مطمئن هستید که می‌خواهید آزمون "${exam.name}" را حذف کنید؟`,
      async () => {
        try {
          await deleteExam({ uuid: exam.id });
          toast.success("آزمون با موفقیت حذف شد");
          await fetchExams(appliedFilters, page);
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

  const pageNumbers = useMemo(() => {
    const total = pagination.totalPages;
    const current = pagination.page;
    const windowSize = 5;
    let start = Math.max(1, current - Math.floor(windowSize / 2));
    let end = Math.min(total, start + windowSize - 1);
    start = Math.max(1, end - windowSize + 1);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  }, [pagination.page, pagination.totalPages]);

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8 gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">صفحه آزمون‌ها</h1>
          <p className="mt-1 text-sm text-gray-500">
            مدیریت و پیگیری آزمون‌های تعریف‌شده
            {pagination.total > 0 && (
              <span className="mr-2 text-gray-400">
                · {pagination.total.toLocaleString("fa-IR")} آزمون
              </span>
            )}
          </p>
        </div>
        <Link href={panelRoutes.examsNew}>
          <button className="inline-flex items-center gap-2 px-5 py-3 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors font-semibold cursor-pointer shadow-sm shadow-primary/20">
            <PlusIcon width={18} height={18} fill="currentColor" />
            ایجاد آزمون جدید
          </button>
        </Link>
      </div>

      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-800">فیلتر آزمون‌ها</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              برنامه راهبردی، زمان، وضعیت و سال تحصیلی
              {activeFilterCount > 0 && (
                <span className="mr-2 text-primary">
                  · {activeFilterCount.toLocaleString("fa-IR")} فیلتر فعال
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-3 py-2 text-xs font-semibold text-slate-600 rounded-xl hover:bg-slate-50 cursor-pointer"
            >
              پاک کردن
            </button>
            <button
              type="button"
              onClick={handleApplyFilters}
              className="px-4 py-2 text-xs font-semibold bg-primary text-white rounded-xl hover:bg-primary/90 cursor-pointer"
            >
              اعمال فیلتر
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-500">
              برنامه راهبردی
            </label>
            <select
              value={filters.examPlanUUID}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  examPlanUUID: e.target.value,
                }))
              }
              disabled={plansLoading}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm cursor-pointer focus:ring-2 focus:ring-primary/30 focus:border-transparent"
            >
              <option value="">
                {plansLoading ? "در حال بارگذاری..." : "همه برنامه‌ها"}
              </option>
              {examPlans.map((plan) => (
                <option key={plan.uuid} value={plan.uuid}>
                  {plan.academicYear
                    ? `${plan.name} (${plan.academicYear})`
                    : plan.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-500">
              وضعیت آزمون
            </label>
            <select
              value={filters.status}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, status: e.target.value }))
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm cursor-pointer focus:ring-2 focus:ring-primary/30 focus:border-transparent"
            >
              <option value="">همه وضعیت‌ها</option>
              {EXAM_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-500">
              سال تحصیلی
            </label>
            <select
              value={filters.academicYear}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  academicYear: e.target.value,
                }))
              }
              disabled={yearsLoading}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm cursor-pointer focus:ring-2 focus:ring-primary/30 focus:border-transparent"
            >
              <option value="">
                {yearsLoading ? "در حال بارگذاری..." : "همه سال‌ها"}
              </option>
              {academicYears.map((year) => (
                <option key={year.uuid} value={year.name}>
                  {year.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-500">
              بازه زمانی (بر اساس شروع آزمون)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {DATE_PRESETS.map((preset) => {
                const active = filters.datePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePresetClick(preset.id)}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                      active
                        ? "bg-primary text-white"
                        : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {filters.datePreset === "custom" && (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-500">
                از تاریخ
              </label>
              <PersianDatePicker
                value={filters.fromDate}
                onChange={(date) =>
                  setFilters((prev) => ({ ...prev, fromDate: date }))
                }
                inputPlaceholder="از تاریخ"
                inputClassName="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/30 focus:border-transparent"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-500">
                تا تاریخ
              </label>
              <PersianDatePicker
                value={filters.toDate}
                onChange={(date) =>
                  setFilters((prev) => ({ ...prev, toDate: date }))
                }
                inputPlaceholder="تا تاریخ"
                inputClassName="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/30 focus:border-transparent"
              />
            </div>
          </div>
        )}
      </section>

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
              {activeFilterCount > 0
                ? "با فیلترهای انتخاب‌شده آزمونی یافت نشد."
                : "هیچ آزمونی وجود ندارد. برای شروع، یک آزمون جدید ایجاد کنید."}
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
                      {exam.relatedProgram && (
                        <span className="inline-flex items-center rounded-full bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600 ring-1 ring-inset ring-slate-200">
                          {exam.relatedProgram}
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
                        {(
                          exam.questionCount ?? exam.questions.length
                        ).toLocaleString("fa-IR")}{" "}
                        سوال
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link href={panelRoutes.examTech(exam.id)}>
                      <button className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-50 text-slate-700 rounded-xl hover:bg-slate-100 transition-colors font-medium cursor-pointer">
                        فنی
                      </button>
                    </Link>
                    <Link href={panelRoutes.examEdit(exam.id)}>
                      <button className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary/10 text-primary rounded-xl hover:bg-primary/20 transition-colors font-medium cursor-pointer">
                        <EditIcon width={16} height={16} fill="currentColor" />
                        {locked ? "مشخصات آزمون" : "ویرایش"}
                      </button>
                    </Link>
                    <Link href={panelRoutes.examQuestions(exam.id)}>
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

      {!loadingExams && pagination.totalPages > 1 && (
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
          <p className="text-sm text-slate-500">
            صفحه {pagination.page.toLocaleString("fa-IR")} از{" "}
            {pagination.totalPages.toLocaleString("fa-IR")}
            <span className="mx-2 text-slate-300">·</span>
            {pagination.total.toLocaleString("fa-IR")} آزمون
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!pagination.hasPrevPage}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              قبلی
            </button>
            {pageNumbers.map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                className={`min-w-10 rounded-xl px-3 py-2 text-sm font-semibold cursor-pointer ${
                  num === pagination.page
                    ? "bg-primary text-white"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {num.toLocaleString("fa-IR")}
              </button>
            ))}
            <button
              type="button"
              disabled={!pagination.hasNextPage}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              بعدی
            </button>
          </div>
        </div>
      )}

      {ConfirmDialogComponent}
    </div>
  );
}
