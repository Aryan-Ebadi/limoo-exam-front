"use client";

import { use, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { getChapters, getEntityUuid, type ChapterDto } from "@/lib/api/chapters";
import { getExamByUuid, type ExamDto } from "@/lib/api/exams";
import { getLessons, type LessonDto } from "@/lib/api/lessons";
import { useExamStudyFields } from "@/hooks/useExamStudyFields";
import { useExamSteps } from "@/hooks/useExamSteps";
import {
  addExamQuestion,
  createQuestion,
  type QuestionClassificationPayload,
  uploadQuestionImage,
} from "@/lib/api/questions";
import { getSchedules, type ExamScheduleItem } from "@/lib/api/schedules";
import { getTopics } from "@/lib/api/topics";
import RichTextEditor from "@/components/ui/RichTextEditor";
import { panelRoutes } from "@/lib/routes";

type TopicOption = { uuid: string; name: string };
type EducationalTagForm = {
  id: string;
  studyFieldUUID: string;
  stepUUID: string;
  lessonUUID: string;
  chapterUUID: string;
  topicUUID: string;
};

const difficultyOptions = ["آسان", "متوسط", "سخت"];
const questionTypeOptions = ["مفهومی", "محاسباتی", "ترکیبی"];

export default function CreateQuestionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { id: examId } = use(params);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [exam, setExam] = useState<ExamDto | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState("");
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [examSchedules, setExamSchedules] = useState<ExamScheduleItem[]>([]);
  const [selectedScheduleUUID, setSelectedScheduleUUID] = useState("");
  const [educationalTags, setEducationalTags] = useState<EducationalTagForm[]>([]);
  const [lessonsByTag, setLessonsByTag] = useState<Record<string, LessonDto[]>>({});
  const [chaptersByTag, setChaptersByTag] = useState<Record<string, ChapterDto[]>>({});
  const [topicsByTag, setTopicsByTag] = useState<Record<string, TopicOption[]>>({});

  const [formData, setFormData] = useState({
    body: "",
    imageId: "",
    option1: "",
    option2: "",
    option3: "",
    option4: "",
    answerIndex: 1,
    difficulty: "",
    questionType: "",
    explanation: "",
  });

  const designers =
    typeof exam?.contributors?.designers === "string"
      ? exam.contributors.designers
      : "";
  const editors =
    typeof exam?.contributors?.editors === "string" ? exam.contributors.editors : "";

  const { studyFields } = useExamStudyFields();
  const { steps } = useExamSteps();

  const currentStudyFieldName = useMemo(() => {
    const examStudyFieldUUID = exam?.studyFieldUUID || "";
    const fromExamObject =
      exam?.studyField && typeof exam.studyField === "object"
        ? exam.studyField.name
        : "";
    if (fromExamObject) return fromExamObject;
    return studyFields.find((item) => item.uuid === examStudyFieldUUID)?.name || "";
  }, [exam?.studyField, exam?.studyFieldUUID, studyFields]);

  const isScheduleEnabled = Boolean(exam?.scheduleSettings?.enabled);

  useEffect(() => {
    const fetchExam = async () => {
      try {
        setLoading(true);
        const examData = await getExamByUuid(examId);
        if (!examData) {
          toast.error("آزمون پیدا نشد");
          router.push(panelRoutes.examQuestions(examId));
          return;
        }
        setExam(examData);
        setEducationalTags([
          {
            id: crypto.randomUUID(),
            studyFieldUUID: examData.studyFieldUUID || "",
            stepUUID: examData.stepUUID || "",
            lessonUUID: "",
            chapterUUID: "",
            topicUUID: "",
          },
        ]);
      } catch {
        toast.error("دریافت اطلاعات آزمون ناموفق بود");
      } finally {
        setLoading(false);
      }
    };

    fetchExam();
  }, [examId, router]);

  useEffect(() => {
    const fetchSchedules = async () => {
      if (!isScheduleEnabled) {
        setExamSchedules([]);
        setSelectedScheduleUUID("");
        return;
      }
      try {
        const response = await getSchedules(examId);
        const schedules = response.schedules || [];
        setExamSchedules(schedules);
        setSelectedScheduleUUID(schedules[0]?.uuid || "");
      } catch {
        setExamSchedules([]);
        setSelectedScheduleUUID("");
      }
    };

    fetchSchedules();
  }, [examId, isScheduleEnabled]);

  useEffect(() => {
    const fetchTagDependencies = async () => {
      if (educationalTags.length === 0) return;
      const nextLessonsByTag: Record<string, LessonDto[]> = {};
      const nextChaptersByTag: Record<string, ChapterDto[]> = {};
      const nextTopicsByTag: Record<string, TopicOption[]> = {};

      for (const tag of educationalTags) {
        if (tag.studyFieldUUID && tag.stepUUID) {
          try {
            nextLessonsByTag[tag.id] = await getLessons({
              studyFieldUUID: tag.studyFieldUUID,
              stepUUID: tag.stepUUID,
            });
          } catch {
            nextLessonsByTag[tag.id] = [];
          }
        } else {
          nextLessonsByTag[tag.id] = [];
        }

        if (tag.stepUUID) {
          try {
            const chapterItems = await getChapters(tag.stepUUID);
            nextChaptersByTag[tag.id] = chapterItems.filter((chapter) => {
              const chapterStudyFieldUUID = getEntityUuid(
                chapter.studyField,
                chapter.studyFieldUUID,
              );
              return (
                !chapterStudyFieldUUID || chapterStudyFieldUUID === tag.studyFieldUUID
              );
            });
          } catch {
            nextChaptersByTag[tag.id] = [];
          }
        } else {
          nextChaptersByTag[tag.id] = [];
        }

        if (tag.chapterUUID && tag.stepUUID) {
          try {
            const topicItems = await getTopics({
              chapterUUID: tag.chapterUUID,
              stepUUID: tag.stepUUID,
            });
            nextTopicsByTag[tag.id] = topicItems
              .filter((item) => {
                const itemStudyFieldUUID = getEntityUuid(
                  item.studyField,
                  item.studyFieldUUID,
                );
                return !itemStudyFieldUUID || itemStudyFieldUUID === tag.studyFieldUUID;
              })
              .map((item) => ({ uuid: item.uuid, name: item.name }));
          } catch {
            nextTopicsByTag[tag.id] = [];
          }
        } else {
          nextTopicsByTag[tag.id] = [];
        }
      }

      setLessonsByTag(nextLessonsByTag);
      setChaptersByTag(nextChaptersByTag);
      setTopicsByTag(nextTopicsByTag);
    };

    fetchTagDependencies();
  }, [educationalTags]);

  const updateTag = (tagId: string, field: keyof EducationalTagForm, value: string) => {
    setEducationalTags((prev) =>
      prev.map((tag) => {
        if (tag.id !== tagId) return tag;
        if (field === "studyFieldUUID") {
          return {
            ...tag,
            studyFieldUUID: value,
            stepUUID: "",
            lessonUUID: "",
            chapterUUID: "",
            topicUUID: "",
          };
        }
        if (field === "stepUUID") {
          return {
            ...tag,
            stepUUID: value,
            lessonUUID: "",
            chapterUUID: "",
            topicUUID: "",
          };
        }
        if (field === "lessonUUID") {
          return { ...tag, lessonUUID: value };
        }
        if (field === "chapterUUID") {
          return { ...tag, chapterUUID: value, topicUUID: "" };
        }
        return { ...tag, [field]: value };
      }),
    );
  };

  const addEducationalTag = () => {
    setEducationalTags((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        studyFieldUUID: exam?.studyFieldUUID || "",
        stepUUID: exam?.stepUUID || "",
        lessonUUID: "",
        chapterUUID: "",
        topicUUID: "",
      },
    ]);
  };

  const removeEducationalTag = (tagId: string) => {
    setEducationalTags((prev) => {
      if (prev.length <= 1) {
        toast.error("حداقل یک برچسب آموزشی لازم است");
        return prev;
      }
      return prev.filter((tag) => tag.id !== tagId);
    });
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
    setFormData((prev) => ({ ...prev, imageId: "" }));
  };

  const handleUploadImage = async () => {
    if (!selectedImageFile) {
      toast.error("ابتدا یک تصویر انتخاب کنید");
      return;
    }

    try {
      setUploadingImage(true);
      const media = await uploadQuestionImage(selectedImageFile);
      setFormData((prev) => ({ ...prev, imageId: media.imageId }));
      setImagePreviewUrl(media.urls.medium || media.urls.original || imagePreviewUrl);
      toast.success("تصویر با موفقیت آپلود شد");
    } catch (error) {
      if (error instanceof Error && error.message.includes("401")) {
        toast.error("برای آپلود تصویر باید وارد حساب کاربری شوید");
      } else {
        toast.error("آپلود تصویر ناموفق بود");
      }
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async () => {
    const hasInvalidTag = educationalTags.some(
      (tag) =>
        !tag.studyFieldUUID ||
        !tag.stepUUID ||
        !tag.lessonUUID ||
        !tag.chapterUUID ||
        !tag.topicUUID,
    );
    if (hasInvalidTag) {
      toast.error("لطفا همه فیلدهای برچسب‌های آموزشی را کامل کنید");
      return;
    }
    if (!formData.body.trim()) {
      toast.error("متن سوال الزامی است");
      return;
    }

    const optionTexts = [
      formData.option1,
      formData.option2,
      formData.option3,
      formData.option4,
    ].map((item) => item.trim());

    if (optionTexts.some((item) => !item)) {
      toast.error("هر ۴ گزینه باید پر شوند");
      return;
    }
    if (isScheduleEnabled && !selectedScheduleUUID) {
      toast.error("برای آزمون دارای زمان‌بندی، انتخاب دفترچه الزامی است");
      return;
    }

    try {
      setSaving(true);
      const options = optionTexts.map((text, index) => ({
        text,
        isAnswer: index + 1 === formData.answerIndex,
      }));
      const answerCount = options.filter((item) => item.isAnswer).length;
      if (options.length !== 4 || answerCount !== 1) {
        toast.error("دقیقاً ۴ گزینه با یک پاسخ صحیح لازم است");
        return;
      }
      const classifications: QuestionClassificationPayload[] = educationalTags.map(
        (tag) => ({
          studyFieldUUID: tag.studyFieldUUID,
          topicUUID: tag.topicUUID,
          chapterUUID: tag.chapterUUID,
          lessonUUID: tag.lessonUUID,
        }),
      );

      const createdQuestion = await createQuestion({
        body: formData.body.trim(),
        options,
        imageId: formData.imageId.trim() || undefined,
        contributors: { designers, editors },
        classifications,
        difficulty: formData.difficulty || undefined,
        questionType: formData.questionType || undefined,
        explanation: formData.explanation.trim(),
      });

      await addExamQuestion({
        examUUID: examId,
        questionUUID: createdQuestion.uuid,
        scheduleUUID: isScheduleEnabled ? selectedScheduleUUID : undefined,
      });

      toast.success("سوال با موفقیت ثبت و به آزمون اضافه شد");
      router.push(panelRoutes.examQuestions(examId));
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error("ثبت سوال ناموفق بود");
      }
    } finally {
      setSaving(false);
    }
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
        <h1 className="text-3xl font-bold text-gray-800">ایجاد سوال</h1>
        <button
          onClick={() => router.push(panelRoutes.examQuestions(examId))}
          className="p-2 hover:bg-gray-100 rounded-xl transition-colors cursor-pointer"
        >
          <span className="text-2xl">←</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-lg p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">رشته تحصیلی</label>
            <input
              value={currentStudyFieldName}
              disabled
              className="w-full px-4 py-2 border border-gray-200 rounded-xl bg-gray-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">پایه تحصیلی</label>
            <input
              value={
                exam?.step && typeof exam.step === "object" ? exam.step.name : ""
              }
              disabled
              className="w-full px-4 py-2 border border-gray-200 rounded-xl bg-gray-50"
            />
          </div>
        </div>

        {isScheduleEnabled && (
          <div>
            <label className="block text-sm font-medium mb-2">دفترچه سوال</label>
            <select
              value={selectedScheduleUUID}
              onChange={(e) => setSelectedScheduleUUID(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm cursor-pointer"
            >
              <option value="">
                {examSchedules.length > 0
                  ? "انتخاب دفترچه"
                  : "ابتدا در مدیریت زمان‌بندی دفترچه ایجاد کنید"}
              </option>
              {examSchedules.map((item) => (
                <option key={item.uuid} value={item.uuid}>
                  {item.title || `دفترچه ${item.order + 1}`} - {item.duration} دقیقه
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="border border-gray-200 rounded-xl p-4 space-y-3">
          <h2 className="text-sm font-semibold text-gray-700">برچسب‌های آموزشی</h2>
          {educationalTags.map((tag, index) => (
            <div key={tag.id} className="border border-gray-100 rounded-xl p-3">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-medium text-gray-700">
                  برچسب آموزشی {index + 1}
                </p>
                <button
                  type="button"
                  onClick={() => removeEducationalTag(tag.id)}
                  className="text-xs text-red-700 bg-red-50 px-2 py-1 rounded-lg cursor-pointer"
                >
                  حذف
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">رشته تحصیلی</label>
                  <select
                    value={tag.studyFieldUUID}
                    onChange={(e) => updateTag(tag.id, "studyFieldUUID", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
                  >
                    <option value="">انتخاب کنید</option>
                    {studyFields.map((item) => (
                      <option key={item.uuid} value={item.uuid}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">پایه تحصیلی</label>
                  <select
                    value={tag.stepUUID}
                    onChange={(e) => updateTag(tag.id, "stepUUID", e.target.value)}
                    disabled={!tag.studyFieldUUID}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm disabled:opacity-60"
                  >
                    <option value="">انتخاب کنید</option>
                    {steps.map((item) => (
                      <option key={item.uuid} value={item.uuid}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">عنوان درسی</label>
                  <select
                    value={tag.lessonUUID}
                    onChange={(e) => updateTag(tag.id, "lessonUUID", e.target.value)}
                    disabled={!tag.stepUUID || !tag.studyFieldUUID}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm disabled:opacity-60"
                  >
                    <option value="">انتخاب کنید</option>
                    {(lessonsByTag[tag.id] || []).map((item) => (
                      <option key={item.uuid} value={item.uuid}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">فصل</label>
                  <select
                    value={tag.chapterUUID}
                    onChange={(e) => updateTag(tag.id, "chapterUUID", e.target.value)}
                    disabled={!tag.stepUUID}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm disabled:opacity-60"
                  >
                    <option value="">انتخاب کنید</option>
                    {(chaptersByTag[tag.id] || []).map((item) => (
                      <option key={item.uuid} value={item.uuid}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">مبحث</label>
                  <select
                    value={tag.topicUUID}
                    onChange={(e) => updateTag(tag.id, "topicUUID", e.target.value)}
                    disabled={!tag.chapterUUID}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm disabled:opacity-60"
                  >
                    <option value="">انتخاب کنید</option>
                    {(topicsByTag[tag.id] || []).map((item) => (
                      <option key={item.uuid} value={item.uuid}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ))}
          <div>
            <button
              type="button"
              onClick={addEducationalTag}
              className="px-4 py-2 text-sm bg-secondary/10 text-secondary rounded-xl cursor-pointer"
            >
              افزودن برچسب آموزشی جدید
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">متن سوال</label>
          <textarea
            rows={4}
            value={formData.body}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, body: e.target.value }))
            }
            className="w-full px-4 py-2 border border-gray-300 rounded-xl resize-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">تصویر سوال</label>
          <div className="space-y-3">
            <input
              type="file"
              accept="image/*"
              onChange={handleImageSelect}
              className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm cursor-pointer"
            />
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleUploadImage}
                disabled={!selectedImageFile || uploadingImage}
                className="px-4 py-2 bg-secondary text-white rounded-xl hover:bg-secondary/90 disabled:opacity-60 cursor-pointer"
              >
                {uploadingImage ? "در حال آپلود..." : "آپلود تصویر"}
              </button>
              {formData.imageId && (
                <span className="text-sm text-green-700">
                  imageId: {formData.imageId}
                </span>
              )}
            </div>
            {imagePreviewUrl && (
              <img
                src={imagePreviewUrl}
                alt="preview"
                className="w-48 h-32 object-cover rounded-xl border border-gray-200"
              />
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div key={idx} className="flex items-center gap-3">
              <input
                type="radio"
                checked={formData.answerIndex === idx}
                onChange={() =>
                  setFormData((prev) => ({ ...prev, answerIndex: idx }))
                }
                className="w-4 h-4"
              />
              <input
                value={formData[`option${idx}` as keyof typeof formData] as string}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    [`option${idx}`]: e.target.value,
                  }))
                }
                className="flex-1 px-4 py-2 border border-gray-300 rounded-xl"
                placeholder={`گزینه ${idx}`}
              />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">سختی</label>
            <select
              value={formData.difficulty}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, difficulty: e.target.value }))
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm cursor-pointer"
            >
              <option value="">انتخاب نشده</option>
              {difficultyOptions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">تیپ سوال</label>
            <select
              value={formData.questionType}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, questionType: e.target.value }))
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm cursor-pointer"
            >
              <option value="">انتخاب نشده</option>
              {questionTypeOptions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">پاسخ تحلیلی</label>
          <p className="text-xs text-gray-500 mb-2">
            اختیاری — می‌توانید رنگ، اندازه، لیست و فرمول ریاضی اضافه کنید
          </p>
          <RichTextEditor
            value={formData.explanation}
            onChange={(html) =>
              setFormData((prev) => ({ ...prev, explanation: html }))
            }
            placeholder="پاسخ تحلیلی را بنویسید..."
          />
        </div>

        <div className="flex justify-end">
          <button
            onClick={handleSubmit}
            disabled={saving}
            className="px-6 py-2 bg-primary text-white rounded-xl hover:bg-primary/90 disabled:opacity-60 cursor-pointer"
          >
            {saving ? "در حال ثبت..." : "ثبت سوال"}
          </button>
        </div>
      </div>
    </div>
  );
}
