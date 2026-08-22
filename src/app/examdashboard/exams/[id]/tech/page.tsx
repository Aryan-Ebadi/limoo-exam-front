"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  computeTarazPreview,
  getExamByUuid,
  getExamParticipants,
  ParticipantDto,
} from "@/lib/api/exams";
import { useConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useAppDispatch } from "@/hooks/useRedux";
import { updateExam } from "@/store/slices/examsSlice";
import { Exam } from "@/store/slices/examsSlice";

interface StatCardProps {
  label: string;
  count: number;
  loading: boolean;
  href: string;
  colorClass: string;
  iconPath: string;
}

function StatCard({ label, count, loading, href, colorClass, iconPath }: StatCardProps) {
  return (
    <Link href={href} className="block group">
      <div className={`rounded-2xl border bg-white p-6 shadow-sm transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 cursor-pointer ${colorClass}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500">{label}</p>
            <p className="mt-2 text-4xl font-bold text-gray-800">
              {loading ? (
                <span className="inline-block h-10 w-16 animate-pulse rounded-lg bg-gray-100" />
              ) : (
                count.toLocaleString("fa-IR")
              )}
            </p>
          </div>
          <div className={`rounded-xl p-3 ${colorClass.replace("border-", "bg-").replace("/30", "/10")}`}>
            <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d={iconPath} />
            </svg>
          </div>
        </div>
        <p className="mt-4 text-xs text-gray-400 group-hover:text-gray-600 transition-colors">
          مشاهده جزئیات ←
        </p>
      </div>
    </Link>
  );
}

export default function TechDashboardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const resolvedParams = use(params);
  const examId = resolvedParams.id;
  const dispatch = useAppDispatch();

  const [examName, setExamName] = useState<string>("");
  const [examUUID, setExamUUID] = useState<string>("");
  const [participants, setParticipants] = useState<ParticipantDto[]>([]);
  const [loadingExam, setLoadingExam] = useState(true);
  const [loadingParticipants, setLoadingParticipants] = useState(true);
  const [computingTaraz, setComputingTaraz] = useState(false);

  const { showConfirm, ConfirmDialogComponent } = useConfirmDialog();

  useEffect(() => {
    const fetchExam = async () => {
      try {
        const exam = await getExamByUuid(examId);
        if (!exam) {
          toast.error("آزمون یافت نشد");
          router.push("/examdashboard/exams");
          return;
        }
        setExamName(exam.name);
        setExamUUID(exam.uuid);
      } catch {
        toast.error("دریافت اطلاعات آزمون ناموفق بود");
        router.push("/examdashboard/exams");
      } finally {
        setLoadingExam(false);
      }
    };
    fetchExam();
  }, [examId, router]);

  useEffect(() => {
    if (!examUUID) return;
    const fetchParticipants = async () => {
      try {
        setLoadingParticipants(true);
        const data = await getExamParticipants(examUUID);
        setParticipants(data);
      } catch {
        toast.error("دریافت اطلاعات شرکت‌کنندگان ناموفق بود");
      } finally {
        setLoadingParticipants(false);
      }
    };
    fetchParticipants();
  }, [examUUID]);

  const allCount = participants.length;
  const onlineCount = participants.filter((p) => p.status === "in-progress").length;
  const finishedCount = participants.filter((p) => p.status === "finished").length;

  const handleComputeTaraz = () => {
    const key = examUUID || examId;
    showConfirm(
      `محاسبه فوری تراز برای «${examName}» انجام شود؟ این عملیات تراز را دوباره محاسبه و آپدیت می‌کند.`,
      async () => {
        try {
          setComputingTaraz(true);
          const result = await computeTarazPreview({ examUUID: key });
          if (!result.ok) {
            toast.error(result.message || "محاسبه تراز ناموفق بود");
            return;
          }
          dispatch(
            updateExam({
              id: examId,
              exam: {
                tarazStatus: (result.tarazStatus as Exam["tarazStatus"]) || "preview",
                tarazParticipantCount: result.participantCount ?? 0,
              },
            }),
          );
          toast.success(
            `${result.message} — ${Number(result.participantCount || 0).toLocaleString("fa-IR")} نفر`,
          );
        } catch (error: unknown) {
          const message =
            (error as { response?: { data?: { message?: string } } })?.response
              ?.data?.message || "محاسبه تراز ناموفق بود";
          toast.error(message);
        } finally {
          setComputingTaraz(false);
        }
      },
    );
  };

  const baseStudentsHref = `/examdashboard/exams/${examId}/tech/students`;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8 flex items-center justify-between flex-wrap gap-4">
        <div>
          <Link
            href="/examdashboard/exams"
            className="mb-1 inline-flex items-center gap-1 text-sm text-gray-400 hover:text-gray-600 transition-colors"
          >
            ← بازگشت به آزمون‌ها
          </Link>
          <h1 className="text-3xl font-bold text-gray-800">داشبورد فنی</h1>
          {loadingExam ? (
            <div className="mt-1 h-5 w-48 animate-pulse rounded bg-gray-100" />
          ) : (
            <p className="mt-1 text-sm text-gray-500">{examName}</p>
          )}
        </div>

        <button
          type="button"
          onClick={handleComputeTaraz}
          disabled={computingTaraz || loadingExam}
          className="inline-flex items-center gap-2 px-5 py-3 bg-indigo-50 text-indigo-700 rounded-xl hover:bg-indigo-100 transition-colors font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
        >
          {computingTaraz ? "در حال محاسبه..." : "محاسبه فوری تراز"}
        </button>
      </div>

      <div className="mb-6">
        <h2 className="text-lg font-semibold text-gray-700 mb-1">وضعیت دانش‌آموزان</h2>
        <div className="h-1 w-16 bg-primary rounded-full" />
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <StatCard
          label="دانش‌آموزان شرکت‌کننده"
          count={allCount}
          loading={loadingParticipants}
          href={`${baseStudentsHref}?filter=all`}
          colorClass="border-blue-200/30 hover:border-blue-300/60"
          iconPath="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
        />
        <StatCard
          label="دانش‌آموزان آنلاین"
          count={onlineCount}
          loading={loadingParticipants}
          href={`${baseStudentsHref}?filter=online`}
          colorClass="border-green-200/30 hover:border-green-300/60"
          iconPath="M5.636 18.364a9 9 0 010-12.728m12.728 0a9 9 0 010 12.728M9 10a3 3 0 116 0 3 3 0 01-6 0zm-4.243 7.243a8 8 0 0110.486 0"
        />
        <StatCard
          label="دانش‌آموزان تمام‌کرده"
          count={finishedCount}
          loading={loadingParticipants}
          href={`${baseStudentsHref}?filter=finished`}
          colorClass="border-emerald-200/30 hover:border-emerald-300/60"
          iconPath="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </div>

      {ConfirmDialogComponent}
    </div>
  );
}
