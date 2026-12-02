"use client";

import { useState } from "react";
import { GlossaryService, TranslationService } from "@/api";
import type { UiError } from "@/lib/error-message";
import type { TranslationHistoryResponse } from "@/lib/types";
import { useDescribeError } from "./use-describe-error";
import { useKeyedMountEffect } from "./use-keyed-mount-effect";

/** The job a new post reports, with the names of its glossaries, to show what the report will carry. */
export function useReportedJob(jobId: string | null, errorTitle: string) {
  const { describeError } = useDescribeError();
  const [job, setJob] = useState<TranslationHistoryResponse | null>(null);
  const [glossaryNames, setGlossaryNames] = useState<string[]>([]);
  const [error, setError] = useState<UiError | null>(null);

  useKeyedMountEffect(jobId, () => {
    let cancelled = false;
    setJob(null);
    setGlossaryNames([]);
    setError(null);

    TranslationService.getTranslationStatus(jobId as string)
      .then(async (loaded) => {
        if (cancelled) return;
        setJob(loaded);
        const results = await Promise.allSettled((loaded.glossaries ?? []).map((id) => GlossaryService.getGlossaryById(id)));
        if (cancelled) return;
        setGlossaryNames(results.flatMap((result) => (result.status === "fulfilled" ? [result.value.name] : [])));
      })
      .catch((loadError) => {
        if (cancelled) return;
        console.error("Failed to load the reported translation", loadError);
        setError(describeError(loadError, errorTitle));
      });

    return () => {
      cancelled = true;
    };
  });

  return { job, glossaryNames, error, isLoading: jobId !== null && job === null && error === null };
}
