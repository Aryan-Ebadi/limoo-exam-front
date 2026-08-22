import type { Question, QuestionStatus } from "@/store/slices/examSlice";
import type {
  StudentExamAnswerRecord,
  StudentExamAnswerStatus,
} from "@/lib/api/studentExam";
import type { LocalAnswerEntry, LocalAnswerStore } from "./answerLocalStore";

export function hashStringToOffset(input: string, modulo: number): number {
  if (modulo <= 1) return 0;
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash % modulo;
}

export function buildAnswerPayloadFromRedux(
  questions: Question[],
  answers: Record<number, string>,
  questionStatuses: Record<number, QuestionStatus>,
  timestamps: Record<string, string>,
): LocalAnswerEntry[] {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const uuids = new Set<string>();
  const result: LocalAnswerEntry[] = [];

  const touch = (
    question: Question,
    selectedOptionIndex: number | null,
    status: StudentExamAnswerStatus | null,
  ) => {
    if (!question.uuid || uuids.has(question.uuid)) return;
    uuids.add(question.uuid);
    result.push({
      questionUUID: question.uuid,
      selectedOptionIndex,
      status,
      clientUpdatedAt:
        timestamps[question.uuid] || new Date().toISOString(),
      synced: false,
    });
  };

  for (const [idRaw, answerText] of Object.entries(answers)) {
    const id = Number(idRaw);
    const question = byId.get(id);
    if (!question?.uuid) continue;
    const index = question.options.findIndex((opt) => opt === answerText);
    const status =
      (questionStatuses[id] as StudentExamAnswerStatus | undefined) ||
      (index >= 0 ? "answered" : null);
    touch(question, index >= 0 ? index : null, status);
  }

  for (const [idRaw, status] of Object.entries(questionStatuses)) {
    const id = Number(idRaw);
    const question = byId.get(id);
    if (!question?.uuid || uuids.has(question.uuid)) continue;
    if (!status) continue;
    const answerText = answers[id];
    const index =
      typeof answerText === "string"
        ? question.options.findIndex((opt) => opt === answerText)
        : -1;
    touch(
      question,
      index >= 0 ? index : null,
      status as StudentExamAnswerStatus,
    );
  }

  return result;
}

export function reduxStateFromAnswerStore(
  questions: Question[],
  store: LocalAnswerStore | StudentExamAnswerRecord[] | Record<string, LocalAnswerEntry>,
): {
  answers: Record<number, string>;
  questionStatuses: Record<number, QuestionStatus>;
} {
  const entries: LocalAnswerEntry[] = Array.isArray(store)
    ? store.map((item) => ({
        questionUUID: item.questionUUID,
        selectedOptionIndex:
          typeof item.selectedOptionIndex === "number"
            ? item.selectedOptionIndex
            : null,
        status: item.status || null,
        clientUpdatedAt:
          item.clientUpdatedAt ||
          ("updatedAt" in item && item.updatedAt) ||
          new Date().toISOString(),
        synced: true,
      }))
    : "answers" in store
      ? Object.values(store.answers)
      : Object.values(store);

  const byUUID = new Map(questions.filter((q) => q.uuid).map((q) => [q.uuid!, q]));
  const answers: Record<number, string> = {};
  const questionStatuses: Record<number, QuestionStatus> = {};

  for (const entry of entries) {
    const question = byUUID.get(entry.questionUUID);
    if (!question) continue;

    if (
      typeof entry.selectedOptionIndex === "number" &&
      entry.selectedOptionIndex >= 0 &&
      entry.selectedOptionIndex < question.options.length
    ) {
      answers[question.id] = question.options[entry.selectedOptionIndex];
    }

    if (entry.status) {
      questionStatuses[question.id] = entry.status;
    } else if (answers[question.id]) {
      questionStatuses[question.id] = "answered";
    }
  }

  return { answers, questionStatuses };
}

export function toApiAnswerPayload(entries: LocalAnswerEntry[]) {
  return entries.map((entry) => ({
    questionUUID: entry.questionUUID,
    selectedOptionIndex: entry.selectedOptionIndex,
    status: entry.status,
    clientUpdatedAt: entry.clientUpdatedAt,
  }));
}
