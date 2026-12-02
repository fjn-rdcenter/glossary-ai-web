"use client";

import { RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { ErrorDetails } from "@/components/error-details";
import { HandlingPanel } from "@/components/support/handling-panel";
import { PostArticle } from "@/components/support/post-article";
import { ReplyComposer } from "@/components/support/reply-composer";
import { ReplyItem, replyElementId } from "@/components/support/reply-item";
import { ReportContextPanel } from "@/components/support/report-context-panel";
import { BackToSupport, SupportPageFrame } from "@/components/support/support-page-frame";
import { card, errorBox, outlineButton, textButton } from "@/components/support/support-styles";
import { Skeleton } from "@/components/ui/skeleton";
import { useMountEffect } from "@/hooks/use-mount-effect";
import { useSupportPost, type SupportPostController } from "@/hooks/use-support-post";
import type { SupportPostDetail, SupportReply } from "@/lib/support-types";

const HIGHLIGHT_MS = 2000;
/** Failures of these show inside their dialog. */
const DIALOG_ACTIONS = new Set(["delete", "private", "not-planned"]);

function Thread({
  announce,
  controller,
  onQuote,
  post,
}: {
  announce: (message: string) => void;
  controller: SupportPostController;
  onQuote: (reply: SupportReply) => void;
  post: SupportPostDetail;
}) {
  const t = useTranslations("SupportPost");
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const timer = useRef<number | null>(null);

  const stopTimer = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  };
  useMountEffect(() => stopTimer);

  const jumpTo = (replyId: string) => {
    const element = document.getElementById(replyElementId(replyId));
    if (!element) return;
    const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.focus({ preventScroll: true });
    element.scrollIntoView({ behavior: isCalm ? "auto" : "smooth", block: "center" });
    setHighlighted(replyId);
    stopTimer();
    timer.current = window.setTimeout(() => setHighlighted(null), HIGHLIGHT_MS);
  };

  return (
    <section aria-labelledby="support-thread-title">
      <h2 className="mb-3 text-[15px] font-bold text-[#21175c]" id="support-thread-title">
        {t("replies", { count: post.replyCount })}
      </h2>
      {post.replies.length > 0 ? (
        <ol className="space-y-3">
          {post.replies.map((reply) => (
            <ReplyItem
              announce={announce}
              controller={controller}
              isHighlighted={highlighted === reply.id}
              key={reply.id}
              onJump={jumpTo}
              onQuote={onQuote}
              postId={post.id}
              reply={reply}
            />
          ))}
        </ol>
      ) : (
        <p className="rounded-[8px] border border-dashed border-[#d7d0e1] bg-white/55 px-6 py-8 text-center text-[13px] text-[#676170]">
          {t("noReplies")}
        </p>
      )}
    </section>
  );
}

function LoadedPost({ controller, post }: { controller: SupportPostController; post: SupportPostDetail }) {
  const t = useTranslations("SupportPost");
  const [announcement, setAnnouncement] = useState("");
  const [quotedId, setQuotedId] = useState<string | null>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const { actionError } = controller;
  const quoted = post.replies.find((reply) => reply.id === quotedId && !reply.isDeleted) ?? null;

  return (
    <>
      <p className="sr-only" role="status">
        {announcement}
      </p>
      {actionError && !DIALOG_ACTIONS.has(actionError.action) ? (
        <div className={`${errorBox} mt-3`} role="alert">
          <ErrorDetails error={actionError.error} />
        </div>
      ) : null}
      {/* On a narrow screen the handling comes between the post and its thread. */}
      <div className="mt-3 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_1fr]">
        <div className="min-w-0">
          <PostArticle announce={setAnnouncement} controller={controller} post={post} />
        </div>
        <aside className="min-w-0 space-y-5 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <HandlingPanel announce={setAnnouncement} controller={controller} post={post} />
          {post.reportContext ? (
            <ReportContextPanel announce={setAnnouncement} context={post.reportContext} controller={controller} post={post} />
          ) : null}
        </aside>
        <div className="min-w-0 space-y-5">
          <Thread
            announce={setAnnouncement}
            controller={controller}
            onQuote={(reply) => {
              setQuotedId(reply.id);
              textarea.current?.focus();
            }}
            post={post}
          />
          <ReplyComposer
            onClearQuote={() => setQuotedId(null)}
            onSent={(reply) => {
              setQuotedId(null);
              controller.showReply(reply);
              setAnnouncement(t("replySent"));
            }}
            onStale={controller.refresh}
            post={post}
            quoted={quoted}
            textareaRef={textarea}
          />
        </div>
      </div>
    </>
  );
}

export function SupportPostView({ postId }: { postId: string }) {
  const t = useTranslations("SupportPost");
  const controller = useSupportPost(postId, t("loadError"));
  const { isLoading, loadError, post, reload } = controller;

  return (
    <SupportPageFrame localePath={`dashboard/support/${postId}`}>
      <div className="flex items-center justify-between gap-3">
        <BackToSupport />
        {post ? (
          <button className={textButton} disabled={isLoading} onClick={reload} type="button">
            <RefreshCw aria-hidden="true" className={`size-3.5 ${isLoading ? "animate-spin" : ""}`} />
            {t("refresh")}
          </button>
        ) : null}
      </div>
      {post ? (
        <LoadedPost controller={controller} post={post} />
      ) : loadError ? (
        <div className={`${card} mt-3 grid min-h-[240px] place-items-center content-center gap-4 p-6 text-center`}>
          <div className="text-[14px] leading-6 text-[#b42318]" role="alert">
            <ErrorDetails error={loadError} />
          </div>
          <button className={outlineButton} disabled={isLoading} onClick={reload} type="button">
            <RefreshCw aria-hidden="true" className={`size-4 ${isLoading ? "animate-spin" : ""}`} />
            {t("tryAgain")}
          </button>
        </div>
      ) : (
        <div className={`${card} mt-3 space-y-4 p-6`} role="status">
          <span className="sr-only">{t("loading")}</span>
          <Skeleton className="h-5 w-40 rounded-full" />
          <Skeleton className="h-7 w-3/5" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      )}
    </SupportPageFrame>
  );
}
