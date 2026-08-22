import { apiClient } from "@/lib/api/axios";
import type {
  StudentExamAttempt,
  StudentExamInfo,
} from "@/lib/api/studentExam";

export type ExamResultReason =
  | "not_participated"
  | "exam_window_not_ended"
  | "personal_time_ended";

export type ExamResultSection = {
  available: boolean;
  label: string;
};

export type ExamResultSubjectStats = {
  lessonSubjectUUID?: string | null;
  name: string;
  order?: number;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  rawPercent: number;
  percent: number;
  taraz?: number | null;
  coefficientUsed?: number | null;
  countryRank?: number | null;
};

export type ExamResultOverall = {
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  rawPercent: number;
  percent: number;
};

export type ExamResultStudent = {
  firstName?: string;
  lastName?: string;
  fullName?: string;
  state?: string;
  town?: string;
  region?: 1 | 2 | 3 | null;
};

export type ExamReportCardResult = {
  uuid: string;
  computedAt?: string;
  scoring?: {
    wrongPenaltyRatio?: number;
  };
  overall: ExamResultOverall;
  subjects: ExamResultSubjectStats[];
  student: ExamResultStudent;
  rankings?: {
    countryRank?: number | null;
    regionRank?: number | null;
  };
  exam: StudentExamInfo;
  attempt: StudentExamAttempt | null;
};

export type ExamResultAccessResponse = {
  message?: string;
  reason?: ExamResultReason;
  canAccess?: boolean;
  serverTime?: string;
  student?: ExamResultStudent;
  exam?: StudentExamInfo;
  attempt?: StudentExamAttempt | null;
  sections?: {
    reportCard?: ExamResultSection;
    answerSheet?: ExamResultSection;
    comparison?: ExamResultSection;
  };
};

export type ExamReportCardResponse = {
  message?: string;
  reason?: ExamResultReason;
  serverTime?: string;
  exam?: StudentExamInfo;
  attempt?: StudentExamAttempt | null;
  result?: ExamReportCardResult;
};

const noStoreHeaders = {
  "Cache-Control": "no-cache",
  Pragma: "no-cache",
};

export async function getExamResultAccess(examUUID: string) {
  const response = await apiClient.get<ExamResultAccessResponse>(
    `/student/exams/${examUUID}/result-access`,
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

export async function getExamReportCard(examUUID: string) {
  const response = await apiClient.get<ExamReportCardResponse>(
    `/student/exams/${examUUID}/report-card`,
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
