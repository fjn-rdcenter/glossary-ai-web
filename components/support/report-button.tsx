"use client";

import { Flag, LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { SupportService } from "@/api";
import { ErrorDetails } from "@/components/error-details";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useDescribeError } from "@/hooks/use-describe-error";
import { useFollowLink } from "@/hooks/use-follow-link";
import { useReturnFocus } from "@/hooks/use-return-focus";
import { Link, usePathname } from "@/i18n/routing";
import { isApiError } from "@/lib/api-error";
import type { UiError } from "@/lib/error-message";
import { isOpenStatus, screenOf, supportFormPath, supportPostPath } from "@/lib/support-report";
import type { SupportPostSummary, SupportReportInput } from "@/lib/support-types";
import { errorBox, outlineButton, primaryButton } from "./support-styles";

interface ReportButtonProps {
  report: Omit<SupportReportInput, "screen">;
  className: string;
  iconClassName?: string;
  /** Shows the icon alone, with the label for assistive technology and on hover. */
  iconOnly?: boolean;
  /** Added to the label, so that one of many buttons can be told apart. */
  subject?: string;
  /** Called as the user leaves for the form or an existing post. */
  onNavigate?: () => void;
}

/** "Report": opens the post form filled in with what is known here, or the post the user already has about the job. */
export function ReportButton(props: ReportButtonProps) {
  const t = useTranslations("SupportReport");
  const report = { ...props.report, screen: screenOf(usePathname()) };
  const label = props.subject ? `${t("report")}: ${props.subject}` : t("report");
  const naming = {
    "aria-label": props.iconOnly || props.subject ? label : undefined,
    title: props.iconOnly ? t("report") : undefined,
  };

  if (report.jobId) return <JobReportButton {...props} jobId={report.jobId} naming={naming} report={report} />;
  return (
    <Link {...naming} className={props.className} href={supportFormPath(report)} onClick={props.onNavigate}>
      <ReportContent {...props} />
    </Link>
  );
}

function JobReportButton(
  props: ReportButtonProps & {
    jobId: string;
    naming: { "aria-label": string | undefined; title: string | undefined };
    report: SupportReportInput;
  },
) {
  const t = useTranslations("SupportReport");
  const { describeError } = useDescribeError();
  const followLink = useFollowLink();
  const button = useRef<HTMLButtonElement>(null);
  const returnFocus = useReturnFocus(() => button.current);
  const [busy, setBusy] = useState<"check" | "reopen" | null>(null);
  const [closedPost, setClosedPost] = useState<SupportPostSummary | null>(null);
  const [error, setError] = useState<UiError | null>(null);

  const leaveFor = (path: string) => {
    setClosedPost(null);
    setError(null);
    followLink(path);
    props.onNavigate?.();
  };

  const open = async () => {
    if (busy) return;
    setBusy("check");
    setError(null);
    try {
      const post = await SupportService.getPostOfJob(props.jobId);
      if (!post) leaveFor(supportFormPath(props.report));
      else if (isOpenStatus(post.status)) leaveFor(supportPostPath(post.id));
      else setClosedPost(post);
    } catch (checkError) {
      console.error("Failed to look up the post of a job", checkError);
      // The API checks again when the post is sent, so a failing connection does not stop the user from writing it.
      if (!isApiError(checkError) || checkError.status === 0 || checkError.status >= 500) leaveFor(supportFormPath(props.report));
      else setError(describeError(checkError));
    } finally {
      setBusy(null);
    }
  };

  const reopen = async (post: SupportPostSummary) => {
    setBusy("reopen");
    setError(null);
    try {
      await SupportService.reopen(post.id);
      leaveFor(supportPostPath(post.id));
    } catch (reopenError) {
      console.error("Failed to reopen the post of a job", reopenError);
      setError(describeError(reopenError, t("reopenError")));
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <button
        {...props.naming}
        aria-busy={busy !== null}
        className={props.className}
        onClick={() => void open()}
        ref={button}
        type="button"
      >
        <ReportContent {...props} isBusy={busy === "check"} />
      </button>
      <AlertDialog
        onOpenChange={(isOpen) => {
          if (isOpen || busy) return;
          setClosedPost(null);
          setError(null);
        }}
        open={closedPost !== null || error !== null}
      >
        {/* Portalled, but React still bubbles its clicks to the row the button is in. */}
        <AlertDialogContent
          {...returnFocus}
          className="z-[95] rounded-[8px] border-[#d8d2e1] bg-white sm:max-w-[500px]"
          onClick={(event) => event.stopPropagation()}
        >
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[#21175c]">{closedPost ? t("closedTitle") : t("openError")}</AlertDialogTitle>
            {closedPost ? (
              <AlertDialogDescription className="break-words text-[#5f5968]">
                {t("closedDescription", { title: closedPost.title })}
              </AlertDialogDescription>
            ) : (
              <AlertDialogDescription asChild>
                <div className="text-[#5f5968]">{error ? <ErrorDetails error={error} /> : null}</div>
              </AlertDialogDescription>
            )}
          </AlertDialogHeader>
          {closedPost && error ? (
            <div className={errorBox} role="alert">
              <ErrorDetails error={error} />
            </div>
          ) : null}
          <AlertDialogFooter className="flex-wrap">
            <AlertDialogCancel className="rounded-[7px] border-[#d5d0dc] bg-white text-[12px] text-[#5f5968] hover:border-[#21175c] hover:text-[#21175c]" disabled={busy !== null}>
              {closedPost ? t("cancel") : t("close")}
            </AlertDialogCancel>
            {closedPost ? (
              <>
                <button className={outlineButton} disabled={busy !== null} onClick={() => leaveFor(supportFormPath(props.report))} type="button">
                  {t("writeNew")}
                </button>
                <button className={primaryButton} disabled={busy !== null} onClick={() => void reopen(closedPost)} type="button">
                  {busy === "reopen" ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : null}
                  {t("reopenOld")}
                </button>
              </>
            ) : null}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function ReportContent({ iconClassName = "size-4", iconOnly, isBusy }: ReportButtonProps & { isBusy?: boolean }) {
  const t = useTranslations("SupportReport");
  const Icon = isBusy ? LoaderCircle : Flag;
  return (
    <>
      <Icon aria-hidden="true" className={`${iconClassName} shrink-0 ${isBusy ? "animate-spin" : ""}`} />
      {iconOnly ? null : t("report")}
    </>
  );
}
