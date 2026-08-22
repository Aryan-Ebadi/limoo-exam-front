import { apiClient } from "@/lib/api/axios";

export interface StudyFieldDto {
  uuid: string;
  name: string;
  slug?: string;
}

interface GetStudyFieldsResponse {
  message: string;
  studyFields: StudyFieldDto[];
}

export async function getStudyFields(): Promise<StudyFieldDto[]> {
  const response = await apiClient.get<GetStudyFieldsResponse>("/study-fields");
  return response.data.studyFields || [];
}
