"use client";

import { ArrowDownWideNarrow, CircleDot, Search, Tags, UserRound, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { SupportService } from "@/api";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { useMountEffect } from "@/hooks/use-mount-effect";
import { SUPPORT_CATEGORIES, SUPPORT_SORTS, SUPPORT_STATUSES, type SupportListFilters } from "@/lib/support-list-params";
import type { SupportOperator } from "@/lib/support-types";
import { selectContent, selectTrigger } from "./support-styles";

const SEARCH_DELAY_MS = 300;
const ALL = "all";

function FilterSelect({
  icon: Icon,
  label,
  onChange,
  options,
  value,
}: {
  icon: LucideIcon;
  label: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  value: string;
}) {
  const shown = options.find((option) => option.value === value)?.label ?? value;

  return (
    <Select onValueChange={onChange} value={value}>
      <SelectTrigger aria-label={`${label}: ${shown}`} className={`${selectTrigger} min-w-0 sm:w-[176px]`}>
        <span className="flex min-w-0 items-center gap-2">
          <Icon aria-hidden="true" className="size-4 shrink-0 text-[#5e5870]" />
          <span className="truncate">{shown}</span>
        </span>
      </SelectTrigger>
      <SelectContent className={selectContent}>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Mounted on the handling tab only: the list of operators is for operators. */
function HandlerSelect({ handler, onChange }: { handler: string | undefined; onChange: (handler?: string) => void }) {
  const t = useTranslations("SupportList");
  const [operators, setOperators] = useState<SupportOperator[]>([]);

  useMountEffect(() => {
    let cancelled = false;
    SupportService.getOperators()
      .then((result) => {
        if (!cancelled) setOperators(result);
      })
      .catch((error) => console.error("Failed to load the operators", error));
    return () => {
      cancelled = true;
    };
  });

  return (
    <FilterSelect
      icon={UserRound}
      label={t("handlerFilter")}
      onChange={(value) => onChange(value === ALL ? undefined : value)}
      options={[
        { value: ALL, label: t("allHandlers") },
        { value: "unassigned", label: t("unassigned") },
        { value: "me", label: t("handledByMe") },
        ...operators.map((operator) => ({ value: operator.id, label: operator.name })),
      ]}
      value={handler ?? ALL}
    />
  );
}

export function SupportListFilterBar({
  filters,
  onChange,
}: {
  filters: SupportListFilters;
  onChange: (change: Partial<SupportListFilters>) => void;
}) {
  const t = useTranslations("SupportList");
  const tLabels = useTranslations("SupportLabels");
  const [search, setSearch] = useState(filters.search ?? "");
  const timer = useRef<number | null>(null);

  const stopTimer = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  };
  useMountEffect(() => stopTimer);

  const handleSearch = (value: string) => {
    setSearch(value);
    stopTimer();
    timer.current = window.setTimeout(() => onChange({ search: value.trim() || undefined }), SEARCH_DELAY_MS);
  };

  return (
    <search className="mt-4 flex flex-col gap-3 xl:flex-row xl:items-center">
      <label className="relative block w-full xl:max-w-[320px]">
        <span className="sr-only">{t("search")}</span>
        <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-[17px] -translate-y-1/2 text-[#77717f]" />
        <input
          className="h-10 w-full rounded-[7px] border border-[#d8d2e1] bg-white/90 pl-10 pr-3 text-[13px] text-[#21175c] outline-none transition focus:border-[#6750a4] focus:ring-2 focus:ring-[#6750a4]/15"
          maxLength={200}
          onChange={(event) => handleSearch(event.target.value)}
          placeholder={t("search")}
          type="search"
          value={search}
        />
      </label>

      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3">
        <FilterSelect
          icon={Tags}
          label={t("categoryFilter")}
          onChange={(value) => onChange({ category: SUPPORT_CATEGORIES.find((category) => category === value) })}
          options={[
            { value: ALL, label: t("allCategories") },
            ...SUPPORT_CATEGORIES.map((category) => ({ value: category, label: tLabels(`category.${category}`) })),
          ]}
          value={filters.category ?? ALL}
        />
        <FilterSelect
          icon={CircleDot}
          label={t("statusFilter")}
          onChange={(value) => onChange({ status: SUPPORT_STATUSES.find((status) => status === value) })}
          options={[
            { value: ALL, label: t("allStatuses") },
            ...SUPPORT_STATUSES.map((status) => ({ value: status, label: tLabels(`status.${status}`) })),
          ]}
          value={filters.status ?? ALL}
        />
        {filters.tab === "handling" ? (
          <HandlerSelect handler={filters.handler} onChange={(handler) => onChange({ handler })} />
        ) : null}
        <FilterSelect
          icon={ArrowDownWideNarrow}
          label={t("sort")}
          onChange={(value) => onChange({ sort: SUPPORT_SORTS.find((sort) => sort === value) })}
          options={SUPPORT_SORTS.map((sort) => ({ value: sort, label: t(`sorts.${sort}`) }))}
          value={filters.sort}
        />
      </div>
    </search>
  );
}
