import { useEffect, useState } from "react";
import {
  getLessonSubjects,
  type LessonSubjectDto,
} from "@/lib/api/lessonSubjects";

interface UseLessonSubjectsResult {
  lessonSubjects: LessonSubjectDto[];
  loading: boolean;
}

export function useLessonSubjects(
  studyFieldUUID?: string,
): UseLessonSubjectsResult {
  const [lessonSubjects, setLessonSubjects] = useState<LessonSubjectDto[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!studyFieldUUID) {
      setLessonSubjects([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const fetchLessonSubjects = async () => {
      try {
        setLoading(true);
        const nextItems = await getLessonSubjects({ studyFieldUUID });
        if (!controller.signal.aborted) {
          setLessonSubjects(nextItems);
        }
      } catch {
        if (!controller.signal.aborted) {
          setLessonSubjects([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchLessonSubjects();

    return () => {
      controller.abort();
    };
  }, [studyFieldUUID]);

  return { lessonSubjects, loading };
}
