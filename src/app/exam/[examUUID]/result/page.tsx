"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";

const PANEL_EXAMS_URL =
  process.env.NEXT_PUBLIC_PANEL_URL || "http://localhost:5050/panel/exams";

/**
 * نتایج آزمون در پنل دانش‌آموزی نمایش داده می‌شود.
 * این مسیر فقط برای سازگاری لینک‌های قدیمی به پنل ریدایرکت می‌کند.
 */
export default function ExamResultRedirectPage() {
  const params = useParams<{ examUUID: string }>();
  const examUUID = params.examUUID;

  useEffect(() => {
    const target = examUUID
      ? `${PANEL_EXAMS_URL.replace(/\/$/, "")}/${examUUID}/result`
      : PANEL_EXAMS_URL;
    window.location.replace(target);
  }, [examUUID]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <p className="text-sm text-slate-600">در حال انتقال به پنل دانش‌آموز…</p>
    </div>
  );
}
