import { apiClient } from "@/lib/api/axios";

export interface ExamPlanDto {
  uuid: string;
  name: string;
  description?: string;
}

interface GetExamPlansResponse {
  message: string;
  examPlans: ExamPlanDto[];
}

export async function getExamPlans(): Promise<ExamPlanDto[]> {
  const response = await apiClient.get<GetExamPlansResponse>("/exam-plans");
  return response.data.examPlans || [];
}

export interface CreateExamPlanPayload {
  name: string;
  description?: string;
}

export async function createExamPlan(
  payload: CreateExamPlanPayload,
): Promise<void> {
  await apiClient.post("/exam-plans/create", payload);
}

export interface UpdateExamPlanPayload {
  uuid: string;
  name: string;
  description?: string;
}

export async function updateExamPlan(
  payload: UpdateExamPlanPayload,
): Promise<void> {
  await apiClient.put("/exam-plans/edit", payload);
}

export interface DeleteExamPlanPayload {
  uuid: string;
}

export async function deleteExamPlan(
  payload: DeleteExamPlanPayload,
): Promise<void> {
  await apiClient.delete("/exam-plans/delete", { data: payload });
}
