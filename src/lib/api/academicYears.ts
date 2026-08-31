import { apiClient } from "@/lib/api/axios";
import axios from "axios";

export interface AcademicYearDto {
  uuid: string;
  name: string;
  startYear: number;
  endYear: number;
  isActive: boolean;
  sortOrder?: number;
}

interface GetAcademicYearsResponse {
  message: string;
  academicYears: AcademicYearDto[];
}

export async function getAcademicYears(options?: {
  includeInactive?: boolean;
}): Promise<AcademicYearDto[]> {
  const response = await apiClient.get<GetAcademicYearsResponse>(
    "/academic-years",
    {
      params: options?.includeInactive
        ? { includeInactive: true }
        : undefined,
    },
  );
  return response.data.academicYears || [];
}

export interface CreateAcademicYearPayload {
  name: string;
  isActive?: boolean;
  sortOrder?: number;
}

export async function createAcademicYear(
  payload: CreateAcademicYearPayload,
): Promise<void> {
  await apiClient.post("/academic-years/create", payload);
}

export interface UpdateAcademicYearPayload {
  uuid: string;
  name?: string;
  isActive?: boolean;
  sortOrder?: number;
}

export async function updateAcademicYear(
  payload: UpdateAcademicYearPayload,
): Promise<void> {
  try {
    await apiClient.put("/academic-years/edit", payload);
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const message = (error.response?.data as { message?: string } | undefined)
        ?.message;
      if (message) {
        throw new Error(message);
      }
    }
    throw error;
  }
}

export interface DeleteAcademicYearPayload {
  uuid: string;
}

export async function deleteAcademicYear(
  payload: DeleteAcademicYearPayload,
): Promise<void> {
  await apiClient.delete("/academic-years/delete", { data: payload });
}
