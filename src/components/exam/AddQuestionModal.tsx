"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { getChapters, getEntityUuid, type ChapterDto } from "@/lib/api/chapters";
import type { ExamDto } from "@/lib/api/exams";
import { getLessons, type LessonDto } from "@/lib/api/lessons";
import { useExamStudyFields } from "@/hooks/useExamStudyFields";
import { useExamSteps } from "@/hooks/useExamSteps";
import {
  addExamQuestion,
  createQuestion,
  type QuestionClassificationPayload,
  uploadQuestionImage,
} from "@/lib/api/questions";
import { getTopics } from "@/lib/api/topics";
import CloseIcon from "@/components/icons/close/CloseIcon";
import PlusIcon from "@/components/icons/plus/PlusIcon";
import RichTextEditor from "@/components/ui/RichTextEditor";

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

type AddQuestionModalProps = {
  isOpen: boolean;
  onClose: () => void;
  examUUID: string;
  exam: ExamDto | null;
  lessonSubjectUUID: string;
  lessonSubjectName: string;
  onCreated: () => void | Promise<void>;
};

export default function AddQuestionModal({
  isOpen,
  onClose,
  examUUID,
  exam,
  lessonSubjectUUID,
  lessonSubjectName,
  onCreated,
}: AddQuestionModalProps) {
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState("");
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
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

  // ریست فرم هنگام باز شدن مدال
  useEffect(() => {
    if (!isOpen) return;
    setFormData({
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
    setEducationalTags([]);
    setSelectedImageFile(null);
    setImagePreviewUrl("");
    setLessonsByTag({});
    setChaptersByTag({});
    setTopicsByTag({});
  }, [isOpen, lessonSubjectUUID]);

  useEffect(() => {
    const fetchTagDependencies = async () => {
      if (educationalTags.length === 0) {
        setLessonsByTag({});
        setChaptersByTag({});
        setTopicsByTag({});
        return;
      }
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
                !chapterStudyFieldUUID ||
                chapterStudyFieldUUID === tag.studyFieldUUID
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
                return (
                  !itemStudyFieldUUID || itemStudyFieldUUID === tag.studyFieldUUID
                );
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

  if (!isOpen) return null;

  const updateTag = (
    tagId: string,
    field: keyof EducationalTagForm,
    value: string,
  ) => {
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
    setEducationalTags((prev) => prev.filter((tag) => tag.id !== tagId));
  };

  const applyImageFile = async (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("فقط فایل تصویری مجاز است");
      return;
    }
    setSelectedImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
    setFormData((prev) => ({ ...prev, imageId: "" }));

    // بلافاصله آپلود کن تا هنگام ثبت، imageId آماده باشد
    try {
      setUploadingImage(true);
      const media = await uploadQuestionImage(file);
      setFormData((prev) => ({ ...prev, imageId: media.imageId }));
      setImagePreviewUrl(
        media.urls.medium || media.urls.original || URL.createObjectURL(file),
      );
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

  const handleUploadImage = async () => {
    if (!selectedImageFile) {
      toast.error("ابتدا یک تصویر انتخاب کنید");
      return;
    }
    if (formData.imageId) {
      toast.success("تصویر قبلاً آپلود شده است");
      return;
    }
    try {
      setUploadingImage(true);
      const media = await uploadQuestionImage(selectedImageFile);
      setFormData((prev) => ({ ...prev, imageId: media.imageId }));
      setImagePreviewUrl(
        media.urls.medium || media.urls.original || imagePreviewUrl,
      );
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
    // برچسب‌ها اختیاری‌اند؛ اگر وجود دارند باید کامل باشند
    const incompleteTags = educationalTags.filter(
      (tag) =>
        !tag.studyFieldUUID ||
        !tag.stepUUID ||
        !tag.lessonUUID ||
        !tag.chapterUUID ||
        !tag.topicUUID,
    );
    if (incompleteTags.length > 0) {
      toast.error("برچسب‌های آموزشی ناقص را کامل کنید یا حذف کنید");
      return;
    }
    if (!formData.body.trim()) {
      toast.error("متن سوال الزامی است");
      return;
    }
    if (!lessonSubjectUUID) {
      toast.error("عنوان درسی مشخص نیست");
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

    try {
      setSaving(true);

      // اگر تصویر انتخاب شده ولی هنوز آپلود نشده، قبل از ثبت آپلود کن
      let imageId = formData.imageId.trim();
      if (selectedImageFile && !imageId) {
        try {
          setUploadingImage(true);
          const media = await uploadQuestionImage(selectedImageFile);
          imageId = media.imageId;
          setFormData((prev) => ({ ...prev, imageId: media.imageId }));
        } catch {
          toast.error("آپلود تصویر ناموفق بود؛ ابتدا تصویر را آپلود کنید");
          return;
        } finally {
          setUploadingImage(false);
        }
      }

      const options = optionTexts.map((text, index) => ({
        text,
        isAnswer: index + 1 === formData.answerIndex,
      }));
      const classifications: QuestionClassificationPayload[] =
        educationalTags.map((tag) => ({
          studyFieldUUID: tag.studyFieldUUID,
          topicUUID: tag.topicUUID,
          chapterUUID: tag.chapterUUID,
          lessonUUID: tag.lessonUUID,
        }));

      const createdQuestion = await createQuestion({
        body: formData.body.trim(),
        options,
        imageId: imageId || undefined,
        contributors: { designers, editors },
        classifications,
        difficulty: formData.difficulty || undefined,
        questionType: formData.questionType || undefined,
        explanation: formData.explanation.trim(),
      });

      if (!createdQuestion?.uuid) {
        throw new Error("پاسخ ایجاد سوال نامعتبر بود");
      }

      // بازه از روی عنوان درسی در بک‌اند استنباط می‌شود
      await addExamQuestion({
        examUUID,
        questionUUID: createdQuestion.uuid,
        lessonSubjectUUID,
      });

      toast.success("سوال با موفقیت اضافه شد");
      onClose();
      // رفرش لیست را بعد از بستن انجام بده تا خطای رفرش به‌عنوان خطای ثبت دیده نشود
      try {
        await onCreated();
      } catch {
        /* نادیده — سوال ثبت شده */
      }
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message || "ثبت سوال ناموفق بود");
      } else {
        toast.error("ثبت سوال ناموفق بود");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs bg-white/10">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden border border-gray-100">
        {/* هدر */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-start justify-between gap-3 shrink-0 bg-gradient-to-l from-primary/5 to-transparent">
          <div>
            <h2 className="text-xl font-bold text-gray-800">
              افزودن سوال به {lessonSubjectName}
            </h2>
            <p className="text-xs text-gray-500 mt-1">
              سوال مستقیماً به این عنوان درسی اضافه می‌شود
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-gray-500 hover:bg-gray-100 cursor-pointer"
            aria-label="بستن"
          >
            <CloseIcon width={20} height={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* متن سوال */}
          <section className="rounded-2xl border border-gray-100 bg-white p-4 space-y-3 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-800">متن سوال</h3>
            <textarea
              rows={4}
              value={formData.body}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, body: e.target.value }))
              }
              placeholder="صورت سوال را بنویسید..."
              className="w-full px-4 py-3 border border-gray-200 rounded-xl resize-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
            />
          </section>

          {/* تصویر — فشرده */}
          <section className="rounded-2xl border border-gray-100 bg-white p-3 space-y-2 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-800">تصویر سوال</h3>
            <div className="flex items-center gap-3">
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingFile(true);
                }}
                onDragLeave={() => setIsDraggingFile(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingFile(false);
                  applyImageFile(e.dataTransfer.files?.[0] || null);
                }}
                className={`relative flex flex-1 items-center justify-center gap-2 rounded-xl border border-dashed px-3 py-3 cursor-pointer transition-colors min-h-[72px] ${
                  isDraggingFile
                    ? "border-primary bg-primary/5"
                    : "border-gray-300 bg-gray-50 hover:border-primary/40"
                }`}
              >
                <input
                  type="file"
                  accept="image/*"
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  onChange={(e) => applyImageFile(e.target.files?.[0] || null)}
                />
                {imagePreviewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imagePreviewUrl}
                    alt="preview"
                    className="h-14 w-20 object-cover rounded-lg border border-gray-200"
                  />
                ) : (
                  <p className="text-xs text-gray-500 text-center">
                    انتخاب یا رها کردن تصویر
                  </p>
                )}
              </label>
              <div className="flex flex-col gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleUploadImage}
                  disabled={
                    !selectedImageFile || uploadingImage || Boolean(formData.imageId)
                  }
                  className="px-3 py-1.5 text-xs bg-secondary text-white rounded-lg hover:bg-secondary/90 disabled:opacity-50 cursor-pointer"
                >
                  {uploadingImage
                    ? "آپلود..."
                    : formData.imageId
                      ? "آپلود شد"
                      : "آپلود"}
                </button>
                {(selectedImageFile || imagePreviewUrl) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedImageFile(null);
                      setImagePreviewUrl("");
                      setFormData((prev) => ({ ...prev, imageId: "" }));
                    }}
                    className="px-3 py-1.5 text-xs text-red-700 bg-red-50 rounded-lg cursor-pointer"
                  >
                    حذف
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* گزینه‌ها */}
          <section className="rounded-2xl border border-gray-100 bg-white p-4 space-y-3 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-800">
              گزینه‌ها
              <span className="text-xs font-normal text-gray-400 mr-2">
                (گزینه صحیح را با رادیو مشخص کنید)
              </span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors ${
                    formData.answerIndex === idx
                      ? "border-green-300 bg-green-50/60"
                      : "border-gray-200 bg-gray-50/40"
                  }`}
                >
                  <input
                    type="radio"
                    name="answer"
                    checked={formData.answerIndex === idx}
                    onChange={() =>
                      setFormData((prev) => ({ ...prev, answerIndex: idx }))
                    }
                    className="w-4 h-4 cursor-pointer"
                    aria-label={`پاسخ صحیح گزینه ${idx}`}
                  />
                  <input
                    value={
                      formData[`option${idx}` as keyof typeof formData] as string
                    }
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        [`option${idx}`]: e.target.value,
                      }))
                    }
                    className="flex-1 bg-transparent outline-none text-sm"
                    placeholder={`گزینه ${idx}`}
                  />
                </div>
              ))}
            </div>
          </section>

          {/* سختی و تیپ — بالای برچسب‌ها */}
          <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-800 mb-3">
              ویژگی‌های سوال
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">
                  سختی
                </label>
                <select
                  value={formData.difficulty}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      difficulty: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm bg-white cursor-pointer focus:ring-2 focus:ring-primary focus:border-transparent"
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
                <label className="block text-xs font-medium text-gray-500 mb-1.5">
                  تیپ سوال
                </label>
                <select
                  value={formData.questionType}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      questionType: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm bg-white cursor-pointer focus:ring-2 focus:ring-primary focus:border-transparent"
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
          </section>

          {/* برچسب‌های آموزشی — اختیاری */}
          <section className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/80 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-gray-800">
                  برچسب‌های آموزشی
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">اختیاری — الزامی نیست</p>
              </div>
              <button
                type="button"
                onClick={addEducationalTag}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm bg-secondary/10 text-secondary rounded-xl cursor-pointer hover:bg-secondary/15"
              >
                <PlusIcon width={14} height={14} />
                افزودن برچسب
              </button>
            </div>

            {educationalTags.length === 0 ? (
              <p className="text-xs text-gray-400 py-2">
                برچسبی اضافه نشده است.
              </p>
            ) : (
              educationalTags.map((tag, index) => (
                <div
                  key={tag.id}
                  className="rounded-xl border border-gray-100 bg-white p-3 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-gray-600">
                      برچسب {index + 1}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeEducationalTag(tag.id)}
                      className="text-xs text-red-700 bg-red-50 px-2 py-1 rounded-lg cursor-pointer"
                    >
                      حذف
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">
                        رشته تحصیلی
                      </label>
                      <select
                        value={tag.studyFieldUUID}
                        onChange={(e) =>
                          updateTag(tag.id, "studyFieldUUID", e.target.value)
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white"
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
                      <label className="block text-xs font-medium text-gray-500 mb-1">
                        پایه تحصیلی
                      </label>
                      <select
                        value={tag.stepUUID}
                        onChange={(e) =>
                          updateTag(tag.id, "stepUUID", e.target.value)
                        }
                        disabled={!tag.studyFieldUUID}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white disabled:opacity-60"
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
                      <label className="block text-xs font-medium text-gray-500 mb-1">
                        درس
                      </label>
                      <select
                        value={tag.lessonUUID}
                        onChange={(e) =>
                          updateTag(tag.id, "lessonUUID", e.target.value)
                        }
                        disabled={!tag.stepUUID}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white disabled:opacity-60"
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
                      <label className="block text-xs font-medium text-gray-500 mb-1">
                        فصل
                      </label>
                      <select
                        value={tag.chapterUUID}
                        onChange={(e) =>
                          updateTag(tag.id, "chapterUUID", e.target.value)
                        }
                        disabled={!tag.stepUUID}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white disabled:opacity-60"
                      >
                        <option value="">انتخاب کنید</option>
                        {(chaptersByTag[tag.id] || []).map((item) => (
                          <option key={item.uuid} value={item.uuid}>
                            {item.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2 lg:col-span-1">
                      <label className="block text-xs font-medium text-gray-500 mb-1">
                        مبحث
                      </label>
                      <select
                        value={tag.topicUUID}
                        onChange={(e) =>
                          updateTag(tag.id, "topicUUID", e.target.value)
                        }
                        disabled={!tag.chapterUUID}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white disabled:opacity-60"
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
              ))
            )}
          </section>

          {/* پاسخ تحلیلی */}
          <section className="rounded-2xl border border-gray-100 bg-white p-4 space-y-3 shadow-sm">
            <div>
              <h3 className="text-sm font-semibold text-gray-800">پاسخ تحلیلی</h3>
              <p className="text-xs text-gray-500 mt-0.5">
                اختیاری — می‌توانید رنگ، اندازه، لیست و فرمول ریاضی اضافه کنید
              </p>
            </div>
            <RichTextEditor
              value={formData.explanation}
              onChange={(html) =>
                setFormData((prev) => ({
                  ...prev,
                  explanation: html,
                }))
              }
              placeholder="پاسخ تحلیلی را بنویسید..."
            />
          </section>
        </div>

        <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-2 shrink-0 bg-white">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-gray-100 text-gray-700 rounded-xl cursor-pointer hover:bg-gray-200"
          >
            انصراف
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving || uploadingImage}
            className="px-6 py-2.5 bg-primary text-white rounded-xl hover:bg-primary/90 disabled:opacity-60 cursor-pointer font-medium"
          >
            {saving
              ? "در حال ثبت..."
              : uploadingImage
                ? "در حال آپلود تصویر..."
                : "ثبت سوال"}
          </button>
        </div>
      </div>
    </div>
  );
}
