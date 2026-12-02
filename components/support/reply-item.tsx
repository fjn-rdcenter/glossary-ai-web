"use client";

import { Pencil, Quote, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { SupportService } from "@/api";
import { useDescribeError } from "@/hooks/use-describe-error";
import type { SupportPostController } from "@/hooks/use-support-post";
import type { UiError } from "@/lib/error-message";
import { isApiError } from "@/lib/api-error";
import type { SupportReply } from "@/lib/support-types";
import { ConfirmDialog } from "./confirm-dialog";
import { SupportEditForm } from "./edit-form";
import { ReplyQuote } from "./reply-quote";
import { SupportImages } from "./support-images";
import { SupportTime, WriterName } from "./support-labels";
import { card, textButton } from "./support-styles";
import { SupportText } from "./support-text";

export function replyElementId(replyId: string): string {
  return `reply-${replyId}`;
}

export function ReplyItem({
  announce,
  controller,
  isHighlighted,
  onJump,
  onQuote,
  postId,
  reply,
}: {
  announce: (message: string) => void;
  controller: SupportPostController;
  isHighlighted: boolean;
  onJump: (replyId: string) => void;
  onQuote: (reply: SupportReply) => void;
  postId: string;
  reply: SupportReply;
}) {
  const t = useTranslations("SupportPost");
  const { describeError } = useDescribeError();
  const [isEditing, setIsEditing] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<UiError | null>(null);

  const deleteReply = async () => {
    setIsDeleting(true);
    setError(null);
    try {
      await SupportService.deleteReply(postId, reply.id);
      setIsAsking(false);
      announce(t("replyDeleted"));
      controller.showReplyDeleted(reply.id);
    } catch (deleteError) {
      console.error("Failed to delete a reply", deleteError);
      setError(describeError(deleteError, t("deleteReplyError")));
      if (isApiError(deleteError) && deleteError.status === 404) controller.refresh();
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <li
      className={`${card} scroll-mt-6 p-4 outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-[#21175c] sm:px-6 ${isHighlighted ? "ring-2 ring-[#f06317]" : ""}`}
      id={replyElementId(reply.id)}
      tabIndex={-1}
    >
      {reply.isDeleted ? (
        <p className="flex flex-wrap items-center gap-x-2 text-[13px] italic text-[#676170]">
          {t("deleted")}
          <span aria-hidden="true">&middot;</span>
          <SupportTime className="text-[12px] not-italic" iso={reply.createdAt} />
        </p>
      ) : (
        <>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] leading-5 text-[#676170]">
            {reply.writer ? <WriterName writer={reply.writer} /> : null}
            <span aria-hidden="true">&middot;</span>
            <SupportTime iso={reply.createdAt} />
            {reply.editedAt ? (
              <span>
                ({t("edited")} <SupportTime iso={reply.editedAt} />)
              </span>
            ) : null}
          </p>
          {reply.quote ? <ReplyQuote onJump={onJump} quote={reply.quote} /> : null}
          {isEditing ? (
            <div className="mt-3">
              <SupportEditForm
                body={reply.body}
                images={reply.images}
                label={t("editReply")}
                onCancel={() => setIsEditing(false)}
                onSave={async ({ body, imageIds }) => {
                  const updated = await SupportService.updateReply(postId, reply.id, { body, imageIds });
                  setIsEditing(false);
                  controller.showReply(updated);
                  announce(t("saved"));
                }}
              />
            </div>
          ) : (
            <>
              {reply.body ? <SupportText className="mt-2" text={reply.body} /> : null}
              <SupportImages className="mt-3" images={reply.images} />
              <div className="mt-2.5 -ml-1.5 flex flex-wrap items-center gap-x-2">
                <button className={textButton} onClick={() => onQuote(reply)} type="button">
                  <Quote aria-hidden="true" className="size-3.5" />
                  {t("quote")}
                </button>
                {reply.canEdit ? (
                  <button className={textButton} onClick={() => setIsEditing(true)} type="button">
                    <Pencil aria-hidden="true" className="size-3.5" />
                    {t("edit")}
                  </button>
                ) : null}
                {reply.canDelete ? (
                  <button aria-haspopup="dialog" className={textButton} onClick={() => setIsAsking(true)} type="button">
                    <Trash2 aria-hidden="true" className="size-3.5" />
                    {t("delete")}
                  </button>
                ) : null}
              </div>
            </>
          )}
        </>
      )}

      <ConfirmDialog
        confirmLabel={t("delete")}
        description={t("deleteReplyDescription")}
        error={error}
        fallbackFocus={() => document.getElementById(replyElementId(reply.id))}
        isBusy={isDeleting}
        onConfirm={() => void deleteReply()}
        onOpenChange={(open) => {
          setError(null);
          setIsAsking(open);
        }}
        open={isAsking}
        title={t("deleteReplyTitle")}
      />
    </li>
  );
}
