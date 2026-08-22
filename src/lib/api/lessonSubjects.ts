import { apiClient } from "@/lib/api/axios";

export interface LessonSubjectDto {
  uuid: string;
  name: string;
  coefficient?: number;
}

interface GetLessonSubjectsResponse {
  message: string;
  lessonSubjects: LessonSubjectDto[];
}

export async function getLessonSubjects(params: {
  studyFieldUUID?: string;
  examUUID?: string;
}): Promise<LessonSubjectDto[]> {
  const response = await apiClient.get<GetLessonSubjectsResponse>(
    "/lesson-subjects",
    { params },
  );
  return response.data.lessonSubjects || [];
}
