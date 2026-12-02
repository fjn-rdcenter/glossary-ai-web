"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { iconButton } from "./support-styles";

export function SupportPagination({
  disabled = false,
  onChange,
  page,
  pages,
}: {
  disabled?: boolean;
  onChange: (page: number) => void;
  page: number;
  pages: number;
}) {
  const t = useTranslations("SupportList");
  if (pages <= 1 && page <= 1) return null;

  return (
    <nav aria-label={t("pagination")} className="mt-5 flex items-center justify-center gap-3">
      <button
        aria-label={t("previousPage")}
        className={iconButton}
        disabled={disabled || page <= 1}
        onClick={() => onChange(Math.min(page - 1, Math.max(1, pages)))}
        type="button"
      >
        <ChevronLeft aria-hidden="true" className="size-4" />
      </button>
      <span aria-live="polite" className="min-w-24 text-center text-[12px] font-semibold text-[#5f5968]">
        {t("page", { page, pages: Math.max(1, pages) })}
      </span>
      <button
        aria-label={t("nextPage")}
        className={iconButton}
        disabled={disabled || page >= pages}
        onClick={() => onChange(page + 1)}
        type="button"
      >
        <ChevronRight aria-hidden="true" className="size-4" />
      </button>
    </nav>
  );
}
