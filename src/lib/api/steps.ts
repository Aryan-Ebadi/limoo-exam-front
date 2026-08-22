import { apiClient } from "@/lib/api/axios";

export interface StepDto {
  uuid: string;
  name: string;
  slug?: string;
}

interface GetStepsResponse {
  message: string;
  steps: StepDto[];
}

export async function getSteps(): Promise<StepDto[]> {
  const response = await apiClient.get<GetStepsResponse>("/steps");
  return response.data.steps || [];
}
