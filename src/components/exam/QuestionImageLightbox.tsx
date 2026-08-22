"use client";

import { useEffect, useState } from "react";

interface QuestionImageLightboxProps {
  src: string;
  alt: string;
  open: boolean;
  onClose: () => void;
}

export default function QuestionImageLightbox({
  src,
  alt,
  open,
  onClose,
}: QuestionImageLightboxProps) {
  const [visible, setVisible] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      const id = window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => setVisible(true));
      });
      return () => window.cancelAnimationFrame(id);
    }

    setVisible(false);
    const timer = window.setTimeout(() => setMounted(false), 280);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!mounted) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mounted, onClose]);

  if (!mounted) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label="بزرگ‌نمایی تصویر سوال"
    >
      <button
        type="button"
        aria-label="بستن"
        onClick={onClose}
        className={`absolute inset-0 cursor-pointer bg-slate-900/45 backdrop-blur-[2px] transition-opacity duration-[280ms] ease-out ${
          visible ? "opacity-100" : "opacity-0"
        }`}
      />

      <div
        className={`relative z-10 flex max-h-[min(88vh,860px)] max-w-[min(92vw,860px)] flex-col items-center transition-all duration-[280ms] ease-out ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-2 scale-[0.96] opacity-0"
        }`}
      >
        <button
          type="button"
          onClick={onClose}
          className="mb-3 cursor-pointer rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-white hover:text-slate-900"
        >
          بستن
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          className="max-h-[min(80vh,780px)] max-w-full rounded-xl bg-white object-contain shadow-2xl shadow-slate-900/20"
          draggable={false}
        />
      </div>
    </div>
  );
}
