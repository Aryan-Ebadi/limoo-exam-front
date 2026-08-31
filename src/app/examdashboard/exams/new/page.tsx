"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useExamPlans } from "@/hooks/useExamPlans";
import { useExamSteps } from "@/hooks/useExamSteps";
import { useExamStudyFields } from "@/hooks/useExamStudyFields";
import { createExam, toShamsiDateString } from "@/lib/api/exams";
import ExamForm, { ExamFormData } from "@/components/exam/ExamForm";
import { panelRoutes } from "@/lib/routes";

const initialFormData: ExamFormData = {
  examName: "",
  stepUUID: "",
  studyFieldUUID: "",
  academicYear: "",
  startDate: null,
  startTime: "",
  endDate: null,
  endTime: "",
  duration: "",
  examPlanUUID: "",
  description: "",
  status: "در انتظار برگزاری",
  designers: "",
  editors: "",
  autoOpen: false,
  resultPublishDate: null,
  resultPublishTime: "",
};

export default function NewExamPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState<ExamFormData>(initialFormData);

  const { plans: programs, loading: programsLoading } = useExamPlans();
  const { steps, loading: stepsLoading } = useExamSteps();
  const { studyFields, loading: studyFieldsLoading } = useExamStudyFields();

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value, type } = e.target;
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

    const newErrors: Record<string, string> = {};
    if (!formData.examName.trim()) {
      newErrors.examName = "نام آزمون الزامی است";
    }
    if (!formData.stepUUID) {
      newErrors.stepUUID = "پایه تحصیلی الزامی است";
    }
    if (!formData.studyFieldUUID) {
      newErrors.studyFieldUUID = "رشته تحصیلی الزامی است";
    }
    if (!formData.academicYear) {
      newErrors.academicYear = "سال تحصیلی الزامی است";
    }
    if (!formData.startDate) {
      newErrors.startDate = "تاریخ شروع مهلت ورود الزامی است";
    }
    if (!formData.startTime) {
      newErrors.startTime = "زمان شروع مهلت ورود الزامی است";
    }
    if (!formData.endDate) {
      newErrors.endDate = "تاریخ پایان مهلت ورود الزامی است";
    }
    if (!formData.endTime) {
      newErrors.endTime = "زمان پایان مهلت ورود الزامی است";
    }
    if (!formData.duration || Number(formData.duration) <= 0) {
      newErrors.duration = "مدت زمان آزمون الزامی است";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.error("لطفا فیلدهای الزامی را پر کنید");
      return;
    }

    try {
      setSaving(true);
      setErrors({});

      await createExam({
        name: formData.examName.trim(),
        stepUUID: formData.stepUUID,
        studyFieldUUID: formData.studyFieldUUID,
        academicYear: formData.academicYear,
        shamsiStartDate: toShamsiDateString(formData.startDate),
        startTime: formData.startTime,
        shamsiEndDate: toShamsiDateString(formData.endDate),
        endTime: formData.endTime,
        duration: Number(formData.duration),
        examPlanUUID: formData.examPlanUUID,
        description: formData.description.trim(),
        status: formData.status,
        contributors: {
          designers: formData.designers.trim(),
          editors: formData.editors.trim(),
        },
        autoStart: {
          enabled: formData.autoOpen,
          shamsiStartDate: toShamsiDateString(formData.startDate),
          startTime: formData.startTime,
        },
        shamsiResultPublishDate: formData.resultPublishDate
          ? toShamsiDateString(formData.resultPublishDate)
          : null,
        resultPublishTime: formData.resultPublishDate
          ? formData.resultPublishTime || null
          : null,
      });

      toast.success("آزمون با موفقیت ایجاد شد!");
      router.push(panelRoutes.exams);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "ایجاد آزمون ناموفق بود",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <ExamForm
      mode="create"
      formData={formData}
      errors={errors}
      saving={saving}
      steps={steps}
      studyFields={studyFields}
      programs={programs}
      stepsLoading={stepsLoading}
      studyFieldsLoading={studyFieldsLoading}
      programsLoading={programsLoading}
      onChange={handleInputChange}
      onFieldChange={handleFieldChange}
      onClearError={(key) =>
        setErrors((prev) => ({ ...prev, [key]: "" }))
      }
      onSubmit={handleSubmit}
    />
  );
}
