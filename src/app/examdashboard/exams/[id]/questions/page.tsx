"use client";

import { use, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  type DragEndEvent,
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
import { getExamByUuid, type ExamDto } from "@/lib/api/exams";
import { isExamLocked } from "@/lib/exam/lifecycle";
import {
  deleteQuestion,
  generateSampleQuestions,
  getExamQuestions,
  getQuestions,
  removeExamQuestion,
  reorderExamQuestions,
  type ExamQuestionListItemDto,
  type QuestionListItemDto,
} from "@/lib/api/questions";
import {
  getScheduleLessonSubjects,
  getSchedules,
  type ExamScheduleItem,
} from "@/lib/api/schedules";
import ScheduleLessonManagerModal from "@/components/exam/ScheduleLessonManagerModal";
import AddQuestionModal from "@/components/exam/AddQuestionModal";
import EditQuestionModal from "@/components/exam/EditQuestionModal";
import { useConfirmDialog } from "@/components/ui/ConfirmDialog";
import CalendarIcon from "@/components/icons/calendar/CalendarIcon";
import GripIcon from "@/components/icons/grip/GripIcon";
import PlusIcon from "@/components/icons/plus/PlusIcon";
import { panelRoutes } from "@/lib/routes";

interface UiQuestion {
  id: number;
  uuid: string;
  body: string;
  options: Array<{ text: string; isAnswer: boolean }>;
  difficulty: string;
  questionType: string;
  imageUrl: string;
  explanation: string;
  sortOrder: number;
  scheduleUUID?: string;
  lessonSubjectUUID?: string;
  classifications?: QuestionListItemDto["classifications"];
}

type SubjectBox = {
  lessonSubjectUUID: string;
  name: string;
  parentName?: string;
  scheduleUUID: string;
  scheduleTitle: string;
  durationMinutes: number;
  questions: UiQuestion[];
  isSubTitle?: boolean;
};

/** پالت رنگ متمایز برای باکس‌های عنوان درسی */
const SUBJECT_THEMES = [
  {
    border: "border-sky-300",
    accent: "bg-sky-500",
    header: "bg-gradient-to-l from-sky-50 to-sky-100/40",
    title: "text-sky-900",
    badge: "bg-sky-100 text-sky-800",
    count: "bg-sky-500/15 text-sky-800",
    empty: "border-sky-200 bg-sky-50/50",
    ring: "ring-sky-200",
  },
  {
    border: "border-emerald-300",
    accent: "bg-emerald-500",
    header: "bg-gradient-to-l from-emerald-50 to-emerald-100/40",
    title: "text-emerald-900",
    badge: "bg-emerald-100 text-emerald-800",
    count: "bg-emerald-500/15 text-emerald-800",
    empty: "border-emerald-200 bg-emerald-50/50",
    ring: "ring-emerald-200",
  },
  {
    border: "border-amber-300",
    accent: "bg-amber-500",
    header: "bg-gradient-to-l from-amber-50 to-amber-100/40",
    title: "text-amber-950",
    badge: "bg-amber-100 text-amber-900",
    count: "bg-amber-500/15 text-amber-900",
    empty: "border-amber-200 bg-amber-50/50",
    ring: "ring-amber-200",
  },
  {
    border: "border-rose-300",
    accent: "bg-rose-500",
    header: "bg-gradient-to-l from-rose-50 to-rose-100/40",
    title: "text-rose-900",
    badge: "bg-rose-100 text-rose-800",
    count: "bg-rose-500/15 text-rose-800",
    empty: "border-rose-200 bg-rose-50/50",
    ring: "ring-rose-200",
  },
  {
    border: "border-violet-300",
    accent: "bg-violet-500",
    header: "bg-gradient-to-l from-violet-50 to-violet-100/40",
    title: "text-violet-900",
    badge: "bg-violet-100 text-violet-800",
    count: "bg-violet-500/15 text-violet-800",
    empty: "border-violet-200 bg-violet-50/50",
    ring: "ring-violet-200",
  },
  {
    border: "border-teal-300",
    accent: "bg-teal-500",
    header: "bg-gradient-to-l from-teal-50 to-teal-100/40",
    title: "text-teal-900",
    badge: "bg-teal-100 text-teal-800",
    count: "bg-teal-500/15 text-teal-800",
    empty: "border-teal-200 bg-teal-50/50",
    ring: "ring-teal-200",
  },
  {
    border: "border-orange-300",
    accent: "bg-orange-500",
    header: "bg-gradient-to-l from-orange-50 to-orange-100/40",
    title: "text-orange-950",
    badge: "bg-orange-100 text-orange-900",
    count: "bg-orange-500/15 text-orange-900",
    empty: "border-orange-200 bg-orange-50/50",
    ring: "ring-orange-200",
  },
  {
    border: "border-indigo-300",
    accent: "bg-indigo-500",
    header: "bg-gradient-to-l from-indigo-50 to-indigo-100/40",
    title: "text-indigo-900",
    badge: "bg-indigo-100 text-indigo-800",
    count: "bg-indigo-500/15 text-indigo-800",
    empty: "border-indigo-200 bg-indigo-50/50",
    ring: "ring-indigo-200",
  },
] as const;

function getSubjectTheme(_seed: string, index: number) {
  return SUBJECT_THEMES[index % SUBJECT_THEMES.length];
}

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

function namedEntityLabel(
  entity: { name?: string } | string | undefined,
): string {
  if (!entity) return "";
  if (typeof entity === "string") return "";
  return entity.name || "";
}

function formatClassificationBadge(
  item: NonNullable<UiQuestion["classifications"]>[number],
  index: number,
): string {
  const parts = [
    namedEntityLabel(
      typeof item.studyField === "object" ? item.studyField : undefined,
    ),
    namedEntityLabel(typeof item.step === "object" ? item.step : undefined),
    namedEntityLabel(typeof item.lesson === "object" ? item.lesson : undefined),
    namedEntityLabel(
      typeof item.chapter === "object" ? item.chapter : undefined,
    ),
    namedEntityLabel(typeof item.topic === "object" ? item.topic : undefined),
  ].filter(Boolean);

  if (parts.length === 0) return `برچسب ${index + 1}`;
  return parts.join(" · ");
}

const TAG_BADGE_STYLES = [
  "bg-blue-50 text-blue-800 border-blue-100",
  "bg-emerald-50 text-emerald-800 border-emerald-100",
  "bg-amber-50 text-amber-900 border-amber-100",
  "bg-rose-50 text-rose-800 border-rose-100",
  "bg-violet-50 text-violet-800 border-violet-100",
  "bg-teal-50 text-teal-800 border-teal-100",
];

function formatDifficultyAndType(
  difficulty: string,
  questionType: string,
): string | null {
  const hasDifficulty = Boolean(difficulty && difficulty !== "انتخاب نشده");
  const hasType = Boolean(questionType && questionType !== "انتخاب نشده");
  if (!hasDifficulty && !hasType) return null;
  return `${hasDifficulty ? difficulty : "انتخاب نشده"} - ${
    hasType ? questionType : "انتخاب نشده"
  }`;
}

function SortableQuestionCard({
  question,
  questionNumber,
  onEdit,
  onDelete,
  readOnly = false,
}: {
  question: UiQuestion;
  questionNumber: number;
  onEdit: (question: UiQuestion) => void;
  onDelete: (question: UiQuestion) => void;
  readOnly?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: question.uuid, disabled: readOnly });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };

  const difficultyTypeLabel = formatDifficultyAndType(
    question.difficulty,
    question.questionType,
  );

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="bg-white border border-gray-100 rounded-xl p-3 shadow-sm"
    >
      <div className="flex items-start gap-3">
        {!readOnly && (
          <button
            type="button"
            {...attributes}
            {...listeners}
            className="mt-1 text-gray-400 hover:text-gray-600 cursor-grab active:cursor-grabbing p-0.5"
            aria-label="جابجایی سوال"
          >
            <GripIcon width={18} height={18} />
          </button>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold text-gray-800 text-sm">
                سوال {questionNumber}: {question.body}
              </p>
              {difficultyTypeLabel ? (
                <p className="text-xs text-gray-500 mt-1">{difficultyTypeLabel}</p>
              ) : null}
            </div>
            {!readOnly && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onEdit(question)}
                  className="text-xs px-2 py-1 bg-secondary/10 text-secondary rounded-md cursor-pointer"
                >
                  ویرایش
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(question)}
                  className="text-xs px-2 py-1 bg-red-50 text-red-700 rounded-md cursor-pointer"
                >
                  حذف
                </button>
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            {(question.classifications || []).map((tag, idx) => (
              <span
                key={idx}
                className={`inline-flex items-center max-w-full text-[11px] px-2 py-1 rounded-full border font-medium ${
                  TAG_BADGE_STYLES[idx % TAG_BADGE_STYLES.length]
                }`}
                title={formatClassificationBadge(tag, idx)}
              >
                <span className="truncate">
                  {formatClassificationBadge(tag, idx)}
                </span>
              </span>
            ))}
          </div>
          <div className="mt-2 border-t border-gray-100 pt-2">
            <div
              className={`grid gap-3 items-start ${
                question.imageUrl
                  ? "grid-cols-1 md:grid-cols-[1fr_auto]"
                  : "grid-cols-1"
              }`}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                {question.options.length > 0 ? (
                  question.options.map((option, idx) => (
                    <p
                      key={idx}
                      className={
                        option.isAnswer ? "text-green-700" : "text-gray-600"
                      }
                    >
                      گزینه {idx + 1}: {option.text}
                    </p>
                  ))
                ) : (
                  <p className="text-gray-400">گزینه‌ای ثبت نشده است</p>
                )}
              </div>
              {question.imageUrl ? (
                <div className="flex justify-end">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={question.imageUrl}
                    alt="question"
                    className="w-24 h-16 rounded-lg object-cover border border-gray-200"
                  />
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function mapQuestion(item: ExamQuestionListItemDto, index: number): UiQuestion {
  const question = item.question;

  return {
    id: index + 1,
    uuid: question.uuid,
    body: question.body || "",
    options: (question.options || []).map((opt) => ({
      text: opt.text,
      isAnswer: Boolean(opt.isAnswer),
    })),
    difficulty: question.difficulty || "انتخاب نشده",
    questionType: question.questionType || "انتخاب نشده",
    imageUrl:
      question.image?.urls?.medium ||
      question.image?.urls?.original ||
      question.image?.urls?.small ||
      "",
    explanation: question.explanation || "",
    sortOrder: item.sortOrder ?? index,
    scheduleUUID: item.scheduleUUID,
    lessonSubjectUUID: item.lessonSubjectUUID,
    classifications: question.classifications,
  };
}

function SubjectQuestionsBox({
  box,
  colorIndex,
  useTimeRanges,
  savingOrder,
  sensors,
  questionNumbers,
  onEdit,
  onDelete,
  onAddQuestion,
  onReorderInBox,
  readOnly = false,
}: {
  box: SubjectBox;
  colorIndex: number;
  useTimeRanges: boolean;
  savingOrder: boolean;
  sensors: ReturnType<typeof useSensors>;
  questionNumbers: Map<string, number>;
  onEdit: (question: UiQuestion) => void;
  onDelete: (question: UiQuestion) => void;
  onAddQuestion: () => void;
  onReorderInBox: (subjectUUID: string, event: DragEndEvent) => void;
  readOnly?: boolean;
}) {
  const theme = getSubjectTheme(
    `${box.lessonSubjectUUID}-${box.scheduleUUID}`,
    colorIndex,
  );

  return (
    <section
      className={`relative rounded-2xl border-2 ${theme.border} bg-white shadow-sm overflow-hidden ring-1 ${theme.ring}`}
    >
      {box.isSubTitle ? (
        <div
          className={`absolute inset-y-0 right-0 w-1.5 ${theme.accent}`}
          aria-hidden
        />
      ) : null}
      <div
        className={`px-4 py-3.5 border-b border-black/5 ${theme.header} flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-block w-2.5 h-2.5 rounded-full shrink-0 ${theme.accent}`}
              aria-hidden
            />
            <h3 className={`text-lg font-bold ${theme.title}`}>{box.name}</h3>
            {box.isSubTitle && box.parentName ? (
              <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-white/70 text-gray-600 border border-black/5">
                زیرعنوان · {box.parentName}
              </span>
            ) : null}
            {useTimeRanges ? (
              <span
                className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium ${theme.badge}`}
              >
                دفترچه: {box.scheduleTitle}
              </span>
            ) : (
              <span
                className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium ${theme.badge}`}
              >
                زمان درس: {box.durationMinutes} دقیقه
              </span>
            )}
            <span
              className={`text-xs px-2.5 py-1 rounded-full font-medium ${theme.count}`}
            >
              {box.questions.length} سوال
            </span>
          </div>
          {box.isSubTitle ? (
            <p className="mt-1.5 text-xs text-gray-500">
              یکی از دو سری جایگزین این درس — در کارنامه نمره بهتر لحاظ می‌شود
            </p>
          ) : null}
        </div>
        {!readOnly && (
          <button
            type="button"
            onClick={onAddQuestion}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-primary text-white rounded-xl hover:bg-primary/90 cursor-pointer shrink-0"
          >
            <PlusIcon width={16} height={16} />
            افزودن سوال
          </button>
        )}
      </div>

      <div className="p-4">
        {box.questions.length === 0 ? (
          <div
            className={`text-center py-8 rounded-xl border border-dashed ${theme.empty}`}
          >
            <p className="text-sm text-gray-500">
              {box.isSubTitle
                ? "هنوز سوالی برای این زیرعنوان درسی ثبت نشده است."
                : "هنوز سوالی برای این عنوان درسی ثبت نشده است."}
            </p>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={(event) => {
              if (readOnly) return;
              onReorderInBox(box.lessonSubjectUUID, event);
            }}
          >
            <SortableContext
              items={box.questions.map((q) => q.uuid)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-3">
                {box.questions.map((question) => (
                  <SortableQuestionCard
                    key={question.uuid}
                    question={question}
                    questionNumber={
                      questionNumbers.get(question.uuid) ??
                      question.sortOrder + 1
                    }
                    onEdit={onEdit}
                    onDelete={onDelete}
                    readOnly={readOnly}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
        {savingOrder && !readOnly && (
          <p className="text-xs text-gray-400 mt-2">در حال ذخیره ترتیب...</p>
        )}
      </div>
    </section>
  );
}

export default function QuestionsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { id: examId } = use(params);

  const [loading, setLoading] = useState(true);
  const [exam, setExam] = useState<ExamDto | null>(null);
  const [questions, setQuestions] = useState<UiQuestion[]>([]);
  const [schedules, setSchedules] = useState<ExamScheduleItem[]>([]);
  const [useTimeRanges, setUseTimeRanges] = useState(true);
  const [savingOrder, setSavingOrder] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<UiQuestion | null>(null);
  const [generatingSamples, setGeneratingSamples] = useState(false);

  const [isScheduleLessonModalOpen, setIsScheduleLessonModalOpen] = useState(false);
  const [addModalTarget, setAddModalTarget] = useState<{
    lessonSubjectUUID: string;
    lessonSubjectName: string;
  } | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  const { showConfirm, ConfirmDialogComponent } = useConfirmDialog();

  const studyFieldUUID = exam?.studyFieldUUID || "";
  const locked = exam
    ? isExamLocked(
        {
          startDateUTC: exam.startDateUTC,
          endDateUTC: exam.endDateUTC,
        },
        exam.status,
      )
    : false;

  const loadSchedulesAndSettings = useCallback(async () => {
    try {
      const data = await getSchedules(examId);
      setSchedules(data.schedules || []);
      setUseTimeRanges(
        data.scheduleSettings?.useTimeRanges !== undefined
          ? Boolean(data.scheduleSettings.useTimeRanges)
          : true,
      );
    } catch {
      setSchedules([]);
    }
  }, [examId]);

  const loadQuestions = useCallback(async () => {
    try {
      const list = await getExamQuestions({ examUUID: examId });
      const bankQuestions = studyFieldUUID
        ? await getQuestions({ studyFieldUUID, limit: 200 })
        : [];
      const bankByUuid = new Map(bankQuestions.map((item) => [item.uuid, item]));
      const enriched = list.map((item) => {
        const bankQuestion = bankByUuid.get(item.question.uuid);
        if (!bankQuestion) return item;
        return {
          ...item,
          question: {
            ...bankQuestion,
            ...item.question,
            options:
              item.question.options && item.question.options.length > 0
                ? item.question.options
                : bankQuestion.options,
            explanation: item.question.explanation || bankQuestion.explanation,
            image: item.question.image || bankQuestion.image,
            classifications:
              item.question.classifications &&
              item.question.classifications.length > 0
                ? item.question.classifications
                : bankQuestion.classifications,
          },
        };
      });
      setQuestions(enriched.map(mapQuestion));
    } catch {
      setQuestions([]);
    }
  }, [examId, studyFieldUUID]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const examData = await getExamByUuid(examId);
        if (!examData) {
          toast.error("آزمون پیدا نشد");
          router.push(panelRoutes.exams);
          return;
        }
        if (examData.shortId && examData.shortId !== examId) {
          router.replace(panelRoutes.examQuestions(examData.shortId));
          return;
        }
        setExam(examData);
      } catch {
        toast.error("دریافت اطلاعات آزمون ناموفق بود");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [examId, router]);

  useEffect(() => {
    if (!examId) return;
    loadSchedulesAndSettings();
  }, [examId, loadSchedulesAndSettings]);

  useEffect(() => {
    if (!examId) return;
    loadQuestions();
  }, [examId, studyFieldUUID, loadQuestions]);

  // ساخت باکس‌های عنوان درسی از روی schedules
  const subjectBoxes: SubjectBox[] = useMemo(() => {
    const sortedSchedules = [...schedules].sort((a, b) => a.order - b.order);
    const boxes: SubjectBox[] = [];

    for (const schedule of sortedSchedules) {
      const subjects = getScheduleLessonSubjects(schedule);
      for (const subject of subjects) {
        const subTitles = subject.subTitles || [];
        if (subTitles.length === 2) {
          for (const sub of subTitles) {
            const related = questions
              .filter((q) => q.lessonSubjectUUID === sub.uuid)
              .sort((a, b) => a.sortOrder - b.sortOrder);

            boxes.push({
              lessonSubjectUUID: sub.uuid,
              name: sub.name,
              parentName: subject.name,
              scheduleUUID: schedule.uuid,
              scheduleTitle: schedule.title || `دفترچه ${schedule.order + 1}`,
              durationMinutes: schedule.duration,
              questions: related,
              isSubTitle: true,
            });
          }
          continue;
        }

        const related = questions
          .filter((q) => q.lessonSubjectUUID === subject.uuid)
          .sort((a, b) => a.sortOrder - b.sortOrder);

        boxes.push({
          lessonSubjectUUID: subject.uuid,
          name: subject.name,
          scheduleUUID: schedule.uuid,
          scheduleTitle: schedule.title || `دفترچه ${schedule.order + 1}`,
          durationMinutes: schedule.duration,
          questions: related,
        });
      }
    }

    return boxes;
  }, [schedules, questions]);

  const unassignedQuestions = useMemo(() => {
    const assignedUuids = new Set(
      subjectBoxes.flatMap((box) => box.questions.map((q) => q.uuid)),
    );
    return questions
      .filter((q) => !assignedUuids.has(q.uuid))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [questions, subjectBoxes]);

  /** شماره سراسری سوالات: بر اساس ترتیب دفترچه‌ها و سپس سوالات بدون عنوان */
  const questionNumbers = useMemo(() => {
    const numbers = new Map<string, number>();
    let counter = 1;
    for (const box of subjectBoxes) {
      for (const question of box.questions) {
        numbers.set(question.uuid, counter);
        counter += 1;
      }
    }
    for (const question of unassignedQuestions) {
      numbers.set(question.uuid, counter);
      counter += 1;
    }
    return numbers;
  }, [subjectBoxes, unassignedQuestions]);

  const availableSubjectsForEdit = useMemo(
    () =>
      subjectBoxes.map((box) => ({
        uuid: box.lessonSubjectUUID,
        name: box.name,
      })),
    [subjectBoxes],
  );

  const handleReorderInBox = async (
    subjectUUID: string,
    event: DragEndEvent,
  ) => {
    if (locked) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const box = subjectBoxes.find((b) => b.lessonSubjectUUID === subjectUUID);
    if (!box) return;

    const oldIndex = box.questions.findIndex((q) => q.uuid === active.id);
    const newIndex = box.questions.findIndex((q) => q.uuid === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const reorderedBox = arrayMove(box.questions, oldIndex, newIndex);

    // بازسازی ترتیب سراسری: باکس‌ها به ترتیب + سوالات بدون عنوان
    const nextQuestions: UiQuestion[] = [];
    let orderCounter = 0;
    for (const b of subjectBoxes) {
      const list =
        b.lessonSubjectUUID === subjectUUID ? reorderedBox : b.questions;
      for (const q of list) {
        nextQuestions.push({
          ...q,
          sortOrder: orderCounter,
          id: orderCounter + 1,
        });
        orderCounter += 1;
      }
    }
    for (const q of unassignedQuestions) {
      nextQuestions.push({
        ...q,
        sortOrder: orderCounter,
        id: orderCounter + 1,
      });
      orderCounter += 1;
    }

    setQuestions(nextQuestions);

    try {
      setSavingOrder(true);
      await reorderExamQuestions({
        examUUID: examId,
        items: nextQuestions.map((item, idx) => ({
          questionUUID: item.uuid,
          sortOrder: idx,
          scheduleUUID: item.scheduleUUID,
          lessonSubjectUUID: item.lessonSubjectUUID,
        })),
      });
    } catch (error) {
      toast.error(getApiErrorMessage(error, "مرتب‌سازی سوالات ناموفق بود"));
      await loadQuestions();
    } finally {
      setSavingOrder(false);
    }
  };

  const openEditModal = (question: UiQuestion) => {
    if (locked) return;
    // اگر lessonSubjectUUID نبود، از باکس فعلی استنباط کن
    let lessonSubjectUUID = question.lessonSubjectUUID || "";
    if (!lessonSubjectUUID) {
      const box = subjectBoxes.find((b) =>
        b.questions.some((q) => q.uuid === question.uuid),
      );
      if (box) lessonSubjectUUID = box.lessonSubjectUUID;
    }
    setEditingQuestion({ ...question, lessonSubjectUUID });
  };

  const performDeleteQuestion = async (question: UiQuestion) => {
    try {
      await removeExamQuestion({ examUUID: examId, questionUUID: question.uuid });
      await deleteQuestion({ uuid: question.uuid, questionUUID: question.uuid });
      setQuestions((prev) =>
        prev
          .filter((item) => item.uuid !== question.uuid)
          .map((item, index) => ({ ...item, id: index + 1 })),
      );
      toast.success("سوال حذف شد");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "حذف سوال ناموفق بود"));
    }
  };

  const handleDeleteQuestion = (question: UiQuestion) => {
    if (locked) {
      toast.error("این آزمون قفل شده و قابل تغییر نیست");
      return;
    }
    showConfirm({
      title: "حذف سوال",
      message: "این سوال از آزمون حذف شود؟ این عمل قابل بازگشت نیست.",
      confirmLabel: "تایید حذف",
      cancelLabel: "انصراف",
      onConfirm: () => {
        void performDeleteQuestion(question);
      },
    });
  };

  const handleGenerateSampleQuestions = () => {
    if (locked) {
      toast.error("این آزمون قفل شده و قابل تغییر نیست");
      return;
    }

    if (subjectBoxes.length === 0) {
      toast.error("ابتدا عنوان یا زیرعنوان درسی تعریف کنید");
      return;
    }

    showConfirm({
      title: "تولید سوالات آزمایشی",
      message:
        "برای هر عنوان بدون زیرعنوان و هر زیرعنوان، ۲۰ سوال آزمایشی ساخته و به همین آزمون اضافه می‌شود. ادامه می‌دهید؟",
      confirmLabel: "ساخت سوالات",
      cancelLabel: "انصراف",
      onConfirm: () => {
        void (async () => {
          try {
            setGeneratingSamples(true);
            const result = await generateSampleQuestions(examId);
            await loadQuestions();
            toast.success(
              result.message ||
                `${result.createdCount} سوال آزمایشی اضافه شد`,
            );
          } catch (error) {
            toast.error(
              error instanceof Error
                ? error.message
                : "تولید سوالات آزمایشی ناموفق بود",
            );
          } finally {
            setGeneratingSamples(false);
          }
        })();
      },
    });
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto">
        <div className="text-center py-12 bg-white rounded-2xl shadow-md">
          <p className="text-gray-500">در حال دریافت اطلاعات آزمون...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex items-center justify-between w-full mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">
            سوالات آزمون
            {exam?.name ? (
              <span className="text-primary"> · {exam.name}</span>
            ) : null}
          </h1>
          {locked && (
            <p className="mt-2 inline-flex rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600 ring-1 ring-inset ring-gray-200">
              آزمون قفل شده — فقط قابل مشاهده است
            </p>
          )}
        </div>
        <button
          onClick={() => router.back()}
          className="p-2 hover:bg-gray-100 rounded-xl transition-colors cursor-pointer"
        >
          <span className="text-2xl">←</span>
        </button>
      </div>

      <div className="flex items-center justify-between mb-5 gap-3 flex-wrap">
        <h2 className="text-xl font-semibold text-gray-700">
          تعداد کل سوالات: {questions.length} سوال
        </h2>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleGenerateSampleQuestions}
            disabled={locked || generatingSamples || subjectBoxes.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary rounded-xl font-medium cursor-pointer hover:bg-primary/15 transition-colors disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-primary/10"
          >
            <PlusIcon width={18} height={18} />
            {generatingSamples
              ? "در حال ساخت سوالات..."
              : "ساخت ۲۰ سوال برای هر عنوان"}
          </button>
          <button
            type="button"
            onClick={() => {
              if (locked) {
                toast.error("این آزمون قفل شده و قابل تغییر نیست");
                return;
              }
              setIsScheduleLessonModalOpen(true);
            }}
            disabled={locked}
            className="inline-flex items-center gap-2 px-4 py-2 bg-secondary/10 text-secondary rounded-xl font-medium cursor-pointer hover:bg-secondary/15 transition-colors disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-secondary/10"
          >
            <CalendarIcon width={18} height={18} />
            مدیریت دفترچه‌ها و عناوین درسی
          </button>
        </div>
      </div>

      {subjectBoxes.length === 0 ? (
        <div className="text-center py-14 bg-white rounded-2xl shadow-sm border border-dashed border-gray-200 mb-6">
          <p className="text-gray-600 font-medium">
            هنوز عنوان درسی‌ای تعریف نشده است.
          </p>
          <p className="text-sm text-gray-400 mt-2">
            {locked
              ? "این آزمون قفل شده است."
              : "ابتدا از «مدیریت دفترچه‌ها و عناوین درسی» عناوین را اضافه کنید."}
          </p>
          {!locked && (
            <button
              type="button"
              onClick={() => setIsScheduleLessonModalOpen(true)}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl cursor-pointer"
            >
              <CalendarIcon width={16} height={16} />
              مدیریت عناوین درسی
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5 mb-6">
          {(() => {
            const nodes: ReactNode[] = [];
            let i = 0;
            while (i < subjectBoxes.length) {
              const box = subjectBoxes[i];
              const next = subjectBoxes[i + 1];
              const isPair =
                Boolean(box.isSubTitle) &&
                Boolean(next?.isSubTitle) &&
                box.parentName &&
                next?.parentName === box.parentName &&
                box.scheduleUUID === next?.scheduleUUID;

              if (isPair && next) {
                nodes.push(
                  <div
                    key={`pair-${box.scheduleUUID}-${box.parentName}`}
                    className="rounded-3xl border border-dashed border-gray-200 bg-gradient-to-l from-gray-50/80 to-white p-3 sm:p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 px-1">
                      <div>
                        <p className="text-sm font-semibold text-gray-800">
                          {box.parentName}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          دو سری جایگزین — در کارنامه نمره بهتر لحاظ می‌شود
                        </p>
                      </div>
                      <span className="text-[11px] px-2.5 py-1 rounded-full bg-white border border-gray-200 text-gray-600">
                        ۲ زیرعنوان
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                      <SubjectQuestionsBox
                        box={box}
                        colorIndex={i}
                        useTimeRanges={useTimeRanges}
                        savingOrder={savingOrder}
                        sensors={sensors}
                        questionNumbers={questionNumbers}
                        onEdit={openEditModal}
                        onDelete={handleDeleteQuestion}
                        onAddQuestion={() =>
                          setAddModalTarget({
                            lessonSubjectUUID: box.lessonSubjectUUID,
                            lessonSubjectName: box.name,
                          })
                        }
                        onReorderInBox={handleReorderInBox}
                        readOnly={locked}
                      />
                      <SubjectQuestionsBox
                        box={next}
                        colorIndex={i + 1}
                        useTimeRanges={useTimeRanges}
                        savingOrder={savingOrder}
                        sensors={sensors}
                        questionNumbers={questionNumbers}
                        onEdit={openEditModal}
                        onDelete={handleDeleteQuestion}
                        onAddQuestion={() =>
                          setAddModalTarget({
                            lessonSubjectUUID: next.lessonSubjectUUID,
                            lessonSubjectName: next.name,
                          })
                        }
                        onReorderInBox={handleReorderInBox}
                        readOnly={locked}
                      />
                    </div>
                  </div>,
                );
                i += 2;
                continue;
              }

              nodes.push(
                <SubjectQuestionsBox
                  key={`${box.scheduleUUID}-${box.lessonSubjectUUID}`}
                  box={box}
                  colorIndex={i}
                  useTimeRanges={useTimeRanges}
                  savingOrder={savingOrder}
                  sensors={sensors}
                  questionNumbers={questionNumbers}
                  onEdit={openEditModal}
                  onDelete={handleDeleteQuestion}
                  onAddQuestion={() =>
                    setAddModalTarget({
                      lessonSubjectUUID: box.lessonSubjectUUID,
                      lessonSubjectName: box.name,
                    })
                  }
                  onReorderInBox={handleReorderInBox}
                  readOnly={locked}
                />,
              );
              i += 1;
            }
            return nodes;
          })()}
        </div>
      )}

      {unassignedQuestions.length > 0 && (
        <section className="mb-6 rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-amber-900">
              سوالات بدون عنوان درسی ({unassignedQuestions.length})
            </h3>
            <p className="mt-1.5 text-xs leading-6 text-amber-800/90">
              این سوالات مثل پیش‌نویس هستند و در آزمون دانش‌آموز نمایش داده
              نمی‌شوند و در آزمون شرکت ندارند. برای شرکت در آزمون، آن‌ها را به یک
              عنوان درسی وصل کنید.
            </p>
          </div>
          <DndContext sensors={sensors} collisionDetection={closestCenter}>
            <SortableContext
              items={unassignedQuestions.map((q) => q.uuid)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-3">
                {unassignedQuestions.map((question) => (
                  <SortableQuestionCard
                    key={question.uuid}
                    question={question}
                    questionNumber={
                      questionNumbers.get(question.uuid) ??
                      question.sortOrder + 1
                    }
                    onEdit={openEditModal}
                    onDelete={handleDeleteQuestion}
                    readOnly={locked}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </section>
      )}

      {!locked && (
        <>
          <ScheduleLessonManagerModal
            isOpen={isScheduleLessonModalOpen}
            onClose={() => setIsScheduleLessonModalOpen(false)}
            examUUID={examId}
            examDurationMinutes={exam?.duration ?? 0}
            allowScheduleNavigation={
              exam?.scheduleSettings?.allowScheduleNavigation ?? false
            }
            onDataChange={async () => {
              try {
                const examData = await getExamByUuid(examId);
                if (examData) setExam(examData);
                await loadSchedulesAndSettings();
                await loadQuestions();
              } catch {
                /* نادیده */
              }
            }}
          />

          <AddQuestionModal
            isOpen={Boolean(addModalTarget)}
            onClose={() => setAddModalTarget(null)}
            examUUID={examId}
            exam={exam}
            lessonSubjectUUID={addModalTarget?.lessonSubjectUUID || ""}
            lessonSubjectName={addModalTarget?.lessonSubjectName || ""}
            onCreated={loadQuestions}
          />

          <EditQuestionModal
            isOpen={Boolean(editingQuestion)}
            onClose={() => setEditingQuestion(null)}
            examUUID={examId}
            exam={exam}
            question={
              editingQuestion
                ? {
                    uuid: editingQuestion.uuid,
                    body: editingQuestion.body,
                    options: editingQuestion.options,
                    difficulty: editingQuestion.difficulty,
                    questionType: editingQuestion.questionType,
                    explanation: editingQuestion.explanation,
                    imageUrl: editingQuestion.imageUrl,
                    lessonSubjectUUID: editingQuestion.lessonSubjectUUID,
                    scheduleUUID: editingQuestion.scheduleUUID,
                    classifications: editingQuestion.classifications,
                  }
                : null
            }
            availableSubjects={availableSubjectsForEdit}
            onSaved={loadQuestions}
          />
        </>
      )}

      {ConfirmDialogComponent}
    </div>
  );
}
