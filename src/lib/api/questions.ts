import axios from "axios";
import { apiClient } from "@/lib/api/axios";

export interface QuestionClassificationPayload {
  studyFieldUUID: string;
  topicUUID: string;
  chapterUUID: string;
  lessonUUID: string;
}

export interface CreateQuestionPayload {
  body: string;
  options: Array<{
    text: string;
    isAnswer: boolean;
  }>;
  imageId?: string;
  contributors: {
    designers: string;
    editors: string;
  };
  classifications: QuestionClassificationPayload[];
  difficulty?: string;
  questionType?: string;
  explanation: string;
}

export interface EditQuestionPayload {
  uuid: string;
  body?: string;
  options?: Array<{
    text: string;
    isAnswer: boolean;
  }>;
  imageId?: string;
  contributors?: {
    designers?: string;
    editors?: string;
  };
  classifications?: QuestionClassificationPayload[];
  difficulty?: string;
  questionType?: string;
  explanation?: string;
}

interface UploadQuestionImageResponse {
  message: string;
  media: {
    imageId: string;
    publicId: string;
    filename: string;
    mimetype: string;
    urls: {
      original: string;
      small?: string;
      medium?: string;
      large?: string;
    };
  };
}

export interface QuestionListItemDto {
  uuid: string;
  body: string;
  difficulty?: string;
  questionType?: string;
  explanation?: string;
  image?: {
    imageId?: string;
    publicId?: string;
    filename?: string;
    mimetype?: string;
    urls?: {
      original?: string;
      small?: string;
      medium?: string;
      large?: string;
    };
  };
  classifications?: Array<{
    studyField?: { uuid?: string; name?: string } | string;
    step?: { uuid?: string; name?: string } | string;
    lesson?: { uuid?: string; name?: string } | string;
    chapter?: { uuid?: string; name?: string } | string;
    topic?: { uuid?: string; name?: string } | string;
    studyFieldUUID?: string;
    stepUUID?: string;
    lessonUUID?: string;
    chapterUUID?: string;
    topicUUID?: string;
  }>;
  options?: Array<{
    text: string;
    isAnswer: boolean;
  }>;
}

export interface ExamQuestionListItemDto {
  question: QuestionListItemDto;
  scheduleUUID?: string;
  lessonSubjectUUID?: string;
  sortOrder?: number;
}

interface GetQuestionsResponse {
  message: string;
  questions: QuestionListItemDto[];
}

interface GetExamQuestionsResponse {
  message: string;
  questions: ExamQuestionListItemDto[];
}

interface CreateQuestionResponse {
  message: string;
  question: QuestionListItemDto;
}

export interface GenerateSampleQuestionsResponse {
  message: string;
  createdCount: number;
  targetCount: number;
  questionsPerTarget: number;
  targets: Array<{
    uuid: string;
    name: string;
    parentName?: string;
  }>;
}

export async function createQuestion(
  payload: CreateQuestionPayload,
): Promise<QuestionListItemDto> {
  if (!Array.isArray(payload.options) || payload.options.length !== 4) {
    throw new Error("دقیقاً ۴ گزینه برای سوال الزامی است");
  }
  const answerCount = payload.options.filter((item) => item.isAnswer).length;
  if (answerCount !== 1) {
    throw new Error("دقیقاً یکی از گزینه‌ها باید پاسخ صحیح باشد");
  }
  if (
    Array.isArray(payload.classifications) &&
    payload.classifications.length > 0
  ) {
    const hasInvalidClassification = payload.classifications.some(
      (item) =>
        !item.studyFieldUUID ||
        !item.lessonUUID ||
        !item.chapterUUID ||
        !item.topicUUID,
    );
    if (hasInvalidClassification) {
      throw new Error("اطلاعات برچسب‌های آموزشی کامل نیست");
    }
  }

  try {
    const response = await apiClient.post<CreateQuestionResponse>(
      "/questions/create",
      {
        ...payload,
        classifications: payload.classifications || [],
      },
    );
    const question = response.data?.question;
    if (!question?.uuid) {
      throw new Error("پاسخ سرور برای ایجاد سوال نامعتبر بود");
    }
    return question;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const data = error.response?.data as
        | { message?: string; error?: { message?: string } }
        | undefined;
      const message =
        data?.message ||
        data?.error?.message ||
        "ثبت سوال ناموفق بود";
      throw new Error(message);
    }
    throw error;
  }
}

export async function editQuestion(payload: EditQuestionPayload): Promise<void> {
  try {
    await apiClient.put("/questions/edit", payload);
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const message =
        (error.response?.data as { message?: string } | undefined)?.message ||
        "ویرایش سوال ناموفق بود";
      throw new Error(message);
    }
    throw error;
  }
}

export async function deleteQuestion(payload: {
  uuid?: string;
  questionUUID?: string;
}): Promise<void> {
  try {
    await apiClient.delete("/questions/delete", { data: payload });
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const message =
        (error.response?.data as { message?: string } | undefined)?.message ||
        "حذف سوال ناموفق بود";
      throw new Error(message);
    }
    throw error;
  }
}

import {
  getUploadSizeExceededMessage,
  isUploadFileTooLarge,
} from "@/lib/uploadLimits";

export async function uploadQuestionImage(
  file: File,
): Promise<UploadQuestionImageResponse["media"]> {
  if (isUploadFileTooLarge(file)) {
    throw new Error(getUploadSizeExceededMessage());
  }

  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch("/api/questions/upload-image", {
    method: "POST",
    body: formData,
    credentials: "include",
  });

  if (!response.ok) {
    let message = `Failed to upload image: ${response.status}`;
    try {
      const data = (await response.json()) as {
        error?: string;
        message?: string;
      };
      if (data?.error || data?.message) {
        message = data.error || data.message || message;
      }
    } catch {
      // ignore JSON parse errors
    }
    throw new Error(message);
  }

  const data = (await response.json()) as UploadQuestionImageResponse;
  return data.media;
}

export async function getQuestions(params?: {
  studyFieldUUID?: string;
  lessonUUID?: string;
  chapterUUID?: string;
  topicUUID?: string;
  difficulty?: string;
  questionType?: string;
  limit?: number;
}): Promise<QuestionListItemDto[]> {
  const mappedParams = params
    ? {
        studyField: params.studyFieldUUID,
        studyFieldUUID: params.studyFieldUUID,
        lesson: params.lessonUUID,
        lessonUUID: params.lessonUUID,
        chapter: params.chapterUUID,
        chapterUUID: params.chapterUUID,
        topic: params.topicUUID,
        topicUUID: params.topicUUID,
        difficulty: params.difficulty,
        questionType: params.questionType,
        limit: params.limit,
      }
    : undefined;
  const response = await apiClient.get<GetQuestionsResponse>("/questions", {
    params: mappedParams,
  });
  return response.data.questions || [];
}

export async function getExamQuestions(params: {
  examUUID: string;
  scheduleUUID?: string;
}): Promise<ExamQuestionListItemDto[]> {
  const response = await apiClient.get<GetExamQuestionsResponse>("/exam-questions", {
    params,
  });
  return response.data.questions || [];
}

export async function addExamQuestion(payload: {
  examUUID: string;
  questionUUID: string;
  scheduleUUID?: string;
  lessonSubjectUUID?: string;
  sortOrder?: number;
}): Promise<void> {
  try {
    await apiClient.post("/exam-questions/add", payload);
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const message =
        (error.response?.data as { message?: string } | undefined)?.message ||
        "افزودن سوال به آزمون ناموفق بود";
      throw new Error(message);
    }
    throw error;
  }
}

export async function generateSampleQuestions(
  examUUID: string,
): Promise<GenerateSampleQuestionsResponse> {
  try {
    const response = await apiClient.post<GenerateSampleQuestionsResponse>(
      "/exam-questions/generate-sample",
      { examUUID },
      { timeout: 120000 },
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const message =
        (error.response?.data as { message?: string } | undefined)?.message ||
        "تولید سوالات آزمایشی ناموفق بود";
      throw new Error(message);
    }
    throw error;
  }
}

export async function removeExamQuestion(payload: {
  examUUID: string;
  questionUUID: string;
}): Promise<void> {
  try {
    await apiClient.delete("/exam-questions/remove", { data: payload });
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const message =
        (error.response?.data as { message?: string } | undefined)?.message ||
        "حذف سوال از آزمون ناموفق بود";
      throw new Error(message);
    }
    throw error;
  }
}

export async function editExamQuestion(payload: {
  examUUID: string;
  questionUUID: string;
  scheduleUUID?: string;
  lessonSubjectUUID?: string;
  sortOrder?: number;
}): Promise<void> {
  try {
    await apiClient.put("/exam-questions/edit", payload);
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const message =
        (error.response?.data as { message?: string } | undefined)?.message ||
        "ویرایش سوال آزمون ناموفق بود";
      throw new Error(message);
    }
    throw error;
  }
}

export async function reorderExamQuestions(payload: {
  examUUID: string;
  items: Array<{
    questionUUID: string;
    sortOrder: number;
    scheduleUUID?: string;
    lessonSubjectUUID?: string;
  }>;
}): Promise<void> {
  try {
    await apiClient.put("/exam-questions/reorder", payload);
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const message =
        (error.response?.data as { message?: string } | undefined)?.message ||
        "مرتب‌سازی سوالات آزمون ناموفق بود";
      throw new Error(message);
    }
    throw error;
  }
}
