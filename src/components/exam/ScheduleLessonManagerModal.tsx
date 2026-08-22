"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  closestCorners,
  pointerWithin,
  rectIntersection,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import toast from "react-hot-toast";
import GripIcon from "@/components/icons/grip/GripIcon";
import EditIcon from "@/components/icons/edit/EditIcon";
import TrashIcon from "@/components/icons/trash/TrashIcon";
import PlusIcon from "@/components/icons/plus/PlusIcon";
import CloseIcon from "@/components/icons/close/CloseIcon";
import ClockIcon from "@/components/icons/clock/ClockIcon";
import { useConfirmDialog } from "@/components/ui/ConfirmDialog";
import { updateExamScheduleSettings } from "@/lib/api/exams";
import { getLessonSubjects, type LessonSubjectDto } from "@/lib/api/lessonSubjects";
import {
  addScheduleLessonSubject,
  createSchedule,
  deleteLessonSubjectSubTitles,
  deleteSchedule,
  editSchedule,
  editScheduleLessonSubjects,
  getScheduleLessonSubjects,
  getSchedules,
  moveScheduleLessonSubject,
  removeScheduleLessonSubject,
  reorderSchedules,
  setLessonSubjectSubTitles,
  type ExamScheduleItem,
  type ScheduleLessonSubTitle,
} from "@/lib/api/schedules";

// ---------- Types ----------

export type UiLessonSubjectItem = {
  id: string;
  name: string;
  coefficient?: number;
  subTitles: ScheduleLessonSubTitle[];
};

export type UiRangeItem = {
  id: string;
  title: string;
  durationMinutes: number;
  lessonSubjects: UiLessonSubjectItem[];
};

/** ردیف حالت بدون بازه: هر عنوان درسی = یک schedule تک‌عنوانی */
export type UiFlatSubjectItem = {
  scheduleId: string;
  lessonSubjectId: string;
  name: string;
  coefficient?: number;
  durationMinutes: number;
  subTitles: ScheduleLessonSubTitle[];
};

type SubTitleEditorTarget = {
  scheduleId: string;
  lessonSubjectId: string;
  parentName: string;
  subTitles: ScheduleLessonSubTitle[];
};

type ScheduleLessonManagerModalProps = {
  isOpen: boolean;
  onClose: () => void;
  examUUID: string;
  examDurationMinutes?: number;
  allowScheduleNavigation?: boolean;
  /** بعد از تغییر موفق داده‌ها (برای رفرش والد) */
  onDataChange?: () => void;
};

const RANGE_PREFIX = "r:";
const SUBJECT_PREFIX = "s:";
const CONTAINER_PREFIX = "c:";

function rangeDndId(id: string) {
  return `${RANGE_PREFIX}${id}`;
}
function subjectDndId(id: string) {
  return `${SUBJECT_PREFIX}${id}`;
}
function containerDndId(id: string) {
  return `${CONTAINER_PREFIX}${id}`;
}
function parsePrefixedId(value: string, prefix: string) {
  return value.startsWith(prefix) ? value.slice(prefix.length) : null;
}

function findSubjectRangeId(
  ranges: UiRangeItem[],
  subjectId: string,
): string | null {
  for (const range of ranges) {
    if (range.lessonSubjects.some((s) => s.id === subjectId)) return range.id;
  }
  return null;
}

/** اولویت با pointer داخل کانتینر، بعد تقاطع، بعد نزدیک‌ترین گوشه */
const rangesCollisionDetection: CollisionDetection = (args) => {
  const pointerCollisions = pointerWithin(args);
  if (pointerCollisions.length > 0) return pointerCollisions;
  const rectCollisions = rectIntersection(args);
  if (rectCollisions.length > 0) return rectCollisions;
  return closestCorners(args);
};

function getApiErrorMessage(error: unknown, fallback: string): string {
  if (
    error &&
    typeof error === "object" &&
    "response" in error &&
    error.response &&
    typeof error.response === "object" &&
    "data" in error.response
  ) {
    const data = error.response.data as { message?: string };
    if (data?.message) return data.message;
  }
  return fallback;
}

function mapSchedulesToRanges(schedules: ExamScheduleItem[]): UiRangeItem[] {
  return [...schedules]
    .sort((a, b) => a.order - b.order)
    .map((schedule) => ({
      id: schedule.uuid,
      title: schedule.title || `دفترچه ${schedule.order + 1}`,
      durationMinutes: schedule.duration,
      lessonSubjects: getScheduleLessonSubjects(schedule).map((item) => ({
        id: item.uuid,
        name: item.name,
        coefficient: item.coefficient ?? 1,
        subTitles: item.subTitles || [],
      })),
    }));
}

function mapSchedulesToFlat(schedules: ExamScheduleItem[]): UiFlatSubjectItem[] {
  const result: UiFlatSubjectItem[] = [];
  const sorted = [...schedules].sort((a, b) => a.order - b.order);

  for (const schedule of sorted) {
    const subjects = getScheduleLessonSubjects(schedule);
    if (subjects.length === 0) {
      result.push({
        scheduleId: schedule.uuid,
        lessonSubjectId: "",
        name: schedule.title || "بدون عنوان",
        coefficient: undefined,
        durationMinutes: schedule.duration,
        subTitles: [],
      });
      continue;
    }

    // در حالت flat انتظار می‌رود هر schedule یک عنوان داشته باشد؛
    // اگر چندتایی بود (داده قدیمی)، همه را نشان بده و مدت را بینشان تقسیم کن
    const n = subjects.length;
    const base = Math.floor((schedule.duration || 0) / n);
    const rem = (schedule.duration || 0) % n;
    subjects.forEach((subject, i) => {
      const duration =
        n === 1
          ? schedule.duration
          : Math.max(1, base + (i < rem ? 1 : 0));
      result.push({
        scheduleId: schedule.uuid,
        lessonSubjectId: subject.uuid,
        name: subject.name,
        coefficient: subject.coefficient ?? 1,
        durationMinutes: duration,
        subTitles: subject.subTitles || [],
      });
    });
  }

  return result;
}

// ---------- Modal: زیرعنوان درسی ----------

function LessonSubTitleEditorModal({
  target,
  busy,
  onClose,
  onSave,
  onRemove,
}: {
  target: SubTitleEditorTarget;
  busy: boolean;
  onClose: () => void;
  onSave: (names: [string, string]) => void;
  onRemove?: () => void;
}) {
  const [name1, setName1] = useState(target.subTitles[0]?.name || "");
  const [name2, setName2] = useState(target.subTitles[1]?.name || "");
  const hasExisting = target.subTitles.length === 2;
  const canSave = name1.trim().length > 0 && name2.trim().length > 0;

  useEffect(() => {
    setName1(target.subTitles[0]?.name || "");
    setName2(target.subTitles[1]?.name || "");
  }, [target]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="subtitle-editor-title"
        className="w-full max-w-lg overflow-hidden rounded-3xl border border-white/60 bg-white shadow-[0_24px_80px_-20px_rgba(15,23,42,0.45)]"
      >
        <div className="relative overflow-hidden px-6 pt-6 pb-5 bg-gradient-to-bl from-secondary/15 via-white to-primary/10">
          <div className="absolute -left-10 -top-10 h-32 w-32 rounded-full bg-primary/10 blur-2xl" />
          <div className="absolute -right-8 bottom-0 h-24 w-24 rounded-full bg-secondary/15 blur-2xl" />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-secondary mb-1">
                حداکثر دو زیرعنوان برای هر درس
              </p>
              <h3
                id="subtitle-editor-title"
                className="text-xl font-bold text-gray-900"
              >
                {hasExisting ? "ویرایش زیرعنوان‌های درسی" : "افزودن زیرعنوان درسی"}
              </h3>
              <p className="mt-1.5 text-sm text-gray-600">
                عنوان والد:{" "}
                <span className="font-semibold text-gray-800">
                  {target.parentName}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="p-2 rounded-xl text-gray-500 hover:bg-white/80 cursor-pointer disabled:opacity-50"
              aria-label="بستن"
            >
              <CloseIcon width={18} height={18} />
            </button>
          </div>
        </div>

        <div className="px-6 py-5 space-y-4">
          <p className="text-xs leading-6 text-gray-500 rounded-2xl bg-gray-50 border border-gray-100 px-3.5 py-3">
            دانش‌آموز می‌تواند یکی یا هر دو سری را پاسخ دهد؛ در کارنامه فقط سری با
            نمره بهتر لحاظ می‌شود. با ذخیره، سوالات فعلی عنوان والد به بخش «بدون
            عنوان درسی» منتقل می‌شوند.
          </p>

          <div className="space-y-3">
            <div>
              <label className="mb-1.5 flex items-center gap-2 text-sm font-medium text-gray-700">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                  ۱
                </span>
                زیر عنوان درسی ۱
              </label>
              <input
                type="text"
                value={name1}
                onChange={(e) => setName1(e.target.value)}
                disabled={busy}
                placeholder={`مثلاً ${target.parentName} ۲`}
                className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm shadow-sm transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
                autoFocus
              />
            </div>
            <div>
              <label className="mb-1.5 flex items-center gap-2 text-sm font-medium text-gray-700">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-secondary/15 text-xs font-bold text-secondary">
                  ۲
                </span>
                زیر عنوان درسی ۲
              </label>
              <input
                type="text"
                value={name2}
                onChange={(e) => setName2(e.target.value)}
                disabled={busy}
                placeholder={`مثلاً ${target.parentName} ۳`}
                className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm shadow-sm transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 bg-gray-50/80 px-6 py-4">
          {hasExisting && onRemove ? (
            <button
              type="button"
              onClick={onRemove}
              disabled={busy}
              className="px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-xl cursor-pointer disabled:opacity-50"
            >
              حذف زیرعنوان‌ها
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2 mr-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="px-4 py-2 text-sm text-gray-600 hover:bg-white rounded-xl cursor-pointer disabled:opacity-50"
            >
              انصراف
            </button>
            <button
              type="button"
              disabled={busy || !canSave}
              onClick={() => onSave([name1.trim(), name2.trim()])}
              className="px-5 py-2 text-sm font-medium bg-primary text-white rounded-xl hover:bg-primary/90 cursor-pointer disabled:opacity-50 shadow-sm"
            >
              {hasExisting ? "ذخیره تغییرات" : "ثبت زیرعنوان‌ها"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- Sortable: عنوان درسی داخل بازه ----------

function SortableLessonSubjectRow({
  item,
  rangeId,
  onRemove,
  onManageSubTitles,
  disabled,
}: {
  item: UiLessonSubjectItem;
  rangeId: string;
  onRemove: () => void;
  onManageSubTitles: () => void;
  disabled?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({
      id: subjectDndId(item.id),
      data: { type: "subject", subjectId: item.id, rangeId },
      disabled,
    });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.55 : 1,
  };

  const hasSubTitles = item.subTitles.length === 2;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="rounded-xl border border-gray-100 bg-white px-2.5 py-2 shadow-sm"
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          {...attributes}
          {...listeners}
          disabled={disabled}
          className="shrink-0 text-gray-400 hover:text-gray-600 cursor-grab active:cursor-grabbing p-0.5 disabled:opacity-50"
          aria-label="جابجایی عنوان درسی"
        >
          <GripIcon width={16} height={16} />
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="block text-sm text-gray-800 truncate">{item.name}</span>
            {item.coefficient != null ? (
              <span className="shrink-0 inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-100">
                ضریب {Number(item.coefficient).toLocaleString("fa-IR")}
              </span>
            ) : null}
          </div>
          {hasSubTitles ? (
            <div className="mt-1 flex flex-wrap gap-1">
              {item.subTitles.map((sub) => (
                <span
                  key={sub.uuid}
                  className="inline-flex max-w-full truncate rounded-full bg-secondary/10 px-2 py-0.5 text-[10px] font-medium text-secondary"
                >
                  {sub.name}
                </span>
              ))}
            </div>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onManageSubTitles}
          disabled={disabled}
          className={`shrink-0 rounded-lg px-2 py-1 text-[11px] font-medium cursor-pointer transition-colors disabled:opacity-50 ${
            hasSubTitles
              ? "bg-primary/10 text-primary hover:bg-primary/15"
              : "bg-secondary/10 text-secondary hover:bg-secondary/15"
          }`}
          title={hasSubTitles ? "ویرایش زیرعنوان درسی" : "افزودن زیر عنوان درسی"}
        >
          {hasSubTitles ? "ویرایش زیرعنوان" : "افزودن زیر عنوان درسی"}
        </button>
        <button
          type="button"
          onClick={onRemove}
          disabled={disabled}
          className="shrink-0 p-1 rounded-md text-red-600 hover:bg-red-50 cursor-pointer disabled:opacity-50"
          aria-label="حذف عنوان درسی"
        >
          <TrashIcon width={15} height={15} />
        </button>
      </div>
    </div>
  );
}

// ---------- Sortable: عنوان درسی بدون بازه ----------

function SortableFlatSubjectRow({
  item,
  onRemove,
  onDurationCommit,
  onManageSubTitles,
  disabled,
}: {
  item: UiFlatSubjectItem;
  onRemove: () => void;
  onDurationCommit: (value: number) => void;
  onManageSubTitles: () => void;
  disabled?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: item.scheduleId });
  const [localDuration, setLocalDuration] = useState(String(item.durationMinutes));

  useEffect(() => {
    setLocalDuration(String(item.durationMinutes));
  }, [item.durationMinutes]);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.55 : 1,
  };

  const hasSubTitles = item.subTitles.length === 2;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-white px-3 py-3 shadow-sm"
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <button
            type="button"
            {...attributes}
            {...listeners}
            disabled={disabled}
            className="shrink-0 text-gray-400 hover:text-gray-600 cursor-grab active:cursor-grabbing p-0.5 disabled:opacity-50"
            aria-label="جابجایی عنوان درسی"
          >
            <GripIcon width={18} height={18} />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="block text-sm font-medium text-gray-800 truncate">
                {item.name}
              </span>
              {item.coefficient != null ? (
                <span className="shrink-0 inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-100">
                  ضریب {Number(item.coefficient).toLocaleString("fa-IR")}
                </span>
              ) : null}
            </div>
            {hasSubTitles ? (
              <div className="mt-1 flex flex-wrap gap-1">
                {item.subTitles.map((sub) => (
                  <span
                    key={sub.uuid}
                    className="inline-flex max-w-full truncate rounded-full bg-secondary/10 px-2 py-0.5 text-[10px] font-medium text-secondary"
                  >
                    {sub.name}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-2 sm:w-44 shrink-0">
          <label className="text-xs text-gray-500 whitespace-nowrap">مدت (دقیقه)</label>
          <input
            type="number"
            min={1}
            disabled={disabled}
            value={localDuration}
            onChange={(e) => setLocalDuration(e.target.value)}
            onBlur={() => {
              const next = Number(localDuration);
              if (!Number.isFinite(next) || next <= 0) {
                setLocalDuration(String(item.durationMinutes));
                return;
              }
              if (next !== item.durationMinutes) onDurationCommit(next);
            }}
            className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary focus:border-transparent disabled:opacity-50"
          />
        </div>

        <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
          <button
            type="button"
            onClick={onManageSubTitles}
            disabled={disabled || !item.lessonSubjectId}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer transition-colors disabled:opacity-50 ${
              hasSubTitles
                ? "bg-primary/10 text-primary hover:bg-primary/15"
                : "bg-secondary/10 text-secondary hover:bg-secondary/15"
            }`}
          >
            {hasSubTitles ? "ویرایش زیرعنوان" : "افزودن زیر عنوان درسی"}
          </button>
          <button
            type="button"
            onClick={onRemove}
            disabled={disabled}
            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer disabled:opacity-50"
            aria-label="حذف عنوان درسی"
          >
            <TrashIcon width={16} height={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------- Sortable: کارت بازه ----------

function SortableRangeCard({
  range,
  availableSubjects,
  usedSubjectIds,
  busy,
  rangeDragDisabled,
  onEdit,
  onDelete,
  onAddSubject,
  onRemoveSubject,
  onManageSubTitles,
}: {
  range: UiRangeItem;
  availableSubjects: LessonSubjectDto[];
  usedSubjectIds: Set<string>;
  busy: boolean;
  rangeDragDisabled?: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onAddSubject: (lessonSubjectUUID: string) => void;
  onRemoveSubject: (lessonSubjectId: string) => void;
  onManageSubTitles: (subject: UiLessonSubjectItem) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({
      id: rangeDndId(range.id),
      data: { type: "range", rangeId: range.id },
      disabled: busy || rangeDragDisabled,
    });

  const { setNodeRef: setDroppableRef, isOver } = useDroppable({
    id: containerDndId(range.id),
    data: { type: "container", rangeId: range.id },
  });

  const [selectedSubject, setSelectedSubject] = useState("");
  const [showAddSubject, setShowAddSubject] = useState(false);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };

  const unusedSubjects = availableSubjects.filter(
    (item) => !usedSubjectIds.has(item.uuid),
  );

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
        <div className="p-4 border-b md:border-b-0 md:border-l border-gray-100 bg-gradient-to-bl from-secondary/5 to-transparent">
          <div className="flex items-start gap-3">
            <button
              type="button"
              {...attributes}
              {...listeners}
              disabled={busy || rangeDragDisabled}
              className="mt-0.5 shrink-0 text-gray-400 hover:text-gray-600 cursor-grab active:cursor-grabbing p-1 rounded-lg hover:bg-white/80 disabled:opacity-50"
              aria-label="جابجایی دفترچه"
            >
              <GripIcon width={18} height={18} />
            </button>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-gray-800 truncate">{range.title}</p>
              <div className="mt-1.5 flex items-center gap-1.5 text-sm text-gray-500">
                <ClockIcon width={16} height={16} fill="#6b7280" />
                <span>{range.durationMinutes} دقیقه</span>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onEdit}
                disabled={busy}
                className="p-1.5 rounded-lg text-gray-600 hover:bg-gray-100 cursor-pointer disabled:opacity-50"
                aria-label="ویرایش دفترچه"
              >
                <EditIcon width={16} height={16} />
              </button>
              <button
                type="button"
                onClick={onDelete}
                disabled={busy}
                className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer disabled:opacity-50"
                aria-label="حذف دفترچه"
              >
                <TrashIcon width={16} height={16} />
              </button>
            </div>
          </div>
        </div>

        <div className="p-4 bg-gray-50/80">
          <p className="text-xs font-medium text-gray-500 mb-2">
            عناوین درسی این دفترچه
            <span className="font-normal text-gray-400 mr-1">
              (می‌توانید به دفترچه دیگر بکشید)
            </span>
          </p>
          <SortableContext
            items={range.lessonSubjects.map((s) => subjectDndId(s.id))}
            strategy={verticalListSortingStrategy}
          >
            <div
              ref={setDroppableRef}
              className={`space-y-2 min-h-[3rem] rounded-xl p-1 transition-colors ${
                isOver ? "bg-primary/10 ring-2 ring-primary/30" : ""
              }`}
            >
              {range.lessonSubjects.length === 0 ? (
                <p className="text-xs text-gray-400 py-2 text-center">
                  اینجا رها کنید یا عنوان اضافه کنید
                </p>
              ) : (
                range.lessonSubjects.map((subject) => (
                  <SortableLessonSubjectRow
                    key={subject.id}
                    item={subject}
                    rangeId={range.id}
                    disabled={busy}
                    onRemove={() => onRemoveSubject(subject.id)}
                    onManageSubTitles={() => onManageSubTitles(subject)}
                  />
                ))
              )}
            </div>
          </SortableContext>

          {showAddSubject ? (
            <div className="mt-3 flex flex-col gap-2">
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                disabled={busy}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-primary focus:border-transparent cursor-pointer bg-white"
              >
                <option value="">انتخاب عنوان درسی</option>
                {unusedSubjects.map((item) => (
                  <option key={item.uuid} value={item.uuid}>
                    {item.name}
                    {item.coefficient != null
                      ? ` (ضریب ${item.coefficient})`
                      : ""}
                  </option>
                ))}
              </select>
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddSubject(false);
                    setSelectedSubject("");
                  }}
                  className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  disabled={!selectedSubject || busy}
                  onClick={() => {
                    onAddSubject(selectedSubject);
                    setSelectedSubject("");
                    setShowAddSubject(false);
                  }}
                  className="px-3 py-1.5 text-sm bg-primary text-white rounded-lg hover:bg-primary/90 cursor-pointer disabled:opacity-50"
                >
                  افزودن
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowAddSubject(true)}
              disabled={busy || unusedSubjects.length === 0}
              className="mt-3 w-full flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium text-secondary bg-secondary/10 hover:bg-secondary/15 rounded-xl cursor-pointer transition-colors disabled:opacity-50"
            >
              <PlusIcon width={16} height={16} />
              افزودن عنوان درسی
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- Modal ----------

export default function ScheduleLessonManagerModal({
  isOpen,
  onClose,
  examUUID,
  examDurationMinutes = 0,
  allowScheduleNavigation = false,
  onDataChange,
}: ScheduleLessonManagerModalProps) {
  const { showConfirm, ConfirmDialogComponent } = useConfirmDialog();

  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hasTimeRanges, setHasTimeRanges] = useState(true);
  const [ranges, setRanges] = useState<UiRangeItem[]>([]);
  const [flatSubjects, setFlatSubjects] = useState<UiFlatSubjectItem[]>([]);
  const [availableSubjects, setAvailableSubjects] = useState<LessonSubjectDto[]>([]);
  const [examDuration, setExamDuration] = useState(examDurationMinutes);

  const [rangeFormOpen, setRangeFormOpen] = useState(false);
  const [editingRangeId, setEditingRangeId] = useState<string | null>(null);
  const [rangeForm, setRangeForm] = useState({ title: "", duration: "" });

  const [flatAddOpen, setFlatAddOpen] = useState(false);
  const [flatSelectedSubject, setFlatSelectedSubject] = useState("");
  const [flatDuration, setFlatDuration] = useState("");
  const [subTitleEditor, setSubTitleEditor] =
    useState<SubTitleEditorTarget | null>(null);
  const [activeDragType, setActiveDragType] = useState<"range" | "subject" | null>(
    null,
  );
  /** بازه مبدأ عنوان درسی در شروع درگ (برای persist بعد از onDragOver) */
  const [dragOriginRangeId, setDragOriginRangeId] = useState<string | null>(null);
  const dragOriginRangeIdRef = useRef<string | null>(null);
  const pendingSubjectMoveRef = useRef<{
    subjectId: string;
    fromRangeId: string;
    toRangeId: string;
    toIndex: number;
  } | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  const totalAllocatedMinutes = useMemo(() => {
    if (hasTimeRanges) {
      return ranges.reduce((sum, r) => sum + (r.durationMinutes || 0), 0);
    }
    return flatSubjects.reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
  }, [hasTimeRanges, ranges, flatSubjects]);

  const isOverBudget = totalAllocatedMinutes > examDuration;

  const applySchedulesToState = useCallback(
    (schedules: ExamScheduleItem[], useTimeRanges: boolean) => {
      if (useTimeRanges) {
        setRanges(mapSchedulesToRanges(schedules));
        setFlatSubjects([]);
      } else {
        setFlatSubjects(mapSchedulesToFlat(schedules));
        setRanges([]);
      }
    },
    [],
  );

  const reload = useCallback(async () => {
    if (!examUUID) return;
    setLoading(true);
    try {
      const [schedulesRes, subjects] = await Promise.all([
        getSchedules(examUUID),
        getLessonSubjects({ examUUID }),
      ]);
      const useTimeRanges =
        schedulesRes.scheduleSettings?.useTimeRanges !== undefined
          ? Boolean(schedulesRes.scheduleSettings.useTimeRanges)
          : true;
      setHasTimeRanges(useTimeRanges);
      setExamDuration(schedulesRes.duration ?? examDurationMinutes);
      setAvailableSubjects(subjects);
      applySchedulesToState(schedulesRes.schedules || [], useTimeRanges);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "دریافت اطلاعات زمان‌بندی ناموفق بود"));
    } finally {
      setLoading(false);
    }
  }, [examUUID, examDurationMinutes, applySchedulesToState]);

  useEffect(() => {
    if (!isOpen) return;
    reload();
  }, [isOpen, reload]);

  useEffect(() => {
    setExamDuration(examDurationMinutes);
  }, [examDurationMinutes]);

  const usedSubjectIdsInRanges = useMemo(() => {
    const ids = new Set<string>();
    for (const range of ranges) {
      for (const subject of range.lessonSubjects) {
        ids.add(subject.id);
      }
    }
    return ids;
  }, [ranges]);

  if (!isOpen) return null;

  const notifyParent = () => onDataChange?.();

  const wouldExceedBudget = (extraMinutes: number, excludeScheduleId?: string) => {
    const current = hasTimeRanges
      ? ranges.reduce(
          (sum, r) =>
            excludeScheduleId && r.id === excludeScheduleId
              ? sum
              : sum + r.durationMinutes,
          0,
        )
      : flatSubjects.reduce(
          (sum, s) =>
            excludeScheduleId && s.scheduleId === excludeScheduleId
              ? sum
              : sum + s.durationMinutes,
          0,
        );
    return current + extraMinutes > examDuration;
  };

  const showBudgetWarningToast = () => {
    toast.error(
      "مجموع زمان‌ها بیشتر از مدت کل آزمون است. در صورت نیاز به زمان بیشتر، از تنظیمات آزمون زمان کل را ویرایش کنید.",
    );
  };

  // --- toggle حالت بازه / عناوین ---
  const applyToggleTimeRanges = async (next: boolean) => {
    setBusy(true);
    try {
      await updateExamScheduleSettings(examUUID, {
        enabled: true,
        allowScheduleNavigation,
        useTimeRanges: next,
      });
      setHasTimeRanges(next);
      const data = await getSchedules(examUUID);
      applySchedulesToState(data.schedules || [], next);
      toast.success(
        next
          ? "حالت دفترچه‌ها فعال شد — عناوین درسی حفظ شدند"
          : "حالت بدون دفترچه فعال شد — همه عناوین درسی حفظ شدند",
      );
      notifyParent();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "ذخیره تنظیمات ناموفق بود"));
    } finally {
      setBusy(false);
    }
  };

  const handleToggleTimeRanges = () => {
    if (busy || loading) return;
    const next = !hasTimeRanges;
    showConfirm({
      title: next ? "فعال‌سازی دفترچه‌ها" : "غیرفعال‌سازی دفترچه‌ها",
      message:
        "با تغییر حالت فعال/غیرفعال بودن دفترچه‌ها ممکن است ترتیب به هم بریزد. اطمینان دارید؟",
      confirmLabel: "تایید",
      cancelLabel: "انصراف",
      onConfirm: () => {
        void applyToggleTimeRanges(next);
      },
    });
  };

  // --- بازه‌ها ---
  const openCreateRangeForm = () => {
    setEditingRangeId(null);
    setRangeForm({ title: "", duration: "" });
    setRangeFormOpen(true);
  };

  const openEditRangeForm = (range: UiRangeItem) => {
    setEditingRangeId(range.id);
    setRangeForm({
      title: range.title,
      duration: String(range.durationMinutes),
    });
    setRangeFormOpen(true);
  };

  const handleSaveRangeForm = async () => {
    const duration = Number(rangeForm.duration);
    if (!Number.isFinite(duration) || duration <= 0) {
      toast.error("مدت دفترچه الزامی است");
      return;
    }
    if (wouldExceedBudget(duration, editingRangeId || undefined)) {
      showBudgetWarningToast();
      return;
    }

    setBusy(true);
    try {
      if (editingRangeId) {
        await editSchedule({
          examUUID,
          scheduleUUID: editingRangeId,
          title: rangeForm.title.trim() || undefined,
          duration,
        });
        toast.success("دفترچه ویرایش شد");
      } else {
        await createSchedule({
          examUUID,
          title: rangeForm.title.trim() || undefined,
          duration,
        });
        // اطمینان از حالت بازه
        await updateExamScheduleSettings(examUUID, {
          enabled: true,
          allowScheduleNavigation,
          useTimeRanges: true,
        });
        toast.success("دفترچه اضافه شد");
      }
      setRangeFormOpen(false);
      setEditingRangeId(null);
      setRangeForm({ title: "", duration: "" });
      await reload();
      notifyParent();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "ذخیره دفترچه ناموفق بود"));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteRange = (rangeId: string) => {
    showConfirm({
      title: "حذف دفترچه",
      message:
        "این دفترچه حذف شود؟\nسوالات متصل به آن به بخش «سوالات بدون عنوان درسی» منتقل می‌شوند و خودکار به عنوان جدید وصل نمی‌شوند.",
      confirmLabel: "حذف دفترچه",
      onConfirm: async () => {
        setBusy(true);
        try {
          await deleteSchedule({ examUUID, scheduleUUID: rangeId });
          toast.success("دفترچه حذف شد");
          await reload();
          notifyParent();
        } catch (error) {
          toast.error(getApiErrorMessage(error, "حذف دفترچه ناموفق بود"));
        } finally {
          setBusy(false);
        }
      },
    });
  };

  const handleRangesDragStart = (event: {
    active: { id: string | number; data: { current?: { rangeId?: string } } };
  }) => {
    const id = String(event.active.id);
    pendingSubjectMoveRef.current = null;
    if (id.startsWith(SUBJECT_PREFIX)) {
      setActiveDragType("subject");
      const subjectId = parsePrefixedId(id, SUBJECT_PREFIX);
      const origin =
        event.active.data.current?.rangeId ||
        (subjectId ? findSubjectRangeId(ranges, subjectId) : null);
      dragOriginRangeIdRef.current = origin;
      setDragOriginRangeId(origin);
    } else if (id.startsWith(RANGE_PREFIX)) {
      setActiveDragType("range");
      dragOriginRangeIdRef.current = null;
      setDragOriginRangeId(null);
    } else {
      setActiveDragType(null);
      dragOriginRangeIdRef.current = null;
      setDragOriginRangeId(null);
    }
  };

  const handleRangesDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    const activeSubjectId = parsePrefixedId(activeId, SUBJECT_PREFIX);
    if (!activeSubjectId) return;

    setRanges((prev) => {
      const fromRangeId = findSubjectRangeId(prev, activeSubjectId);
      if (!fromRangeId) return prev;

      let toRangeId =
        parsePrefixedId(overId, CONTAINER_PREFIX) ||
        parsePrefixedId(overId, RANGE_PREFIX);
      const overSubjectId = parsePrefixedId(overId, SUBJECT_PREFIX);
      if (overSubjectId) {
        toRangeId = findSubjectRangeId(prev, overSubjectId);
      }
      if (!toRangeId || fromRangeId === toRangeId) return prev;

      const fromRange = prev.find((r) => r.id === fromRangeId);
      const subject = fromRange?.lessonSubjects.find((s) => s.id === activeSubjectId);
      if (!subject) return prev;

      const originForPersist = dragOriginRangeIdRef.current || fromRangeId;
      let insertAt = 0;
      const nextRanges = prev.map((r) => {
        if (r.id === fromRangeId) {
          return {
            ...r,
            lessonSubjects: r.lessonSubjects.filter((s) => s.id !== activeSubjectId),
          };
        }
        if (r.id === toRangeId) {
          if (r.lessonSubjects.some((s) => s.id === activeSubjectId)) return r;
          const next = [...r.lessonSubjects];
          if (overSubjectId) {
            const idx = next.findIndex((s) => s.id === overSubjectId);
            insertAt = idx >= 0 ? idx : next.length;
            next.splice(insertAt, 0, subject);
          } else {
            insertAt = next.length;
            next.push(subject);
          }
          return { ...r, lessonSubjects: next };
        }
        return r;
      });

      pendingSubjectMoveRef.current = {
        subjectId: activeSubjectId,
        fromRangeId: originForPersist,
        toRangeId,
        toIndex: insertAt,
      };

      return nextRanges;
    });
  };

  const handleRangesDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    const originRangeId = dragOriginRangeIdRef.current || dragOriginRangeId;
    const pendingMove = pendingSubjectMoveRef.current;
    setActiveDragType(null);
    dragOriginRangeIdRef.current = null;
    setDragOriginRangeId(null);
    pendingSubjectMoveRef.current = null;

    if (!over) {
      await reload();
      return;
    }

    const activeId = String(active.id);
    const overId = String(over.id);

    // جابجایی خود بازه‌ها
    const activeRangeId = parsePrefixedId(activeId, RANGE_PREFIX);
    if (activeRangeId) {
      const overRangeId =
        parsePrefixedId(overId, RANGE_PREFIX) ||
        parsePrefixedId(overId, CONTAINER_PREFIX);
      if (!overRangeId || activeRangeId === overRangeId) return;

      const oldIndex = ranges.findIndex((r) => r.id === activeRangeId);
      const newIndex = ranges.findIndex((r) => r.id === overRangeId);
      if (oldIndex < 0 || newIndex < 0) return;

      const next = arrayMove(ranges, oldIndex, newIndex);
      setRanges(next);
      setBusy(true);
      try {
        await reorderSchedules({
          examUUID,
          items: next.map((item, index) => ({
            scheduleUUID: item.id,
            order: index,
          })),
        });
        notifyParent();
      } catch (error) {
        toast.error(getApiErrorMessage(error, "مرتب‌سازی دفترچه‌ها ناموفق بود"));
        await reload();
      } finally {
        setBusy(false);
      }
      return;
    }

    const activeSubjectId = parsePrefixedId(activeId, SUBJECT_PREFIX);
    if (!activeSubjectId) return;

    // انتقال بین بازه‌ها — از pending که در onDragOver ثبت شده
    if (
      pendingMove &&
      pendingMove.subjectId === activeSubjectId &&
      pendingMove.fromRangeId !== pendingMove.toRangeId
    ) {
      setBusy(true);
      try {
        await moveScheduleLessonSubject({
          examUUID,
          fromScheduleUUID: pendingMove.fromRangeId,
          toScheduleUUID: pendingMove.toRangeId,
          lessonSubjectUUID: pendingMove.subjectId,
          toIndex: pendingMove.toIndex,
        });
        toast.success("عنوان درسی به دفترچه دیگر منتقل شد");
        await reload();
        notifyParent();
      } catch (error) {
        toast.error(getApiErrorMessage(error, "انتقال عنوان درسی ناموفق بود"));
        await reload();
      } finally {
        setBusy(false);
      }
      return;
    }

    // همان بازه: مرتب‌سازی داخلی
    const fromRangeId =
      originRangeId || findSubjectRangeId(ranges, activeSubjectId);
    if (!fromRangeId) return;

    const range = ranges.find((r) => r.id === fromRangeId);
    if (!range) return;

    const overSubjectId = parsePrefixedId(overId, SUBJECT_PREFIX);
    let nextSubjects = [...range.lessonSubjects];
    if (overSubjectId && overSubjectId !== activeSubjectId) {
      const oldIndex = nextSubjects.findIndex((s) => s.id === activeSubjectId);
      const newIndex = nextSubjects.findIndex((s) => s.id === overSubjectId);
      if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return;
      nextSubjects = arrayMove(nextSubjects, oldIndex, newIndex);
      setRanges((prev) =>
        prev.map((r) =>
          r.id === fromRangeId ? { ...r, lessonSubjects: nextSubjects } : r,
        ),
      );
    } else {
      return;
    }

    setBusy(true);
    try {
      await editScheduleLessonSubjects({
        examUUID,
        scheduleUUID: fromRangeId,
        lessonSubjectUUIDs: nextSubjects.map((s) => s.id),
      });
      notifyParent();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "مرتب‌سازی عناوین درسی ناموفق بود"));
      await reload();
    } finally {
      setBusy(false);
    }
  };

  const handleAddSubjectToRange = async (
    rangeId: string,
    lessonSubjectUUID: string,
  ) => {
    setBusy(true);
    try {
      await addScheduleLessonSubject({
        examUUID,
        scheduleUUID: rangeId,
        lessonSubjectUUID,
      });
      toast.success("عنوان درسی به دفترچه اضافه شد");
      await reload();
      notifyParent();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "افزودن عنوان درسی ناموفق بود"));
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveSubjectFromRange = (
    rangeId: string,
    lessonSubjectId: string,
  ) => {
    showConfirm({
      title: "حذف عنوان درسی",
      message:
        "این عنوان درسی از دفترچه حذف شود؟\nسوالات آن به «سوالات بدون عنوان درسی» می‌روند و فقط با انتخاب دستی جابه‌جا می‌شوند.",
      confirmLabel: "حذف عنوان",
      onConfirm: async () => {
        setBusy(true);
        try {
          await removeScheduleLessonSubject({
            examUUID,
            scheduleUUID: rangeId,
            lessonSubjectUUID: lessonSubjectId,
          });
          toast.success("عنوان درسی حذف شد");
          await reload();
          notifyParent();
        } catch (error) {
          toast.error(getApiErrorMessage(error, "حذف عنوان درسی ناموفق بود"));
        } finally {
          setBusy(false);
        }
      },
    });
  };

  const openSubTitleEditor = (target: SubTitleEditorTarget) => {
    setSubTitleEditor(target);
  };

  const handleSaveSubTitles = async (names: [string, string]) => {
    if (!subTitleEditor) return;
    if (names[0] === names[1]) {
      toast.error("نام دو زیرعنوان نباید یکسان باشد");
      return;
    }

    setBusy(true);
    try {
      await setLessonSubjectSubTitles({
        examUUID,
        scheduleUUID: subTitleEditor.scheduleId,
        lessonSubjectUUID: subTitleEditor.lessonSubjectId,
        subTitles: names,
      });
      toast.success(
        subTitleEditor.subTitles.length === 2
          ? "زیرعنوان‌های درسی به‌روزرسانی شد"
          : "زیرعنوان‌های درسی اضافه شد",
      );
      setSubTitleEditor(null);
      await reload();
      notifyParent();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "ذخیره زیرعنوان‌های درسی ناموفق بود"));
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveSubTitles = () => {
    if (!subTitleEditor) return;
    const target = subTitleEditor;
    showConfirm({
      title: "حذف زیرعنوان‌های درسی",
      message:
        "زیرعنوان‌ها حذف شوند؟\nسوالات متصل به زیرعنوان‌ها به «سوالات بدون عنوان درسی» منتقل می‌شوند.",
      confirmLabel: "حذف زیرعنوان‌ها",
      onConfirm: async () => {
        setBusy(true);
        try {
          await deleteLessonSubjectSubTitles({
            examUUID,
            lessonSubjectUUID: target.lessonSubjectId,
          });
          toast.success("زیرعنوان‌های درسی حذف شد");
          setSubTitleEditor(null);
          await reload();
          notifyParent();
        } catch (error) {
          toast.error(getApiErrorMessage(error, "حذف زیرعنوان‌های درسی ناموفق بود"));
        } finally {
          setBusy(false);
        }
      },
    });
  };

  // --- حالت flat ---
  const unusedFlatSubjects = availableSubjects.filter(
    (item) => !flatSubjects.some((s) => s.lessonSubjectId === item.uuid),
  );

  const handleAddFlatSubject = async () => {
    const option = availableSubjects.find((s) => s.uuid === flatSelectedSubject);
    const duration = Number(flatDuration);
    if (!option || !Number.isFinite(duration) || duration <= 0) {
      toast.error("عنوان درسی و مدت الزامی است");
      return;
    }
    if (wouldExceedBudget(duration)) {
      showBudgetWarningToast();
      return;
    }

    setBusy(true);
    try {
      await updateExamScheduleSettings(examUUID, {
        enabled: true,
        allowScheduleNavigation,
        useTimeRanges: false,
      });
      const created = await createSchedule({
        examUUID,
        title: option.name,
        duration,
      });
      if (created?.uuid) {
        await addScheduleLessonSubject({
          examUUID,
          scheduleUUID: created.uuid,
          lessonSubjectUUID: option.uuid,
        });
      }
      toast.success("عنوان درسی اضافه شد");
      setFlatAddOpen(false);
      setFlatSelectedSubject("");
      setFlatDuration("");
      await reload();
      notifyParent();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "افزودن عنوان درسی ناموفق بود"));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteFlatSubject = (scheduleId: string) => {
    showConfirm({
      title: "حذف عنوان درسی",
      message:
        "این عنوان درسی و زمان آن حذف شود؟\nسوالات آن به «سوالات بدون عنوان درسی» می‌روند و فقط با انتخاب دستی جابه‌جا می‌شوند.",
      confirmLabel: "حذف",
      onConfirm: async () => {
        setBusy(true);
        try {
          await deleteSchedule({ examUUID, scheduleUUID: scheduleId });
          toast.success("عنوان درسی حذف شد");
          await reload();
          notifyParent();
        } catch (error) {
          toast.error(getApiErrorMessage(error, "حذف عنوان درسی ناموفق بود"));
        } finally {
          setBusy(false);
        }
      },
    });
  };

  const handleFlatDurationCommit = async (
    scheduleId: string,
    duration: number,
  ) => {
    if (wouldExceedBudget(duration, scheduleId)) {
      showBudgetWarningToast();
      await reload();
      return;
    }
    setBusy(true);
    try {
      await editSchedule({ examUUID, scheduleUUID: scheduleId, duration });
      toast.success("مدت زمان ذخیره شد");
      await reload();
      notifyParent();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "ذخیره مدت زمان ناموفق بود"));
      await reload();
    } finally {
      setBusy(false);
    }
  };

  const handleFlatDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = flatSubjects.findIndex((s) => s.scheduleId === active.id);
    const newIndex = flatSubjects.findIndex((s) => s.scheduleId === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const next = arrayMove(flatSubjects, oldIndex, newIndex);
    setFlatSubjects(next);
    setBusy(true);
    try {
      await reorderSchedules({
        examUUID,
        items: next.map((item, index) => ({
          scheduleUUID: item.scheduleId,
          order: index,
        })),
      });
      notifyParent();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "مرتب‌سازی عناوین درسی ناموفق بود"));
      await reload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 backdrop-blur-xs bg-white/10 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-gray-100 shrink-0">
          <h2 className="text-xl font-bold text-gray-800">
            مدیریت دفترچه‌ها و عناوین درسی
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-gray-500 hover:bg-gray-100 cursor-pointer transition-colors"
            aria-label="بستن"
          >
            <CloseIcon width={20} height={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <section className="rounded-2xl border border-gray-100 bg-gray-50 px-4 py-4">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div>
                <p className="font-medium text-gray-800 text-sm sm:text-base">
                  آزمون دارای دفترچه میباشد؟
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  در حالت خاموش، فقط عناوین درسی با مدت زمان جداگانه مدیریت می‌شوند.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={hasTimeRanges}
                dir="ltr"
                disabled={busy || loading}
                onClick={handleToggleTimeRanges}
                className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:opacity-50 ${
                  hasTimeRanges ? "bg-primary" : "bg-gray-300"
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                    hasTimeRanges ? "translate-x-7" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-3 text-xs sm:text-sm text-gray-600">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-gray-100">
                <ClockIcon width={14} height={14} fill="#6b7280" />
                مدت کل آزمون: {examDuration} دقیقه
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border ${
                  isOverBudget
                    ? "bg-amber-50 border-amber-200 text-amber-800"
                    : "bg-white border-gray-100"
                }`}
              >
                مجموع تخصیص‌یافته: {totalAllocatedMinutes} دقیقه
              </span>
            </div>

            {/* هشدار تجاوز از مدت کل آزمون */}
            {isOverBudget && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900 leading-relaxed">
                مجموع زمان‌های تعریف‌شده از مدت کل آزمون بیشتر است. در صورت نیاز
                به زمان بیشتر، از تنظیمات آزمون زمان کل را ویرایش کنید.
              </div>
            )}
          </section>

          {loading ? (
            <p className="text-center text-gray-500 py-10 text-sm">
              در حال بارگذاری...
            </p>
          ) : hasTimeRanges ? (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-gray-700">دفترچه‌ها</h3>
                <button
                  type="button"
                  onClick={openCreateRangeForm}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium bg-primary text-white rounded-xl hover:bg-primary/90 cursor-pointer disabled:opacity-50"
                >
                  <PlusIcon width={16} height={16} />
                  افزودن دفترچه
                </button>
              </div>

              {rangeFormOpen && (
                <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 space-y-3">
                  <p className="text-sm font-semibold text-gray-800">
                    {editingRangeId ? "ویرایش دفترچه" : "دفترچه جدید"}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1.5">
                        عنوان دفترچه
                      </label>
                      <input
                        type="text"
                        value={rangeForm.title}
                        onChange={(e) =>
                          setRangeForm((prev) => ({ ...prev, title: e.target.value }))
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-primary focus:border-transparent"
                        placeholder="مثلاً تایم اول"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1.5">
                        مدت (دقیقه)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={rangeForm.duration}
                        onChange={(e) =>
                          setRangeForm((prev) => ({
                            ...prev,
                            duration: e.target.value,
                          }))
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-primary focus:border-transparent"
                        placeholder="۳۰"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setRangeFormOpen(false);
                        setEditingRangeId(null);
                      }}
                      className="px-4 py-2 text-sm text-gray-600 hover:bg-white rounded-xl cursor-pointer"
                    >
                      انصراف
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveRangeForm}
                      disabled={busy}
                      className="px-4 py-2 text-sm bg-primary text-white rounded-xl hover:bg-primary/90 cursor-pointer disabled:opacity-50"
                    >
                      {editingRangeId ? "ذخیره ویرایش" : "افزودن دفترچه"}
                    </button>
                  </div>
                </div>
              )}

              {ranges.length === 0 ? (
                <div className="text-center py-10 rounded-2xl border border-dashed border-gray-200 bg-gray-50">
                  <p className="text-sm text-gray-500">هنوز دفترچه‌ای تعریف نشده است.</p>
                </div>
              ) : (
                <DndContext
                  sensors={sensors}
                  collisionDetection={rangesCollisionDetection}
                  onDragStart={handleRangesDragStart}
                  onDragOver={handleRangesDragOver}
                  onDragEnd={handleRangesDragEnd}
                  onDragCancel={() => {
                    setActiveDragType(null);
                    dragOriginRangeIdRef.current = null;
                    setDragOriginRangeId(null);
                    pendingSubjectMoveRef.current = null;
                    void reload();
                  }}
                >
                  <SortableContext
                    items={ranges.map((r) => rangeDndId(r.id))}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="space-y-3">
                      {ranges.map((range) => (
                        <SortableRangeCard
                          key={range.id}
                          range={range}
                          availableSubjects={availableSubjects}
                          usedSubjectIds={usedSubjectIdsInRanges}
                          busy={busy}
                          rangeDragDisabled={activeDragType === "subject"}
                          onEdit={() => openEditRangeForm(range)}
                          onDelete={() => handleDeleteRange(range.id)}
                          onAddSubject={(uuid) =>
                            handleAddSubjectToRange(range.id, uuid)
                          }
                          onRemoveSubject={(id) =>
                            handleRemoveSubjectFromRange(range.id, id)
                          }
                          onManageSubTitles={(subject) =>
                            openSubTitleEditor({
                              scheduleId: range.id,
                              lessonSubjectId: subject.id,
                              parentName: subject.name,
                              subTitles: subject.subTitles,
                            })
                          }
                        />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              )}
            </section>
          ) : (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-gray-700">عناوین درسی</h3>
                <button
                  type="button"
                  onClick={() => setFlatAddOpen(true)}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium bg-primary text-white rounded-xl hover:bg-primary/90 cursor-pointer disabled:opacity-50"
                >
                  <PlusIcon width={16} height={16} />
                  افزودن عنوان درسی
                </button>
              </div>

              {flatAddOpen && (
                <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 space-y-3">
                  <p className="text-sm font-semibold text-gray-800">عنوان درسی جدید</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1.5">
                        عنوان درسی
                      </label>
                      <select
                        value={flatSelectedSubject}
                        onChange={(e) => setFlatSelectedSubject(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-primary focus:border-transparent cursor-pointer bg-white"
                      >
                        <option value="">انتخاب کنید</option>
                        {unusedFlatSubjects.map((item) => (
                          <option key={item.uuid} value={item.uuid}>
                            {item.name}
                            {item.coefficient != null
                              ? ` (ضریب ${item.coefficient})`
                              : ""}
                          </option>
                        ))}
                      </select>
                      {availableSubjects.length === 0 && (
                        <p className="text-xs text-amber-600 mt-1">
                          لیست عناوین درسی خالی است.
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1.5">
                        مدت (دقیقه)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={flatDuration}
                        onChange={(e) => setFlatDuration(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-primary focus:border-transparent"
                        placeholder="۳۰"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setFlatAddOpen(false);
                        setFlatSelectedSubject("");
                        setFlatDuration("");
                      }}
                      className="px-4 py-2 text-sm text-gray-600 hover:bg-white rounded-xl cursor-pointer"
                    >
                      انصراف
                    </button>
                    <button
                      type="button"
                      onClick={handleAddFlatSubject}
                      disabled={busy || !flatSelectedSubject || !flatDuration}
                      className="px-4 py-2 text-sm bg-primary text-white rounded-xl hover:bg-primary/90 cursor-pointer disabled:opacity-50"
                    >
                      افزودن
                    </button>
                  </div>
                </div>
              )}

              {flatSubjects.length === 0 ? (
                <div className="text-center py-10 rounded-2xl border border-dashed border-gray-200 bg-gray-50">
                  <p className="text-sm text-gray-500">هنوز عنوان درسی اضافه نشده است.</p>
                </div>
              ) : (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleFlatDragEnd}
                >
                  <SortableContext
                    items={flatSubjects.map((s) => s.scheduleId)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="space-y-2">
                      {flatSubjects.map((item) => (
                        <SortableFlatSubjectRow
                          key={item.scheduleId}
                          item={item}
                          disabled={busy}
                          onRemove={() => handleDeleteFlatSubject(item.scheduleId)}
                          onDurationCommit={(value) =>
                            handleFlatDurationCommit(item.scheduleId, value)
                          }
                          onManageSubTitles={() =>
                            openSubTitleEditor({
                              scheduleId: item.scheduleId,
                              lessonSubjectId: item.lessonSubjectId,
                              parentName: item.name,
                              subTitles: item.subTitles,
                            })
                          }
                        />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              )}
            </section>
          )}
        </div>

        <div className="px-6 py-4 border-t border-gray-100 flex justify-end shrink-0 bg-white">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 bg-red-50 text-red-700 rounded-xl hover:bg-red-100 transition-colors cursor-pointer font-medium"
          >
            بستن
          </button>
        </div>
      </div>

      {ConfirmDialogComponent}

      {subTitleEditor ? (
        <LessonSubTitleEditorModal
          target={subTitleEditor}
          busy={busy}
          onClose={() => setSubTitleEditor(null)}
          onSave={handleSaveSubTitles}
          onRemove={
            subTitleEditor.subTitles.length === 2
              ? handleRemoveSubTitles
              : undefined
          }
        />
      ) : null}
    </div>
  );
}
