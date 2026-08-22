"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";

const PANEL_EXAMS_URL =
  process.env.NEXT_PUBLIC_PANEL_URL || "http://localhost:5050/panel/exams";

/**
 * کارنامه در پنل دانش‌آموزی است؛ این مسیر فقط ریدایرکت می‌کند.
 */
export default function ExamReportCardRedirectPage() {
  const params = useParams<{ examUUID: string }>();
  const examUUID = params.examUUID;

  useEffect(() => {
    const base = PANEL_EXAMS_URL.replace(/\/$/, "");
    const target = examUUID
      ? `${base}/${examUUID}/result/report-card`
      : PANEL_EXAMS_URL;
    window.location.replace(target);
  }, [examUUID]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <p className="text-sm text-slate-600">در حال انتقال به کارنامه در پنل…</p>
    </div>
  );
}
