import { useEffect, useState } from "react";
import {
  AcademicYearDto,
  getAcademicYears,
} from "@/lib/api/academicYears";

interface UseAcademicYearsResult {
  academicYears: AcademicYearDto[];
  loading: boolean;
}

export function useAcademicYears(options?: {
  includeInactive?: boolean;
}): UseAcademicYearsResult {
  const [academicYears, setAcademicYears] = useState<AcademicYearDto[]>([]);
  const [loading, setLoading] = useState(true);
  const includeInactive = options?.includeInactive ?? false;

  useEffect(() => {
    const controller = new AbortController();

    const fetchYears = async () => {
      try {
        setLoading(true);
        const nextYears = await getAcademicYears({ includeInactive });

        if (!controller.signal.aborted) {
          setAcademicYears(nextYears);
        }
      } catch {
        if (!controller.signal.aborted) {
          setAcademicYears([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchYears();

    return () => {
      controller.abort();
    };
  }, [includeInactive]);

  return {
    academicYears,
    loading,
  };
}
