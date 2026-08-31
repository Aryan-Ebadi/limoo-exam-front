"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import MainContainer from "@/components/layout/MainContainer";
import QuestionCard from "@/components/exam/QuestionCard";
import OverlapSubjectSection, {
  buildOverlapAnswerToast,
} from "@/components/exam/OverlapSubjectSection";
import HeaderBar from "@/components/layout/HeaderBar";
import QuestionsModal from "@/components/exam/QuestionsModal";
import { useAppDispatch, useAppSelector } from "@/hooks/useRedux";
import { useBookletTimeline } from "@/hooks/useBookletTimeline";
import { useAnswerPersistence } from "@/hooks/useAnswerPersistence";
import {
  answerQuestion,
  hydrateStudentExam,
  resetExamState,
  restoreAnswers,
  selectLesson,
  setQuestionStatus,
  setBookletWindows,
  setDeadlineAt,
  syncTimeFromDeadline,
  type ExamBookletWindow,
  type OverlapGroup,
  type Question,
  type QuestionStatus,
  type Subject,
} from "@/store/slices/examSlice";
import {
  getStudentExamQuestions,
  getStudentExamSession,
  type StudentExamAnswerRecord,
  type StudentExamBookletState,
  type StudentExamOverlapGroup,
  type StudentExamQuestion,
  type StudentExamQuestionsResponse,
  type StudentExamSubject,
} from "@/lib/api/studentExam";
import {
  clearExamBootstrap,
  peekExamBootstrap,
} from "@/lib/exam/examSessionBootstrap";
import {
  inferServerTimeIso,
  remainingSecondsUntil,
  useServerClock,
} from "@/lib/exam/serverClock";
import { hashStringToOffset } from "@/lib/exam/answerMapper";
import {
  buildExamLoginUrl,
  getPanelExamsUrl,
} from "@/lib/exam/authRedirects";
import { studentExamRoutes } from "@/lib/routes";

const PANEL_EXAMS_URL = getPanelExamsUrl();

/**
 * فاصلهٔ همگام‌سازی ساعت با سرور.
 *
 * تایمر محلی با ساعت مونوتونیک کار می‌کند و به این poll وابسته نیست؛ این
 * درخواست فقط برای تصحیح انحراف و دیدن تمدید مهلت توسط مدیر است. با ۱۰۰ هزار
 * کاربر، هر ۳۰ ثانیه یعنی ۳۳۰۰ درخواست بر ثانیه فقط برای همین کار.
 */
const SESSION_SYNC_MS = Math.max(
  15000,
  Number(process.env.NEXT_PUBLIC_EXAM_SESSION_SYNC_MS) || 60000,
);

function overlapNavKey(parentUUID: string) {
  return `overlap:${parentUUID}`;
}

function mapQuestion(q: StudentExamQuestion): Question {
  return {
    id: q.number,
    uuid: q.uuid,
    text: q.body,
    options: q.options.map((opt) => opt.text),
    imageUrl:
      q.image?.urls?.medium ||
      q.image?.urls?.original ||
      q.image?.urls?.large ||
      q.image?.urls?.small ||
      null,
    scheduleUUID: q.scheduleUUID || null,
    lessonSubjectUUID: q.lessonSubjectUUID || null,
    subjectName: q.subjectName,
  };
}

function mapSubjects(apiSubjects: StudentExamSubject[]): Subject[] {
  return apiSubjects.map((subject) => ({
    name: subject.name,
    questions: subject.questions.map(mapQuestion),
  }));
}

function mapBookletWindows(
  bookletState: StudentExamBookletState | null | undefined,
): ExamBookletWindow[] {
  if (!bookletState || !Array.isArray(bookletState.windows)) return [];
  return bookletState.windows.map((window, index) => ({
    uuid: window.uuid,
    title: window.title,
    order: typeof window.index === "number" ? window.index : index,
    startsAt: window.startsAt,
    endsAt: window.endsAt,
    durationSeconds:
      typeof window.durationSeconds === "number"
        ? window.durationSeconds
        : Math.max(0, (Number(window.duration) || 0) * 60),
  }));
}

function mapOverlapGroups(
  groups: StudentExamOverlapGroup[] | undefined,
): OverlapGroup[] {
  return (groups || []).map((group) => ({
    parentLessonSubjectUUID: group.parentLessonSubjectUUID,
    parentName: group.parentName,
    scheduleUUID: group.scheduleUUID || null,
    subTitles: (group.subTitles || []).map((sub) => ({
      uuid: sub.uuid,
      name: sub.name,
    })),
  }));
}

type LessonNavItem = {
  key: string;
  label: string;
  overlap?: OverlapGroup;
};

type DisplayBlock =
  | {
      kind: "subject";
      key: string;
      name: string;
      questions: Question[];
    }
  | {
      kind: "overlap";
      key: string;
      group: OverlapGroup;
      boxes: Array<{ uuid: string; name: string; questions: Question[] }>;
    };

function buildSubtitleMaps(overlapGroups: OverlapGroup[]) {
  const uuidToGroup = new Map<string, OverlapGroup>();
  const subtitleUUIDs = new Set<string>();

  for (const group of overlapGroups) {
    for (const sub of group.subTitles) {
      uuidToGroup.set(sub.uuid, group);
      subtitleUUIDs.add(sub.uuid);
    }
  }

  return { uuidToGroup, subtitleUUIDs };
}

function buildLessonNav(
  questions: Question[],
  overlapGroups: OverlapGroup[],
): LessonNavItem[] {
  const { uuidToGroup } = buildSubtitleMaps(overlapGroups);
  const seen = new Set<string>();
  const items: LessonNavItem[] = [];

  for (const q of questions) {
    const ls = q.lessonSubjectUUID;
    if (!ls) {
      const name = q.subjectName || "سوالات آزمون";
      if (seen.has(`name:${name}`)) continue;
      seen.add(`name:${name}`);
      items.push({ key: name, label: name });
      continue;
    }

    const group = uuidToGroup.get(ls);
    if (group) {
      const key = overlapNavKey(group.parentLessonSubjectUUID);
      if (seen.has(key)) continue;
      seen.add(key);
      items.push({
        key,
        label:
          group.parentName ||
          group.subTitles.map((s) => s.name).join(" / "),
        overlap: group,
      });
      continue;
    }

    if (seen.has(ls)) continue;
    seen.add(ls);
    items.push({
      key: q.subjectName || ls,
      label: q.subjectName || "درس",
    });
  }

  return items;
}

function buildOverlapBoxes(
  group: OverlapGroup,
  questions: Question[],
): DisplayBlock {
  return {
    kind: "overlap",
    key: overlapNavKey(group.parentLessonSubjectUUID),
    group,
    boxes: group.subTitles.map((sub) => ({
      uuid: sub.uuid,
      name: sub.name,
      questions: questions.filter((q) => q.lessonSubjectUUID === sub.uuid),
    })),
  };
}

function buildDisplayBlocks(
  questions: Question[],
  overlapGroups: OverlapGroup[],
): DisplayBlock[] {
  const { uuidToGroup } = buildSubtitleMaps(overlapGroups);
  const seen = new Set<string>();
  const blocks: DisplayBlock[] = [];

  for (const q of questions) {
    const ls = q.lessonSubjectUUID;
    if (ls) {
      const group = uuidToGroup.get(ls);
      if (group) {
        const key = overlapNavKey(group.parentLessonSubjectUUID);
        if (seen.has(key)) continue;
        seen.add(key);
        blocks.push(buildOverlapBoxes(group, questions));
        continue;
      }
    }

    const name = q.subjectName || "سوالات آزمون";
    const subjectKey = ls ? `ls:${ls}` : `name:${name}`;
    if (seen.has(subjectKey)) continue;
    seen.add(subjectKey);

    blocks.push({
      kind: "subject",
      key: subjectKey,
      name,
      questions: questions.filter((item) =>
        ls
          ? item.lessonSubjectUUID === ls
          : (item.subjectName || "سوالات آزمون") === name &&
            !item.lessonSubjectUUID,
      ),
    });
  }

  return blocks;
}

export default function ExamTakePage() {
  const params = useParams<{ examUUID: string }>();
  const examUUID = params.examUUID;
  const router = useRouter();
  const dispatch = useAppDispatch();
  const exam = useAppSelector((s) => s.exam);

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [loginRequired, setLoginRequired] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEndModalOpen, setIsEndModalOpen] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const warnedFiveMin = useRef(false);
  const loadInFlight = useRef(false);
  const overlapToastRef = useRef<Set<string>>(new Set());
  const pendingServerAnswersRef = useRef<StudentExamAnswerRecord[] | null>(
    null,
  );
  const answersRestoredRef = useRef(false);
  const prevBookletIndexRef = useRef<number | null>(null);
  const completingRef = useRef(false);
  const expiryCheckInFlight = useRef(false);
  const loadGenerationRef = useRef(0);
  const softReloadAttemptsRef = useRef(0);
  const finishExamRef = useRef<
    (() => Promise<{ ok: boolean; message?: string }>) | null
  >(null);

  const clock = useServerClock();
  const getServerNowMs = clock.now;

  const goToCompletePage = useCallback(() => {
    if (!examUUID) return;
    router.replace(studentExamRoutes.complete(examUUID));
  }, [examUUID, router]);

  const isBookletMode = exam.examMode === "booklet";

  const booklet = useBookletTimeline({
    enabled: isBookletMode && exam.hydrated && !isCompleting && !loading,
    windows: exam.bookletWindows,
    getServerNowMs,
  });

  const persistence = useAnswerPersistence({
    enabled:
      exam.hydrated &&
      !isCompleting &&
      !loading &&
      !!exam.attemptUUID,
    examUUID: exam.examUUID,
    attemptUUID: exam.attemptUUID,
    questions: exam.questionsFlat,
    answers: exam.answers,
    questionStatuses: exam.questionStatuses,
  });

  useEffect(() => {
    finishExamRef.current = persistence.finishExam;
  }, [persistence.finishExam]);

  const completeExamAndLeave = useCallback(
    async (options?: { force?: boolean }) => {
      if (completingRef.current) return;
      completingRef.current = true;
      setIsCompleting(true);

      // در پایان اجباری (زمان تمام شده) چند بار تلاش می‌کنیم تا پاسخ‌ها از دست نروند
      const maxAttempts = options?.force ? 3 : 1;
      let lastMessage = "";

      for (let attemptIdx = 0; attemptIdx < maxAttempts; attemptIdx += 1) {
        try {
          const finish = finishExamRef.current;
          const result = finish
            ? await finish()
            : { ok: false, message: "نشست آزمون آماده نیست" };
          if (result.ok) {
            goToCompletePage();
            return;
          }
          lastMessage = result.message || "";
        } catch {
          lastMessage = "";
        }

        if (attemptIdx < maxAttempts - 1) {
          await new Promise((resolve) =>
            window.setTimeout(resolve, 800 * (attemptIdx + 1)),
          );
        }
      }

      if (options?.force) {
        goToCompletePage();
        return;
      }

      completingRef.current = false;
      setIsCompleting(false);
      toast.error(lastMessage || "پایان آزمون ناموفق بود");
    },
    [goToCompletePage],
  );

  const { uuidToGroup } = useMemo(
    () => buildSubtitleMaps(exam.overlapGroups),
    [exam.overlapGroups],
  );

  const loadQuestions = useCallback(async (options?: { soft?: boolean }) => {
    if (!examUUID || loadInFlight.current) return;
    loadInFlight.current = true;
    const loadId = ++loadGenerationRef.current;
    const soft = Boolean(options?.soft);
    if (!soft) {
      setLoading(true);
      setErrorMessage("");
      setLoginRequired(false);
      setIsCompleting(false);
      completingRef.current = false;
    }

    const isStale = () => loadId !== loadGenerationRef.current;

    const applySession = (
      data: StudentExamQuestionsResponse,
      options?: { savedAt?: number },
    ): "ok" | "finished" | "expired" | "invalid" => {
      const attemptStatus = data.attempt?.status;
      if (attemptStatus === "finished") return "finished";

      const deadlineAt = data.attempt?.deadlineAt || null;
      if (!deadlineAt || !data.exam) return "invalid";

      // remainingSeconds سرور مرجع تصمیم انقضاست.
      // (قبلاً `0 ?? serverRemaining` باعث می‌شد اگر ساعت محلی جلو باشد،
      // مقدار درست سرور نادیده گرفته شود و آزمونِ سالم «تمام‌شده» شود.)
      const rawServerRemaining =
        typeof data.attempt?.remainingSeconds === "number"
          ? Math.max(0, data.attempt.remainingSeconds)
          : null;

      // اگر داده از bootstrap کهنه است، serverTime را به اندازهٔ سن داده جلو می‌بریم
      // تا بعد از رفرش، ساعت به لحظهٔ start برنگردد و تایمر غلط صفر نشود.
      let syncTime =
        data.serverTime ||
        inferServerTimeIso(deadlineAt, rawServerRemaining) ||
        null;
      if (syncTime && options?.savedAt) {
        const ageMs = Math.max(0, Date.now() - options.savedAt);
        const baseMs = new Date(syncTime).getTime();
        if (!Number.isNaN(baseMs)) {
          syncTime = new Date(baseMs + ageMs).toISOString();
        }
      }
      clock.sync(syncTime);

      const clockRemaining = remainingSecondsUntil(deadlineAt, clock.now());
      const serverRemaining =
        rawServerRemaining != null && options?.savedAt
          ? Math.max(
              0,
              rawServerRemaining -
                Math.floor(Math.max(0, Date.now() - options.savedAt) / 1000),
            )
          : rawServerRemaining;
      const remaining =
        serverRemaining != null ? serverRemaining : clockRemaining;

      if (remaining == null) return "invalid";
      if (remaining <= 0) return "expired";

      const flat = (data.questions || [])
        .filter((q) => !!q.lessonSubjectUUID)
        .map(mapQuestion);
      const subjects = mapSubjects(
        (data.subjects || [])
          .map((subject) => ({
            ...subject,
            questions: subject.questions.filter((q) => !!q.lessonSubjectUUID),
          }))
          .filter((subject) => subject.questions.length > 0),
      );
      const scheduleSettings = data.exam.scheduleSettings || null;
      const overlapGroups = mapOverlapGroups(data.overlapGroups);
      const nav = buildLessonNav(flat, overlapGroups);

      pendingServerAnswersRef.current = data.answers || [];
      answersRestoredRef.current = false;

      dispatch(
        hydrateStudentExam({
          studentName:
            data.student?.fullName ||
            [data.student?.firstName, data.student?.lastName]
              .filter(Boolean)
              .join(" ") ||
            "دانش‌آموز",
          examName: data.exam.name,
          examUUID: data.exam.uuid,
          attemptUUID: data.attempt?.uuid || null,
          timeLeft: remaining,
          initialTime: Math.max(
            remaining,
            (Number(data.exam.duration) || 0) * 60,
          ),
          deadlineAt,
          subjects,
          questionsFlat: flat,
          schedules: data.schedules || [],
          bookletWindows: mapBookletWindows(data.bookletState),
          overlapGroups,
          scheduleSettings,
          startedAt: data.attempt?.startedAt || null,
          selectedLesson: nav[0]?.key || subjects[0]?.name || null,
        }),
      );
      overlapToastRef.current = new Set();
      return "ok";
    };

    try {
      // ۱) bootstrap فقط نمایش فوری است؛ مرجع قطعی همیشه /questions تازه است.
      // (بعد از رفرش، تکیهٔ تنها به bootstrap باعث می‌شد ساعت به لحظهٔ start
      // برگردد یا اصلاً درخواست تازه نرود و پیام «زمان تمام شده» غلط بیاید.)
      // soft reload (تعویض دفترچه) نباید از bootstrap کهنهٔ دفترچه قبلی استفاده کند.
      if (!soft) {
        const bootstrapped = peekExamBootstrap(examUUID);
        if (bootstrapped && !isStale()) {
          const optimistic = applySession(bootstrapped, {
            savedAt: bootstrapped.savedAt,
          });
          if (optimistic === "ok") {
            setLoading(false);
          } else if (optimistic === "finished") {
            setLoading(false);
            loadInFlight.current = false;
            router.replace(studentExamRoutes.complete(examUUID));
            return;
          }
          // expired/invalid از bootstrap را نادیده می‌گیریم و از سرور می‌پرسیم
        }
      }

      // ۲) همیشه از سرور وضعیت تازه می‌گیریم (حتی اگر bootstrap موفق بود)
      let lastStatus = 0;
      let lastMessage = "";
      for (let attemptIdx = 0; attemptIdx < 4; attemptIdx += 1) {
        if (isStale()) return;
        const response = await getStudentExamQuestions(examUUID);
        if (isStale()) return;

        lastStatus = response.status;
        lastMessage = response.data?.message || "";

        if (response.status === 200 && response.data?.exam) {
          const result = applySession(response.data);
          if (result === "ok") {
            clearExamBootstrap(examUUID);
            softReloadAttemptsRef.current = 0;
            setLoading(false);
            loadInFlight.current = false;
            return;
          }
          if (result === "finished") {
            setLoading(false);
            loadInFlight.current = false;
            router.replace(studentExamRoutes.complete(examUUID));
            return;
          }
          if (result === "expired") {
            // فقط وقتی سرور هم صریحاً وقت صفر/منفی گزارش کند
            const serverLeft = response.data?.attempt?.remainingSeconds;
            if (typeof serverLeft === "number" && serverLeft > 0) {
              if (attemptIdx < 3) {
                await new Promise((r) =>
                  window.setTimeout(r, 250 * (attemptIdx + 1)),
                );
                continue;
              }
            }
            if (soft) {
              setLoading(false);
              loadInFlight.current = false;
              await completeExamAndLeave({ force: true });
              return;
            }
            setErrorMessage(
              response.data?.message ||
                "زمان آزمون شما به پایان رسیده است.",
            );
            setLoading(false);
            loadInFlight.current = false;
            return;
          }
          setErrorMessage(
            "وضعیت زمان آزمون نامعتبر است. دوباره تلاش کنید.",
          );
          setLoading(false);
          loadInFlight.current = false;
          return;
        }

        if (response.status === 401) {
          setLoginRequired(true);
          setErrorMessage(
            response.data?.message ||
              "برای مشاهده سوالات ابتدا وارد حساب کاربری شوید",
          );
          setLoading(false);
          loadInFlight.current = false;
          window.location.href = buildExamLoginUrl(window.location.href);
          return;
        }

        if (
          response.status === 409 &&
          response.data?.attempt?.status === "finished"
        ) {
          setLoading(false);
          loadInFlight.current = false;
          router.replace(studentExamRoutes.complete(examUUID));
          return;
        }

        // بعد از start ممکن است لحظه‌ای 409/410 بیاید؛ چند بار تلاش می‌کنیم
        if (
          attemptIdx < 3 &&
          (response.status === 409 ||
            response.status === 410 ||
            response.status >= 500)
        ) {
          await new Promise((r) =>
            window.setTimeout(r, 250 * (attemptIdx + 1)),
          );
          continue;
        }

        // آخرین 410: فقط اگر سرور واقعاً وقت صفر گزارش کند، پیام انقضا بده
        if (response.status === 410) {
          const left = response.data?.attempt?.remainingSeconds;
          if (typeof left === "number" && left > 0) {
            lastMessage =
              "نشست آزمون هنوز آماده نیست. لطفاً دوباره تلاش کنید.";
            lastStatus = 409;
          }
        }
        break;
      }

      if (!isStale()) {
        if (soft) {
          softReloadAttemptsRef.current += 1;
          if (softReloadAttemptsRef.current <= 5) {
            toast.error(
              lastMessage ||
                "دریافت سوالات دفترچه بعدی ناموفق بود. در حال تلاش مجدد...",
            );
            window.setTimeout(() => {
              if (loadGenerationRef.current === loadId) {
                void loadQuestionsRef.current?.({ soft: true });
              }
            }, 1500 * softReloadAttemptsRef.current);
          } else {
            toast.error(
              "سوالات دفترچه بعدی دریافت نشد. صفحه را تازه کنید.",
            );
          }
        } else {
          setErrorMessage(
            lastMessage ||
              (lastStatus === 410
                ? "زمان آزمون شما به پایان رسیده است."
                : "دریافت سوالات آزمون ناموفق بود. دوباره تلاش کنید."),
          );
        }
      }
    } catch {
      if (!isStale()) {
        if (soft) {
          softReloadAttemptsRef.current += 1;
          if (softReloadAttemptsRef.current <= 5) {
            toast.error("ارتباط با سرور برقرار نشد. در حال تلاش مجدد...");
            window.setTimeout(() => {
              if (loadGenerationRef.current === loadId) {
                void loadQuestionsRef.current?.({ soft: true });
              }
            }, 1500 * softReloadAttemptsRef.current);
          } else {
            toast.error(
              "سوالات دفترچه بعدی دریافت نشد. صفحه را تازه کنید.",
            );
          }
        } else {
          setErrorMessage(
            "ارتباط با سرور برقرار نشد. لطفاً دوباره تلاش کنید.",
          );
        }
      }
    }

    if (!isStale()) {
      setLoading(false);
      loadInFlight.current = false;
    }
  }, [dispatch, examUUID, router, clock, completeExamAndLeave]);

  const loadQuestionsRef = useRef(loadQuestions);
  loadQuestionsRef.current = loadQuestions;

  // فقط با عوض شدن آزمون دوباره بارگذاری کن؛ وابسته بودن به هویت loadQuestions
  // باعث می‌شد هر رندر دوباره reset شود و bootstrap/hydrate از بین برود.
  useEffect(() => {
    dispatch(resetExamState());
    void loadQuestionsRef.current();
    return () => {
      loadGenerationRef.current += 1;
      loadInFlight.current = false;
      completingRef.current = false;
      dispatch(resetExamState());
    };
  }, [dispatch, examUUID]);

  const bootstrapFromServer = persistence.bootstrapFromServer;
  const flushServer = persistence.flushServer;

  useEffect(() => {
    if (
      !exam.hydrated ||
      answersRestoredRef.current ||
      pendingServerAnswersRef.current === null ||
      !exam.questionsFlat.length ||
      !exam.attemptUUID
    ) {
      return;
    }

    const result = bootstrapFromServer(pendingServerAnswersRef.current);
    dispatch(
      restoreAnswers({
        answers: result.answers,
        questionStatuses: result.questionStatuses,
      }),
    );
    answersRestoredRef.current = true;
    pendingServerAnswersRef.current = null;

    if (result.hasUnsynced) {
      void flushServer({ silent: true });
    }
  }, [
    exam.hydrated,
    exam.questionsFlat,
    exam.attemptUUID,
    bootstrapFromServer,
    flushServer,
    dispatch,
  ]);

  useEffect(() => {
    if (loading || isCompleting || !exam.hydrated || !exam.deadlineAt) {
      return;
    }

    const tick = () => {
      dispatch(syncTimeFromDeadline({ serverNowMs: getServerNowMs() }));
    };

    tick();
    const interval = window.setInterval(tick, 250);

    return () => window.clearInterval(interval);
  }, [
    dispatch,
    exam.hydrated,
    exam.deadlineAt,
    isCompleting,
    loading,
    getServerNowMs,
  ]);

  /**
   * پایان آزمون فقط با تأیید سرور.
   *
   * شمارش معکوس مرورگر صرفاً نمایشی است؛ وقتی به صفر می‌رسد از سرور می‌پرسیم
   * واقعاً تمام شده یا نه. اگر سرور بگوید هنوز وقت هست، مهلت را دوباره همگام
   * می‌کنیم و آزمون ادامه پیدا می‌کند. این‌طور یک اختلاف ساعت یا یک خطای موقت
   * شبکه نمی‌تواند آزمون دانش‌آموز را برای همیشه ببندد.
   */
  const confirmExpiryWithServer = useCallback(async () => {
    if (!examUUID || completingRef.current || expiryCheckInFlight.current) {
      return;
    }
    expiryCheckInFlight.current = true;

    try {
      const response = await getStudentExamSession(examUUID);
      const attempt = response.data?.attempt;
      clock.sync(
        response.data?.serverTime ||
          inferServerTimeIso(
            attempt?.deadlineAt,
            attempt?.remainingSeconds,
          ) ||
          null,
      );

      if (response.status === 200 && attempt) {
        if (attempt.status === "finished") {
          goToCompletePage();
          return;
        }

        const serverRemaining =
          typeof attempt.remainingSeconds === "number"
            ? attempt.remainingSeconds
            : remainingSecondsUntil(attempt.deadlineAt, clock.now());

        if (attempt.deadlineAt) {
          dispatch(setDeadlineAt(attempt.deadlineAt));
          dispatch(syncTimeFromDeadline({ serverNowMs: clock.now() }));
        }
        if (response.data?.bookletState) {
          dispatch(
            setBookletWindows(mapBookletWindows(response.data.bookletState)),
          );
        }

        if (
          attempt.status === "expired" ||
          (serverRemaining !== null && serverRemaining <= 0)
        ) {
          await completeExamAndLeave({ force: true });
        }
        return;
      }

      if (response.status === 410) {
        // سرور صریحاً می‌گوید مهلت شخصی تمام شده است
        await completeExamAndLeave({ force: true });
      }
      // بقیهٔ خطاها (شبکه، ۵xx، محدودیت نرخ) نباید آزمون را ببندند
    } catch {
      // خطای شبکه: تصمیمی نمی‌گیریم و در تیک بعدی دوباره تلاش می‌کنیم
    } finally {
      expiryCheckInFlight.current = false;
    }
  }, [examUUID, clock, dispatch, goToCompletePage, completeExamAndLeave]);

  useEffect(() => {
    if (loading || isCompleting || !exam.hydrated || !exam.deadlineAt) return;
    if (exam.timeLeft > 0) return;
    void confirmExpiryWithServer();
  }, [
    loading,
    isCompleting,
    exam.hydrated,
    exam.deadlineAt,
    exam.timeLeft,
    confirmExpiryWithServer,
  ]);

  useEffect(() => {
    if (
      !warnedFiveMin.current &&
      exam.hydrated &&
      exam.timeLeft > 0 &&
      exam.timeLeft <= 300
    ) {
      warnedFiveMin.current = true;
      toast("تنها ۵ دقیقه تا پایان آزمون باقی مانده است!", {
        icon: "⚠️",
        duration: 4000,
      });
    }
  }, [exam.hydrated, exam.timeLeft]);

  // همگام‌سازی دوره‌ای با ساعت سرور از طریق endpoint سبک session
  useEffect(() => {
    if (loading || isCompleting || !exam.hydrated) return;

    const runSync = async () => {
      if (completingRef.current) return;
      try {
        const response = await getStudentExamSession(examUUID);
        if (response.status !== 200 || !response.data?.attempt) return;

        const attempt = response.data.attempt;
        clock.sync(
          response.data.serverTime ||
            inferServerTimeIso(
              attempt.deadlineAt,
              attempt.remainingSeconds,
            ) ||
            null,
        );

        if (attempt.status === "finished") {
          goToCompletePage();
          return;
        }

        if (attempt.deadlineAt) {
          dispatch(setDeadlineAt(attempt.deadlineAt));
          dispatch(syncTimeFromDeadline({ serverNowMs: clock.now() }));
        }
        if (response.data.bookletState) {
          dispatch(
            setBookletWindows(mapBookletWindows(response.data.bookletState)),
          );
        }
      } catch {
        // silent sync failure
      }
    };

    // بدون jitter، همهٔ دانش‌آموزانی که با هم صفحه را باز کرده‌اند دقیقاً هم‌فاز
    // poll می‌زنند و به‌جای بار یکنواخت، هر یک دقیقه یک موج تیز می‌سازند.
    const offset = hashStringToOffset(
      exam.attemptUUID || examUUID,
      SESSION_SYNC_MS,
    );

    let intervalId: number | null = null;
    const timeoutId = window.setTimeout(() => {
      void runSync();
      intervalId = window.setInterval(() => {
        void runSync();
      }, SESSION_SYNC_MS);
    }, offset);

    return () => {
      window.clearTimeout(timeoutId);
      if (intervalId) window.clearInterval(intervalId);
    };
  }, [
    dispatch,
    exam.hydrated,
    exam.attemptUUID,
    examUUID,
    isCompleting,
    loading,
    clock,
    goToCompletePage,
  ]);

  useEffect(() => {
    if (!isBookletMode || !exam.hydrated) return;
    const current = booklet.currentIndex;
    if (prevBookletIndexRef.current === null) {
      prevBookletIndexRef.current = current;
      return;
    }
    if (current !== prevBookletIndexRef.current) {
      if (current > prevBookletIndexRef.current) {
        // سوالات دفترچه بعدی فقط از سرور می‌آیند؛ اول پاسخ دفترچه جاری را بفرست
        void (async () => {
          await persistence.flushServer({ silent: true });
          await loadQuestions({ soft: true });
        })();
      }
      prevBookletIndexRef.current = current;
    }
  }, [
    isBookletMode,
    exam.hydrated,
    booklet.currentIndex,
    persistence,
    loadQuestions,
  ]);

  const currentBookletUUID = booklet.current?.uuid || null;

  const lessonNav = useMemo(
    () => buildLessonNav(exam.questionsFlat, exam.overlapGroups),
    [exam.questionsFlat, exam.overlapGroups],
  );

  const scopedQuestions = useMemo(() => {
    if (isBookletMode) {
      return exam.questionsFlat.filter(
        (q) => q.scheduleUUID === currentBookletUUID,
      );
    }

    const selected = exam.selectedLesson;
    if (!selected) return [];

    if (selected.startsWith("overlap:")) {
      const parentUUID = selected.slice("overlap:".length);
      const group = exam.overlapGroups.find(
        (g) => g.parentLessonSubjectUUID === parentUUID,
      );
      if (!group) return [];
      const uuids = new Set(group.subTitles.map((s) => s.uuid));
      return exam.questionsFlat.filter(
        (q) => q.lessonSubjectUUID && uuids.has(q.lessonSubjectUUID),
      );
    }

    return exam.questionsFlat.filter(
      (q) => (q.subjectName || "سوالات آزمون") === selected,
    );
  }, [
    isBookletMode,
    currentBookletUUID,
    exam.selectedLesson,
    exam.questionsFlat,
    exam.overlapGroups,
  ]);

  const displayBlocks = useMemo(
    () => buildDisplayBlocks(scopedQuestions, exam.overlapGroups),
    [scopedQuestions, exam.overlapGroups],
  );

  const modalSubjects = useMemo(() => {
    // در حالت دفترچه‌ای فقط سوالات دفترچهٔ در حال برگزاری در نگاه کلی
    const sourceQuestions = isBookletMode
      ? scopedQuestions
      : exam.questionsFlat;
    const blocks = buildDisplayBlocks(sourceQuestions, exam.overlapGroups);
    const subjects: Subject[] = [];

    for (const block of blocks) {
      if (block.kind === "subject") {
        subjects.push({ name: block.name, questions: block.questions });
      } else {
        for (const box of block.boxes) {
          subjects.push({ name: box.name, questions: box.questions });
        }
      }
    }

    return subjects;
  }, [
    isBookletMode,
    scopedQuestions,
    exam.questionsFlat,
    exam.overlapGroups,
  ]);

  const headerNav = useMemo(() => {
    if (!exam.hydrated) return null;
    if (isBookletMode) {
      return {
        mode: "booklet" as const,
        windows: booklet.windows,
        bookletRemainingSeconds: booklet.bookletRemainingSeconds,
        bookletProgress: booklet.bookletProgress,
      };
    }
    if (lessonNav.length === 0) return null;
    return {
      mode: "lesson" as const,
      lessons: lessonNav.map((item) => item.label),
      selectedLesson:
        lessonNav.find((item) => item.key === exam.selectedLesson)?.label ||
        exam.selectedLesson,
      onSelectLesson: (lessonLabel: string) => {
        const item = lessonNav.find((nav) => nav.label === lessonLabel);
        const nextKey = item?.key || lessonLabel;
        if (nextKey !== exam.selectedLesson) {
          void persistence.flushServer({ silent: true });
        }
        dispatch(selectLesson(nextKey));
      },
    };
  }, [
    exam.hydrated,
    exam.selectedLesson,
    isBookletMode,
    booklet.windows,
    booklet.bookletRemainingSeconds,
    booklet.bookletProgress,
    lessonNav,
    dispatch,
    persistence,
  ]);

  const maybeToastOverlap = useCallback(
    (question: Question) => {
      const ls = question.lessonSubjectUUID;
      if (!ls) return;
      const group = uuidToGroup.get(ls);
      if (!group || group.subTitles.length !== 2) return;

      const other = group.subTitles.find((sub) => sub.uuid !== ls);
      if (!other) return;

      const otherHasAnswer = exam.questionsFlat.some(
        (q) =>
          q.lessonSubjectUUID === other.uuid &&
          !!exam.answers[q.id],
      );
      if (!otherHasAnswer) return;

      const toastKey = `${group.parentLessonSubjectUUID}:${ls}`;
      if (overlapToastRef.current.has(toastKey)) return;
      overlapToastRef.current.add(toastKey);

      toast(buildOverlapAnswerToast(other.name), {
        icon: "⚠️",
        duration: 5000,
      });
    },
    [uuidToGroup, exam.questionsFlat, exam.answers],
  );

  const handleAnswer = useCallback(
    (question: Question, val: string | null) => {
      persistence.noteAnswerChange(question.uuid);
      dispatch(answerQuestion({ id: question.id, answer: val }));
      if (val !== null) {
        maybeToastOverlap(question);
      }
    },
    [dispatch, maybeToastOverlap, persistence],
  );

  const handleStatusChange = useCallback(
    (question: Question, status: QuestionStatus) => {
      persistence.noteAnswerChange(question.uuid);
      dispatch(setQuestionStatus({ id: question.id, status }));
    },
    [dispatch, persistence],
  );

  const handleQuestionClick = (questionId: number, subjectName: string) => {
    if (!isBookletMode) {
      const question = exam.questionsFlat.find((q) => q.id === questionId);
      const group = question?.lessonSubjectUUID
        ? uuidToGroup.get(question.lessonSubjectUUID)
        : undefined;
      if (group) {
        const key = overlapNavKey(group.parentLessonSubjectUUID);
        if (key !== exam.selectedLesson) {
          void persistence.flushServer({ silent: true });
        }
        dispatch(selectLesson(key));
      } else {
        if (subjectName !== exam.selectedLesson) {
          void persistence.flushServer({ silent: true });
        }
        dispatch(selectLesson(subjectName));
      }
    }
    window.setTimeout(() => {
      const element = document.getElementById(`question-${questionId}`);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 100);
  };

  const handleEndExam = () => {
    setIsEndModalOpen(true);
  };

  const handleConfirmFinish = async () => {
    setIsEndModalOpen(false);
    await completeExamAndLeave();
  };

  const selectedLessonLabel = useMemo(() => {
    if (isBookletMode) return null;
    const item = lessonNav.find((nav) => nav.key === exam.selectedLesson);
    return item?.label || exam.selectedLesson;
  }, [isBookletMode, lessonNav, exam.selectedLesson]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-3xl border border-gray-100 bg-white px-8 py-10 shadow-sm">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
          <p className="text-base font-semibold text-gray-800">
            در حال بارگذاری سوالات آزمون…
          </p>
          <p className="text-center text-sm text-gray-500">
            لطفاً صبر کنید و صفحه را رفرش نکنید.
          </p>
        </div>
      </div>
    );
  }

  if (isCompleting) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-3xl border border-gray-100 bg-white px-8 py-10 shadow-sm">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
          <p className="text-base font-semibold text-gray-800">
            در حال ثبت نهایی پاسخ‌ها…
          </p>
        </div>
      </div>
    );
  }

  if (errorMessage || !exam.hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-md rounded-3xl border border-gray-100 bg-white p-8 text-center shadow-sm">
          <p className="text-sm leading-7 text-gray-600">
            {errorMessage || "آزمون آماده نمایش نیست"}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {loginRequired ? (
              <a
                href={buildExamLoginUrl(
                  typeof window !== "undefined" ? window.location.href : "",
                )}
                className="rounded-2xl bg-primary px-5 py-2.5 text-sm font-bold text-white"
              >
                ورود با کد تایید
              </a>
            ) : (
              <button
                type="button"
                onClick={() => void loadQuestions()}
                className="rounded-2xl bg-primary px-5 py-2.5 text-sm font-bold text-white"
              >
                تلاش دوباره
              </button>
            )}
            <a
              href={PANEL_EXAMS_URL}
              className="rounded-2xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600"
            >
              بازگشت
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-100">
      <HeaderBar
        onShowQuestions={() => setIsModalOpen(true)}
        onEndExam={handleEndExam}
        nav={headerNav}
      />
      <MainContainer>
        <div className="min-h-screen py-6">
          {isBookletMode && booklet.current ? (
            <p className="mb-4 text-xs font-medium text-emerald-700">
              دفترچه فعلی: {booklet.current.title}
            </p>
          ) : null}

          {!isBookletMode && selectedLessonLabel ? (
            <h2 className="mb-4 text-sm font-bold text-gray-800">
              {selectedLessonLabel}
            </h2>
          ) : null}

          <div className="space-y-10">
            {displayBlocks.length > 0 ? (
              displayBlocks.map((block) => {
                if (block.kind === "overlap") {
                  return (
                    <OverlapSubjectSection
                      key={block.key}
                      names={block.group.subTitles.map((s) => s.name)}
                      boxes={block.boxes}
                      answers={exam.answers}
                      questionStatuses={exam.questionStatuses}
                      onAnswer={handleAnswer}
                      onStatusChange={(id, status) => {
                        const question = block.boxes
                          .flatMap((box) => box.questions)
                          .find((q) => q.id === id);
                        if (question) {
                          handleStatusChange(question, status);
                        } else {
                          dispatch(setQuestionStatus({ id, status }));
                        }
                      }}
                    />
                  );
                }

                return (
                  <section key={block.key} className="space-y-1">
                    {isBookletMode || displayBlocks.length > 1 ? (
                      <h2 className="mb-4 text-sm font-bold text-gray-800">
                        {block.name}
                      </h2>
                    ) : null}
                    <div className="space-y-1">
                      {block.questions.map((q) => (
                        <div key={q.uuid || q.id} id={`question-${q.id}`}>
                          <QuestionCard
                            question={q}
                            answer={exam.answers[q.id] || null}
                            status={exam.questionStatuses[q.id] || null}
                            onAnswer={(val) => handleAnswer(q, val)}
                            onStatusChange={(status) =>
                              handleStatusChange(q, status)
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })
            ) : (
              <div className="rounded-3xl border border-dashed border-gray-200 bg-white py-12 text-center text-gray-500">
                سوالی برای این بخش وجود ندارد
              </div>
            )}
          </div>
        </div>
      </MainContainer>

      <QuestionsModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onQuestionClick={handleQuestionClick}
        subjects={modalSubjects}
      />
      <QuestionsModal
        isOpen={isEndModalOpen}
        mode="endExam"
        onClose={() => setIsEndModalOpen(false)}
        onConfirmEnd={handleConfirmFinish}
        onQuestionClick={handleQuestionClick}
        subjects={modalSubjects}
      />
    </div>
  );
}
