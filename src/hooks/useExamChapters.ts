"use client";

import { useEffect, useState } from "react";
import { ChapterDto, getChapters } from "@/lib/api/chapters";

interface UseExamChaptersResult {
  chapters: ChapterDto[];
  loading: boolean;
}

export function useExamChapters(stepUUID?: string): UseExamChaptersResult {
  const [chapters, setChapters] = useState<ChapterDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    const fetchChapters = async () => {
      try {
        setLoading(true);
        const nextChapters = await getChapters(stepUUID);

        if (!controller.signal.aborted) {
          setChapters(nextChapters);
        }
      } catch {
        if (!controller.signal.aborted) {
          setChapters([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchChapters();

    return () => {
      controller.abort();
    };
  }, [stepUUID]);

  return {
    chapters,
    loading,
  };
}
