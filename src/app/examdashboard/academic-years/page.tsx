"use client";

import { useEffect, useState } from "react";
import { useConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  AcademicYearDto,
  createAcademicYear,
  deleteAcademicYear,
  getAcademicYears,
  updateAcademicYear,
} from "@/lib/api/academicYears";
import toast from "react-hot-toast";

export default function AcademicYearsPage() {
  const [items, setItems] = useState<AcademicYearDto[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AcademicYearDto | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    isActive: true,
  });
  const { showConfirm, ConfirmDialogComponent } = useConfirmDialog();

  const fetchItems = async () => {
    try {
      setLoadingItems(true);
      const years = await getAcademicYears({ includeInactive: true });
      setItems(years);
    } catch {
      toast.error("دریافت سال‌های تحصیلی ناموفق بود");
    } finally {
      setLoadingItems(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const handleAdd = () => {
    setEditingItem(null);
    setFormData({ name: "", isActive: true });
    setIsModalOpen(true);
  };

  const handleEdit = (item: AcademicYearDto) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      isActive: item.isActive,
    });
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast.error("لطفا سال تحصیلی را وارد کنید (مثلاً 1410-1411)");
      return;
    }
    if (editingItem && !editingItem.uuid) {
      toast.error("شناسه سال تحصیلی نامعتبر است. صفحه را یک‌بار رفرش کنید.");
      setIsModalOpen(false);
      await fetchItems();
      return;
    }

    try {
      setSaving(true);
      if (editingItem) {
        await updateAcademicYear({
          uuid: editingItem.uuid,
          name: formData.name.trim(),
          isActive: formData.isActive,
        });
        toast.success("سال تحصیلی ویرایش شد");
      } else {
        await createAcademicYear({
          name: formData.name.trim(),
          isActive: formData.isActive,
        });
        toast.success("سال تحصیلی اضافه شد");
      }

      setIsModalOpen(false);
      await fetchItems();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : null;
      toast.error(
        message && message !== "Request failed with status code 400"
          ? message
          : editingItem
            ? "ویرایش سال تحصیلی ناموفق بود"
            : "افزودن سال تحصیلی ناموفق بود",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: AcademicYearDto) => {
    if (!item.uuid) {
      toast.error("شناسه سال تحصیلی نامعتبر است. صفحه را یک‌بار رفرش کنید.");
      await fetchItems();
      return;
    }
    try {
      await updateAcademicYear({
        uuid: item.uuid,
        isActive: !item.isActive,
      });
      toast.success(item.isActive ? "سال تحصیلی غیرفعال شد" : "سال تحصیلی فعال شد");
      await fetchItems();
    } catch (error) {
      const message = error instanceof Error ? error.message : null;
      toast.error(
        message && !message.startsWith("Request failed")
          ? message
          : "تغییر وضعیت ناموفق بود",
      );
    }
  };

  const handleDelete = (uuid: string) => {
    showConfirm(
      "آیا مطمئن هستید که می‌خواهید این سال تحصیلی را حذف کنید؟",
      async () => {
        try {
          await deleteAcademicYear({ uuid });
          toast.success("سال تحصیلی حذف شد");
          await fetchItems();
        } catch {
          toast.error(
            "حذف ناموفق بود. اگر به آزمون یا برنامه راهبردی وصل است، ابتدا غیرفعالش کنید.",
          );
        }
      },
    );
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 tracking-tight">
            سال‌های تحصیلی
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            مدیریت سال‌های تحصیلی مورد استفاده در آزمون‌ها و برنامه‌های راهبردی
            {items.length > 0 && (
              <span className="mr-2 text-slate-400">
                · {items.length} سال
              </span>
            )}
          </p>
        </div>
        <button
          onClick={handleAdd}
          className="px-5 py-2.5 bg-primary text-white rounded-xl hover:bg-primary/90 transition-all font-semibold cursor-pointer shadow-sm hover:shadow-md self-start"
        >
          + افزودن سال تحصیلی
        </button>
      </div>

      {loadingItems ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-100 shadow-sm">
          <div className="inline-block w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin mb-3" />
          <p className="text-slate-500">در حال دریافت سال‌های تحصیلی...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-100 shadow-sm">
          <p className="text-slate-500 mb-4">هیچ سال تحصیلی‌ای وجود ندارد.</p>
          <button
            onClick={handleAdd}
            className="px-6 py-3 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors font-semibold cursor-pointer"
          >
            ایجاد سال تحصیلی
          </button>
        </div>
      ) : (
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-5 py-4 bg-gradient-to-l from-slate-50 to-white border-b border-slate-100">
            <div className="flex items-center gap-3">
              <span className="w-1.5 h-8 rounded-full bg-primary shrink-0" />
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  لیست سال‌های تحصیلی
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {items.length} سال تحصیلی
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-sm text-right">
                <thead>
                  <tr className="bg-slate-50/80 text-slate-500 text-xs uppercase tracking-wide">
                    <th className="px-4 py-3 font-semibold w-14">#</th>
                    <th className="px-4 py-3 font-semibold">سال تحصیلی</th>
                    <th className="px-4 py-3 font-semibold">شروع</th>
                    <th className="px-4 py-3 font-semibold">پایان</th>
                    <th className="px-4 py-3 font-semibold">وضعیت</th>
                    <th className="px-4 py-3 font-semibold w-52">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item, index) => (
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
                        {item.startYear}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {item.endYear}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium ${
                            item.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {item.isActive ? "فعال" : "غیرفعال"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            onClick={() => handleEdit(item)}
                            className="px-3 py-1.5 bg-secondary/10 text-secondary rounded-lg hover:bg-secondary/20 transition-colors text-xs font-semibold cursor-pointer"
                          >
                            ویرایش
                          </button>
                          <button
                            onClick={() => handleToggleActive(item)}
                            className="px-3 py-1.5 bg-amber-50 text-amber-800 rounded-lg hover:bg-amber-100 transition-colors text-xs font-semibold cursor-pointer"
                          >
                            {item.isActive ? "غیرفعال" : "فعال"}
                          </button>
                          <button
                            onClick={() => handleDelete(item.uuid)}
                            className="px-3 py-1.5 bg-red-50 text-red-700 rounded-lg hover:bg-red-100 transition-colors text-xs font-semibold cursor-pointer"
                          >
                            حذف
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 backdrop-blur-xs bg-white/10 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full mx-4">
            <h2 className="text-2xl font-bold mb-4">
              {editingItem ? "ویرایش سال تحصیلی" : "افزودن سال تحصیلی"}
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  سال تحصیلی
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, name: e.target.value }))
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm"
                  placeholder="مثلاً 1410-1411"
                  dir="ltr"
                />
                <p className="mt-1.5 text-xs text-slate-400">
                  فرمت: سال‌شروع-سال‌پایان (سال پایان باید یکی بیشتر باشد)
                </p>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      isActive: e.target.checked,
                    }))
                  }
                  className="rounded border-gray-300 text-primary focus:ring-primary"
                />
                <span className="text-sm text-slate-700">فعال باشد</span>
              </label>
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
                  {saving ? "در حال ذخیره..." : "ذخیره"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {ConfirmDialogComponent}
    </div>
  );
}
