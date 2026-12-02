"use client";

import { useLocale, useTranslations } from "next-intl";
import { ErrorDetails } from "@/components/error-details";
import { getLanguageName, type DisplayLocale } from "@/components/language-display";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { useDescribeError } from "@/hooks/use-describe-error";
import type { useReportedJob } from "@/hooks/use-reported-job";
import type { SupportReportInput } from "@/lib/support-types";
import { ReportFacts, type ReportFact } from "./report-facts";
import { errorBox, fieldHint } from "./support-styles";

/** What a new post will carry besides what its author writes, read-only, and whether operators may open the files. */
export function ReportPreview({
  allowFileAccess,
  disabled,
  onAllowFileAccess,
  report,
  reported,
}: {
  allowFileAccess: boolean;
  disabled: boolean;
  onAllowFileAccess: (allowed: boolean) => void;
  report: SupportReportInput;
  reported: ReturnType<typeof useReportedJob>;
}) {
  const t = useTranslations("SupportReport");
  const tForm = useTranslations("SupportForm");
  const locale = useLocale() as DisplayLocale;
  const { describeFailureReason } = useDescribeError();
  const { job } = reported;

  const facts: ReportFact[] = [
    ...(job
      ? [
          { label: t("facts.file"), value: job.sourceDocumentName || t("unnamedFile") },
          {
            label: t("facts.languages"),
            value: `${getLanguageName(job.sourceLanguage, locale)} → ${getLanguageName(job.targetLanguage, locale)}`,
          },
          { label: t("facts.jobStatus"), value: t(`jobStatus.${job.status}`) },
          {
            label: t("facts.failure"),
            value: job.status === "failed" ? describeFailureReason(job.errorCode, job.errorParams) : null,
          },
          { label: t("facts.glossaries"), value: reported.glossaryNames.join(", ") },
        ]
      : []),
    { label: t("facts.errorCode"), value: report.errorCode ?? job?.errorCode },
    { label: t("facts.requestId"), value: report.requestId },
    { label: t("facts.screen"), value: report.screen },
  ];

  return (
    <section aria-labelledby="support-report-preview" className="rounded-[8px] border border-[#ddd7e7] bg-[#fbfafc] p-4">
      <h2 className="text-[13px] font-bold text-[#21175c]" id="support-report-preview">
        {tForm("reportTitle")}
      </h2>
      <p className={`${fieldHint} mb-3 mt-0.5`}>{tForm("reportHint")}</p>
      {reported.error ? (
        <div className={`${errorBox} mb-3`} role="alert">
          <ErrorDetails error={reported.error} />
        </div>
      ) : null}
      {reported.isLoading ? (
        <div className="space-y-2" role="status">
          <span className="sr-only">{tForm("loadingReport")}</span>
          <Skeleton className="h-4 w-3/5" />
          <Skeleton className="h-4 w-2/5" />
        </div>
      ) : (
        <ReportFacts facts={facts} />
      )}
      {report.jobId ? (
        <div className="mt-4 flex items-start gap-2.5 border-t border-[#ebe7f0] pt-3.5">
          <Checkbox
            aria-describedby="support-file-access-hint"
            checked={allowFileAccess}
            className="mt-0.5 border-[#8f84ad] data-[state=checked]:border-[#21175c] data-[state=checked]:bg-[#21175c]"
            disabled={disabled}
            id="support-file-access"
            onCheckedChange={(value) => onAllowFileAccess(value === true)}
          />
          <div>
            <label className="cursor-pointer text-[13px] font-semibold text-[#302a3a]" htmlFor="support-file-access">
              {tForm("allowFileAccess")}
            </label>
            <p className={fieldHint} id="support-file-access-hint">
              {tForm("allowFileAccessHint")}
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}
