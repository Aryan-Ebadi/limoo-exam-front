"use client";

import { useCallback, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import {
  saveStudentExamAnswers,
  finishStudentExam,
} from "@/lib/api/studentExam";
import {
  clearLocalAnswers,
  getUnsyncedAnswers,
  markLocalAnswersSynced,
  mergeServerAndLocalAnswers,
  readLocalAnswers,
  writeLocalAnswers,
  type LocalAnswerEntry,
  type LocalAnswerStore,
} from "@/lib/exam/answerLocalStore";
import {
  buildAnswerPayloadFromRedux,
  hashStringToOffset,
  reduxStateFromAnswerStore,
  toApiAnswerPayload,
} from "@/lib/exam/answerMapper";
import type { Question, QuestionStatus } from "@/store/slices/examSlice";
import type { StudentExamAnswerRecord } from "@/lib/api/studentExam";

const LOCAL_AUTOSAVE_MS = Math.max(
  200,
  Number(process.env.NEXT_PUBLIC_EXAM_LOCAL_AUTOSAVE_MS) || 800,
);
const SERVER_AUTOSAVE_MS = Math.max(
  5000,
  Number(process.env.NEXT_PUBLIC_EXAM_SERVER_AUTOSAVE_MS) || 30000,
);

type PersistenceParams = {
  enabled: boolean;
  examUUID: string | null;
  attemptUUID: string | null;
  questions: Question[];
  answers: Record<number, string>;
  questionStatuses: Record<number, QuestionStatus>;
};

export function useAnswerPersistence({
  enabled,
  examUUID,
  attemptUUID,
  questions,
  answers,
  questionStatuses,
}: PersistenceParams) {
  const storeRef = useRef<LocalAnswerStore | null>(null);
  const timestampsRef = useRef<Record<string, string>>({});
  const localTimerRef = useRef<number | null>(null);
  const serverTimerRef = useRef<number | null>(null);
  const inFlightRef = useRef<Promise<boolean> | null>(null);
  const pendingServerRef = useRef(false);
  const questionsRef = useRef(questions);
  const answersRef = useRef(answers);
  const statusesRef = useRef(questionStatuses);

  questionsRef.current = questions;
  answersRef.current = answers;
  statusesRef.current = questionStatuses;

  const ensureStore = useCallback((): LocalAnswerStore | null => {
    if (!examUUID || !attemptUUID) return null;
    if (
      storeRef.current &&
      storeRef.current.examUUID === examUUID &&
      storeRef.current.attemptUUID === attemptUUID
    ) {
      return storeRef.current;
    }
    storeRef.current = {
      examUUID,
      attemptUUID,
      updatedAt: new Date().toISOString(),
      answers: {},
    };
    return storeRef.current;
  }, [examUUID, attemptUUID]);

  const persistLocalNow = useCallback(() => {
    const store = ensureStore();
    if (!store) return;

    const entries = buildAnswerPayloadFromRedux(
      questionsRef.current,
      answersRef.current,
      statusesRef.current,
      timestampsRef.current,
    );

    const nextAnswers = { ...store.answers };
    for (const entry of entries) {
      const prev = nextAnswers[entry.questionUUID];
      nextAnswers[entry.questionUUID] = {
        ...entry,
        synced: prev?.synced === true &&
          prev.selectedOptionIndex === entry.selectedOptionIndex &&
          prev.status === entry.status
          ? true
          : false,
      };
    }

    // پاسخ سوالات خارج از لیست فعلی (مثلاً دفترچه قبلی) را پاک نکن؛
    // فقط همان سوالاتِ فعلی از Redux به‌روز می‌شوند.

    storeRef.current = {
      ...store,
      updatedAt: new Date().toISOString(),
      answers: nextAnswers,
    };
    writeLocalAnswers(storeRef.current);
  }, [ensureStore]);

  const scheduleLocalSave = useCallback(() => {
    if (!enabled) return;
    if (localTimerRef.current) {
      window.clearTimeout(localTimerRef.current);
    }
    localTimerRef.current = window.setTimeout(() => {
      persistLocalNow();
    }, LOCAL_AUTOSAVE_MS);
  }, [enabled, persistLocalNow]);

  const flushServer = useCallback(
    async (options?: { silent?: boolean }): Promise<boolean> => {
      if (!enabled || !examUUID || !attemptUUID) return false;

      if (inFlightRef.current) {
        pendingServerRef.current = true;
        return inFlightRef.current;
      }

      persistLocalNow();
      const store = storeRef.current;
      if (!store) return false;

      const dirty = getUnsyncedAnswers(store);
      if (dirty.length === 0) return true;

      const run = (async () => {
        try {
          const response = await saveStudentExamAnswers(
            examUUID,
            toApiAnswerPayload(dirty),
          );

          if (response.status === 200) {
            storeRef.current = markLocalAnswersSynced(
              storeRef.current || store,
              dirty.map((d) => d.questionUUID),
            );
            writeLocalAnswers(storeRef.current);

            if (!options?.silent) {
              toast("پاسخ‌ها ذخیره شدند", {
                position: "bottom-left",
                duration: 2200,
                style: {
                  fontSize: "12px",
                  padding: "8px 12px",
                  borderRadius: "10px",
                },
              });
            }
            return true;
          }

          if (response.status === 410 || response.status === 409) {
            return false;
          }
          return false;
        } catch {
          return false;
        } finally {
          inFlightRef.current = null;
          if (pendingServerRef.current) {
            pendingServerRef.current = false;
            void flushServer(options);
          }
        }
      })();

      inFlightRef.current = run;
      return run;
    },
    [enabled, examUUID, attemptUUID, persistLocalNow],
  );

  const bootstrapFromServer = useCallback(
    (
      serverAnswers: StudentExamAnswerRecord[],
    ): {
      answers: Record<number, string>;
      questionStatuses: Record<number, QuestionStatus>;
      hasUnsynced: boolean;
    } => {
      if (!examUUID || !attemptUUID) {
        return { answers: {}, questionStatuses: {}, hasUnsynced: false };
      }

      const local = readLocalAnswers(examUUID, attemptUUID);
      const { merged, hasUnsynced } = mergeServerAndLocalAnswers(
        examUUID,
        attemptUUID,
        serverAnswers || [],
        local,
      );

      storeRef.current = merged;
      writeLocalAnswers(merged);

      for (const entry of Object.values(merged.answers)) {
        timestampsRef.current[entry.questionUUID] = entry.clientUpdatedAt;
      }

      const redux = reduxStateFromAnswerStore(questionsRef.current, merged);
      return { ...redux, hasUnsynced };
    },
    [examUUID, attemptUUID],
  );

  const noteAnswerChange = useCallback(
    (questionUUID: string | undefined) => {
      if (!questionUUID) return;
      timestampsRef.current[questionUUID] = new Date().toISOString();
      scheduleLocalSave();
    },
    [scheduleLocalSave],
  );

  const finishExam = useCallback(async () => {
    if (!examUUID || !attemptUUID) {
      return { ok: false, message: "نشست آزمون آماده نیست" };
    }

    persistLocalNow();
    const store = storeRef.current;
    const dirty = store ? getUnsyncedAnswers(store) : [];
    const allEntries: LocalAnswerEntry[] = store
      ? Object.values(store.answers)
      : [];

    const payload =
      dirty.length > 0 ? dirty : allEntries.filter((e) => e.synced === false);
    const toSend =
      payload.length > 0 ? payload : getUnsyncedAnswers(store || {
        examUUID,
        attemptUUID,
        updatedAt: "",
        answers: {},
      });

    // send all current answers on finish for safety
    const finishPayload = allEntries.length > 0 ? allEntries : toSend;

    try {
      const response = await finishStudentExam(
        examUUID,
        toApiAnswerPayload(finishPayload),
      );

      if (response.status === 200) {
        clearLocalAnswers(examUUID, attemptUUID);
        storeRef.current = null;
        return { ok: true, message: response.data?.message };
      }

      return {
        ok: false,
        message:
          response.data?.message || "پایان آزمون ناموفق بود",
        status: response.status,
      };
    } catch {
      return { ok: false, message: "ارتباط با سرور برقرار نشد" };
    }
  }, [examUUID, attemptUUID, persistLocalNow]);

  // keep local in sync when redux answers change
  useEffect(() => {
    if (!enabled) return;
    scheduleLocalSave();
  }, [enabled, answers, questionStatuses, scheduleLocalSave]);

  // jittered server autosave
  useEffect(() => {
    if (!enabled || !examUUID || !attemptUUID) return;

    const offset = hashStringToOffset(attemptUUID, SERVER_AUTOSAVE_MS);
    let cancelled = false;
    let intervalId: number | null = null;

    const startInterval = () => {
      intervalId = window.setInterval(() => {
        void flushServer();
      }, SERVER_AUTOSAVE_MS);
    };

    const timeoutId = window.setTimeout(() => {
      if (cancelled) return;
      void flushServer();
      startInterval();
    }, offset);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      if (intervalId) window.clearInterval(intervalId);
    };
  }, [enabled, examUUID, attemptUUID, flushServer]);

  // flush on hide / unload
  useEffect(() => {
    if (!enabled) return;

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        persistLocalNow();
        void flushServer({ silent: true });
      }
    };

    const onPageHide = () => {
      persistLocalNow();
      void flushServer({ silent: true });
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [enabled, persistLocalNow, flushServer]);

  useEffect(() => {
    return () => {
      if (localTimerRef.current) window.clearTimeout(localTimerRef.current);
      if (serverTimerRef.current) window.clearInterval(serverTimerRef.current);
    };
  }, []);

  return {
    bootstrapFromServer,
    flushServer,
    noteAnswerChange,
    finishExam,
    persistLocalNow,
  };
}
