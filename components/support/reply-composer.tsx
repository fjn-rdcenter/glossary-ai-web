"use client";

import { LoaderCircle, Send } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState, type FormEvent, type RefObject } from "react";
import { SupportService } from "@/api";
import { ErrorDetails } from "@/components/error-details";
import { useDescribeError } from "@/hooks/use-describe-error";
import { useSupportAlias } from "@/hooks/use-support-alias";
import { useSupportImageUploads } from "@/hooks/use-support-image-uploads";
import { isApiError } from "@/lib/api-error";
import { uiError, type UiError } from "@/lib/error-message";
import { defaultAnonymous, rememberAnonymous } from "@/lib/support-anonymity";
import { isOpenStatus } from "@/lib/support-report";
import type { SupportPostDetail, SupportReply } from "@/lib/support-types";
import { DraftQuote } from "./reply-quote";
import { SupportComposer } from "./support-composer";
import { card, errorBox, fieldHint, primaryButton } from "./support-styles";

/** Mounted once the post has loaded. The choice to be anonymous starts as the writer last left it. */
export function ReplyComposer({
  onClearQuote,
  onSent,
  onStale,
  post,
  quoted,
  textareaRef,
}: {
  onClearQuote: () => void;
  onSent: (reply: SupportReply) => void;
  /** The API refused something that the post on screen allowed. */
  onStale: () => void;
  post: SupportPostDetail;
  quoted: SupportReply | null;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
}) {
  const t = useTranslations("SupportPost");
  const { describeError } = useDescribeError();
  const aliasName = useSupportAlias();
  const images = useSupportImageUploads();
  const [body, setBody] = useState("");
  const [anonymousChoice, setAnonymousChoice] = useState(() => defaultAnonymous(post));
  const [alias, setAlias] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<UiError | null>(null);
  const reservation = useRef<Promise<void> | null>(null);
  const canBeAnonymous = post.actions.canReplyAnonymously;
  const anonymous = canBeAnonymous && anonymousChoice;

  /** Reserves the name to show. Waits until the writer engages, so that reading a post reserves nothing. */
  const reserveAlias = () => {
    if (alias || reservation.current) return;
    reservation.current = SupportService.reserveAlias(post.id)
      .then(setAlias)
      .catch((reserveError) => {
        console.error("Failed to reserve an alias", reserveError);
        setError(describeError(reserveError, t("aliasError")));
        if (isApiError(reserveError) && reserveError.status < 500 && reserveError.status >= 400) onStale();
      })
      .finally(() => {
        reservation.current = null;
      });
  };

  const chooseAnonymous = (chosen: boolean) => {
    setAnonymousChoice(chosen);
    if (chosen) reserveAlias();
  };

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (isSending) return;
    if (!body.trim() && images.imageIds.length === 0 && !images.isUploading) {
      setError(uiError(t("replyRequired")));
      textareaRef.current?.focus();
      return;
    }
    if (images.isUploading || images.hasFailed) {
      setError(uiError(images.isUploading ? t("waitForImages") : t("failedImages")));
      return;
    }

    setIsSending(true);
    setError(null);
    try {
      const reply = await SupportService.createReply(post.id, {
        body: body.trim(),
        anonymous,
        quotedReplyId: quoted?.id,
        imageIds: images.imageIds,
      });
      if (canBeAnonymous) rememberAnonymous(anonymous);
      setBody("");
      images.clear();
      onSent(reply);
      textareaRef.current?.focus();
    } catch (sendError) {
      console.error("Failed to send a reply", sendError);
      setError(describeError(sendError, t("replyError")));
      if (isApiError(sendError) && sendError.status >= 400 && sendError.status < 500) onStale();
    } finally {
      setIsSending(false);
    }
  };

  return (
    <form aria-label={t("replyLabel")} className={`${card} p-4 sm:p-6`} onSubmit={(event) => void send(event)}>
      {quoted ? <DraftQuote excerpt={quoted.body} onRemove={onClearQuote} writer={quoted.writer} /> : null}
      <SupportComposer
        anonymity={
          canBeAnonymous
            ? {
                checked: anonymous,
                disabled: isSending,
                label: anonymous && alias ? t("replyAnonymouslyAs", { alias: aliasName(alias) }) : t("replyAnonymously"),
                onChange: chooseAnonymous,
              }
            : undefined
        }
        disabled={isSending}
        images={images}
        label={t("replyLabel")}
        onChange={setBody}
        onFocus={() => {
          if (anonymous) reserveAlias();
        }}
        placeholder={t("replyPlaceholder")}
        textareaRef={textareaRef}
        value={body}
      />
      {error ? (
        <div className={`${errorBox} mt-3`} role="alert">
          <ErrorDetails error={error} />
        </div>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center justify-end gap-3">
        {isOpenStatus(post.status) ? null : <p className={`${fieldHint} mr-auto`}>{t("closedHint")}</p>}
        <button aria-disabled={isSending} className={primaryButton} type="submit">
          {isSending ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <Send aria-hidden="true" className="size-4" />}
          {t("sendReply")}
        </button>
      </div>
    </form>
  );
}
