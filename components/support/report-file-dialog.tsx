"use client";

import { Download, LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useState } from "react";
import { SupportService } from "@/api";
import { ErrorDetails } from "@/components/error-details";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useDescribeError } from "@/hooks/use-describe-error";
import { useMountEffect } from "@/hooks/use-mount-effect";
import { useReturnFocus } from "@/hooks/use-return-focus";
import { downloadBlob } from "@/lib/download-blob";
import type { UiError } from "@/lib/error-message";
import type { SupportFileKind } from "@/lib/support-types";
import { dialogContent, errorBox, outlineButton } from "./support-styles";

// The viewer brings a renderer per format, which readers of a post do not need.
const FileViewerPreview = dynamic(() => import("@/components/ui/file-viewer").then((module) => module.FileViewerPreview), {
  ssr: false,
});

/** Shows one of the job's files. Mounted while it is open; `onClose` gets whether the API refused the file. */
export function ReportFileDialog({
  fileName,
  kind,
  onClose,
  postId,
}: {
  fileName: string;
  kind: SupportFileKind;
  onClose: (failed: boolean) => void;
  postId: string;
}) {
  const t = useTranslations("SupportOperator");
  const { describeError } = useDescribeError();
  const returnFocus = useReturnFocus();
  const [blob, setBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<UiError | null>(null);

  useMountEffect(() => {
    let cancelled = false;
    SupportService.getFile(postId, kind)
      .then((file) => {
        if (!cancelled) setBlob(file);
      })
      .catch((fileError) => {
        if (cancelled) return;
        console.error("Failed to open a reported file", fileError);
        setError(describeError(fileError, t("fileError")));
      });
    return () => {
      cancelled = true;
    };
  });

  return (
    <Dialog onOpenChange={(open) => (open ? undefined : onClose(error !== null))} open>
      <DialogContent
        {...returnFocus}
        style={{ scrollbarGutter: "auto" }}
        className={`${dialogContent} grid h-[min(92dvh,920px)] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:max-w-[min(1200px,calc(100%-2rem))]`}
      >
        <DialogHeader className="flex-row flex-wrap items-center gap-3 border-b border-[#e7e2eb] py-3 pl-5 pr-12 text-left">
          <div className="min-w-0 flex-1">
            <DialogTitle className="truncate text-[16px] leading-6 text-[#21175c]" title={fileName}>
              {fileName}
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#676170]">{t(`files.${kind}`)}</DialogDescription>
          </div>
          <button className={outlineButton} disabled={!blob} onClick={() => blob && downloadBlob(blob, fileName)} type="button">
            <Download aria-hidden="true" className="size-4" />
            {t("download")}
          </button>
        </DialogHeader>
        {error ? (
          <div className="grid place-items-center p-6">
            <div className={errorBox} role="alert">
              <ErrorDetails error={error} />
            </div>
          </div>
        ) : blob ? (
          <FileViewerPreview
            className="min-h-0 border-0"
            source={{ kind: "blob", blob, fileName, identityKey: `support:${postId}:${kind}:${blob.size}` }}
          />
        ) : (
          <div className="grid place-items-center text-[13px] text-[#676170]" role="status">
            <span className="inline-flex items-center gap-2">
              <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
              {t("openingFile")}
            </span>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
