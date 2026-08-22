import { apiClient } from "@/lib/api/axios";

export interface ScheduleLessonSubTitle {
  uuid: string;
  name: string;
}

export interface ScheduleLessonSubjectRef {
  uuid: string;
  name: string;
  coefficient?: number;
  subTitles?: ScheduleLessonSubTitle[];
}

export interface ExamScheduleItem {
  uuid: string;
  title: string;
  duration: number;
  order: number;
  lessonSubjects?: ScheduleLessonSubjectRef[];
  lessons?: ScheduleLessonSubjectRef[];
}

export function getScheduleLessonSubjects(
  schedule: ExamScheduleItem,
): ScheduleLessonSubjectRef[] {
  return schedule.lessonSubjects ?? schedule.lessons ?? [];
}

interface GetSchedulesResponse {
  message: string;
  schedules: ExamScheduleItem[];
  lessonSubjectSubTitles?: Array<{
    parentLessonSubjectUUID: string;
    scheduleUUID: string;
    subTitles: ScheduleLessonSubTitle[];
  }>;
  scheduleSettings?: {
    enabled: boolean;
    allowScheduleNavigation: boolean;
    useTimeRanges?: boolean;
  };
  duration?: number;
}

export async function getSchedules(examUUID: string): Promise<GetSchedulesResponse> {
  const response = await apiClient.get<GetSchedulesResponse>("/schedules", {
    params: { examUUID },
  });
  return response.data;
}

export interface CreateSchedulePayload {
  examUUID: string;
  title?: string;
  duration: number;
  order?: number;
}

export async function createSchedule(
  payload: CreateSchedulePayload,
): Promise<{ uuid: string } | null> {
  const response = await apiClient.post<{
    schedule?: { uuid?: string };
  }>("/schedules/create", payload);
  const uuid = response.data?.schedule?.uuid;
  return uuid ? { uuid } : null;
}

export interface EditSchedulePayload {
  examUUID: string;
  scheduleUUID: string;
  title?: string;
  duration?: number;
  order?: number;
}

export async function editSchedule(payload: EditSchedulePayload): Promise<void> {
  await apiClient.put("/schedules/edit", payload);
}

export interface DeleteSchedulePayload {
  examUUID: string;
  scheduleUUID: string;
}

export async function deleteSchedule(
  payload: DeleteSchedulePayload,
): Promise<void> {
  await apiClient.delete("/schedules/delete", { data: payload });
}

export interface ReorderSchedulesPayload {
  examUUID: string;
  items: Array<{ scheduleUUID: string; order: number }>;
}

export async function reorderSchedules(
  payload: ReorderSchedulesPayload,
): Promise<void> {
  await apiClient.put("/schedules/reorder", payload);
}

export interface AddScheduleLessonSubjectPayload {
  examUUID: string;
  scheduleUUID: string;
  lessonSubjectUUID: string;
}

export async function addScheduleLessonSubject(
  payload: AddScheduleLessonSubjectPayload,
): Promise<void> {
  await apiClient.post("/schedules/add-lesson-subject", payload);
}

export interface EditScheduleLessonSubjectsPayload {
  examUUID: string;
  scheduleUUID: string;
  lessonSubjectUUIDs: string[];
}

export async function editScheduleLessonSubjects(
  payload: EditScheduleLessonSubjectsPayload,
): Promise<void> {
  await apiClient.put("/schedules/edit-lesson-subjects", payload);
}

export interface RemoveScheduleLessonSubjectPayload {
  examUUID: string;
  scheduleUUID: string;
  lessonSubjectUUID: string;
}

export async function removeScheduleLessonSubject(
  payload: RemoveScheduleLessonSubjectPayload,
): Promise<void> {
  await apiClient.delete("/schedules/remove-lesson-subject", { data: payload });
}

export interface MoveScheduleLessonSubjectPayload {
  examUUID: string;
  fromScheduleUUID: string;
  toScheduleUUID: string;
  lessonSubjectUUID: string;
  toIndex?: number;
}

export async function moveScheduleLessonSubject(
  payload: MoveScheduleLessonSubjectPayload,
): Promise<void> {
  await apiClient.post("/schedules/move-lesson-subject", payload);
}

export interface SetLessonSubjectSubTitlesPayload {
  examUUID: string;
  scheduleUUID: string;
  lessonSubjectUUID: string;
  subTitles: Array<string | { name: string }>;
}

export async function setLessonSubjectSubTitles(
  payload: SetLessonSubjectSubTitlesPayload,
): Promise<void> {
  await apiClient.put("/schedules/set-lesson-subject-subtitles", payload);
}

export interface DeleteLessonSubjectSubTitlesPayload {
  examUUID: string;
  lessonSubjectUUID: string;
}

export async function deleteLessonSubjectSubTitles(
  payload: DeleteLessonSubjectSubTitlesPayload,
): Promise<void> {
  await apiClient.delete("/schedules/lesson-subject-subtitles", {
    data: payload,
  });
}
