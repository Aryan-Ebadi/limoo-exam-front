"use client";

import { useState } from "react";

export interface ConfirmDialogOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel?: () => void;
}

export function useConfirmDialog() {
  const [dialog, setDialog] = useState<ConfirmDialogOptions | null>(null);

  const showConfirm = (
    messageOrOptions: string | Omit<ConfirmDialogOptions, "onConfirm"> & { onConfirm: () => void },
    onConfirm?: () => void,
    onCancel?: () => void
  ) => {
    if (typeof messageOrOptions === "string") {
      setDialog({
        title: "تایید",
        message: messageOrOptions,
        confirmLabel: "تایید",
        cancelLabel: "انصراف",
        onConfirm: onConfirm!,
        onCancel,
      });
      return;
    }
    setDialog({
      title: messageOrOptions.title ?? "تایید",
      confirmLabel: messageOrOptions.confirmLabel ?? "تایید حذف",
      cancelLabel: messageOrOptions.cancelLabel ?? "انصراف",
      ...messageOrOptions,
    });
  };

  const handleConfirm = () => {
    if (dialog) {
      dialog.onConfirm();
      setDialog(null);
    }
  };

  const handleCancel = () => {
    if (dialog) {
      dialog.onCancel?.();
      setDialog(null);
    }
  };

  const ConfirmDialogComponent = dialog ? (
    <div className="fixed inset-0 z-[100] flex items-center justify-center backdrop-blur-sm bg-black/20 p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full border border-gray-100 animate-[fadeIn_0.15s_ease-out]">
        <div className="flex items-start gap-3 mb-4">
          <div className="shrink-0 w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M12 9v4M12 17h.01M10.3 4.3L2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0z"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-bold text-gray-800">{dialog.title}</h3>
            <p className="text-gray-600 mt-2 text-sm leading-relaxed whitespace-pre-line">
              {dialog.message}
            </p>
          </div>
        </div>
        <div className="flex gap-3 justify-end">
          <button
            type="button"
            onClick={handleCancel}
            className="px-5 py-2.5 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors font-medium cursor-pointer"
          >
            {dialog.cancelLabel}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="px-5 py-2.5 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-colors font-medium cursor-pointer shadow-sm"
          >
            {dialog.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return { showConfirm, ConfirmDialogComponent };
}
