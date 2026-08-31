"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  enterStudentExam,
  startStudentExam,
  type StudentExamAttempt,
  type StudentExamInfo,
} from "@/lib/api/studentExam";
import {
  clearExamBootstrap,
  saveExamBootstrap,
} from "@/lib/exam/examSessionBootstrap";
import {
  buildExamCompleteProfileUrl,
  buildExamLoginUrl,
  getPanelExamsUrl,
} from "@/lib/exam/authRedirects";
import { studentExamRoutes } from "@/lib/routes";

type PagePhase =
  | "entering"
  | "retrying"
  | "rules"
  | "starting"
  | "error"
  | "expired"
  | "redirecting";

const PANEL_EXAMS_URL = getPanelExamsUrl();

function formatDuration(minutes: number) {
  if (!minutes) return "—";
  if (minutes < 60) return `${minutes.toLocaleString("fa-IR")} دقیقه`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!rest) return `${hours.toLocaleString("fa-IR")} ساعت`;
  return `${hours.toLocaleString("fa-IR")} ساعت و ${rest.toLocaleString("fa-IR")} دقیقه`;
}

function formatDurationAdjective(minutes: number) {
  if (!minutes) return "تعیین‌شده";
  if (minutes < 60) return `${minutes.toLocaleString("fa-IR")} دقیقه‌ای`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!rest) return `${hours.toLocaleString("fa-IR")} ساعته`;
  return `${hours.toLocaleString("fa-IR")} ساعت و ${rest.toLocaleString("fa-IR")} دقیقه‌ای`;
}

function formatRemaining(seconds: number | null | undefined) {
  if (seconds == null) return null;
  const total = Math.max(0, seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default function ExamIntroPage() {
  const params = useParams<{ examUUID: string }>();
  const examUUID = params.examUUID;
  const router = useRouter();

  const [phase, setPhase] = useState<PagePhase>("entering");
  const [exam, setExam] = useState<StudentExamInfo | null>(null);
  const [attempt, setAttempt] = useState<StudentExamAttempt | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [loginRequired, setLoginRequired] = useState(false);
  const [profileIncomplete, setProfileIncomplete] = useState(false);
  const enterInFlight = useRef(false);
  const startInFlight = useRef(false);
  const cancelled = useRef(false);

  const canContinue = useMemo(() => {
    return Boolean(
      attempt?.startedAt &&
        attempt?.remainingSeconds != null &&
        attempt.remainingSeconds > 0,
    );
  }, [attempt]);

  const runEnter = useCallback(
    async (isRetry = false) => {
      if (!examUUID || enterInFlight.current) return;
      enterInFlight.current = true;
      setPhase(isRetry ? "retrying" : "entering");
      setErrorMessage("");
      setLoginRequired(false);
      setProfileIncomplete(false);

      let attemptIndex = 0;
      const maxAttempts = 4;

      while (attemptIndex < maxAttempts && !cancelled.current) {
        try {
          const response = await enterStudentExam(examUUID);
          if (cancelled.current) return;

          if (response.status === 200 && response.data?.exam) {
            const publicId =
              response.data.exam.shortId || response.data.exam.uuid;
            if (publicId && publicId !== examUUID) {
              router.replace(studentExamRoutes.entry(publicId));
              enterInFlight.current = false;
              return;
            }
            setExam(response.data.exam);
            setAttempt(response.data.attempt);
            setPhase("rules");
            enterInFlight.current = false;
            return;
          }

          if (response.status === 401) {
            setLoginRequired(true);
            setErrorMessage(
              response.data?.message ||
                "برای ورود به آزمون ابتدا وارد حساب کاربری خود شوید",
            );
            setPhase("redirecting");
            enterInFlight.current = false;
            window.location.href = buildExamLoginUrl(window.location.href);
            return;
          }

          if (
            response.status === 403 &&
            response.data?.reason === "profile_incomplete"
          ) {
            setProfileIncomplete(true);
            setErrorMessage(
              response.data?.message ||
                "برای ورود به آزمون ابتدا اطلاعات کاربری خود را تکمیل کنید",
            );
            setPhase("redirecting");
            enterInFlight.current = false;
            window.location.href = buildExamCompleteProfileUrl(
              window.location.href,
            );
            return;
          }

          if (response.status === 403 || response.status === 409) {
            setErrorMessage(
              response.data?.message || "امکان ورود به این آزمون وجود ندارد",
            );
            setPhase("error");
            enterInFlight.current = false;
            return;
          }

          if (response.status === 410) {
            setExam(response.data?.exam || null);
            setAttempt(response.data?.attempt || null);
            setErrorMessage(
              response.data?.message ||
                (response.data?.exam?.duration
                  ? `شما در این آزمون شرکت کرده‌اید و مدت زمان ${formatDurationAdjective(response.data.exam.duration)} شما به پایان رسیده است.`
                  : "شما در این آزمون شرکت کرده‌اید و مدت زمان آزمون شما به پایان رسیده است."),
            );
            setPhase("expired");
            enterInFlight.current = false;
            return;
          }

          if (response.status === 404) {
            setErrorMessage(response.data?.message || "آزمون یافت نشد");
            setPhase("error");
            enterInFlight.current = false;
            return;
          }

          attemptIndex += 1;
          setRetryCount(attemptIndex);
          setPhase("retrying");
          if (attemptIndex < maxAttempts) {
            await sleep(Math.min(8000, 1000 * 2 ** (attemptIndex - 1)));
          }
        } catch {
          if (cancelled.current) return;
          attemptIndex += 1;
          setRetryCount(attemptIndex);
          setPhase("retrying");
          if (attemptIndex < maxAttempts) {
            await sleep(Math.min(8000, 1000 * 2 ** (attemptIndex - 1)));
          }
        }
      }

      if (!cancelled.current) {
        setErrorMessage(
          "به‌خاطر شلوغی سرور ورود ممکن نشد. لطفاً دوباره تلاش کنید.",
        );
        setPhase("error");
      }
      enterInFlight.current = false;
    },
    [examUUID, router],
  );

  useEffect(() => {
    cancelled.current = false;
    if (examUUID) clearExamBootstrap(examUUID);
    runEnter(false);
    return () => {
      cancelled.current = true;
    };
  }, [runEnter, examUUID]);

  const handleStart = async () => {
    if (!examUUID || startInFlight.current) return;
    startInFlight.current = true;
    setPhase("starting");
    setErrorMessage("");

    // هر bootstrap باقی‌مانده از یک نشست قبلی باید قبل از شروع دور ریخته شود
    clearExamBootstrap(examUUID);

    try {
      const response = await startStudentExam(examUUID);

      if (response.status === 200 && response.data?.attempt) {
        setAttempt(response.data.attempt);
        // اگر start سوالات را هم برگرداند، take از همین bootstrap می‌خواند
        if (response.data.exam && Array.isArray(response.data.questions)) {
          saveExamBootstrap(examUUID, response.data);
        }
        router.replace(studentExamRoutes.take(examUUID));
        return;
      }

      if (response.status === 410) {
        setExam(response.data?.exam || exam);
        setAttempt(response.data?.attempt || attempt);
        setErrorMessage(
          response.data?.message ||
            (response.data?.exam?.duration || exam?.duration
              ? `شما در این آزمون شرکت کرده‌اید و مدت زمان ${formatDurationAdjective(response.data?.exam?.duration || exam?.duration || 0)} شما به پایان رسیده است.`
              : "شما در این آزمون شرکت کرده‌اید و مدت زمان آزمون شما به پایان رسیده است."),
        );
        setPhase("expired");
        return;
      }

      if (response.status === 401) {
        setLoginRequired(true);
        setErrorMessage(
          response.data?.message ||
            "نشست شما منقضی شده است. لطفاً دوباره وارد شوید",
        );
        setPhase("redirecting");
        window.location.href = buildExamLoginUrl(window.location.href);
        return;
      }

      if (
        response.status === 403 &&
        response.data?.reason === "profile_incomplete"
      ) {
        setProfileIncomplete(true);
        setErrorMessage(
          response.data?.message ||
            "برای ورود به آزمون ابتدا اطلاعات کاربری خود را تکمیل کنید",
        );
        setPhase("redirecting");
        window.location.href = buildExamCompleteProfileUrl(
          window.location.href,
        );
        return;
      }

      setErrorMessage(
        response.data?.message || "شروع آزمون ناموفق بود. دوباره تلاش کنید.",
      );
      setPhase("rules");
    } catch {
      setErrorMessage(
        "ارتباط با سرور برقرار نشد. می‌توانید دوباره شروع را بزنید.",
      );
      setPhase("rules");
    } finally {
      startInFlight.current = false;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white text-slate-800">
      <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-4 py-8 sm:px-6">
        <header className="mb-8 text-center">
          <p className="text-sm font-medium text-primary">آکادمی لیمو</p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
            ورود به آزمون
          </h1>
        </header>

        {(phase === "entering" ||
          phase === "retrying" ||
          phase === "redirecting") && (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
            <div className="text-center">
              <p className="text-base font-semibold text-slate-800">
                {phase === "redirecting"
                  ? loginRequired
                    ? "در حال انتقال به صفحه ورود…"
                    : profileIncomplete
                      ? "در حال انتقال به تکمیل اطلاعات…"
                      : "در حال انتقال…"
                  : phase === "retrying"
                    ? "شلوغی سرور، در حال تلاش مجدد…"
                    : "در حال بررسی هویت و آماده‌سازی آزمون…"}
              </p>
              <p className="mt-2 text-sm text-slate-500">
                {phase === "redirecting"
                  ? "پس از انجام، دوباره به همین آزمون بازمی‌گردید."
                  : "لطفاً این صفحه را نبندید و دوباره کلیک نکنید."}
              </p>
              {phase === "retrying" && retryCount > 0 && (
                <p className="mt-1 text-xs text-slate-400">
                  تلاش {retryCount.toLocaleString("fa-IR")} از ۴
                </p>
              )}
            </div>
            <div className="mt-4 w-full max-w-md space-y-3">
              <div className="h-4 animate-pulse rounded-lg bg-slate-100" />
              <div className="h-4 w-5/6 animate-pulse rounded-lg bg-slate-100" />
              <div className="h-28 animate-pulse rounded-2xl bg-slate-100" />
            </div>
          </div>
        )}

        {phase === "rules" && exam && (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{exam.name}</h2>
                <p className="mt-2 text-sm text-slate-500">
                  مدت آزمون:{" "}
                  <span className="font-semibold text-slate-700">
                    {formatDuration(exam.duration)}
                  </span>
                </p>
              </div>
              {canContinue && (
                <span className="rounded-full bg-secondary/10 px-3 py-1 text-xs font-semibold text-secondary">
                  زمان باقی‌مانده: {formatRemaining(attempt?.remainingSeconds)}
                </span>
              )}
            </div>

            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-7 text-amber-900">
              با شروع آزمون، تایمر شخصی شما آغاز می‌شود و قابل توقف نیست. اگر از
              آزمون خارج شوید، تا پایان این زمان می‌توانید دوباره وارد شوید.
            </div>

            <div className="mt-6">
              <h3 className="mb-2 text-sm font-bold text-slate-700">
                قوانین و توضیحات آزمون
              </h3>
              <div className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-4 text-sm leading-7 text-slate-600 whitespace-pre-wrap">
                {exam.description?.trim()
                  ? exam.description
                  : "توضیحات خاصی برای این آزمون ثبت نشده است. لطفاً با دقت به سوالات پاسخ دهید و تا پایان زمان در صفحه آزمون بمانید."}
              </div>
            </div>

            {errorMessage && (
              <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">
                {errorMessage}
              </p>
            )}

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={handleStart}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-primary/25 transition hover:bg-primary/90"
              >
                {canContinue ? "ادامه آزمون" : "شروع آزمون"}
              </button>
            </div>
          </div>
        )}

        {phase === "starting" && (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
            <p className="text-base font-semibold text-slate-800">
              در حال شروع آزمون…
            </p>
            <p className="text-sm text-slate-500">
              تایمر شما در حال فعال‌سازی است. لطفاً صبر کنید.
            </p>
          </div>
        )}

        {phase === "expired" && (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-2xl font-bold text-amber-600">
              !
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              زمان آزمون تمام شده
            </h2>
            <p className="max-w-md text-sm leading-7 text-slate-600">
              {errorMessage ||
                (exam?.duration
                  ? `شما در این آزمون شرکت کرده‌اید و مدت زمان ${formatDurationAdjective(exam.duration)} شما به پایان رسیده است.`
                  : "شما در این آزمون شرکت کرده‌اید و مدت زمان آزمون شما به پایان رسیده است.")}
            </p>
            <a
              href={PANEL_EXAMS_URL}
              className="mt-2 rounded-2xl bg-primary px-6 py-3 text-sm font-bold text-white"
            >
              بازگشت
            </a>
          </div>
        )}

        {phase === "error" && (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-2xl font-bold text-red-500">
              !
            </div>
            <h2 className="text-lg font-bold text-slate-900">امکان ادامه نیست</h2>
            <p className="max-w-md text-sm leading-7 text-slate-600">
              {errorMessage}
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
              {loginRequired ? (
                <a
                  href={buildExamLoginUrl(
                    typeof window !== "undefined" ? window.location.href : "",
                  )}
                  className="rounded-2xl bg-primary px-5 py-3 text-sm font-bold text-white"
                >
                  ورود با کد تایید
                </a>
              ) : profileIncomplete ? (
                <a
                  href={buildExamCompleteProfileUrl(
                    typeof window !== "undefined" ? window.location.href : "",
                  )}
                  className="rounded-2xl bg-primary px-5 py-3 text-sm font-bold text-white"
                >
                  تکمیل اطلاعات کاربری
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => runEnter(true)}
                  className="rounded-2xl bg-primary px-5 py-3 text-sm font-bold text-white"
                >
                  تلاش دوباره
                </button>
              )}
              <a
                href={PANEL_EXAMS_URL}
                className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600"
              >
                بازگشت
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
