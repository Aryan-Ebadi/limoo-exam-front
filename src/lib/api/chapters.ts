import { apiClient } from "@/lib/api/axios";

interface NamedEntity {
  uuid: string;
  name: string;
}

/**
 * بک‌اند این فیلدها را گاهی populate‌شده و گاهی فقط به‌صورت uuid برمی‌گرداند،
 * و در برخی پاسخ‌ها uuid اصلاً وجود ندارد؛ پس ورودی باید ساختار جزئی را هم بپذیرد.
 */
export function getEntityUuid(
  entity: Partial<NamedEntity> | string | undefined | null,
  explicitUuid?: string,
): string {
  if (explicitUuid) return explicitUuid;
  if (!entity) return "";
  if (typeof entity === "string") return entity;
  return entity.uuid ?? "";
}

export interface ChapterDto {
  uuid: string;
  name: string;
  description?: string;
  step?: NamedEntity | string;
  stepUUID?: string;
  studyField?: NamedEntity | string;
  studyFieldUUID?: string;
  lesson?: NamedEntity | string;
  lessonUUID?: string;
}

interface GetChaptersResponse {
  message: string;
  chapters: ChapterDto[];
}

export interface CreateChapterPayload {
  name: string;
  description?: string;
  stepUUID: string;
  lessonUUID: string;
  studyFieldUUID: string;
}

export interface EditChapterPayload extends CreateChapterPayload {
  uuid: string;
}

export async function getChapters(stepUUID?: string): Promise<ChapterDto[]> {
  const response = await apiClient.get<GetChaptersResponse>("/chapters", {
    params: stepUUID ? { stepUUID } : undefined,
  });
  return response.data.chapters || [];
}

export async function createChapter(payload: CreateChapterPayload): Promise<void> {
  await apiClient.post("/chapters/create", payload);
}

export async function editChapter(payload: EditChapterPayload): Promise<void> {
  await apiClient.put("/chapters/edit", payload);
}
