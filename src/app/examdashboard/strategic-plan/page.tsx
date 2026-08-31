"use client";

import { useEffect, useState } from "react";
import { useConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  createExamPlan,
  deleteExamPlan,
  getExamPlans,
  updateExamPlan,
} from "@/lib/api/examPlans";
import { useAcademicYears } from "@/hooks/useAcademicYears";
import toast from "react-hot-toast";

interface StrategicPlanItem {
  id: string;
  uuid: string;
  name: string;
  description: string;
  academicYear: string;
}

export default function StrategicPlanPage() {
  const [plans, setPlans] = useState<StrategicPlanItem[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<StrategicPlanItem | null>(
    null,
  );
  const [filterYear, setFilterYear] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    academicYear: "",
  });
  const { academicYears, loading: yearsLoading } = useAcademicYears();
  const { showConfirm, ConfirmDialogComponent } = useConfirmDialog();

  const fetchPlans = async () => {
    try {
      setLoadingPlans(true);
      const examPlans = await getExamPlans(
        filterYear ? { academicYear: filterYear } : undefined,
      );
      const nextPlans = examPlans.map((item) => ({
        id: item.uuid,
        uuid: item.uuid,
        name: item.name,
        description: item.description || "",
        academicYear: item.academicYear || "",
      }));

      setPlans(nextPlans);
    } catch {
      toast.error("دریافت برنامه های راهبردی ناموفق بود");
    } finally {
      setLoadingPlans(false);
    }
  };

  useEffect(() => {
    fetchPlans();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterYear]);

  const handleAdd = () => {
    setEditingPlan(null);
    setFormData({
      name: "",
      description: "",
      academicYear: filterYear || "",
    });
    setIsModalOpen(true);
  };

  const handleEdit = (plan: StrategicPlanItem) => {
    setEditingPlan(plan);
    setFormData({
      name: plan.name,
      description: plan.description,
      academicYear: plan.academicYear,
    });
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast.error("لطفا نام برنامه را وارد کنید");
      return;
    }
    if (!formData.academicYear) {
      toast.error("لطفا سال تحصیلی را انتخاب کنید");
      return;
    }

    try {
      setSaving(true);
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        academicYear: formData.academicYear,
      };

      if (editingPlan) {
        await updateExamPlan({
          uuid: editingPlan.uuid,
          ...payload,
        });
        toast.success("برنامه ویرایش شد");
      } else {
        await createExamPlan(payload);
        toast.success("برنامه اضافه شد");
      }

      setIsModalOpen(false);
      await fetchPlans();
    } catch {
      toast.error(
        editingPlan ? "ویرایش برنامه ناموفق بود" : "افزودن برنامه ناموفق بود",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (uuid: string) => {
    showConfirm(
      "آیا مطمئن هستید که می‌خواهید این برنامه را حذف کنید؟",
      async () => {
        try {
          await deleteExamPlan({ uuid });
          toast.success("برنامه حذف شد");
          await fetchPlans();
        } catch {
          toast.error("حذف برنامه ناموفق بود");
        }
      },
    );
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 tracking-tight">
            برنامه راهبردی
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            مدیریت برنامه‌های راهبردی آزمون
            {plans.length > 0 && (
              <span className="mr-2 text-slate-400">
                · {plans.length} برنامه
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 self-start">
          <select
            value={filterYear}
            onChange={(e) => setFilterYear(e.target.value)}
            disabled={yearsLoading}
            className="px-4 py-2.5 border border-slate-200 rounded-xl bg-white text-sm cursor-pointer focus:ring-2 focus:ring-primary/40 focus:border-transparent"
          >
            <option value="">همه سال‌های تحصیلی</option>
            {academicYears.map((year) => (
              <option key={year.uuid} value={year.name}>
                {year.name}
              </option>
            ))}
          </select>
          <button
            onClick={handleAdd}
            className="px-5 py-2.5 bg-primary text-white rounded-xl hover:bg-primary/90 transition-all font-semibold cursor-pointer shadow-sm hover:shadow-md"
          >
            + افزودن برنامه
          </button>
        </div>
      </div>

      {loadingPlans ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-100 shadow-sm">
          <div className="inline-block w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin mb-3" />
          <p className="text-slate-500">در حال دریافت برنامه های راهبردی...</p>
        </div>
      ) : plans.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-100 shadow-sm">
          <p className="text-slate-500 mb-4">هیچ برنامه راهبردی وجود ندارد.</p>
          <button
            onClick={handleAdd}
            className="px-6 py-3 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors font-semibold cursor-pointer"
          >
            ایجاد برنامه راهبردی
          </button>
        </div>
      ) : (
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-5 py-4 bg-gradient-to-l from-slate-50 to-white border-b border-slate-100">
            <div className="flex items-center gap-3">
              <span className="w-1.5 h-8 rounded-full bg-primary shrink-0" />
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  لیست برنامه‌ها
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {plans.length} برنامه راهبردی
                  {filterYear ? ` · ${filterYear}` : ""}
                </p>
              </div>
            </div>
            <span className="text-xs font-medium px-2.5 py-1 rounded-lg bg-primary/10 text-primary">
              {plans.length}
            </span>
          </div>

          <div className="p-4 sm:p-5">
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-sm text-right">
                <thead>
                  <tr className="bg-slate-50/80 text-slate-500 text-xs uppercase tracking-wide">
                    <th className="px-4 py-3 font-semibold w-14">#</th>
                    <th className="px-4 py-3 font-semibold">نام برنامه</th>
                    <th className="px-4 py-3 font-semibold">سال تحصیلی</th>
                    <th className="px-4 py-3 font-semibold">توضیحات</th>
                    <th className="px-4 py-3 font-semibold w-40">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {plans.map((plan, index) => (
                    <tr
                      key={plan.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="px-4 py-3.5 text-slate-400 font-mono text-xs">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-semibold text-slate-800">
                          {plan.name}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        {plan.academicYear ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium">
                            {plan.academicYear}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-slate-500 max-w-md">
                        {plan.description ? (
                          <span className="line-clamp-2">
                            {plan.description}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleEdit(plan)}
                            className="px-3 py-1.5 bg-secondary/10 text-secondary rounded-lg hover:bg-secondary/20 transition-colors text-xs font-semibold cursor-pointer"
                          >
                            ویرایش
                          </button>
                          <button
                            onClick={() => handleDelete(plan.uuid)}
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
              {editingPlan ? "ویرایش برنامه" : "افزودن برنامه"}
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  نام برنامه
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, name: e.target.value }))
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm"
                  placeholder="نام برنامه را وارد کنید"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  سال تحصیلی <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.academicYear}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      academicYear: e.target.value,
                    }))
                  }
                  disabled={yearsLoading}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm cursor-pointer"
                >
                  <option value="">
                    {yearsLoading ? "در حال بارگذاری..." : "انتخاب کنید"}
                  </option>
                  {academicYears.map((year) => (
                    <option key={year.uuid} value={year.name}>
                      {year.name}
                    </option>
                  ))}
                </select>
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
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm resize-none"
                  placeholder="توضیحات برنامه را وارد کنید"
                />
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
