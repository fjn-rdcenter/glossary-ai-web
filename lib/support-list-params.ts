/** The support list's filters, kept in the address so that going back to the list restores them. */

import type { SupportCategory, SupportPostListParams, SupportSort, SupportStatus, SupportTab } from "./support-types";

export const SUPPORT_CATEGORIES = ["bug", "feature", "other"] as const satisfies readonly SupportCategory[];
export const SUPPORT_STATUSES = [
  "new",
  "in_progress",
  "resolved",
  "not_planned",
] as const satisfies readonly SupportStatus[];
export const SUPPORT_SORTS = ["activity", "upvotes"] as const satisfies readonly SupportSort[];
const TABS = ["public", "mine", "handling"] as const satisfies readonly SupportTab[];
const PAGE_SIZE = 20;
const SEARCH_MAX = 200;
const HANDLER_MAX = 36;

export type SupportListFilters = Omit<SupportPostListParams, "size"> & { page: number; sort: SupportSort };

function oneOf<T extends string>(values: readonly T[], value: string | null): T | undefined {
  return values.find((candidate) => candidate === value);
}

export function parseListFilters(params: URLSearchParams): SupportListFilters {
  const tab = oneOf(TABS, params.get("tab")) ?? "public";
  const page = Number(params.get("page"));
  return {
    tab,
    category: oneOf(SUPPORT_CATEGORIES, params.get("category")),
    status: oneOf(SUPPORT_STATUSES, params.get("status")),
    handler: tab === "handling" ? params.get("handler")?.slice(0, HANDLER_MAX) || undefined : undefined,
    search: params.get("search")?.trim().slice(0, SEARCH_MAX) || undefined,
    sort: oneOf(SUPPORT_SORTS, params.get("sort")) ?? "activity",
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function listFiltersQuery(filters: SupportListFilters): string {
  const params = new URLSearchParams();
  if (filters.tab !== "public") params.set("tab", filters.tab);
  if (filters.category) params.set("category", filters.category);
  if (filters.status) params.set("status", filters.status);
  if (filters.handler) params.set("handler", filters.handler);
  if (filters.search) params.set("search", filters.search);
  if (filters.sort !== "activity") params.set("sort", filters.sort);
  if (filters.page > 1) params.set("page", String(filters.page));
  return params.size > 0 ? `?${params}` : "";
}

/** Switching tab keeps what both tabs filter by. Operators start from what nobody has taken on. */
export function selectTab(filters: SupportListFilters, tab: SupportTab): SupportListFilters {
  if (tab === filters.tab) return filters;
  const start = { ...filters, tab, page: 1, handler: undefined };
  if (tab === "handling") return { ...start, status: "new", handler: "unassigned" };
  return { ...start, status: filters.tab === "handling" ? undefined : filters.status };
}

export function listRequest(filters: SupportListFilters): SupportPostListParams {
  return { ...filters, size: PAGE_SIZE };
}
