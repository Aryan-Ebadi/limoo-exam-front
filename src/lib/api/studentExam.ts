import { apiClient } from "@/lib/api/axios";

export type StudentExamInfo = {
  uuid: string;
  shortId?: string | null;
  name: string;
  description: string;
  duration: number;
  startDateUTC?: string;
  endDateUTC?: string;
  shamsiStartDate?: string;
  startTime?: string;
  shamsiEndDate?: string;
  endTime?: string;
  scheduleSettings?: {
    enabled: boolean;
    allowScheduleNavigation: boolean;
    useTimeRanges: boolean;
  };
};

export type StudentExamAttempt = {
  uuid: string;
  status: "entered" | "in-progress" | "finished" | "expired" | string;
  enteredAt?: string | null;
  startedAt?: string | null;
  deadlineAt?: string | null;
  finishedAt?: string | null;
  remainingSeconds?: number | null;
};

export type StudentExamQuestionOption = {
  index: number;
  text: string;
};

export type StudentExamQuestion = {
  uuid: string;
  number: number;
  body: string;
  image?: {
    urls?: {
      original?: string | null;
      small?: string | null;
      medium?: string | null;
      large?: string | null;
    };
  } | null;
  options: StudentExamQuestionOption[];
  scheduleUUID?: string | null;
  lessonSubjectUUID?: string | null;
  subjectName: string;
  sortOrder: number;
};

export type StudentExamSubject = {
  name: string;
  questions: StudentExamQuestion[];
};

export type StudentExamOverlapSubTitle = {
  uuid: string;
  name: string;
};

export type StudentExamOverlapGroup = {
  parentLessonSubjectUUID: string;
  parentName: string;
  scheduleUUID?: string | null;
  subTitles: StudentExamOverlapSubTitle[];
};

export type StudentExamSchedule = {
  uuid: string;
  title: string;
  duration: number;
  order: number;
};

export type StudentExamBookletWindow = {
  index: number;
  uuid: string;
  title: string;
  duration: number;
  durationSeconds?: number;
  startsAt: string;
  endsAt: string;
  remainingSeconds: number;
  isExpired: boolean;
  isCurrent: boolean;
};

export type StudentExamBookletState = {
  mode: "booklet";
  currentIndex: number;
  currentScheduleUUID: string | null;
  bookletEndsAt: string | null;
  bookletRemainingSeconds: number;
  bookletDurationSeconds: number;
  windows: StudentExamBookletWindow[];
};

/** دلیل ماشین‌خوان پاسخ‌های خطای سرور */
export type StudentExamReason =
  | "personal_time_ended"
  | "exam_window_ended"
  | "exam_window_not_started"
  | "exam_window_closed"
  | "not_enough_time_to_start"
  | "attempt_missing"
  | "profile_incomplete";

export type StudentExamEnterResponse = {
  message?: string;
  reason?: StudentExamReason;
  exam: StudentExamInfo;
  attempt: StudentExamAttempt | null;
  serverTime?: string;
  canStart?: boolean;
  canContinue?: boolean;
};

export type StudentExamStartResponse = StudentExamQuestionsResponse & {
  alreadyStarted?: boolean;
  reason?: StudentExamReason;
};

export type StudentExamSessionResponse = {
  message?: string;
  reason?: StudentExamReason;
  exam: StudentExamInfo;
  attempt: StudentExamAttempt | null;
  bookletState?: StudentExamBookletState | null;
  plan?: { mode: "lesson" | "booklet"; durationMinutes: number };
  serverTime?: string;
};

export type StudentExamAnswerStatus = "answered" | "skipped" | "doubtful";

export type StudentExamAnswerRecord = {
  questionUUID: string;
  selectedOptionIndex: number | null;
  status: StudentExamAnswerStatus | null;
  clientUpdatedAt: string;
  updatedAt?: string | null;
};

export type StudentExamQuestionsResponse = {
  message?: string;
  reason?: StudentExamReason;
  serverTime?: string;
  plan?: { mode: "lesson" | "booklet"; durationMinutes: number };
  student?: {
    firstName?: string;
    lastName?: string;
    fullName?: string;
  };
  exam: StudentExamInfo;
  attempt: StudentExamAttempt | null;
  schedules?: StudentExamSchedule[];
  bookletState?: StudentExamBookletState | null;
  overlapGroups?: StudentExamOverlapGroup[];
  subjects: StudentExamSubject[];
  questions: StudentExamQuestion[];
  answers?: StudentExamAnswerRecord[];
};

export type StudentExamSaveAnswersResponse = {
  message?: string;
  savedCount?: number;
  serverTime?: string;
  answersUpdatedAt?: string | null;
  attempt?: StudentExamAttempt | null;
};

export type StudentExamFinishResponse = {
  message?: string;
  savedCount?: number;
  serverTime?: string;
  alreadyFinished?: boolean;
  exam?: StudentExamInfo;
  attempt?: StudentExamAttempt | null;
};

export async function enterStudentExam(examUUID: string) {
  const response = await apiClient.post<StudentExamEnterResponse>(
    `/student/exams/${examUUID}/enter`,
    {},
    { withCredentials: true, timeout: 20000, validateStatus: () => true },
  );
  return response;
}

export async function startStudentExam(examUUID: string) {
  const response = await apiClient.post<StudentExamStartResponse>(
    `/student/exams/${examUUID}/start`,
    {},
    { withCredentials: true, timeout: 20000, validateStatus: () => true },
  );
  return response;
}

const noStoreHeaders = {
  "Cache-Control": "no-cache",
  Pragma: "no-cache",
};

export async function getStudentExamSession(examUUID: string) {
  const response = await apiClient.get<StudentExamSessionResponse>(
    `/student/exams/${examUUID}/session`,
    {
      withCredentials: true,
      timeout: 20000,
      validateStatus: () => true,
      headers: noStoreHeaders,
      params: { _ts: Date.now() },
    },
  );
  return response;
}

export async function getStudentExamQuestions(examUUID: string) {
  const response = await apiClient.get<StudentExamQuestionsResponse>(
    `/student/exams/${examUUID}/questions`,
    {
      withCredentials: true,
      timeout: 30000,
      validateStatus: () => true,
      headers: noStoreHeaders,
      params: { _ts: Date.now() },
    },
  );
  return response;
}

export async function saveStudentExamAnswers(
  examUUID: string,
  answers: Array<{
    questionUUID: string;
    selectedOptionIndex: number | null;
    status: StudentExamAnswerStatus | null;
    clientUpdatedAt: string;
  }>,
) {
  const response = await apiClient.put<StudentExamSaveAnswersResponse>(
    `/student/exams/${examUUID}/answers`,
    { answers },
    { withCredentials: true, timeout: 20000, validateStatus: () => true },
  );
  return response;
}

export async function finishStudentExam(
  examUUID: string,
  answers: Array<{
    questionUUID: string;
    selectedOptionIndex: number | null;
    status: StudentExamAnswerStatus | null;
    clientUpdatedAt: string;
  }> = [],
) {
  const response = await apiClient.post<StudentExamFinishResponse>(
    `/student/exams/${examUUID}/finish`,
    { answers },
    { withCredentials: true, timeout: 20000, validateStatus: () => true },
  );
  return response;
}
