"use client";

import { useState } from "react";
import { SupportService } from "@/api";
import { isAbortError } from "@/lib/api-error";
import type { UiError } from "@/lib/error-message";
import { listFiltersQuery, listRequest, type SupportListFilters } from "@/lib/support-list-params";
import type { SupportPage, SupportPostSummary } from "@/lib/support-types";
import { useDescribeError } from "./use-describe-error";
import { useKeyedMountEffect } from "./use-keyed-mount-effect";
import { useLatest } from "./use-latest";

/** One page of posts. Null filters load nothing yet; `title` heads a failure. */
export function useSupportList(filters: SupportListFilters | null, title: string) {
  const { describeError } = useDescribeError();
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<{ tab: string; page: SupportPage<SupportPostSummary> } | null>(null);
  const [error, setError] = useState<UiError | null>(null);
  const [settledKey, setSettledKey] = useState<string | null>(null);
  const latest = useLatest({ describeError, title });

  const key = filters ? `${version}:${listFiltersQuery(filters)}` : null;

  useKeyedMountEffect(key, () => {
    if (!filters) return;
    let cancelled = false;

    SupportService.listPosts(listRequest(filters))
      .then((page) => {
        if (cancelled) return;
        setResult({ tab: filters.tab, page });
        setError(null);
      })
      .catch((failure) => {
        if (cancelled || isAbortError(failure)) return;
        console.error("Failed to load support posts", failure);
        setError(latest.current.describeError(failure, latest.current.title));
      })
      .finally(() => {
        if (!cancelled) setSettledKey(key);
      });

    return () => {
      cancelled = true;
    };
  });

  return {
    // Another tab's posts are not what was asked for; another page's stay on screen while the next one loads.
    page: result && result.tab === filters?.tab ? result.page : null,
    isLoading: key === null || settledKey !== key,
    error: settledKey === key ? error : null,
    reload: () => setVersion((current) => current + 1),
  };
}
