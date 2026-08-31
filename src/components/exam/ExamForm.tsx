"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import PersianDatePicker from "@/components/ui/PersianDatePicker";
import TimeInput24 from "@/components/ui/TimeInput24";
import CalendarIcon from "@/components/icons/calendar/CalendarIcon";
import ClockIcon from "@/components/icons/clock/ClockIcon";
import type { EditExamFormData } from "@/lib/api/exams";
import { EXAM_STATUSES } from "@/lib/exam/statuses";
import { useAcademicYears } from "@/hooks/useAcademicYears";

export { EXAM_STATUSES };

export type ExamFormData = EditExamFormData;

type SelectOption = { uuid: string; name: string; academicYear?: string };

type ExamFormProps = {
  mode: "create" | "edit";
  formData: ExamFormData;
  errors?: Record<string, string>;
  saving: boolean;
  steps: SelectOption[];
  studyFields: SelectOption[];
  programs: SelectOption[];
  stepsLoading?: boolean;
  studyFieldsLoading?: boolean;
  programsLoading?: boolean;
  hasAttachedLessonSubjects?: boolean;
  readOnly?: boolean;
  onChange: (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => void;
  onFieldChange: <K extends keyof ExamFormData>(
    key: K,
    value: ExamFormData[K],
  ) => void;
  onClearError?: (key: string) => void;
  onSubmit: (e: React.FormEvent) => void;
};

const fieldClass = (hasError?: boolean) =>
  `w-full px-4 py-2.5 border rounded-xl bg-white text-gray-800 placeholder:text-gray-400 transition-all shadow-sm focus:ring-2 focus:border-transparent ${
    hasError
      ? "border-red-300 focus:ring-red-400"
      : "border-gray-200 hover:border-gray-300 focus:ring-primary/40 focus:border-primary/50"
  }`;

function SectionCard({
  step,
  title,
  description,
  icon,
  children,
  accent = "primary",
}: {
  step: number;
  title: string;
  description: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  accent?: "primary" | "blue" | "amber";
}) {
  const accents = {
    primary: {
      badge: "bg-primary/10 text-primary ring-primary/20",
      bar: "from-primary/80 to-primary/40",
    },
    blue: {
      badge: "bg-sky-50 text-sky-600 ring-sky-100",
      bar: "from-sky-500/80 to-sky-400/40",
    },
    amber: {
      badge: "bg-amber-50 text-amber-700 ring-amber-100",
      bar: "from-amber-500/80 to-amber-400/40",
    },
  }[accent];

  return (
    <section className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
      <div
        className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-l ${accents.bar}`}
      />
      <div className="flex items-start gap-4 border-b border-gray-50 px-5 py-4 sm:px-6">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${accents.badge}`}
        >
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-500">
              بخش {step}
            </span>
            <h2 className="text-lg font-bold text-gray-900">{title}</h2>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-gray-500">
            {description}
          </p>
        </div>
      </div>
      <div className="space-y-5 px-5 py-5 sm:px-6 sm:py-6">{children}</div>
    </section>
  );
}

function FieldLabel({
  children,
  required,
  hint,
}: {
  children: React.ReactNode;
  required?: boolean;
  hint?: string;
}) {
  return (
    <div className="mb-2 flex items-end justify-between gap-2">
      <label className="block text-sm font-medium text-gray-700">
        {children}
        {required && <span className="mr-1 text-red-500">*</span>}
      </label>
      {hint && <span className="text-xs text-gray-400">{hint}</span>}
    </div>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1.5 text-sm text-red-600">{message}</p>;
}

function ProgressDot({
  done,
  active,
  label,
}: {
  done: boolean;
  active: boolean;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <span
        className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold transition-colors ${
          done
            ? "bg-primary text-white"
            : active
              ? "bg-primary/15 text-primary ring-2 ring-primary/30"
              : "bg-gray-100 text-gray-400"
        }`}
      >
        {done ? "✓" : ""}
      </span>
      <span
        className={`hidden text-xs sm:inline ${
          done || active ? "font-medium text-gray-700" : "text-gray-400"
        }`}
      >
        {label}
      </span>
    </div>
  );
}

export default function ExamForm({
  mode,
  formData,
  errors = {},
  saving,
  steps,
  studyFields,
  programs,
  stepsLoading,
  studyFieldsLoading,
  programsLoading,
  hasAttachedLessonSubjects = false,
  readOnly = false,
  onChange,
  onFieldChange,
  onClearError,
  onSubmit,
}: ExamFormProps) {
  const router = useRouter();
  const { academicYears, loading: academicYearsLoading } = useAcademicYears();

  const filteredPrograms = useMemo(() => {
    if (!formData.academicYear) return programs;
    return programs.filter(
      (program) =>
        !program.academicYear ||
        program.academicYear === formData.academicYear,
    );
  }, [programs, formData.academicYear]);

  const clearError = (key: string) => onClearError?.(key);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    if (readOnly) return;
    onChange(e);
    clearError(e.target.name);

    if (e.target.name === "academicYear") {
      onFieldChange("examPlanUUID", "" as ExamFormData["examPlanUUID"]);
      clearError("examPlanUUID");
    }
  };

  const handleFieldChange = <K extends keyof ExamFormData>(
    key: K,
    value: ExamFormData[K],
  ) => {
    if (readOnly) return;
    onFieldChange(key, value);
  };

  const basicsDone = Boolean(
    formData.examName.trim() &&
      formData.stepUUID &&
      formData.studyFieldUUID &&
      formData.academicYear,
  );
  const scheduleDone = Boolean(
    formData.startDate &&
      formData.startTime &&
      formData.endDate &&
      formData.endTime &&
      formData.duration &&
      Number(formData.duration) > 0,
  );
  const completedCount = [basicsDone, scheduleDone].filter(Boolean).length;
  const progressPercent = Math.round((completedCount / 2) * 100);

  const statusHint = useMemo(() => {
    switch (formData.status) {
      case "پیش نویس":
        return "هنوز برای دانش‌آموزان قابل مشاهده نیست";
      case "در انتظار برگزاری":
        return "آزمون آماده برگزاری است";
      case "در حال برگزاری":
        return "آزمون در حال برگزاری است";
      case "برگزار شده":
        return "آزمون به پایان رسیده است";
      default:
        return "";
    }
  }, [formData.status]);

  const title = mode === "create" ? "طراحی آزمون جدید" : "ویرایش آزمون";
  const subtitle = readOnly
    ? "این آزمون قفل شده و فقط قابل مشاهده است"
    : mode === "create"
      ? "اطلاعات آزمون را تکمیل کنید"
      : "تغییرات را اعمال و ذخیره کنید";
  const submitLabel =
    mode === "create"
      ? saving
        ? "در حال ایجاد..."
        : "ایجاد آزمون"
      : saving
        ? "در حال ذخیره..."
        : "ذخیره تغییرات";

  const disabledFieldClass =
    "disabled:cursor-not-allowed disabled:bg-gray-50 disabled:opacity-70";

  return (
    <div className="mx-auto max-w-5xl pb-28">
      {/* Header */}
      <div className="mb-6 overflow-hidden rounded-2xl border border-gray-100 bg-gradient-to-bl from-white via-white to-primary/[0.06] shadow-sm">
        <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 transition-colors hover:bg-gray-50 cursor-pointer"
              aria-label="بازگشت"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M15 6l-6 6 6 6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                {title}
              </h1>
              <p className="mt-1 text-sm text-gray-500">{subtitle}</p>
              {readOnly && (
                <p className="mt-2 inline-flex rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600 ring-1 ring-inset ring-gray-200">
                  آزمون قفل شده — امکان ویرایش وجود ندارد
                </p>
              )}
            </div>
          </div>

          <div className="w-full sm:w-56">
            <div className="mb-1.5 flex items-center justify-between text-xs text-gray-500">
              <span>پیشرفت فرم</span>
              <span className="font-semibold text-primary">
                {progressPercent}٪
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-gray-100">
              <div
                className="h-full rounded-full bg-primary transition-all duration-500 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-gray-100 bg-white/60 px-5 py-3 sm:px-6">
          <ProgressDot done={basicsDone} active={!basicsDone} label="اطلاعات پایه" />
          <div className="h-px flex-1 bg-gray-200" />
          <ProgressDot
            done={scheduleDone}
            active={basicsDone && !scheduleDone}
            label="مهلت ورود"
          />
          <div className="h-px flex-1 bg-gray-200" />
          <ProgressDot
            done={basicsDone && scheduleDone}
            active={basicsDone && scheduleDone}
            label="جزئیات"
          />
        </div>
      </div>

      <form
        onSubmit={(e) => {
          if (readOnly) {
            e.preventDefault();
            return;
          }
          onSubmit(e);
        }}
        noValidate
        className="space-y-5"
      >
        {/* Section 1: Basics */}
        <SectionCard
          step={1}
          title="اطلاعات پایه"
          description="نام، پایه، گروه آموزشی، سال تحصیلی و وضعیت آزمون را مشخص کنید"
          accent="primary"
          icon={
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 19.5A2.5 2.5 0 016.5 17H20"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
              <path
                d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"
                stroke="currentColor"
                strokeWidth="1.75"
              />
            </svg>
          }
        >
          <div>
            <FieldLabel required>نام آزمون</FieldLabel>
            <input
              type="text"
              name="examName"
              value={formData.examName}
              onChange={handleChange}
              disabled={readOnly}
              className={`${fieldClass(!!errors.examName)} ${disabledFieldClass}`}
              placeholder="مثلاً: آزمون میان‌ترم ریاضی"
            />
            <FieldError message={errors.examName} />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <FieldLabel required>پایه تحصیلی</FieldLabel>
              <select
                name="stepUUID"
                value={formData.stepUUID}
                onChange={handleChange}
                disabled={readOnly}
                className={`${fieldClass(!!errors.stepUUID)} cursor-pointer ${disabledFieldClass}`}
              >
                <option value="">
                  {stepsLoading ? "در حال بارگذاری..." : "انتخاب کنید"}
                </option>
                {steps.map((step) => (
                  <option key={step.uuid} value={step.uuid}>
                    {step.name}
                  </option>
                ))}
              </select>
              <FieldError message={errors.stepUUID} />
            </div>

            <div>
              <FieldLabel required>گروه آموزشی</FieldLabel>
              <select
                name="studyFieldUUID"
                value={formData.studyFieldUUID}
                onChange={handleChange}
                disabled={readOnly || hasAttachedLessonSubjects}
                className={`${fieldClass(!!errors.studyFieldUUID)} cursor-pointer ${disabledFieldClass}`}
              >
                <option value="">
                  {studyFieldsLoading ? "در حال بارگذاری..." : "انتخاب کنید"}
                </option>
                {studyFields.map((field) => (
                  <option key={field.uuid} value={field.uuid}>
                    {field.name}
                  </option>
                ))}
              </select>
              <FieldError message={errors.studyFieldUUID} />
              {hasAttachedLessonSubjects && !readOnly && (
                <p className="mt-2 rounded-xl border border-amber-100 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
                  به دلیل اتصال عنوان درسی به دفترچه‌های این آزمون، تغییر گروه
                  آموزشی ممکن نیست. ابتدا از صفحه سوالات، عناوین درسی را حذف
                  کنید.
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <FieldLabel required>سال تحصیلی</FieldLabel>
              <select
                name="academicYear"
                value={formData.academicYear}
                onChange={handleChange}
                disabled={readOnly || academicYearsLoading}
                className={`${fieldClass(!!errors.academicYear)} cursor-pointer ${disabledFieldClass}`}
              >
                <option value="">
                  {academicYearsLoading
                    ? "در حال بارگذاری..."
                    : "انتخاب کنید"}
                </option>
                {academicYears.map((year) => (
                  <option key={year.uuid} value={year.name}>
                    {year.name}
                  </option>
                ))}
              </select>
              <FieldError message={errors.academicYear} />
            </div>

            <div>
              <FieldLabel hint={statusHint}>وضعیت آزمون</FieldLabel>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                disabled={readOnly}
                className={`${fieldClass()} cursor-pointer ${disabledFieldClass}`}
              >
                {EXAM_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <FieldLabel hint="اختیاری">متعلق به برنامه</FieldLabel>
            <select
              name="examPlanUUID"
              value={formData.examPlanUUID}
              onChange={handleChange}
              disabled={readOnly}
              className={`${fieldClass(!!errors.examPlanUUID)} cursor-pointer ${disabledFieldClass}`}
            >
              <option value="">
                {programsLoading ? "در حال بارگذاری..." : "بدون برنامه"}
              </option>
              {filteredPrograms.map((program) => (
                <option key={program.uuid} value={program.uuid}>
                  {program.academicYear
                    ? `${program.name} (${program.academicYear})`
                    : program.name}
                </option>
              ))}
            </select>
            <FieldError message={errors.examPlanUUID} />
          </div>
        </SectionCard>

        {/* Section 2: Schedule */}
        <SectionCard
          step={2}
          title="مهلت ورود"
          description="مهلت ورود دانش‌آموزان و مدت پاسخ‌گویی را تنظیم کنید"
          accent="blue"
          icon={<CalendarIcon width={20} height={20} fill="currentColor" />}
        >
          <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-4">
            <label
              className={`flex items-start gap-3 ${
                readOnly ? "cursor-not-allowed opacity-70" : "cursor-pointer"
              }`}
            >
              <input
                type="checkbox"
                name="autoOpen"
                checked={formData.autoOpen}
                onChange={handleChange}
                disabled={readOnly}
                className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary disabled:cursor-not-allowed"
              />
              <span>
                <span className="block text-sm font-medium text-gray-800">
                  باز شدن خودکار آزمون
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-gray-500">
                  در زمان شروع مشخص‌شده، آزمون به‌صورت خودکار برای دانش‌آموزان
                  فعال می‌شود
                </span>
              </span>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-800">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <CalendarIcon width={14} height={14} fill="currentColor" />
                </span>
                شروع مهلت ورود
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <FieldLabel required>تاریخ</FieldLabel>
                  <PersianDatePicker
                    value={formData.startDate}
                    onChange={(date) => {
                      handleFieldChange("startDate", date);
                      clearError("startDate");
                    }}
                    inputPlaceholder="تاریخ شروع مهلت ورود"
                    shouldHighlightWeekends
                    locale="fa"
                    calendarClassName="custom-calendar"
                    inputClassName={fieldClass(!!errors.startDate)}
                    disabled={readOnly}
                  />
                  <FieldError message={errors.startDate} />
                </div>
                <div>
                  <FieldLabel required>ساعت</FieldLabel>
                  <TimeInput24
                    name="startTime"
                    value={formData.startTime || ""}
                    onChange={(time) => {
                      handleFieldChange("startTime", time);
                      clearError("startTime");
                    }}
                    hasError={!!errors.startTime}
                    disabled={readOnly}
                  />
                  <FieldError message={errors.startTime} />
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-800">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-100 text-sky-600">
                  <CalendarIcon width={14} height={14} fill="currentColor" />
                </span>
                پایان مهلت ورود
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="relative z-0">
                  <FieldLabel required>تاریخ</FieldLabel>
                  <PersianDatePicker
                    value={formData.endDate}
                    onChange={(date) => {
                      handleFieldChange("endDate", date);
                      clearError("endDate");
                    }}
                    inputPlaceholder="تاریخ پایان مهلت ورود"
                    shouldHighlightWeekends
                    locale="fa"
                    calendarClassName="custom-calendar"
                    inputClassName={fieldClass(!!errors.endDate)}
                    disabled={readOnly}
                  />
                  <FieldError message={errors.endDate} />
                </div>
                <div>
                  <FieldLabel required>ساعت</FieldLabel>
                  <TimeInput24
                    name="endTime"
                    value={formData.endTime || ""}
                    onChange={(time) => {
                      handleFieldChange("endTime", time);
                      clearError("endTime");
                    }}
                    hasError={!!errors.endTime}
                    disabled={readOnly}
                  />
                  <FieldError message={errors.endTime} />
                </div>
              </div>
            </div>
          </div>

          <div className="max-w-xs">
            <FieldLabel required hint="زمان پاسخ‌گویی هر دانش‌آموز">
              مدت زمان آزمون
            </FieldLabel>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                  <ClockIcon width={16} height={16} fill="#9ca3af" />
                </span>
                <input
                  type="number"
                  name="duration"
                  value={formData.duration}
                  onChange={handleChange}
                  disabled={readOnly}
                  className={`${fieldClass(!!errors.duration)} pr-10 ${disabledFieldClass}`}
                  placeholder="120"
                  min="1"
                />
              </div>
              <span className="shrink-0 rounded-xl bg-gray-100 px-3 py-2.5 text-sm text-gray-600">
                دقیقه
              </span>
            </div>
            <FieldError message={errors.duration} />
          </div>
        </SectionCard>

        {/* Section 3: Details */}
        <SectionCard
          step={3}
          title="جزئیات و همکاران"
          description="توضیحات آزمون و نام طراحان و ویراستاران را وارد کنید"
          accent="amber"
          icon={
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 20h9M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          }
        >
          <div>
            <FieldLabel hint="اختیاری">توضیحات آزمون</FieldLabel>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              disabled={readOnly}
              rows={4}
              className={`${fieldClass(!!errors.description)} resize-none ${disabledFieldClass}`}
              placeholder="دستورالعمل‌ها، نکات مهم یا توضیحات تکمیلی برای دانش‌آموزان..."
            />
            <FieldError message={errors.description} />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <FieldLabel hint="اختیاری">طراحان</FieldLabel>
              <textarea
                name="designers"
                value={formData.designers}
                onChange={handleChange}
                disabled={readOnly}
                rows={3}
                className={`${fieldClass(!!errors.designers)} resize-none ${disabledFieldClass}`}
                placeholder="نام طراحان را وارد کنید"
              />
              <FieldError message={errors.designers} />
            </div>
            <div>
              <FieldLabel hint="اختیاری">ویراستاران</FieldLabel>
              <textarea
                name="editors"
                value={formData.editors}
                onChange={handleChange}
                disabled={readOnly}
                rows={3}
                className={`${fieldClass(!!errors.editors)} resize-none ${disabledFieldClass}`}
                placeholder="نام ویراستاران را وارد کنید"
              />
              <FieldError message={errors.editors} />
            </div>
          </div>
        </SectionCard>

        {/* Section 4: Result Publish Time */}
        <SectionCard
          step={4}
          title="زمان انتشار نتایج"
          description="اگر تنظیم شود، کارنامه‌ها از این زمان به بعد برای دانش‌آموزان نمایش داده می‌شوند"
          accent="primary"
          icon={
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          }
        >
          <p className="text-sm text-gray-500 -mt-1">
            اگر خالی بماند، بلافاصله پس از پایان مهلت ورود به آزمون، کارنامه‌ها در دسترس قرار می‌گیرند.
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="relative z-0">
              <FieldLabel hint="اختیاری">تاریخ انتشار</FieldLabel>
              <PersianDatePicker
                value={formData.resultPublishDate ?? null}
                onChange={(date) => {
                  onFieldChange("resultPublishDate", date);
                }}
                inputPlaceholder="تاریخ انتشار نتایج"
                shouldHighlightWeekends
                locale="fa"
                calendarClassName="custom-calendar"
                inputClassName={fieldClass(false)}
                disabled={readOnly}
              />
            </div>
            <div>
              <FieldLabel hint="اختیاری">ساعت انتشار</FieldLabel>
              <TimeInput24
                name="resultPublishTime"
                value={formData.resultPublishTime || ""}
                onChange={(time) => {
                  onFieldChange("resultPublishTime", time);
                }}
                hasError={false}
                disabled={readOnly || !formData.resultPublishDate}
              />
              {!formData.resultPublishDate && (
                <p className="mt-1 text-xs text-gray-400">ابتدا تاریخ انتشار را انتخاب کنید</p>
              )}
            </div>
          </div>
          {formData.resultPublishDate && (
            <button
              type="button"
              onClick={() => {
                onFieldChange("resultPublishDate", null);
                onFieldChange("resultPublishTime", "");
              }}
              disabled={readOnly}
              className="text-xs text-red-500 hover:text-red-700 transition-colors cursor-pointer disabled:opacity-40"
            >
              × حذف زمان انتشار (بلافاصله پس از آزمون منتشر شود)
            </button>
          )}
        </SectionCard>

        {/* Sticky footer actions */}
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <p className="hidden text-xs text-gray-400 sm:block">
              {readOnly
                ? "این آزمون قفل شده و فقط قابل مشاهده است"
                : "فیلدهای ستاره‌دار الزامی هستند"}
            </p>
            <div className="flex w-full items-center justify-end gap-3 sm:w-auto">
              <button
                type="button"
                onClick={() => router.back()}
                className="rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 cursor-pointer"
              >
                {readOnly ? "بازگشت" : "انصراف"}
              </button>
              {!readOnly && (
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white shadow-sm shadow-primary/25 transition-all hover:bg-primary/90 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                >
                  {submitLabel}
                </button>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
