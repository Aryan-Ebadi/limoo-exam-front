import { apiClient } from "@/lib/api/axios";

interface NamedEntity {
  uuid: string;
  name: string;
}

export interface TopicDto {
  uuid: string;
  name: string;
  description?: string;
  chapter?: NamedEntity | string;
  chapterUUID?: string;
  step?: NamedEntity | string;
  stepUUID?: string;
  studyField?: NamedEntity | string;
  studyFieldUUID?: string;
  lesson?: NamedEntity | string;
  lessonUUID?: string;
}

interface GetTopicsResponse {
  message: string;
  topics: TopicDto[];
}

export interface CreateTopicPayload {
  name: string;
  description?: string;
  chapterUUID: string;
  stepUUID: string;
  lessonUUID: string;
  studyFieldUUID: string;
}

export interface EditTopicPayload extends CreateTopicPayload {
  uuid: string;
}

export async function getTopics(params?: {
  chapterUUID?: string;
  stepUUID?: string;
}): Promise<TopicDto[]> {
  const response = await apiClient.get<GetTopicsResponse>("/topics", {
    params,
  });
  return response.data.topics || [];
}

export async function createTopic(payload: CreateTopicPayload): Promise<void> {
  await apiClient.post("/topics/create", payload);
}

export async function editTopic(payload: EditTopicPayload): Promise<void> {
  await apiClient.put("/topics/edit", payload);
}
