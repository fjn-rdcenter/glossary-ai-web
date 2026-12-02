"use client";

import { useState } from "react";
import { SupportService } from "@/api";
import type { SupportMe } from "@/lib/support-types";
import { useMountEffect } from "./use-mount-effect";

/**
 * What the user is in Support. `isLoading` ends on failure too, with the rights of an ordinary user: nobody who asked
 * to be anonymous is named because this call failed.
 */
export function useSupportMe() {
  const [me, setMe] = useState<SupportMe | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useMountEffect(() => {
    let cancelled = false;

    SupportService.getMe()
      .then((result) => {
        if (!cancelled) setMe(result);
      })
      .catch((error) => console.error("Failed to load the support rights", error))
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  });

  return { isOperator: me?.isOperator ?? false, canBeAnonymous: me?.canBeAnonymous ?? !isLoading, isLoading };
}
