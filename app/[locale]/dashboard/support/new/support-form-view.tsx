"use client";

import { LoaderCircle, Send } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { SupportService } from "@/api";
import { ErrorDetails } from "@/components/error-details";
import { getFileExtension } from "@/components/file-type-tile";
import { AnonymityChoice } from "@/components/support/anonymity-choice";
import { ChoiceGroup } from "@/components/support/choice-group";
import { ReportPreview } from "@/components/support/report-preview";
import { SupportComposer } from "@/components/support/support-composer";
import { BackToSupport, SupportPageFrame } from "@/components/support/support-page-frame";
import { card, errorBox, fieldHint, fieldLabel, noticeBox, primaryButton, textField, textLink } from "@/components/support/support-styles";
import { Skeleton } from "@/components/ui/skeleton";
import { useDescribeError } from "@/hooks/use-describe-error";
import { useReportedJob } from "@/hooks/use-reported-job";
import { useSupportForm } from "@/hooks/use-support-form";
import { useSupportImageUploads } from "@/hooks/use-support-image-uploads";
import { useSupportMe } from "@/hooks/use-support-me";
import { Link, useRouter } from "@/i18n/routing";
import { isApiError } from "@/lib/api-error";
import { uiError, type UiError } from "@/lib/error-message";
import { rememberAnonymous } from "@/lib/support-anonymity";
import type { SupportPostFields } from "@/lib/support-drafts";
import { SUPPORT_CATEGORIES } from "@/lib/support-list-params";
import { languageTag, parseReport, supportPostPath } from "@/lib/support-report";
import { SUPPORT_TITLE_MAX, type SupportReportInput } from "@/lib/support-types";
import type { TranslationHistoryResponse } from "@/lib/types";

/** The proposed title never names the file, because the post may become public. */
function useProposedTitle(report: SupportReportInput | null, job: TranslationHistoryResponse | null): string {
  const t = useTranslations("SupportForm");
  if (job) {
    return t(job.status === "failed" ? "failedJobTitle" : "finishedJobTitle", {
      type: getFileExtension(job.sourceDocumentName ?? ""),
      source: languageTag(job.sourceLanguage),
      target: languageTag(job.targetLanguage),
    });
  }
  return report?.errorCode && !report.jobId ? t("errorTitle", { code: report.errorCode }) : "";
}

function PostForm({
  change,
  changeCategory,
  dropDraft,
  fields,
  isRestored,
  keepDraft,
  report,
  startOver,
}: {
  change: (values: Partial<SupportPostFields>) => void;
  changeCategory: (category: SupportPostFields["category"]) => void;
  dropDraft: () => void;
  fields: SupportPostFields;
  isRestored: boolean;
  keepDraft: () => void;
  report: SupportReportInput | null;
  startOver: () => void;
}) {
  const t = useTranslations("SupportForm");
  const tPost = useTranslations("SupportPost");
  const tLabels = useTranslations("SupportLabels");
  const { describeError } = useDescribeError();
  const router = useRouter();
  const me = useSupportMe();
  const images = useSupportImageUploads();
  const reported = useReportedJob(report?.jobId ?? null, t("jobError"));
  const proposedTitle = useProposedTitle(report, reported.job);
  const titleInput = useRef<HTMLInputElement>(null);
  const [isTitleMissing, setIsTitleMissing] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<UiError | null>(null);
  const [isDraftKept, setIsDraftKept] = useState(false);
  const [reportedPostId, setReportedPostId] = useState<string | null>(null);

  const title = fields.title ?? proposedTitle;
  const attachedReport = fields.category === "bug" ? report : null;
  const canBeAnonymous = me.canBeAnonymous && fields.visibility === "public";

  const send = async (event: FormEvent) => {
    event.preventDefault();
    // Until the rights are known, a post could go out under the name of someone who chose to be anonymous.
    if (isSending || me.isLoading) return;
    setIsDraftKept(false);
    setReportedPostId(null);
    if (!title.trim()) {
      setError(null);
      setIsTitleMissing(true);
      titleInput.current?.focus();
      return;
    }
    if (images.isUploading || images.hasFailed) {
      setError(uiError(images.isUploading ? tPost("waitForImages") : tPost("failedImages")));
      return;
    }

    setIsSending(true);
    setError(null);
    const anonymous = canBeAnonymous && fields.anonymous;
    try {
      const post = await SupportService.createPost({
        category: fields.category,
        visibility: fields.visibility,
        title: title.trim(),
        body: fields.body.trim(),
        anonymous,
        imageIds: images.imageIds,
        ...(attachedReport ? { report: attachedReport } : {}),
        ...(attachedReport?.jobId ? { allowFileAccess: fields.allowFileAccess } : {}),
      });
      dropDraft();
      if (canBeAnonymous) rememberAnonymous(anonymous);
      router.replace(supportPostPath(post.id));
    } catch (sendError) {
      console.error("Failed to create a support post", sendError);
      keepDraft();
      setError(describeError(sendError, t("sendError")));
      const postId = isApiError(sendError) && sendError.code === "SUPPORT_JOB_ALREADY_REPORTED" && sendError.params.postId;
      if (typeof postId === "string") setReportedPostId(postId);
      else setIsDraftKept(true);
      setIsSending(false);
    }
  };

  return (
    <form aria-labelledby="support-form-title" className={`${card} mt-5 space-y-5 p-4 sm:p-6`} noValidate onSubmit={(event) => void send(event)}>
      {isRestored ? (
        <div className={`${noticeBox} flex flex-wrap items-center justify-between gap-2`} role="status">
          {t("draftRestored")}
          <button className={textLink} disabled={isSending} onClick={startOver} type="button">
            {t("startOver")}
          </button>
        </div>
      ) : null}

      <ChoiceGroup
        choices={SUPPORT_CATEGORIES.map((category) => ({
          value: category,
          label: tLabels(`category.${category}`),
          hint: t(`categoryHint.${category}`),
        }))}
        disabled={isSending}
        label={t("category")}
        onChange={changeCategory}
        value={fields.category}
      />

      <div>
        <label className={fieldLabel} htmlFor="support-title">
          {tPost("titleLabel")} <span aria-hidden="true">*</span>
        </label>
        <input
          aria-describedby="support-title-error"
          aria-invalid={isTitleMissing}
          className={`${textField} mt-1.5 h-11`}
          id="support-title"
          maxLength={SUPPORT_TITLE_MAX}
          onChange={(event) => {
            setIsTitleMissing(false);
            change({ title: event.target.value });
          }}
          readOnly={isSending}
          ref={titleInput}
          required
          value={title}
        />
        <p aria-live="polite" className="mt-1 text-[12px] text-[#b42318]" id="support-title-error">
          {isTitleMissing ? tPost("titleRequired") : null}
        </p>
      </div>

      <SupportComposer
        disabled={isSending}
        images={images}
        label={tPost("bodyLabel")}
        onChange={(body) => change({ body })}
        placeholder={t(`bodyPlaceholder.${fields.category}`)}
        rows={6}
        value={fields.body}
      />

      {attachedReport ? (
        <ReportPreview
          allowFileAccess={fields.allowFileAccess}
          disabled={isSending}
          onAllowFileAccess={(allowFileAccess) => change({ allowFileAccess })}
          report={attachedReport}
          reported={reported}
        />
      ) : report ? (
        <p className={noticeBox}>{t("reportLeftOut")}</p>
      ) : null}

      <ChoiceGroup
        choices={[
          { value: "private", label: tLabels("visibility.private"), hint: t("privateHint") },
          { value: "public", label: tLabels("visibility.public"), hint: t("publicHint") },
        ]}
        disabled={isSending}
        label={t("visibility")}
        onChange={(visibility) => change({ visibility, visibilityChosen: true })}
        value={fields.visibility}
      />

      {canBeAnonymous ? (
        <AnonymityChoice
          checked={fields.anonymous}
          disabled={isSending}
          label={t("postAnonymously")}
          onChange={(anonymous) => change({ anonymous })}
        />
      ) : null}

      {error ? (
        <div className={errorBox} role="alert">
          <ErrorDetails error={error} />
          {isDraftKept ? <span className="mt-1 block">{t("draftKept")}</span> : null}
          {reportedPostId ? (
            <Link className={`${textLink} mt-1 inline-block`} href={supportPostPath(reportedPostId)}>
              {t("openReportedPost")}
            </Link>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#ebe7f0] pt-4">
        <p className={`${fieldHint} mr-auto`}>{t("draftHint")}</p>
        <button aria-disabled={isSending || me.isLoading} className={primaryButton} type="submit">
          {isSending ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <Send aria-hidden="true" className="size-4" />}
          {t("send")}
        </button>
      </div>
    </form>
  );
}

function FormContent({ report }: { report: SupportReportInput | null }) {
  const { form, ...actions } = useSupportForm(report);

  if (form) {
    const { version, ...state } = form;
    return <PostForm key={version} {...actions} {...state} />;
  }
  return (
    <div className={`${card} mt-5 space-y-4 p-6`}>
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

export function SupportFormView() {
  const t = useTranslations("SupportForm");
  const params = useSearchParams();

  return (
    <SupportPageFrame localePath="dashboard/support/new" width="form">
      <BackToSupport />
      <h1 className="mt-3 text-[28px] font-bold leading-tight text-[#21175c]" id="support-form-title">
        {t("title")}
      </h1>
      <p className="mt-1.5 text-[13px] leading-5 text-[#676170]">{t("description")}</p>
      {/* Reporting something else from here is another form. */}
      <FormContent key={params.toString()} report={parseReport(new URLSearchParams(params))} />
    </SupportPageFrame>
  );
}
