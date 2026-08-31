"use client";

import { useState } from "react";
import EditIcon from "@/components/icons/edit/EditIcon";
import { isRichTextEmpty, RichTextPreview } from "@/components/ui/RichTextEditor";
import ExplanationEditorModal from "@/components/exam/ExplanationEditorModal";

type ExplanationSectionProps = {
  value: string;
  onChange: (html: string) => void;
};

export default function ExplanationSection({
  value,
  onChange,
}: ExplanationSectionProps) {
  const [editorOpen, setEditorOpen] = useState(false);
  const hasContent = !isRichTextEmpty(value);

  return (
    <>
      <section className="rounded-2xl border border-gray-100 bg-white p-4 space-y-3 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-gray-800">پاسخ تحلیلی</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              اختیاری — می‌توانید رنگ، اندازه، لیست و فرمول ریاضی اضافه کنید
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEditorOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-primary/30 bg-primary/5 text-primary text-sm font-medium hover:bg-primary/10 cursor-pointer transition-colors shrink-0"
          >
            <EditIcon width={16} height={16} />
            {hasContent ? "ویرایش پاسخ تحلیلی" : "وارد کردن پاسخ تحلیلی"}
          </button>
        </div>

        <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/80 px-4 py-3 max-h-48 overflow-y-auto">
          <p className="text-[11px] font-medium text-gray-400 mb-2">پیش‌نمایش</p>
          <RichTextPreview value={value} />
        </div>
      </section>

      <ExplanationEditorModal
        isOpen={editorOpen}
        onClose={() => setEditorOpen(false)}
        value={value}
        onSave={onChange}
      />
    </>
  );
}
