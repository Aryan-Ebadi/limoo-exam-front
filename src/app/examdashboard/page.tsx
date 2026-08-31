"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAppDispatch, useAppSelector } from "@/hooks/useRedux";
import { Exam, setExams } from "@/store/slices/examsSlice";
import { getExams, mapExamDtoToExam } from "@/lib/api/exams";
import {
  ExamLifecyclePhase,
  getExamLifecycleLabel,
  getExamLifecycleStyles,
  resolveExamLifecyclePhase,
} from "@/lib/exam/lifecycle";
import CalendarIcon from "@/components/icons/calendar/CalendarIcon";
import ClockIcon from "@/components/icons/clock/ClockIcon";
import DocumentIcon from "@/components/icons/document/DocumentIcon";
import PlusIcon from "@/components/icons/plus/PlusIcon";
import { panelRoutes } from "@/lib/routes";
import toast from "react-hot-toast";

const PHASE_ORDER: ExamLifecyclePhase[] = [
  "in-progress",
  "not-held",
  "draft",
  "held",
];

const PHASE_ACCENT: Record<ExamLifecyclePhase, string> = {
  "in-progress": "from-sky-400 to-sky-600",
  "not-held": "from-amber-400 to-amber-600",
  draft: "from-slate-400 to-slate-600",
  held: "from-emerald-400 to-emerald-600",
};

function getDaysUntilStart(exam: Exam): number | null {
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

  return Math.round(
    (startOfTarget.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24),
  );
}

function formatDaysLabel(days: number): string {
  if (days > 0) return `${days.toLocaleString("fa-IR")} روز مانده`;
  if (days === 0) return "امروز برگزار می‌شود";
  return "شروع شده";
}

const managementLinks = [
  {
    href: panelRoutes.exams,
    title: "مدیریت آزمون‌ها",
    description: "ایجاد، ویرایش و پیگیری آزمون‌ها",
    icon: DocumentIcon,
    accent: "bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white",
  },
  {
    href: panelRoutes.strategicPlan,
    title: "برنامه‌های راهبردی",
    description: "تعریف و مدیریت برنامه‌های آزمون",
    icon: CalendarIcon,
    accent: "bg-secondary/10 text-secondary group-hover:bg-secondary group-hover:text-white",
  },
  {
    href: panelRoutes.academicYears,
    title: "سال‌های تحصیلی",
    description: "تعریف سال‌های تحصیلی پنل آزمون",
    icon: CalendarIcon,
    accent: "bg-sky-50 text-sky-600 group-hover:bg-sky-500 group-hover:text-white",
  },
  {
    href: panelRoutes.chapter,
    title: "فصل‌ها",
    description: "ساختار فصل‌های درسی",
    icon: DocumentIcon,
    accent: "bg-emerald-50 text-emerald-600 group-hover:bg-emerald-500 group-hover:text-white",
  },
  {
    href: panelRoutes.topic,
    title: "مبحث‌ها / گفتارها",
    description: "مدیریت مباحث و گفتارها",
    icon: DocumentIcon,
    accent: "bg-amber-50 text-amber-600 group-hover:bg-amber-500 group-hover:text-white",
  },
];

export default function ExamDashboardHome() {
  const exams = useAppSelector((state) => state.exams.exams);
  const dispatch = useAppDispatch();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const fetchExams = async () => {
      try {
        setLoading(true);
        const result = await getExams({ page: 1, limit: 200 });
        if (cancelled || controller.signal.aborted) return;
        const mapped = result.exams
          .map((exam) => {
            try {
              return mapExamDtoToExam(exam);
            } catch {
              return null;
            }
          })
          .filter(Boolean);
        dispatch(setExams(mapped as Exam[]));
      } catch {
        if (cancelled || controller.signal.aborted) return;
        toast.error("دریافت آزمون‌ها ناموفق بود", {
          id: "dashboard-fetch-exams",
        });
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchExams();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [dispatch]);

  const statusCounts = useMemo(() => {
    const counts: Partial<Record<ExamLifecyclePhase, number>> = {};

    for (const exam of exams) {
      const phase = resolveExamLifecyclePhase(
        { startDateUTC: exam.startDateUTC, endDateUTC: exam.endDateUTC },
        exam.status,
      );
      counts[phase] = (counts[phase] ?? 0) + 1;
    }

    return PHASE_ORDER.filter((phase) => (counts[phase] ?? 0) > 0).map(
      (phase) => ({
        phase,
        count: counts[phase]!,
        label: getExamLifecycleLabel(phase),
        styles: getExamLifecycleStyles(phase),
        accent: PHASE_ACCENT[phase],
      }),
    );
  }, [exams]);

  const nearestUpcoming = useMemo(() => {
    const candidates = exams
      .map((exam) => {
        const phase = resolveExamLifecyclePhase(
          { startDateUTC: exam.startDateUTC, endDateUTC: exam.endDateUTC },
          exam.status,
        );
        const days = getDaysUntilStart(exam);
        return { exam, phase, days };
      })
      .filter(
        (item) =>
          item.days !== null &&
          item.days >= 0 &&
          (item.phase === "not-held" || item.phase === "draft"),
      )
      .sort((a, b) => (a.days ?? 0) - (b.days ?? 0));

    return candidates[0] ?? null;
  }, [exams]);

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-medium text-primary">پنل آزمون لیمو</p>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            داشبورد
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-gray-500">
            نمای کلی از وضعیت آزمون‌ها و دسترسی سریع به بخش‌های مدیریتی
          </p>
        </div>
        <Link href={panelRoutes.examsNew}>
          <button
            type="button"
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-white shadow-sm shadow-primary/20 transition-colors hover:bg-primary/90"
          >
            <PlusIcon width={18} height={18} fill="currentColor" />
            آزمون جدید
          </button>
        </Link>
      </header>

      <section className="relative mb-10 overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(0,196,87,0.08),_transparent_50%),radial-gradient(ellipse_at_bottom_left,_rgba(96,165,250,0.08),_transparent_45%)]" />

        <div className="relative p-6 sm:p-8">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-gray-900">آزمون‌ها</h2>
              <p className="mt-1 text-sm text-gray-500">
                خلاصه وضعیت آزمون‌های تعریف‌شده
              </p>
            </div>
            <Link
              href={panelRoutes.exams}
              className="text-sm font-semibold text-primary transition-colors hover:text-primary/80"
            >
              مشاهده همه ←
            </Link>
          </div>

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-28 animate-pulse rounded-2xl bg-gray-100/80"
                />
              ))}
            </div>
          ) : exams.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-200 bg-white/60 px-6 py-14 text-center">
              <p className="text-gray-500">هنوز آزمونی ثبت نشده است.</p>
              <Link href={panelRoutes.examsNew}>
                <button
                  type="button"
                  className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-primary/10 px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-primary/20"
                >
                  <PlusIcon width={16} height={16} fill="currentColor" />
                  ایجاد اولین آزمون
                </button>
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <div className="flex h-full flex-col justify-between rounded-2xl border border-gray-100 bg-white/80 p-6 backdrop-blur-sm">
                  <div>
                    <p className="text-sm font-medium text-gray-500">
                      تعداد کل آزمون‌ها
                    </p>
                    <p className="mt-3 text-5xl font-bold tracking-tight text-gray-900">
                      {exams.length.toLocaleString("fa-IR")}
                    </p>
                  </div>
                  <div className="mt-6 flex items-center gap-2 text-sm text-gray-500">
                    <DocumentIcon width={16} height={16} fill="currentColor" />
                    <span>
                      {statusCounts.length.toLocaleString("fa-IR")} وضعیت فعال
                    </span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="h-full rounded-2xl border border-gray-100 bg-white/80 p-6 backdrop-blur-sm">
                  <p className="mb-4 text-sm font-medium text-gray-500">
                    وضعیت‌ها
                  </p>
                  <div className="space-y-3">
                    {statusCounts.map((item) => (
                      <div
                        key={item.phase}
                        className="flex items-center justify-between gap-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`h-2.5 w-2.5 shrink-0 rounded-full bg-gradient-to-br ${item.accent}`}
                          />
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${item.styles}`}
                          >
                            {item.label}
                          </span>
                        </div>
                        <span className="text-lg font-bold text-gray-900">
                          {item.count.toLocaleString("fa-IR")}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-3">
                <div className="flex h-full flex-col justify-between rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/5 via-white to-secondary/5 p-6">
                  <div>
                    <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <ClockIcon width={18} height={18} fill="currentColor" />
                    </div>
                    <p className="text-sm font-medium text-gray-500">
                      نزدیک‌ترین آزمون
                    </p>
                    {nearestUpcoming ? (
                      <>
                        <p className="mt-3 text-2xl font-bold leading-snug text-gray-900">
                          {formatDaysLabel(nearestUpcoming.days!)}
                        </p>
                        <p className="mt-2 line-clamp-2 text-sm text-gray-600">
                          {nearestUpcoming.exam.name}
                        </p>
                      </>
                    ) : (
                      <p className="mt-3 text-sm leading-6 text-gray-500">
                        آزمون آینده‌ای در صف برگزاری نیست
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <section>
        <div className="mb-5">
          <h2 className="text-xl font-bold text-gray-900">دسترسی سریع</h2>
          <p className="mt-1 text-sm text-gray-500">
            لینک‌های مدیریتی بخش‌های اصلی پنل
          </p>
          <div className="mt-3 h-1 w-16 rounded-full bg-primary" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {managementLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link key={link.href} href={link.href} className="group">
                <div className="flex h-full items-start gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-200 hover:border-primary/20 hover:shadow-md">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-colors duration-200 ${link.accent}`}
                  >
                    <Icon width={20} height={20} fill="currentColor" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-gray-900 transition-colors group-hover:text-primary">
                        {link.title}
                      </h3>
                      <span className="text-gray-300 transition-all group-hover:translate-x-[-2px] group-hover:text-primary">
                        ←
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-6 text-gray-500">
                      {link.description}
                    </p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
