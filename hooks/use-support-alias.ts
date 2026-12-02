"use client";

import { useTranslations } from "next-intl";
import { useCallback } from "react";

/** Turns an alias key ("rabbit.quirky") into the name shown in the current locale. */
export function useSupportAlias() {
  const t = useTranslations("SupportAliases");
  const tLabels = useTranslations("SupportLabels");

  return useCallback(
    (alias: string): string => {
      const [animal, mood] = alias.split(".");
      // A key from a newer API than this build.
      if (!t.has(`animals.${animal}`) || !t.has(`moods.${mood}`)) return tLabels("anonymous");
      return t("format", { animal: t(`animals.${animal}`), mood: t(`moods.${mood}`) });
    },
    [t, tLabels],
  );
}
