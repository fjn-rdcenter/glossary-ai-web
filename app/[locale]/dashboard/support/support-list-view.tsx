"use client";

import { LifeBuoy, Plus, RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { ErrorDetails } from "@/components/error-details";
import { SupportListFilterBar } from "@/components/support/support-list-filters";
import { SupportListItem } from "@/components/support/support-list-item";
import { SupportPageFrame } from "@/components/support/support-page-frame";
import { SupportPagination } from "@/components/support/support-pagination";
import { errorBox, iconButton, primaryButton } from "@/components/support/support-styles";
import { Skeleton } from "@/components/ui/skeleton";
import { useSupportList } from "@/hooks/use-support-list";
import { useSupportMe } from "@/hooks/use-support-me";
import { Link } from "@/i18n/routing";
import { listFiltersQuery, parseListFilters, selectTab, type SupportListFilters } from "@/lib/support-list-params";
import { SUPPORT_FORM_PATH } from "@/lib/support-report";
import type { SupportTab } from "@/lib/support-types";

function ListSkeleton({ label }: { label: string }) {
  return (
    <div className="space-y-px" role="status">
      <span className="sr-only">{label}</span>
      {Array.from({ length: 4 }, (_, index) => (
        <div aria-hidden="true" className="space-y-2.5 px-4 py-5 sm:px-6" key={index}>
          <Skeleton className="h-5 w-32 rounded-full" />
          <Skeleton className="h-4 w-3/5" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      ))}
    </div>
  );
}

export function SupportListView() {
  const t = useTranslations("SupportList");
  const me = useSupportMe();
  const requested = parseListFilters(new URLSearchParams(useSearchParams()));
  // An address kept from a time, or a place, with operator rights.
  const isRefusedTab = requested.tab === "handling" && !me.isOperator;
  const filters = isRefusedTab ? selectTab(requested, "public") : requested;
  const isWaitingForRights = requested.tab === "handling" && me.isLoading;
  const { error, isLoading, page, reload } = useSupportList(isWaitingForRights ? null : filters, t("loadError"));

  const show = (next: SupportListFilters) => {
    // Next keeps `useSearchParams` in step with the address.
    window.history.replaceState(null, "", `${window.location.pathname}${listFiltersQuery(next)}`);
  };
  const change = (values: Partial<SupportListFilters>) =>
    show({ ...parseListFilters(new URLSearchParams(window.location.search)), page: 1, ...values });

  const tabs: SupportTab[] = me.isOperator ? ["public", "mine", "handling"] : ["public", "mine"];
  const isFiltered = Boolean(filters.search || filters.category || filters.status || filters.handler);

  return (
    <SupportPageFrame localePath="dashboard/support">
      <section aria-labelledby="support-title">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-[28px] font-bold leading-tight text-[#21175c]" id="support-title">
              {t("title")}
            </h1>
            <p className="mt-1.5 max-w-[720px] text-[13px] leading-5 text-[#676170]">{t("description")}</p>
          </div>
          <Link className={primaryButton} href={SUPPORT_FORM_PATH}>
            <Plus aria-hidden="true" className="size-4" />
            {t("newPost")}
          </Link>
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <div
            className={`inline-grid w-full rounded-[7px] bg-[#f0edf4] p-1 sm:w-auto ${tabs.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}
          >
            {tabs.map((tab) => (
              <button
                aria-pressed={filters.tab === tab}
                className={`h-10 rounded-[5px] px-5 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#21175c] ${filters.tab === tab ? "bg-white text-[#21175c] shadow-sm" : "text-[#625c6a] hover:text-[#21175c]"}`}
                key={tab}
                onClick={() => show(selectTab(filters, tab))}
                type="button"
              >
                {t(`tabs.${tab}`)}
              </button>
            ))}
          </div>
          <p aria-live="polite" className="text-[12px] font-medium text-[#676170] sm:ml-auto">
            {page && !isLoading ? t("total", { count: page.total }) : null}
          </p>
          <button
            aria-label={t("refresh")}
            className={iconButton}
            disabled={isLoading}
            onClick={reload}
            title={t("refresh")}
            type="button"
          >
            <RefreshCw aria-hidden="true" className={`size-4 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>

        <SupportListFilterBar filters={filters} onChange={change} />

        {error ? (
          <div className={`${errorBox} mt-4`} role="alert">
            <ErrorDetails error={error} />
          </div>
        ) : null}

        <div
          aria-busy={isLoading}
          className="relative mt-5 overflow-hidden rounded-[8px] border border-[#ddd7e7] bg-white/78 shadow-[0_16px_45px_rgba(33,23,92,0.07)]"
        >
          {isLoading && page ? <span aria-hidden="true" className="list-loading-progress" /> : null}
          {page && page.items.length > 0 ? (
            <ul className={`transition-opacity duration-200 ${isLoading ? "opacity-60" : ""}`}>
              {page.items.map((post) => (
                <SupportListItem
                  key={post.id}
                  post={post}
                  search={filters.search ?? ""}
                  showHandler={filters.tab === "handling"}
                />
              ))}
            </ul>
          ) : isLoading ? (
            <ListSkeleton label={t("loading")} />
          ) : (
            <div className="content-reveal flex min-h-[260px] flex-col items-center justify-center px-6 text-center text-[13px] text-[#676170]">
              <LifeBuoy aria-hidden="true" className="mb-3 size-8 text-[#a49dab]" />
              {error ? t("loadError") : isFiltered ? t("emptyFiltered") : t(`empty.${filters.tab}`)}
            </div>
          )}
        </div>

        <SupportPagination
          disabled={isLoading}
          onChange={(next) => change({ page: next })}
          page={filters.page}
          pages={page?.pages ?? 1}
        />
      </section>
    </SupportPageFrame>
  );
}
