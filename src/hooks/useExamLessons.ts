import { useEffect, useState } from "react";
import { getLessons, LessonDto } from "@/lib/api/lessons";

interface UseExamLessonsResult {
  lessons: LessonDto[];
  loading: boolean;
}

export function useExamLessons(params?: {
  stepUUID?: string;
  studyFieldUUID?: string;
}): UseExamLessonsResult {
  const stepUUID = params?.stepUUID;
  const studyFieldUUID = params?.studyFieldUUID;
  const [lessons, setLessons] = useState<LessonDto[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!stepUUID || !studyFieldUUID) {
      setLessons([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const fetchLessons = async () => {
      try {
        setLoading(true);
        const nextLessons = await getLessons({ stepUUID, studyFieldUUID });

        if (!controller.signal.aborted) {
          setLessons(nextLessons);
        }
      } catch {
        if (!controller.signal.aborted) {
          setLessons([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchLessons();

    return () => {
      controller.abort();
    };
  }, [stepUUID, studyFieldUUID]);

  return {
    lessons,
    loading,
  };
}
