import axios from "axios";
import { apiClient } from "@/lib/api/axios";
import { Exam, Question } from "@/store/slices/examsSlice";
import { resolveExamLifecyclePhase } from "@/lib/exam/lifecycle";

interface NamedEntity {
  name: string;
  slug?: string;
  uuid?: string;
  id?: string;
}

type MaybeNamedEntity = string | NamedEntity | null | undefined;

export interface ExamQuestionDto {
  question: {
    uuid: string;
    questionCode: string;
    body: string;
    difficulty: string;
    questionType: string;
  };
  scheduleUUID: string;
  sortOrder: number;
}

export interface ExamScheduleDto {
  uuid: string;
  title: string;
  duration: number;
  order: number;
  lessonSubjects?: {
    uuid: string;
    name: string;
    coefficient?: number;
  }[];
  lessons?: {
    uuid: string;
    name: string;
    coefficient?: number;
  }[];
}

export interface ExamDto {
  uuid: string;
  shortId?: string;
  user: string;
  name: string;
  resultPublishAt?: string | null;
  step?: MaybeNamedEntity;
  stepUUID?: string;
  studyField?: MaybeNamedEntity;
  studyFieldUUID?: string;
  academicYear?: string;
  startDateUTC: string;
  shamsiStartDate: string;
  startTime: string;
  endDateUTC: string;
  shamsiEndDate: string;
  endTime: string;
  status: string;
  taraz?: {
    status?: "pending" | "preview" | "processing" | "finalized" | "failed" | null;
    mode?: "preview" | "final" | null;
    participantCount?: number;
    finishedAt?: string | null;
  } | null;
  contributors?: {
    designers?: unknown;
    editors?: unknown;
  } | null;
  designers?: unknown;
  editors?: unknown;
  autoStart: {
    enabled: boolean;
    startAt: string;
    shamsiStartDate: string;
    startTime: string;
  };
  scheduleSettings: {
    enabled: boolean;
    allowScheduleNavigation: boolean;
    useTimeRanges?: boolean;
  };
  schedules: ExamScheduleDto[];
  duration: number;
  examPlan?: MaybeNamedEntity;
  examPlanUUID?: string;
  description: string;
  questions: ExamQuestionDto[];
  questionCount?: number;
  createdAt: string;
  updatedAt: string;
}

function toDisplayText(value: MaybeNamedEntity): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value === "object" && "name" in value) return value.name;
  return "";
}

function isUuidLike(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function looksLikeDisplayName(value: string): boolean {
  return /[\u0600-\u06FF\s]/.test(value);
}

function isEntityId(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (looksLikeDisplayName(trimmed)) return false;
  return isUuidLike(trimmed) || /^[a-zA-Z0-9_-]+$/.test(trimmed);
}

function toEntityUuid(value: MaybeNamedEntity): string {
  if (!value) return "";
  if (typeof value === "string") {
    return isEntityId(value) ? value.trim() : "";
  }
  if (typeof value === "object") {
    if (value.uuid) return value.uuid;
    if (value.id && isEntityId(value.id)) return value.id;
  }
  return "";
}

function readEntityUuid(
  entity: MaybeNamedEntity,
  explicitUuid?: string,
): string {
  if (explicitUuid) return explicitUuid;
  return toEntityUuid(entity);
}

function readContributorText(
  contributors: ExamDto["contributors"],
  field: "designers" | "editors",
  flatValue?: unknown,
): string {
  const value = contributors?.[field] ?? flatValue;

  if (typeof value === "string") return value;
  if (value == null) return "";

  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item === "object" && "name" in item) {
          return String((item as { name?: string }).name ?? "");
        }
        return "";
      })
      .filter(Boolean)
      .join("، ");
  }

  if (typeof value === "object" && "name" in value) {
    return String((value as { name?: string }).name ?? "");
  }

  return String(value);
}

export function normalizeExamDto(raw: Record<string, unknown>): ExamDto {
  const contributors = raw.contributors as ExamDto["contributors"];
  const step = raw.step as MaybeNamedEntity;
  const studyField = raw.studyField as MaybeNamedEntity;
  const examPlan = raw.examPlan as MaybeNamedEntity;

  return {
    ...(raw as unknown as ExamDto),
    stepUUID:
      typeof raw.stepUUID === "string"
        ? raw.stepUUID
        : toEntityUuid(step) || undefined,
    studyFieldUUID:
      typeof raw.studyFieldUUID === "string"
        ? raw.studyFieldUUID
        : toEntityUuid(studyField) || undefined,
    examPlanUUID:
      typeof raw.examPlanUUID === "string"
        ? raw.examPlanUUID
        : toEntityUuid(examPlan) || undefined,
    contributors: contributors ?? null,
    designers: raw.designers,
    editors: raw.editors,
  };
}

function mapQuestions(questions: ExamQuestionDto[], studyField: string): Question[] {
  return questions.map((item, index) => ({
    id: item.sortOrder || index + 1,
    text: item.question?.body || "",
    subject: studyField,
    options: [],
  }));
}

export function mapExamDtoToExam(dto: ExamDto): Exam {
  const studyField = toDisplayText(dto.studyField);
  const mappedQuestions = mapQuestions(
    Array.isArray(dto.questions) ? dto.questions : [],
    studyField,
  );
  const rawCount = dto.questionCount ?? mappedQuestions.length;
  const questionCount =
    Number.isFinite(rawCount) && rawCount > 0 ? Math.floor(Number(rawCount)) : 0;

  return {
    id: dto.shortId || dto.uuid,
    uuid: dto.uuid,
    name: dto.name,
    academicLevel: toDisplayText(dto.step),
    educationalGroup: studyField,
    startDate: dto.shamsiStartDate || null,
    startTime: dto.startTime,
    startDateUTC: dto.startDateUTC,
    endDate: dto.shamsiEndDate || null,
    endTime: dto.endTime,
    endDateUTC: dto.endDateUTC,
    duration: String(dto.duration ?? ""),
    relatedProgram: toDisplayText(dto.examPlan),
    description: dto.description,
    designers: readContributorText(dto.contributors, "designers", dto.designers),
    editors: readContributorText(dto.contributors, "editors", dto.editors),
    autoOpen: dto.autoStart?.enabled ?? false,
    // لیست سبک: بدنه سوال‌ها را نگه نمی‌داریم؛ فقط تعداد
    questions: mappedQuestions,
    questionCount:
      mappedQuestions.length > 0 ? mappedQuestions.length : questionCount,
    createdAt: dto.createdAt,
    status: resolveExamLifecyclePhase(
      { startDateUTC: dto.startDateUTC, endDateUTC: dto.endDateUTC },
      dto.status,
    ),
    tarazStatus: dto.taraz?.status || "pending",
    tarazParticipantCount: dto.taraz?.participantCount ?? 0,
  };
}

export function toShamsiDateString(
  date: { year: number; month: number; day: number } | string | null | undefined,
): string {
  if (!date) return "";
  if (typeof date === "string") return date;
  const month = String(date.month).padStart(2, "0");
  const day = String(date.day).padStart(2, "0");
  return `${date.year}/${month}/${day}`;
}

export function parseShamsiDateString(
  date: string | null | undefined,
): { year: number; month: number; day: number } | null {
  if (!date) return null;
  const parts = date.split("/");
  if (parts.length !== 3) return null;

  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);

  if (!year || !month || !day) return null;
  return { year, month, day };
}

export function getStepOptionFromExam(
  exam: ExamDto,
): { uuid: string; name: string } | null {
  const uuid = readEntityUuid(exam.step, exam.stepUUID);
  if (!uuid) return null;

  return {
    uuid,
    name: toDisplayText(exam.step) || uuid,
  };
}

export function getStudyFieldOptionFromExam(
  exam: ExamDto,
): { uuid: string; name: string } | null {
  const uuid = readEntityUuid(exam.studyField, exam.studyFieldUUID);
  if (!uuid) return null;

  return {
    uuid,
    name: toDisplayText(exam.studyField) || uuid,
  };
}

interface GetExamsResponse {
  message: string;
  exams: ExamDto[];
  pagination?: ExamsPagination;
}

export interface ExamsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface GetExamsParams {
  page?: number;
  limit?: number;
  examPlanUUID?: string;
  status?: string;
  academicYear?: string;
  /** 7d | 30d | 365d | custom */
  datePreset?: string;
  /** ISO date string */
  fromDate?: string;
  /** ISO date string */
  toDate?: string;
  /** شمسی YYYY/MM/DD */
  shamsiFromDate?: string;
  /** شمسی YYYY/MM/DD */
  shamsiToDate?: string;
}

export interface GetExamsResult {
  exams: ExamDto[];
  pagination: ExamsPagination;
}

export async function getExams(
  params: GetExamsParams = {},
): Promise<GetExamsResult> {
  const response = await apiClient.get<GetExamsResponse>("/exams", {
    params: {
      page: params.page ?? 1,
      limit: params.limit ?? 40,
      ...(params.examPlanUUID ? { examPlanUUID: params.examPlanUUID } : {}),
      ...(params.status ? { status: params.status } : {}),
      ...(params.academicYear ? { academicYear: params.academicYear } : {}),
      ...(params.datePreset ? { datePreset: params.datePreset } : {}),
      ...(params.fromDate ? { fromDate: params.fromDate } : {}),
      ...(params.toDate ? { toDate: params.toDate } : {}),
      ...(params.shamsiFromDate ? { shamsiFromDate: params.shamsiFromDate } : {}),
      ...(params.shamsiToDate ? { shamsiToDate: params.shamsiToDate } : {}),
    },
  });

  const exams = (response.data.exams || []).map((exam) =>
    normalizeExamDto(exam as unknown as Record<string, unknown>),
  );

  const pagination = response.data.pagination || {
    page: params.page ?? 1,
    limit: params.limit ?? 40,
    total: exams.length,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  };

  return { exams, pagination };
}

interface GetExamResponse {
  message: string;
  exam: ExamDto;
}

export async function getExamByUuid(uuid: string): Promise<ExamDto | null> {
  try {
    const response = await apiClient.get<GetExamResponse>("/exams/exam", {
      params: { uuid },
    });
    if (!response.data.exam) return null;
    return normalizeExamDto(
      response.data.exam as unknown as Record<string, unknown>,
    );
  } catch {
    return null;
  }
}

export interface CreateExamPayload {
  name: string;
  stepUUID: string;
  studyFieldUUID: string;
  academicYear: string;
  shamsiStartDate: string;
  startTime: string;
  shamsiEndDate: string;
  endTime: string;
  duration: number;
  examPlanUUID?: string;
  description: string;
  status: string;
  contributors: {
    designers: string;
    editors: string;
  };
  autoStart: {
    enabled: boolean;
    shamsiStartDate: string;
    startTime: string;
  };
  shamsiResultPublishDate?: string | null;
  resultPublishTime?: string | null;
}

export async function createExam(payload: CreateExamPayload): Promise<void> {
  try {
    await apiClient.post("/exams/create", payload);
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const message =
        (error.response?.data as { message?: string } | undefined)?.message ||
        "ایجاد آزمون ناموفق بود";
      throw new Error(message);
    }
    throw error;
  }
}

export interface EditExamPayload {
  uuid: string;
  name: string;
  stepUUID: string;
  studyFieldUUID: string;
  academicYear: string;
  shamsiStartDate: string;
  startTime: string;
  shamsiEndDate: string;
  endTime: string;
  duration: number;
  examPlanUUID: string;
  description: string;
  status: string;
  contributors: {
    designers: string;
    editors: string;
  };
  autoStart: {
    enabled: boolean;
    startAt: string;
    shamsiStartDate: string;
    startTime: string;
  };
  scheduleSettings: {
    enabled: boolean;
    allowScheduleNavigation: boolean;
    useTimeRanges?: boolean;
  };
  shamsiResultPublishDate?: string | null;
  resultPublishTime?: string | null;
}

export interface EditExamFormData {
  examName: string;
  stepUUID: string;
  studyFieldUUID: string;
  academicYear: string;
  startDate: { year: number; month: number; day: number } | string | null;
  startTime: string;
  endDate: { year: number; month: number; day: number } | string | null;
  endTime: string;
  duration: string;
  examPlanUUID: string;
  description: string;
  status: string;
  designers: string;
  editors: string;
  autoOpen: boolean;
  /** زمان انتشار نتایج — شمسی مثل startDate */
  resultPublishDate: { year: number; month: number; day: number } | string | null;
  resultPublishTime: string;
}

export function mapExamDtoToEditForm(dto: ExamDto): EditExamFormData {
  let resultPublishDate: EditExamFormData["resultPublishDate"] = null;
  let resultPublishTime = "";
  if (dto.resultPublishAt) {
    const d = new Date(dto.resultPublishAt);
    if (!isNaN(d.getTime())) {
      // DatePicker فقط فرمت `{year, month, day}` را می‌پذیرد.
      // پس ابتدا تاریخ را به زمان محلی ایران تبدیل می‌کنیم و سپس با تقویم فارسی استخراج می‌کنیم.
      const iranOffsetMs = 3.5 * 60 * 60 * 1000;
      const local = new Date(d.getTime() + iranOffsetMs);

      const toAsciiNumber = (value: string) =>
        Number(
          value
            .trim()
            // تبدیل ارقام فارسی/عربی به عدد لاتین
            .replace(/[۰-۹]/g, (ch) => "0123456789"[ch.charCodeAt(0) - 0x06f0])
            .replace(/[٠-٩]/g, (ch) => "0123456789"[ch.charCodeAt(0) - 0x0660]),
        );

      const parts = new Intl.DateTimeFormat(
        "fa-IR-u-ca-persian",
        { year: "numeric", month: "2-digit", day: "2-digit" },
      ).formatToParts(local);

      const yearPart = parts.find((p) => p.type === "year")?.value || "";
      const monthPart = parts.find((p) => p.type === "month")?.value || "";
      const dayPart = parts.find((p) => p.type === "day")?.value || "";

      const year = toAsciiNumber(yearPart);
      const month = toAsciiNumber(monthPart);
      const day = toAsciiNumber(dayPart);

      if (Number.isFinite(year) && Number.isFinite(month) && Number.isFinite(day)) {
        resultPublishDate = { year, month, day };
      }

      const hours = String(local.getUTCHours()).padStart(2, "0");
      const minutes = String(local.getUTCMinutes()).padStart(2, "0");
      resultPublishTime = `${hours}:${minutes}`;
    }
  }
  return {
    examName: dto.name,
    stepUUID: readEntityUuid(dto.step, dto.stepUUID),
    studyFieldUUID: readEntityUuid(dto.studyField, dto.studyFieldUUID),
    academicYear: dto.academicYear || "",
    startDate: parseShamsiDateString(dto.shamsiStartDate) ?? dto.shamsiStartDate,
    startTime: dto.startTime,
    endDate: parseShamsiDateString(dto.shamsiEndDate) ?? dto.shamsiEndDate,
    endTime: dto.endTime,
    duration: String(dto.duration ?? ""),
    examPlanUUID: readEntityUuid(dto.examPlan, dto.examPlanUUID),
    description: dto.description ?? "",
    status: dto.status,
    designers: readContributorText(dto.contributors, "designers", dto.designers),
    editors: readContributorText(dto.contributors, "editors", dto.editors),
    autoOpen: dto.autoStart?.enabled ?? false,
    resultPublishDate,
    resultPublishTime,
  };
}

export function buildEditExamPayload(
  original: ExamDto,
  form: EditExamFormData,
): EditExamPayload {
  const shamsiStartDate =
    toShamsiDateString(form.startDate) || original.shamsiStartDate;
  const shamsiEndDate =
    toShamsiDateString(form.endDate) || original.shamsiEndDate;

  const shamsiResultPublishDate = toShamsiDateString(form.resultPublishDate) || null;

  return {
    uuid: original.uuid,
    name: form.examName.trim(),
    stepUUID: form.stepUUID,
    studyFieldUUID: form.studyFieldUUID,
    academicYear: form.academicYear,
    shamsiStartDate,
    startTime: form.startTime,
    shamsiEndDate,
    endTime: form.endTime,
    duration: Number(form.duration),
    examPlanUUID: form.examPlanUUID,
    description: form.description,
    status: form.status,
    contributors: {
      designers: form.designers,
      editors: form.editors,
    },
    autoStart: {
      enabled: form.autoOpen,
      startAt: original.autoStart?.startAt ?? new Date().toISOString(),
      shamsiStartDate,
      startTime: form.startTime,
    },
    scheduleSettings: original.scheduleSettings ?? {
      enabled: false,
      allowScheduleNavigation: false,
    },
    shamsiResultPublishDate: shamsiResultPublishDate || null,
    resultPublishTime: form.resultPublishTime || null,
  };
}

export async function editExam(payload: EditExamPayload): Promise<void> {
  try {
    await apiClient.put("/exams/edit", payload);
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const message =
        (error.response?.data as { message?: string } | undefined)?.message ||
        "ویرایش آزمون ناموفق بود";
      throw new Error(message);
    }
    throw error;
  }
}

export async function updateExamScheduleSettings(
  uuid: string,
  scheduleSettings: {
    enabled: boolean;
    allowScheduleNavigation: boolean;
    useTimeRanges?: boolean;
  },
): Promise<void> {
  await apiClient.put("/exams/edit", { uuid, scheduleSettings });
}

export interface DeleteExamPayload {
  uuid: string;
}

export async function deleteExam(payload: DeleteExamPayload): Promise<void> {
  await apiClient.delete("/exams/delete", { data: payload });
}

export interface ComputeTarazPreviewPayload {
  examUUID: string;
}

export interface ComputeTarazPreviewResponse {
  message: string;
  ok?: boolean;
  mode?: string;
  tarazStatus?: string | null;
  participantCount?: number;
  updatedCount?: number;
  algorithmVersion?: number | null;
  reason?: string;
}

export async function computeTarazPreview(
  payload: ComputeTarazPreviewPayload,
): Promise<ComputeTarazPreviewResponse> {
  const response = await apiClient.post<ComputeTarazPreviewResponse>(
    "/exams/compute-taraz-preview",
    payload,
    { timeout: 120000 },
  );
  return response.data;
}

export interface ParticipantDto {
  attemptUUID: string;
  studentName: string;
  studentCode?: string;
  status: "entered" | "in-progress" | "finished" | "expired";
  enteredAt?: string | null;
  startedAt?: string | null;
  finishedAt?: string | null;
  deadlineAt?: string | null;
  remainingSeconds?: number | null;
}

export interface ParticipantsResponse {
  participants: ParticipantDto[];
  total: number;
}

export async function getExamParticipants(
  examUUID: string,
): Promise<ParticipantDto[]> {
  const response = await apiClient.get<ParticipantsResponse | ParticipantDto[]>(
    `/exams/${examUUID}/participants`,
  );
  const data = response.data;
  if (Array.isArray(data)) return data;
  return data.participants ?? [];
}

export async function extendAttemptDeadline(
  examUUID: string,
  attemptUUID: string,
  deltaMinutes: number,
): Promise<void> {
  await apiClient.patch(
    `/exams/${examUUID}/participants/${attemptUUID}/extend-deadline`,
    { deltaMinutes },
  );
}
