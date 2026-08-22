import type {
  StudentExamAnswerRecord,
  StudentExamAnswerStatus,
} from "@/lib/api/studentExam";

export type LocalAnswerEntry = {
  questionUUID: string;
  selectedOptionIndex: number | null;
  status: StudentExamAnswerStatus | null;
  clientUpdatedAt: string;
  synced: boolean;
};

export type LocalAnswerStore = {
  examUUID: string;
  attemptUUID: string;
  updatedAt: string;
  answers: Record<string, LocalAnswerEntry>;
};

function storageKey(examUUID: string, attemptUUID: string) {
  return `exam-answers:${examUUID}:${attemptUUID}`;
}

export function readLocalAnswers(
  examUUID: string,
  attemptUUID: string,
): LocalAnswerStore | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey(examUUID, attemptUUID));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalAnswerStore;
    if (
      !parsed ||
      parsed.examUUID !== examUUID ||
      parsed.attemptUUID !== attemptUUID ||
      typeof parsed.answers !== "object"
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function writeLocalAnswers(store: LocalAnswerStore): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(
      storageKey(store.examUUID, store.attemptUUID),
      JSON.stringify(store),
    );
    return true;
  } catch {
    return false;
  }
}

export function clearLocalAnswers(examUUID: string, attemptUUID: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(storageKey(examUUID, attemptUUID));
  } catch {
    // ignore
  }
}

export function upsertLocalAnswer(
  store: LocalAnswerStore,
  entry: LocalAnswerEntry,
): LocalAnswerStore {
  return {
    ...store,
    updatedAt: new Date().toISOString(),
    answers: {
      ...store.answers,
      [entry.questionUUID]: entry,
    },
  };
}

export function markLocalAnswersSynced(
  store: LocalAnswerStore,
  questionUUIDs: string[],
): LocalAnswerStore {
  const next = { ...store.answers };
  for (const uuid of questionUUIDs) {
    if (next[uuid]) {
      next[uuid] = { ...next[uuid], synced: true };
    }
  }
  return {
    ...store,
    updatedAt: new Date().toISOString(),
    answers: next,
  };
}

export function localStoreFromServerAnswers(
  examUUID: string,
  attemptUUID: string,
  serverAnswers: StudentExamAnswerRecord[],
): LocalAnswerStore {
  const answers: Record<string, LocalAnswerEntry> = {};
  for (const item of serverAnswers) {
    if (!item?.questionUUID) continue;
    answers[item.questionUUID] = {
      questionUUID: item.questionUUID,
      selectedOptionIndex:
        typeof item.selectedOptionIndex === "number"
          ? item.selectedOptionIndex
          : null,
      status: item.status || null,
      clientUpdatedAt:
        item.clientUpdatedAt || item.updatedAt || new Date().toISOString(),
      synced: true,
    };
  }
  return {
    examUUID,
    attemptUUID,
    updatedAt: new Date().toISOString(),
    answers,
  };
}

/**
 * سرور پایه؛ local فقط اگر جدیدتر و (معمولاً) unsynced باشد جایگزین می‌شود.
 */
export function mergeServerAndLocalAnswers(
  examUUID: string,
  attemptUUID: string,
  serverAnswers: StudentExamAnswerRecord[],
  local: LocalAnswerStore | null,
): {
  merged: LocalAnswerStore;
  hasUnsynced: boolean;
} {
  const merged = localStoreFromServerAnswers(
    examUUID,
    attemptUUID,
    serverAnswers,
  );
  let hasUnsynced = false;

  if (!local) {
    return { merged, hasUnsynced };
  }

  for (const entry of Object.values(local.answers)) {
    if (!entry?.questionUUID) continue;
    const current = merged.answers[entry.questionUUID];
    const entryMs = new Date(entry.clientUpdatedAt).getTime();
    const currentMs = current
      ? new Date(current.clientUpdatedAt).getTime()
      : 0;

    if (!current || entryMs > currentMs) {
      merged.answers[entry.questionUUID] = {
        ...entry,
        synced: false,
      };
      if (!entry.synced || entryMs > currentMs) {
        hasUnsynced = true;
      }
    }
  }

  merged.updatedAt = new Date().toISOString();
  return { merged, hasUnsynced };
}

export function getUnsyncedAnswers(
  store: LocalAnswerStore,
): LocalAnswerEntry[] {
  return Object.values(store.answers).filter((item) => item && !item.synced);
}
