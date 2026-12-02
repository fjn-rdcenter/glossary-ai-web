"use client";

import { LoaderCircle, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { SupportService } from "@/api";
import { ErrorDetails } from "@/components/error-details";
import { HighlightedText } from "@/components/highlighted-text";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useDescribeError } from "@/hooks/use-describe-error";
import { useKeyedMountEffect } from "@/hooks/use-keyed-mount-effect";
import { useMountEffect } from "@/hooks/use-mount-effect";
import { useReturnFocus } from "@/hooks/use-return-focus";
import type { UiError } from "@/lib/error-message";
import type { SupportGlossaryTerm, SupportPage } from "@/lib/support-types";
import { SupportPagination } from "./support-pagination";
import { dialogContent, errorBox } from "./support-styles";

const PAGE_SIZE = 20;
const SEARCH_DELAY_MS = 300;

/** Reads the terms of a glossary the job used. Mounted while it is open; `onClose` gets whether the API refused them. */
export function GlossaryTermsDialog({
  glossaryId,
  name,
  onClose,
  postId,
}: {
  glossaryId: string;
  name: string;
  onClose: (failed: boolean) => void;
  postId: string;
}) {
  const t = useTranslations("SupportOperator");
  const { describeError } = useDescribeError();
  const returnFocus = useReturnFocus();
  const [query, setQuery] = useState({ page: 1, search: "" });
  const [loaded, setLoaded] = useState<{ query: typeof query; terms: SupportPage<SupportGlossaryTerm> } | null>(null);
  const [failure, setFailure] = useState<{ query: typeof query; error: UiError } | null>(null);
  const timer = useRef<number | null>(null);

  const stopTimer = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  };
  useMountEffect(() => stopTimer);

  useKeyedMountEffect(JSON.stringify(query), () => {
    let cancelled = false;
    SupportService.getGlossaryTerms(postId, glossaryId, {
      page: query.page,
      size: PAGE_SIZE,
      search: query.search || undefined,
    })
      .then((terms) => {
        if (!cancelled) setLoaded({ query, terms });
      })
      .catch((error) => {
        if (cancelled) return;
        console.error("Failed to load the terms of a reported glossary", error);
        setFailure({ query, error: describeError(error, t("termsError")) });
      });
    return () => {
      cancelled = true;
    };
  });

  const error = failure?.query === query ? failure.error : null;
  const isLoading = !error && loaded?.query !== query;
  const terms = loaded?.terms;

  return (
    <Dialog onOpenChange={(open) => (open ? undefined : onClose(error !== null))} open>
      <DialogContent {...returnFocus} className={`${dialogContent} sm:max-w-[760px]`}>
        <DialogHeader className="pr-8 text-left">
          <DialogTitle className="text-[18px] leading-6 text-[#21175c] [overflow-wrap:anywhere]">{name}</DialogTitle>
          <DialogDescription className="text-[#676170]">
            {terms ? t("termCount", { count: terms.total }) : t("termsDescription")}
          </DialogDescription>
        </DialogHeader>
        <label className="relative block">
          <span className="sr-only">{t("searchTerms")}</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#77717f]" />
          <input
            className="h-10 w-full rounded-[7px] border border-[#d8d2e1] bg-white pl-9 pr-3 text-[13px] outline-none focus:border-[#6750a4] focus:ring-2 focus:ring-[#6750a4]/15"
            onChange={(event) => {
              const search = event.target.value.trim();
              stopTimer();
              timer.current = window.setTimeout(() => setQuery({ page: 1, search }), SEARCH_DELAY_MS);
            }}
            placeholder={t("searchTerms")}
            type="search"
          />
        </label>

        {error ? (
          <div className={errorBox} role="alert">
            <ErrorDetails error={error} />
          </div>
        ) : null}

        <div aria-busy={isLoading} className={`min-h-[180px] overflow-x-auto rounded-[7px] border border-[#e7e2eb] ${isLoading && terms ? "opacity-60" : ""}`}>
          {terms && terms.items.length > 0 ? (
            <table className="w-full min-w-[420px] table-fixed text-left text-[13px]">
              <thead className="bg-[#f7f5f9] text-[11px] uppercase text-[#676170]">
                <tr>
                  <th className="px-4 py-2.5" scope="col">
                    {t("sourceTerm")}
                  </th>
                  <th className="px-4 py-2.5" scope="col">
                    {t("targetTerm")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {terms.items.map((term) => (
                  <tr className="border-t border-[#efebf3] align-top" key={term.id}>
                    <td className="px-4 py-2.5 [overflow-wrap:anywhere]">
                      <HighlightedText search={loaded.query.search} text={term.source ?? ""} />
                    </td>
                    <td className="px-4 py-2.5 [overflow-wrap:anywhere]">
                      <HighlightedText search={loaded.query.search} text={term.target ?? ""} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="grid min-h-[180px] place-items-center px-4 text-center text-[13px] text-[#676170]" role="status">
              {isLoading ? (
                <span className="inline-flex items-center gap-2">
                  <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                  {t("loadingTerms")}
                </span>
              ) : error ? null : (
                t("noTerms")
              )}
            </p>
          )}
        </div>
        <SupportPagination
          disabled={isLoading}
          onChange={(page) => setQuery((current) => ({ ...current, page }))}
          page={query.page}
          pages={terms?.pages ?? 1}
        />
      </DialogContent>
    </Dialog>
  );
}
