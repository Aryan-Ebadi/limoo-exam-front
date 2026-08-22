"use client";

import { useState, use, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useExamPlans } from "@/hooks/useExamPlans";
import { useExamSteps } from "@/hooks/useExamSteps";
import { useExamStudyFields } from "@/hooks/useExamStudyFields";
import {
  buildEditExamPayload,
  editExam,
  ExamDto,
  getExamByUuid,
  getStepOptionFromExam,
  getStudyFieldOptionFromExam,
  mapExamDtoToEditForm,
} from "@/lib/api/exams";
import { getSchedules } from "@/lib/api/schedules";
import {
  getExamLifecycleLabel,
  isExamLocked,
  resolveExamLifecyclePhase,
} from "@/lib/exam/lifecycle";
import ExamForm, { ExamFormData } from "@/components/exam/ExamForm";

export default function EditExamPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const resolvedParams = use(params);
  const examId = resolvedParams.id;

  const [loadingExam, setLoadingExam] = useState(true);
  const [saving, setSaving] = useState(false);
  const [originalExam, setOriginalExam] = useState<ExamDto | null>(null);
  const [hasAttachedLessonSubjects, setHasAttachedLessonSubjects] =
    useState(false);
  const [formData, setFormData] = useState<ExamFormData>({
    examName: "",
    stepUUID: "",
    studyFieldUUID: "",
    academicYear: "",
    startDate: null,
    startTime: "08:00",
    endDate: null,
    endTime: "12:00",
    duration: "120",
    examPlanUUID: "",
    description: "",
    status: "پیش نویس",
    designers: "",
    editors: "",
    autoOpen: false,
    resultPublishDate: null,
    resultPublishTime: "",
  });

  const { plans: programs, loading: programsLoading } = useExamPlans();
  const { steps, loading: stepsLoading } = useExamSteps();
  const { studyFields, loading: studyFieldsLoading } = useExamStudyFields();

  const stepOptions = useMemo(() => {
    const options = new Map(steps.map((step) => [step.uuid, step.name]));
    const examStep = originalExam ? getStepOptionFromExam(originalExam) : null;

    if (examStep) {
      options.set(examStep.uuid, examStep.name);
    }

    return Array.from(options, ([uuid, name]) => ({ uuid, name }));
  }, [steps, originalExam]);

  const studyFieldOptions = useMemo(() => {
    const options = new Map(
      studyFields.map((field) => [field.uuid, field.name]),
    );
    const examStudyField = originalExam
      ? getStudyFieldOptionFromExam(originalExam)
      : null;

    if (examStudyField) {
      options.set(examStudyField.uuid, examStudyField.name);
    }

    return Array.from(options, ([uuid, name]) => ({ uuid, name }));
  }, [studyFields, originalExam]);

  useEffect(() => {
    const fetchExam = async () => {
      try {
        setLoadingExam(true);
        const exam = await getExamByUuid(examId);

        if (!exam) {
          toast.error("آزمون یافت نشد");
          router.push("/examdashboard/exams");
          return;
        }

        if (exam.shortId && exam.shortId !== examId) {
          router.replace(`/examdashboard/exams/${exam.shortId}/edit`);
          return;
        }

        setOriginalExam(exam);
        const mapped = mapExamDtoToEditForm(exam);
        const phase = resolveExamLifecyclePhase(
          { startDateUTC: exam.startDateUTC, endDateUTC: exam.endDateUTC },
          exam.status,
        );
        if (phase === "in-progress" || phase === "held") {
          mapped.status = getExamLifecycleLabel(phase);
        }
        setFormData(mapped);

        try {
          const scheduleData = await getSchedules(examId);
          const attached = (scheduleData.schedules || []).some(
            (schedule) =>
              (schedule.lessonSubjects && schedule.lessonSubjects.length > 0) ||
              (schedule.lessons && schedule.lessons.length > 0),
          );
          setHasAttachedLessonSubjects(attached);
        } catch {
          const fromExam = (exam.schedules || []).some(
            (schedule) =>
              (schedule.lessonSubjects && schedule.lessonSubjects.length > 0) ||
              (schedule.lessons && schedule.lessons.length > 0),
          );
          setHasAttachedLessonSubjects(fromExam);
        }
      } catch {
        toast.error("دریافت اطلاعات آزمون ناموفق بود");
        router.push("/examdashboard/exams");
      } finally {
        setLoadingExam(false);
      }
    };

    fetchExam();
  }, [examId, router]);

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value, type } = e.target;

    if (
      name === "studyFieldUUID" &&
      hasAttachedLessonSubjects &&
      originalExam &&
      value !== (originalExam.studyFieldUUID || "")
    ) {
      toast.error(
        "تا وقتی عنوان درسی به دفترچه‌های این آزمون وصل است، نمی‌توانید گروه آموزشی را تغییر دهید. ابتدا عناوین درسی را حذف کنید.",
      );
      return;
    }

    setFormData((prev) => ({
      ...prev,
      [name]:
        type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const handleFieldChange = <K extends keyof ExamFormData>(
    key: K,
    value: ExamFormData[K],
  ) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!originalExam) return;

    if (
      isExamLocked(
        {
          startDateUTC: originalExam.startDateUTC,
          endDateUTC: originalExam.endDateUTC,
        },
        originalExam.status,
      )
    ) {
      toast.error("این آزمون قفل شده و قابل ویرایش نیست");
      return;
    }

    if (!formData.examName.trim()) {
      toast.error("نام آزمون الزامی است");
      return;
    }
    if (!formData.stepUUID) {
      toast.error("پایه تحصیلی الزامی است");
      return;
    }
    if (!formData.studyFieldUUID) {
      toast.error("گروه آموزشی الزامی است");
      return;
    }
    if (!formData.academicYear) {
      toast.error("سال تحصیلی الزامی است");
      return;
    }
    if (
      hasAttachedLessonSubjects &&
      formData.studyFieldUUID !== (originalExam.studyFieldUUID || "")
    ) {
      toast.error(
        "تا وقتی عنوان درسی به دفترچه‌های این آزمون وصل است، نمی‌توانید گروه آموزشی را تغییر دهید.",
      );
      return;
    }
    if (!formData.duration || Number(formData.duration) <= 0) {
      toast.error("مدت زمان آزمون الزامی است");
      return;
    }

    try {
      setSaving(true);
      await editExam(buildEditExamPayload(originalExam, formData));
      toast.success("آزمون با موفقیت ویرایش شد!");
      router.push("/examdashboard/exams");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "ویرایش آزمون ناموفق بود",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loadingExam) {
    return (
      <div className="mx-auto max-w-5xl">
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="animate-pulse space-y-4 p-6">
            <div className="h-8 w-48 rounded-lg bg-gray-100" />
            <div className="h-4 w-72 rounded bg-gray-50" />
            <div className="mt-6 h-40 rounded-xl bg-gray-50" />
            <div className="h-40 rounded-xl bg-gray-50" />
          </div>
          <p className="pb-8 text-center text-sm text-gray-500">
            در حال دریافت اطلاعات آزمون...
          </p>
        </div>
      </div>
    );
  }

  return (
    <ExamForm
      mode="edit"
      formData={formData}
      saving={saving}
      steps={stepOptions}
      studyFields={studyFieldOptions}
      programs={programs}
      stepsLoading={stepsLoading}
      studyFieldsLoading={studyFieldsLoading}
      programsLoading={programsLoading}
      hasAttachedLessonSubjects={hasAttachedLessonSubjects}
      readOnly={
        originalExam
          ? isExamLocked(
              {
                startDateUTC: originalExam.startDateUTC,
                endDateUTC: originalExam.endDateUTC,
              },
              originalExam.status,
            )
          : false
      }
      onChange={handleInputChange}
      onFieldChange={handleFieldChange}
      onSubmit={handleSubmit}
    />
  );
}
