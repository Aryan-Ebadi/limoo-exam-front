"use client";

import { use, useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import {
  extendAttemptDeadline,
  getExamByUuid,
  getExamParticipants,
  ParticipantDto,
} from "@/lib/api/exams";
import { panelRoutes } from "@/lib/routes";

type Filter = "all" | "online" | "finished";

const FILTER_LABELS: Record<Filter, string> = {
  all: "همه شرکت‌کنندگان",
  online: "دانش‌آموزان آنلاین",
  finished: "دانش‌آموزان تمام‌کرده",
};

const STATUS_LABELS: Record<string, string> = {
  entered: "وارد شده",
  "in-progress": "در حال آزمون",
  finished: "تمام کرده",
  expired: "منقضی",
};

const STATUS_COLORS: Record<string, string> = {
  entered: "bg-yellow-50 text-yellow-700 ring-yellow-200",
  "in-progress": "bg-green-50 text-green-700 ring-green-200",
  finished: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  expired: "bg-red-50 text-red-600 ring-red-200",
};

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("fa-IR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatRemainingSeconds(seconds: number | null | undefined): string {
  if (seconds == null || seconds <= 0) return "منقضی";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m >= 60) {
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return `${h.toLocaleString("fa-IR")} ساعت ${rem.toLocaleString("fa-IR")} دقیقه`;
  }
  return `${m.toLocaleString("fa-IR")} دقیقه ${s.toLocaleString("fa-IR")} ثانیه`;
}

interface ExtendModalProps {
  participant: ParticipantDto;
  examUUID: string;
  onClose: () => void;
  onSuccess: (attemptUUID: string, deltaMinutes: number) => void;
}

function ExtendDeadlineModal({ participant, examUUID, onClose, onSuccess }: ExtendModalProps) {
  const [delta, setDelta] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const deltaMinutes = Number(delta);
    if (isNaN(deltaMinutes) || deltaMinutes === 0) {
      toast.error("یک عدد معتبر (مثبت یا منفی) وارد کنید");
      return;
    }
    try {
      setSaving(true);
      await extendAttemptDeadline(examUUID, participant.attemptUUID, deltaMinutes);
      toast.success(
        deltaMinutes > 0
          ? `${deltaMinutes.toLocaleString("fa-IR")} دقیقه اضافه شد`
          : `${Math.abs(deltaMinutes).toLocaleString("fa-IR")} دقیقه کم شد`,
      );
      onSuccess(participant.attemptUUID, deltaMinutes);
      onClose();
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "تغییر مهلت ناموفق بود";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-6 shadow-xl">
        <h3 className="mb-1 text-lg font-bold text-gray-800">تغییر مهلت</h3>
        <p className="mb-4 text-sm text-gray-500">
          {participant.studentName}
          {participant.studentCode && (
            <span className="mr-1 text-gray-400">({participant.studentCode})</span>
          )}
        </p>

        <div className="mb-4 rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
          <p>
            <span className="font-medium">مهلت فعلی: </span>
            {formatDateTime(participant.deadlineAt)}
          </p>
          {participant.remainingSeconds != null && (
            <p className="mt-1">
              <span className="font-medium">باقی‌مانده: </span>
              {formatRemainingSeconds(participant.remainingSeconds)}
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              تعداد دقیقه (مثبت برای اضافه، منفی برای کم کردن)
            </label>
            <input
              type="number"
              value={delta}
              onChange={(e) => setDelta(e.target.value)}
              placeholder="مثلاً ۱۰ یا ۱۰-"
              className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-center text-lg font-bold focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              autoFocus
            />
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={saving || !delta}
              className="flex-1 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary/90 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? "در حال ذخیره..." : "اعمال تغییر"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function TechStudentsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const resolvedParams = use(params);
  const examId = resolvedParams.id;

  const filterParam = (searchParams.get("filter") ?? "all") as Filter;
  const filter: Filter = ["all", "online", "finished"].includes(filterParam)
    ? filterParam
    : "all";

  const [examName, setExamName] = useState("");
  const [examUUID, setExamUUID] = useState("");
  const [participants, setParticipants] = useState<ParticipantDto[]>([]);
  const [loadingExam, setLoadingExam] = useState(true);
  const [loadingParticipants, setLoadingParticipants] = useState(true);
  const [selectedParticipant, setSelectedParticipant] = useState<ParticipantDto | null>(null);

  useEffect(() => {
    const fetchExam = async () => {
      try {
        const exam = await getExamByUuid(examId);
        if (!exam) {
          toast.error("آزمون یافت نشد");
          router.push(panelRoutes.exams);
          return;
        }
        setExamName(exam.name);
        setExamUUID(exam.uuid);
      } catch {
        toast.error("دریافت اطلاعات آزمون ناموفق بود");
        router.push(panelRoutes.exams);
      } finally {
        setLoadingExam(false);
      }
    };
    fetchExam();
  }, [examId, router]);

  const fetchParticipants = useCallback(async (uuid: string) => {
    try {
      setLoadingParticipants(true);
      const data = await getExamParticipants(uuid);
      setParticipants(data);
    } catch {
      toast.error("دریافت لیست دانش‌آموزان ناموفق بود");
    } finally {
      setLoadingParticipants(false);
    }
  }, []);

  useEffect(() => {
    if (!examUUID) return;
    fetchParticipants(examUUID);
  }, [examUUID, fetchParticipants]);

  const filtered = participants.filter((p) => {
    if (filter === "online") return p.status === "in-progress";
    if (filter === "finished") return p.status === "finished";
    return true;
  });

  const handleDeadlineSuccess = (attemptUUID: string, deltaMinutes: number) => {
    setParticipants((prev) =>
      prev.map((p) => {
        if (p.attemptUUID !== attemptUUID) return p;
        const currentDeadline = p.deadlineAt ? new Date(p.deadlineAt) : new Date();
        const newDeadline = new Date(
          currentDeadline.getTime() + deltaMinutes * 60 * 1000,
        );
        const newRemaining = (p.remainingSeconds ?? 0) + deltaMinutes * 60;
        return {
          ...p,
          deadlineAt: newDeadline.toISOString(),
          remainingSeconds: Math.max(0, newRemaining),
        };
      }),
    );
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8">
        <Link
          href={panelRoutes.examTech(examId)}
          className="mb-1 inline-flex items-center gap-1 text-sm text-gray-400 hover:text-gray-600 transition-colors"
        >
          ← بازگشت به داشبورد فنی
        </Link>
        <h1 className="text-3xl font-bold text-gray-800">
          {FILTER_LABELS[filter]}
        </h1>
        {!loadingExam && (
          <p className="mt-1 text-sm text-gray-500">{examName}</p>
        )}
      </div>

      <div className="mb-5 flex gap-2 flex-wrap">
        {(["all", "online", "finished"] as Filter[]).map((f) => (
          <Link
            key={f}
            href={panelRoutes.examTechStudents(examId, f)}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
              filter === f
                ? "bg-primary text-white shadow-sm"
                : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
            }`}
          >
            {FILTER_LABELS[f]}
          </Link>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        {loadingParticipants ? (
          <div className="space-y-3 p-6">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-gray-50" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-gray-400">
            دانش‌آموزی با این فیلتر یافت نشد
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50 text-right">
                  <th className="px-5 py-3.5 font-semibold text-gray-600">نام دانش‌آموز</th>
                  <th className="px-5 py-3.5 font-semibold text-gray-600">وضعیت</th>
                  <th className="px-5 py-3.5 font-semibold text-gray-600">زمان ورود</th>
                  <th className="px-5 py-3.5 font-semibold text-gray-600">مهلت پایان</th>
                  <th className="px-5 py-3.5 font-semibold text-gray-600">زمان باقی‌مانده</th>
                  <th className="px-5 py-3.5 font-semibold text-gray-600">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((p) => (
                  <tr
                    key={p.attemptUUID}
                    className="hover:bg-gray-50/50 transition-colors"
                  >
                    <td className="px-5 py-4 font-medium text-gray-800">
                      {p.studentName || "—"}
                      {p.studentCode && (
                        <span className="mr-1.5 text-xs text-gray-400">
                          {p.studentCode}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                          STATUS_COLORS[p.status] ?? "bg-gray-50 text-gray-600 ring-gray-200"
                        }`}
                      >
                        {STATUS_LABELS[p.status] ?? p.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      {formatDateTime(p.startedAt ?? p.enteredAt)}
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      {formatDateTime(p.deadlineAt)}
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      {p.status === "finished" || p.status === "expired"
                        ? "—"
                        : formatRemainingSeconds(p.remainingSeconds)}
                    </td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => setSelectedParticipant(p)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-100 transition-colors cursor-pointer"
                      >
                        تغییر مهلت
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedParticipant && examUUID && (
        <ExtendDeadlineModal
          participant={selectedParticipant}
          examUUID={examUUID}
          onClose={() => setSelectedParticipant(null)}
          onSuccess={handleDeadlineSuccess}
        />
      )}
    </div>
  );
}
