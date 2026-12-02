"use client";

import { BookOpenText, Download, Eye, LoaderCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { SupportService } from "@/api";
import { getLanguageName, type DisplayLocale } from "@/components/language-display";
import { Switch } from "@/components/ui/switch";
import { useDescribeError } from "@/hooks/use-describe-error";
import type { SupportPostController } from "@/hooks/use-support-post";
import { downloadBlob } from "@/lib/download-blob";
import { getTranslatedFileName } from "@/lib/translation-file-name";
import type { SupportFileKind, SupportPostDetail, SupportReportContext, SupportReportGlossary, SupportReportJob } from "@/lib/support-types";
import { GlossaryTermsDialog } from "./glossary-terms-dialog";
import { ReportFacts, type ReportFact } from "./report-facts";
import { ReportFileDialog } from "./report-file-dialog";
import { SupportTime } from "./support-labels";
import { card, fieldHint, iconButton, outlineButton } from "./support-styles";

function useReportFacts(context: SupportReportContext): ReportFact[] {
  const t = useTranslations("SupportReport");
  const locale = useLocale() as DisplayLocale;
  const { describeFailureReason } = useDescribeError();
  const { job } = context;
  const onOff = (value: boolean) => (value ? t("on") : t("off"));

  const jobFacts: ReportFact[] = job
    ? [
        { label: t("facts.file"), value: job.fileName || t("unnamedFile"), isWide: true },
        {
          label: t("facts.languages"),
          value: `${getLanguageName(job.sourceLanguage, locale)} → ${getLanguageName(job.targetLanguage, locale)}`,
        },
        { label: t("facts.jobStatus"), value: t(`jobStatus.${job.status}`) },
        {
          label: t("facts.failure"),
          value: job.status === "failed" ? describeFailureReason(job.errorCode, job.errorParams) : null,
          isWide: true,
        },
        { label: t("facts.translateImages"), value: onOff(job.isTranslateImage) },
        { label: t("facts.keepSource"), value: onOff(job.keepSource) },
        { label: t("facts.startedAt"), value: <SupportTime iso={job.startedAt} /> },
        { label: t("facts.completedAt"), value: job.completedAt ? <SupportTime iso={job.completedAt} /> : null },
      ]
    : [];

  return [
    ...jobFacts,
    { label: t("facts.errorCode"), value: context.errorCode ?? job?.errorCode, isWide: true },
    { label: t("facts.requestId"), value: context.requestId, isWide: true },
    { label: t("facts.screen"), value: context.screen, isWide: true },
    { label: t("facts.jobId"), value: job?.id, isWide: true },
  ];
}

function ReportFile({
  controller,
  fileName,
  isAvailable,
  kind,
  onOpen,
  postId,
}: {
  controller: SupportPostController;
  fileName: string;
  isAvailable: boolean;
  kind: SupportFileKind;
  onOpen: () => void;
  postId: string;
}) {
  const t = useTranslations("SupportOperator");
  const action = `download-${kind}`;

  const download = () =>
    controller.run(action, t("fileError"), async () => downloadBlob(await SupportService.getFile(postId, kind), fileName));

  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-2.5">
      <span className="text-[13px] font-semibold text-[#302a3a]">{t(`files.${kind}`)}</span>
      {isAvailable ? (
        <span className="flex flex-wrap gap-2">
          <button aria-haspopup="dialog" className={outlineButton} onClick={onOpen} type="button">
            <Eye aria-hidden="true" className="size-4" />
            {t("openFile")}
          </button>
          <button
            aria-label={`${t("download")}: ${t(`files.${kind}`)}`}
            aria-busy={controller.busy === action}
            className={iconButton}
            onClick={() => void download()}
            title={t("download")}
            type="button"
          >
            {controller.busy === action ? (
              <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            ) : (
              <Download aria-hidden="true" className="size-4" />
            )}
          </button>
        </span>
      ) : (
        <span className="text-[12px] text-[#676170]">{t("fileDeleted")}</span>
      )}
    </li>
  );
}

function ReportFiles({ controller, job, postId }: { controller: SupportPostController; job: SupportReportJob; postId: string }) {
  const t = useTranslations("SupportReport");
  const [openKind, setOpenKind] = useState<SupportFileKind | null>(null);
  const source = job.fileName || t("unnamedFile");
  const fileNames = { source, translation: getTranslatedFileName(source, job.targetLanguage) };
  // A job that did not finish never had a translation to delete.
  const kinds: SupportFileKind[] = job.status === "completed" ? ["source", "translation"] : ["source"];
  const isAvailable = { source: job.sourceAvailable, translation: job.translationAvailable };

  return (
    <>
      <ul className="divide-y divide-[#ebe7f0]">
        {kinds.map((kind) => (
          <ReportFile
            controller={controller}
            fileName={fileNames[kind]}
            isAvailable={isAvailable[kind]}
            key={kind}
            kind={kind}
            onOpen={() => setOpenKind(kind)}
            postId={postId}
          />
        ))}
      </ul>
      {openKind ? (
        <ReportFileDialog
          fileName={fileNames[openKind]}
          kind={openKind}
          onClose={(failed) => {
            setOpenKind(null);
            if (failed) controller.refresh();
          }}
          postId={postId}
        />
      ) : null}
    </>
  );
}

function ReportGlossaries({ controller, glossaries, postId }: { controller: SupportPostController; glossaries: SupportReportGlossary[]; postId: string }) {
  const t = useTranslations("SupportOperator");
  const tLabels = useTranslations("SupportLabels");
  const [open, setOpen] = useState<SupportReportGlossary | null>(null);
  const nameOf = (glossary: SupportReportGlossary) => glossary.name || t("unnamedGlossary");

  return (
    <div className="mt-4 border-t border-[#ebe7f0] pt-3">
      <h3 className="text-[12px] font-bold text-[#21175c]">{t("glossaries")}</h3>
      <ul className="divide-y divide-[#ebe7f0]">
        {glossaries.map((glossary) => (
          <li className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[13px]" key={glossary.id}>
            <span className="min-w-0 [overflow-wrap:anywhere]">
              <span className="block font-semibold text-[#302a3a]">{nameOf(glossary)}</span>
              <span className="block text-[12px] text-[#676170]">{t("glossaryOwner", { name: glossary.ownerName || tLabels("deletedUser") })}</span>
            </span>
            {!glossary.isAvailable ? (
              <span className="text-[12px] text-[#676170]">{t("glossaryDeleted")}</span>
            ) : glossary.canOpen ? (
              <button aria-haspopup="dialog" className={outlineButton} onClick={() => setOpen(glossary)} type="button">
                <BookOpenText aria-hidden="true" className="size-4" />
                {t("readTerms")}
              </button>
            ) : null}
          </li>
        ))}
      </ul>
      {open ? (
        <GlossaryTermsDialog
          glossaryId={open.id}
          name={nameOf(open)}
          onClose={(failed) => {
            setOpen(null);
            if (failed) controller.refresh();
          }}
          postId={postId}
        />
      ) : null}
    </div>
  );
}

/** What the system attached to the post. The API sends it to the author and the operators only. */
export function ReportContextPanel({
  announce,
  context,
  controller,
  post,
}: {
  announce: (message: string) => void;
  context: SupportReportContext;
  controller: SupportPostController;
  post: SupportPostDetail;
}) {
  const t = useTranslations("SupportOperator");
  const facts = useReportFacts(context);
  const { job } = context;

  const setFileAccess = async (allowed: boolean) => {
    const succeeded = await controller.run("file-access", t("fileAccessError"), () =>
      SupportService.setFileAccess(post.id, allowed),
    );
    if (succeeded) announce(allowed ? t("fileAccessOn") : t("fileAccessOff"));
  };

  return (
    <section aria-labelledby="support-report-title" className={`${card} p-4 sm:p-5`}>
      <h2 className="text-[14px] font-bold text-[#21175c]" id="support-report-title">
        {t("reportTitle")}
      </h2>
      <p className={`${fieldHint} mb-3 mt-1`}>{t("reportHint")}</p>
      <ReportFacts facts={facts} isNarrow />

      {job ? (
        <div className="mt-4 border-t border-[#ebe7f0] pt-3">
          {post.actions.canSetFileAccess ? (
            <label className="flex cursor-pointer items-start justify-between gap-3 text-[13px] font-semibold text-[#302a3a]">
              <span>
                {t("allowFileAccess")}
                <span className={`${fieldHint} block font-normal`}>{t("allowFileAccessHint")}</span>
              </span>
              <Switch
                checked={context.allowFileAccess}
                className="mt-1 data-[state=checked]:bg-[#21175c] data-[state=unchecked]:bg-[#b9b1c6]"
                onCheckedChange={(allowed) => void setFileAccess(allowed)}
              />
            </label>
          ) : (
            <p className={fieldHint}>{context.allowFileAccess ? t("fileAccessOn") : t("fileAccessOff")}</p>
          )}
          {context.canOpenFiles ? <ReportFiles controller={controller} job={job} postId={post.id} /> : null}
        </div>
      ) : null}

      {context.glossaries.length > 0 ? (
        <ReportGlossaries controller={controller} glossaries={context.glossaries} postId={post.id} />
      ) : null}
    </section>
  );
}
