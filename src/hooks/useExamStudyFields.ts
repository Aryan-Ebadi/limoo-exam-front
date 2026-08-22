import { useEffect, useState } from "react";
import { getStudyFields, StudyFieldDto } from "@/lib/api/studyFields";

interface UseExamStudyFieldsResult {
  studyFields: StudyFieldDto[];
  loading: boolean;
}

export function useExamStudyFields(): UseExamStudyFieldsResult {
  const [studyFields, setStudyFields] = useState<StudyFieldDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    const fetchStudyFields = async () => {
      try {
        setLoading(true);
        const nextStudyFields = await getStudyFields();

        if (!controller.signal.aborted) {
          setStudyFields(nextStudyFields);
        }
      } catch {
        if (!controller.signal.aborted) {
          setStudyFields([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchStudyFields();

    return () => {
      controller.abort();
    };
  }, []);

  return {
    studyFields,
    loading,
  };
}
