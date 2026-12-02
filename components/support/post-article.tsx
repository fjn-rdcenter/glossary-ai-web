"use client";

import { Bell, BellOff, EyeOff, Pencil, ThumbsUp, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { SupportService } from "@/api";
import type { SupportPostController } from "@/hooks/use-support-post";
import { useRouter } from "@/i18n/routing";
import { SUPPORT_PATH } from "@/lib/support-report";
import type { SupportPostDetail } from "@/lib/support-types";
import { ConfirmDialog } from "./confirm-dialog";
import { SupportEditForm } from "./edit-form";
import { SupportImages } from "./support-images";
import { CategoryBadge, StatusBadge, SupportTime, VisibilityBadge, WriterName } from "./support-labels";
import { card, outlineButton, textButton } from "./support-styles";
import { SupportText } from "./support-text";

type Confirmation = "delete" | "private";

/** The post itself, and what its readers and its author may do to it. */
export function PostArticle({
  announce,
  controller,
  post,
}: {
  /** Says what happened to assistive technology. */
  announce: (message: string) => void;
  controller: SupportPostController;
  post: SupportPostDetail;
}) {
  const t = useTranslations("SupportPost");
  const router = useRouter();
  const { actions } = post;
  const { actionError, apply, busy, clearError, run } = controller;
  const [isEditing, setIsEditing] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const upvoteLabel = post.category === "bug" ? t("upvoteBug") : t("upvote");

  const toggleUpvote = () =>
    run("upvote", t("upvoteError"), async () => {
      const result = await SupportService.setUpvoted(post.id, !post.upvoted);
      apply((current) => ({ ...current, ...result }));
    });

  const toggleMute = async () => {
    const muted = !post.muted;
    const succeeded = await run("mute", t("muteError"), async () => {
      const result = await SupportService.setMuted(post.id, muted);
      apply((current) => ({ ...current, ...result }));
    });
    if (succeeded) announce(muted ? t("muted") : t("unmuted"));
  };

  const makePrivate = async () => {
    if (!(await run("private", t("makePrivateError"), () => SupportService.makePrivate(post.id)))) return;
    setConfirmation(null);
    announce(t("madePrivate"));
  };

  const deletePost = async () => {
    if (await run("delete", t("deleteError"), () => SupportService.deletePost(post.id))) router.replace(SUPPORT_PATH);
  };

  const ask = (next: Confirmation | null) => {
    clearError();
    setConfirmation(next);
  };

  return (
    <article aria-labelledby="support-post-title" className={`${card} p-4 sm:p-6`}>
      <div className="flex flex-wrap items-center gap-1.5">
        <CategoryBadge category={post.category} />
        <StatusBadge status={post.status} />
        <VisibilityBadge visibility={post.visibility} />
      </div>

      {isEditing ? (
        <div className="mt-4">
          <h1 className="sr-only" id="support-post-title">
            {post.title}
          </h1>
          <SupportEditForm
            body={post.body}
            images={post.images}
            label={t("editPost")}
            onCancel={() => setIsEditing(false)}
            onSave={async (edited) => {
              const updated = await SupportService.updatePost(post.id, edited);
              apply(() => updated);
              setIsEditing(false);
              announce(t("saved"));
            }}
            title={post.title}
          />
        </div>
      ) : (
        <>
          <h1 className="mt-3 text-[22px] font-bold leading-8 text-[#21175c] [overflow-wrap:anywhere]" id="support-post-title">
            {post.title}
          </h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] leading-5 text-[#676170]">
            <WriterName showAuthor={false} writer={post.writer} />
            <span aria-hidden="true">&middot;</span>
            <SupportTime iso={post.createdAt} />
            {post.editedAt ? (
              <span>
                ({t("edited")} <SupportTime iso={post.editedAt} />)
              </span>
            ) : null}
          </p>
          {post.body ? <SupportText className="mt-4" text={post.body} /> : null}
          <SupportImages className="mt-4" images={post.images} />
        </>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#ebe7f0] pt-4">
        {post.visibility === "public" ? (
          <button
            aria-pressed={post.upvoted}
            className={`${outlineButton} ${post.upvoted ? "ring-2 ring-[#f06317]/60" : ""}`}
            aria-busy={busy === "upvote"}
            disabled={!actions.canUpvote}
            onClick={() => void toggleUpvote()}
            type="button"
          >
            <ThumbsUp aria-hidden="true" className="size-4" />
            {upvoteLabel}
            <span className="tabular-nums">{post.upvoteCount}</span>
          </button>
        ) : null}
        <button aria-pressed={post.muted} aria-busy={busy === "mute"} className={outlineButton} onClick={() => void toggleMute()} title={t("muteHint")} type="button">
          {post.muted ? <BellOff aria-hidden="true" className="size-4" /> : <Bell aria-hidden="true" className="size-4" />}
          {post.muted ? t("unmute") : t("mute")}
        </button>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 sm:ml-auto">
          {actions.canEdit && !isEditing ? (
            <button className={textButton} onClick={() => setIsEditing(true)} type="button">
              <Pencil aria-hidden="true" className="size-3.5" />
              {t("edit")}
            </button>
          ) : null}
          {actions.canMakePrivate ? (
            <button aria-haspopup="dialog" className={textButton} onClick={() => ask("private")} type="button">
              <EyeOff aria-hidden="true" className="size-3.5" />
              {t("makePrivate")}
            </button>
          ) : null}
          {actions.canDelete ? (
            <button aria-haspopup="dialog" className={textButton} onClick={() => ask("delete")} type="button">
              <Trash2 aria-hidden="true" className="size-3.5" />
              {t("delete")}
            </button>
          ) : null}
        </span>
      </div>

      <ConfirmDialog
        confirmLabel={t("makePrivate")}
        description={t("makePrivateDescription")}
        error={actionError?.action === "private" ? actionError.error : null}
        isBusy={busy === "private"}
        onConfirm={() => void makePrivate()}
        onOpenChange={(open) => ask(open ? "private" : null)}
        open={confirmation === "private"}
        title={t("makePrivateTitle")}
      />
      <ConfirmDialog
        confirmLabel={t("delete")}
        description={t("deleteDescription")}
        error={actionError?.action === "delete" ? actionError.error : null}
        isBusy={busy === "delete"}
        onConfirm={() => void deletePost()}
        onOpenChange={(open) => ask(open ? "delete" : null)}
        open={confirmation === "delete"}
        title={t("deleteTitle")}
      />
    </article>
  );
}
