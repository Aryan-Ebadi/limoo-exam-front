import { apiClient } from "@/lib/api/axios";

export interface LessonDto {
  uuid: string;
  name: string;
  slug?: string;
}

interface GetLessonsResponse {
  message: string;
  lessons: LessonDto[];
}

export async function getLessons(params?: {
  stepUUID?: string;
  studyFieldUUID?: string;
}): Promise<LessonDto[]> {
  const response = await apiClient.get<GetLessonsResponse>("/lessons", {
    params,
  });
  return response.data.lessons || [];
}
