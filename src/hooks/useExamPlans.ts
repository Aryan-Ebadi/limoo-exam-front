import { useEffect, useState } from "react";
import { getExamPlans } from "@/lib/api/examPlans";

export interface ExamPlanOption {
  uuid: string;
  name: string;
  academicYear?: string;
}

interface UseExamPlansResult {
  plans: ExamPlanOption[];
  loading: boolean;
}

export function useExamPlans(options?: {
  academicYear?: string;
}): UseExamPlansResult {
  const [plans, setPlans] = useState<ExamPlanOption[]>([]);
  const [loading, setLoading] = useState(true);
  const academicYear = options?.academicYear || "";

  useEffect(() => {
    const controller = new AbortController();

    const fetchExamPlans = async () => {
      try {
        setLoading(true);
        const nextPlans = await getExamPlans(
          academicYear ? { academicYear } : undefined,
        );

        if (!controller.signal.aborted) {
          setPlans(nextPlans);
        }
      } catch {
        if (!controller.signal.aborted) {
          setPlans([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchExamPlans();

    return () => {
      controller.abort();
    };
  }, [academicYear]);

  return {
    plans,
    loading,
  };
}
