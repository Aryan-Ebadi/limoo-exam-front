"use client";

import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useExamChapters } from "@/hooks/useExamChapters";
import { useExamLessons } from "@/hooks/useExamLessons";
import { useExamSteps } from "@/hooks/useExamSteps";
import { useExamStudyFields } from "@/hooks/useExamStudyFields";
import { getEntityUuid } from "@/lib/api/chapters";
import { createTopic, editTopic, getTopics, TopicDto } from "@/lib/api/topics";

function toDisplayName(value: { name: string } | string | undefined): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value.name;
}

type LessonGroup = {
  key: string;
  lessonName: string;
  items: TopicDto[];
};

type StepGroup = {
  key: string;
  stepName: string;
  lessons: LessonGroup[];
  totalCount: number;
};

function groupByStepThenLesson(items: TopicDto[]): StepGroup[] {
  const stepMap = new Map<
    string,
    {
      stepName: string;
      lessons: Map<string, { lessonName: string; items: TopicDto[] }>;
    }
  >();

  for (const item of items) {
    const stepKey =
      getEntityUuid(item.step, item.stepUUID) ||
      toDisplayName(item.step) ||
      "__none__";
    const stepName = toDisplayName(item.step) || "بدون پایه";
    const lessonKey =
      getEntityUuid(item.lesson, item.lessonUUID) ||
      toDisplayName(item.lesson) ||
      "__none__";
    const lessonName = toDisplayName(item.lesson) || "بدون درس";

    if (!stepMap.has(stepKey)) {
      stepMap.set(stepKey, { stepName, lessons: new Map() });
    }
    const stepGroup = stepMap.get(stepKey)!;
    if (!stepGroup.lessons.has(lessonKey)) {
      stepGroup.lessons.set(lessonKey, { lessonName, items: [] });
    }
    stepGroup.lessons.get(lessonKey)!.items.push(item);
  }

  return Array.from(stepMap.entries())
    .map(([key, group]) => {
      const lessons = Array.from(group.lessons.entries())
        .map(([lessonKey, lesson]) => ({
          key: lessonKey,
          lessonName: lesson.lessonName,
          items: lesson.items,
        }))
        .sort((a, b) => a.lessonName.localeCompare(b.lessonName, "fa"));

      return {
        key,
        stepName: group.stepName,
        lessons,
        totalCount: lessons.reduce((sum, l) => sum + l.items.length, 0),
      };
    })
    .sort((a, b) => a.stepName.localeCompare(b.stepName, "fa"));
}

export default function TopicPage() {
  const [items, setItems] = useState<TopicDto[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<TopicDto | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    stepUUID: "",
    studyFieldUUID: "",
    lessonUUID: "",
    chapterUUID: "",
  });

  const { steps, loading: stepsLoading } = useExamSteps();
  const { studyFields, loading: studyFieldsLoading } = useExamStudyFields();
  const { lessons, loading: lessonsLoading } = useExamLessons({
    stepUUID: formData.stepUUID || undefined,
    studyFieldUUID: formData.studyFieldUUID || undefined,
  });
  const { chapters, loading: chaptersLoading } = useExamChapters(
    formData.stepUUID || undefined,
  );

  const filteredChapters = useMemo(() => {
    if (!formData.studyFieldUUID) return chapters;

    return chapters.filter((chapter) => {
      const chapterStudyFieldUuid = getEntityUuid(
        chapter.studyField,
        chapter.studyFieldUUID,
      );
      return (
        !chapterStudyFieldUuid ||
        chapterStudyFieldUuid === formData.studyFieldUUID
      );
    });
  }, [chapters, formData.studyFieldUUID]);

  const groupedItems = useMemo(() => groupByStepThenLesson(items), [items]);

  const fetchItems = async () => {
    try {
      setLoadingItems(true);
      const topics = await getTopics();
      setItems(topics);
    } catch {
      toast.error("دریافت مباحث ناموفق بود");
    } finally {
      setLoadingItems(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const handleAdd = () => {
    setEditingItem(null);
    setFormData({
      name: "",
      description: "",
      stepUUID: "",
      studyFieldUUID: "",
      lessonUUID: "",
      chapterUUID: "",
    });
    setIsModalOpen(true);
  };

  const handleEdit = (item: TopicDto) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      description: item.description || "",
      stepUUID: getEntityUuid(item.step, item.stepUUID),
      studyFieldUUID: getEntityUuid(item.studyField, item.studyFieldUUID),
      lessonUUID: getEntityUuid(item.lesson, item.lessonUUID),
      chapterUUID: getEntityUuid(item.chapter, item.chapterUUID),
    });
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast.error("لطفا نام مبحث را وارد کنید");
      return;
    }
    if (!formData.stepUUID) {
      toast.error("لطفا پایه تحصیلی را انتخاب کنید");
      return;
    }
    if (!formData.studyFieldUUID) {
      toast.error("لطفا رشته تحصیلی را انتخاب کنید");
      return;
    }
    if (!formData.lessonUUID) {
      toast.error("لطفا درس را انتخاب کنید");
      return;
    }
    if (!formData.chapterUUID) {
      toast.error("لطفا فصل را انتخاب کنید");
      return;
    }

    try {
      setSaving(true);
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        chapterUUID: formData.chapterUUID,
        stepUUID: formData.stepUUID,
        lessonUUID: formData.lessonUUID,
        studyFieldUUID: formData.studyFieldUUID,
      };

      if (editingItem) {
        await editTopic({ uuid: editingItem.uuid, ...payload });
        toast.success("مبحث ویرایش شد");
      } else {
        await createTopic(payload);
        toast.success("مبحث اضافه شد");
      }

      setIsModalOpen(false);
      await fetchItems();
    } catch {
      toast.error(
        editingItem ? "ویرایش مبحث ناموفق بود" : "افزودن مبحث ناموفق بود",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 tracking-tight">
            مبحث / گفتار
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            دسته‌بندی‌شده بر اساس پایه و درس
            {items.length > 0 && (
              <span className="mr-2 text-slate-400">· {items.length} مبحث</span>
            )}
          </p>
        </div>
        <button
          onClick={handleAdd}
          className="px-5 py-2.5 bg-primary text-white rounded-xl hover:bg-primary/90 transition-all font-semibold cursor-pointer shadow-sm hover:shadow-md self-start"
        >
          + افزودن مبحث
        </button>
      </div>

      {loadingItems ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-100 shadow-sm">
          <div className="inline-block w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin mb-3" />
          <p className="text-slate-500">در حال دریافت مباحث...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-100 shadow-sm">
          <p className="text-slate-500 mb-4">هیچ مبحثی وجود ندارد.</p>
          <button
            onClick={handleAdd}
            className="px-6 py-3 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors font-semibold cursor-pointer"
          >
            افزودن مبحث
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {groupedItems.map((stepGroup) => (
            <section
              key={stepGroup.key}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden"
            >
              <div className="flex items-center justify-between gap-3 px-5 py-4 bg-gradient-to-l from-slate-50 to-white border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <span className="w-1.5 h-8 rounded-full bg-primary shrink-0" />
                  <div>
                    <h2 className="text-lg font-bold text-slate-800">
                      {stepGroup.stepName}
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {stepGroup.lessons.length} درس · {stepGroup.totalCount}{" "}
                      مبحث
                    </p>
                  </div>
                </div>
                <span className="text-xs font-medium px-2.5 py-1 rounded-lg bg-primary/10 text-primary">
                  {stepGroup.totalCount}
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {stepGroup.lessons.map((lessonGroup) => (
                  <div key={lessonGroup.key} className="p-4 sm:p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="w-2 h-2 rounded-full bg-secondary/70" />
                      <h3 className="text-sm font-semibold text-slate-700">
                        {lessonGroup.lessonName}
                      </h3>
                      <span className="text-xs text-slate-400">
                        ({lessonGroup.items.length})
                      </span>
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full text-sm text-right">
                        <thead>
                          <tr className="bg-slate-50/80 text-slate-500 text-xs uppercase tracking-wide">
                            <th className="px-4 py-3 font-semibold w-14">#</th>
                            <th className="px-4 py-3 font-semibold">نام مبحث</th>
                            <th className="px-4 py-3 font-semibold">فصل</th>
                            <th className="px-4 py-3 font-semibold">
                              رشته تحصیلی
                            </th>
                            <th className="px-4 py-3 font-semibold hidden lg:table-cell">
                              توضیحات
                            </th>
                            <th className="px-4 py-3 font-semibold w-28">
                              عملیات
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {lessonGroup.items.map((item, index) => (
                            <tr
                              key={item.uuid}
                              className="hover:bg-slate-50/70 transition-colors"
                            >
                              <td className="px-4 py-3.5 text-slate-400 font-mono text-xs">
                                {index + 1}
                              </td>
                              <td className="px-4 py-3.5">
                                <span className="font-semibold text-slate-800">
                                  {item.name}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 text-slate-600">
                                {toDisplayName(item.chapter) || "—"}
                              </td>
                              <td className="px-4 py-3.5">
                                <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-xs font-medium">
                                  {toDisplayName(item.studyField) || "—"}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 text-slate-500 max-w-xs truncate hidden lg:table-cell">
                                {item.description || (
                                  <span className="text-slate-300">—</span>
                                )}
                              </td>
                              <td className="px-4 py-3.5">
                                <button
                                  onClick={() => handleEdit(item)}
                                  className="px-3 py-1.5 bg-secondary/10 text-secondary rounded-lg hover:bg-secondary/20 transition-colors text-xs font-semibold cursor-pointer"
                                >
                                  ویرایش
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 backdrop-blur-xs bg-white/10 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold mb-4">
              {editingItem ? "ویرایش مبحث" : "افزودن مبحث"}
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  نام مبحث
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, name: e.target.value }))
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm"
                  placeholder="حرکت با شتاب ثابت"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  توضیحات
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm resize-none"
                  placeholder="توضیحات اختیاری مبحث"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  پایه تحصیلی
                </label>
                <select
                  value={formData.stepUUID}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      stepUUID: e.target.value,
                      studyFieldUUID: "",
                      lessonUUID: "",
                      chapterUUID: "",
                    }))
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm cursor-pointer"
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
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  رشته تحصیلی
                </label>
                <select
                  value={formData.studyFieldUUID}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      studyFieldUUID: e.target.value,
                      lessonUUID: "",
                      chapterUUID: "",
                    }))
                  }
                  disabled={!formData.stepUUID}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm cursor-pointer disabled:opacity-60"
                >
                  <option value="">
                    {!formData.stepUUID
                      ? "ابتدا پایه تحصیلی را انتخاب کنید"
                      : studyFieldsLoading
                        ? "در حال بارگذاری..."
                        : "انتخاب کنید"}
                  </option>
                  {studyFields.map((field) => (
                    <option key={field.uuid} value={field.uuid}>
                      {field.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">درس</label>
                <select
                  value={formData.lessonUUID}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      lessonUUID: e.target.value,
                    }))
                  }
                  disabled={!formData.stepUUID || !formData.studyFieldUUID}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm cursor-pointer disabled:opacity-60"
                >
                  <option value="">
                    {!formData.stepUUID || !formData.studyFieldUUID
                      ? "ابتدا پایه و رشته تحصیلی را انتخاب کنید"
                      : lessonsLoading
                        ? "در حال بارگذاری..."
                        : "انتخاب کنید"}
                  </option>
                  {lessons.map((lesson) => (
                    <option key={lesson.uuid} value={lesson.uuid}>
                      {lesson.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">فصل</label>
                <select
                  value={formData.chapterUUID}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      chapterUUID: e.target.value,
                    }))
                  }
                  disabled={!formData.stepUUID || !formData.studyFieldUUID}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm cursor-pointer disabled:opacity-60"
                >
                  <option value="">
                    {!formData.stepUUID || !formData.studyFieldUUID
                      ? "ابتدا پایه و رشته تحصیلی را انتخاب کنید"
                      : chaptersLoading
                        ? "در حال بارگذاری..."
                        : "انتخاب کنید"}
                  </option>
                  {filteredChapters.map((chapter) => (
                    <option key={chapter.uuid} value={chapter.uuid}>
                      {chapter.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-4 justify-end">
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-2 bg-red-50 text-red-700 rounded-xl hover:bg-red-100 transition-colors cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="px-6 py-2 bg-primary text-white rounded-xl hover:bg-primary/90 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {saving
                    ? "در حال ذخیره..."
                    : editingItem
                      ? "ذخیره تغییرات"
                      : "ذخیره"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
