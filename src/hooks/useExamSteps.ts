import { useEffect, useState } from "react";
import { getSteps, StepDto } from "@/lib/api/steps";

interface UseExamStepsResult {
  steps: StepDto[];
  loading: boolean;
}

export function useExamSteps(): UseExamStepsResult {
  const [steps, setSteps] = useState<StepDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    const fetchSteps = async () => {
      try {
        setLoading(true);
        const nextSteps = await getSteps();

        if (!controller.signal.aborted) {
          setSteps(nextSteps);
        }
      } catch {
        if (!controller.signal.aborted) {
          setSteps([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchSteps();

    return () => {
      controller.abort();
    };
  }, []);

  return {
    steps,
    loading,
  };
}
