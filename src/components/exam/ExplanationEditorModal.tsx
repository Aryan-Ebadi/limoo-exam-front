"use client";

import { useEffect, useState } from "react";
import CloseIcon from "@/components/icons/close/CloseIcon";
import RichTextEditor from "@/components/ui/RichTextEditor";

type ExplanationEditorModalProps = {
  isOpen: boolean;
  onClose: () => void;
  value: string;
  onSave: (html: string) => void;
};

export default function ExplanationEditorModal({
  isOpen,
  onClose,
  value,
  onSave,
}: ExplanationEditorModalProps) {
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    if (isOpen) {
      setDraft(value);
    }
  }, [isOpen, value]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSave(draft);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex flex-col p-2 sm:p-3 bg-slate-900/45 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="explanation-editor-title"
        className="bg-white rounded-2xl shadow-2xl w-full max-w-[98vw] mx-auto flex-1 min-h-0 flex flex-col overflow-hidden border border-gray-100"
      >
        <div className="px-4 sm:px-5 py-3 border-b border-gray-100 flex items-center justify-between gap-3 shrink-0 bg-gradient-to-l from-primary/5 to-transparent">
          <div>
            <h2
              id="explanation-editor-title"
              className="text-base sm:text-lg font-bold text-gray-800"
            >
              ویرایش پاسخ تحلیلی
            </h2>
            <p className="text-xs text-gray-500 mt-0.5 hidden sm:block">
              فضای کامل برای نوشتن پاسخ با فرمت‌بندی، رنگ، لیست و فرمول ریاضی
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-gray-500 hover:bg-gray-100 cursor-pointer shrink-0"
            aria-label="بستن"
          >
            <CloseIcon width={20} height={20} />
          </button>
        </div>

        <div className="flex-1 min-h-0 flex flex-col px-3 sm:px-4 py-3">
          <RichTextEditor
            value={draft}
            onChange={setDraft}
            placeholder="پاسخ تحلیلی را بنویسید..."
            fillHeight
          />
        </div>

        <div className="px-4 sm:px-5 py-3 border-t border-gray-100 flex justify-end gap-2 shrink-0 bg-white">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-gray-100 text-gray-700 rounded-xl cursor-pointer hover:bg-gray-200"
          >
            انصراف
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-6 py-2.5 bg-primary text-white rounded-xl hover:bg-primary/90 cursor-pointer font-medium"
          >
            تأیید و بازگشت
          </button>
        </div>
      </div>
    </div>
  );
}
