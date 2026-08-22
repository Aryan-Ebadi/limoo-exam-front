"use client";

import { useParams } from "next/navigation";

const PANEL_EXAMS_URL =
  process.env.NEXT_PUBLIC_PANEL_URL || "http://localhost:5050/panel/exams";

export default function ExamCompletePage() {
  const params = useParams<{ examUUID: string }>();
  void params.examUUID;

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-slate-50 to-white px-4">
      <div className="w-full max-w-md rounded-3xl border border-emerald-100 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-3xl text-emerald-600">
          ✓
        </div>
        <h1 className="mt-5 text-xl font-bold text-slate-900">
          آزمون به پایان رسید
        </h1>
        <p className="mt-3 text-sm leading-7 text-slate-600">
          شما با موفقیت آزمون را به اتمام رساندید و پاسخ‌های شما با موفقیت ثبت
          شدند.
        </p>
        <a
          href={PANEL_EXAMS_URL}
          className="mt-8 inline-flex rounded-2xl bg-primary px-6 py-3 text-sm font-bold text-white transition hover:bg-primary/90"
        >
          بازگشت به پنل کاربری
        </a>
      </div>
    </div>
  );
}
